import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  FastForward,
  Feather,
  Flame,
  Globe,
  Heart,
  History,
  Lock,
  MessageCircle,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Share2,
  ShieldAlert,
  SkipBack,
  Sparkles,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CAST_ROSTER,
  PERSONALITY_PROFILES,
  VOICE_PROFILES,
} from '../data/charactersAndVoices';
import {
  CANONICAL_GRADUATION_SEASONS,
  CANONICAL_RETURN_SEASONS,
} from '../data/auditionsAndCastingData';
import { TOTAL_FRANCHISE_EPISODES } from '../data/episodes';
import { VENUES } from '../data/venuesAndStore';
import { audioEngine, formatDialogueForSubtitle, MouthViseme } from '../services/audioAndVoice';
import { getEffectivePortrait } from '../services/customPortraitStorage';
import {
  loadPoetsArchive,
  shouldTriggerPoetsCornerAfterEpisode,
} from '../services/poetMatchingEngine';
import { storyContinuityEngine } from '../services/storyContinuityEngine';
import { useActionLock, useStageWatchdog } from '../utils/qaFailsafes';
import {
  UNIFIED_POST_SPEECH_PAUSE_MS,
  scheduleUnifiedPostSpeechAdvance,
  useActiveAudioRefs,
} from '../utils/dialoguePlaybackGate';
import {
  CharacterId,
  CharacterRelationshipState,
  CinematicFightData,
  ContinuityDatabase,
  DialogueBeat,
  EmotionState,
  EpisodeChoiceBranch,
  EpisodeData,
  GestureState,
  VenueActionScene,
  VenueId,
} from '../types/game';
import { CutsceneId } from '../data/cinematicCutscenesData';
import {
  buildEpisodeTimeline,
  createDefaultEpisodeRecord,
  EpisodeFlowPhase,
  getEpisodeCutsceneIds,
  StoryTimelineStep,
  useStoryProgression,
} from '../contexts/StoryProgressionContext';
import { AnimatedCastCharacter, StageSlot } from './AnimatedCastCharacter';
import { CastPortraitImg } from './CastPortraitImg';
import { LiveEnvironmentStage } from './LiveEnvironmentStage';
import { HubTab } from './RosterAndStoreDrawer';

interface StoryReelSlideProps {
  reelId: string;
  reelIndex: number;
  totalReels: number;
  isActiveSlide: boolean;
  isNearViewport?: boolean;
  audioUnlocked: boolean;
  mode: 'episode' | 'showdown';
  episode?: EpisodeData;
  venueScene?: VenueActionScene;
  isPaidUnlocked: boolean;
  isCompleted: boolean;
  previousChoice?: 'A' | 'B' | 'C' | 'D';
  playerChoices: Record<string, 'A' | 'B' | 'C' | 'D'>;
  continuityDb?: ContinuityDatabase;
  relationships: Record<CharacterId, CharacterRelationshipState>;
  unlockedUpgrades: string[];
  mouthLevel: number;
  mouthViseme: MouthViseme;
  speakingSpeakerId: CharacterId | null;
  subtitlesEnabled: boolean;
  isMuted: boolean;
  liveReactionOverride?: {
    speakerId: CharacterId;
    text: string;
    contextLabel: string;
  } | null;
  onUnlockAudio: () => void;
  onStepUpToCharacter: (charId: CharacterId) => void;
  onTriggerCastFreestyle: (castIds: CharacterId[], venueName: string) => void;
  onRecordIntermediateChoice?: (
    episode: EpisodeData,
    stageIndex: 1 | 2 | 3,
    branch: EpisodeChoiceBranch
  ) => void;
  onCompleteEpisode: (episode: EpisodeData, chosenBranch: EpisodeChoiceBranch) => void;
  onCompleteVenueScene: (scene: VenueActionScene) => void;
  onAdvanceToNextReel: (completedEpisode?: EpisodeData) => void;
  onOpenShadeFeed: () => void;
  onOpenSocialNetwork?: () => void;
  socialNetworkUnreadCount?: number;
  onOpenHubTab: (tab: HubTab) => void;
  onOpenEliminationOrConfessional: (tab: 'elimination' | 'confessional') => void;
  onToggleMute: () => void;
  onToggleSubtitles: () => void;
  autoPlay?: boolean;
  onToggleAutoPlay?: () => void;
  onTriggerCinematicFight?: (fight: CinematicFightData) => void;
  replayTrigger?: number;
  activeSeason?: number;
  isNextEpisodeLocked?: boolean;
  onOpenVipStore?: () => void;
  onOpenShareModal?: () => void;
  onOpenPoetsCorner?: (params: {
    episode?: EpisodeData | null;
    branch?: EpisodeChoiceBranch | null;
    autoStartTheater?: boolean;
    onAfterComplete?: () => void;
  }) => void;
  shadeTokens?: number;
  teaTokens?: number;
  onOpenComedyStage?: (params: {
    episode?: EpisodeData | null;
    branch?: EpisodeChoiceBranch | null;
    autoStartTheater?: boolean;
    onAfterComplete?: () => void;
  }) => void;
  isCurrentReelSelected?: boolean;
  isPausedForCutscene?: boolean;
  onTriggerTimelineCutscene?: (params: {
    reelId: string;
    episodeId: number;
    seasonNumber: number;
    cutsceneId: CutsceneId;
    beatIndex: number;
    triggerContext: 'pre_episode' | 'post_episode';
    episode?: EpisodeData;
  }) => void;
  onEpisodeExplicitReplay?: (episodeId: number, clearedCutsceneIds: CutsceneId[]) => void;
}

const EMOTION_LABELS: Record<string, string> = {
  confident: 'Boss Energy',
  angry: 'Heated',
  amused: 'Petty Smirk',
  shocked: 'Gagged',
  suspicious: 'Side-Eyeing',
  scheming: 'Plotting',
  laughing: 'Roasting',
};

export type { EpisodeFlowPhase };

