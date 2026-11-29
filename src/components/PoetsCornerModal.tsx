import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Feather,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CAST_ROSTER,
  POETS_ROSTER,
  resolveSafeVoiceProfile,
} from '../data/charactersAndVoices';
import {
  POETS_CORNER_BACKDROPS,
  POETS_CORNER_POEMS,
  POET_PROFILES,
} from '../data/poetsCornerLibrary';
import { audioEngine, MouthViseme } from '../services/audioAndVoice';
import {
  getEffectivePoemPiece,
  getVerbatimCreatorOverrides,
  loadPoetsArchive,
  savePoetArchiveEntry,
  saveVerbatimCreatorOverride,
  selectPoemForStoryMoment,
  verifyPoemContinuity,
} from '../services/poetMatchingEngine';
import { useActionLock, useStageWatchdog } from '../utils/qaFailsafes';
import { UNIFIED_POST_SPEECH_PAUSE_MS, useActiveAudioRefs } from '../utils/dialoguePlaybackGate';
import {
  CharacterId,
  CharacterRelationshipState,
  EpisodeChoiceBranch,
  EpisodeData,
  VenueId,
} from '../types/game';
import {
  PoemPiece,
  POETRY_CATEGORIES,
  PoetBackdropAngle,
  PoetId,
  PoetPerformanceFormat,
  PoetPoseId,
  PoetryArchiveEntry,
  PoetryCategory,
} from '../types/poets';
import { AnimatedCastCharacter } from './AnimatedCastCharacter';
import { CastPortraitImg } from './CastPortraitImg';

export type PoetsCornerTab = 'stage' | 'poets' | 'library' | 'archive';

type TheaterStep =
  | 'lobby'
  | 'host_intro'
  | 'lights_dim'
  | 'backstage_entrance'
  | 'poet_intro'
  | 'performing'
  | 'reaction_cutaway'
  | 'closing_beat';

interface PoetsCornerModalProps {
  isOpen: boolean;
  initialTab?: PoetsCornerTab;
  activeSeason: number;
  completedEpisodeIds: number[];
  relationships: Record<CharacterId, CharacterRelationshipState>;
  episodeContext?: EpisodeData | null;
  branchContext?: EpisodeChoiceBranch | null;
  autoStartTheater?: boolean;
  isMuted: boolean;
  mouthLevel: number;
  mouthViseme?: MouthViseme;
  speakingSpeakerId: string | null;
  onToggleMute: () => void;
  onAfterComplete?: (completedPoemTitle?: string) => void;
  onClose: () => void;
}

const FORMAT_LABELS: Record<PoetPerformanceFormat, string> = {
  ty_solo: 'Ty Solo',
  mary_solo: 'Mary Solo',
  ty_mary_duet: 'Ty & Mary Duet',
  two_perspectives: 'Two Perspectives',
  final_word: 'The Final Word',
};

function findPoseSpec(poseId: PoetPoseId) {
  for (const profile of Object.values(POET_PROFILES)) {
    const found = profile.poses.find((p) => p.id === poseId);
    if (found) return found;
  }
  return POET_PROFILES.ty_poet.poses[0];
}

