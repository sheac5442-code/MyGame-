import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CINEMATIC_CUTSCENES,
  CutsceneId,
  loadCinematicCutsceneProgress,
  saveCinematicCutsceneProgress,
} from '../data/cinematicCutscenesData';
import { audioEngine } from '../services/audioAndVoice';
import { readProtectedStorage, writeProtectedStorage } from '../utils/secureSaveStorage';
import { cutsceneMusicEngine } from '../services/cutsceneMusicEngine';
import {
  DialogueBeat,
  EpisodeChoiceBranch,
  EpisodeData,
  EpisodeDecisionCheckpoint,
  VenueActionScene,
} from '../types/game';

export type EpisodeFlowPhase =
  | 'opening'
  | 'cp1_choice'
  | 'cp1_res'
  | 'cp2_lead'
  | 'cp2_choice'
  | 'cp2_res'
  | 'cp3_lead'
  | 'cp3_choice'
  | 'cp3_res'
  | 'summary';

export interface EpisodeProgressionRecord {
  reelId: string;
  episodeId: number;
  seasonNumber: number;
  /**
   * STRICT SINGLE-SOURCE-OF-TRUTH SEQUENTIAL BEAT INDEX (0, 1, 2, 3...)
   * Every cutscene, dialogue line, choice checkpoint, and summary occupies a unique index.
   * Normal progression ONLY advances monotonically and NEVER resets to 0.
   */
  beatIndex: number;
  /** Cutscene IDs completed (played to end OR skipped) for this episode */
  cutsceneCompletedIds: CutsceneId[];
  /** Chosen option codes persisted across remounts & cutscene switches */
  stage1BranchCode: 'A' | 'B' | 'C' | 'D' | null;
  stage2BranchCode: 'A' | 'B' | 'C' | 'D' | null;
  stage3BranchCode: 'A' | 'B' | 'C' | 'D' | null;
  /** Incremented ONLY by explicit user Replay Episode / Replay Scene actions */
  explicitReplayEpoch: number;
  /** Incremented ONLY by explicit user "Replay Last Line / Voice" action (never alters beatIndex) */
  voiceReplayNonce: number;
  /** Whether this run already credited episode completion */
  completedInRun: boolean;
  updatedAt: number;
}

export interface StoryProgressionStoreState {
  globalCutsceneCompletedIds: CutsceneId[];
  byReelId: Record<string, EpisodeProgressionRecord>;
}

export type StoryTimelineStep =
  | {
      kind: 'cutscene';
      beatIndex: number;
      phase: EpisodeFlowPhase;
      cutsceneId: CutsceneId;
      triggerContext: 'pre_episode' | 'mid_episode' | 'post_episode';
      sceneStartBeatIndex: number;
      localBeatIndex: number;
      localBeatCount: number;
    }
  | {
      kind: 'dialogue';
      beatIndex: number;
      phase: EpisodeFlowPhase;
      beat: DialogueBeat;
      sceneStartBeatIndex: number;
      localBeatIndex: number;
      localBeatCount: number;
      isLastInScene: boolean;
      isLastBeforeSummary: boolean;
    }
  | {
      kind: 'choice';
      beatIndex: number;
      phase: 'cp1_choice' | 'cp2_choice' | 'cp3_choice';
      stageNumber: 1 | 2 | 3;
      checkpoint: EpisodeDecisionCheckpoint;
      sceneStartBeatIndex: number;
      localBeatIndex: number;
      localBeatCount: number;
    }
  | {
      kind: 'summary';
      beatIndex: number;
      phase: 'summary';
      sceneStartBeatIndex: number;
      localBeatIndex: number;
      localBeatCount: number;
    };

const PROGRESSION_STORAGE_KEY = 'b2b_story_progression_v2';

function dedupeCutsceneIds(ids: CutsceneId[]): CutsceneId[] {
  return Array.from(new Set(ids));
}

