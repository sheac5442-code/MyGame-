import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Laugh,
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
  COMEDIANS_ROSTER,
  resolveSafeVoiceProfile,
} from '../data/charactersAndVoices';
import {
  COMEDIAN_PROFILES,
  COMEDY_STAGE_BACKDROPS,
  REUNION_COMEDY_ROUTINES,
  findComedianPoseSpec,
} from '../data/comedyStageLibrary';
import { audioEngine, MouthViseme } from '../services/audioAndVoice';
import {
  loadComedyArchive,
  saveComedyArchiveEntry,
  selectComedyRoutineForReunion,
  verifyComedyRoutineContinuity,
} from '../services/comedyMatchingEngine';
import { useActionLock, useStageWatchdog } from '../utils/qaFailsafes';
import { UNIFIED_POST_SPEECH_PAUSE_MS, useActiveAudioRefs } from '../utils/dialoguePlaybackGate';
import {
  ComedyArchiveEntry,
  ComedyBackdropId,
  ComedyBeat,
  ComedyRoutine,
} from '../types/comedy';
import {
  CharacterId,
  CharacterRelationshipState,
  ContinuityDatabase,
  EpisodeChoiceBranch,
  EpisodeData,
  FightRecord,
} from '../types/game';
import { AnimatedCastCharacter } from './AnimatedCastCharacter';
import { CastPortraitImg } from './CastPortraitImg';

export type ComedyStageTab = 'stage' | 'comedians' | 'routines' | 'archive';

type ComedyTheaterStep =
  | 'lobby'
  | 'host_handoff'
  | 'club_lights'
  | 'duo_entrance'
  | 'performing'
  | 'cast_cutaway'
  | 'closing_ovation';

interface ComedyStageModalProps {
  isOpen: boolean;
  initialTab?: ComedyStageTab;
  activeSeason: number;
  relationships: Record<CharacterId, CharacterRelationshipState>;
  continuityDb?: ContinuityDatabase;
  fightHistory?: FightRecord[];
  episodeContext?: EpisodeData | null;
  branchContext?: EpisodeChoiceBranch | null;
  followedPoetTitle?: string;
  autoStartTheater?: boolean;
  isMuted: boolean;
  mouthLevel: number;
  mouthViseme?: MouthViseme;
  speakingSpeakerId: string | null;
  onToggleMute: () => void;
  onAfterComplete?: () => void;
  onClose: () => void;
}

const BEAT_KIND_LABELS: Record<ComedyBeat['beatKind'], string> = {
  setup: 'Setup',
  punchline: 'Punchline',
  interruption: 'Playful Interruption',
  banter_dispute: 'Duo Banter Dispute',
  reenactment: 'Live Cast Impression',
  callback: 'Season Callback',
  unexpected_twist: 'Unexpected Closer Twist',
};

const AUDIENCE_BADGE_LABELS: Record<ComedyBeat['audienceReaction'], string> = {
  smirk_ripples: 'Audience Chuckles',
  crowd_laugh: 'Room Cracking Up',
  uproar: 'Club Uproar',
  ohhh_roast: 'Crowd Drops OHHH!!',
  standing_ovation: 'Standing Ovation',
};