export const PoetsCornerModal: React.FC<PoetsCornerModalProps> = ({
  isOpen,
  initialTab = 'stage',
  activeSeason,
  completedEpisodeIds,
  relationships,
  episodeContext,
  branchContext,
  autoStartTheater = false,
  isMuted,
  mouthLevel,
  mouthViseme = 'rest',
  speakingSpeakerId,
  onToggleMute,
  onAfterComplete,
  onClose,
}) => {
  useActiveAudioRefs();
  const [activeTab, setActiveTab] = useState<PoetsCornerTab>(initialTab);
  const [selectedFormat, setSelectedFormat] = useState<PoetPerformanceFormat | 'auto'>('auto');
  const [selectedBackdrop, setSelectedBackdrop] = useState<PoetBackdropAngle>('center_stage');
  const [activePoemId, setActivePoemId] = useState<string | null>(null);
  const [theaterStep, setTheaterStep] = useState<TheaterStep>('lobby');
  const [turnIndex, setTurnIndex] = useState(0);
  const [activeReactionIdx, setActiveReactionIdx] = useState<number | null>(null);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [archiveEntries, setArchiveEntries] = useState<PoetryArchiveEntry[]>(() =>
    loadPoetsArchive()
  );
  const [verbatimVersion, setVerbatimVersion] = useState(0);

  // Meet the Poets interactive state
  const [tyPreviewPoseIdx, setTyPreviewPoseIdx] = useState(0);
  const [maryPreviewPoseIdx, setMaryPreviewPoseIdx] = useState(0);
  const [editingSignatureId, setEditingSignatureId] = useState<
    'poem_ty_what_they_see' | 'poem_mary_conflict_within' | null
  >(null);
  const [verbatimDraftText, setVerbatimDraftText] = useState('');

  // Library filters & expandable poem text inspection
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<PoetryCategory | 'all'>('all');
  const [formatFilter, setFormatFilter] = useState<PoetPerformanceFormat | 'all'>('all');
  const [poetFilter, setPoetFilter] = useState<'all' | 'ty_poet' | 'mary_poet' | 'both'>('all');
  const [expandedArchiveKey, setExpandedArchiveKey] = useState<string | null>(null);
  const [expandedLibraryPoemId, setExpandedLibraryPoemId] = useState<string | null>(null);

  const [audioUnlocked, setAudioUnlocked] = useState<boolean>(() =>
    audioEngine.isAudioContextRunning()
  );
  const [snapCueFlash, setSnapCueFlash] = useState<string | null>(null);
  const snapFlashTimerRef = useRef<number | null>(null);
  const snapAudioCtxRef = useRef<AudioContext | null>(null);

  const playSlamFingerSnap = useCallback(() => {
    const reactions = [
      '🫰 *snap* · "Mmm…"',
      '🫰 *snap snap* · "Speak, sis!"',
      '🫰 *snap* · "Talk to ’em!"',
      '🫰 *snap snap* · "Felt that…"',
    ];
    const picked = reactions[Math.floor(Math.random() * reactions.length)];
    setSnapCueFlash(picked);
    if (snapFlashTimerRef.current !== null) {
      window.clearTimeout(snapFlashTimerRef.current);
    }
    snapFlashTimerRef.current = window.setTimeout(() => {
      setSnapCueFlash(null);
      snapFlashTimerRef.current = null;
    }, 1600);

    if (isMutedRef.current || typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!snapAudioCtxRef.current || snapAudioCtxRef.current.state === 'closed') {
        snapAudioCtxRef.current = new AudioCtx();
      }
      const ctx = snapAudioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      // Short, crisp bandpass-filtered noise burst emulating an acoustic finger-snap (isolated from TTS engine)
      const duration = 0.045;
      const sampleRate = ctx.sampleRate;
      const buffer = ctx.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const env = Math.exp(-i / (sampleRate * 0.008));
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2400;
      filter.Q.value = 2.8;
      const gain = ctx.createGain();
      gain.gain.value = 0.22;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    } catch {
      // Ignore WebAudio autoplay restrictions silently
    }
  }, []);

  useEffect(() => {
    return () => {
      if (snapFlashTimerRef.current !== null) {
        window.clearTimeout(snapFlashTimerRef.current);
      }
      if (snapAudioCtxRef.current && snapAudioCtxRef.current.state !== 'closed') {
        void snapAudioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const timerRef = useRef<number | null>(null);
  const autoAdvanceRef = useRef<boolean>(autoAdvance);
  const isMutedRef = useRef<boolean>(isMuted);
  const onAfterCompleteRef = useRef(onAfterComplete);
  const episodeContextRef = useRef(episodeContext);
  const wasOpenRef = useRef<boolean>(false);
  const [stageReplayNonce, setStageReplayNonce] = useState(0);
  const spokenStepKeyRef = useRef<string>('');
  const completedStepKeyRef = useRef<string>('');
  const prevStageReplayNonceRef = useRef<number>(0);
  const prevMutedRef = useRef<boolean>(isMuted);
  const prevAudioUnlockedRef = useRef<boolean>(audioUnlocked);
  const ownerKey = 'poets_corner_stage';

  autoAdvanceRef.current = autoAdvance;
  isMutedRef.current = isMuted;
  onAfterCompleteRef.current = onAfterComplete;
  episodeContextRef.current = episodeContext;

  useEffect(() => {
    return audioEngine.onAudioUnlocked(() => {
      setAudioUnlocked(true);
    });
  }, []);

  const clearScheduledAdvance = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Recompute library list cleanly whenever verbatim creator overrides update
  const effectivePoems = useMemo(() => {
    void verbatimVersion;
    return POETS_CORNER_POEMS.map((p) => getEffectivePoemPiece(p));
  }, [verbatimVersion]);

  const matchedStoryPoem = useMemo(() => {
    void verbatimVersion;
    return selectPoemForStoryMoment({
      activeSeason,
      episode: episodeContext,
      branch: branchContext,
      preferredFormat: selectedFormat,
      completedEpisodeIds,
      relationships,
    });
  }, [
    verbatimVersion,
    activeSeason,
    episodeContext,
    branchContext,
    selectedFormat,
    completedEpisodeIds,
    relationships,
  ]);

  const activePoem: PoemPiece = useMemo(() => {
    if (activePoemId) {
      const found = effectivePoems.find((p) => p.id === activePoemId);
      if (found) return found;
    }
    return matchedStoryPoem;
  }, [activePoemId, effectivePoems, matchedStoryPoem]);

  const activeTurn = activePoem.turns[turnIndex] || activePoem.turns[0];
  const activeReaction =
    activeReactionIdx !== null ? activePoem.reactionShots[activeReactionIdx] : null;

  const stopPoetAudio = useCallback(() => {
    clearScheduledAdvance();
    audioEngine.stopSpeechIfOwner(ownerKey);
    audioEngine.setPoetAmbienceMode('none');
  }, [clearScheduledAdvance]);

  // Reset modal entry cleanly only when modal opens / closes
  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      spokenStepKeyRef.current = '';
      completedStepKeyRef.current = '';
      stopPoetAudio();
      setTheaterStep('lobby');
      setTurnIndex(0);
      setActiveReactionIdx(null);
      return;
    }
    if (wasOpenRef.current) {
      return;
    }
    wasOpenRef.current = true;
    spokenStepKeyRef.current = '';
    completedStepKeyRef.current = '';
    audioEngine.unlockAudio();
    setActiveTab(initialTab);
    setArchiveEntries(loadPoetsArchive());
    setSelectedBackdrop(matchedStoryPoem.backdropAngle);
    if (autoStartTheater) {
      setAutoAdvance(true);
      autoAdvanceRef.current = true;
      setActivePoemId(matchedStoryPoem.id);
      setTurnIndex(0);
      setActiveReactionIdx(null);
      setTheaterStep('host_intro');
    } else {
      setTheaterStep('lobby');
    }
  }, [isOpen, initialTab, autoStartTheater, matchedStoryPoem.id, matchedStoryPoem.backdropAngle, stopPoetAudio]);

  useEffect(() => {
    return () => {
      stopPoetAudio();
    };
  }, [stopPoetAudio]);

  const logPoemPerformance = useCallback(
    (poem: PoemPiece) => {
      const subj = poem.subjectCharacterId
        ? CAST_ROSTER[poem.subjectCharacterId]?.name
        : undefined;
      const poetName =
        poem.poetId === 'both'
          ? 'Ty & Mary'
          : poem.poetId === 'ty_poet'
            ? 'Ty'
            : 'Mary';
      const poetLabel =
        poem.poetId === 'both'
          ? 'Ty & Mary'
          : poem.poetId === 'ty_poet'
            ? 'Ty (The Unfiltered Truth)'
            : 'Mary (The Emotional Truth)';
      const fullText =
        poem.originalPoemText ||
        poem.turns.map((t) => t.lines.join('\n')).join('\n\n');
      const themes = [poem.category, ...(poem.secondaryCategories || [])];
      const storylineEvent = episodeContext
        ? `${episodeContext.code}: ${episodeContext.title}${
            branchContext?.eventModeLabel ? ` · ${branchContext.eventModeLabel}` : ''
          }`
        : `Season ${activeSeason} · Special Poet's Corner Performance`;
      const updated = savePoetArchiveEntry({
        poemId: poem.id,
        title: poem.title,
        poetName,
        poetLabel,
        category: poem.category,
        themes,
        emotionalContext: poem.emotionalContext || poem.continuityNote,
        originalPoemText: fullText,
        additionalSections: poem.additionalSections?.map((sec) => ({
          id: sec.id,
          title: sec.title,
          themeContext: sec.themeContext,
          text: sec.text,
        })),
        performanceFormat: poem.performanceFormat,
        seasonNumber: episodeContext?.season || activeSeason,
        episodeInSeason: episodeContext?.episodeInSeason,
        storylineEvent,
        performedAt: Date.now(),
        triggerType: poem.triggerType,
        subjectName: subj,
      });
      setArchiveEntries(updated);
    },
    [activeSeason, branchContext, episodeContext]
  );

  const resolvePoetVoiceProfile = useCallback((speakerId: string) => {
    return resolveSafeVoiceProfile(speakerId);
  }, []);

  const getMutedReadingDelayMs = useCallback((text: string) => {
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return Math.min(5500, Math.max(2500, words * 200));
  }, []);

  const prefetchPoemLookahead = useCallback(
    (poem: PoemPiece, step: TheaterStep, currentTurnIdx: number) => {
      const introPoetId: PoetId = poem.poetId === 'mary_poet' ? 'mary_poet' : 'ty_poet';
      const closerId: PoetId =
        poem.poetId === 'mary_poet'
          ? 'mary_poet'
          : poem.turns[poem.turns.length - 1]?.poetId || 'ty_poet';

      const prefetchTurn = (idx: number, highPriority: boolean) => {
        const t = poem.turns[idx];
        if (!t) return;
        audioEngine.prefetchCharacterLine({
          speakerId: t.poetId,
          text: t.lines.join(' '),
          voiceProfile: resolvePoetVoiceProfile(t.poetId),
          voiceDirection: t.voiceDirection,
          emotion:
            t.emotion === 'angry' ||
            t.emotion === 'shocked' ||
            t.emotion === 'amused' ||
            t.emotion === 'suspicious'
              ? t.emotion
              : 'confident',
          gesture: 'idle',
          highPriority,
        });
      };

      if (step === 'host_intro' || step === 'lights_dim' || step === 'backstage_entrance') {
        audioEngine.prefetchCharacterLine({
          speakerId: introPoetId,
          text: poem.poetIntroLine,
          voiceProfile: resolvePoetVoiceProfile(introPoetId),
          voiceDirection:
            introPoetId === 'ty_poet'
              ? 'Direct eye contact into the room before delivering spoken word.'
              : 'Soft breath before speaking emotional truth under blue light.',
          emotion: 'confident',
          gesture: 'idle',
          highPriority: true,
        });
        prefetchTurn(0, true);
        prefetchTurn(1, false);
      } else if (step === 'poet_intro') {
        prefetchTurn(0, true);
        prefetchTurn(1, false);
        prefetchTurn(2, false);
      } else if (step === 'performing') {
        const reaction = poem.reactionShots.find(
          (r) => r.triggerAfterTurnIndex === currentTurnIdx
        );
        if (reaction) {
          audioEngine.prefetchCharacterLine({
            speakerId: reaction.characterId,
            text: reaction.reactionLine,
            voiceProfile: resolvePoetVoiceProfile(reaction.characterId),
            voiceDirection: 'Spontaneous whispered reaction from the velvet audience couch.',
            emotion:
              reaction.emotion === 'angry' ||
              reaction.emotion === 'shocked' ||
              reaction.emotion === 'amused' ||
              reaction.emotion === 'suspicious'
                ? reaction.emotion
                : 'confident',
            gesture: 'idle',
            highPriority: true,
          });
        }
        prefetchTurn(currentTurnIdx + 1, !reaction);
        prefetchTurn(currentTurnIdx + 2, false);
        if (currentTurnIdx >= poem.turns.length - 2) {
          audioEngine.prefetchCharacterLine({
            speakerId: closerId,
            text: poem.closingLine,
            voiceProfile: resolvePoetVoiceProfile(closerId),
            voiceDirection: 'Resonant final line lingering as stage applause swells quietly.',
            emotion: 'confident',
            gesture: 'idle',
            highPriority: currentTurnIdx === poem.turns.length - 1 && !reaction,
          });
        }
      } else if (step === 'reaction_cutaway') {
        if (currentTurnIdx < poem.turns.length - 1) {
          prefetchTurn(currentTurnIdx + 1, true);
          prefetchTurn(currentTurnIdx + 2, false);
        } else {
          audioEngine.prefetchCharacterLine({
            speakerId: closerId,
            text: poem.closingLine,
            voiceProfile: resolvePoetVoiceProfile(closerId),
            voiceDirection: 'Resonant final line lingering as stage applause swells quietly.',
            emotion: 'confident',
            gesture: 'idle',
            highPriority: true,
          });
        }
      }
    },
    [resolvePoetVoiceProfile]
  );

  const speakStageLine = useCallback(
    (params: {
      speakerId: string;
      text: string;
      voiceDirection?: string;
      emotion?: 'confident' | 'angry' | 'amused' | 'shocked' | 'suspicious';
      lineLockKey?: string;
      forceRestart?: boolean;
      onComplete?: () => void;
    }) => {
      clearScheduledAdvance();
      const {
        speakerId,
        text,
        voiceDirection,
        emotion = 'confident',
        lineLockKey,
        forceRestart = false,
        onComplete,
      } = params;
      const vp = resolvePoetVoiceProfile(speakerId);

      audioEngine.speakCharacterLine({
        speakerId,
        text,
        voiceProfile: vp,
        voiceDirection,
        emotion,
        gesture: 'idle',
        ownerKey,
        lineLockKey,
        forceRestart,
        onEnd: () => {
          if (onComplete) {
            onComplete();
          }
        },
      });
    },
    [clearScheduledAdvance, resolvePoetVoiceProfile]
  );

  // Orchestrate the 11-step theater choreography cleanly when stepping through stages
  const advanceTheaterStep = useCallback(() => {
    clearScheduledAdvance();
    audioEngine.stopSpeechIfOwner(ownerKey);
    completedStepKeyRef.current = '';

    if (theaterStep === 'host_intro') {
      setTheaterStep('lights_dim');
    } else if (theaterStep === 'lights_dim') {
      setTheaterStep('backstage_entrance');
    } else if (theaterStep === 'backstage_entrance') {
      setTheaterStep('poet_intro');
    } else if (theaterStep === 'poet_intro') {
      setTurnIndex(0);
      setActiveReactionIdx(null);
      setTheaterStep('performing');
    } else if (theaterStep === 'performing') {
      const reactionIdx = activePoem.reactionShots.findIndex(
        (r) => r.triggerAfterTurnIndex === turnIndex
      );
      if (reactionIdx >= 0 && activeReactionIdx !== reactionIdx) {
        setActiveReactionIdx(reactionIdx);
        setTheaterStep('reaction_cutaway');
        return;
      }
      if (turnIndex < activePoem.turns.length - 1) {
        setTurnIndex((i) => i + 1);
      } else {
        logPoemPerformance(activePoem);
        setTheaterStep('closing_beat');
      }
    } else if (theaterStep === 'reaction_cutaway') {
      setActiveReactionIdx(null);
      if (turnIndex < activePoem.turns.length - 1) {
        setTurnIndex((i) => i + 1);
        setTheaterStep('performing');
      } else {
        logPoemPerformance(activePoem);
        setTheaterStep('closing_beat');
      }
    }
  }, [
    activePoem,
    activeReactionIdx,
    clearScheduledAdvance,
    logPoemPerformance,
    theaterStep,
    turnIndex,
  ]);

  const advanceTheaterStepRef = useRef(advanceTheaterStep);
  advanceTheaterStepRef.current = advanceTheaterStep;

  const { runLocked } = useActionLock(400);
  const completedCallbackLockRef = useRef<boolean>(false);
  const activePoemRef = useRef(activePoem);
  const activeTurnRef = useRef(activeTurn);
  const activeReactionRef = useRef(activeReaction);
  activePoemRef.current = activePoem;
  activeTurnRef.current = activeTurn;
  activeReactionRef.current = activeReaction;

  const buildPoetLineKey = useCallback(
    (poemId: string, step: TheaterStep, tIdx: number, rIdx: number | null) => {
      const seasonId = episodeContext?.season ?? activeSeason ?? 1;
      const episodeId = episodeContext?.id ?? 0;
      return `${seasonId}-${episodeId}-poets_${poemId}_${step}-${tIdx}_${rIdx ?? 'none'}`;
    },
    [activeSeason, episodeContext?.id, episodeContext?.season]
  );

  useEffect(() => {
    if (isOpen) {
      completedCallbackLockRef.current = false;
    }
  }, [isOpen, activePoem.id]);

  // 10-second soft-lock watchdog: unlocks Force Continue UI & only auto-advances if already completed (NEVER double-speaks!)
  const { stalled: isPoetStepStalled } = useStageWatchdog(
    `${activePoem.id}:${theaterStep}:${turnIndex}:${activeReactionIdx ?? 'none'}`,
    Boolean(isOpen && activeTab === 'stage' && theaterStep !== 'lobby' && theaterStep !== 'closing_beat'),
    10000,
    () => {
      if (
        !autoAdvanceRef.current ||
        !audioEngine.isAudioContextRunning() ||
        audioEngine.isCurrentlySpeaking() ||
        audioEngine.hasPendingBlockedTurn() ||
        audioEngine.hasFailedTurn() ||
        timerRef.current !== null
      ) {
        return;
      }
      const stepCompleted =
        completedStepKeyRef.current !== '' &&
        completedStepKeyRef.current === spokenStepKeyRef.current;
      if (stepCompleted) {
        advanceTheaterStepRef.current();
      }
    }
  );

  useEffect(() => {
    prevMutedRef.current = isMuted;
    prevAudioUnlockedRef.current = audioUnlocked;

    if (!isOpen || activeTab !== 'stage' || theaterStep === 'lobby') {
      return;
    }

    const poem = activePoemRef.current;
    const turn = activeTurnRef.current;
    const reaction = activeReactionRef.current;
    const currentLineKey = buildPoetLineKey(poem.id, theaterStep, turnIndex, activeReactionIdx);

    const isExplicitStageReplay = stageReplayNonce !== prevStageReplayNonceRef.current;
    if (isExplicitStageReplay) {
      prevStageReplayNonceRef.current = stageReplayNonce;
    }

    // STRICT LINE-ID DEDUPLICATION LOCK: abort immediately if this exact composite line already triggered
    if (!isExplicitStageReplay && spokenStepKeyRef.current === currentLineKey) {
      return;
    }
    spokenStepKeyRef.current = currentLineKey;

    const effectiveLineKey = isExplicitStageReplay
      ? `${currentLineKey}_r${stageReplayNonce}`
      : currentLineKey;

    clearScheduledAdvance();
    prefetchPoemLookahead(poem, theaterStep, turnIndex);

    const scheduleStepAdvance = (spokenText: string, unmutedDelayMs: number, alwaysAdvance = false) => {
      if (!alwaysAdvance && !autoAdvanceRef.current) return;
      clearScheduledAdvance();
      const effectiveMuted = isMutedRef.current && audioEngine.getSettings().isMuted;
      const delayMs = effectiveMuted
        ? getMutedReadingDelayMs(spokenText)
        : Math.max(300, Math.min(500, unmutedDelayMs));
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (!alwaysAdvance && !autoAdvanceRef.current) return;
        if (!effectiveMuted && audioEngine.isCurrentlySpeaking()) return;
        advanceTheaterStepRef.current();
      }, delayMs);
    };

    if (theaterStep === 'host_intro') {
      audioEngine.setPoetAmbienceMode('none');
      speakStageLine({
        speakerId: 'narrator',
        text: poem.hostAnnouncement,
        voiceDirection: 'Warm reality-TV stage host lowering the lights for spoken word.',
        lineLockKey: effectiveLineKey,
        forceRestart: isExplicitStageReplay,
        onComplete: () => {
          completedStepKeyRef.current = currentLineKey;
          // Always automatically hand off from Narrator intro to the poet's performance after clean post-speech pause
          scheduleStepAdvance(poem.hostAnnouncement, UNIFIED_POST_SPEECH_PAUSE_MS, true);
        },
      });
    } else if (theaterStep === 'lights_dim') {
      audioEngine.setPoetAmbienceMode(poem.ambienceMood);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        advanceTheaterStepRef.current();
      }, 650);
    } else if (theaterStep === 'backstage_entrance') {
      audioEngine.setPoetAmbienceMode(poem.ambienceMood);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        advanceTheaterStepRef.current();
      }, 750);
    } else if (theaterStep === 'poet_intro') {
      audioEngine.setPoetAmbienceMode(poem.ambienceMood);
      const introPoetId: PoetId =
        poem.poetId === 'mary_poet' ? 'mary_poet' : 'ty_poet';
      speakStageLine({
        speakerId: introPoetId,
        text: poem.poetIntroLine,
        voiceDirection:
          introPoetId === 'ty_poet'
            ? 'Direct eye contact into the room before delivering spoken word.'
            : 'Soft breath before speaking emotional truth under blue light.',
        lineLockKey: effectiveLineKey,
        forceRestart: isExplicitStageReplay,
        onComplete: () => {
          completedStepKeyRef.current = currentLineKey;
          // Seamlessly flow from poet intro directly into stanza 1
          scheduleStepAdvance(poem.poetIntroLine, 260, true);
        },
      });
    } else if (theaterStep === 'performing' && turn) {
      audioEngine.setPoetAmbienceMode(poem.ambienceMood);
      const fullTurnSpeech = turn.lines.join(' ');
      speakStageLine({
        speakerId: turn.poetId,
        text: fullTurnSpeech,
        voiceDirection: turn.voiceDirection,
        emotion:
          turn.emotion === 'angry' ||
          turn.emotion === 'shocked' ||
          turn.emotion === 'amused' ||
          turn.emotion === 'suspicious'
            ? turn.emotion
            : 'confident',
        lineLockKey: effectiveLineKey,
        forceRestart: isExplicitStageReplay,
        onComplete: () => {
          completedStepKeyRef.current = currentLineKey;
          scheduleStepAdvance(fullTurnSpeech, 500, false);
        },
      });
    } else if (theaterStep === 'reaction_cutaway' && reaction) {
      speakStageLine({
        speakerId: reaction.characterId,
        text: reaction.reactionLine,
        voiceDirection: 'Spontaneous whispered reaction from the velvet audience couch.',
        emotion:
          reaction.emotion === 'angry' ||
          reaction.emotion === 'shocked' ||
          reaction.emotion === 'amused' ||
          reaction.emotion === 'suspicious'
            ? reaction.emotion
            : 'confident',
        lineLockKey: effectiveLineKey,
        forceRestart: isExplicitStageReplay,
        onComplete: () => {
          completedStepKeyRef.current = currentLineKey;
          scheduleStepAdvance(reaction.reactionLine, 500, false);
        },
      });
    } else if (theaterStep === 'closing_beat') {
      audioEngine.setPoetAmbienceMode(poem.ambienceMood);
      const closerId: PoetId =
        poem.poetId === 'mary_poet'
          ? 'mary_poet'
          : poem.turns[poem.turns.length - 1]?.poetId || 'ty_poet';
      speakStageLine({
        speakerId: closerId,
        text: poem.closingLine,
        voiceDirection: 'Resonant final line lingering as stage applause swells quietly.',
        lineLockKey: effectiveLineKey,
        forceRestart: isExplicitStageReplay,
        onComplete: () => {
          completedStepKeyRef.current = currentLineKey;
          if (autoAdvanceRef.current && onAfterCompleteRef.current) {
            clearScheduledAdvance();
            const effectiveMuted = isMutedRef.current && audioEngine.getSettings().isMuted;
            const delayMs = effectiveMuted
              ? getMutedReadingDelayMs(poem.closingLine)
              : 900;
            timerRef.current = window.setTimeout(() => {
              timerRef.current = null;
              if (!autoAdvanceRef.current) return;
              stopPoetAudio();
              onAfterCompleteRef.current?.(poem.title);
            }, delayMs);
          }
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isOpen,
    activeTab,
    theaterStep,
    turnIndex,
    activeReactionIdx,
    activePoem.id,
    isMuted,
    stageReplayNonce,
  ]);

  // Clear pending Auto-Play timeout immediately when paused; resume seamlessly when re-enabled after line finished
  useEffect(() => {
    if (!autoAdvance) {
      clearScheduledAdvance();
      return;
    }
    if (!isOpen || activeTab !== 'stage') return;
    const stepAlreadyCompleted =
      completedStepKeyRef.current !== '' &&
      completedStepKeyRef.current === spokenStepKeyRef.current;
    if (!stepAlreadyCompleted) return;
    if (
      (theaterStep === 'performing' || theaterStep === 'reaction_cutaway') &&
      !audioEngine.isCurrentlySpeaking() &&
      timerRef.current === null
    ) {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (!autoAdvanceRef.current) return;
        advanceTheaterStepRef.current();
      }, 320);
    } else if (
      theaterStep === 'closing_beat' &&
      onAfterCompleteRef.current &&
      !audioEngine.isCurrentlySpeaking() &&
      timerRef.current === null
    ) {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (!autoAdvanceRef.current) return;
        stopPoetAudio();
        onAfterCompleteRef.current?.(activePoemRef.current.title);
      }, 500);
    }
  }, [autoAdvance, isOpen, activeTab, theaterStep, clearScheduledAdvance, stopPoetAudio]);

  const startPerformance = (poem: PoemPiece) => {
    runLocked(() => {
      audioEngine.unlockAudio();
      if (isMuted) {
        audioEngine.updateSettings({ isMuted: false });
        onToggleMute();
      }
      audioEngine.clearLineLock();
      stopPoetAudio();
      spokenStepKeyRef.current = '';
      completedStepKeyRef.current = '';
      setActivePoemId(poem.id);
      setSelectedBackdrop(poem.backdropAngle);
      setTurnIndex(0);
      setActiveReactionIdx(null);
      setActiveTab('stage');
      setTheaterStep('host_intro');
      setStageReplayNonce((n) => n + 1);
    }, 200);
  };

  const handleOpenVerbatimEditor = (
    poemId: 'poem_ty_what_they_see' | 'poem_mary_conflict_within'
  ) => {
    const overrides = getVerbatimCreatorOverrides();
    setVerbatimDraftText(overrides[poemId]?.rawText || '');
    setEditingSignatureId(poemId);
  };

  const handleSaveVerbatim = () => {
    if (!editingSignatureId) return;
    saveVerbatimCreatorOverride(editingSignatureId, verbatimDraftText);
    setVerbatimVersion((v) => v + 1);
    setEditingSignatureId(null);
  };

  const filteredLibraryPoems = useMemo(() => {
    return effectivePoems.filter((poem) => {
      if (categoryFilter !== 'all' && poem.category !== categoryFilter) {
        if (!poem.secondaryCategories?.includes(categoryFilter)) return false;
      }
      if (formatFilter !== 'all' && poem.performanceFormat !== formatFilter) {
        return false;
      }
      if (poetFilter !== 'all' && poem.poetId !== poetFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${poem.title} ${poem.category} ${poem.continuityNote} ${poem.relatedCharacterIds.join(
          ' '
        )}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, effectivePoems, formatFilter, poetFilter, searchQuery]);

  if (!isOpen) return null;

  // Stage visuals based on current theater step
  const stageBackdropId: PoetBackdropAngle =
    theaterStep === 'backstage_entrance'
      ? 'backstage_entrance'
      : theaterStep === 'reaction_cutaway'
        ? 'mic_audience_pov'
        : theaterStep === 'lobby'
          ? selectedBackdrop
          : activePoem.backdropAngle;

  const backdropMeta = POETS_CORNER_BACKDROPS[stageBackdropId] || POETS_CORNER_BACKDROPS.center_stage;
  const currentPoseSpec = activeTurn ? findPoseSpec(activeTurn.poseId) : POET_PROFILES.ty_poet.poses[0];
  const showingBothPoets =
    activePoem.poetId === 'both' ||
    activePoem.performanceFormat === 'ty_mary_duet' ||
    activePoem.performanceFormat === 'two_perspectives';

  const tyTurnForDual =
    activePoem.turns.find((t) => t.poetId === 'ty_poet') || activePoem.turns[0];
  const maryTurnForDual =
    activePoem.turns.find((t) => t.poetId === 'mary_poet') || activePoem.turns[0];
  const tyDualPose = findPoseSpec(
    activeTurn?.poetId === 'ty_poet' ? activeTurn.poseId : tyTurnForDual?.poseId || 'ty_red_blazer'
  );
  const maryDualPose = findPoseSpec(
    activeTurn?.poetId === 'mary_poet'
      ? activeTurn.poseId
      : maryTurnForDual?.poseId || 'mary_emerald_gown'
  );

  return (
    <div className="fixed inset-0 z-[70] bg-[#07040b] text-slate-100 flex flex-col h-[100dvh] overflow-hidden">
      {/* Top Theater Navigation Bar */}
      <header className="relative z-30 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-[#0c0712]/95 border-b border-amber-500/25 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-gradient-to-br from-amber-500/25 to-rose-700/35 border border-amber-400/50 flex items-center justify-center shrink-0">
            <Feather className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="hidden sm:block text-[10px] font-semibold tracking-widest uppercase text-amber-300/90 truncate">
              Baddies to Boardrooms · Spoken-Word Stage
            </div>
            <h1 className="text-sm sm:text-lg font-display font-black tracking-tight text-white truncate">
              THE POET&apos;S CORNER
            </h1>
          </div>
        </div>

        {/* Section Tabs */}
        <nav className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'stage', label: 'Stage', icon: <Mic className="w-3.5 h-3.5" /> },
              { id: 'poets', label: 'Meet Poets', icon: <Users className="w-3.5 h-3.5" /> },
              { id: 'library', label: `Library (${effectivePoems.length})`, icon: <BookOpen className="w-3.5 h-3.5" /> },
              {
                id: 'archive',
                label: `Archive (${archiveEntries.length})`,
                icon: <Archive className="w-3.5 h-3.5" />,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id !== 'stage') {
                  stopPoetAudio();
                  setTheaterStep('lobby');
                }
                setActiveTab(tab.id);
              }}
              className={`min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 py-1 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-amber-400 text-[#120912]'
                  : 'bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            className="min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] rounded-lg sm:rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-slate-200"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-300" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              stopPoetAudio();
              onClose();
            }}
            aria-label="Close The Poet's Corner"
            className="min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] rounded-lg sm:rounded-xl bg-white/5 hover:bg-rose-600/80 border border-white/10 flex items-center justify-center text-slate-200 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Body */}
      <main
        className={`relative flex-1 min-h-0 ${
          activeTab === 'stage' && theaterStep !== 'lobby'
            ? 'flex flex-col overflow-hidden'
            : 'overflow-y-auto custom-scrollbar'
        }`}
      >
        {/* ==================== TAB 1: LIVE SPOKEN-WORD STAGE ==================== */}
        {activeTab === 'stage' && (
          <div className="relative w-full h-full flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
            {/* Full-Bleed Theater Backdrop */}
            <div className="absolute inset-0 z-0 pointer-events-none">
              <img
                src={backdropMeta.imageUrl}
                alt={backdropMeta.label}
                className={`w-full h-full object-cover object-center transition-all duration-1000 ${
                  theaterStep === 'lights_dim'
                    ? 'brightness-[0.3] scale-105'
                    : theaterStep === 'lobby'
                      ? 'brightness-[0.6] scale-100'
                      : 'brightness-[0.82] scale-[1.02]'
                }`}
              />
              <div
                className={`absolute inset-0 bg-gradient-to-t ${backdropMeta.spotlightClass}`}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#07040b]/75 via-transparent to-[#07040b]" />
            </div>

            {theaterStep === 'lobby' ? (
              /* ---------- Stage Lobby Selector ---------- */
              <div className="relative z-10 max-w-6xl mx-auto w-full p-4 sm:p-8 my-auto space-y-6">
                <div className="bg-[#0d0814]/88 backdrop-blur-md border border-amber-500/30 rounded-2xl p-5 sm:p-7 space-y-5 shadow-2xl">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-2 max-w-2xl">
                      <div className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                        {episodeContext
                          ? `${episodeContext.code} · ${
                              episodeContext.isReunionEpisode
                                ? 'Reunion Spoken-Word Finale'
                                : 'Dramatic Milestone Selection'
                            }`
                          : `Season ${activeSeason} · Featured Showcase`}
                        {' · '}
                        {matchedStoryPoem.category}
                        {' · '}
                        {FORMAT_LABELS[matchedStoryPoem.performanceFormat]}
                      </div>
                      <h2 className="text-2xl sm:text-4xl font-display font-black text-white leading-tight">
                        {matchedStoryPoem.title}
                      </h2>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {matchedStoryPoem.hostAnnouncement}
                      </p>
                      <p className="text-xs text-slate-400">
                        Continuity Verified · {matchedStoryPoem.continuityNote}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => startPerformance(matchedStoryPoem)}
                        className="min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#120804] font-display font-black text-sm tracking-wide flex items-center justify-center gap-2 shadow-xl"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Begin Stage Performance</span>
                      </button>
                      {onAfterComplete && (
                        <button
                          type="button"
                          onClick={() => {
                            stopPoetAudio();
                            onAfterComplete();
                          }}
                          className="min-h-[48px] px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white"
                        >
                          Skip to Next Story
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Performance Format Selector */}
                  <div className="pt-4 border-t border-white/10 space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Performance Format
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'auto', label: 'Let Story Decide' },
                          { id: 'ty_solo', label: 'Ty Solo' },
                          { id: 'mary_solo', label: 'Mary Solo' },
                          { id: 'ty_mary_duet', label: 'Ty & Mary Duet' },
                          { id: 'two_perspectives', label: 'Two Perspectives' },
                          { id: 'final_word', label: 'The Final Word' },
                        ] as const
                      ).map((fmt) => (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => setSelectedFormat(fmt.id)}
                          className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                            selectedFormat === fmt.id
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                              : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Stage Environment / Lighting Angle Selector (All 7 Photos) */}
                  <div className="pt-4 border-t border-white/10 space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Stage Atmosphere & Camera Angle
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                      {Object.values(POETS_CORNER_BACKDROPS).map((bg) => (
                        <button
                          key={bg.id}
                          type="button"
                          onClick={() => setSelectedBackdrop(bg.id)}
                          className={`group text-left rounded-xl overflow-hidden border transition-all ${
                            selectedBackdrop === bg.id
                              ? 'border-amber-400 ring-1 ring-amber-400/60'
                              : 'border-white/15 hover:border-white/40'
                          }`}
                        >
                          <div className="h-14 w-full overflow-hidden">
                            <img
                              src={bg.imageUrl}
                              alt={bg.label}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                          <div className="p-1.5 bg-[#0b0710] text-[10px] font-bold text-slate-200 truncate">
                            {bg.label}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ---------- Active 11-Step Theater Stage ---------- */
              <div className="relative z-10 flex-1 flex flex-col justify-between p-2 sm:p-4 max-w-6xl mx-auto w-full min-h-0 overflow-hidden">
                {/* Stage Status Strip (Compact single-bar control) */}
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 bg-[#0a060f]/82 backdrop-blur-md border border-white/10 rounded-xl px-3 py-1.5">
                  <div className="text-[11px] sm:text-xs font-semibold text-amber-200 truncate">
                    {activePoem.hideTitleInsidePerformanceBody
                      ? `${activePoem.category} · ${FORMAT_LABELS[activePoem.performanceFormat]}`
                      : `${activePoem.title} · ${activePoem.category} · ${
                          FORMAT_LABELS[activePoem.performanceFormat]
                        }`}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoAdvance((v) => {
                          if (v) clearScheduledAdvance();
                          return !v;
                        });
                      }}
                      className={`min-h-[30px] px-2.5 py-0.5 rounded-lg text-[11px] font-bold border flex items-center gap-1 ${
                        autoAdvance
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                          : 'bg-white/5 border-white/15 text-slate-300'
                      }`}
                    >
                      {autoAdvance ? (
                        <Play className="w-3 h-3 fill-current" />
                      ) : (
                        <Pause className="w-3 h-3" />
                      )}
                      <span>{autoAdvance ? 'Auto Play' : 'Manual'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopPoetAudio();
                        setTheaterStep('lobby');
                      }}
                      className="min-h-[30px] px-2.5 py-0.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-slate-200"
                    >
                      Change Poem
                    </button>
                  </div>
                </div>

                {/* Center Animated Poet Characters Stage (Full-Body Crown-to-Heels Safe Zone) */}
                <div className="relative flex-1 min-h-0 w-full flex items-end justify-center pt-7 sm:pt-8 pb-0.5 overflow-hidden">
                  {/* Fleeting Live Finger-Snap Crowd Ripple */}
                  {snapCueFlash && (
                    <div className="pointer-events-none absolute top-2 right-3 z-30 px-3 py-1 rounded-full bg-[#12091c]/88 border border-amber-400/45 text-[11px] font-semibold text-amber-200 shadow-lg animate-pulse">
                      {snapCueFlash}
                    </div>
                  )}

                  {theaterStep === 'host_intro' || theaterStep === 'lights_dim' ? (
                    <div className="my-auto text-center max-w-xl px-5 py-4 rounded-2xl bg-[#0b0610]/85 border border-amber-400/35 backdrop-blur-md space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                        {theaterStep === 'lights_dim'
                          ? 'Spotlight Dimmed · Quiet Snaps in the Dark'
                          : 'Underground Slam Host Announcement'}
                      </div>
                      <p className="text-sm sm:text-lg font-display font-bold text-white leading-snug">
                        {theaterStep === 'lights_dim'
                          ? 'House lights sink to a low amber glow… quiet finger-snaps settle the lounge as the brass mic hums alive.'
                          : activePoem.hostAnnouncement}
                      </p>
                    </div>
                  ) : theaterStep === 'backstage_entrance' ? (
                    <div className="my-auto text-center max-w-lg px-5 py-4 rounded-2xl bg-[#0c0711]/85 border border-amber-300/35 backdrop-blur-md space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                        Backstage Poet Entrance
                      </div>
                      <p className="text-sm sm:text-base font-semibold text-slate-100">
                        {activePoem.poetId === 'both'
                          ? 'Ty (Compton, CA) and Mary (Costa Mesa, CA) exchange a knowing nod backstage and step together into the spotlight.'
                          : activePoem.poetId === 'mary_poet'
                            ? 'Mary sets down her porcelain cup, lifts her leather journal, and glides past the velvet curtain with calm Pisces grace.'
                            : 'Ty adjusts her tailored lapels with unbothered Aquarius poise and steps straight to the brass mic.'}
                      </p>
                    </div>
                  ) : theaterStep === 'reaction_cutaway' && activeReaction ? (
                    /* Cast Audience POV Reaction Cutaway */
                    <div className="w-full h-full max-w-[clamp(220px,46vw,380px)] flex items-end justify-center">
                      <AnimatedCastCharacter
                        characterId={activeReaction.characterId}
                        stageSlot="solo"
                        activeSpeakerSlot="solo"
                        isFocusSpeaker={true}
                        isActivelySpeakingAudio={speakingSpeakerId === activeReaction.characterId}
                        mouthLevel={mouthLevel}
                        mouthViseme={mouthViseme}
                        emotion={activeReaction.emotion}
                        gesture="idle"
                        activeOutfitId={relationships[activeReaction.characterId]?.activeOutfitId}
                        seasonNumber={episodeContext?.season || activeSeason}
                        episode={episodeContext}
                        venueId={
                          episodeContext?.isReunionEpisode ||
                          episodeContext?.episodeInSeason === 12 ||
                          /\breunion\b/i.test(activePoem.title) ||
                          /\breunion\b/i.test(activePoem.category)
                            ? VenueId.REUNION_STAGE
                            : undefined
                        }
                        dialogueText={activeReaction.reactionLine}
                        venueAccentHex={backdropMeta.accentHex}
                      />
                    </div>
                  ) : showingBothPoets ? (
                    /* Dual Stage: Ty + Mary Performing Together / Two Perspectives */
                    <div className="w-full max-w-[clamp(320px,86vw,780px)] h-[min(100%,56dvh)] sm:h-full flex items-end justify-evenly gap-2 sm:gap-8 overflow-visible">
                      <div className="h-full flex-1 min-w-0 flex items-end justify-center overflow-visible">
                        <AnimatedCastCharacter
                          characterId="ty_poet"
                          stageSlot="left"
                          activeSpeakerSlot={
                            theaterStep === 'performing' && activeTurn?.poetId === 'mary_poet'
                              ? 'right'
                              : 'left'
                          }
                          isFocusSpeaker={
                            theaterStep === 'poet_intro' || activeTurn?.poetId === 'ty_poet'
                          }
                          isActivelySpeakingAudio={speakingSpeakerId === 'ty_poet'}
                          mouthLevel={mouthLevel}
                          mouthViseme={mouthViseme}
                          emotion={
                            activeTurn?.poetId === 'ty_poet' ? activeTurn.emotion : 'confident'
                          }
                          gesture={
                            activeTurn?.poetId === 'ty_poet' ? activeTurn.gesture : 'idle'
                          }
                          rigIdOverride={tyDualPose.rigId}
                          portraitUrlOverride={tyDualPose.imageUrl}
                          seasonNumber={episodeContext?.season || activeSeason}
                          episode={episodeContext}
                          venueId={
                            episodeContext?.isReunionEpisode ||
                            episodeContext?.episodeInSeason === 12 ||
                            /\breunion\b/i.test(activePoem.title) ||
                            /\breunion\b/i.test(activePoem.category)
                              ? VenueId.REUNION_STAGE
                              : undefined
                          }
                          dialogueText={
                            theaterStep === 'performing' && activeTurn?.poetId === 'ty_poet'
                              ? activeTurn.lines.join(' ')
                              : undefined
                          }
                          venueAccentHex="#dc2626"
                        />
                      </div>
                      <div className="h-full flex-1 min-w-0 flex items-end justify-center overflow-visible">
                        <AnimatedCastCharacter
                          characterId="mary_poet"
                          stageSlot="right"
                          activeSpeakerSlot={
                            theaterStep === 'performing' && activeTurn?.poetId === 'ty_poet'
                              ? 'left'
                              : 'right'
                          }
                          isFocusSpeaker={activeTurn?.poetId === 'mary_poet'}
                          isActivelySpeakingAudio={speakingSpeakerId === 'mary_poet'}
                          mouthLevel={mouthLevel}
                          mouthViseme={mouthViseme}
                          emotion={
                            activeTurn?.poetId === 'mary_poet' ? activeTurn.emotion : 'confident'
                          }
                          gesture={
                            activeTurn?.poetId === 'mary_poet' ? activeTurn.gesture : 'idle'
                          }
                          rigIdOverride={maryDualPose.rigId}
                          portraitUrlOverride={maryDualPose.imageUrl}
                          seasonNumber={episodeContext?.season || activeSeason}
                          episode={episodeContext}
                          venueId={
                            episodeContext?.isReunionEpisode ||
                            episodeContext?.episodeInSeason === 12 ||
                            /\breunion\b/i.test(activePoem.title) ||
                            /\breunion\b/i.test(activePoem.category)
                              ? VenueId.REUNION_STAGE
                              : undefined
                          }
                          dialogueText={
                            theaterStep === 'performing' && activeTurn?.poetId === 'mary_poet'
                              ? activeTurn.lines.join(' ')
                              : undefined
                          }
                          venueAccentHex="#10b981"
                        />
                      </div>
                    </div>
                  ) : (
                    /* Solo Poet Stage */
                    <div className="h-full w-full max-w-[clamp(220px,46vw,380px)] flex items-end justify-center">
                      <AnimatedCastCharacter
                        characterId={
                          activePoem.poetId === 'mary_poet' ? 'mary_poet' : 'ty_poet'
                        }
                        stageSlot="solo"
                        activeSpeakerSlot="solo"
                        isFocusSpeaker={true}
                        isActivelySpeakingAudio={
                          speakingSpeakerId === 'ty_poet' || speakingSpeakerId === 'mary_poet'
                        }
                        mouthLevel={mouthLevel}
                        mouthViseme={mouthViseme}
                        emotion={activeTurn?.emotion || 'confident'}
                        gesture={activeTurn?.gesture || 'idle'}
                        rigIdOverride={currentPoseSpec.rigId}
                        portraitUrlOverride={currentPoseSpec.imageUrl}
                        seasonNumber={episodeContext?.season || activeSeason}
                        episode={episodeContext}
                        venueId={
                          episodeContext?.isReunionEpisode ||
                          episodeContext?.episodeInSeason === 12 ||
                          /\breunion\b/i.test(activePoem.title) ||
                          /\breunion\b/i.test(activePoem.category)
                            ? VenueId.REUNION_STAGE
                            : undefined
                        }
                        dialogueText={
                          theaterStep === 'performing' && activeTurn
                            ? activeTurn.lines.join(' ')
                            : undefined
                        }
                        venueAccentHex={backdropMeta.accentHex}
                      />
                    </div>
                  )}
                </div>

                {/* Compact Spoken-Word Lyric / Stanza & Playback Deck */}
                <div className="shrink-0 max-w-[900px] mx-auto w-full max-h-[25dvh] overflow-y-auto bg-[#0b0711]/92 backdrop-blur-md border border-amber-400/30 rounded-xl sm:rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 space-y-1.5 shadow-2xl">
                  {theaterStep === 'poet_intro' && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        {activePoem.poetId === 'mary_poet' ? 'Mary · Emotional Truth' : 'Ty · Unfiltered Truth'} · Opening Word
                      </div>
                      <p className="text-[clamp(12px,1.65dvh,15px)] font-medium text-white leading-snug">
                        “{activePoem.poetIntroLine}”
                      </p>
                    </div>
                  )}

                  {theaterStep === 'performing' && activeTurn && (
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold uppercase tracking-wider text-amber-300">
                          {POETS_ROSTER[activeTurn.poetId]?.name} ·{' '}
                          {POETS_ROSTER[activeTurn.poetId]?.moniker}
                          {activeTurn.stanzaLabel ? ` · ${activeTurn.stanzaLabel}` : ''}
                        </span>
                        <span className="text-slate-400 font-mono-num">
                          Stanza {turnIndex + 1} / {activePoem.turns.length}
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        {activeTurn.lines.map((line, idx) => (
                          <p
                            key={idx}
                            className="text-[clamp(12px,1.55dvh,14.5px)] font-medium text-slate-100 leading-snug"
                          >
                            {line}
                          </p>
                        ))}
                      </div>

                      {activeTurn.crowdCue && (
                        <div className="pt-0.5 flex items-center gap-1.5 text-[11px] italic text-amber-200/85">
                          <span aria-hidden="true">🫰</span>
                          <span>{activeTurn.crowdCue}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {theaterStep === 'reaction_cutaway' && activeReaction && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                        Audience Mic Cutaway · {CAST_ROSTER[activeReaction.characterId]?.name || 'Cast'}
                      </div>
                      <p className="text-[clamp(12px,1.65dvh,15px)] font-semibold text-white leading-snug">
                        “{activeReaction.reactionLine}”
                      </p>
                    </div>
                  )}

                  {theaterStep === 'closing_beat' && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Closing Line · Finger-Snaps Fill the Lounge
                      </div>
                      <p className="text-[clamp(13px,1.8dvh,16px)] font-display font-black text-amber-200 leading-snug">
                        “{activePoem.closingLine}”
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">{activePoem.continuityNote}</p>
                    </div>
                  )}

                  {/* Compact Inline Controls Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-white/10">
                    <div className="flex items-center gap-1.5">
                      {theaterStep === 'performing' && turnIndex > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            runLocked(() => {
                              audioEngine.unlockAudio();
                              clearScheduledAdvance();
                              audioEngine.clearLineLock();
                              audioEngine.stopSpeech();
                              spokenStepKeyRef.current = '';
                              completedStepKeyRef.current = '';
                              setTurnIndex((i) => Math.max(0, i - 1));
                              setStageReplayNonce((n) => n + 1);
                            }, 200);
                          }}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] font-bold text-slate-200 flex items-center gap-1 whitespace-nowrap"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Prev</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          audioEngine.unlockAudio();
                          const cur = audioEngine.getSettings();
                          if (cur.isMuted || cur.voiceVolume <= 0.05) {
                            audioEngine.updateSettings({
                              isMuted: false,
                              voiceVolume: cur.voiceVolume <= 0.05 ? 0.95 : cur.voiceVolume,
                            });
                          }
                          if (isMuted) {
                            onToggleMute();
                          }
                          clearScheduledAdvance();
                          audioEngine.clearLineLock();
                          audioEngine.stopSpeech();
                          spokenStepKeyRef.current = '';
                          completedStepKeyRef.current = '';
                          setStageReplayNonce((n) => n + 1);
                        }}
                        title="Replay current stage line"
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 border border-white/15 text-[11px] font-bold text-slate-100 flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Replay</span>
                      </button>
                      {(theaterStep === 'performing' || theaterStep === 'closing_beat') && (
                        <button
                          type="button"
                          onClick={playSlamFingerSnap}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-[11px] font-bold text-amber-200 flex items-center gap-1 whitespace-nowrap transition-colors"
                          title="Send quiet poetry slam finger-snaps to the stage"
                        >
                          <span aria-hidden="true">🫰</span>
                          <span>Snap</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 ml-auto">
                      {theaterStep === 'closing_beat' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => startPerformance(activePoem)}
                            className="min-h-[32px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-white flex items-center gap-1 whitespace-nowrap"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Encore</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (completedCallbackLockRef.current) return;
                              completedCallbackLockRef.current = true;
                              stopPoetAudio();
                              if (onAfterComplete) {
                                onAfterComplete(activePoem.title);
                              } else {
                                setTheaterStep('lobby');
                              }
                            }}
                            className="min-h-[32px] px-3.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#120904] font-display font-black text-[11px] sm:text-xs flex items-center gap-1 whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>
                              {onAfterComplete
                                ? episodeContext &&
                                  (episodeContext.isReunionEpisode ||
                                    episodeContext.episodeInSeason === 12)
                                  ? 'Next: Dezi & Letta Stage'
                                  : 'Continue Episode'
                                : 'Finish Stage'}
                            </span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => runLocked(() => advanceTheaterStep())}
                          className={`min-h-[32px] px-3.5 py-1 rounded-lg font-display font-black text-[11px] sm:text-xs flex items-center gap-1 whitespace-nowrap transition-colors ${
                            isPoetStepStalled
                              ? 'bg-emerald-400 hover:bg-emerald-300 text-[#09120c] ring-2 ring-emerald-200/70'
                              : 'bg-amber-500 hover:bg-amber-400 text-[#120904]'
                          }`}
                        >
                          <span>{isPoetStepStalled ? 'Force Continue' : 'Continue Stage'}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 2: MEET THE POETS ==================== */}
        {activeTab === 'poets' && (
          <div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-8">
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                Permanent Mansion Personalities · Isolated From Cast Elimination
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-black text-white">
                Two Voices. Zero Scripted Masks.
              </h2>
              <p className="text-sm text-slate-300 max-w-3xl">
                Ty and Mary step into Baddies to Boardrooms during reunions and unpredictable dramatic milestones. Switch between all four official studio looks for each poet or restore exact verbatim creator signature lines below.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {(['ty_poet', 'mary_poet'] as const).map((poetKey) => {
                const profile = POET_PROFILES[poetKey];
                const poseIdx = poetKey === 'ty_poet' ? tyPreviewPoseIdx : maryPreviewPoseIdx;
                const setPoseIdx =
                  poetKey === 'ty_poet' ? setTyPreviewPoseIdx : setMaryPreviewPoseIdx;
                const activePose = profile.poses[poseIdx] || profile.poses[0];
                const isTy = poetKey === 'ty_poet';

                return (
                  <section
                    key={poetKey}
                    className={`rounded-2xl border p-5 sm:p-6 space-y-5 bg-[#120b1a] ${
                      isTy ? 'border-rose-500/35' : 'border-emerald-500/35'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-stretch">
                      <div className="w-44 h-64 rounded-2xl bg-[#08050d] border border-white/10 overflow-hidden shrink-0 flex items-end justify-center">
                        <AnimatedCastCharacter
                          characterId={poetKey}
                          stageSlot="solo"
                          activeSpeakerSlot="solo"
                          isFocusSpeaker={true}
                          isActivelySpeakingAudio={false}
                          emotion="confident"
                          gesture="idle"
                          rigIdOverride={activePose.rigId}
                          portraitUrlOverride={activePose.imageUrl}
                          seasonNumber={activeSeason}
                          episode={episodeContext}
                          compactPreview={true}
                          venueAccentHex={isTy ? '#dc2626' : '#10b981'}
                        />
                      </div>

                      <div className="flex-1 space-y-3 min-w-0">
                        <div>
                          <div
                            className={`text-xs font-bold uppercase tracking-wider ${
                              isTy ? 'text-rose-300' : 'text-emerald-300'
                            }`}
                          >
                            {profile.archetypeLabel} · {profile.moniker}
                          </div>
                          <h3 className="text-2xl font-display font-black text-white mt-0.5">
                            {profile.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-[11px] font-bold text-white">
                              {profile.gender} ({profile.pronouns})
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                                isTy
                                  ? 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                                  : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                              }`}
                            >
                              Zodiac: {profile.zodiac}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-[11px] font-bold text-amber-200">
                              Born in {profile.hometown}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {profile.signatureSummary}
                        </p>
                        <div className="text-xs text-slate-400 space-y-1">
                          <p>
                            <strong className="text-slate-200">Poetic Style:</strong>{' '}
                            {profile.styleDescription}
                          </p>
                          <p>
                            <strong className="text-slate-200">Fashion:</strong>{' '}
                            {profile.fashionIdentity}
                          </p>
                          <p>
                            <strong className="text-slate-200">Stage Presence:</strong>{' '}
                            {profile.performanceStyle}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 4-Pose Wardrobe Switcher */}
                    <div className="space-y-2 pt-3 border-t border-white/10">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        Official Looks ({activePose.label})
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {profile.poses.map((pose, idx) => (
                          <button
                            key={pose.id}
                            type="button"
                            onClick={() => setPoseIdx(idx)}
                            className={`text-left rounded-xl p-2 border transition-colors ${
                              poseIdx === idx
                                ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                                : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                            }`}
                          >
                            <div className="text-[11px] font-bold truncate">{pose.label}</div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {pose.moodTag}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Official Creator Signature Works */}
                    {effectivePoems
                      .filter((p) => p.isCreatorSignature && p.poetId === poetKey)
                      .map((sigPoem) => {
                        const isEditableSlot =
                          sigPoem.id === 'poem_ty_what_they_see' ||
                          sigPoem.id === 'poem_mary_conflict_within';
                        return (
                          <div
                            key={sigPoem.id}
                            className="rounded-xl bg-[#09060e] border border-amber-400/30 p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                                  Creator Official Poem · {sigPoem.category}
                                  {sigPoem.additionalSections?.length
                                    ? ' · Includes Companion Section'
                                    : ''}
                                </div>
                                <div className="text-base font-display font-black text-white">
                                  “{sigPoem.title}”
                                </div>
                              </div>
                              <span className="text-[11px] font-semibold text-slate-300">
                                {sigPoem.creatorVerbatimPending
                                  ? 'Awaiting Verbatim Text'
                                  : 'Verbatim Locked'}
                              </span>
                            </div>

                            <p className="text-xs text-slate-300 leading-relaxed">
                              {sigPoem.turns[0]?.lines[0]}
                            </p>

                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => startPerformance(sigPoem)}
                                className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#120804] text-xs font-black flex items-center gap-1.5"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>Take Stage</span>
                              </button>
                              {isEditableSlot && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenVerbatimEditor(
                                      sigPoem.id as
                                        | 'poem_ty_what_they_see'
                                        | 'poem_mary_conflict_within'
                                    )
                                  }
                                  className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white"
                                >
                                  {sigPoem.creatorVerbatimPending
                                    ? 'Paste Verbatim Stanzas'
                                    : 'Edit Verbatim Stanzas'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </section>
                );
              })}
            </div>

            {/* Inline Verbatim Creator Text Modal / Drawer */}
            {editingSignatureId && (
              <div className="rounded-2xl bg-[#150d20] border border-amber-400/50 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Creator Verbatim Text Slot
                    </div>
                    <h4 className="text-lg font-display font-black text-white">
                      {editingSignatureId === 'poem_ty_what_they_see'
                        ? 'Ty — “WHAT THEY SEE”'
                        : 'Mary — “The Conflict Within” (Title Kept Outside Performance Body)'}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingSignatureId(null)}
                    className="min-h-[40px] px-3 rounded-lg bg-white/10 text-xs font-bold text-slate-200"
                  >
                    Cancel
                  </button>
                </div>
                <p className="text-xs text-slate-300">
                  Separate stanzas with a blank line. Every single word is spoken and rendered 100% verbatim without modification.
                </p>
                <textarea
                  value={verbatimDraftText}
                  onChange={(e) => setVerbatimDraftText(e.target.value)}
                  rows={8}
                  placeholder="Paste your exact original poem stanzas here..."
                  className="w-full rounded-xl bg-[#09060e] border border-white/20 p-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleSaveVerbatim}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#120804] font-display font-black text-xs sm:text-sm"
                  >
                    Lock Verbatim Poem
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 3: FULL 35-CATEGORY POETRY LIBRARY ==================== */}
        {activeTab === 'library' && (
          <div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                  All 35 Themes · Canon-Verified Across Generations 1–4
                </div>
                <h2 className="text-2xl sm:text-3xl font-display font-black text-white">
                  Spoken-Word Collection
                </h2>
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search cast, category or poem..."
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#140d1d] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as PoetryCategory | 'all')}
                className="min-h-[40px] px-3 rounded-xl bg-[#140d1d] border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-amber-400"
              >
                <option value="all">All 35 Categories ({POETRY_CATEGORIES.length})</option>
                {POETRY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={formatFilter}
                onChange={(e) =>
                  setFormatFilter(e.target.value as PoetPerformanceFormat | 'all')
                }
                className="min-h-[40px] px-3 rounded-xl bg-[#140d1d] border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-amber-400"
              >
                <option value="all">All 5 Performance Formats</option>
                {(Object.keys(FORMAT_LABELS) as PoetPerformanceFormat[]).map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {FORMAT_LABELS[fmt]}
                  </option>
                ))}
              </select>

              <select
                value={poetFilter}
                onChange={(e) =>
                  setPoetFilter(e.target.value as 'all' | 'ty_poet' | 'mary_poet' | 'both')
                }
                className="min-h-[40px] px-3 rounded-xl bg-[#140d1d] border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-amber-400"
              >
                <option value="all">Both Poets (Ty, Mary & Duets)</option>
                <option value="ty_poet">Ty — The Unfiltered Truth</option>
                <option value="mary_poet">Mary — The Emotional Truth</option>
                <option value="both">Ty & Mary Together</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredLibraryPoems.map((poem) => {
                const continuity = verifyPoemContinuity(poem, {
                  activeSeason,
                  completedEpisodeIds,
                  relationships,
                });
                const poetName =
                  poem.poetId === 'both'
                    ? 'Ty & Mary'
                    : poem.poetId === 'ty_poet'
                      ? 'Ty'
                      : 'Mary';
                return (
                  <article
                    key={poem.id}
                    className="rounded-2xl bg-[#120b1a] border border-white/10 hover:border-amber-400/40 p-5 flex flex-col justify-between gap-4 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                            {poem.category} · {FORMAT_LABELS[poem.performanceFormat]} · {poetName}
                          </div>
                          <h3 className="text-lg font-display font-black text-white mt-0.5">
                            {poem.title}
                          </h3>
                        </div>
                        {poem.subjectCharacterId && CAST_ROSTER[poem.subjectCharacterId] && (
                          <CastPortraitImg
                            characterId={poem.subjectCharacterId}
                            alt={CAST_ROSTER[poem.subjectCharacterId].name}
                            seasonNumber={activeSeason}
                            equippedOutfitId={relationships[poem.subjectCharacterId]?.activeOutfitId}
                            className="w-10 h-10 rounded-xl object-cover object-top border border-white/15 shrink-0"
                          />
                        )}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                        {poem.turns[0]?.lines.join(' ')}
                      </p>
                      <p className="text-[11px] text-slate-400">{poem.continuityNote}</p>

                      {(poem.originalPoemText || poem.additionalSections?.length) && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedLibraryPoemId((prev) =>
                                prev === poem.id ? null : poem.id
                              )
                            }
                            className="text-[11px] font-bold text-amber-300 hover:text-amber-200 underline underline-offset-2"
                          >
                            {expandedLibraryPoemId === poem.id
                              ? 'Hide Preserved Full Text'
                              : poem.additionalSections?.length
                                ? 'Read Full Verbatim Poem & Additional Section'
                                : 'Read Full Verbatim Poem'}
                          </button>
                          {expandedLibraryPoemId === poem.id && (
                            <div className="mt-2.5 rounded-xl bg-[#09060e] border border-amber-400/25 p-3.5 space-y-3 text-xs text-slate-200">
                              {poem.originalPoemText && (
                                <pre className="whitespace-pre-wrap font-sans leading-relaxed text-slate-100">
                                  {poem.originalPoemText}
                                </pre>
                              )}
                              {poem.additionalSections?.map((sec) => (
                                <div
                                  key={sec.id}
                                  className="pt-2.5 border-t border-white/10 space-y-1.5"
                                >
                                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                                    {sec.title}
                                  </div>
                                  <pre className="whitespace-pre-wrap font-sans leading-relaxed text-slate-200">
                                    {sec.text}
                                  </pre>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                      <span className="text-[11px] font-semibold text-slate-400">
                        {continuity.valid
                          ? `Gen ${poem.generationFocus || '1–4'} Canon Match`
                          : continuity.reason}
                      </span>
                      <button
                        type="button"
                        onClick={() => startPerformance(poem)}
                        className="min-h-[40px] px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#120804] text-xs font-black flex items-center gap-1.5 shrink-0"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Perform</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB 4: PERMANENT ARCHIVE ==================== */}
        {activeTab === 'archive' && (
          <div className="max-w-5xl mx-auto p-4 sm:p-8 space-y-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                Permanent Mansion Ledger
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-black text-white">
                Performed Poems Archive
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Every reunion and milestone poem delivered by Ty and Mary is permanently preserved here for instant replay.
              </p>
            </div>

            {archiveEntries.length === 0 ? (
              <div className="rounded-2xl bg-[#120b1a] border border-white/10 p-8 text-center space-y-3">
                <Crown className="w-8 h-8 text-amber-300 mx-auto" />
                <p className="text-sm text-slate-300">
                  No spoken-word performances archived yet. Step onto the Stage or reach a Reunion finale to record the first performance.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('stage')}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-amber-500 text-[#120804] font-display font-black text-xs"
                >
                  Open Stage Theater
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {archiveEntries.map((entry) => {
                  const foundPoem = effectivePoems.find((p) => p.id === entry.poemId);
                  const entryKey = `${entry.poemId}_${entry.seasonNumber}_${entry.performedAt}`;
                  const isExpanded = expandedArchiveKey === entryKey;
                  const preservedText =
                    entry.originalPoemText ||
                    foundPoem?.originalPoemText ||
                    foundPoem?.turns.map((t) => t.lines.join('\n')).join('\n\n');
                  const extraSections =
                    entry.additionalSections || foundPoem?.additionalSections || [];
                  const themeList =
                    entry.themes && entry.themes.length > 0
                      ? entry.themes
                      : [entry.category, ...(foundPoem?.secondaryCategories || [])];

                  return (
                    <div
                      key={entryKey}
                      className="rounded-2xl bg-[#120b1a] border border-white/10 p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                            Season {entry.seasonNumber}
                            {entry.episodeInSeason ? ` · Ep ${entry.episodeInSeason}` : ''} ·{' '}
                            {entry.category} · {FORMAT_LABELS[entry.performanceFormat]}
                          </div>
                          <div className="text-base font-display font-black text-white">
                            {entry.title}
                          </div>
                          <div className="text-xs text-slate-400">
                            Poet: {entry.poetName || entry.poetLabel}
                            {entry.storylineEvent ? ` · Event: ${entry.storylineEvent}` : ''}
                            {entry.subjectName ? ` · Spotlight: ${entry.subjectName}` : ''} ·{' '}
                            {new Date(entry.performedAt).toLocaleDateString()}
                          </div>
                          {(entry.emotionalContext || themeList.length > 0) && (
                            <div className="text-[11px] text-slate-400">
                              Themes: {themeList.slice(0, 5).join(', ')}
                              {entry.emotionalContext ? ` · ${entry.emotionalContext}` : ''}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {preservedText && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedArchiveKey((prev) =>
                                  prev === entryKey ? null : entryKey
                                )
                              }
                              className="min-h-[40px] px-3 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-bold text-amber-200 transition-colors"
                            >
                              {isExpanded ? 'Hide Text' : 'Read Poem'}
                            </button>
                          )}
                          {foundPoem && (
                            <button
                              type="button"
                              onClick={() => startPerformance(foundPoem)}
                              className="min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-amber-500 hover:text-[#120804] border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 shrink-0 transition-colors"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Replay Stage</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {isExpanded && preservedText && (
                        <div className="rounded-xl bg-[#09060e] border border-amber-400/25 p-4 space-y-3 text-xs">
                          <pre className="whitespace-pre-wrap font-sans leading-relaxed text-slate-100">
                            {preservedText}
                          </pre>
                          {extraSections.map((sec) => (
                            <div
                              key={sec.id}
                              className="pt-2.5 border-t border-white/10 space-y-1.5"
                            >
                              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                                {sec.title}
                              </div>
                              <pre className="whitespace-pre-wrap font-sans leading-relaxed text-slate-200">
                                {sec.text}
                              </pre>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