export const StoryReelSlide: React.FC<StoryReelSlideProps> = ({
  reelId,
  reelIndex,
  totalReels,
  isActiveSlide,
  isNearViewport = true,
  audioUnlocked,
  mode,
  episode,
  venueScene,
  isPaidUnlocked,
  isCompleted,
  previousChoice,
  playerChoices,
  continuityDb,
  relationships,
  unlockedUpgrades,
  mouthLevel,
  mouthViseme,
  speakingSpeakerId,
  subtitlesEnabled,
  isMuted,
  liveReactionOverride,
  autoPlay,
  onToggleAutoPlay,
  onUnlockAudio,
  onStepUpToCharacter,
  onTriggerCastFreestyle,
  onRecordIntermediateChoice,
  onCompleteEpisode,
  onCompleteVenueScene,
  onAdvanceToNextReel,
  onOpenShadeFeed,
  onOpenSocialNetwork,
  shadeTokens = 5,
  teaTokens = 5,
  socialNetworkUnreadCount = 0,
  onOpenHubTab,
  onOpenEliminationOrConfessional,
  onToggleMute,
  onToggleSubtitles,
  onTriggerCinematicFight,
  replayTrigger = 0,
  activeSeason = 1,
  isNextEpisodeLocked = false,
  onOpenVipStore,
  onOpenShareModal,
  onOpenPoetsCorner,
  onOpenComedyStage,
  isCurrentReelSelected: _isCurrentReelSelected = false,
  isPausedForCutscene: _isPausedForCutscene = false,
  onTriggerTimelineCutscene,
  onEpisodeExplicitReplay,
}) => {
  const progression = useStoryProgression();
  useActiveAudioRefs();
  const resolvedEpisodeId = episode?.id ?? 0;
  const resolvedSeasonNum = episode?.season ?? activeSeason ?? 1;

  // Single-source-of-truth progression record stored in top-level persistent StoryProgressionContext
  const epRecord =
    progression.state.byReelId[reelId] ||
    createDefaultEpisodeRecord(reelId, resolvedEpisodeId, resolvedSeasonNum);

  const checkpoints = episode?.decisionCheckpoints;
  const cp1 = checkpoints?.[0];
  const cp2 = checkpoints?.[1];
  const cp3 = checkpoints?.[2];

  const resolveBranchByCode = (
    cpIdx: 0 | 1 | 2,
    code: 'A' | 'B' | 'C' | 'D' | null | undefined
  ): EpisodeChoiceBranch | null => {
    if (!code || !episode) return null;
    const cpOptions = episode.decisionCheckpoints?.[cpIdx]?.options;
    if (cpOptions) {
      const found = cpOptions.find((o) => o.optionCode === code);
      if (found) return found;
    }
    if (cpIdx === 2) {
      const fallbacks = [episode.choiceA, episode.choiceB, episode.choiceC].filter(
        Boolean
      ) as EpisodeChoiceBranch[];
      return fallbacks.find((o) => o.optionCode === code) || null;
    }
    return null;
  };

  const stage1Branch = useMemo(
    () => resolveBranchByCode(0, epRecord.stage1BranchCode),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [episode, epRecord.stage1BranchCode]
  );
  const stage2Branch = useMemo(
    () => resolveBranchByCode(1, epRecord.stage2BranchCode),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [episode, epRecord.stage2BranchCode]
  );
  const stage3Branch = useMemo(
    () => resolveBranchByCode(2, epRecord.stage3BranchCode),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [episode, epRecord.stage3BranchCode]
  );

  // Unified deterministic sequential timeline: every cutscene, dialogue line, choice, and summary has a unique beatIndex (0, 1, 2, 3...)
  const timeline: StoryTimelineStep[] = useMemo(
    () =>
      buildEpisodeTimeline({
        mode,
        episode,
        venueScene,
        stage1Branch,
        stage2Branch,
        stage3Branch,
      }),
    [mode, episode, venueScene, stage1Branch, stage2Branch, stage3Branch]
  );

  const beatIndex =
    timeline.length > 0 ? Math.min(Math.max(0, epRecord.beatIndex), timeline.length - 1) : 0;
  const currentStep: StoryTimelineStep | null = timeline[beatIndex] || timeline[0] || null;
  const phase: EpisodeFlowPhase = currentStep?.phase || 'opening';
  const isChoicePhase = currentStep?.kind === 'choice';
  const isCutscenePhase = currentStep?.kind === 'cutscene';
  const isSummaryPhase = currentStep?.kind === 'summary';
  const currentBeat: DialogueBeat | undefined =
    currentStep?.kind === 'dialogue' ? currentStep.beat : undefined;
  const localBeatIndex = currentStep?.localBeatIndex ?? 0;
  const localBeatCount = currentStep?.localBeatCount ?? 1;

  const explicitReplayEpoch = epRecord.explicitReplayEpoch;
  const voiceReplayNonce = epRecord.voiceReplayNonce;

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(() => 28400 + reelIndex * 4150);
  const [useAltCam, setUseAltCam] = useState(false);
  const [shakeScreen, setShakeScreen] = useState(false);
  const [localAutoFlow, setLocalAutoFlow] = useState(true);
  const isAutoPlay = autoPlay !== undefined ? autoPlay : localAutoFlow;
  const toggleAutoPlay = onToggleAutoPlay || (() => setLocalAutoFlow((v) => !v));
  const [choiceCountdown, setChoiceCountdown] = useState<number | null>(null);
  const [choiceTimerPaused, setChoiceTimerPaused] = useState(false);
  const [statusBannerExpanded, setStatusBannerExpanded] = useState(false);

  const lastSpokenLineKeyRef = useRef<string>('');
  const completedLineKeyRef = useRef<string>('');
  const launchedCutsceneKeyRef = useRef<string>('');
  const autoFlowTimerRef = useRef<number | null>(null);
  const choiceCountdownIntervalRef = useRef<number | null>(null);
  const choiceHoverPauseRef = useRef<boolean>(false);
  const choiceManualPauseRef = useRef<boolean>(false);
  const reunionStageAutoLaunchedRef = useRef<boolean>(false);
  const prevReplayTriggerRef = useRef<number>(replayTrigger);
  const prevExplicitReplayEpochRef = useRef<number>(explicitReplayEpoch);
  const prevVoiceReplayNonceRef = useRef<number>(voiceReplayNonce);
  const replayTapLockUntilRef = useRef<number>(0);
  const autoFlowRef = useRef<boolean>(isAutoPlay);
  const isActiveSlideRef = useRef<boolean>(isActiveSlide);
  const wasActiveSlideRef = useRef<boolean>(false);
  const onAdvanceRef = useRef(onAdvanceToNextReel);
  const onTriggerTimelineCutsceneRef = useRef(onTriggerTimelineCutscene);
  const onEpisodeExplicitReplayRef = useRef(onEpisodeExplicitReplay);
  autoFlowRef.current = isAutoPlay;
  isActiveSlideRef.current = isActiveSlide;
  onAdvanceRef.current = onAdvanceToNextReel;
  onTriggerTimelineCutsceneRef.current = onTriggerTimelineCutscene;
  onEpisodeExplicitReplayRef.current = onEpisodeExplicitReplay;
  choiceManualPauseRef.current = choiceTimerPaused;

  const clearAutoFlowTimer = () => {
    if (autoFlowTimerRef.current !== null) {
      window.clearTimeout(autoFlowTimerRef.current);
      autoFlowTimerRef.current = null;
    }
  };

  const clearChoiceCountdown = () => {
    if (choiceCountdownIntervalRef.current !== null) {
      window.clearInterval(choiceCountdownIntervalRef.current);
      choiceCountdownIntervalRef.current = null;
    }
    choiceHoverPauseRef.current = false;
    setChoiceTimerPaused(false);
    setChoiceCountdown(null);
  };

  const handleToggleAutoPlay = () => {
    onUnlockAudio();
    if (isAutoPlay) {
      clearAutoFlowTimer();
      clearChoiceCountdown();
    }
    toggleAutoPlay();
  };

  const buildCompositeLineKey = (sceneId: string, seqIndex: number | string): string => {
    const seasonId = episode?.season ?? activeSeason ?? 1;
    const epId = episode?.id ?? venueScene?.venueId ?? reelId;
    return `${seasonId}-${epId}-${sceneId}-${seqIndex}-e${explicitReplayEpoch}`;
  };

  // Clear local UI timers ONLY when switching to a different reelId — NEVER reset persistent beatIndex!
  useEffect(() => {
    lastSpokenLineKeyRef.current = '';
    completedLineKeyRef.current = '';
    launchedCutsceneKeyRef.current = '';
    reunionStageAutoLaunchedRef.current = false;
    prevReplayTriggerRef.current = replayTrigger;
    prevExplicitReplayEpochRef.current = explicitReplayEpoch;
    prevVoiceReplayNonceRef.current = voiceReplayNonce;
    setStatusBannerExpanded(false);
    clearAutoFlowTimer();
    clearChoiceCountdown();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reelId]);

  // Explicit external replayTrigger (ONLY when explicitly requested)
  useEffect(() => {
    if (replayTrigger > 0 && replayTrigger !== prevReplayTriggerRef.current) {
      prevReplayTriggerRef.current = replayTrigger;
      handleExplicitReplayEpisode(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replayTrigger]);

  const venueId: VenueId = episode
    ? episode.venueId
    : venueScene
      ? venueScene.venueId
      : VenueId.VIP_LOUNGE;

  const venueMeta = VENUES[venueId] || VENUES[VenueId.VIP_LOUNGE];

  const beatIndexRef = useRef<number>(beatIndex);
  const timelineRef = useRef<StoryTimelineStep[]>(timeline);
  const currentStepRef = useRef<StoryTimelineStep | null>(currentStep);
  const epRecordRef = useRef(epRecord);
  beatIndexRef.current = beatIndex;
  timelineRef.current = timeline;
  currentStepRef.current = currentStep;
  epRecordRef.current = epRecord;

  const resolveSingleBeatText = (
    beat: DialogueBeat | undefined
  ): { text: string; hasContinuity: boolean } => {
    if (!beat) return { text: '', hasContinuity: false };
    let rawText = beat.text;
    let hasContinuity = false;

    if (
      beat.continuityHook &&
      continuityDb?.betrayedCharacterIds.includes(beat.continuityHook.targetCharacterId)
    ) {
      rawText = beat.continuityHook.overrideText;
      hasContinuity = true;
    } else if (beat.memoryCondition) {
      const prev = playerChoices[beat.memoryCondition.choiceKey];
      if (prev === beat.memoryCondition.expectedOption) {
        rawText = beat.memoryCondition.overrideText;
        hasContinuity = true;
      }
    }

    return {
      text: rawText,
      hasContinuity,
    };
  };

  const { resolvedBeatText, hasContinuityCallback } = useMemo(() => {
    const res = resolveSingleBeatText(currentBeat);
    return { resolvedBeatText: res.text, hasContinuityCallback: res.hasContinuity };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentBeat, playerChoices, continuityDb]);

  const normalizeCastId = (cid: CharacterId): CharacterId => {
    const stripped = String(cid || '').replace(/^audition_/, '') as CharacterId;
    const effective = CAST_ROSTER[stripped] ? stripped : cid;
    if (effective === 'nylah') return 'amara';
    if (effective === 'shea' || effective === 'tyshea') return 'monique';
    if (effective === 'roxanne') return 'roxie';
    if (effective === 'india') return 'tiana';
    if (effective === 'sienna') return 'diamond';
    return effective;
  };

  const sceneCast: CharacterId[] = useMemo(() => {
    const isReunion = episode?.isReunionEpisode === true;
    const epSeason = episode?.season || activeSeason;
    const visitingIds = new Set(
      (episode?.visitingCharacters || []).map((v) => normalizeCastId(v.characterId))
    );
    const graduatingIds = new Set(
      (episode?.graduatingCharacters || []).map((g) => normalizeCastId(g.characterId))
    );
    const filterElim = (cid: CharacterId): boolean => {
      if (!cid || cid === 'narrator') return false;
      if (visitingIds.has(cid) || graduatingIds.has(cid)) return true;
      if (isReunion) return true;
      const rel = relationships[cid];
      if (rel?.eliminated && !rel.returned) return false;
      if (rel?.homeStatus === 'went_home' && !rel.returned) return false;
      const gradSeason = rel?.leftSeason ?? CANONICAL_GRADUATION_SEASONS[cid];
      const returnSeasons = CANONICAL_RETURN_SEASONS[cid];
      const canonicallyAway =
        gradSeason !== undefined &&
        epSeason > gradSeason &&
        !returnSeasons?.includes(epSeason);
      if (canonicallyAway && !rel?.returned) return false;
      return true;
    };

    const rawActiveSpeaker = liveReactionOverride?.speakerId || currentBeat?.speakerId;
    const currentSpeaker =
      rawActiveSpeaker && rawActiveSpeaker !== 'narrator'
        ? normalizeCastId(rawActiveSpeaker)
        : null;
    const rawTarget =
      !liveReactionOverride &&
      !currentBeat?.isConfessional &&
      currentBeat?.targetCharacterId &&
      currentBeat.targetCharacterId !== 'player' &&
      currentBeat.targetCharacterId !== 'narrator'
        ? normalizeCastId(currentBeat.targetCharacterId)
        : null;

    const dedupeByIdentity = (list: CharacterId[]): CharacterId[] => {
      const seenIds = new Set<string>();
      const seenNames = new Set<string>();
      const out: CharacterId[] = [];
      for (const cid of list) {
        if (!cid || cid === 'narrator' || seenIds.has(cid)) continue;
        const mName = CAST_ROSTER[cid]?.name?.trim().toLowerCase();
        if (mName && seenNames.has(mName)) continue;
        seenIds.add(cid);
        if (mName) seenNames.add(mName);
        out.push(cid);
      }
      return out;
    };

    const fallbackAnchorPool = (
      ['carmen', 'jayda', 'saige', 'priya', 'nyx', 'monique'] as CharacterId[]
    ).filter(filterElim);
    const safeFallbacks =
      fallbackAnchorPool.length > 0 ? fallbackAnchorPool : (['carmen', 'jayda', 'saige'] as CharacterId[]);

    const ensureRequiredVisible = (pool: CharacterId[], fallback: CharacterId[]): CharacterId[] => {
      const required: CharacterId[] = [];
      if (currentSpeaker) required.push(currentSpeaker);
      if (rawTarget && rawTarget !== currentSpeaker) required.push(rawTarget);
      const merged = dedupeByIdentity([...pool, ...fallback]);
      const base = merged.slice(0, 3);
      const missing = required.filter((req) => !base.includes(req));
      if (missing.length === 0) {
        return base.length > 0 ? base : fallback.slice(0, 3);
      }
      return dedupeByIdentity([...required, ...merged]).slice(0, 3);
    };

    if (mode === 'showdown' && venueScene) {
      const active = venueScene.castInvolved.map(normalizeCastId).filter(filterElim);
      return ensureRequiredVisible(active, safeFallbacks);
    }

    if (episode) {
      const filtered = episode.activeCharacters.map(normalizeCastId).filter(filterElim);
      const pool = filtered.length > 0 ? filtered : safeFallbacks;
      return ensureRequiredVisible(pool, safeFallbacks);
    }
    return ensureRequiredVisible([], safeFallbacks);
  }, [mode, episode, venueScene, currentBeat, liveReactionOverride, relationships, activeSeason]);

  const rawDisplayedSpeakerId: CharacterId =
    liveReactionOverride?.speakerId || currentBeat?.speakerId || sceneCast[0] || 'carmen';
  const displayedSpeakerId: CharacterId = normalizeCastId(rawDisplayedSpeakerId);
  const normalizedSpeakingSpeakerId: CharacterId | null = speakingSpeakerId
    ? normalizeCastId(speakingSpeakerId)
    : null;
  const displayedSpeaker =
    CAST_ROSTER[displayedSpeakerId] || CAST_ROSTER[rawDisplayedSpeakerId] || CAST_ROSTER.carmen;
  const displayedSpeakerRel = relationships[displayedSpeakerId] || relationships[rawDisplayedSpeakerId];
  const displayedPersonality =
    PERSONALITY_PROFILES[displayedSpeakerRel?.personalityId || displayedSpeaker.personalityId] ||
    PERSONALITY_PROFILES.the_boss;

  const isConfessionalBeat =
    !liveReactionOverride &&
    !isChoicePhase &&
    phase !== 'summary' &&
    Boolean(currentBeat?.isConfessional || currentBeat?.cameraEffect === 'split_confessional');

  const activeBeatVenueId: VenueId =
    isConfessionalBeat && isPaidUnlocked
      ? VenueId.CONFESSIONAL_ROOM
      : (!isChoicePhase && phase !== 'summary' && currentBeat?.venueOverride) || venueId;

  const activeBeatVenueMeta = VENUES[activeBeatVenueId] || venueMeta;

  // Strict monotonic forward progression (beatIndex = fromBeatIndex + 1). NEVER resets beatIndex to 0!
  const advanceFromCurrentBeat = (fromBeatIndex: number) => {
    clearAutoFlowTimer();
    const step = timelineRef.current[fromBeatIndex];
    if (!step) return;

    if (mode === 'showdown' && venueScene && step.kind === 'dialogue' && step.isLastInScene) {
      onCompleteVenueScene(venueScene);
      if (autoFlowRef.current) {
        autoFlowTimerRef.current = window.setTimeout(() => {
          autoFlowTimerRef.current = null;
          onAdvanceRef.current();
        }, 280);
      }
      // Stay cleanly on final beat when Auto-Play is OFF — NEVER reset beatIndex to 0!
      return;
    }

    if (
      step.kind === 'dialogue' &&
      step.isLastBeforeSummary &&
      episode &&
      stage3BranchRef.current &&
      !epRecordRef.current.completedInRun
    ) {
      audioEngine.playCashChime();
      progression.markEpisodeCompletedInRun(reelId, episode.id, episode.season);
      onCompleteEpisode(episode, stage3BranchRef.current);
    }

    const maxIdx = Math.max(0, timelineRef.current.length - 1);
    progression.advanceBeat(reelId, resolvedEpisodeId, resolvedSeasonNum, fromBeatIndex, maxIdx);
  };

  const nextCheckpointForCurrentPhase = useMemo(() => {
    if (!episode) return null;
    if (phase === 'opening' || phase === 'cp1_choice') return cp1 || cp3 || null;
    if (phase === 'cp1_res' || phase === 'cp2_lead' || phase === 'cp2_choice')
      return cp2 || cp3 || null;
    return (
      cp3 || {
        stageIndex: 3 as const,
        checkpointId: 'fallback',
        promptBanner: 'FINAL CLIFFHANGER VERDICT',
        leadBeats: [],
        options: episode
          ? ([episode.choiceA, episode.choiceB, episode.choiceC].filter(Boolean) as EpisodeChoiceBranch[])
          : [],
      }
    );
  }, [episode, phase, cp1, cp2, cp3]);

  const currentBeatRef = useRef(currentBeat);
  const resolvedBeatTextRef = useRef(resolvedBeatText);
  const relationshipsRef = useRef(relationships);
  const sceneCastRef = useRef(sceneCast);
  const nextCheckpointRef = useRef(nextCheckpointForCurrentPhase);
  const stage3BranchRef = useRef(stage3Branch);
  const liveReactionOverrideRef = useRef(liveReactionOverride);
  currentBeatRef.current = currentBeat;
  resolvedBeatTextRef.current = resolvedBeatText;
  relationshipsRef.current = relationships;
  sceneCastRef.current = sceneCast;
  nextCheckpointRef.current = nextCheckpointForCurrentPhase;
  stage3BranchRef.current = stage3Branch;
  liveReactionOverrideRef.current = liveReactionOverride;

  const manualReplaySeqRef = useRef<number>(0);

  // Sync episode reveal with Narrator opening audio buffer readiness (0-second silence on start/switch)
  const openingGateKey = `${reelId}::${explicitReplayEpoch}`;
  const [openingReadyKey, setOpeningReadyKey] = useState<string | null>(null);
  const [openingTypedChars, setOpeningTypedChars] = useState<number>(0);

  const isOpeningNarratorGateEligible =
    isActiveSlide &&
    mode === 'episode' &&
    isPaidUnlocked &&
    beatIndex === 0 &&
    phase === 'opening' &&
    currentStep?.kind === 'dialogue' &&
    !liveReactionOverride;

  const isOpeningBufferAlreadyCached = (() => {
    const effectiveMuted = isMuted && audioEngine.getSettings().isMuted;
    if (!isOpeningNarratorGateEligible || effectiveMuted || !currentBeat) return true;
    const normSpeakerId = normalizeCastId(currentBeat.speakerId);
    const member =
      CAST_ROSTER[normSpeakerId] || CAST_ROSTER[currentBeat.speakerId] || CAST_ROSTER.carmen;
    const rel =
      relationships[normSpeakerId] || relationships[currentBeat.speakerId];
    const vp =
      (rel?.voiceProfileId && VOICE_PROFILES[rel.voiceProfileId]) ||
      (member?.voiceProfileId && VOICE_PROFILES[member.voiceProfileId]) ||
      (currentBeat.speakerId === 'narrator'
        ? VOICE_PROFILES.voice_narrator_broadcast
        : VOICE_PROFILES.voice_the_boss_f);
    return audioEngine.isLineAudioReadySync({
      speakerId: currentBeat.speakerId,
      text: resolvedBeatText,
      voiceProfile: vp,
      voiceDirection: currentBeat.voiceDirection,
      emotion: currentBeat.emotion,
      gesture: currentBeat.gesture,
      ownerKey: reelId,
      lineLockKey: buildCompositeLineKey('opening', 0),
    });
  })();

  const isOpeningAudioReady =
    !isOpeningNarratorGateEligible ||
    (isMuted && audioEngine.getSettings().isMuted) ||
    openingReadyKey === openingGateKey ||
    isOpeningBufferAlreadyCached;

  // Safety failsafe so offline/stalled requests can never trap the player on the loader
  useEffect(() => {
    if (!isOpeningNarratorGateEligible || isOpeningAudioReady) return undefined;
    const failsafeId = window.setTimeout(() => {
      setOpeningReadyKey(openingGateKey);
    }, 10_000);
    return () => window.clearTimeout(failsafeId);
  }, [isOpeningNarratorGateEligible, isOpeningAudioReady, openingGateKey]);

  const isAwaitingOpeningReveal =
    isOpeningNarratorGateEligible &&
    !(isMuted && audioEngine.getSettings().isMuted) &&
    !isOpeningAudioReady;

  const formattedDialogueSubtitle = useMemo(
    () =>
      formatDialogueForSubtitle(
        liveReactionOverride ? liveReactionOverride.text : resolvedBeatText
      ),
    [liveReactionOverride, resolvedBeatText]
  );

  // Start opening Narrator typewriter text at the exact millisecond the scene & audio reveal
  useEffect(() => {
    if (!isOpeningNarratorGateEligible) {
      setOpeningTypedChars(formattedDialogueSubtitle.length);
      return undefined;
    }
    if (isAwaitingOpeningReveal) {
      setOpeningTypedChars(0);
      return undefined;
    }
    const fullLen = formattedDialogueSubtitle.length;
    if (fullLen === 0) {
      setOpeningTypedChars(0);
      return undefined;
    }
    setOpeningTypedChars(1);
    const msPerChar = Math.max(12, Math.min(24, Math.round(3200 / Math.max(fullLen, 1))));
    const startTs = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const nextCount = Math.min(fullLen, Math.max(1, Math.floor((now - startTs) / msPerChar) + 1));
      setOpeningTypedChars(nextCount);
      if (nextCount < fullLen) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    isOpeningNarratorGateEligible,
    isAwaitingOpeningReveal,
    formattedDialogueSubtitle,
    openingGateKey,
  ]);

  const displayedSubtitleText = isOpeningNarratorGateEligible
    ? formattedDialogueSubtitle.slice(0, openingTypedChars)
    : formattedDialogueSubtitle;

  const speakBeatNow = (explicitReplay = false) => {
    if (!explicitReplay && !isActiveSlideRef.current) return;
    const step = currentStepRef.current;
    const beat = currentBeatRef.current;
    if (!step || step.kind !== 'dialogue' || !beat) return;

    const capturedBeatIndex = step.beatIndex;
    const currentLineKey = buildCompositeLineKey(step.phase, capturedBeatIndex);
    // STRICT LINE-ID DEDUPLICATION LOCK: abort immediately unless user explicitly clicked Replay
    if (!explicitReplay && lastSpokenLineKeyRef.current === currentLineKey) {
      return;
    }
    lastSpokenLineKeyRef.current = currentLineKey;
    if (explicitReplay || completedLineKeyRef.current === currentLineKey) {
      completedLineKeyRef.current = '';
    }

    clearAutoFlowTimer();
    const effectiveLineLockKey = explicitReplay
      ? `${currentLineKey}_r${++manualReplaySeqRef.current}`
      : currentLineKey;

    const speakerId = beat.speakerId;
    const normSpeakerId = normalizeCastId(speakerId);
    const member = CAST_ROSTER[normSpeakerId] || CAST_ROSTER[speakerId] || CAST_ROSTER.carmen;
    const rel = relationshipsRef.current[normSpeakerId] || relationshipsRef.current[speakerId];
    const vp =
      (rel?.voiceProfileId && VOICE_PROFILES[rel.voiceProfileId]) ||
      (member?.voiceProfileId && VOICE_PROFILES[member.voiceProfileId]) ||
      (speakerId === 'narrator'
        ? VOICE_PROFILES.voice_narrator_broadcast
        : VOICE_PROFILES.voice_the_boss_f);

    if (beat.cameraEffect === 'shake_impact') {
      setShakeScreen(true);
      window.setTimeout(() => setShakeScreen(false), 420);
    }

    // Aggressively pre-load the next 3 sequential dialogue beats with high priority!
    const timelineSnapshot = timelineRef.current;
    let prefetchedCount = 0;
    for (
      let cursor = capturedBeatIndex + 1;
      cursor < timelineSnapshot.length && prefetchedCount < 3;
      cursor++
    ) {
      const upcomingStep = timelineSnapshot[cursor];
      if (!upcomingStep || upcomingStep.kind !== 'dialogue') break;
      prefetchedCount += 1;
      const upcoming = upcomingStep.beat;
      const upNormId = normalizeCastId(upcoming.speakerId);
      const upSpeaker =
        CAST_ROSTER[upNormId] || CAST_ROSTER[upcoming.speakerId] || CAST_ROSTER.carmen;
      const upRel =
        relationshipsRef.current[upNormId] || relationshipsRef.current[upcoming.speakerId];
      const upVp =
        (upRel?.voiceProfileId && VOICE_PROFILES[upRel.voiceProfileId]) ||
        (upSpeaker?.voiceProfileId && VOICE_PROFILES[upSpeaker.voiceProfileId]) ||
        (upcoming.speakerId === 'narrator'
          ? VOICE_PROFILES.voice_narrator_broadcast
          : VOICE_PROFILES.voice_the_boss_f);
      const upResolved = resolveSingleBeatText(upcoming).text;
      audioEngine.prefetchCharacterLine({
        speakerId: upcoming.speakerId,
        text: upResolved,
        voiceProfile: upVp,
        voiceDirection: upcoming.voiceDirection,
        emotion: upcoming.emotion,
        gesture: upcoming.gesture,
        isConfessional: Boolean(upcoming.isConfessional),
        highPriority: prefetchedCount === 1,
      });
    }

    // When nearing a decision checkpoint, pre-load all option branch opening lines so clicking A/B/C plays in 0ms!
    const nextCp = nextCheckpointRef.current;
    if (step.localBeatIndex >= Math.max(0, step.localBeatCount - 2) && nextCp) {
      nextCp.options.forEach((opt) => {
        const firstResBeat = opt.resolutionBeats[0];
        if (!firstResBeat) return;
        const bNormId = normalizeCastId(firstResBeat.speakerId);
        const bGirl =
          CAST_ROSTER[bNormId] || CAST_ROSTER[firstResBeat.speakerId] || CAST_ROSTER.carmen;
        const bRel =
          relationshipsRef.current[bNormId] || relationshipsRef.current[firstResBeat.speakerId];
        const bVp =
          (bRel?.voiceProfileId && VOICE_PROFILES[bRel.voiceProfileId]) ||
          (bGirl?.voiceProfileId && VOICE_PROFILES[bGirl.voiceProfileId]) ||
          (firstResBeat.speakerId === 'narrator'
            ? VOICE_PROFILES.voice_narrator_broadcast
            : VOICE_PROFILES.voice_the_boss_f);
        audioEngine.prefetchCharacterLine({
          speakerId: firstResBeat.speakerId,
          text: resolveSingleBeatText(firstResBeat).text,
          voiceProfile: bVp,
          voiceDirection: firstResBeat.voiceDirection,
          emotion: firstResBeat.emotion,
          gesture: firstResBeat.gesture,
          isConfessional: Boolean(firstResBeat.isConfessional),
        });
      });
    }

    audioEngine.speakCharacterLine({
      speakerId,
      text: resolvedBeatTextRef.current,
      voiceProfile: vp,
      voiceDirection: beat.voiceDirection,
      emotion: beat.emotion,
      gesture: beat.gesture,
      isConfessional: Boolean(beat.isConfessional),
      forceRestart: explicitReplay,
      ownerKey: reelId,
      lineLockKey: effectiveLineLockKey,
      onStart: () => {
        if (capturedBeatIndex === 0 && step.phase === 'opening') {
          setOpeningReadyKey(openingGateKey);
        }
      },
      onEnd: () => {
        if (!isActiveSlideRef.current) return;
        if (beatIndexRef.current !== capturedBeatIndex) return;
        completedLineKeyRef.current = currentLineKey;
        if (!autoFlowRef.current) return;
        scheduleUnifiedPostSpeechAdvance(
          autoFlowTimerRef,
          () =>
            isActiveSlideRef.current &&
            beatIndexRef.current === capturedBeatIndex &&
            autoFlowRef.current,
          () => advanceFromCurrentBeat(capturedBeatIndex),
          UNIFIED_POST_SPEECH_PAUSE_MS
        );
      },
    });
  };

  useEffect(() => {
    return () => {
      audioEngine.stopSpeechIfOwner(reelId);
      clearAutoFlowTimer();
      clearChoiceCountdown();
    };
  }, [reelId]);

  useEffect(() => {
    if (!isAutoPlay) {
      clearAutoFlowTimer();
      clearChoiceCountdown();
    }
  }, [isAutoPlay]);

  const getQueuedPostEpisodeStageEvent = (): 'poets_corner' | 'comedy_stage' | null => {
    const s3 = stage3BranchRef.current;
    if (!episode || !s3 || reunionStageAutoLaunchedRef.current) {
      return null;
    }
    const poetsArchive = loadPoetsArchive();
    if (
      onOpenPoetsCorner &&
      shouldTriggerPoetsCornerAfterEpisode(episode, s3, poetsArchive)
    ) {
      return 'poets_corner';
    }
    const isReunionOrSpecialFinale = Boolean(
      episode.isReunionEpisode ||
        episode.episodeInSeason === 12 ||
        episode.structureType === 'reunion_finale'
    );
    if (onOpenComedyStage && isReunionOrSpecialFinale) {
      return 'comedy_stage';
    }
    return null;
  };

  const launchPostEpisodeStageEvent = (stageEvent: 'poets_corner' | 'comedy_stage') => {
    const s3 = stage3BranchRef.current;
    if (!episode || !s3) return;
    reunionStageAutoLaunchedRef.current = true;
    clearAutoFlowTimer();
    clearChoiceCountdown();
    audioEngine.stopSpeech();
    const afterStageComplete = () => {
      if (!epRecordRef.current.completedInRun) {
        progression.markEpisodeCompletedInRun(reelId, episode.id, episode.season);
        onCompleteEpisode(episode, s3);
      }
      if (episode.id >= TOTAL_FRANCHISE_EPISODES) {
        return;
      }
      // Advance cleanly to next episode WITHOUT resetting the completed episode's beatIndex
      onAdvanceRef.current(episode);
    };
    if (stageEvent === 'poets_corner') {
      onOpenPoetsCorner?.({
        episode,
        branch: s3,
        autoStartTheater: true,
        onAfterComplete: afterStageComplete,
      });
    } else {
      onOpenComedyStage?.({
        episode,
        branch: s3,
        autoStartTheater: true,
        onAfterComplete: afterStageComplete,
      });
    }
  };

  // Single-source-of-truth Timeline Cutscene Trigger:
  // If beatIndex lands on a cutscene step:
  // - Already in cutsceneCompletedIds -> immediately advance beatIndex = beatIndex + 1 (NEVER re-trigger!)
  // - Not yet completed -> launch cutscene ONCE (on finish/skip, store marks cutsceneCompletedIds and strictly sets beatIndex = beatIndex + 1)
  useEffect(() => {
    if (!isActiveSlide || !isPaidUnlocked || !currentStep || currentStep.kind !== 'cutscene') {
      return;
    }
    clearAutoFlowTimer();
    clearChoiceCountdown();

    if (
      currentStep.triggerContext === 'post_episode' &&
      episode &&
      stage3BranchRef.current &&
      !epRecordRef.current.completedInRun
    ) {
      progression.markEpisodeCompletedInRun(reelId, episode.id, episode.season);
      onCompleteEpisode(episode, stage3BranchRef.current);
    }

    if (progression.isCutsceneCompleted(reelId, currentStep.cutsceneId)) {
      progression.advanceBeat(
        reelId,
        resolvedEpisodeId,
        resolvedSeasonNum,
        currentStep.beatIndex,
        Math.max(0, timeline.length - 1)
      );
      return;
    }

    const launchKey = `${reelId}:${currentStep.beatIndex}:${currentStep.cutsceneId}:e${explicitReplayEpoch}`;
    if (launchedCutsceneKeyRef.current === launchKey) {
      return;
    }
    launchedCutsceneKeyRef.current = launchKey;

    if (onTriggerTimelineCutsceneRef.current) {
      onTriggerTimelineCutsceneRef.current({
        reelId,
        episodeId: resolvedEpisodeId,
        seasonNumber: resolvedSeasonNum,
        cutsceneId: currentStep.cutsceneId,
        beatIndex: currentStep.beatIndex,
        triggerContext: currentStep.triggerContext,
        episode,
      });
    } else {
      // Fallback safety: if no cutscene handler is attached, mark complete and advance beatIndex + 1
      progression.completeCutscene(
        reelId,
        currentStep.cutsceneId,
        currentStep.beatIndex,
        resolvedEpisodeId,
        resolvedSeasonNum
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isActiveSlide,
    isPaidUnlocked,
    reelId,
    beatIndex,
    currentStep?.kind,
    explicitReplayEpoch,
    progression.state.globalCutsceneCompletedIds,
    epRecord.cutsceneCompletedIds,
  ]);

  // Dedicated dialogue speech trigger effect — ONLY depends on active slide, sequential beatIndex, mute, and explicit replay nonces.
  // Component re-renders, cutscene finishes, background changes, sprite animations, or audio finishes NEVER reset beatIndex to 0!
  useEffect(() => {
    const wasActive = wasActiveSlideRef.current;
    wasActiveSlideRef.current = isActiveSlide;

    if (!isActiveSlide) {
      if (wasActive) {
        audioEngine.stopSpeechIfOwner(reelId);
      }
      clearChoiceCountdown();
      clearAutoFlowTimer();
      // NEVER reset beatIndex, phase, or branches when losing active focus (cutscene, modal, tab switch, re-render)!
      lastSpokenLineKeyRef.current = '';
      return;
    }

    if (!isPaidUnlocked && mode === 'episode') {
      return;
    }

    if (!currentStep || currentStep.kind === 'cutscene') {
      return;
    }

    const effectiveMuted = isMuted && audioEngine.getSettings().isMuted;
    if (effectiveMuted) {
      return;
    }

    const isExplicitEpochBump = explicitReplayEpoch !== prevExplicitReplayEpochRef.current;
    const isExplicitVoiceBump = voiceReplayNonce !== prevVoiceReplayNonceRef.current;
    const isExplicitReplay = isExplicitEpochBump || isExplicitVoiceBump;
    if (isExplicitEpochBump) {
      prevExplicitReplayEpochRef.current = explicitReplayEpoch;
    }
    if (isExplicitVoiceBump) {
      prevVoiceReplayNonceRef.current = voiceReplayNonce;
    }

    const nextCp = nextCheckpointRef.current;
    if (currentStep.kind === 'choice' && episode && nextCp) {
      const choiceKey = buildCompositeLineKey(`choice_${currentStep.phase}`, currentStep.beatIndex);
      if (isExplicitReplay || lastSpokenLineKeyRef.current !== choiceKey) {
        lastSpokenLineKeyRef.current = choiceKey;
        clearChoiceCountdown();
        clearAutoFlowTimer();
        const leadId = sceneCastRef.current[0] || 'carmen';
        const normLeadId = normalizeCastId(leadId);
        const leadGirl = CAST_ROSTER[normLeadId] || CAST_ROSTER[leadId] || CAST_ROSTER.carmen;
        const rel = relationshipsRef.current[normLeadId] || relationshipsRef.current[leadId];
        const vp =
          (rel?.voiceProfileId && VOICE_PROFILES[rel.voiceProfileId]) ||
          (leadGirl?.voiceProfileId && VOICE_PROFILES[leadGirl.voiceProfileId]) ||
          VOICE_PROFILES.voice_the_boss_f;

        nextCp.options.forEach((opt) => {
          opt.resolutionBeats.slice(0, 2).forEach((rb) => {
            const normRbId = normalizeCastId(rb.speakerId);
            const rbGirl =
              CAST_ROSTER[normRbId] || CAST_ROSTER[rb.speakerId] || CAST_ROSTER.carmen;
            const rbRel =
              relationshipsRef.current[normRbId] || relationshipsRef.current[rb.speakerId];
            const rbVp =
              (rbRel?.voiceProfileId && VOICE_PROFILES[rbRel.voiceProfileId]) ||
              (rbGirl?.voiceProfileId && VOICE_PROFILES[rbGirl.voiceProfileId]) ||
              (rb.speakerId === 'narrator'
                ? VOICE_PROFILES.voice_narrator_broadcast
                : VOICE_PROFILES.voice_the_boss_f);
            audioEngine.prefetchCharacterLine({
              speakerId: rb.speakerId,
              text: resolveSingleBeatText(rb).text,
              voiceProfile: rbVp,
              voiceDirection: rb.voiceDirection,
              emotion: rb.emotion,
              gesture: rb.gesture,
              isConfessional: Boolean(rb.isConfessional),
            });
          });
        });

        const defaultAutoBranch = nextCp.options[0];
        audioEngine.speakCharacterLine({
          speakerId: leadId,
          text: `All eyes on you right now! Pick your move carefully because every girl in this mansion remembers who stood ten toes and who switched up!`,
          voiceProfile: vp,
          voiceDirection: 'Direct reality-TV crossroads challenge to the player',
          emotion: 'confident',
          gesture: 'leaning_in',
          forceRestart: isExplicitReplay,
          ownerKey: reelId,
          lineLockKey: isExplicitReplay
            ? `${choiceKey}_r${++manualReplaySeqRef.current}`
            : choiceKey,
          onEnd: () => {
            if (!isActiveSlideRef.current) return;
            if (beatIndexRef.current !== currentStep.beatIndex) return;
            completedLineKeyRef.current = choiceKey;
            if (!autoFlowRef.current || !defaultAutoBranch) return;
            clearChoiceCountdown();
            let secLeft = 45;
            setChoiceCountdown(secLeft);
            choiceCountdownIntervalRef.current = window.setInterval(() => {
              if (
                !isActiveSlideRef.current ||
                !autoFlowRef.current ||
                beatIndexRef.current !== currentStep.beatIndex
              ) {
                clearChoiceCountdown();
                return;
              }
              if (choiceHoverPauseRef.current || choiceManualPauseRef.current) {
                return;
              }
              secLeft -= 1;
              if (secLeft <= 0) {
                clearChoiceCountdown();
                handleSelectStageChoice(defaultAutoBranch);
              } else {
                setChoiceCountdown(secLeft);
              }
            }, 1000);
          },
        });
      }
      return;
    }

    const s3 = stage3BranchRef.current;
    if (currentStep.kind === 'summary' && episode && s3) {
      clearChoiceCountdown();
      const wrapLine = episode.seasonCliffhangerText || s3.memorySummary;
      const sumKey = buildCompositeLineKey('summary', currentStep.beatIndex);
      if (isExplicitReplay || lastSpokenLineKeyRef.current !== sumKey) {
        lastSpokenLineKeyRef.current = sumKey;
        clearAutoFlowTimer();
        const vp = VOICE_PROFILES.voice_narrator_broadcast;
        audioEngine.speakCharacterLine({
          speakerId: 'narrator',
          text: wrapLine,
          voiceProfile: vp,
          voiceDirection:
            'Professional reality-TV broadcast narrator delivering explosive season cliffhanger wrap-up',
          forceRestart: isExplicitReplay,
          ownerKey: reelId,
          lineLockKey: isExplicitReplay
            ? `${sumKey}_r${++manualReplaySeqRef.current}`
            : sumKey,
          onEnd: () => {
            if (!isActiveSlideRef.current) return;
            if (beatIndexRef.current !== currentStep.beatIndex) return;
            completedLineKeyRef.current = sumKey;
            if (!autoFlowRef.current) return;
            const queuedStageEvent = getQueuedPostEpisodeStageEvent();
            if (queuedStageEvent) {
              scheduleUnifiedPostSpeechAdvance(
                autoFlowTimerRef,
                () => isActiveSlideRef.current && autoFlowRef.current,
                () => launchPostEpisodeStageEvent(queuedStageEvent),
                UNIFIED_POST_SPEECH_PAUSE_MS
              );
              return;
            }
            if (episode.id >= TOTAL_FRANCHISE_EPISODES) return;
            scheduleUnifiedPostSpeechAdvance(
              autoFlowTimerRef,
              () => isActiveSlideRef.current && autoFlowRef.current,
              () => onAdvanceRef.current(episode),
              UNIFIED_POST_SPEECH_PAUSE_MS
            );
          },
        });
      }
      return;
    }

    if (!liveReactionOverrideRef.current && currentStep.kind === 'dialogue') {
      clearChoiceCountdown();
      speakBeatNow(isExplicitReplay);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isActiveSlide,
    isPaidUnlocked,
    isMuted,
    beatIndex,
    phase,
    explicitReplayEpoch,
    voiceReplayNonce,
    reelId,
  ]);

  // Separate muted Auto-Play progression timer (never triggers or replays TTS speech, never resets beatIndex)
  useEffect(() => {
    if (
      !isActiveSlide ||
      !isMuted ||
      !isPaidUnlocked ||
      !isAutoPlay ||
      liveReactionOverride ||
      !currentStep ||
      currentStep.kind === 'cutscene'
    ) {
      return undefined;
    }
    clearAutoFlowTimer();
    const capturedBeatIndex = currentStep.beatIndex;
    const nextCp = nextCheckpointRef.current;
    if (currentStep.kind === 'choice' && episode && nextCp) {
      if (choiceCountdownIntervalRef.current === null) {
        const defaultAutoBranch = nextCp.options[0];
        let secLeft = 45;
        setChoiceCountdown(secLeft);
        choiceCountdownIntervalRef.current = window.setInterval(() => {
          if (
            !isActiveSlideRef.current ||
            !autoFlowRef.current ||
            beatIndexRef.current !== capturedBeatIndex
          ) {
            clearChoiceCountdown();
            return;
          }
          if (choiceHoverPauseRef.current || choiceManualPauseRef.current) {
            return;
          }
          secLeft -= 1;
          if (secLeft <= 0 && defaultAutoBranch) {
            clearChoiceCountdown();
            handleSelectStageChoice(defaultAutoBranch);
          } else {
            setChoiceCountdown(secLeft);
          }
        }, 1000);
      }
      return undefined;
    }
    if (currentStep.kind === 'summary' && episode) {
      const queuedStageEvent = getQueuedPostEpisodeStageEvent();
      const wrapText =
        episode.seasonCliffhangerText || stage3BranchRef.current?.memorySummary || '';
      const summaryReadDelay = Math.max(2600, audioEngine.getMinimumReadingDurationMs(wrapText));
      if (queuedStageEvent) {
        autoFlowTimerRef.current = window.setTimeout(() => {
          autoFlowTimerRef.current = null;
          if (!isActiveSlideRef.current || !autoFlowRef.current) return;
          launchPostEpisodeStageEvent(queuedStageEvent);
        }, summaryReadDelay);
      } else if (!reunionStageAutoLaunchedRef.current && episode.id < TOTAL_FRANCHISE_EPISODES) {
        autoFlowTimerRef.current = window.setTimeout(() => {
          autoFlowTimerRef.current = null;
          if (!isActiveSlideRef.current || !autoFlowRef.current) return;
          onAdvanceRef.current(episode);
        }, Math.max(3000, summaryReadDelay));
      }
      return () => clearAutoFlowTimer();
    }
    const mutedReadDelay = Math.max(
      2800,
      audioEngine.getMinimumReadingDurationMs(resolvedBeatTextRef.current)
    );
    autoFlowTimerRef.current = window.setTimeout(() => {
      autoFlowTimerRef.current = null;
      if (!isActiveSlideRef.current || !autoFlowRef.current) return;
      if (beatIndexRef.current !== capturedBeatIndex) return;
      advanceFromCurrentBeat(capturedBeatIndex);
    }, mutedReadDelay);
    return () => clearAutoFlowTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActiveSlide, isMuted, isPaidUnlocked, isAutoPlay, beatIndex, phase, liveReactionOverride]);

  // Auto-Play Continuity Watchdog: advances completed lines cleanly — NEVER resets beatIndex or double-speaks!
  useEffect(() => {
    if (
      !isActiveSlide ||
      !audioUnlocked ||
      isMuted ||
      !isAutoPlay ||
      liveReactionOverride ||
      !currentStep ||
      currentStep.kind === 'cutscene'
    ) {
      return undefined;
    }
    const watchdog = window.setInterval(() => {
      const stepNow = currentStepRef.current;
      if (
        !isActiveSlideRef.current ||
        !stepNow ||
        stepNow.kind === 'cutscene' ||
        audioEngine.isCurrentlySpeaking() ||
        audioEngine.hasPendingBlockedTurn() ||
        audioEngine.hasFailedTurn() ||
        autoFlowTimerRef.current !== null ||
        !isPaidUnlocked
      ) {
        return;
      }
      if (stepNow.kind === 'dialogue') {
        const currentKey = buildCompositeLineKey(stepNow.phase, stepNow.beatIndex);
        if (completedLineKeyRef.current === currentKey) {
          advanceFromCurrentBeat(stepNow.beatIndex);
        } else if (lastSpokenLineKeyRef.current !== currentKey) {
          speakBeatNow(false);
        }
      } else if (stepNow.kind === 'summary' && episode) {
        const sumKey = buildCompositeLineKey('summary', stepNow.beatIndex);
        if (completedLineKeyRef.current !== sumKey) {
          return;
        }
        const queuedStageEvent = getQueuedPostEpisodeStageEvent();
        if (queuedStageEvent) {
          launchPostEpisodeStageEvent(queuedStageEvent);
        } else if (!reunionStageAutoLaunchedRef.current && episode.id < TOTAL_FRANCHISE_EPISODES) {
          onAdvanceRef.current(episode);
        }
      } else if (
        stepNow.kind === 'choice' &&
        choiceCountdownIntervalRef.current === null &&
        nextCheckpointRef.current?.options[0]
      ) {
        const fallbackBranch = nextCheckpointRef.current.options[0];
        const capturedIdx = stepNow.beatIndex;
        let secLeft = 45;
        setChoiceCountdown(secLeft);
        choiceCountdownIntervalRef.current = window.setInterval(() => {
          if (!autoFlowRef.current || beatIndexRef.current !== capturedIdx) {
            clearChoiceCountdown();
            return;
          }
          if (choiceHoverPauseRef.current || choiceManualPauseRef.current) {
            return;
          }
          secLeft -= 1;
          if (secLeft <= 0) {
            clearChoiceCountdown();
            handleSelectStageChoice(fallbackBranch);
          } else {
            setChoiceCountdown(secLeft);
          }
        }, 1000);
      }
    }, 5500);

    return () => window.clearInterval(watchdog);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isActiveSlide,
    isPaidUnlocked,
    isMuted,
    isAutoPlay,
    audioUnlocked,
    liveReactionOverride,
    isChoicePhase,
    phase,
    beatIndex,
  ]);

  const ensureUnmutedForManualReplay = () => {
    onUnlockAudio();
    const curSettings = audioEngine.getSettings();
    if (curSettings.isMuted || curSettings.voiceVolume <= 0.05) {
      audioEngine.updateSettings({
        isMuted: false,
        voiceVolume: curSettings.voiceVolume <= 0.05 ? 0.95 : curSettings.voiceVolume,
      });
    }
    if (isMuted) {
      onToggleMute();
    }
  };

  const { runLocked } = useActionLock(400);
  const summaryContinueLockRef = useRef<number>(0);

  // Replay is permanently unlocked — NEVER throttle, cooldown-drop, or block user replay taps
  const runReplayTap = (fn: () => void) => {
    replayTapLockUntilRef.current = 0;
    fn();
  };

  // DEDICATED "Replay Last Line / Voice" — directly replays current line audio bypassing beatIndex & deduplication guards without altering beatIndex or resetting the scene!
  const handleReplayCurrentVoice = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.stopPropagation();
    runReplayTap(() => {
      ensureUnmutedForManualReplay();
      clearAutoFlowTimer();
      clearChoiceCountdown();
      lastSpokenLineKeyRef.current = '';
      completedLineKeyRef.current = '';

      if (liveReactionOverrideRef.current) {
        const lr = liveReactionOverrideRef.current;
        const normId = normalizeCastId(lr.speakerId);
        const member =
          CAST_ROSTER[normId] || CAST_ROSTER[lr.speakerId] || CAST_ROSTER.carmen;
        const rel = relationshipsRef.current[normId] || relationshipsRef.current[lr.speakerId];
        const vp =
          (rel?.voiceProfileId && VOICE_PROFILES[rel.voiceProfileId]) ||
          (member?.voiceProfileId && VOICE_PROFILES[member.voiceProfileId]) ||
          (lr.speakerId === 'narrator'
            ? VOICE_PROFILES.voice_narrator_broadcast
            : VOICE_PROFILES.voice_the_boss_f);
        audioEngine.replayCurrentLine({
          speakerId: lr.speakerId,
          text: lr.text,
          voiceProfile: vp,
          voiceDirection: lr.contextLabel,
          emotion: 'confident',
          gesture: 'clapping_back',
          ownerKey: reelId,
        });
        return;
      }

      const step = currentStepRef.current;
      const beat = currentBeatRef.current;

      if (step?.kind === 'choice' && episode) {
        const leadId = sceneCastRef.current[0] || 'carmen';
        const normLeadId = normalizeCastId(leadId);
        const leadGirl = CAST_ROSTER[normLeadId] || CAST_ROSTER[leadId] || CAST_ROSTER.carmen;
        const rel = relationshipsRef.current[normLeadId] || relationshipsRef.current[leadId];
        const vp =
          (rel?.voiceProfileId && VOICE_PROFILES[rel.voiceProfileId]) ||
          (leadGirl?.voiceProfileId && VOICE_PROFILES[leadGirl.voiceProfileId]) ||
          VOICE_PROFILES.voice_the_boss_f;
        audioEngine.replayCurrentLine({
          speakerId: leadId,
          text: `All eyes on you right now! Pick your move carefully because every girl in this mansion remembers who stood ten toes and who switched up!`,
          voiceProfile: vp,
          voiceDirection: 'Direct reality-TV crossroads challenge to the player',
          emotion: 'confident',
          gesture: 'leaning_in',
          ownerKey: reelId,
        });
        return;
      }

      if (step?.kind === 'summary' && episode && stage3BranchRef.current) {
        const wrapLine = episode.seasonCliffhangerText || stage3BranchRef.current.memorySummary;
        audioEngine.replayCurrentLine({
          speakerId: 'narrator',
          text: wrapLine,
          voiceProfile: VOICE_PROFILES.voice_narrator_broadcast,
          voiceDirection:
            'Professional reality-TV broadcast narrator delivering explosive season cliffhanger wrap-up',
          ownerKey: reelId,
        });
        return;
      }

      if (step?.kind === 'dialogue' && beat) {
        const capturedBeatIndex = step.beatIndex;
        const currentLineKey = buildCompositeLineKey(step.phase, capturedBeatIndex);
        lastSpokenLineKeyRef.current = currentLineKey;

        const speakerId = beat.speakerId;
        const normSpeakerId = normalizeCastId(speakerId);
        const member = CAST_ROSTER[normSpeakerId] || CAST_ROSTER[speakerId] || CAST_ROSTER.carmen;
        const rel = relationshipsRef.current[normSpeakerId] || relationshipsRef.current[speakerId];
        const vp =
          (rel?.voiceProfileId && VOICE_PROFILES[rel.voiceProfileId]) ||
          (member?.voiceProfileId && VOICE_PROFILES[member.voiceProfileId]) ||
          (speakerId === 'narrator'
            ? VOICE_PROFILES.voice_narrator_broadcast
            : VOICE_PROFILES.voice_the_boss_f);

        if (beat.cameraEffect === 'shake_impact') {
          setShakeScreen(true);
          window.setTimeout(() => setShakeScreen(false), 420);
        }

        audioEngine.replayCurrentLine({
          speakerId,
          text: resolvedBeatTextRef.current,
          voiceProfile: vp,
          voiceDirection: beat.voiceDirection,
          emotion: beat.emotion,
          gesture: beat.gesture,
          isConfessional: Boolean(beat.isConfessional),
          ownerKey: reelId,
          onEnd: () => {
            if (!isActiveSlideRef.current) return;
            if (beatIndexRef.current !== capturedBeatIndex) return;
            completedLineKeyRef.current = currentLineKey;
            if (!autoFlowRef.current) return;
            scheduleUnifiedPostSpeechAdvance(
              autoFlowTimerRef,
              () =>
                isActiveSlideRef.current &&
                beatIndexRef.current === capturedBeatIndex &&
                autoFlowRef.current,
              () => advanceFromCurrentBeat(capturedBeatIndex),
              UNIFIED_POST_SPEECH_PAUSE_MS
            );
          },
        });
        return;
      }

      progression.replayCurrentVoiceLine(reelId, resolvedEpisodeId, resolvedSeasonNum);
    });
  };

  // 10-second soft-lock watchdog: unlocks manual Force Advance UI & only auto-advances completed lines (NEVER double-speaks or resets!)
  const { stalled: isBeatStalled } = useStageWatchdog(
    `${reelId}:${phase}:${beatIndex}:${liveReactionOverride?.text || ''}`,
    Boolean(isActiveSlide && isPaidUnlocked && currentStep?.kind === 'dialogue'),
    10000,
    () => {
      const stepNow = currentStepRef.current;
      if (
        !stepNow ||
        stepNow.kind !== 'dialogue' ||
        !autoFlowRef.current ||
        !audioUnlocked ||
        audioEngine.isCurrentlySpeaking() ||
        audioEngine.hasPendingBlockedTurn() ||
        audioEngine.hasFailedTurn() ||
        autoFlowTimerRef.current !== null ||
        liveReactionOverrideRef.current
      ) {
        return;
      }
      const currentKey = buildCompositeLineKey(stepNow.phase, stepNow.beatIndex);
      if (completedLineKeyRef.current === currentKey) {
        advanceFromCurrentBeat(stepNow.beatIndex);
      }
    }
  );

  const handlePrevBeat = () => {
    runLocked(() => {
      const stepNow = currentStepRef.current;
      if (!stepNow) return;
      ensureUnmutedForManualReplay();
      clearAutoFlowTimer();
      clearChoiceCountdown();
      audioEngine.clearLineLock();
      audioEngine.stopSpeech();
      completedLineKeyRef.current = '';
      lastSpokenLineKeyRef.current = '';
      if (stepNow.localBeatIndex > 0) {
        progression.stepBackBeat(
          reelId,
          resolvedEpisodeId,
          resolvedSeasonNum,
          stepNow.sceneStartBeatIndex
        );
      } else {
        progression.replayCurrentVoiceLine(reelId, resolvedEpisodeId, resolvedSeasonNum);
      }
    }, 250);
  };

  // DEDICATED EXPLICIT "Replay Scene" — stops all audio/timers and resets beatIndex strictly to the chosen scene's starting beatIndex
  const handleReplayScene = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.stopPropagation();
    runReplayTap(() => {
      const stepNow = currentStepRef.current;
      if (!stepNow) return;
      ensureUnmutedForManualReplay();
      clearChoiceCountdown();
      clearAutoFlowTimer();
      lastSpokenLineKeyRef.current = '';
      completedLineKeyRef.current = '';
      progression.replayScene(
        reelId,
        resolvedEpisodeId,
        resolvedSeasonNum,
        stepNow.sceneStartBeatIndex
      );
    });
  };

  const handleNextBeat = () => {
    runLocked(() => {
      const stepNow = currentStepRef.current;
      if (!stepNow) return;
      onUnlockAudio();
      clearAutoFlowTimer();
      clearChoiceCountdown();
      audioEngine.stopSpeech();
      completedLineKeyRef.current = '';
      advanceFromCurrentBeat(stepNow.beatIndex);
    }, 400);
  };

  const handleSelectStageChoice = (branch: EpisodeChoiceBranch) => {
    runLocked(() => {
      const stepNow = currentStepRef.current;
      if (!stepNow || stepNow.kind !== 'choice') return;
      clearChoiceCountdown();
      clearAutoFlowTimer();
      onUnlockAudio();
      audioEngine.stopSpeech();
      lastSpokenLineKeyRef.current = '';
      completedLineKeyRef.current = '';

      if (stepNow.stageNumber === 1 && episode && onRecordIntermediateChoice) {
        onRecordIntermediateChoice(episode, 1, branch);
      } else if (stepNow.stageNumber === 2 && episode && onRecordIntermediateChoice) {
        onRecordIntermediateChoice(episode, 2, branch);
      }

      // Atomically persist branch code & strictly advance beatIndex = choiceBeatIndex + 1 (NEVER reset to 0)
      progression.selectChoiceBranch(
        reelId,
        resolvedEpisodeId,
        resolvedSeasonNum,
        stepNow.stageNumber,
        branch.optionCode,
        stepNow.beatIndex
      );
    }, 450);
  };

  // DEDICATED EXPLICIT "Replay Episode" — ONLY invoked when the user explicitly clicks a Replay Episode button!
  // 1. Immediately stops & clears all TTS audio, SFX, cutscene music, and timers
  // 2. Explicitly resets beatIndex = 0 and clears cutsceneCompletedIds for this episode
  // 3. Starts playback cleanly from the beginning with fresh audio & character positions
  const handleExplicitReplayEpisode = (bypassTapLock = false) => {
    const executeReplay = () => {
      clearChoiceCountdown();
      clearAutoFlowTimer();
      ensureUnmutedForManualReplay();
      reunionStageAutoLaunchedRef.current = false;
      lastSpokenLineKeyRef.current = '';
      completedLineKeyRef.current = '';
      launchedCutsceneKeyRef.current = '';

      const episodeCutscenes = getEpisodeCutsceneIds(episode?.id);
      progression.replayEpisode(reelId, resolvedEpisodeId, resolvedSeasonNum, episodeCutscenes);
      if (episode?.id && onEpisodeExplicitReplayRef.current) {
        onEpisodeExplicitReplayRef.current(episode.id, episodeCutscenes);
      }
    };
    if (!bypassTapLock) {
      runReplayTap(executeReplay);
    } else {
      executeReplay();
    }
  };

  const slotList: StageSlot[] =
    sceneCast.length === 1 ? ['solo'] : sceneCast.length === 2 ? ['left', 'right'] : ['left', 'center', 'right'];
  const activeSpeakerIdx = sceneCast.indexOf(displayedSpeakerId);
  const activeSpeakerSlot: StageSlot | null =
    activeSpeakerIdx >= 0 ? slotList[activeSpeakerIdx] : null;

  // Check if character is addressing player/audience (confessional, viewer prompt, or choice decision)
  const isDirectlyAddressingPlayer =
    Boolean(currentBeat?.isConfessional) ||
    currentBeat?.targetCharacterId === 'player' ||
    phase === 'cp1_choice' ||
    phase === 'cp2_choice' ||
    phase === 'cp3_choice';

  // Identify target character and target slot for face-to-face reality-TV eye contact
  const targetCharacterId: CharacterId | 'player' = useMemo(() => {
    if (isDirectlyAddressingPlayer) {
      return 'player';
    }
    const rawTarget = currentBeat?.targetCharacterId
      ? normalizeCastId(currentBeat.targetCharacterId)
      : null;
    if (rawTarget && sceneCast.includes(rawTarget)) {
      return rawTarget;
    }
    const other = sceneCast.find((id) => id !== displayedSpeakerId);
    return other || sceneCast[1] || 'carmen';
  }, [isDirectlyAddressingPlayer, currentBeat?.targetCharacterId, sceneCast, displayedSpeakerId]);

  const targetCharacterIdx =
    typeof targetCharacterId === 'string' && targetCharacterId !== 'player'
      ? sceneCast.indexOf(targetCharacterId)
      : -1;

  const targetSlot: StageSlot | null =
    isDirectlyAddressingPlayer
      ? 'solo'
      : targetCharacterIdx >= 0
        ? slotList[targetCharacterIdx]
        : activeSpeakerSlot === 'left'
          ? 'right'
          : activeSpeakerSlot === 'right'
            ? 'left'
            : 'right';

  // Uniform Full-Body Camera Framing (always bottom-grounded, scale-locked so characters never zoom/crop)
  const cameraShotStyle = useMemo(() => {
    if (phase === 'summary' || isChoicePhase || displayedSpeakerId === 'narrator') {
      return 'origin-bottom scale-100 translate-x-0 translate-y-0';
    }
    if (isConfessionalBeat || currentBeat?.cameraEffect === 'wide_group') {
      return 'origin-bottom scale-100 translate-x-0 translate-y-0';
    }
    if (activeSpeakerSlot === 'left') {
      return 'origin-bottom scale-100 sm:translate-x-[1.5%] translate-y-0';
    }
    if (activeSpeakerSlot === 'right') {
      return 'origin-bottom scale-100 sm:-translate-x-[1.5%] translate-y-0';
    }
    return 'origin-bottom scale-100 translate-x-0 translate-y-0';
  }, [phase, isChoicePhase, displayedSpeakerId, isConfessionalBeat, currentBeat?.cameraEffect, activeSpeakerSlot]);

  const activeChoiceCheckpoint =
    phase === 'cp1_choice'
      ? cp1
      : phase === 'cp2_choice'
        ? cp2
        : phase === 'cp3_choice'
          ? cp3 || {
              stageIndex: 3 as const,
              checkpointId: 'fallback',
              promptBanner: 'FINAL CLIFFHANGER VERDICT',
              leadBeats: [],
              options: episode
                ? ([episode.choiceA, episode.choiceB, episode.choiceC].filter(Boolean) as EpisodeChoiceBranch[])
                : [],
            }
          : null;

  const totalEarnedReward =
    (stage1Branch?.cashReward || 0) +
    (stage2Branch?.cashReward || 0) +
    (stage3Branch?.cashReward || 0);

  if (!isNearViewport) {
    return (
      <section
        data-reel-index={reelIndex}
        className="snap-start snap-always relative w-full h-[100dvh] overflow-hidden select-none bg-[#09070d]"
      />
    );
  }

  return (
    <section
      data-reel-index={reelIndex}
      onClick={() => {
        if (!audioUnlocked) {
          onUnlockAudio();
        }
      }}
      className={`snap-start snap-always relative w-full h-[100dvh] overflow-hidden select-none bg-[#09070d] flex flex-col justify-between ${
        shakeScreen ? 'animate-camera-shake' : ''
      }`}
    >
      {/* Sleek Loading Episode Overlay while Narrator's opening audio buffer fetches & decodes */}
      {isAwaitingOpeningReveal && (
        <div
          aria-live="polite"
          className="absolute inset-0 z-[70] bg-[#09070d] flex flex-col items-center justify-center gap-3.5 px-6 text-center pointer-events-auto"
        >
          <div className="w-10 h-10 rounded-full border-2 border-pink-500/25 border-t-[#f472b6] animate-spin shadow-[0_0_24px_rgba(244,114,182,0.45)]" />
          <div className="space-y-1">
            <p className="text-xs sm:text-sm font-black tracking-[0.22em] uppercase text-[#f472b6]">
              Loading Episode...
            </p>
            {episode && (
              <p className="text-[11px] sm:text-xs font-semibold text-slate-300/85">
                S{episode.season}·E{episode.episodeInSeason} · {episode.title}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Full-Screen Living 3D Mansion / Outside World / Reunion Stage Environment */}
      <LiveEnvironmentStage
        venueId={currentBeat?.venueOverride || venueId}
        useAltCamera={useAltCam}
        isConfessional={isConfessionalBeat}
        cameraFlashActive={shakeScreen}
        unlockedUpgrades={unlockedUpgrades}
      />

      {/* ZONE 1: Top Safe-Zone Episode Header & Collapsible Status Notifications */}
      <div className="relative z-20 shrink-0 pt-[calc(96px+env(safe-area-inset-top))] sm:pt-[calc(98px+env(safe-area-inset-top))] pl-[max(0.75rem,env(safe-area-inset-left))] sm:pl-6 pr-16 sm:pr-20 pb-0.5 pointer-events-none">
        {isActiveSlide && !audioUnlocked && (
          <div className="mb-1 flex justify-start sm:justify-center pointer-events-auto">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUnlockAudio();
              }}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gradient-to-r from-pink-600 via-rose-600 to-purple-700 text-white font-black text-[11px] tracking-wide shadow-lg border border-pink-300/70 hover:brightness-110 transition-transform cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
              <span>TAP TO UNMUTE CHARACTER VOICES</span>
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] font-mono-num text-[#f472b6] font-bold tracking-wider uppercase drop-shadow">
          <span className="px-2 py-0.5 rounded bg-black/75 border border-pink-500/40 text-white whitespace-nowrap">
            <span className="text-[#f472b6] font-black">
              {mode === 'episode' && episode ? `S${episode.season}·E${episode.episodeInSeason}` : 'SHOWDOWN'}
            </span>
          </span>
          <span className="text-amber-300 bg-black/65 px-2 py-0.5 rounded border border-white/10 truncate max-w-[140px] sm:max-w-xs">
            {isConfessionalBeat && isPaidUnlocked ? 'CONFESSIONAL' : activeBeatVenueMeta.name}
          </span>
          <span className="text-white/40 hidden sm:inline">·</span>
          {isActiveSlide ? (
            <span className="text-[#f472b6]">LIVE</span>
          ) : (
            <span className="text-emerald-300">READY</span>
          )}
          {isCompleted && (
            <>
              <span className="text-white/40">·</span>
              <span className="text-emerald-400">
                ✓ WATCHED {previousChoice ? `(${previousChoice})` : ''}
              </span>
            </>
          )}
          {hasContinuityCallback && (
            <>
              <span className="text-white/40 hidden sm:inline">·</span>
              <span className="text-amber-200 bg-amber-500/20 border border-amber-400/40 rounded px-1.5 py-0.5 text-[9.5px] flex items-center gap-1">
                <History className="w-2.5 h-2.5" />
                <span className="hidden sm:inline">CONTINUITY ACTIVE</span>
                <span className="sm:hidden">MEMORY</span>
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 mt-0.5">
          <h2 className="text-[clamp(13px,2vw,20px)] font-extrabold text-white tracking-tight leading-tight drop-shadow-md truncate max-w-[78vw] sm:max-w-2xl">
            {mode === 'episode' && episode
              ? episode.title
              : venueScene?.actionTitle || venueMeta.name}
          </h2>
        </div>

        {mode === 'episode' &&
          episode &&
          ((episode.visitingCharacters && episode.visitingCharacters.length > 0) ||
            (episode.graduatingCharacters && episode.graduatingCharacters.length > 0)) && (
            <div className="mt-1 pointer-events-auto max-w-2xl">
              <div className="flex flex-wrap items-center gap-1">
                {episode.visitingCharacters?.map((visit) => {
                  const normId = normalizeCastId(visit.characterId);
                  const member = CAST_ROSTER[normId] || CAST_ROSTER[visit.characterId];
                  const leftSeason =
                    relationships[normId]?.leftSeason ??
                    relationships[visit.characterId]?.leftSeason ??
                    CANONICAL_GRADUATION_SEASONS[normId];
                  const isReturn = visit.mode === 'official_return';
                  return (
                    <button
                      key={`${visit.characterId}_${visit.mode}`}
                      type="button"
                      onClick={() => setStatusBannerExpanded((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold border backdrop-blur-sm transition-colors text-left ${
                        isReturn
                          ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-100'
                          : 'bg-sky-500/25 border-sky-400/50 text-sky-100'
                      }`}
                    >
                      <Sparkles className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate max-w-[200px] sm:max-w-md">
                        {isReturn ? 'OFFICIAL RETURN' : 'GUEST VISIT'} · {member?.name || visit.characterId}
                        {statusBannerExpanded
                          ? `${leftSeason ? ` (Went Home S${leftSeason} · Not Eliminated)` : ' (Not Eliminated)'}: ${visit.reason}`
                          : ''}
                      </span>
                      {statusBannerExpanded ? (
                        <ChevronUp className="w-2.5 h-2.5 shrink-0 opacity-80" />
                      ) : (
                        <ChevronDown className="w-2.5 h-2.5 shrink-0 opacity-80" />
                      )}
                    </button>
                  );
                })}
                {episode.graduatingCharacters?.map((grad) => {
                  const normId = normalizeCastId(grad.characterId);
                  const member = CAST_ROSTER[normId] || CAST_ROSTER[grad.characterId];
                  return (
                    <button
                      key={`${grad.characterId}_grad`}
                      type="button"
                      onClick={() => setStatusBannerExpanded((v) => !v)}
                      className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold bg-amber-500/25 border border-amber-400/50 text-amber-100 backdrop-blur-sm text-left"
                    >
                      <Crown className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate max-w-[200px] sm:max-w-md">
                        GOING HOME (NOT ELIMINATED) · {member?.name || grad.characterId}
                        {statusBannerExpanded ? `: ${grad.reason}` : ''}
                      </span>
                      {statusBannerExpanded ? (
                        <ChevronUp className="w-2.5 h-2.5 shrink-0 opacity-80" />
                      ) : (
                        <ChevronDown className="w-2.5 h-2.5 shrink-0 opacity-80" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
      </div>

      {/* ZONE 2: Middle Responsive Safe-Zone for Full-Body Grounded Cast Characters */}
      {!isSummaryPhase ? (
        <div
          className={`relative z-10 flex-1 min-h-0 w-full pointer-events-none flex items-end justify-center pt-3 sm:pt-6 pb-0.5 ${
            isConfessionalBeat && displayedSpeakerId !== 'narrator'
              ? 'px-4 sm:px-8 lg:px-16 overflow-visible'
              : activeBeatVenueId === VenueId.NEIGHBORHOOD_STREET ||
                  activeBeatVenueId === VenueId.MANSION_DRIVEWAY
                ? 'pl-2 pr-[58px] sm:pl-6 sm:pr-[76px] md:pl-8 md:pr-[82px] lg:px-16 overflow-visible'
                : 'pl-2 pr-[58px] sm:pl-6 sm:pr-[76px] md:pl-8 md:pr-[82px] lg:px-16 overflow-x-clip overflow-y-visible'
          } transition-transform duration-500 ease-out will-change-transform ${cameraShotStyle}`}
        >
          {isConfessionalBeat && displayedSpeakerId !== 'narrator' ? (
            <div className="relative z-10 h-full w-full max-w-[clamp(210px,56vw,380px)] flex items-end justify-center pointer-events-auto overflow-visible">
              <AnimatedCastCharacter
                characterId={displayedSpeakerId}
                stageSlot="solo"
                activeSpeakerSlot="solo"
                isFocusSpeaker={true}
                isActivelySpeakingAudio={normalizedSpeakingSpeakerId === displayedSpeakerId}
                mouthLevel={mouthLevel}
                mouthViseme={mouthViseme}
                emotion={currentBeat?.emotion || 'confident'}
                gesture={currentBeat?.gesture || 'clapping_back'}
                activeOutfitId={relationships[displayedSpeakerId]?.activeOutfitId}
                seasonNumber={episode?.season || activeSeason}
                episode={episode}
                venueId={activeBeatVenueId}
                beat={currentBeat}
                isConfessional={true}
                eliminated={false}
                venueAccentHex={activeBeatVenueMeta.neonPrimary}
                isSceneActive={isActiveSlide}
                onSelectCharacter={onStepUpToCharacter}
                onReplayVoice={() => handleReplayCurrentVoice()}
              />
            </div>
          ) : (
            <div
              className={`w-full flex items-end justify-evenly overflow-visible ${
                sceneCast.length === 1
                  ? 'h-full max-w-[clamp(210px,56vw,380px)] justify-center'
                  : sceneCast.length === 2
                    ? 'h-[min(100%,52dvh)] sm:h-[min(100%,64dvh)] lg:h-full max-w-[clamp(290px,84vw,760px)] gap-1.5 sm:gap-6 lg:gap-8'
                    : 'h-[min(100%,44dvh)] sm:h-[min(100%,58dvh)] lg:h-full max-w-[clamp(300px,88vw,940px)] gap-1 sm:gap-3 lg:gap-4'
              } ${
                activeBeatVenueId === VenueId.NEIGHBORHOOD_STREET ||
                activeBeatVenueId === VenueId.MANSION_DRIVEWAY
                  ? 'translate-y-[5.5%] sm:translate-y-[7%] scale-[0.93] origin-bottom'
                  : ''
              }`}
            >
              {sceneCast.map((cid, idx) => {
                const slot = slotList[idx] || 'center';
                const isFocus = displayedSpeakerId === cid;
                const isSpeakingAudio = normalizedSpeakingSpeakerId === cid;
                const isDirectListener = !isFocus && cid === targetCharacterId;

                const currentEmotion = currentBeat?.emotion || 'confident';
                let listenerEmotion: EmotionState = 'confident';
                let listenerGesture: GestureState = 'idle';

                if (isFocus) {
                  listenerEmotion = currentEmotion;
                  listenerGesture = currentBeat?.gesture || 'idle';
                } else if (isDirectListener) {
                  if (currentEmotion === 'angry') {
                    listenerEmotion = 'angry';
                    listenerGesture = 'hands_on_hips';
                  } else if (currentEmotion === 'shocked') {
                    listenerEmotion = 'shocked';
                    listenerGesture = 'shrugging';
                  } else if (currentEmotion === 'amused' || currentEmotion === 'laughing') {
                    listenerEmotion = 'amused';
                    listenerGesture = 'hair_flip';
                  } else if (currentEmotion === 'scheming' || currentEmotion === 'suspicious') {
                    listenerEmotion = 'suspicious';
                    listenerGesture = 'hands_on_hips';
                  } else {
                    listenerEmotion = 'confident';
                    listenerGesture = 'idle';
                  }
                } else {
                  listenerEmotion =
                    currentEmotion === 'laughing'
                      ? 'amused'
                      : currentEmotion === 'angry'
                        ? 'suspicious'
                        : 'confident';
                }

                return (
                  <div
                    key={cid}
                    className="h-full flex-1 min-w-0 flex items-end justify-center pointer-events-auto overflow-visible"
                  >
                    <AnimatedCastCharacter
                      characterId={cid}
                      stageSlot={slot}
                      activeSpeakerSlot={activeSpeakerSlot}
                      targetSlot={isFocus ? targetSlot : activeSpeakerSlot}
                      isFocusSpeaker={isFocus}
                      isActivelySpeakingAudio={isSpeakingAudio}
                      mouthLevel={isSpeakingAudio ? mouthLevel : 0}
                      mouthViseme={isSpeakingAudio ? mouthViseme : 'rest'}
                      emotion={listenerEmotion}
                      speakerEmotion={currentEmotion}
                      isDirectListener={isDirectListener}
                      gesture={listenerGesture}
                      activeOutfitId={relationships[cid]?.activeOutfitId}
                      seasonNumber={episode?.season || activeSeason}
                      episode={episode}
                      venueId={activeBeatVenueId}
                      beat={currentBeat}
                      isConfessional={false}
                      isFightScene={shakeScreen}
                      eliminated={false}
                      venueAccentHex={activeBeatVenueMeta.neonPrimary}
                      isSceneActive={isActiveSlide}
                      onSelectCharacter={onStepUpToCharacter}
                      onReplayVoice={() => handleReplayCurrentVoice()}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="relative z-10 flex-1 min-h-0" />
      )}

      {/* Right-Side TikTok Vertical Action Rail (Thumb-Reachable on Phone & Tablet with 44px Targets) */}
      <div
        className={`absolute right-[max(0.375rem,env(safe-area-inset-right))] sm:right-3 md:right-4 top-[calc(98px+env(safe-area-inset-top))] bottom-[calc(29dvh+env(safe-area-inset-bottom))] sm:bottom-[calc(26dvh+env(safe-area-inset-bottom))] z-30 w-[52px] sm:w-[62px] md:w-[66px] flex flex-col items-center justify-end gap-1.5 sm:gap-2 overflow-y-auto overflow-x-visible no-scrollbar transition-opacity ${
          isChoicePhase || isSummaryPhase || isCutscenePhase
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100 pointer-events-auto'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onUnlockAudio();
            onOpenHubTab('roster');
          }}
          title={`${displayedSpeaker.name} · View Cast Bio & Relationships`}
          className="w-full min-h-[44px] group flex flex-col items-center justify-center shrink-0"
        >
          <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden border-2 border-[#ec4899] bg-[#181124] shadow-xl flex items-center justify-center shrink-0">
            {displayedSpeaker.id === 'narrator' ? (
              <div className="w-full h-full bg-gradient-to-tr from-[#be123c] via-[#e11d48] to-[#fb7185] flex flex-col items-center justify-center text-white">
                <Mic className="w-4 h-4 text-white animate-pulse" />
              </div>
            ) : (
              <CastPortraitImg
                characterId={displayedSpeaker.id}
                alt={displayedSpeaker.name}
                seasonNumber={episode?.season || activeSeason}
                episode={episode}
                venueId={activeBeatVenueId}
                beat={currentBeat}
                isConfessional={isConfessionalBeat}
                isFightScene={shakeScreen}
                equippedOutfitId={displayedSpeakerRel?.activeOutfitId}
                fallbackSrc={getEffectivePortrait(
                  displayedSpeaker.id,
                  displayedSpeaker.portraitUrl,
                  displayedSpeaker.name,
                  displayedSpeaker.baseRigId
                )}
                className="w-full h-full object-cover object-top"
              />
            )}
          </div>
          <span className="mt-1 text-[9.5px] sm:text-[10px] font-bold text-white drop-shadow leading-none whitespace-nowrap">
            {displayedSpeaker.id === 'narrator' ? 'Host' : 'Cast'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onUnlockAudio();
            setLiked((prev) => {
              setLikeCount((c) => (prev ? c - 1 : c + 1));
              return !prev;
            });
          }}
          className="w-full flex flex-col items-center justify-center text-white shrink-0"
        >
          <div
            className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border transition-transform active:scale-90 shrink-0 ${
              liked
                ? 'bg-[#ec4899]/25 border-[#ec4899] text-[#ec4899]'
                : 'bg-[#0d0915]/80 border-white/15 text-white hover:border-white/35'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-[#ec4899]' : ''}`} />
          </div>
          <span className="mt-1 text-[9.5px] sm:text-[10px] font-mono-num font-bold text-slate-200 leading-none whitespace-nowrap">
            {(likeCount / 1000).toFixed(1)}K
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onUnlockAudio();
            onOpenShadeFeed();
          }}
          title="Open Mansion Shade Feed"
          className="w-full flex flex-col items-center justify-center text-white shrink-0"
        >
          <div className="relative w-9 h-9 sm:w-10 sm:h-10 shrink-0">
            <div className="w-full h-full rounded-full bg-[#0d0915]/80 border border-[#ec4899]/50 hover:border-[#ec4899] flex items-center justify-center">
              <MessageCircle className="w-4 h-4 text-[#f472b6]" />
            </div>
            <span className="absolute -top-1 -right-1.5 z-10 pointer-events-none min-w-[16px] h-4 px-1 rounded-full bg-[#ec4899] ring-1 ring-[#0b0712] text-white text-[8.5px] font-black font-mono-num flex items-center justify-center shadow">
              {shadeTokens > 99 ? '99+' : shadeTokens}
            </span>
          </div>
          <span className="mt-1 text-[9.5px] sm:text-[10px] font-bold text-slate-200 leading-none whitespace-nowrap">
            Shade
          </span>
        </button>

        {onOpenSocialNetwork && (
          <button
            type="button"
            onClick={() => {
              onUnlockAudio();
              onOpenSocialNetwork();
            }}
            title="Baddies to Boardrooms Social Network"
            className="w-full flex flex-col items-center justify-center text-white shrink-0"
          >
            <div className="relative w-9 h-9 sm:w-10 sm:h-10 shrink-0">
              <div className="w-full h-full rounded-full bg-[#0d0915]/80 border border-[#f472b6]/40 hover:border-[#ec4899] flex items-center justify-center">
                <Globe className="w-4 h-4 text-[#f472b6]" />
              </div>
              {socialNetworkUnreadCount > 0 && (
                <span className="absolute -top-1 -right-1.5 z-10 pointer-events-none min-w-[16px] h-4 px-1 rounded-full bg-[#ec4899] ring-1 ring-[#0b0712] text-white text-[8.5px] font-black font-mono-num flex items-center justify-center shadow">
                  {socialNetworkUnreadCount > 9 ? '9+' : socialNetworkUnreadCount}
                </span>
              )}
            </div>
            <span className="mt-1 text-[9.5px] sm:text-[10px] font-bold text-[#f472b6] leading-none whitespace-nowrap">
              Network
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            onUnlockAudio();
            onOpenEliminationOrConfessional('confessional');
          }}
          title="Open Confessional Studio"
          className="w-full flex flex-col items-center justify-center text-white shrink-0"
        >
          <div className="relative w-9 h-9 sm:w-10 sm:h-10 shrink-0">
            <div className="w-full h-full rounded-full bg-[#0d0915]/80 border border-purple-400/50 hover:border-purple-300 flex items-center justify-center">
              <Mic className="w-4 h-4 text-[#f472b6]" />
            </div>
            <span className="absolute -top-1 -right-1.5 z-10 pointer-events-none min-w-[16px] h-4 px-1 rounded-full bg-purple-600 ring-1 ring-[#0b0712] text-white text-[8.5px] font-black font-mono-num flex items-center justify-center shadow">
              {teaTokens > 99 ? '99+' : teaTokens}
            </span>
          </div>
          <span className="mt-1 text-[9.5px] sm:text-[10px] font-bold text-slate-200 leading-none whitespace-nowrap">
            Tea
          </span>
        </button>

        {onOpenShareModal && (
          <button
            type="button"
            onClick={() => {
              onUnlockAudio();
              onOpenShareModal();
            }}
            title="Share Baddies to Boardrooms to Social Media, Friends & Family"
            className="hidden sm:flex w-full flex-col items-center justify-center text-white shrink-0"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0d0915]/80 border border-white/15 hover:border-[#ec4899] flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4 text-white" />
            </div>
            <span className="mt-1 text-[9.5px] sm:text-[10px] font-bold text-slate-200 leading-none whitespace-nowrap">
              Share
            </span>
          </button>
        )}

        {activeBeatVenueMeta.secondaryBgUrl && !isConfessionalBeat && (
          <button
            type="button"
            onClick={() => setUseAltCam((v) => !v)}
            title="Switch Camera Angle"
            className="w-full flex flex-col items-center justify-center text-white shrink-0"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#0d0915]/80 border border-white/15 hover:border-sky-400 flex items-center justify-center shrink-0">
              <Camera className="w-3.5 h-3.5 text-sky-300" />
            </div>
            <span className="mt-1 text-[9px] sm:text-[9.5px] font-bold text-sky-200 leading-none whitespace-nowrap">
              Cam {useAltCam ? 'B' : 'A'}
            </span>
          </button>
        )}

        <div className="flex flex-col items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? 'Unmute Voices' : 'Mute Audio'}
            className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-full bg-[#0d0915]/80 border border-white/15 flex items-center justify-center text-white"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-300" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleSubtitles}
            title="Toggle Subtitles"
            className={`min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-full border flex items-center justify-center ${
              subtitlesEnabled
                ? 'bg-[#0d0915]/80 border-[#ec4899]/60 text-[#f472b6]'
                : 'bg-[#0d0915]/80 border-white/15 text-slate-400'
            }`}
          >
            <Subtitles className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleToggleAutoPlay}
            title={
              isAutoPlay
                ? 'Auto Play: Active — Click to Pause'
                : 'Auto Play: Paused — Click to Enable'
            }
            className={`min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-full border flex items-center justify-center transition-all ${
              isAutoPlay
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                : 'bg-[#0d0915]/80 border-white/15 text-slate-400 hover:border-white/35'
            }`}
          >
            {isAutoPlay ? (
              <Play className="w-4 h-4 sm:w-3.5 sm:h-3.5 fill-emerald-400 text-emerald-400" />
            ) : (
              <Pause className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-300" />
            )}
          </button>
        </div>
      </div>

      {/* ZONE 3: Bottom Compact Centered Dialogue / Choice / Summary Safe-Zone (Unmounted when on Home Screen or any menu/overlay) */}
      {isActiveSlide && (
      <div
        className={`relative z-50 shrink-0 w-full pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col justify-end pointer-events-auto ${
          isChoicePhase || isSummaryPhase || isCutscenePhase
            ? 'pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:px-6'
            : 'pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:px-6 md:px-8 lg:px-6'
        }`}
      >
        <div className="w-full max-w-[900px] mx-auto">
        {!isPaidUnlocked && mode === 'episode' && episode ? (
          <div className="bg-[#120b20]/96 border border-amber-400/50 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xl backdrop-blur-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-amber-300 font-semibold">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Season {episode.season} · Episode {episode.episodeInSeason} — Full Game ($9.99)
                  </span>
                </div>
                <h3 className="font-display font-bold text-base sm:text-lg text-white truncate">
                  {episode.title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Season 1 (Episodes 1–12) is free to play. Unlock Seasons 2–25 (all 300 episodes), VIP badge &amp; all Designer Outfits with a single $9.99 one-time purchase.
                </p>
              </div>

              <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onUnlockAudio();
                    onOpenVipStore?.();
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-[#ec4899] to-purple-500 hover:brightness-110 text-white font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#ec4899]/25 transition-all whitespace-nowrap"
                >
                  <Crown className="w-4 h-4 text-white" />
                  <span>Unlock Full Game · $9.99</span>
                </button>
              </div>
            </div>
          </div>
        ) : isChoicePhase && episode && activeChoiceCheckpoint ? (
          <div
            onMouseEnter={() => {
              choiceHoverPauseRef.current = true;
            }}
            onMouseLeave={() => {
              choiceHoverPauseRef.current = false;
            }}
            onTouchStart={() => {
              choiceHoverPauseRef.current = true;
            }}
            className="bg-[#110b1c]/95 border border-[#ec4899]/60 rounded-xl p-2.5 sm:p-3 space-y-2 shadow-2xl backdrop-blur-md max-w-xl sm:max-w-2xl mx-auto w-full max-h-[60dvh] overflow-y-auto"
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="text-[10px] font-mono-num font-bold text-[#f472b6] uppercase tracking-wider">
                {activeChoiceCheckpoint.promptBanner}
              </div>
              <div className="flex items-center gap-2">
                {choiceCountdown !== null && isAutoPlay && (
                  <>
                    <span className="text-[10px] font-mono-num font-bold text-emerald-300">
                      {choiceTimerPaused
                        ? `Timer Held (${choiceCountdown}s)`
                        : `Take your time · ${choiceCountdown}s`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setChoiceTimerPaused((p) => !p)}
                      className={`min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                        choiceTimerPaused
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                          : 'bg-white/10 border-white/15 text-slate-200 hover:text-white'
                      }`}
                    >
                      {choiceTimerPaused ? 'Resume Timer' : 'Hold Timer'}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleReplayScene}
                  title="Replay Scene from Line 1"
                  className="min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[10.5px] font-bold text-slate-200 hover:text-white flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Replay Scene</span>
                </button>
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((step) => (
                    <span
                      key={step}
                      className={`w-4 h-1 rounded-full ${
                        step <= activeChoiceCheckpoint.stageIndex
                          ? 'bg-[#ec4899]'
                          : 'bg-white/15'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <h3 className="text-xs sm:text-sm font-extrabold text-white">
              Choose your move — the cast remembers every alliance & betrayal:
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {activeChoiceCheckpoint.options.slice(0, 3).map((opt) => (
                <button
                  key={opt.optionCode}
                  type="button"
                  onClick={() => handleSelectStageChoice(opt)}
                  className="min-h-[44px] text-left bg-[#1e1128] hover:bg-[#2c163b] active:scale-[0.99] border border-white/15 hover:border-[#ec4899] rounded-xl p-2.5 sm:p-3 transition-all flex flex-col justify-between gap-1.5 select-none"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-bold text-[#f472b6]">
                      <span className="flex items-center gap-1">
                        {opt.optionCode === 'A' ? (
                          <Flame className="w-3 h-3 text-rose-400" />
                        ) : opt.optionCode === 'B' ? (
                          <ShieldAlert className="w-3 h-3 text-purple-300" />
                        ) : (
                          <Sparkles className="w-3 h-3 text-amber-300" />
                        )}
                        OPTION {opt.optionCode}
                      </span>
                    </div>
                    <div className="text-[11px] font-extrabold text-amber-200">{opt.title}</div>
                    <p className="text-[10.5px] text-slate-200 leading-snug line-clamp-3 sm:line-clamp-none">{opt.actionText}</p>
                  </div>
                  <div className="pt-1 border-t border-white/10 text-[9px] font-semibold text-purple-200/90 flex items-center justify-between gap-2">
                    <span className="truncate">{opt.eventModeLabel}</span>
                    <span className="text-[#f472b6] shrink-0">Choose →</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : isSummaryPhase && episode && stage3Branch ? (
          <div className="bg-[#120c1d]/95 border border-emerald-400/50 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xl max-h-[64dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                ✓ {episode.code} WATCHED · ALL 3 DECISIONS SAVED TO CONTINUITY VAULT
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleExplicitReplayEpisode(false);
                }}
                title="Replay Episode from the beginning"
                className="min-h-[36px] px-3 py-1 rounded-lg bg-[#1d152e] hover:bg-[#2a1f42] text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay Episode</span>
              </button>
            </div>

            <h3 className="text-xl sm:text-2xl font-extrabold text-white">
              {stage3Branch.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {stage3Branch.memorySummary}
            </p>
            {episode.seasonCliffhangerText && (
              <p className="text-xs text-amber-200 bg-amber-500/10 border border-amber-400/30 rounded-xl p-2.5">
                {episode.seasonCliffhangerText}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 font-mono-num">
              <div className="bg-[#1b1429] rounded-xl p-2.5 border border-white/10">
                <div className="text-[10px] text-slate-400">Drama</div>
                <div className="text-sm sm:text-base font-bold text-[#f472b6]">
                  +{stage3Branch.dramaDelta}
                </div>
              </div>
              <div className="bg-[#1b1429] rounded-xl p-2.5 border border-white/10">
                <div className="text-[10px] text-slate-400">Clout</div>
                <div className="text-sm sm:text-base font-bold text-amber-300">
                  +{stage3Branch.popularityDelta}
                </div>
              </div>
            </div>

            {/* Replay Fight in Slow Motion */}
            {onTriggerCinematicFight && (
              <button
                type="button"
                onClick={() => {
                  onTriggerCinematicFight({
                    id: `fight_ep_${episode.id}`,
                    fighter1Id: sceneCast[0] || 'carmen',
                    fighter2Id: sceneCast[1] || 'jayda',
                    venueId: episode.venueId,
                    seasonNumber: episode.season,
                    episodeNumber: episode.episodeInSeason,
                    headline: `Showdown: ${episode.title}`,
                    triggerCause: stage3Branch.title,
                    fighter1Taunt: 'You had all that tough-ass energy behind closed doors, now stand on that shit right here!',
                    fighter2Taunt: 'I stand on every damn word I said, so bring whatever you got, bitch!',
                    bystanderIds: sceneCast.slice(2),
                    confessional1Quote:
                      'She thought I was bluffing until I got right in her face. Don’t ever play with me like that on camera.',
                    confessional2Quote:
                      'She lunged at me over some bullshit. Security had to pull us apart because I wasn’t backing my ass down.',
                  });
                }}
                className="w-full min-h-[42px] py-2 px-4 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/50 text-purple-200 hover:text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-all shadow-md"
              >
                <RotateCcw className="w-3.5 h-3.5 text-purple-300" />
                <span>🎬 Replay Fight (Slow Motion 0.5x)</span>
              </button>
            )}

            {onOpenPoetsCorner &&
              shouldTriggerPoetsCornerAfterEpisode(
                episode,
                stage3Branch,
                loadPoetsArchive()
              ) && (
                <button
                  type="button"
                  onClick={() => {
                    onUnlockAudio();
                    audioEngine.stopSpeech();
                    onOpenPoetsCorner({
                      episode,
                      branch: stage3Branch,
                      autoStartTheater: true,
                      onAfterComplete: () => {
                        if (!epRecordRef.current.completedInRun) {
                          progression.markEpisodeCompletedInRun(
                            reelId,
                            episode.id,
                            episode.season
                          );
                          onCompleteEpisode(episode, stage3Branch);
                        }
                        if (episode.id >= TOTAL_FRANCHISE_EPISODES) {
                          return;
                        }
                        onAdvanceRef.current(episode);
                      },
                    });
                  }}
                  className="w-full min-h-[46px] py-2.5 px-5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 hover:text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Feather className="w-4 h-4 text-amber-300" />
                  <span>
                    {episode.isReunionEpisode || episode.episodeInSeason === 12
                      ? 'Reunion Finale · Poets (Ty & Mary) → Comedians (Dezi & Letta)'
                      : 'Dramatic Milestone · Enter The Poet’s Corner (Ty & Mary)'}
                  </span>
                </button>
              )}

            {onOpenComedyStage &&
              (episode.isReunionEpisode || episode.episodeInSeason === 12) &&
              loadPoetsArchive().some(
                (a) =>
                  a.seasonNumber === episode.season &&
                  a.triggerType === 'reunion_finale'
              ) && (
                <button
                  type="button"
                  onClick={() => {
                    onUnlockAudio();
                    audioEngine.stopSpeech();
                    onOpenComedyStage({
                      episode,
                      branch: stage3Branch,
                      autoStartTheater: true,
                      onAfterComplete: () => {
                        if (!epRecordRef.current.completedInRun) {
                          progression.markEpisodeCompletedInRun(
                            reelId,
                            episode.id,
                            episode.season
                          );
                          onCompleteEpisode(episode, stage3Branch);
                        }
                        if (episode.id >= TOTAL_FRANCHISE_EPISODES) {
                          return;
                        }
                        onAdvanceRef.current(episode);
                      },
                    });
                  }}
                  className="w-full min-h-[44px] py-2 px-5 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-400/60 text-orange-200 hover:text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-orange-300" />
                  <span>Replay Post-Poetry Comedy Finale (Dezi &amp; Letta)</span>
                </button>
              )}

            <button
              type="button"
              onClick={() => {
                const now = Date.now();
                if (now < summaryContinueLockRef.current) return;
                summaryContinueLockRef.current = now + 800;
                onUnlockAudio();
                audioEngine.stopSpeech();
                if (!epRecordRef.current.completedInRun) {
                  progression.markEpisodeCompletedInRun(reelId, episode.id, episode.season);
                  onCompleteEpisode(episode, stage3Branch);
                }
                if (episode.id >= TOTAL_FRANCHISE_EPISODES) {
                  handleExplicitReplayEpisode(false);
                  return;
                }
                // Advance to next episode cleanly WITHOUT resetting this episode's beatIndex
                onAdvanceRef.current(episode);
              }}
              className="w-full min-h-[46px] py-2.5 px-5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {episode.id >= TOTAL_FRANCHISE_EPISODES
                  ? `Series Finale Complete · Replay Episode ${TOTAL_FRANCHISE_EPISODES}`
                  : isNextEpisodeLocked
                    ? episode.episodeInSeason === 12
                      ? `Unlock Season ${episode.season + 1} & Full Game ($9.99) →`
                      : `Unlock Full Game ($9.99) to Continue →`
                    : episode.episodeInSeason === 12
                      ? episode.season === 20
                        ? 'Continue to Season 21 Episode 1 (The Next Chapter) →'
                        : `Continue to Season ${episode.season + 1} Episode 1 →`
                      : `Continue to Season ${episode.season} Episode ${episode.episodeInSeason + 1} →`}
              </span>
            </button>
          </div>
        ) : (
          <div
            className={`relative z-50 pointer-events-auto border rounded-xl sm:rounded-2xl px-2.5 py-2 sm:px-4 sm:py-2.5 space-y-1.5 shadow-2xl backdrop-blur-md max-h-[30dvh] sm:max-h-[26dvh] md:max-h-[24dvh] overflow-y-auto ${
              displayedSpeakerId === 'narrator'
                ? 'bg-[#0f0817]/95 border-amber-400/60 shadow-[0_0_24px_rgba(245,158,11,0.25)]'
                : 'bg-[#0c0814]/92 border-white/20 shadow-[0_0_20px_rgba(0,0,0,0.65)]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1 border-b border-white/10">
              <div className="flex items-center gap-1.5 min-w-0">
                {displayedSpeakerId === 'narrator' ? (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-gradient-to-r from-amber-500 via-rose-600 to-purple-700 text-white font-black text-[11px] sm:text-xs tracking-wider border border-amber-300/80 uppercase">
                    <span>🎙️ NARRATOR</span>
                    <span className="hidden sm:inline text-[9.5px] font-bold text-amber-100 bg-black/35 px-1.5 py-0.2 rounded">
                      BROADCAST
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-600 via-fuchsia-600 to-purple-700 text-white font-black text-xs sm:text-sm tracking-wide border border-pink-400/80 uppercase shrink-0">
                      <span>{displayedSpeaker.name}</span>
                    </div>
                    <span className="text-[10px] sm:text-[11px] font-semibold text-pink-200/90 truncate">
                      {liveReactionOverride
                        ? liveReactionOverride.contextLabel
                        : `${displayedPersonality.title} · ${
                            EMOTION_LABELS[currentBeat?.emotion || 'confident']
                          }`}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0 relative z-50 pointer-events-auto">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    audioEngine.unlockAudio();
                    handleReplayCurrentVoice(e);
                  }}
                  title="Replay Last Line / Voice (keeps current scene & beat)"
                  aria-label="Replay last line voice"
                  className="relative z-50 min-h-[36px] sm:min-h-[32px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-[10.5px] font-bold text-slate-100 border border-white/20 flex items-center gap-1 transition-all cursor-pointer pointer-events-auto"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Replay Voice</span>
                </button>
                {beatIndex > 0 && !liveReactionOverride && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleExplicitReplayEpisode(false);
                    }}
                    title={mode === 'episode' ? 'Replay Episode from beginning' : 'Replay Scene from line 1'}
                    aria-label={mode === 'episode' ? 'Replay episode from beginning' : 'Replay scene from beginning'}
                    className="min-h-[36px] sm:min-h-[32px] px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-[10px] font-bold text-slate-200 border border-white/15 flex items-center gap-1 transition-all cursor-pointer pointer-events-auto"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span className="hidden sm:inline">{mode === 'episode' ? 'Replay Episode' : 'Replay Scene'}</span>
                    <span className="sm:hidden">{mode === 'episode' ? 'Ep' : 'Scene'}</span>
                  </button>
                )}
                <span className="text-[10px] sm:text-[11px] font-mono-num font-semibold text-slate-300">
                  {liveReactionOverride
                    ? 'LIVE'
                    : `${localBeatIndex + 1}/${localBeatCount}`}
                </span>
              </div>
            </div>

            {subtitlesEnabled ? (
              <p className="text-[clamp(12px,1.55dvh,14.5px)] font-medium text-slate-100 leading-snug">
                “{displayedSubtitleText}”
              </p>
            ) : (
              <p className="text-[11px] italic text-slate-400">
                Subtitles hidden — listening to character voice audio.
              </p>
            )}

            <div className="relative z-50 pointer-events-auto flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-white/10">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleAutoPlay}
                  title={
                    isAutoPlay
                      ? 'Auto Play is ON (Lines & episodes advance automatically) — Click to Pause'
                      : 'Auto Play is OFF (Manual pace) — Click to Enable'
                  }
                  className={`min-h-[44px] sm:min-h-[40px] px-2.5 sm:px-3 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-all whitespace-nowrap ${
                    isAutoPlay
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                      : 'bg-[#1b1429] border-white/20 text-slate-300 hover:text-white'
                  }`}
                >
                  {isAutoPlay ? (
                    <Play className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                  ) : (
                    <Pause className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  <span>{isAutoPlay ? 'Auto Play' : 'Auto: OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onUnlockAudio();
                    onTriggerCastFreestyle(sceneCast, activeBeatVenueMeta.name);
                  }}
                  className="min-h-[44px] sm:min-h-[40px] px-2.5 sm:px-3 py-1 rounded-lg bg-[#1b1429] hover:bg-[#271d3b] border border-amber-400/35 text-[11px] font-bold text-amber-200 flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Cast Freestyle</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 ml-auto">
                {localBeatIndex > 0 && !liveReactionOverride && (
                  <button
                    type="button"
                    onClick={handlePrevBeat}
                    title="Go back and replay previous dialogue line"
                    className="min-h-[44px] sm:min-h-[40px] px-2.5 sm:px-3 py-1 rounded-lg bg-[#1b1429] hover:bg-[#271d3b] border border-white/20 text-[11px] font-bold text-slate-200 hover:text-white flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <SkipBack className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleNextBeat}
                  className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-1 rounded-lg font-extrabold text-[11px] sm:text-xs flex items-center gap-1 transition-colors whitespace-nowrap ${
                    isBeatStalled
                      ? 'bg-amber-400 hover:bg-amber-300 text-[#120b1c] ring-2 ring-amber-200/70'
                      : 'bg-[#ec4899] hover:bg-[#db2777] text-white'
                  }`}
                >
                  <span>
                    {isBeatStalled
                      ? 'Force Advance'
                      : currentStep?.kind === 'dialogue' && !currentStep.isLastInScene
                        ? 'Next Line'
                        : mode === 'episode'
                          ? 'Next Decision'
                          : venueScene
                            ? 'Complete Showdown'
                            : 'Continue'}
                  </span>
                  <FastForward className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
      )}
    </section>
  );
};