function loadInitialStoreState(): StoryProgressionStoreState {
  const existingWatched = loadCinematicCutsceneProgress().watchedIds || [];
  try {
    const raw = readProtectedStorage(PROGRESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoryProgressionStoreState>;
      const storedGlobal = Array.isArray(parsed.globalCutsceneCompletedIds)
        ? (parsed.globalCutsceneCompletedIds as CutsceneId[])
        : [];
      const rawMap =
        parsed.byReelId && typeof parsed.byReelId === 'object' ? parsed.byReelId : {};
      const sanitizedMap: Record<string, EpisodeProgressionRecord> = {};
      Object.entries(rawMap).forEach(([key, rec]) => {
        if (!rec || typeof rec !== 'object') return;
        sanitizedMap[key] = {
          reelId: typeof rec.reelId === 'string' ? rec.reelId : key,
          episodeId: typeof rec.episodeId === 'number' ? rec.episodeId : 0,
          seasonNumber: typeof rec.seasonNumber === 'number' ? rec.seasonNumber : 1,
          beatIndex:
            typeof rec.beatIndex === 'number' && Number.isFinite(rec.beatIndex)
              ? Math.max(0, Math.floor(rec.beatIndex))
              : 0,
          cutsceneCompletedIds: Array.isArray(rec.cutsceneCompletedIds)
            ? dedupeCutsceneIds(rec.cutsceneCompletedIds as CutsceneId[])
            : [],
          stage1BranchCode: rec.stage1BranchCode ?? null,
          stage2BranchCode: rec.stage2BranchCode ?? null,
          stage3BranchCode: rec.stage3BranchCode ?? null,
          explicitReplayEpoch:
            typeof rec.explicitReplayEpoch === 'number' ? rec.explicitReplayEpoch : 0,
          voiceReplayNonce:
            typeof rec.voiceReplayNonce === 'number' ? rec.voiceReplayNonce : 0,
          completedInRun: Boolean(rec.completedInRun),
          updatedAt: typeof rec.updatedAt === 'number' ? rec.updatedAt : Date.now(),
        };
      });
      return {
        globalCutsceneCompletedIds: dedupeCutsceneIds([...existingWatched, ...storedGlobal]),
        byReelId: sanitizedMap,
      };
    }
  } catch {
    // fall through to clean default
  }
  return {
    globalCutsceneCompletedIds: dedupeCutsceneIds(existingWatched),
    byReelId: {},
  };
}