export const ComedyStageModal: React.FC<ComedyStageModalProps> = ({
  isOpen,
  initialTab = 'stage',
  activeSeason,
  relationships,
  continuityDb,
  fightHistory = [],
  episodeContext,
  branchContext,
  followedPoetTitle,
  autoStartTheater = false,
  isMuted,
  mouthLevel,
  mouthViseme = 'rest',
  speakingSpeakerId,
  onToggleMute,
  onAfterComplete,
  onClose,
}) => {
  // === ALL HOOKS UNCONDITIONALLY AT TOP LEVEL ===
  useActiveAudioRefs();
  const [activeTab, setActiveTab] = useState<ComedyStageTab>(initialTab);
  const [selectedBackdrop, setSelectedBackdrop] = useState<ComedyBackdropId>('duo_comedy_stage');
  const [activeRoutineId, setActiveRoutineId] = useState<string | null>(null);
  const [theaterStep, setTheaterStep] = useState<ComedyTheaterStep>('lobby');
  const [beatIndex, setBeatIndex] = useState(0);
  const [activeCutawayIdx, setActiveCutawayIdx] = useState<number | null>(null);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [archiveEntries, setArchiveEntries] = useState<ComedyArchiveEntry[]>(() =>
    loadComedyArchive()
  );

  // Meet the Comedians wardrobe switcher states
  const [deziPreviewPoseIdx, setDeziPreviewPoseIdx] = useState(0);
  const [lettaPreviewPoseIdx, setLettaPreviewPoseIdx] = useState(0);

  // Library search/filter states
  const [routineSearch, setRoutineSearch] = useState('');
  const [genFilter, setGenFilter] = useState<'all' | '1' | '2' | '3' | '4'>('all');

  const [audioUnlocked, setAudioUnlocked] = useState<boolean>(() =>
    audioEngine.isAudioContextRunning()
  );

  const timerRef = useRef<number | null>(null);
  const loggedRunRef = useRef<string | null>(null);
  const autoAdvanceRef = useRef<boolean>(autoAdvance);
  const isMutedRef = useRef<boolean>(isMuted);
  const followedPoetTitleRef = useRef(followedPoetTitle);
  const onAfterCompleteRef = useRef(onAfterComplete);
  const wasOpenRef = useRef<boolean>(false);
  const [stageReplayNonce, setStageReplayNonce] = useState(0);
  const spokenStepKeyRef = useRef<string>('');
  const completedStepKeyRef = useRef<string>('');
  const prevStageReplayNonceRef = useRef<number>(0);
  const prevMutedRef = useRef<boolean>(isMuted);
  const prevAudioUnlockedRef = useRef<boolean>(audioUnlocked);
  const ownerKey = 'comedy_reunion_stage';

  autoAdvanceRef.current = autoAdvance;
  isMutedRef.current = isMuted;
  followedPoetTitleRef.current = followedPoetTitle;
  onAfterCompleteRef.current = onAfterComplete;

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

  const matchedReunionRoutine = useMemo(() => {
    return selectComedyRoutineForReunion({
      activeSeason,
      episode: episodeContext,
      branch: branchContext,
      continuityDb,
      fightHistory,
      relationships,
      archive: archiveEntries,
    });
  }, [
    activeSeason,
    episodeContext,
    branchContext,
    continuityDb,
    fightHistory,
    relationships,
    archiveEntries,
  ]);

  const activeRoutine: ComedyRoutine = useMemo(() => {
    if (activeRoutineId) {
      if (activeRoutineId === matchedReunionRoutine.id) {
        return matchedReunionRoutine;
      }
      const found = REUNION_COMEDY_ROUTINES.find((r) => r.id === activeRoutineId);
      if (found) return found;
    }
    return matchedReunionRoutine;
  }, [activeRoutineId, matchedReunionRoutine]);

  const activeBeat: ComedyBeat =
    activeRoutine.beats[beatIndex] || activeRoutine.beats[0];
  const activeCutaway =
    activeCutawayIdx !== null
      ? activeRoutine.reactionShots[activeCutawayIdx] || null
      : null;

  const stopComedyAudio = useCallback(() => {
    clearScheduledAdvance();
    audioEngine.stopSpeechIfOwner(ownerKey);
    audioEngine.setPoetAmbienceMode('none');
  }, [clearScheduledAdvance]);

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      spokenStepKeyRef.current = '';
      completedStepKeyRef.current = '';
      stopComedyAudio();
      setTheaterStep('lobby');
      setBeatIndex(0);
      setActiveCutawayIdx(null);
      loggedRunRef.current = null;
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
    setArchiveEntries(loadComedyArchive());
    setSelectedBackdrop(matchedReunionRoutine.backdropId);
    loggedRunRef.current = null;
    if (autoStartTheater) {
      setAutoAdvance(true);
      autoAdvanceRef.current = true;
      setActiveRoutineId(matchedReunionRoutine.id);
      setBeatIndex(0);
      setActiveCutawayIdx(null);
      setTheaterStep('host_handoff');
    } else {
      setTheaterStep('lobby');
    }
  }, [
    isOpen,
    initialTab,
    autoStartTheater,
    matchedReunionRoutine.id,
    matchedReunionRoutine.backdropId,
    stopComedyAudio,
  ]);

  useEffect(() => {
    return () => {
      stopComedyAudio();
    };
  }, [stopComedyAudio]);

  const recordRoutineInArchive = useCallback(
    (routine: ComedyRoutine) => {
      const dedupeKey = `${routine.id}_${episodeContext?.season || routine.seasonNumber}`;
      if (loggedRunRef.current === dedupeKey) return;
      loggedRunRef.current = dedupeKey;

      const updated = saveComedyArchiveEntry({
        routineId: routine.id,
        seasonNumber: episodeContext?.season || routine.seasonNumber,
        episodeInSeason: episodeContext?.episodeInSeason || 12,
        title: routine.title,
        performedAt: Date.now(),
        comediansLabel: 'Dezi & Letta',
        jokesDelivered: routine.beats.map((b) => b.jokeTag),
        referencedCharacterIds: routine.referencedCharacterIds,
        referencedEvents: routine.referencedEventSummaries,
        callbackHistory: routine.callbackTags,
        followedPoetTitle,
      });
      setArchiveEntries(updated);
    },
    [episodeContext, followedPoetTitle]
  );

  const resolveComedyVoiceProfile = useCallback((speakerId: string) => {
    return resolveSafeVoiceProfile(speakerId);
  }, []);

  const getMutedReadingDelayMs = useCallback((text: string) => {
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return Math.min(5500, Math.max(2500, words * 200));
  }, []);

  const prefetchComedyLookahead = useCallback(
    (routine: ComedyRoutine, step: ComedyTheaterStep, currentBeatIdx: number) => {
      const prefetchBeat = (idx: number, highPriority: boolean) => {
        const b = routine.beats[idx];
        if (!b) return;
        audioEngine.prefetchCharacterLine({
          speakerId: b.speakerId,
          text: b.lines.join(' '),
          voiceProfile: resolveComedyVoiceProfile(b.speakerId),
          voiceDirection: b.voiceDirection,
          emotion:
            b.emotion === 'angry' ||
            b.emotion === 'shocked' ||
            b.emotion === 'amused' ||
            b.emotion === 'suspicious' ||
            b.emotion === 'laughing'
              ? b.emotion
              : 'confident',
          gesture:
            b.gesture === 'pointing' ||
            b.gesture === 'hands_on_hips' ||
            b.gesture === 'hair_flip' ||
            b.gesture === 'leaning_in' ||
            b.gesture === 'clapping_back'
              ? b.gesture
              : 'idle',
          highPriority,
        });
      };

      if (step === 'host_handoff' || step === 'club_lights') {
        audioEngine.prefetchCharacterLine({
          speakerId: 'letta_comedian',
          text: routine.duoIntroLine,
          voiceProfile: resolveComedyVoiceProfile('letta_comedian'),
          voiceDirection:
            'Burst onto the two-mic club stage chuckling brightly under the neon BADDIES TO BOARDROOMS REUNION marquee.',
          emotion: 'laughing',
          gesture: 'clapping_back',
          highPriority: true,
        });
        prefetchBeat(0, true);
        prefetchBeat(1, false);
      } else if (step === 'duo_entrance') {
        prefetchBeat(0, true);
        prefetchBeat(1, false);
        prefetchBeat(2, false);
      } else if (step === 'performing') {
        const cutaway = routine.reactionShots.find(
          (r) => r.triggerAfterBeatIndex === currentBeatIdx
        );
        if (cutaway) {
          audioEngine.prefetchCharacterLine({
            speakerId: cutaway.characterId,
            text: cutaway.reactionLine,
            voiceProfile: resolveComedyVoiceProfile(cutaway.characterId),
            voiceDirection:
              'Spontaneous amused or defensive cast reaction yelled straight from the reunion stage sofa.',
            emotion:
              cutaway.emotion === 'angry' ||
              cutaway.emotion === 'shocked' ||
              cutaway.emotion === 'amused' ||
              cutaway.emotion === 'suspicious' ||
              cutaway.emotion === 'laughing'
                ? cutaway.emotion
                : 'laughing',
            gesture: 'clapping_back',
            highPriority: true,
          });
        }
        prefetchBeat(currentBeatIdx + 1, !cutaway);
        prefetchBeat(currentBeatIdx + 2, false);
        if (currentBeatIdx >= routine.beats.length - 2) {
          audioEngine.prefetchCharacterLine({
            speakerId: 'narrator',
            text: routine.closingTagLine,
            voiceProfile: resolveComedyVoiceProfile('narrator'),
            voiceDirection:
              'Upbeat Reunion broadcast host wrapping up Dezi and Letta’s comedy set before rolling Reunion credits.',
            emotion: 'confident',
            gesture: 'idle',
            highPriority: currentBeatIdx === routine.beats.length - 1 && !cutaway,
          });
        }
      } else if (step === 'cast_cutaway') {
        if (currentBeatIdx < routine.beats.length - 1) {
          prefetchBeat(currentBeatIdx + 1, true);
          prefetchBeat(currentBeatIdx + 2, false);
        } else {
          audioEngine.prefetchCharacterLine({
            speakerId: 'narrator',
            text: routine.closingTagLine,
            voiceProfile: resolveComedyVoiceProfile('narrator'),
            voiceDirection:
              'Upbeat Reunion broadcast host wrapping up Dezi and Letta’s comedy set before rolling Reunion credits.',
            emotion: 'confident',
            gesture: 'idle',
            highPriority: true,
          });
        }
      }
    },
    [resolveComedyVoiceProfile]
  );

  const speakComedyLine = useCallback(
    (params: {
      speakerId: string;
      text: string;
      voiceDirection?: string;
      emotion?: 'confident' | 'angry' | 'amused' | 'shocked' | 'suspicious' | 'laughing';
      gesture?: 'idle' | 'pointing' | 'hands_on_hips' | 'hair_flip' | 'leaning_in' | 'clapping_back';
      lineLockKey?: string;
      forceRestart?: boolean;
      onComplete?: () => void;
    }) => {
      clearScheduledAdvance();
      const {
        speakerId,
        text,
        voiceDirection,
        emotion = 'amused',
        gesture = 'idle',
        lineLockKey,
        forceRestart = false,
        onComplete,
      } = params;

      const vp = resolveComedyVoiceProfile(speakerId);

      audioEngine.speakCharacterLine({
        speakerId,
        text,
        voiceProfile: vp,
        voiceDirection,
        emotion,
        gesture,
        ownerKey,
        lineLockKey,
        forceRestart,
        onEnd: () => {
          onComplete?.();
        },
      });
    },
    [clearScheduledAdvance, resolveComedyVoiceProfile]
  );

  const advanceTheaterStep = useCallback(() => {
    clearScheduledAdvance();
    audioEngine.stopSpeechIfOwner(ownerKey);
    completedStepKeyRef.current = '';

    if (theaterStep === 'host_handoff') {
      setTheaterStep('club_lights');
    } else if (theaterStep === 'club_lights') {
      setTheaterStep('duo_entrance');
    } else if (theaterStep === 'duo_entrance') {
      setBeatIndex(0);
      setActiveCutawayIdx(null);
      setTheaterStep('performing');
    } else if (theaterStep === 'performing') {
      const cutawayIdx = activeRoutine.reactionShots.findIndex(
        (r) => r.triggerAfterBeatIndex === beatIndex
      );
      if (cutawayIdx >= 0 && activeCutawayIdx !== cutawayIdx) {
        setActiveCutawayIdx(cutawayIdx);
        setTheaterStep('cast_cutaway');
        return;
      }
      if (beatIndex < activeRoutine.beats.length - 1) {
        setBeatIndex((idx) => idx + 1);
      } else {
        recordRoutineInArchive(activeRoutine);
        setTheaterStep('closing_ovation');
      }
    } else if (theaterStep === 'cast_cutaway') {
      setActiveCutawayIdx(null);
      if (beatIndex < activeRoutine.beats.length - 1) {
        setBeatIndex((idx) => idx + 1);
        setTheaterStep('performing');
      } else {
        recordRoutineInArchive(activeRoutine);
        setTheaterStep('closing_ovation');
      }
    }
  }, [
    activeCutawayIdx,
    activeRoutine,
    beatIndex,
    clearScheduledAdvance,
    recordRoutineInArchive,
    theaterStep,
  ]);

  const advanceTheaterStepRef = useRef(advanceTheaterStep);
  advanceTheaterStepRef.current = advanceTheaterStep;

  const { runLocked } = useActionLock(400);
  const activeRoutineRef = useRef(activeRoutine);
  const activeBeatRef = useRef(activeBeat);
  const activeCutawayRef = useRef(activeCutaway);
  activeRoutineRef.current = activeRoutine;
  activeBeatRef.current = activeBeat;
  activeCutawayRef.current = activeCutaway;

  const buildComedyLineKey = useCallback(
    (routineId: string, step: ComedyTheaterStep, bIdx: number, cIdx: number | null) => {
      const seasonId = episodeContext?.season ?? activeSeason ?? 1;
      const episodeId = episodeContext?.id ?? 0;
      return `${seasonId}-${episodeId}-comedy_${routineId}_${step}-${bIdx}_${cIdx ?? 'none'}`;
    },
    [activeSeason, episodeContext?.id, episodeContext?.season]
  );

  // 10-second soft-lock watchdog: unlocks Force Next UI & only auto-advances if already completed (NEVER double-speaks!)
  const { stalled: isComedyStepStalled } = useStageWatchdog(
    `${activeRoutine.id}:${theaterStep}:${beatIndex}:${activeCutawayIdx ?? 'none'}`,
    Boolean(isOpen && activeTab === 'stage' && theaterStep !== 'lobby' && theaterStep !== 'closing_ovation'),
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

  // Trigger stage speech / ambience transitions cleanly per theaterStep
  useEffect(() => {
    prevMutedRef.current = isMuted;
    prevAudioUnlockedRef.current = audioUnlocked;

    if (!isOpen || activeTab !== 'stage' || theaterStep === 'lobby') {
      return;
    }

    const routine = activeRoutineRef.current;
    const beat = activeBeatRef.current;
    const cutaway = activeCutawayRef.current;
    const currentLineKey = buildComedyLineKey(routine.id, theaterStep, beatIndex, activeCutawayIdx);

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

    const customHandoffText = followedPoetTitleRef.current
      ? `Thank you Ty and Mary for “${followedPoetTitleRef.current}”! Keep holding onto those tissues, Mansion, because Official Comedians Dezi and Letta are hitting the Season ${routine.seasonNumber} Reunion stage right now!`
      : routine.hostHandoffLine;

    clearScheduledAdvance();
    prefetchComedyLookahead(routine, theaterStep, beatIndex);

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

    if (theaterStep === 'host_handoff') {
      audioEngine.setPoetAmbienceMode('none');
      speakComedyLine({
        speakerId: 'narrator',
        text: customHandoffText,
        voiceDirection:
          'Electric Reunion host voice welcoming Dezi and Letta immediately after Ty and Mary conclude poetry.',
        emotion: 'confident',
        lineLockKey: effectiveLineKey,
        forceRestart: isExplicitStageReplay,
        onComplete: () => {
          completedStepKeyRef.current = currentLineKey;
          scheduleStepAdvance(customHandoffText, UNIFIED_POST_SPEECH_PAUSE_MS, true);
        },
      });
    } else if (theaterStep === 'club_lights') {
      audioEngine.setPoetAmbienceMode('comedy_club');
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        advanceTheaterStepRef.current();
      }, 600);
    } else if (theaterStep === 'duo_entrance') {
      audioEngine.setPoetAmbienceMode('comedy_club');
      setSelectedBackdrop('duo_comedy_stage');
      speakComedyLine({
        speakerId: 'letta_comedian',
        text: routine.duoIntroLine,
        voiceDirection:
          'Burst onto the two-mic club stage chuckling brightly under the neon BADDIES TO BOARDROOMS REUNION marquee.',
        emotion: 'laughing',
        gesture: 'clapping_back',
        lineLockKey: effectiveLineKey,
        forceRestart: isExplicitStageReplay,
        onComplete: () => {
          completedStepKeyRef.current = currentLineKey;
          scheduleStepAdvance(routine.duoIntroLine, UNIFIED_POST_SPEECH_PAUSE_MS, true);
        },
      });
    } else if (theaterStep === 'performing' && beat) {
      audioEngine.setPoetAmbienceMode('comedy_club');
      if (beat.backdropId) {
        setSelectedBackdrop(beat.backdropId);
      }
      const fullBeatSpeech = beat.lines.join(' ');
      speakComedyLine({
        speakerId: beat.speakerId,
        text: fullBeatSpeech,
        voiceDirection: beat.voiceDirection,
        emotion:
          beat.emotion === 'angry' ||
          beat.emotion === 'shocked' ||
          beat.emotion === 'amused' ||
          beat.emotion === 'suspicious' ||
          beat.emotion === 'laughing'
            ? beat.emotion
            : 'confident',
        gesture:
          beat.gesture === 'pointing' ||
          beat.gesture === 'hands_on_hips' ||
          beat.gesture === 'hair_flip' ||
          beat.gesture === 'leaning_in' ||
          beat.gesture === 'clapping_back'
            ? beat.gesture
            : 'idle',
        lineLockKey: effectiveLineKey,
        forceRestart: isExplicitStageReplay,
        onComplete: () => {
          completedStepKeyRef.current = currentLineKey;
          scheduleStepAdvance(fullBeatSpeech, 500, false);
        },
      });
    } else if (theaterStep === 'cast_cutaway' && cutaway) {
      audioEngine.setPoetAmbienceMode('comedy_club');
      speakComedyLine({
        speakerId: cutaway.characterId,
        text: cutaway.reactionLine,
        voiceDirection:
          'Spontaneous amused or defensive cast reaction yelled straight from the reunion stage sofa.',
        emotion:
          cutaway.emotion === 'angry' ||
          cutaway.emotion === 'shocked' ||
          cutaway.emotion === 'amused' ||
          cutaway.emotion === 'suspicious' ||
          cutaway.emotion === 'laughing'
            ? cutaway.emotion
            : 'laughing',
        gesture: 'clapping_back',
        lineLockKey: effectiveLineKey,
        forceRestart: isExplicitStageReplay,
        onComplete: () => {
          completedStepKeyRef.current = currentLineKey;
          scheduleStepAdvance(cutaway.reactionLine, 500, false);
        },
      });
    } else if (theaterStep === 'closing_ovation') {
      audioEngine.setPoetAmbienceMode('comedy_club');
      setSelectedBackdrop('duo_comedy_stage');
      speakComedyLine({
        speakerId: 'narrator',
        text: routine.closingTagLine,
        voiceDirection:
          'Upbeat Reunion broadcast host wrapping up Dezi and Letta’s comedy set before rolling Reunion credits.',
        emotion: 'confident',
        lineLockKey: effectiveLineKey,
        forceRestart: isExplicitStageReplay,
        onComplete: () => {
          completedStepKeyRef.current = currentLineKey;
          if (autoAdvanceRef.current && onAfterCompleteRef.current) {
            clearScheduledAdvance();
            const effectiveMuted = isMutedRef.current && audioEngine.getSettings().isMuted;
            const delayMs = effectiveMuted
              ? getMutedReadingDelayMs(routine.closingTagLine)
              : 900;
            timerRef.current = window.setTimeout(() => {
              timerRef.current = null;
              if (!autoAdvanceRef.current) return;
              stopComedyAudio();
              onAfterCompleteRef.current?.();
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
    beatIndex,
    activeCutawayIdx,
    activeRoutine.id,
    isMuted,
    stageReplayNonce,
  ]);

  // Clear pending Auto-Play timer immediately when paused; resume seamlessly when re-enabled after line finished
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
      (theaterStep === 'performing' || theaterStep === 'cast_cutaway') &&
      !audioEngine.isCurrentlySpeaking() &&
      timerRef.current === null
    ) {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (!autoAdvanceRef.current) return;
        advanceTheaterStepRef.current();
      }, 300);
    } else if (
      theaterStep === 'closing_ovation' &&
      onAfterCompleteRef.current &&
      !audioEngine.isCurrentlySpeaking() &&
      timerRef.current === null
    ) {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (!autoAdvanceRef.current) return;
        stopComedyAudio();
        onAfterCompleteRef.current?.();
      }, 500);
    }
  }, [autoAdvance, isOpen, activeTab, theaterStep, clearScheduledAdvance, stopComedyAudio]);

  const startComedySet = (routine: ComedyRoutine) => {
    runLocked(() => {
      audioEngine.unlockAudio();
      if (isMuted) {
        audioEngine.updateSettings({ isMuted: false });
        onToggleMute();
      }
      audioEngine.clearLineLock();
      stopComedyAudio();
      spokenStepKeyRef.current = '';
      completedStepKeyRef.current = '';
      setActiveRoutineId(routine.id);
      setSelectedBackdrop(routine.backdropId);
      setBeatIndex(0);
      setActiveCutawayIdx(null);
      loggedRunRef.current = null;
      setActiveTab('stage');
      setTheaterStep('host_handoff');
      setStageReplayNonce((n) => n + 1);
    }, 200);
  };

  const filteredRoutines = useMemo(() => {
    const q = routineSearch.trim().toLowerCase();
    return REUNION_COMEDY_ROUTINES.filter((r) => {
      if (genFilter !== 'all' && String(r.generation) !== genFilter) return false;
      if (!q) return true;
      const castNames = r.referencedCharacterIds
        .map((cid) => CAST_ROSTER[cid]?.name || cid)
        .join(' ')
        .toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        `season ${r.seasonNumber}`.includes(q) ||
        castNames.includes(q) ||
        r.referencedEventSummaries.some((ev) => ev.toLowerCase().includes(q))
      );
    });
  }, [genFilter, routineSearch]);

  // Compute current pose specs for duo display
  const activeStageBackdrop =
    COMEDY_STAGE_BACKDROPS[selectedBackdrop] || COMEDY_STAGE_BACKDROPS.duo_comedy_stage;

  const isSoloSpotlight = selectedBackdrop === 'solo_spotlight_stage' && theaterStep === 'performing';

  const deziCurrentPose = useMemo(() => {
    if (theaterStep === 'performing' && activeBeat) {
      if (activeBeat.speakerId === 'dezi_comedian') {
        return findComedianPoseSpec(activeBeat.poseId);
      }
      if (activeBeat.coHostPoseId && activeBeat.coHostPoseId.startsWith('dezi_')) {
        return findComedianPoseSpec(activeBeat.coHostPoseId);
      }
    }
    return COMEDIAN_PROFILES.dezi_comedian.poses[0];
  }, [activeBeat, theaterStep]);

  const lettaCurrentPose = useMemo(() => {
    if (theaterStep === 'performing' && activeBeat) {
      if (activeBeat.speakerId === 'letta_comedian') {
        return findComedianPoseSpec(activeBeat.poseId);
      }
      if (activeBeat.coHostPoseId && activeBeat.coHostPoseId.startsWith('letta_')) {
        return findComedianPoseSpec(activeBeat.coHostPoseId);
      }
    }
    return COMEDIAN_PROFILES.letta_comedian.poses[0];
  }, [activeBeat, theaterStep]);

  // Early return strictly AFTER all hooks
  if (!isOpen) return null;

  const currentStageLine = (() => {
    if (theaterStep === 'host_handoff') {
      return followedPoetTitle
        ? `Thank you Ty and Mary for “${followedPoetTitle}”! Dry those tears and tighten your lacefronts, Mansion—because South Central L.A.’s Dezi and Sacramento’s Letta are taking over the Season ${activeRoutine.seasonNumber} Reunion stage right now!`
        : activeRoutine.hostHandoffLine;
    }
    if (theaterStep === 'club_lights') {
      return 'Brick walls warm up under the neon BADDIES TO BOARDROOMS REUNION sign—NorCal vs. SoCal two-mic roast set starts now.';
    }
    if (theaterStep === 'duo_entrance') {
      return activeRoutine.duoIntroLine;
    }
    if (theaterStep === 'performing' && activeBeat) {
      return activeBeat.lines.join(' ');
    }
    if (theaterStep === 'cast_cutaway' && activeCutaway) {
      return activeCutaway.reactionLine;
    }
    if (theaterStep === 'closing_ovation') {
      return activeRoutine.closingTagLine;
    }
    return '';
  })();

  const speakerLabel = (() => {
    if (theaterStep === 'host_handoff' || theaterStep === 'closing_ovation') {
      return 'REUNION HOST · POST-POETRY HANDOFF';
    }
    if (theaterStep === 'duo_entrance') {
      return 'LETTA · SAC-TOWN NORCAL';
    }
    if (theaterStep === 'performing' && activeBeat) {
      return activeBeat.speakerId === 'dezi_comedian'
        ? `DEZI (L.A. · CANCER) · ${BEAT_KIND_LABELS[activeBeat.beatKind].toUpperCase()}`
        : `LETTA (SAC-TOWN) · ${BEAT_KIND_LABELS[activeBeat.beatKind].toUpperCase()}`;
    }
    if (theaterStep === 'cast_cutaway' && activeCutaway) {
      return `${CAST_ROSTER[activeCutaway.characterId]?.name || 'CAST'} · COUCH REACTION`;
    }
    return 'BADDIES TO BOARDROOMS REUNION COMEDY STAGE';
  })();

  const finishAndReturnToReunion = () => {
    recordRoutineInArchive(activeRoutine);
    stopComedyAudio();
    if (onAfterComplete) {
      onAfterComplete();
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#08040e]/95 backdrop-blur-md flex flex-col overflow-hidden text-white">
      {/* Top Bar */}
      <header className="shrink-0 px-3 sm:px-5 py-2 sm:py-2.5 bg-[#12091c] border-b border-amber-400/25 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-amber-500 to-rose-600 flex items-center justify-center shadow-lg shrink-0">
            <Laugh className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="hidden sm:block text-[10px] font-bold uppercase tracking-widest text-amber-300 truncate">
              Official Reunion Comedy Stage · Follows Poetry
            </div>
            <h1 className="font-display font-black text-sm sm:text-base text-white truncate">
              Dezi &amp; Letta · Comedy Club
            </h1>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'stage', label: 'Stage', icon: Mic },
              { id: 'comedians', label: 'Meet Duo', icon: Users },
              { id: 'routines', label: '25 Sets', icon: Flame },
              { id: 'archive', label: 'Archive', icon: Archive },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 py-1 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-amber-500 text-[#120804]'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? 'Unmute Voices' : 'Mute Voices'}
            className={`min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] rounded-lg sm:rounded-xl border text-xs font-bold flex items-center justify-center ${
              isMuted
                ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                : 'bg-white/10 border-white/15 text-slate-200 hover:text-white'
            }`}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              stopComedyAudio();
              onClose();
            }}
            aria-label="Close Comedy Stage"
            className="min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] rounded-lg sm:rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </nav>
      </header>

      {/* Main Content Scroll / Stage Area */}
      <main
        className={`flex-1 min-h-0 ${
          activeTab === 'stage' && theaterStep !== 'lobby'
            ? 'flex flex-col overflow-hidden'
            : 'overflow-y-auto'
        }`}
      >
        {/* ==================== TAB 1: LIVE REUNION COMEDY STAGE ==================== */}
        {activeTab === 'stage' && (
          <div className="h-full min-h-0 flex-1 flex flex-col">
            {theaterStep === 'lobby' ? (
              <div className="max-w-5xl mx-auto w-full p-4 sm:p-8 space-y-6">
                {/* Strict Reunion Order Notice */}
                <div className="rounded-2xl bg-[#180c24] border border-amber-400/40 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2 max-w-2xl">
                    <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                      Official Reunion Finale Sequence · Season {matchedReunionRoutine.seasonNumber}
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-display font-black text-white">
                      “{matchedReunionRoutine.title}”
                    </h2>
                    <p className="text-sm text-slate-300">
                      {matchedReunionRoutine.continuityNote}. Performs strictly after Ty &amp; Mary conclude spoken-word poetry, featuring two-mic banter, cast roasts, couch cutaways, and audience reactions.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => startComedySet(matchedReunionRoutine)}
                      className="min-h-[48px] px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-white font-display font-black text-sm flex items-center justify-center gap-2 shadow-xl"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Start Season {matchedReunionRoutine.seasonNumber} Comedy Set</span>
                    </button>
                  </div>
                </div>

                {/* Official Stage Angle Preview Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.values(COMEDY_STAGE_BACKDROPS).map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => {
                        setSelectedBackdrop(bg.id);
                        startComedySet({ ...matchedReunionRoutine, backdropId: bg.id });
                      }}
                      className="group rounded-2xl overflow-hidden bg-[#130a1e] border border-white/15 hover:border-amber-400 text-left transition-all flex flex-col"
                    >
                      <div className="relative h-56 w-full overflow-hidden">
                        <img
                          src={bg.imageUrl}
                          alt={bg.label}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#130a1e] via-transparent to-black/30" />
                        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
                          <span className="text-sm font-display font-black text-white">
                            {bg.label}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-[#120804] text-[11px] font-black">
                            Play On Stage
                          </span>
                        </div>
                      </div>
                      <p className="p-4 text-xs text-slate-300 leading-relaxed">
                        {bg.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* ACTIVE COMEDY CLUB PERFORMANCE THEATER */
              <div className="relative flex-1 min-h-0 flex flex-col justify-between overflow-hidden bg-black">
                {/* Uploaded Comedy Club Stage Backdrop */}
                <div className="absolute inset-0 z-0">
                  <img
                    src={activeStageBackdrop.imageUrl}
                    alt={activeStageBackdrop.label}
                    className={`w-full h-full object-cover object-center transition-all duration-700 ${
                      theaterStep === 'club_lights' ? 'brightness-90 scale-[1.02]' : 'brightness-95'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07030c] via-black/25 to-black/55" />
                </div>

                {/* Top Performance Status Bar (Compact) */}
                <div className="relative z-10 shrink-0 px-3 sm:px-5 pt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="rounded-xl bg-black/75 border border-amber-400/40 px-3 py-1.5 backdrop-blur-md min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300 truncate">
                      Season {activeRoutine.seasonNumber} Reunion · Post-Poetry Comedy Set
                    </div>
                    <div className="text-xs sm:text-sm font-display font-black text-white truncate">
                      {activeRoutine.title}
                    </div>
                  </div>

                  {/* Backdrop Angle Switcher */}
                  <div className="flex items-center gap-1 bg-black/70 border border-white/15 rounded-xl p-1 backdrop-blur-md shrink-0">
                    {Object.values(COMEDY_STAGE_BACKDROPS).map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => setSelectedBackdrop(bg.id)}
                        className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-colors whitespace-nowrap ${
                          selectedBackdrop === bg.id
                            ? 'bg-amber-500 text-[#120804]'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {bg.id === 'duo_comedy_stage' ? 'Two-Mic Club' : 'Spotlight'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Stage Actors Layer (Full-Body Crown-to-Heels Safe Zone) */}
                <div className="relative z-10 flex-1 min-h-0 w-full flex items-end justify-center px-2 sm:px-6 pt-7 sm:pt-8 pb-0.5 overflow-hidden">
                  {theaterStep === 'cast_cutaway' && activeCutaway ? (
                    <div className="flex items-end justify-center gap-4 sm:gap-10 w-full max-w-4xl h-full">
                      <div className="h-full w-full max-w-[clamp(200px,44vw,340px)] flex items-end justify-center">
                        <AnimatedCastCharacter
                          characterId={activeCutaway.characterId}
                          stageSlot="solo"
                          activeSpeakerSlot="solo"
                          isFocusSpeaker={true}
                          isActivelySpeakingAudio={speakingSpeakerId === activeCutaway.characterId}
                          mouthLevel={mouthLevel}
                          mouthViseme={mouthViseme}
                          emotion={activeCutaway.emotion}
                          gesture="clapping_back"
                          activeOutfitId={relationships[activeCutaway.characterId]?.activeOutfitId}
                          seasonNumber={episodeContext?.season || activeRoutine.seasonNumber || activeSeason}
                          episode={episodeContext}
                          dialogueText={activeCutaway.reactionLine}
                          venueAccentHex="#f59e0b"
                        />
                      </div>
                      <div className="hidden sm:flex flex-col max-w-xs rounded-2xl bg-[#120a1c]/90 border border-amber-400/50 p-3.5 mb-8 shadow-2xl">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          Reunion Couch Cutaway
                        </div>
                        <div className="text-sm font-display font-black text-white mt-0.5">
                          {CAST_ROSTER[activeCutaway.characterId]?.name}
                        </div>
                        <p className="text-xs text-slate-300 mt-1">
                          Reacting live from the reunion stage seats while the comedy club roars.
                        </p>
                      </div>
                    </div>
                  ) : isSoloSpotlight && activeBeat ? (
                    <div className="flex items-end justify-center w-full max-w-3xl h-full">
                      <div className="h-full w-full max-w-[clamp(220px,46vw,380px)] flex items-end justify-center">
                        <AnimatedCastCharacter
                          characterId={activeBeat.speakerId}
                          stageSlot="solo"
                          activeSpeakerSlot="solo"
                          isFocusSpeaker={true}
                          isActivelySpeakingAudio={speakingSpeakerId === activeBeat.speakerId}
                          mouthLevel={mouthLevel}
                          mouthViseme={mouthViseme}
                          emotion={activeBeat.emotion}
                          gesture={activeBeat.gesture}
                          rigIdOverride={findComedianPoseSpec(activeBeat.poseId).rigId}
                          portraitUrlOverride={findComedianPoseSpec(activeBeat.poseId).imageUrl}
                          seasonNumber={episodeContext?.season || activeRoutine.seasonNumber || activeSeason}
                          episode={episodeContext}
                          dialogueText={activeBeat.lines.join(' ')}
                          venueAccentHex="#f97316"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-end justify-evenly gap-2 sm:gap-10 w-full max-w-[clamp(320px,86vw,780px)] h-[min(100%,56dvh)] sm:h-full overflow-visible">
                      {/* Left Mic — Dezi */}
                      <div className="h-full flex-1 min-w-0 flex items-end justify-center overflow-visible">
                        <AnimatedCastCharacter
                          characterId="dezi_comedian"
                          stageSlot="left"
                          targetSlot="right"
                          activeSpeakerSlot={
                            theaterStep === 'performing' && activeBeat?.speakerId === 'dezi_comedian'
                              ? 'left'
                              : theaterStep === 'duo_entrance' ||
                                  (theaterStep === 'performing' &&
                                    activeBeat?.speakerId === 'letta_comedian')
                                ? 'right'
                                : 'solo'
                          }
                          isFocusSpeaker={
                            theaterStep === 'performing' && activeBeat?.speakerId === 'dezi_comedian'
                          }
                          isActivelySpeakingAudio={speakingSpeakerId === 'dezi_comedian'}
                          mouthLevel={mouthLevel}
                          mouthViseme={mouthViseme}
                          emotion={
                            theaterStep === 'performing' && activeBeat?.speakerId === 'dezi_comedian'
                              ? activeBeat.emotion
                              : 'amused'
                          }
                          gesture={
                            theaterStep === 'performing' && activeBeat?.speakerId === 'dezi_comedian'
                              ? activeBeat.gesture
                              : 'idle'
                          }
                          rigIdOverride={deziCurrentPose.rigId}
                          portraitUrlOverride={deziCurrentPose.imageUrl}
                          seasonNumber={episodeContext?.season || activeRoutine.seasonNumber || activeSeason}
                          episode={episodeContext}
                          dialogueText={
                            theaterStep === 'performing' && activeBeat?.speakerId === 'dezi_comedian'
                              ? activeBeat.lines.join(' ')
                              : undefined
                          }
                          venueAccentHex="#f97316"
                        />
                      </div>

                      {/* Right Mic — Letta */}
                      <div className="h-full flex-1 min-w-0 flex items-end justify-center overflow-visible">
                        <AnimatedCastCharacter
                          characterId="letta_comedian"
                          stageSlot="right"
                          targetSlot="left"
                          activeSpeakerSlot={
                            theaterStep === 'duo_entrance' ||
                            (theaterStep === 'performing' && activeBeat?.speakerId === 'letta_comedian')
                              ? 'right'
                              : theaterStep === 'performing' &&
                                  activeBeat?.speakerId === 'dezi_comedian'
                                ? 'left'
                                : 'solo'
                          }
                          isFocusSpeaker={
                            theaterStep === 'duo_entrance' ||
                            (theaterStep === 'performing' && activeBeat?.speakerId === 'letta_comedian')
                          }
                          isActivelySpeakingAudio={speakingSpeakerId === 'letta_comedian'}
                          mouthLevel={mouthLevel}
                          mouthViseme={mouthViseme}
                          emotion={
                            theaterStep === 'performing' && activeBeat?.speakerId === 'letta_comedian'
                              ? activeBeat.emotion
                              : 'laughing'
                          }
                          gesture={
                            theaterStep === 'performing' && activeBeat?.speakerId === 'letta_comedian'
                              ? activeBeat.gesture
                              : 'idle'
                          }
                          rigIdOverride={lettaCurrentPose.rigId}
                          portraitUrlOverride={lettaCurrentPose.imageUrl}
                          seasonNumber={episodeContext?.season || activeRoutine.seasonNumber || activeSeason}
                          episode={episodeContext}
                          dialogueText={
                            theaterStep === 'performing' && activeBeat?.speakerId === 'letta_comedian'
                              ? activeBeat.lines.join(' ')
                              : undefined
                          }
                          venueAccentHex="#eab308"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Compact Bottom Stage Dialogue & Controls */}
                <div className="relative z-10 shrink-0 px-2.5 sm:px-5 pb-2 sm:pb-3">
                  <div className="max-w-[900px] mx-auto w-full max-h-[24dvh] overflow-y-auto rounded-xl sm:rounded-2xl bg-[#0e0717]/95 border border-amber-400/45 px-3 py-2 sm:px-4 sm:py-2.5 space-y-1.5 shadow-2xl backdrop-blur-md">
                    {/* Speaker & Live Audience Reaction Header */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1 border-b border-white/10">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="px-2 py-0.5 rounded-md bg-amber-500 text-[#120804] text-[10px] sm:text-[11px] font-black tracking-wider uppercase shrink-0">
                          {speakerLabel}
                        </span>
                        {theaterStep === 'performing' && activeBeat && (
                          <span className="text-[10px] sm:text-[11px] font-bold text-rose-300 truncate">
                            Bit {beatIndex + 1}/{activeRoutine.beats.length} ·{' '}
                            {AUDIENCE_BADGE_LABELS[activeBeat.audienceReaction]}
                          </span>
                        )}
                      </div>

                      {theaterStep === 'performing' && activeBeat && (
                        <span className="hidden sm:inline text-[10.5px] text-amber-200/90 italic truncate">
                          {activeBeat.audienceCaption}
                        </span>
                      )}
                    </div>

                    {/* Clean Visible Dialogue Text (No Stage Brackets!) */}
                    <p className="text-[clamp(12px,1.55dvh,14.5px)] font-medium text-white leading-snug">
                      {currentStageLine}
                    </p>

                    {/* Compact Inline Theater Stepper & Action Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-white/10">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setAutoAdvance((v) => {
                              if (v) clearScheduledAdvance();
                              return !v;
                            });
                          }}
                          className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ${
                            autoAdvance
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                              : 'bg-white/10 border-white/15 text-slate-300'
                          }`}
                        >
                          {autoAdvance ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                          <span>{autoAdvance ? 'Auto Play' : 'Manual'}</span>
                        </button>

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
                          title="Replay current comedy beat"
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 border border-white/15 text-[11px] font-bold text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Replay</span>
                        </button>

                        {theaterStep === 'performing' && beatIndex > 0 && (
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
                                setBeatIndex((i) => Math.max(0, i - 1));
                                setStageReplayNonce((n) => n + 1);
                              }, 200);
                            }}
                            className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-slate-200 flex items-center gap-1 whitespace-nowrap"
                          >
                            <ChevronLeft className="w-3 h-3" />
                            <span>Prev</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 ml-auto">
                        {theaterStep === 'closing_ovation' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => startComedySet(activeRoutine)}
                              className="min-h-[32px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-white flex items-center gap-1 whitespace-nowrap"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Encore</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => runLocked(() => finishAndReturnToReunion(), 800)}
                              className="min-h-[32px] px-3.5 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-white font-display font-black text-[11px] sm:text-xs flex items-center gap-1 shadow-lg whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>
                                {onAfterComplete
                                  ? 'Reunion Ending & Credits'
                                  : 'Finish Comedy Stage'}
                              </span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => runLocked(() => advanceTheaterStep())}
                            className={`min-h-[32px] px-3.5 py-1 rounded-lg font-display font-black text-[11px] sm:text-xs flex items-center gap-1 whitespace-nowrap transition-colors ${
                              isComedyStepStalled
                                ? 'bg-emerald-400 hover:bg-emerald-300 text-[#09120c] ring-2 ring-emerald-200/70'
                                : 'bg-amber-500 hover:bg-amber-400 text-[#120804]'
                            }`}
                          >
                            <span>{isComedyStepStalled ? 'Force Next' : 'Next Beat'}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 2: MEET DEZI & LETTA ==================== */}
        {activeTab === 'comedians' && (
          <div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-8">
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                Permanent Reunion Comedians · NorCal vs. SoCal Unfiltered Comedy
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-black text-white">
                Sac-Town Grit Meets South Central L.A. Petty.
              </h2>
              <p className="text-sm text-slate-300 max-w-3xl">
                Letta (Sacramento, CA · April Aries/Taurus) and Dezi (Los Angeles, CA · July Cancer) take over under the neon BADDIES TO BOARDROOMS REUNION marquee right after Ty and Mary finish poetry—bringing raw NorCal vs. SoCal roasts and zero spared feelings.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {(['letta_comedian', 'dezi_comedian'] as const).map((cid) => {
                const profile = COMEDIAN_PROFILES[cid];
                const isDezi = cid === 'dezi_comedian';
                const poseIdx = isDezi ? deziPreviewPoseIdx : lettaPreviewPoseIdx;
                const setPoseIdx = isDezi ? setDeziPreviewPoseIdx : setLettaPreviewPoseIdx;
                const activePose = profile.poses[poseIdx] || profile.poses[0];
                const memberMeta = COMEDIANS_ROSTER[cid];

                return (
                  <section
                    key={cid}
                    className={`rounded-2xl border p-5 sm:p-6 space-y-5 bg-[#120b1a] ${
                      isDezi ? 'border-orange-500/40' : 'border-amber-400/40'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-stretch">
                      <div className="w-44 h-64 rounded-2xl bg-[#08050d] border border-white/10 overflow-hidden shrink-0 flex items-end justify-center">
                        <AnimatedCastCharacter
                          characterId={cid}
                          stageSlot="solo"
                          activeSpeakerSlot="solo"
                          isFocusSpeaker={true}
                          isActivelySpeakingAudio={false}
                          emotion={isDezi ? 'amused' : 'laughing'}
                          gesture="idle"
                          rigIdOverride={activePose.rigId}
                          portraitUrlOverride={activePose.imageUrl}
                          seasonNumber={activeSeason}
                          episode={episodeContext}
                          compactPreview={true}
                          venueAccentHex={isDezi ? '#f97316' : '#eab308'}
                        />
                      </div>

                      <div className="flex-1 space-y-3 min-w-0">
                        <div>
                          <div
                            className={`text-xs font-bold uppercase tracking-wider ${
                              isDezi ? 'text-orange-300' : 'text-amber-300'
                            }`}
                          >
                            {profile.moniker}
                          </div>
                          <h3 className="text-2xl font-display font-black text-white mt-0.5">
                            {profile.name}
                          </h3>
                          <div className="text-[11px] text-slate-400">{memberMeta?.handle}</div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${
                                isDezi
                                  ? 'bg-orange-500/20 border-orange-400/40 text-orange-200'
                                  : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                              }`}
                            >
                              Birthday: {profile.birthday} — {profile.zodiac}
                            </span>
                            <span className="text-[11px] font-bold bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-lg text-white">
                              Hometown: {profile.hometown}
                            </span>
                            <span className="text-[11px] font-bold bg-rose-500/15 border border-rose-400/35 px-2.5 py-0.5 rounded-lg text-rose-200">
                              {profile.regionTag}
                            </span>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {profile.personalitySummary}
                        </p>

                        <div className="text-xs text-slate-400 space-y-1.5">
                          <p>
                            <strong className="text-slate-200">Comedy Style:</strong>{' '}
                            {profile.comedyStyle}
                          </p>
                          <p>
                            <strong className="text-slate-200">NorCal vs. SoCal Chemistry:</strong>{' '}
                            {profile.dynamicWithPartner}
                          </p>
                          <p>
                            <strong className="text-slate-200">Signature Line:</strong> “
                            {profile.signatureCatchphrases[0]}”
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Official Wardrobe Switcher */}
                    <div className="space-y-2 pt-3 border-t border-white/10">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        Official Looks ({activePose.label})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {profile.poses
                          .filter((pose, idx, arr) => arr.findIndex((p) => p.imageUrl === pose.imageUrl) === idx)
                          .map((pose) => {
                            const origIdx = profile.poses.findIndex((p) => p.id === pose.id);
                            return (
                              <button
                                key={pose.id}
                                type="button"
                                onClick={() => setPoseIdx(origIdx)}
                                className={`text-left rounded-xl p-2 border transition-colors ${
                                  activePose.imageUrl === pose.imageUrl
                                    ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                                    : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                                }`}
                              >
                                <div className="text-[11px] font-bold truncate">{pose.label}</div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {pose.stageEnergyTag}
                                </div>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: ALL 25 SEASON REUNION ROUTINES ==================== */}
        {activeTab === 'routines' && (
          <div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                  25 Distinct Season Specials · Spoiler-Verified
                </div>
                <h2 className="text-2xl sm:text-3xl font-display font-black text-white">
                  Reunion Jokes &amp; Season Sets
                </h2>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={routineSearch}
                    onChange={(e) => setRoutineSearch(e.target.value)}
                    placeholder="Search season, cast or joke..."
                    className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#140d1d] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <select
                  value={genFilter}
                  onChange={(e) => setGenFilter(e.target.value as 'all' | '1' | '2' | '3' | '4')}
                  className="min-h-[40px] px-3 rounded-xl bg-[#140d1d] border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="all">All 4 Generations (25 Sets)</option>
                  <option value="1">Gen 1 (Seasons 1–7)</option>
                  <option value="2">Gen 2 (Seasons 8–14)</option>
                  <option value="3">Gen 3 (Seasons 15–20)</option>
                  <option value="4">Gen 4 (Seasons 21–25)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRoutines.map((routine) => {
                const check = verifyComedyRoutineContinuity(routine, {
                  activeSeason,
                  episode: episodeContext,
                });
                const isDone = archiveEntries.some(
                  (a) => a.seasonNumber === routine.seasonNumber
                );

                return (
                  <article
                    key={routine.id}
                    className="rounded-2xl bg-[#120b1a] border border-white/10 hover:border-amber-400/45 p-5 flex flex-col justify-between gap-4 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                            Season {routine.seasonNumber} Reunion · Gen {routine.generation}
                            {isDone ? ' · Performed' : ''}
                          </div>
                          <h3 className="text-lg font-display font-black text-white mt-0.5">
                            {routine.title}
                          </h3>
                        </div>

                        <div className="flex -space-x-2 shrink-0">
                          {routine.referencedCharacterIds.slice(0, 3).map((cid) => (
                            <CastPortraitImg
                              key={cid}
                              characterId={cid}
                              alt={CAST_ROSTER[cid]?.name || cid}
                              seasonNumber={routine.seasonNumber || activeSeason}
                              equippedOutfitId={relationships[cid]?.activeOutfitId}
                              className="w-8 h-8 rounded-full object-cover object-top border border-amber-400/40"
                            />
                          ))}
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                        {routine.beats[0]?.lines[0]}
                      </p>

                      <p className="text-[11px] text-slate-400">{routine.continuityNote}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                      <span className="text-[11px] font-semibold text-slate-400">
                        {check.valid
                          ? `${routine.beats.length} Bits · Ready`
                          : check.reason}
                      </span>
                      <button
                        type="button"
                        onClick={() => startComedySet(routine)}
                        className="min-h-[40px] px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#120804] text-xs font-black flex items-center gap-1.5 shrink-0"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Perform Set</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB 4: COMEDY PERFORMANCE ARCHIVE ==================== */}
        {activeTab === 'archive' && (
          <div className="max-w-5xl mx-auto p-4 sm:p-8 space-y-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                Permanent Reunion Comedy Ledger
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-black text-white">
                Dezi &amp; Letta Comedy Archive
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Every Reunion performance by Dezi &amp; Letta, including referenced castmates, established events, and callback history, is preserved permanently here so routines stay fresh.
              </p>
            </div>

            {archiveEntries.length === 0 ? (
              <div className="rounded-2xl bg-[#120b1a] border border-white/10 p-8 text-center space-y-3">
                <Laugh className="w-8 h-8 text-amber-300 mx-auto" />
                <p className="text-sm text-slate-300">
                  No Reunion comedy sets archived yet. Watch Dezi &amp; Letta follow Ty &amp; Mary after any Reunion finale—or launch a stage set now.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('stage')}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-amber-500 text-[#120804] font-display font-black text-xs"
                >
                  Open Comedy Stage
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {archiveEntries.map((entry) => {
                  const foundRoutine = REUNION_COMEDY_ROUTINES.find(
                    (r) => r.id === entry.routineId
                  );
                  return (
                    <div
                      key={`${entry.routineId}_${entry.seasonNumber}_${entry.performedAt}`}
                      className="rounded-2xl bg-[#120b1a] border border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                          Season {entry.seasonNumber} Reunion · {entry.comediansLabel} ·{' '}
                          {entry.jokesDelivered.length} Bits
                        </div>
                        <div className="text-base font-display font-black text-white">
                          {entry.title}
                        </div>
                        <div className="text-xs text-slate-400">
                          Roasted:{' '}
                          {entry.referencedCharacterIds
                            .map((cid) => CAST_ROSTER[cid]?.name || cid)
                            .join(', ')}{' '}
                          {entry.followedPoetTitle
                            ? `· Followed Poet Set: “${entry.followedPoetTitle}”`
                            : ''}{' '}
                          · {new Date(entry.performedAt).toLocaleDateString()}
                        </div>
                      </div>

                      {foundRoutine && (
                        <button
                          type="button"
                          onClick={() => startComedySet(foundRoutine)}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-amber-500 hover:text-[#120804] border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 shrink-0 transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Replay Set</span>
                        </button>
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