function persistStoreState(state: StoryProgressionStoreState): void {
  try {
    writeProtectedStorage(PROGRESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function createDefaultEpisodeRecord(
  reelId: string,
  episodeId: number,
  seasonNumber: number
): EpisodeProgressionRecord {
  return {
    reelId,
    episodeId,
    seasonNumber,
    beatIndex: 0,
    cutsceneCompletedIds: [],
    stage1BranchCode: null,
    stage2BranchCode: null,
    stage3BranchCode: null,
    explicitReplayEpoch: 0,
    voiceReplayNonce: 0,
    completedInRun: false,
    updatedAt: Date.now(),
  };
}

export function getEpisodeCutsceneIds(episodeId?: number | null): CutsceneId[] {
  if (!episodeId) return [];
  const ids: CutsceneId[] = [];
  for (const c of CINEMATIC_CUTSCENES) {
    if (
      c.triggerBeforeEpisodeId === episodeId ||
      c.triggerAfterAct1EpisodeId === episodeId ||
      c.triggerAfterAct2EpisodeId === episodeId ||
      c.triggerAfterEpisodeId === episodeId
    ) {
      ids.push(c.id);
    }
  }
  return dedupeCutsceneIds(ids);
}

/**
 * Deterministic sequential timeline builder.
 * Maps EVERY pre-episode cutscene, dialogue beat, choice checkpoint, resolution beat,
 * post-episode cutscene, and episode summary onto a single unique sequential beatIndex (0, 1, 2, 3...).
 * Because chosen resolution beats are appended strictly AFTER their choice checkpoint,
 * earlier indices NEVER shift when a choice is selected.
 */
export function buildEpisodeTimeline(params: {
  mode: 'episode' | 'showdown';
  episode?: EpisodeData;
  venueScene?: VenueActionScene;
  stage1Branch: EpisodeChoiceBranch | null;
  stage2Branch: EpisodeChoiceBranch | null;
  stage3Branch: EpisodeChoiceBranch | null;
}): StoryTimelineStep[] {
  const { mode, episode, venueScene, stage1Branch, stage2Branch, stage3Branch } = params;
  const steps: StoryTimelineStep[] = [];

  if (mode === 'showdown' && venueScene) {
    const beats = venueScene.beats || [];
    beats.forEach((beat, idx) => {
      steps.push({
        kind: 'dialogue',
        beatIndex: steps.length,
        phase: 'opening',
        beat,
        sceneStartBeatIndex: 0,
        localBeatIndex: idx,
        localBeatCount: beats.length,
        isLastInScene: idx === beats.length - 1,
        isLastBeforeSummary: idx === beats.length - 1,
      });
    });
    return steps;
  }

  if (!episode) return steps;

  const checkpoints = episode.decisionCheckpoints;
  const cp1 = checkpoints?.[0];
  const cp2 = checkpoints?.[1];
  const cp3: EpisodeDecisionCheckpoint =
    checkpoints?.[2] || {
      stageIndex: 3,
      checkpointId: `ep_${episode.id}_cp3_fallback`,
      promptBanner: 'FINAL CLIFFHANGER VERDICT',
      leadBeats: [],
      options: [episode.choiceA, episode.choiceB, episode.choiceC].filter(
        Boolean
      ) as EpisodeChoiceBranch[],
    };

  const preCutscene = CINEMATIC_CUTSCENES.find(
    (c) => c.triggerBeforeEpisodeId === episode.id
  );
  if (preCutscene) {
    const idx = steps.length;
    steps.push({
      kind: 'cutscene',
      beatIndex: idx,
      phase: 'opening',
      cutsceneId: preCutscene.id,
      triggerContext: 'pre_episode',
      sceneStartBeatIndex: idx,
      localBeatIndex: 0,
      localBeatCount: 1,
    });
  }

  const openingStart = steps.length;
  const openingBeats = episode.openingBeats || [];
  openingBeats.forEach((beat, idx) => {
    steps.push({
      kind: 'dialogue',
      beatIndex: steps.length,
      phase: 'opening',
      beat,
      sceneStartBeatIndex: openingStart,
      localBeatIndex: idx,
      localBeatCount: openingBeats.length,
      isLastInScene: idx === openingBeats.length - 1,
      isLastBeforeSummary: false,
    });
  });

  // Checkpoint 1 (if present)
  if (cp1) {
    steps.push({
      kind: 'choice',
      beatIndex: steps.length,
      phase: 'cp1_choice',
      stageNumber: 1,
      checkpoint: cp1,
      sceneStartBeatIndex: openingStart,
      localBeatIndex: 0,
      localBeatCount: 1,
    });

    const cp1ResStart = steps.length;
    const cp1ResBeats = stage1Branch?.resolutionBeats || [];
    cp1ResBeats.forEach((beat, idx) => {
      steps.push({
        kind: 'dialogue',
        beatIndex: steps.length,
        phase: 'cp1_res',
        beat,
        sceneStartBeatIndex: cp1ResStart,
        localBeatIndex: idx,
        localBeatCount: cp1ResBeats.length,
        isLastInScene: idx === cp1ResBeats.length - 1,
        isLastBeforeSummary: false,
      });
    });

    // Checkpoint 2 (only appended once stage 1 branch is selected so indices before cp1_choice never shift)
    if (stage1Branch && cp2) {
      const midAct1Cutscene = CINEMATIC_CUTSCENES.find(
        (c) => c.triggerAfterAct1EpisodeId === episode.id
      );
      if (midAct1Cutscene) {
        const csIdx = steps.length;
        steps.push({
          kind: 'cutscene',
          beatIndex: csIdx,
          phase: 'cp1_res',
          cutsceneId: midAct1Cutscene.id,
          triggerContext: 'mid_episode',
          sceneStartBeatIndex: csIdx,
          localBeatIndex: 0,
          localBeatCount: 1,
        });
      }

      let cp2ReplayStart = cp1ResBeats.length > 0 ? cp1ResStart : openingStart;
      if (cp2.leadBeats && cp2.leadBeats.length > 0) {
        const cp2LeadStart = steps.length;
        cp2ReplayStart = cp2LeadStart;
        cp2.leadBeats.forEach((beat, idx) => {
          steps.push({
            kind: 'dialogue',
            beatIndex: steps.length,
            phase: 'cp2_lead',
            beat,
            sceneStartBeatIndex: cp2LeadStart,
            localBeatIndex: idx,
            localBeatCount: cp2.leadBeats.length,
            isLastInScene: idx === cp2.leadBeats.length - 1,
            isLastBeforeSummary: false,
          });
        });
      }

      steps.push({
        kind: 'choice',
        beatIndex: steps.length,
        phase: 'cp2_choice',
        stageNumber: 2,
        checkpoint: cp2,
        sceneStartBeatIndex: cp2ReplayStart,
        localBeatIndex: 0,
        localBeatCount: 1,
      });

      const cp2ResStart = steps.length;
      const cp2ResBeats = stage2Branch?.resolutionBeats || [];
      cp2ResBeats.forEach((beat, idx) => {
        steps.push({
          kind: 'dialogue',
          beatIndex: steps.length,
          phase: 'cp2_res',
          beat,
          sceneStartBeatIndex: cp2ResStart,
          localBeatIndex: idx,
          localBeatCount: cp2ResBeats.length,
          isLastInScene: idx === cp2ResBeats.length - 1,
          isLastBeforeSummary: false,
        });
      });

      // Checkpoint 3 (appended once stage 2 branch is selected)
      if (stage2Branch) {
        const midAct2Cutscene = CINEMATIC_CUTSCENES.find(
          (c) => c.triggerAfterAct2EpisodeId === episode.id
        );
        if (midAct2Cutscene) {
          const csIdx = steps.length;
          steps.push({
            kind: 'cutscene',
            beatIndex: csIdx,
            phase: 'cp2_res',
            cutsceneId: midAct2Cutscene.id,
            triggerContext: 'mid_episode',
            sceneStartBeatIndex: csIdx,
            localBeatIndex: 0,
            localBeatCount: 1,
          });
        }

        let cp3ReplayStart = cp2ResBeats.length > 0 ? cp2ResStart : cp2ReplayStart;
        if (cp3.leadBeats && cp3.leadBeats.length > 0) {
          const cp3LeadStart = steps.length;
          cp3ReplayStart = cp3LeadStart;
          cp3.leadBeats.forEach((beat, idx) => {
            steps.push({
              kind: 'dialogue',
              beatIndex: steps.length,
              phase: 'cp3_lead',
              beat,
              sceneStartBeatIndex: cp3LeadStart,
              localBeatIndex: idx,
              localBeatCount: cp3.leadBeats.length,
              isLastInScene: idx === cp3.leadBeats.length - 1,
              isLastBeforeSummary: false,
            });
          });
        }

        steps.push({
          kind: 'choice',
          beatIndex: steps.length,
          phase: 'cp3_choice',
          stageNumber: 3,
          checkpoint: cp3,
          sceneStartBeatIndex: cp3ReplayStart,
          localBeatIndex: 0,
          localBeatCount: 1,
        });
      }
    } else if (stage1Branch && !cp2) {
      // Two-stage fallback (no cp2): append cp3 choice directly
      const cp3ReplayStart = cp1ResBeats.length > 0 ? cp1ResStart : openingStart;
      steps.push({
        kind: 'choice',
        beatIndex: steps.length,
        phase: 'cp3_choice',
        stageNumber: 3,
        checkpoint: cp3,
        sceneStartBeatIndex: cp3ReplayStart,
        localBeatIndex: 0,
        localBeatCount: 1,
      });
    }
  } else {
    // Single-checkpoint episode fallback
    steps.push({
      kind: 'choice',
      beatIndex: steps.length,
      phase: 'cp3_choice',
      stageNumber: 3,
      checkpoint: cp3,
      sceneStartBeatIndex: openingStart,
      localBeatIndex: 0,
      localBeatCount: 1,
    });
  }

  // Stage 3 resolution + optional post-episode cutscene + summary (appended once stage3Branch is selected)
  const hasReachedStage3Choice = steps.some((s) => s.kind === 'choice' && s.stageNumber === 3);
  if (hasReachedStage3Choice && stage3Branch) {
    const cp3ResStart = steps.length;
    const cp3ResBeats = stage3Branch.resolutionBeats || [];
    cp3ResBeats.forEach((beat, idx) => {
      steps.push({
        kind: 'dialogue',
        beatIndex: steps.length,
        phase: 'cp3_res',
        beat,
        sceneStartBeatIndex: cp3ResStart,
        localBeatIndex: idx,
        localBeatCount: cp3ResBeats.length,
        isLastInScene: idx === cp3ResBeats.length - 1,
        isLastBeforeSummary: idx === cp3ResBeats.length - 1,
      });
    });

    const postCutscene = CINEMATIC_CUTSCENES.find(
      (c) => c.triggerAfterEpisodeId === episode.id
    );
    if (postCutscene) {
      const idx = steps.length;
      steps.push({
        kind: 'cutscene',
        beatIndex: idx,
        phase: 'summary',
        cutsceneId: postCutscene.id,
        triggerContext: 'post_episode',
        sceneStartBeatIndex: idx,
        localBeatIndex: 0,
        localBeatCount: 1,
      });
    }

    const summaryIdx = steps.length;
    steps.push({
      kind: 'summary',
      beatIndex: summaryIdx,
      phase: 'summary',
      sceneStartBeatIndex: cp3ResBeats.length > 0 ? cp3ResStart : openingStart,
      localBeatIndex: 0,
      localBeatCount: 1,
    });
  }

  return steps;
}

interface StoryProgressionContextValue {
  state: StoryProgressionStoreState;
  getRecord: (reelId: string, episodeId?: number, seasonNumber?: number) => EpisodeProgressionRecord;
  isCutsceneCompleted: (reelId: string, cutsceneId: CutsceneId) => boolean;
  /** Strictly monotonic forward advance (beatIndex = fromBeatIndex + 1). NEVER resets to 0. */
  advanceBeat: (
    reelId: string,
    episodeId: number,
    seasonNumber: number,
    fromBeatIndex: number,
    maxBeatIndex: number
  ) => void;
  /** Explicit user "Prev" navigation within the current scene. */
  stepBackBeat: (
    reelId: string,
    episodeId: number,
    seasonNumber: number,
    minSceneBeatIndex: number
  ) => void;
  /** Atomically lock chosen branch and advance beatIndex = choiceBeatIndex + 1. NEVER resets to 0. */
  selectChoiceBranch: (
    reelId: string,
    episodeId: number,
    seasonNumber: number,
    stageNumber: 1 | 2 | 3,
    optionCode: 'A' | 'B' | 'C' | 'D',
    choiceBeatIndex: number
  ) => void;
  /**
   * Mark cutscene ID in cutsceneCompletedIds (and global list).
   * If cutsceneBeatIndex is provided and matches the episode's current beatIndex,
   * strictly advances beatIndex = cutsceneBeatIndex + 1. NEVER resets to 0.
   */
  completeCutscene: (
    reelId: string | null,
    cutsceneId: CutsceneId,
    cutsceneBeatIndex?: number,
    episodeId?: number,
    seasonNumber?: number
  ) => void;
  markEpisodeCompletedInRun: (reelId: string, episodeId: number, seasonNumber: number) => void;
  /** DEDICATED EXPLICIT REPLAY: Stops all audio, resets beatIndex=0 & clears episode cutsceneCompletedIds. */
  replayEpisode: (
    reelId: string,
    episodeId: number,
    seasonNumber: number,
    episodeCutsceneIdsToClear?: CutsceneId[]
  ) => void;
  /** DEDICATED EXPLICIT REPLAY: Stops all audio, resets beatIndex to chosen sceneStartBeatIndex. */
  replayScene: (
    reelId: string,
    episodeId: number,
    seasonNumber: number,
    sceneStartBeatIndex: number
  ) => void;
  /** DEDICATED EXPLICIT VOICE REPLAY: Re-triggers ONLY TTS + animation for current beatIndex without moving beatIndex. */
  replayCurrentVoiceLine: (reelId: string, episodeId: number, seasonNumber: number) => void;
  /** Global wipe — ONLY for explicit "Start New Game". */
  resetAllProgression: () => void;
}

const StoryProgressionContext = createContext<StoryProgressionContextValue | null>(null);

export const StoryProgressionProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<StoryProgressionStoreState>(() => loadInitialStoreState());
  const stateRef = useRef<StoryProgressionStoreState>(state);
  stateRef.current = state;

  const commitState = useCallback(
    (updater: (prev: StoryProgressionStoreState) => StoryProgressionStoreState) => {
      setState((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        stateRef.current = next;
        persistStoreState(next);
        return next;
      });
    },
    []
  );

  const getRecord = useCallback(
    (reelId: string, episodeId = 0, seasonNumber = 1): EpisodeProgressionRecord => {
      const existing = stateRef.current.byReelId[reelId];
      if (existing) return existing;
      return createDefaultEpisodeRecord(reelId, episodeId, seasonNumber);
    },
    []
  );

  const isCutsceneCompleted = useCallback((reelId: string, cutsceneId: CutsceneId): boolean => {
    const rec = stateRef.current.byReelId[reelId];
    if (rec?.cutsceneCompletedIds.includes(cutsceneId)) return true;
    return stateRef.current.globalCutsceneCompletedIds.includes(cutsceneId);
  }, []);

  const advanceBeat = useCallback(
    (
      reelId: string,
      episodeId: number,
      seasonNumber: number,
      fromBeatIndex: number,
      maxBeatIndex: number
    ) => {
      commitState((prev) => {
        const current =
          prev.byReelId[reelId] || createDefaultEpisodeRecord(reelId, episodeId, seasonNumber);
        // Guard against stale async audio/timer callbacks: only advance from exact expected beatIndex
        if (current.beatIndex !== fromBeatIndex) {
          return prev;
        }
        const safeTarget = Math.min(fromBeatIndex + 1, Math.max(fromBeatIndex, maxBeatIndex));
        if (safeTarget === current.beatIndex) {
          return prev;
        }
        return {
          ...prev,
          byReelId: {
            ...prev.byReelId,
            [reelId]: {
              ...current,
              episodeId: episodeId || current.episodeId,
              seasonNumber: seasonNumber || current.seasonNumber,
              beatIndex: safeTarget,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [commitState]
  );

  const stepBackBeat = useCallback(
    (reelId: string, episodeId: number, seasonNumber: number, minSceneBeatIndex: number) => {
      commitState((prev) => {
        const current =
          prev.byReelId[reelId] || createDefaultEpisodeRecord(reelId, episodeId, seasonNumber);
        const target = Math.max(Math.max(0, minSceneBeatIndex), current.beatIndex - 1);
        return {
          ...prev,
          byReelId: {
            ...prev.byReelId,
            [reelId]: {
              ...current,
              beatIndex: target,
              voiceReplayNonce: current.voiceReplayNonce + 1,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [commitState]
  );

  const selectChoiceBranch = useCallback(
    (
      reelId: string,
      episodeId: number,
      seasonNumber: number,
      stageNumber: 1 | 2 | 3,
      optionCode: 'A' | 'B' | 'C' | 'D',
      choiceBeatIndex: number
    ) => {
      commitState((prev) => {
        const current =
          prev.byReelId[reelId] || createDefaultEpisodeRecord(reelId, episodeId, seasonNumber);
        const nextRec: EpisodeProgressionRecord = {
          ...current,
          episodeId: episodeId || current.episodeId,
          seasonNumber: seasonNumber || current.seasonNumber,
          stage1BranchCode: stageNumber === 1 ? optionCode : current.stage1BranchCode,
          stage2BranchCode: stageNumber === 2 ? optionCode : current.stage2BranchCode,
          stage3BranchCode: stageNumber === 3 ? optionCode : current.stage3BranchCode,
          // Strictly advance past the choice checkpoint (choiceBeatIndex + 1) — NEVER reset to 0
          beatIndex: Math.max(current.beatIndex, choiceBeatIndex) + 1,
          updatedAt: Date.now(),
        };
        return {
          ...prev,
          byReelId: {
            ...prev.byReelId,
            [reelId]: nextRec,
          },
        };
      });
    },
    [commitState]
  );

  const completeCutscene = useCallback(
    (
      reelId: string | null,
      cutsceneId: CutsceneId,
      cutsceneBeatIndex?: number,
      episodeId = 0,
      seasonNumber = 1
    ) => {
      // Keep cinematicCutscenesData storage in sync too
      try {
        const currentCutsceneProg = loadCinematicCutsceneProgress();
        if (!currentCutsceneProg.watchedIds.includes(cutsceneId)) {
          saveCinematicCutsceneProgress({
            ...currentCutsceneProg,
            watchedIds: [...currentCutsceneProg.watchedIds, cutsceneId],
          });
        }
      } catch {
        // ignore
      }

      commitState((prev) => {
        const nextGlobal = prev.globalCutsceneCompletedIds.includes(cutsceneId)
          ? prev.globalCutsceneCompletedIds
          : [...prev.globalCutsceneCompletedIds, cutsceneId];

        if (!reelId) {
          if (nextGlobal === prev.globalCutsceneCompletedIds) return prev;
          return {
            ...prev,
            globalCutsceneCompletedIds: nextGlobal,
          };
        }

        const current =
          prev.byReelId[reelId] || createDefaultEpisodeRecord(reelId, episodeId, seasonNumber);
        const nextEpCompleted = current.cutsceneCompletedIds.includes(cutsceneId)
          ? current.cutsceneCompletedIds
          : [...current.cutsceneCompletedIds, cutsceneId];

        // Strictly advance beatIndex = beatIndex + 1 when finishing/skipping the timeline cutscene step
        const shouldAdvance =
          typeof cutsceneBeatIndex === 'number' && current.beatIndex === cutsceneBeatIndex;
        const nextBeatIndex = shouldAdvance ? cutsceneBeatIndex + 1 : current.beatIndex;

        return {
          ...prev,
          globalCutsceneCompletedIds: nextGlobal,
          byReelId: {
            ...prev.byReelId,
            [reelId]: {
              ...current,
              episodeId: episodeId || current.episodeId,
              seasonNumber: seasonNumber || current.seasonNumber,
              beatIndex: nextBeatIndex,
              cutsceneCompletedIds: nextEpCompleted,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [commitState]
  );

  const markEpisodeCompletedInRun = useCallback(
    (reelId: string, episodeId: number, seasonNumber: number) => {
      commitState((prev) => {
        const current =
          prev.byReelId[reelId] || createDefaultEpisodeRecord(reelId, episodeId, seasonNumber);
        if (current.completedInRun) return prev;
        return {
          ...prev,
          byReelId: {
            ...prev.byReelId,
            [reelId]: {
              ...current,
              completedInRun: true,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [commitState]
  );

  const replayEpisode = useCallback(
    (
      reelId: string,
      episodeId: number,
      seasonNumber: number,
      episodeCutsceneIdsToClear: CutsceneId[] = []
    ) => {
      // 1. Immediately stop and clear all active TTS audio, SFX, and cutscene music so voices never overlap
      audioEngine.clearLineLock();
      audioEngine.stopSpeech();
      cutsceneMusicEngine.stopMusic();

      const clearSet = new Set<CutsceneId>(episodeCutsceneIdsToClear);

      // 2. Explicitly reset beatIndex = 0 and clear cutsceneCompletedIds for this episode ONLY
      commitState((prev) => {
        const current =
          prev.byReelId[reelId] || createDefaultEpisodeRecord(reelId, episodeId, seasonNumber);
        const nextGlobal =
          clearSet.size > 0
            ? prev.globalCutsceneCompletedIds.filter((id) => !clearSet.has(id))
            : prev.globalCutsceneCompletedIds;
        return {
          ...prev,
          globalCutsceneCompletedIds: nextGlobal,
          byReelId: {
            ...prev.byReelId,
            [reelId]: {
              reelId,
              episodeId: episodeId || current.episodeId,
              seasonNumber: seasonNumber || current.seasonNumber,
              beatIndex: 0,
              cutsceneCompletedIds: [],
              stage1BranchCode: null,
              stage2BranchCode: null,
              stage3BranchCode: null,
              explicitReplayEpoch: current.explicitReplayEpoch + 1,
              voiceReplayNonce: current.voiceReplayNonce + 1,
              completedInRun: false,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [commitState]
  );

  const replayScene = useCallback(
    (reelId: string, episodeId: number, seasonNumber: number, sceneStartBeatIndex: number) => {
      // 1. Immediately stop and clear active speech so voices never overlap
      audioEngine.clearLineLock();
      audioEngine.stopSpeech();

      // 2. Explicitly reset beatIndex ONLY to the chosen scene's starting beatIndex
      commitState((prev) => {
        const current =
          prev.byReelId[reelId] || createDefaultEpisodeRecord(reelId, episodeId, seasonNumber);
        return {
          ...prev,
          byReelId: {
            ...prev.byReelId,
            [reelId]: {
              ...current,
              episodeId: episodeId || current.episodeId,
              seasonNumber: seasonNumber || current.seasonNumber,
              beatIndex: Math.max(0, sceneStartBeatIndex),
              explicitReplayEpoch: current.explicitReplayEpoch + 1,
              voiceReplayNonce: current.voiceReplayNonce + 1,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [commitState]
  );

  const replayCurrentVoiceLine = useCallback(
    (reelId: string, episodeId: number, seasonNumber: number) => {
      // Immediately clear current speech so there's zero echo/overlap; NEVER alter beatIndex!
      audioEngine.clearLineLock();
      audioEngine.stopSpeech();

      commitState((prev) => {
        const current =
          prev.byReelId[reelId] || createDefaultEpisodeRecord(reelId, episodeId, seasonNumber);
        return {
          ...prev,
          byReelId: {
            ...prev.byReelId,
            [reelId]: {
              ...current,
              episodeId: episodeId || current.episodeId,
              seasonNumber: seasonNumber || current.seasonNumber,
              voiceReplayNonce: current.voiceReplayNonce + 1,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [commitState]
  );

  const resetAllProgression = useCallback(() => {
    audioEngine.clearLineLock();
    audioEngine.stopSpeech();
    cutsceneMusicEngine.stopMusic();
    const emptyState: StoryProgressionStoreState = {
      globalCutsceneCompletedIds: [],
      byReelId: {},
    };
    stateRef.current = emptyState;
    setState(emptyState);
    try {
      localStorage.removeItem(PROGRESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<StoryProgressionContextValue>(
    () => ({
      state,
      getRecord,
      isCutsceneCompleted,
      advanceBeat,
      stepBackBeat,
      selectChoiceBranch,
      completeCutscene,
      markEpisodeCompletedInRun,
      replayEpisode,
      replayScene,
      replayCurrentVoiceLine,
      resetAllProgression,
    }),
    [
      state,
      getRecord,
      isCutsceneCompleted,
      advanceBeat,
      stepBackBeat,
      selectChoiceBranch,
      completeCutscene,
      markEpisodeCompletedInRun,
      replayEpisode,
      replayScene,
      replayCurrentVoiceLine,
      resetAllProgression,
    ]
  );

  return (
    <StoryProgressionContext.Provider value={value}>
      {children}
    </StoryProgressionContext.Provider>
  );
};

export function useStoryProgression(): StoryProgressionContextValue {
  const ctx = useContext(StoryProgressionContext);
  if (!ctx) {
    throw new Error('useStoryProgression must be used within a StoryProgressionProvider');
  }
  return ctx;
}
