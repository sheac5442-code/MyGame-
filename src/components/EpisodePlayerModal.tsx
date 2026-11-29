import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  FastForward,
  Feather,
  Flame,
  History,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SkipBack,
  Sparkles,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CAST_ROSTER, VOICE_PROFILES } from '../data/charactersAndVoices';
import {
  CANONICAL_GRADUATION_SEASONS,
  CANONICAL_RETURN_SEASONS,
} from '../data/auditionsAndCastingData';
import { VENUES } from '../data/venuesAndStore';
import { audioEngine, formatDialogueForSubtitle, MouthViseme } from '../services/audioAndVoice';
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
  EpisodeChoiceBranch,
  EpisodeData,
  VenueActionScene,
  VenueId,
} from '../types/game';
import { AnimatedCastCharacter, StageSlot } from './AnimatedCastCharacter';
import { LiveEnvironmentStage } from './LiveEnvironmentStage';

interface EpisodePlayerModalProps {
  episode?: EpisodeData | null;
  venueScene?: VenueActionScene | null;
  customConfessionScene?: {
    title: string;
    characterId: CharacterId;
    text: string;
    customImage?: string;
  } | null;
  playerChoices: Record<string, 'A' | 'B' | 'C' | 'D'>;
  continuityDb?: ContinuityDatabase;
  relationships: Record<CharacterId, CharacterRelationshipState>;
  mouthLevel: number;
  mouthViseme?: MouthViseme;
  speakingSpeakerId: string | null;
  subtitlesEnabled: boolean;
  isMuted: boolean;
  onToggleSubtitles: () => void;
  onToggleMute: () => void;
  autoPlay?: boolean;
  onToggleAutoPlay?: () => void;
  onTriggerShake: () => void;
  onTriggerCinematicFight?: (fight: CinematicFightData) => void;
  onRecordIntermediateChoice?: (
    episode: EpisodeData,
    stageIndex: 1 | 2 | 3,
    branch: EpisodeChoiceBranch
  ) => void;
  onCompleteEpisode: (episode: EpisodeData, chosenBranch: EpisodeChoiceBranch) => void;
  onCompleteVenueScene: (scene: VenueActionScene) => void;
  onOpenPoetsCorner?: (params: {
    episode?: EpisodeData | null;
    branch?: EpisodeChoiceBranch | null;
    autoStartTheater?: boolean;
    onAfterComplete?: () => void;
  }) => void;
  onOpenComedyStage?: (params: {
    episode?: EpisodeData | null;
    branch?: EpisodeChoiceBranch | null;
    autoStartTheater?: boolean;
    onAfterComplete?: () => void;
  }) => void;
  onClose: () => void;
  activeSeason?: number;
  unlockedUpgrades?: string[];
}

const EMOTION_LABELS: Record<string, string> = {
  confident: 'Unbothered · Boss Energy',
  angry: 'Heated · Ready to Snap',
  amused: 'Petty Smirk · Laughing',
  shocked: 'Gagged · Jaw Dropped',
  suspicious: 'Clocking Every Lie',
  scheming: 'Mastermind Plotting',
  laughing: 'Roasting Out Loud',
};

type ModalFlowPhase =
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

export const EpisodePlayerModal: React.FC<EpisodePlayerModalProps> = ({
  episode,
  venueScene,
  customConfessionScene,
  playerChoices,
  continuityDb,
  relationships,
  mouthLevel,
  mouthViseme = 'open',
  speakingSpeakerId,
  subtitlesEnabled,
  isMuted,
  autoPlay,
  onToggleAutoPlay,
  onToggleSubtitles,
  onToggleMute,
  onTriggerShake,
  onTriggerCinematicFight,
  onRecordIntermediateChoice,
  onCompleteEpisode,
  onCompleteVenueScene,
  onOpenPoetsCorner,
  onOpenComedyStage,
  onClose,
  activeSeason = 1,
  unlockedUpgrades = [],
}) => {
  const [beatIndex, setBeatIndex] = useState(0);
  const [phase, setPhase] = useState<ModalFlowPhase>('opening');
  const [stage1Branch, setStage1Branch] = useState<EpisodeChoiceBranch | null>(null);
  const [stage2Branch, setStage2Branch] = useState<EpisodeChoiceBranch | null>(null);
  const [stage3Branch, setStage3Branch] = useState<EpisodeChoiceBranch | null>(null);
  const [replayNonce, setReplayNonce] = useState(0);
  const [localAutoAdvance, setLocalAutoAdvance] = useState(true);
  const isAutoPlay = autoPlay !== undefined ? autoPlay : localAutoAdvance;
  const toggleAutoPlay = onToggleAutoPlay || (() => setLocalAutoAdvance((v) => !v));
  const [hitFlash, setHitFlash] = useState(false);
  useActiveAudioRefs();
  const [statusExpanded, setStatusExpanded] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(() => audioEngine.isAudioContextRunning());
  const autoAdvanceRef = useRef(isAutoPlay);
  autoAdvanceRef.current = isAutoPlay;
  const advanceTimerRef = useRef<number | null>(null);
  const reunionStageAutoLaunchedRef = useRef<boolean>(false);
  const lastSpokenLineKeyRef = useRef<string>('');
  const completedLineKeyRef = useRef<string>('');
  const prevReplayNonceRef = useRef<number>(0);
  const replayTapLockUntilRef = useRef<number>(0);

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const handleToggleAutoPlay = () => {
    audioEngine.unlockAudio();
    if (isAutoPlay) {
      clearAdvanceTimer();
    }
    toggleAutoPlay();
  };

  const cp1 = episode?.decisionCheckpoints?.[0];
  const cp2 = episode?.decisionCheckpoints?.[1];
  const cp3 = episode?.decisionCheckpoints?.[2];

  const isChoicePhase =
    phase === 'cp1_choice' || phase === 'cp2_choice' || phase === 'cp3_choice';

  const activeBeats: DialogueBeat[] = useMemo(() => {
    if (customConfessionScene) {
      return [
        {
          id: 'custom_conf_beat',
          speakerId: customConfessionScene.characterId,
          voiceDirection: 'Direct to Confessional studio camera with unfiltered attitude',
          text: customConfessionScene.text,
          emotion: 'confident',
          gesture: 'clapping_back',
          isConfessional: true,
          cameraEffect: 'split_confessional',
        },
      ];
    }
    if (venueScene) {
      return venueScene.beats;
    }
    if (!episode) return [];
    switch (phase) {
      case 'opening':
        return episode.openingBeats;
      case 'cp1_res':
        return stage1Branch?.resolutionBeats || [];
      case 'cp2_lead':
        return cp2?.leadBeats?.length ? cp2.leadBeats : episode.openingBeats.slice(-1);
      case 'cp2_res':
        return stage2Branch?.resolutionBeats || [];
      case 'cp3_lead':
        return cp3?.leadBeats?.length ? cp3.leadBeats : episode.openingBeats.slice(-1);
      case 'cp3_res':
        return stage3Branch?.resolutionBeats || [];
      default:
        return [];
    }
  }, [episode, venueScene, customConfessionScene, phase, stage1Branch, stage2Branch, stage3Branch, cp2, cp3]);

  const currentBeat = activeBeats[beatIndex] || activeBeats[0];
  const beatIndexRef = useRef<number>(beatIndex);
  const activeBeatsLenRef = useRef<number>(activeBeats.length);
  beatIndexRef.current = beatIndex;
  activeBeatsLenRef.current = activeBeats.length;

  const resolveBeatTextValue = (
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

    const uniqueRes = storyContinuityEngine.ensureUniqueBeat(
      { ...beat, text: rawText },
      episode?.code || 'S01E01',
      relationships,
      continuityDb
    );

    return {
      text: uniqueRes.beat.text,
      hasContinuity: hasContinuity || uniqueRes.wasRewritten,
    };
  };

  const { resolvedText, hasContinuity } = useMemo(() => {
    const res = resolveBeatTextValue(currentBeat);
    return { resolvedText: res.text, hasContinuity: res.hasContinuity };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentBeat, playerChoices, continuityDb]);

  const activeVenueId: VenueId = episode
    ? currentBeat?.venueOverride || episode.venueId
    : venueScene
      ? venueScene.venueId
      : VenueId.CONFESSIONAL_ROOM;

  const venueMeta = VENUES[activeVenueId] || VENUES[VenueId.VIP_LOUNGE];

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
    if (customConfessionScene) return [normalizeCastId(customConfessionScene.characterId)];
    const isReunion = episode?.isReunionEpisode === true;
    const epSeason = episode?.season || activeSeason;
    const visitingIds = new Set(
      (episode?.visitingCharacters || []).map((v) => normalizeCastId(v.characterId))
    );
    const graduatingIds = new Set(
      (episode?.graduatingCharacters || []).map((g) => normalizeCastId(g.characterId))
    );
    const filterActive = (cid: CharacterId): boolean => {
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

    const currentSpeaker =
      currentBeat?.speakerId && currentBeat.speakerId !== 'narrator'
        ? normalizeCastId(currentBeat.speakerId)
        : null;
    const rawTarget =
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

    const fallbackPool = (
      ['carmen', 'jayda', 'saige', 'priya', 'nyx', 'monique'] as CharacterId[]
    ).filter(filterActive);
    const safeFallbacks =
      fallbackPool.length > 0 ? fallbackPool : (['carmen', 'jayda', 'saige'] as CharacterId[]);

    const ensureVisible = (pool: CharacterId[]): CharacterId[] => {
      const required: CharacterId[] = [];
      if (currentSpeaker) required.push(currentSpeaker);
      if (rawTarget && rawTarget !== currentSpeaker) required.push(rawTarget);
      const merged = dedupeByIdentity([...pool, ...safeFallbacks]);
      const base = merged.slice(0, 3);
      if (required.some((r) => !base.includes(r))) {
        return dedupeByIdentity([...required, ...merged]).slice(0, 3);
      }
      return base;
    };

    if (venueScene) {
      return ensureVisible(venueScene.castInvolved.map(normalizeCastId).filter(filterActive));
    }

    if (episode) {
      return ensureVisible(
        episode.activeCharacters.map(normalizeCastId).filter(filterActive)
      );
    }
    return ensureVisible([]);
  }, [episode, venueScene, customConfessionScene, currentBeat, relationships, activeSeason]);

  useEffect(() => {
    if (!currentBeat || isChoicePhase || phase === 'summary') return;
    if (currentBeat.cameraEffect === 'shake_impact') {
      onTriggerShake();
      setHitFlash(true);
      const t = window.setTimeout(() => setHitFlash(false), 260);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [currentBeat, isChoicePhase, phase, onTriggerShake]);

  useEffect(() => {
    audioEngine.unlockAudio();
    setAudioUnlocked(audioEngine.isAudioContextRunning());
    const unsubUnlock = audioEngine.onAudioUnlocked((running) => {
      setAudioUnlocked(running);
    });
    return () => {
      unsubUnlock();
      audioEngine.stopSpeechIfOwner('episode_player_modal');
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const modalSceneId = episode
    ? `ep_${episode.id}`
    : venueScene
      ? `venue_${venueScene.venueId}_${venueScene.actionTitle}`
      : customConfessionScene
        ? `conf_${customConfessionScene.characterId}_${customConfessionScene.title}`
        : 'modal_scene';

  const currentBeatRef = useRef(currentBeat);
  const resolvedTextRef = useRef(resolvedText);
  const activeBeatsRef = useRef(activeBeats);
  const relationshipsRef = useRef(relationships);
  const sceneCastRef = useRef(sceneCast);
  const stage3BranchRef = useRef(stage3Branch);
  const cp1Ref = useRef(cp1);
  const cp2Ref = useRef(cp2);
  const cp3Ref = useRef(cp3);
  currentBeatRef.current = currentBeat;
  resolvedTextRef.current = resolvedText;
  activeBeatsRef.current = activeBeats;
  relationshipsRef.current = relationships;
  sceneCastRef.current = sceneCast;
  stage3BranchRef.current = stage3Branch;
  cp1Ref.current = cp1;
  cp2Ref.current = cp2;
  cp3Ref.current = cp3;

  const buildCompositeLineKey = (sceneId: string, lineIndex: number | string): string => {
    const seasonId = episode?.season ?? activeSeason ?? 1;
    const episodeId = episode?.id ?? modalSceneId;
    return `${seasonId}-${episodeId}-${sceneId}-${lineIndex}`;
  };

  const manualReplaySeqRef = useRef<number>(0);

  // Sync episode modal reveal with Narrator opening audio buffer readiness (0-second silence)
  const openingGateKey = `${modalSceneId}::${replayNonce}`;
  const [openingReadyKey, setOpeningReadyKey] = useState<string | null>(null);
  const [openingTypedChars, setOpeningTypedChars] = useState<number>(0);

  const isOpeningNarratorGateEligible =
    Boolean(episode) &&
    beatIndex === 0 &&
    phase === 'opening' &&
    !isChoicePhase &&
    Boolean(currentBeat);

  const isOpeningBufferAlreadyCached = (() => {
    const effectiveMuted = isMuted && audioEngine.getSettings().isMuted;
    if (!isOpeningNarratorGateEligible || effectiveMuted || !currentBeat) return true;
    const charId = currentBeat.speakerId;
    const normCharId = normalizeCastId(charId);
    const relState = relationships[normCharId] || relationships[charId];
    const castEntry = CAST_ROSTER[normCharId] || CAST_ROSTER[charId];
    const voiceProfile =
      charId === 'narrator'
        ? VOICE_PROFILES.voice_narrator_broadcast
        : VOICE_PROFILES[relState?.voiceProfileId] ||
          (castEntry?.voiceProfileId && VOICE_PROFILES[castEntry.voiceProfileId]) ||
          VOICE_PROFILES.voice_the_boss_f;
    return audioEngine.isLineAudioReadySync({
      speakerId: charId,
      text: resolvedText,
      voiceProfile,
      voiceDirection: currentBeat.voiceDirection,
      emotion: currentBeat.emotion,
      gesture: currentBeat.gesture,
      ownerKey: 'episode_player_modal',
      lineLockKey: buildCompositeLineKey('opening', 0),
    });
  })();

  const isOpeningAudioReady =
    !isOpeningNarratorGateEligible ||
    (isMuted && audioEngine.getSettings().isMuted) ||
    openingReadyKey === openingGateKey ||
    isOpeningBufferAlreadyCached;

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

  const formattedModalSubtitle = useMemo(
    () => formatDialogueForSubtitle(resolvedText),
    [resolvedText]
  );

  useEffect(() => {
    if (!isOpeningNarratorGateEligible) {
      setOpeningTypedChars(formattedModalSubtitle.length);
      return undefined;
    }
    if (isAwaitingOpeningReveal) {
      setOpeningTypedChars(0);
      return undefined;
    }
    const fullLen = formattedModalSubtitle.length;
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
    formattedModalSubtitle,
    openingGateKey,
  ]);

  const displayedModalSubtitle = isOpeningNarratorGateEligible
    ? formattedModalSubtitle.slice(0, openingTypedChars)
    : formattedModalSubtitle;

  const speakCurrentBeat = (explicitReplay = false) => {
    const beat = currentBeatRef.current;
    if (!beat || isChoicePhase || phase === 'summary') return;

    const currentLineKey = buildCompositeLineKey(phase, beatIndex);
    // STRICT LINE-ID DEDUPLICATION LOCK: abort immediately unless user explicitly clicked Replay
    if (!explicitReplay && lastSpokenLineKeyRef.current === currentLineKey) {
      return;
    }
    lastSpokenLineKeyRef.current = currentLineKey;
    if (explicitReplay || completedLineKeyRef.current === currentLineKey) {
      completedLineKeyRef.current = '';
    }

    clearAdvanceTimer();
    const effectiveLineLockKey = explicitReplay
      ? `${currentLineKey}_r${++manualReplaySeqRef.current}`
      : currentLineKey;

    const charId = beat.speakerId;
    const normCharId = normalizeCastId(charId);
    const relState = relationshipsRef.current[normCharId] || relationshipsRef.current[charId];
    const castEntry = CAST_ROSTER[normCharId] || CAST_ROSTER[charId];
    const voiceProfile =
      charId === 'narrator'
        ? VOICE_PROFILES.voice_narrator_broadcast
        : VOICE_PROFILES[relState?.voiceProfileId] ||
          (castEntry?.voiceProfileId && VOICE_PROFILES[castEntry.voiceProfileId]) ||
          VOICE_PROFILES.voice_the_boss_f;

    const beatsSnapshot = activeBeatsRef.current;
    for (let offset = 1; offset <= 3; offset++) {
      const nextBeat = beatsSnapshot[beatIndex + offset];
      if (!nextBeat) break;
      const nextCharId = nextBeat.speakerId;
      const nextNormId = normalizeCastId(nextCharId);
      const nextRel = relationshipsRef.current[nextNormId] || relationshipsRef.current[nextCharId];
      const nextEntry = CAST_ROSTER[nextNormId] || CAST_ROSTER[nextCharId];
      const nextVp =
        nextCharId === 'narrator'
          ? VOICE_PROFILES.voice_narrator_broadcast
          : VOICE_PROFILES[nextRel?.voiceProfileId] ||
            (nextEntry?.voiceProfileId && VOICE_PROFILES[nextEntry.voiceProfileId]) ||
            VOICE_PROFILES.voice_the_boss_f;
      audioEngine.prefetchCharacterLine({
        speakerId: nextCharId,
        text: resolveBeatTextValue(nextBeat).text,
        voiceProfile: nextVp,
        voiceDirection: nextBeat.voiceDirection,
        emotion: nextBeat.emotion,
        gesture: nextBeat.gesture,
        isConfessional: Boolean(nextBeat.isConfessional),
      });
    }

    audioEngine.speakCharacterLine({
      speakerId: charId,
      text: resolvedTextRef.current,
      voiceProfile,
      voiceDirection: beat.voiceDirection,
      emotion: beat.emotion,
      gesture: beat.gesture,
      isConfessional: Boolean(beat.isConfessional),
      forceRestart: explicitReplay,
      ownerKey: 'episode_player_modal',
      lineLockKey: effectiveLineLockKey,
      onStart: () => {
        if (beatIndex === 0 && phase === 'opening') {
          setOpeningReadyKey(openingGateKey);
        }
      },
      onEnd: () => {
        completedLineKeyRef.current = currentLineKey;
        if (!autoAdvanceRef.current) return;
        scheduleUnifiedPostSpeechAdvance(
          advanceTimerRef,
          () => autoAdvanceRef.current,
          () => {
            if (beatIndexRef.current < activeBeatsLenRef.current - 1) {
              setBeatIndex((curr) => Math.min(curr + 1, Math.max(0, activeBeatsLenRef.current - 1)));
            } else {
              advancePhaseAfterBeats();
            }
          },
          UNIFIED_POST_SPEECH_PAUSE_MS
        );
      },
    });
  };

  // Clear pending Auto-Play timeout immediately whenever user pauses Auto-Play
  useEffect(() => {
    if (!isAutoPlay) {
      clearAdvanceTimer();
    }
  }, [isAutoPlay]);

  // Dedicated dialogue speech effect — ONLY depends on line identity, mute, or explicit replay
  useEffect(() => {
    clearAdvanceTimer();

    const effectiveMuted = isMuted && audioEngine.getSettings().isMuted;
    if (effectiveMuted) {
      return;
    }

    const isExplicitReplay = replayNonce !== prevReplayNonceRef.current;
    if (isExplicitReplay) {
      prevReplayNonceRef.current = replayNonce;
    }

    if (isChoicePhase && episode) {
      const choiceKey = buildCompositeLineKey(`choice_${phase}`, 0);
      if (!isExplicitReplay && lastSpokenLineKeyRef.current === choiceKey) {
        return;
      }
      lastSpokenLineKeyRef.current = choiceKey;
      const activeCp = phase === 'cp1_choice' ? cp1Ref.current : phase === 'cp2_choice' ? cp2Ref.current : cp3Ref.current;
      activeCp?.options.forEach((opt) => {
        opt.resolutionBeats.slice(0, 2).forEach((rb) => {
          const normRbId = normalizeCastId(rb.speakerId);
          const rbEntry = CAST_ROSTER[normRbId] || CAST_ROSTER[rb.speakerId] || CAST_ROSTER.carmen;
          const rbRel = relationshipsRef.current[normRbId] || relationshipsRef.current[rb.speakerId];
          const rbVp =
            (rbRel?.voiceProfileId && VOICE_PROFILES[rbRel.voiceProfileId]) ||
            (rbEntry?.voiceProfileId && VOICE_PROFILES[rbEntry.voiceProfileId]) ||
            (rb.speakerId === 'narrator'
              ? VOICE_PROFILES.voice_narrator_broadcast
              : VOICE_PROFILES.voice_the_boss_f);
          audioEngine.prefetchCharacterLine({
            speakerId: rb.speakerId,
            text: resolveBeatTextValue(rb).text,
            voiceProfile: rbVp,
            voiceDirection: rb.voiceDirection,
            emotion: rb.emotion,
            gesture: rb.gesture,
            isConfessional: Boolean(rb.isConfessional),
          });
        });
      });

      const leadId = sceneCastRef.current[0] || 'carmen';
      const normLeadId = normalizeCastId(leadId);
      const leadEntry = CAST_ROSTER[normLeadId] || CAST_ROSTER[leadId] || CAST_ROSTER.carmen;
      const leadRel = relationshipsRef.current[normLeadId] || relationshipsRef.current[leadId];
      const leadVp =
        (leadRel?.voiceProfileId && VOICE_PROFILES[leadRel.voiceProfileId]) ||
        (leadEntry?.voiceProfileId && VOICE_PROFILES[leadEntry.voiceProfileId]) ||
        VOICE_PROFILES.voice_the_boss_f;
      audioEngine.speakCharacterLine({
        speakerId: leadId,
        text: `Time to stand on business! Pick your move right now because nobody in this house forgets!`,
        voiceProfile: leadVp,
        voiceDirection: 'Direct crossroads prompt to player',
        emotion: 'confident',
        gesture: 'leaning_in',
        forceRestart: isExplicitReplay,
        ownerKey: 'episode_player_modal',
        lineLockKey: isExplicitReplay
          ? `${choiceKey}_r${++manualReplaySeqRef.current}`
          : choiceKey,
        onEnd: () => {
          completedLineKeyRef.current = choiceKey;
        },
      });
      return;
    }

    const s3 = stage3BranchRef.current;
    if (phase === 'summary' && episode && s3) {
      const wrapText = episode.seasonCliffhangerText || s3.memorySummary;
      const sumKey = buildCompositeLineKey('summary', 0);
      if (!isExplicitReplay && lastSpokenLineKeyRef.current === sumKey) {
        return;
      }
      lastSpokenLineKeyRef.current = sumKey;
      const leadId = sceneCastRef.current[0] || 'carmen';
      const normLeadId = normalizeCastId(leadId);
      const leadEntry = CAST_ROSTER[normLeadId] || CAST_ROSTER[leadId] || CAST_ROSTER.carmen;
      const leadRel = relationshipsRef.current[normLeadId] || relationshipsRef.current[leadId];
      const leadVp =
        (leadRel?.voiceProfileId && VOICE_PROFILES[leadRel.voiceProfileId]) ||
        (leadEntry?.voiceProfileId && VOICE_PROFILES[leadEntry.voiceProfileId]) ||
        VOICE_PROFILES.voice_the_boss_f;
      audioEngine.speakCharacterLine({
        speakerId: leadId,
        text: wrapText,
        voiceProfile: leadVp,
        voiceDirection: 'Dramatic episode cliffhanger wrap-up',
        forceRestart: isExplicitReplay,
        ownerKey: 'episode_player_modal',
        lineLockKey: isExplicitReplay
          ? `${sumKey}_r${++manualReplaySeqRef.current}`
          : sumKey,
        onEnd: () => {
          completedLineKeyRef.current = sumKey;
          if (!autoAdvanceRef.current || reunionStageAutoLaunchedRef.current) return;
          const shouldOpenPoets = Boolean(
            onOpenPoetsCorner &&
              shouldTriggerPoetsCornerAfterEpisode(episode, s3, loadPoetsArchive())
          );
          const isReunionOrSpecialFinale = Boolean(
            episode.isReunionEpisode ||
              episode.episodeInSeason === 12 ||
              episode.structureType === 'reunion_finale'
          );
          const shouldOpenComedy = Boolean(
            !shouldOpenPoets && onOpenComedyStage && isReunionOrSpecialFinale
          );
          if (shouldOpenPoets || shouldOpenComedy) {
            clearAdvanceTimer();
            advanceTimerRef.current = window.setTimeout(() => {
              advanceTimerRef.current = null;
              if (!autoAdvanceRef.current) return;
              reunionStageAutoLaunchedRef.current = true;
              audioEngine.stopSpeech();
              const afterStageComplete = () => handleFinishEpisode();
              if (shouldOpenPoets) {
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
            }, 500);
          }
        },
      });
      return;
    }

    if (!currentBeatRef.current || isChoicePhase || phase === 'summary') return;
    speakCurrentBeat(isExplicitReplay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beatIndex, phase, replayNonce, isMuted, modalSceneId]);

  // Separate muted Auto-Play progression timer (never triggers TTS speech)
  useEffect(() => {
    if (!isMuted || !isAutoPlay) {
      return undefined;
    }
    clearAdvanceTimer();
    const s3 = stage3BranchRef.current;
    if (phase === 'summary' && episode && s3) {
      const shouldOpenPoets = Boolean(
        onOpenPoetsCorner &&
          !reunionStageAutoLaunchedRef.current &&
          shouldTriggerPoetsCornerAfterEpisode(episode, s3, loadPoetsArchive())
      );
      const isReunionOrSpecialFinale = Boolean(
        episode.isReunionEpisode ||
          episode.episodeInSeason === 12 ||
          episode.structureType === 'reunion_finale'
      );
      const shouldOpenComedy = Boolean(
        !shouldOpenPoets &&
          onOpenComedyStage &&
          !reunionStageAutoLaunchedRef.current &&
          isReunionOrSpecialFinale
      );
      if (shouldOpenPoets || shouldOpenComedy) {
        advanceTimerRef.current = window.setTimeout(() => {
          advanceTimerRef.current = null;
          if (!autoAdvanceRef.current) return;
          reunionStageAutoLaunchedRef.current = true;
          audioEngine.stopSpeech();
          const afterStageComplete = () => handleFinishEpisode();
          if (shouldOpenPoets) {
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
        }, 2400);
      }
      return () => clearAdvanceTimer();
    }
    if (!isChoicePhase && phase !== 'summary') {
      const mutedReadDelay = Math.max(
        2800,
        audioEngine.getMinimumReadingDurationMs(resolvedTextRef.current)
      );
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        if (!autoAdvanceRef.current) return;
        if (beatIndexRef.current < activeBeatsLenRef.current - 1) {
          setBeatIndex((curr) => Math.min(curr + 1, Math.max(0, activeBeatsLenRef.current - 1)));
        } else {
          advancePhaseAfterBeats();
        }
      }, mutedReadDelay);
    }
    return () => clearAdvanceTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMuted, isAutoPlay, beatIndex, phase, modalSceneId]);

  const advancePhaseAfterBeats = () => {
    if (customConfessionScene) {
      audioEngine.stopSpeech();
      onClose();
      return;
    }
    if (venueScene) {
      audioEngine.stopSpeech();
      onCompleteVenueScene(venueScene);
      return;
    }
    if (!episode) return;

    audioEngine.playDramaStinger();
    if (phase === 'opening') {
      setPhase(cp1 ? 'cp1_choice' : 'cp3_choice');
    } else if (phase === 'cp1_res') {
      if (cp2) {
        setBeatIndex(0);
        setPhase(cp2.leadBeats.length > 0 ? 'cp2_lead' : 'cp2_choice');
      } else {
        setPhase('cp3_choice');
      }
    } else if (phase === 'cp2_lead') {
      setPhase('cp2_choice');
    } else if (phase === 'cp2_res') {
      if (cp3 && cp3.leadBeats.length > 0) {
        setBeatIndex(0);
        setPhase('cp3_lead');
      } else {
        setPhase('cp3_choice');
      }
    } else if (phase === 'cp3_lead') {
      setPhase('cp3_choice');
    } else if (phase === 'cp3_res') {
      setPhase('summary');
    }
  };

  const ensureUnmutedForManualReplay = () => {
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
  };

  const { runLocked } = useActionLock(400);
  const finishedEpisodeRef = useRef<boolean>(false);

  // Replay is permanently unlocked — NEVER throttle or drop user replay clicks
  const runReplayTap = (fn: () => void) => {
    replayTapLockUntilRef.current = 0;
    fn();
  };

  const handleReplayVoice = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.stopPropagation();
    runReplayTap(() => {
      ensureUnmutedForManualReplay();
      clearAdvanceTimer();
      lastSpokenLineKeyRef.current = '';
      completedLineKeyRef.current = '';
      if (isChoicePhase || phase === 'summary') {
        if (phase === 'summary') {
          const wrapLine =
            episode?.seasonCliffhangerText || stage3Branch?.memorySummary || episode?.title || '';
          if (wrapLine) {
            audioEngine.replayCurrentLine({
              speakerId: 'narrator',
              text: wrapLine,
              voiceProfile: VOICE_PROFILES.voice_narrator_broadcast,
              voiceDirection: 'Broadcast narrator episode wrap-up',
              ownerKey: 'episode_player_modal',
            });
          }
          return;
        }
        setReplayNonce((n) => n + 1);
        return;
      }

      const beat = currentBeatRef.current;
      if (!beat) return;
      const currentLineKey = buildCompositeLineKey(phase, beatIndex);
      lastSpokenLineKeyRef.current = currentLineKey;
      const charId = beat.speakerId;
      const normCharId = normalizeCastId(charId);
      const relState = relationshipsRef.current[normCharId] || relationshipsRef.current[charId];
      const castEntry = CAST_ROSTER[normCharId] || CAST_ROSTER[charId];
      const voiceProfile =
        charId === 'narrator'
          ? VOICE_PROFILES.voice_narrator_broadcast
          : VOICE_PROFILES[relState?.voiceProfileId] ||
            (castEntry?.voiceProfileId && VOICE_PROFILES[castEntry.voiceProfileId]) ||
            VOICE_PROFILES.voice_the_boss_f;

      audioEngine.replayCurrentLine({
        speakerId: charId,
        text: resolvedTextRef.current,
        voiceProfile,
        voiceDirection: beat.voiceDirection,
        emotion: beat.emotion,
        gesture: beat.gesture,
        isConfessional: Boolean(beat.isConfessional),
        ownerKey: 'episode_player_modal',
        onEnd: () => {
          completedLineKeyRef.current = currentLineKey;
          if (!autoAdvanceRef.current) return;
          scheduleUnifiedPostSpeechAdvance(
            advanceTimerRef,
            () => autoAdvanceRef.current,
            () => {
              if (beatIndexRef.current < activeBeatsLenRef.current - 1) {
                setBeatIndex((curr) =>
                  Math.min(curr + 1, Math.max(0, activeBeatsLenRef.current - 1))
                );
              } else {
                advancePhaseAfterBeats();
              }
            },
            UNIFIED_POST_SPEECH_PAUSE_MS
          );
        },
      });
    });
  };

  const handlePrevBeat = () => {
    runLocked(() => {
      ensureUnmutedForManualReplay();
      clearAdvanceTimer();
      audioEngine.clearLineLock();
      audioEngine.stopSpeech();
      lastSpokenLineKeyRef.current = '';
      completedLineKeyRef.current = '';
      if (beatIndex > 0) {
        setBeatIndex((prev) => Math.max(0, prev - 1));
        setReplayNonce((n) => n + 1);
      } else {
        speakCurrentBeat(true);
      }
    }, 250);
  };

  const handleReplayStageBeforeChoice = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.stopPropagation();
    runReplayTap(() => {
      ensureUnmutedForManualReplay();
      clearAdvanceTimer();
      audioEngine.clearLineLock();
      audioEngine.stopSpeech();
      lastSpokenLineKeyRef.current = '';
      completedLineKeyRef.current = '';
      setBeatIndex(0);
      if (phase === 'cp1_choice') {
        setPhase('opening');
      } else if (phase === 'cp2_choice') {
        setPhase(cp2?.leadBeats?.length ? 'cp2_lead' : stage1Branch ? 'cp1_res' : 'opening');
      } else if (phase === 'cp3_choice') {
        setPhase(
          cp3?.leadBeats?.length
            ? 'cp3_lead'
            : stage2Branch
              ? 'cp2_res'
              : stage1Branch
                ? 'cp1_res'
                : 'opening'
        );
      }
      setReplayNonce((n) => n + 1);
    });
  };

  const handleReplayEpisode = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.stopPropagation();
    runReplayTap(() => {
      ensureUnmutedForManualReplay();
      clearAdvanceTimer();
      audioEngine.clearLineLock();
      audioEngine.stopSpeech();
      lastSpokenLineKeyRef.current = '';
      completedLineKeyRef.current = '';
      reunionStageAutoLaunchedRef.current = false;
      setStage1Branch(null);
      setStage2Branch(null);
      setStage3Branch(null);
      setBeatIndex(0);
      setPhase('opening');
      setReplayNonce((n) => n + 1);
    });
  };

  // 10-second soft-lock watchdog: unlocks Force Advance UI & only auto-advances already-completed lines (NEVER double-speaks!)
  const { stalled: isBeatStalled } = useStageWatchdog(
    `${modalSceneId}:${phase}:${beatIndex}`,
    Boolean(!isChoicePhase && phase !== 'summary'),
    10000,
    () => {
      if (
        !autoAdvanceRef.current ||
        audioEngine.isCurrentlySpeaking() ||
        audioEngine.hasPendingBlockedTurn() ||
        audioEngine.hasFailedTurn() ||
        advanceTimerRef.current !== null
      ) {
        return;
      }
      const currentBeatLockKey = buildCompositeLineKey(phase, beatIndexRef.current);
      if (completedLineKeyRef.current === currentBeatLockKey) {
        if (beatIndexRef.current < activeBeatsLenRef.current - 1) {
          setBeatIndex((prev) => Math.min(prev + 1, Math.max(0, activeBeatsLenRef.current - 1)));
        } else {
          advancePhaseAfterBeats();
        }
      }
    }
  );

  const handleNextBeat = () => {
    runLocked(() => {
      audioEngine.unlockAudio();
      clearAdvanceTimer();
      audioEngine.stopSpeech();
      completedLineKeyRef.current = '';
      if (beatIndex < activeBeats.length - 1) {
        setBeatIndex((prev) => prev + 1);
        return;
      }
      advancePhaseAfterBeats();
    }, 400);
  };

  const handlePickChoice = (branch: EpisodeChoiceBranch) => {
    runLocked(() => {
      clearAdvanceTimer();
      audioEngine.stopSpeech();
      lastSpokenLineKeyRef.current = '';
      completedLineKeyRef.current = '';
      setBeatIndex(0);
      if (phase === 'cp1_choice') {
        setStage1Branch(branch);
        if (episode && onRecordIntermediateChoice) {
          onRecordIntermediateChoice(episode, 1, branch);
        }
        setPhase('cp1_res');
      } else if (phase === 'cp2_choice') {
        setStage2Branch(branch);
        if (episode && onRecordIntermediateChoice) {
          onRecordIntermediateChoice(episode, 2, branch);
        }
        setPhase('cp2_res');
      } else {
        setStage3Branch(branch);
        setPhase('cp3_res');
      }
    }, 450);
  };

  const handleFinishEpisode = () => {
    if (finishedEpisodeRef.current) return;
    if (episode && stage3Branch) {
      finishedEpisodeRef.current = true;
      audioEngine.stopSpeech();
      audioEngine.playCashChime();
      onCompleteEpisode(episode, stage3Branch);
    }
  };

  const rawSpeakerId = currentBeat?.speakerId || sceneCast[0] || 'carmen';
  const normSpeakerId = normalizeCastId(rawSpeakerId);
  const normSpeakingSpeakerId = speakingSpeakerId ? normalizeCastId(speakingSpeakerId) : null;
  const speaker =
    CAST_ROSTER[normSpeakerId] || CAST_ROSTER[rawSpeakerId] || CAST_ROSTER.carmen;
  const isConfessionalView = Boolean(currentBeat?.isConfessional);

  const slotList: StageSlot[] =
    sceneCast.length === 1 ? ['solo'] : sceneCast.length === 2 ? ['left', 'right'] : ['left', 'center', 'right'];
  const activeSpeakerIdx = sceneCast.indexOf(normSpeakerId);
  const activeSpeakerSlot: StageSlot | null =
    activeSpeakerIdx >= 0 ? slotList[activeSpeakerIdx] : null;

  // Direct player address detection (confessional, player prompts, choice checkpoints)
  const isDirectlyAddressingPlayer =
    Boolean(currentBeat?.isConfessional) ||
    currentBeat?.targetCharacterId === 'player' ||
    isChoicePhase;

  // Identify target character and target slot for face-to-face reality-TV eye contact
  const targetCharacterId: CharacterId | 'player' = useMemo(() => {
    if (isDirectlyAddressingPlayer) return 'player';
    const normTarget = currentBeat?.targetCharacterId
      ? normalizeCastId(currentBeat.targetCharacterId)
      : null;
    if (normTarget && sceneCast.includes(normTarget)) {
      return normTarget;
    }
    const other = sceneCast.find((id) => id !== normSpeakerId);
    return other || sceneCast[1] || 'carmen';
  }, [isDirectlyAddressingPlayer, currentBeat?.targetCharacterId, normSpeakerId, sceneCast]);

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

  // Uniform Full-Body Camera Framing (always bottom-grounded, scale-locked)
  const modalCameraShotStyle = useMemo(() => {
    if (phase === 'summary' || isChoicePhase || speaker.id === 'narrator') {
      return 'origin-bottom scale-100 translate-x-0 translate-y-0';
    }
    if (isConfessionalView || currentBeat?.cameraEffect === 'wide_group') {
      return 'origin-bottom scale-100 translate-x-0 translate-y-0';
    }
    if (activeSpeakerSlot === 'left') {
      return 'origin-bottom scale-100 sm:translate-x-[1.5%] translate-y-0';
    }
    if (activeSpeakerSlot === 'right') {
      return 'origin-bottom scale-100 sm:-translate-x-[1.5%] translate-y-0';
    }
    return 'origin-bottom scale-100 translate-x-0 translate-y-0';
  }, [phase, isChoicePhase, speaker.id, isConfessionalView, currentBeat?.cameraEffect, activeSpeakerSlot]);

  const activeCheckpoint =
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

  const totalEpisodeBag =
    (stage1Branch?.cashReward || 0) +
    (stage2Branch?.cashReward || 0) +
    (stage3Branch?.cashReward || 0);

  return (
    <div className="fixed inset-0 z-50 bg-[#09070d]/95 flex items-center justify-center p-2 sm:p-4">
      <div
        className={`relative w-full max-w-6xl h-[94dvh] max-h-[860px] bg-[#110d19] border border-white/15 rounded-2xl overflow-hidden flex flex-col justify-between shadow-2xl ${
          hitFlash ? 'animate-camera-shake ring-2 ring-[#ec4899]' : ''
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
                  {episode.code}: {episode.title}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Full-Screen 3D Living Environment */}
        <LiveEnvironmentStage
          venueId={activeVenueId}
          isConfessional={isConfessionalView && !isChoicePhase && phase !== 'summary'}
          cameraFlashActive={hitFlash}
          unlockedUpgrades={unlockedUpgrades}
        />

        {/* Top Compact Production Header Bar */}
        <div className="relative z-20 shrink-0 flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-5 py-2 sm:py-2.5 bg-[#09070d]/90 border-b border-white/10">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-[#f472b6] font-medium truncate">
              <span>
                {episode
                  ? `GEN ${episode.generation} · ${episode.code} · ${
                      isConfessionalView && !isChoicePhase && phase !== 'summary'
                        ? 'Confessional Studio'
                        : currentBeat?.venueOverride
                          ? venueMeta.name
                          : episode.settingLabel
                    }`
                  : venueScene
                    ? `${venueMeta.name} · Live World Scene`
                    : 'Confessional Studio · Producer Cut'}
              </span>
              {hasContinuity && (
                <span className="inline-flex items-center gap-1 text-amber-300 font-bold shrink-0">
                  · <History className="w-3 h-3" /> Continuity
                </span>
              )}
            </div>
            <h2 className="text-sm sm:text-lg font-bold text-white tracking-tight truncate">
              {episode
                ? `${episode.code}: ${episode.title}`
                : venueScene
                  ? venueScene.actionTitle
                  : customConfessionScene?.title || 'HOUSE CONFESSIONAL'}
            </h2>
            {episode &&
              ((episode.visitingCharacters && episode.visitingCharacters.length > 0) ||
                (episode.graduatingCharacters && episode.graduatingCharacters.length > 0)) && (
                <div className="mt-1 flex flex-wrap gap-1">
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
                        onClick={() => setStatusExpanded((v) => !v)}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold border text-left ${
                          isReturn
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                            : 'bg-sky-500/20 border-sky-400/50 text-sky-100'
                        }`}
                      >
                        <Sparkles className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate max-w-[200px] sm:max-w-md">
                          {isReturn ? 'OFFICIAL RETURN' : 'GUEST VISIT'} · {member?.name || visit.characterId}
                          {statusExpanded
                            ? `${leftSeason ? ` (Went Home S${leftSeason} · Not Eliminated)` : ' (Not Eliminated)'}: ${visit.reason}`
                            : ''}
                        </span>
                        {statusExpanded ? (
                          <ChevronUp className="w-2.5 h-2.5 shrink-0" />
                        ) : (
                          <ChevronDown className="w-2.5 h-2.5 shrink-0" />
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
                        onClick={() => setStatusExpanded((v) => !v)}
                        className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold bg-amber-500/20 border border-amber-400/50 text-amber-100 text-left"
                      >
                        <Crown className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate max-w-[200px] sm:max-w-md">
                          GOING HOME (NOT ELIMINATED) · {member?.name || grad.characterId}
                          {statusExpanded ? `: ${grad.reason}` : ''}
                        </span>
                        {statusExpanded ? (
                          <ChevronUp className="w-2.5 h-2.5 shrink-0" />
                        ) : (
                          <ChevronDown className="w-2.5 h-2.5 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleAutoPlay}
              title={
                isAutoPlay
                  ? 'Auto Play: ON (Dialogue beats advance automatically) — Click to Pause'
                  : 'Auto Play: OFF (Manual pace — click Next Line when ready) — Click to Enable'
              }
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                isAutoPlay
                  ? 'bg-emerald-600/30 border border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.3)]'
                  : 'bg-[#1f182d] text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              {isAutoPlay ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                  <span>Auto Play: ON</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-amber-300" />
                  <span>Auto Play: OFF</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onToggleSubtitles}
              title="Toggle Captions"
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border transition-colors ${
                subtitlesEnabled
                  ? 'bg-[#1f182d] border-[#ec4899]/60 text-[#f472b6]'
                  : 'bg-[#1f182d] border-white/10 text-slate-400'
              }`}
            >
              <Subtitles className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#1f182d] border border-white/10 text-slate-200 hover:text-white"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                onClose();
              }}
              title="Close Scene"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#1f182d] border border-white/10 text-slate-300 hover:bg-rose-600 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Center 3D Rigged Character Stage / 3-Choice Checkpoints / Summary */}
        <div
          className={`relative z-10 flex-1 min-h-0 flex flex-col justify-end px-3 sm:px-6 pb-2 sm:pb-3 ${
            phase === 'summary' || isChoicePhase ? 'overflow-y-auto' : 'overflow-hidden'
          }`}
        >
          {phase === 'summary' && episode && stage3Branch ? (
            <div className="my-auto max-w-2xl mx-auto w-full bg-[#130e1e]/95 border border-[#ec4899]/40 rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#f472b6]">
                  {episode.code} Complete · All 3 Decisions Saved to Story Continuity Vault
                </div>
                <button
                  type="button"
                  onClick={handleReplayEpisode}
                  className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay Episode</span>
                </button>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                {stage3Branch.title}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {stage3Branch.memorySummary} Every friend, rival, and secret from this episode carries across all 25 seasons!
              </p>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="bg-[#1b1429] border border-white/10 rounded-xl p-3">
                  <div className="text-xs text-slate-400">Drama Meter</div>
                  <div className="text-lg font-bold text-[#f472b6] font-mono-num">
                    +{stage3Branch.dramaDelta}
                  </div>
                </div>
                <div className="bg-[#1b1429] border border-white/10 rounded-xl p-3">
                  <div className="text-xs text-slate-400">Popularity</div>
                  <div className="text-lg font-bold text-amber-400 font-mono-num">
                    +{stage3Branch.popularityDelta}
                  </div>
                </div>
                <div className="bg-[#1b1429] border border-white/10 rounded-xl p-3">
                  <div className="text-xs text-slate-400">Influence</div>
                  <div className="text-lg font-bold text-purple-400 font-mono-num">
                    +{stage3Branch.influenceDelta}
                  </div>
                </div>
              </div>

              {episode.seasonCliffhangerText && (
                <div className="bg-[#231229] border border-amber-400/40 rounded-xl p-4">
                  <div className="text-xs font-bold text-amber-300 mb-1">
                    CLIFFHANGER & CONTINUITY PREVIEW
                  </div>
                  <p className="text-sm text-slate-200">{episode.seasonCliffhangerText}</p>
                </div>
              )}

              {onTriggerCinematicFight && (
                <button
                  type="button"
                  onClick={() => {
                    onTriggerCinematicFight({
                      id: `modal_fight_ep_${episode.id}`,
                      fighter1Id: sceneCast[0] || 'carmen',
                      fighter2Id: sceneCast[1] || 'jayda',
                      venueId: episode.venueId,
                      seasonNumber: episode.season,
                      episodeNumber: episode.episodeInSeason,
                      headline: `Showdown: ${episode.title}`,
                      triggerCause: stage3Branch.title,
                      fighter1Taunt: 'You had a whole lot of nerve in confessionals, now say that shit to my face!',
                      fighter2Taunt: 'I stand ten toes down anywhere, anytime—bring your ass on!',
                      bystanderIds: sceneCast.slice(2),
                      confessional1Quote:
                        'She thought nobody would check her ass. I got right in her face and showed her what the hell is up.',
                      confessional2Quote:
                        'She got loud as hell just because the cameras were rolling. Security had to drag us apart.',
                    });
                  }}
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/50 text-purple-200 hover:text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  <RotateCcw className="w-4 h-4 text-purple-300" />
                  <span>🎬 Replay Fight (Slow Motion 0.5x)</span>
                </button>
              )}

              {onOpenPoetsCorner &&
                (episode.isReunionEpisode ||
                  episode.episodeInSeason === 12 ||
                  shouldTriggerPoetsCornerAfterEpisode(
                    episode,
                    stage3Branch,
                    loadPoetsArchive()
                  )) && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.stopSpeech();
                      onOpenPoetsCorner({
                        episode,
                        branch: stage3Branch,
                        autoStartTheater: true,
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
                      audioEngine.stopSpeech();
                      onOpenComedyStage({
                        episode,
                        branch: stage3Branch,
                        autoStartTheater: true,
                      });
                    }}
                    className="w-full min-h-[44px] py-2 px-5 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-400/60 text-orange-200 hover:text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Replay Post-Poetry Comedy Finale (Dezi &amp; Letta)</span>
                  </button>
                )}

              <button
                type="button"
                onClick={handleFinishEpisode}
                className="w-full min-h-[48px] py-3 px-6 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>Collect Rewards & Lock Continuity</span>
              </button>
            </div>
          ) : isChoicePhase && episode && activeCheckpoint ? (
            <div className="my-auto max-w-2xl sm:max-w-3xl mx-auto w-full bg-[#120d1c]/95 border border-[#ec4899]/50 rounded-xl p-3.5 sm:p-4 space-y-3 shadow-2xl">
              <div className="space-y-0.5 text-center">
                <div className="flex items-center justify-center gap-2">
                  <div className="text-[11px] font-mono-num font-bold text-[#f472b6]">
                    {activeCheckpoint.promptBanner}
                  </div>
                  <button
                    type="button"
                    onClick={handleReplayStageBeforeChoice}
                    className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 border border-white/15 text-[10px] font-bold text-slate-200 hover:text-white flex items-center gap-1 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Replay Lines</span>
                  </button>
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-white">
                  What do you want to do?
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-300">
                  Every choice permanently updates friendships, rivalries, alliances, romances, and cross-season memory.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3">
                {activeCheckpoint.options.slice(0, 3).map((opt) => (
                  <button
                    key={opt.optionCode}
                    type="button"
                    onClick={() => handlePickChoice(opt)}
                    className="text-left group bg-[#1d1226] hover:bg-[#2a1536] border border-[#ec4899]/40 hover:border-[#ec4899] rounded-lg p-3 sm:p-3.5 transition-all flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#f472b6]">
                        <span className="flex items-center gap-1.5">
                          {opt.optionCode === 'A' ? (
                            <Flame className="w-3.5 h-3.5 text-rose-400" />
                          ) : opt.optionCode === 'B' ? (
                            <ShieldAlert className="w-3.5 h-3.5 text-purple-300" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                          )}
                          OPTION {opt.optionCode}
                        </span>
                      </div>
                      <div className="text-xs sm:text-[13px] font-extrabold text-amber-200">{opt.title}</div>
                      <p className="text-[11px] sm:text-xs text-white/90 leading-snug">
                        {opt.actionText}
                      </p>
                    </div>
                    <div className="pt-1.5 border-t border-white/10 text-[10px] text-slate-300 flex items-center justify-between">
                      <span>{opt.eventModeLabel}</span>
                      <span className="text-[#f472b6] font-bold">Select →</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="relative flex-1 min-h-0 w-full flex flex-col justify-between gap-1.5 pt-2">
              {/* Full-Body Grounded 3D Characters with Safe-Zone Flex Framing */}
              <div
                className={`relative z-10 flex-1 min-h-0 w-full max-w-4xl mx-auto flex items-end justify-center pt-7 sm:pt-8 pb-0.5 pointer-events-none ${
                  isConfessionalView ? 'overflow-visible' : 'overflow-x-clip overflow-y-visible'
                } transition-transform duration-500 ease-out will-change-transform ${modalCameraShotStyle}`}
              >
                {isConfessionalView ? (
                  <div className="relative z-10 h-full w-full max-w-[clamp(220px,46vw,380px)] flex items-end justify-center pointer-events-auto overflow-visible">
                    <AnimatedCastCharacter
                      characterId={speaker.id}
                      stageSlot="solo"
                      activeSpeakerSlot="solo"
                      isFocusSpeaker={true}
                      isActivelySpeakingAudio={normSpeakingSpeakerId === normSpeakerId}
                      mouthLevel={mouthLevel}
                      mouthViseme={mouthViseme}
                      emotion={currentBeat?.emotion || 'confident'}
                      gesture={currentBeat?.gesture || 'clapping_back'}
                      activeOutfitId={relationships[normSpeakerId]?.activeOutfitId}
                      seasonNumber={episode?.season || activeSeason}
                      episode={episode}
                      venueId={activeVenueId}
                      beat={currentBeat}
                      isConfessional={true}
                      venueAccentHex={venueMeta.neonPrimary}
                      onReplayVoice={() => handleReplayVoice()}
                    />
                  </div>
                ) : (
                  <div
                    className={`w-full flex items-end justify-evenly overflow-visible ${
                      sceneCast.length === 1
                        ? 'h-full max-w-[clamp(220px,46vw,380px)] justify-center'
                        : sceneCast.length === 2
                          ? 'h-[min(100%,54dvh)] sm:h-full max-w-[clamp(320px,86vw,780px)] gap-2 sm:gap-8'
                          : 'h-[min(100%,44dvh)] sm:h-[min(100%,56dvh)] md:h-full max-w-4xl gap-1 sm:gap-4'
                    }`}
                  >
                    {sceneCast.map((cid, idx) => {
                      const slot = slotList[idx] || 'center';
                      const isCurrentSpeaker = normSpeakerId === cid;
                      const isTalkingNow = normSpeakingSpeakerId === cid;
                      const isDirectListener = !isCurrentSpeaker && cid === targetCharacterId;
                      return (
                        <div
                          key={cid}
                          className="h-full flex-1 min-w-0 flex items-end justify-center pointer-events-auto overflow-visible"
                        >
                          <AnimatedCastCharacter
                            characterId={cid}
                            stageSlot={slot}
                            activeSpeakerSlot={activeSpeakerSlot}
                            targetSlot={isCurrentSpeaker ? targetSlot : activeSpeakerSlot}
                            isFocusSpeaker={isCurrentSpeaker}
                            isActivelySpeakingAudio={isTalkingNow}
                            mouthLevel={isTalkingNow ? mouthLevel : 0}
                            mouthViseme={isTalkingNow && mouthViseme ? mouthViseme : 'rest'}
                            emotion={isCurrentSpeaker && currentBeat ? currentBeat.emotion : 'confident'}
                            speakerEmotion={currentBeat?.emotion}
                            isDirectListener={isDirectListener}
                            gesture={isCurrentSpeaker && currentBeat ? currentBeat.gesture : 'idle'}
                            activeOutfitId={relationships[cid]?.activeOutfitId}
                            seasonNumber={episode?.season || activeSeason}
                            episode={episode}
                            venueId={activeVenueId}
                            beat={currentBeat}
                            isConfessional={false}
                            isFightScene={hitFlash}
                            eliminated={false}
                            venueAccentHex={venueMeta.neonPrimary}
                            onReplayVoice={() => handleReplayVoice()}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Compact Translucent Reality-TV Dialogue & Voice Controls Bar */}
              <div
                className={`relative z-50 pointer-events-auto shrink-0 backdrop-blur-md border rounded-xl sm:rounded-2xl px-2.5 py-2 sm:px-4 sm:py-2.5 mb-[env(safe-area-inset-bottom)] space-y-1.5 max-w-[900px] mx-auto w-full shadow-2xl max-h-[30dvh] sm:max-h-[25dvh] overflow-y-auto ${
                  speaker.id === 'narrator'
                    ? 'bg-[#0f0817]/95 border-amber-400/60 shadow-[0_0_24px_rgba(245,158,11,0.25)]'
                    : 'bg-[#0d0915]/92 border-white/20 shadow-[0_0_20px_rgba(0,0,0,0.65)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-white/10">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {speaker.id === 'narrator' ? (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-gradient-to-r from-amber-500 via-rose-600 to-purple-700 text-white font-black text-[11px] sm:text-xs tracking-wider border border-amber-300/80 uppercase">
                        <span>🎙️ NARRATOR</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-600 via-fuchsia-600 to-purple-700 text-white font-black text-xs sm:text-sm tracking-wide border border-pink-400/80 uppercase shrink-0">
                          <span>{speaker.name}</span>
                        </div>
                        <span className="text-[10px] sm:text-[11px] font-semibold text-pink-200/90 truncate">
                          {EMOTION_LABELS[currentBeat?.emotion || 'confident']}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="relative z-50 pointer-events-auto flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono-num text-slate-300 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        audioEngine.unlockAudio();
                        handleReplayVoice(e);
                      }}
                      className="relative z-50 pointer-events-auto min-h-[36px] sm:min-h-[32px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 font-semibold text-white border border-white/20 flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Replay</span>
                    </button>
                    <span className="font-semibold">
                      {beatIndex + 1}/{activeBeats.length}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  {subtitlesEnabled ? (
                    <p className="text-[clamp(12px,1.55dvh,14.5px)] font-medium text-slate-100 leading-snug">
                      “{displayedModalSubtitle}”
                    </p>
                  ) : (
                    <p className="text-xs italic text-slate-400">
                      Captions hidden — listening to character voice audio.
                    </p>
                  )}

                  <div className="relative z-50 pointer-events-auto flex items-center gap-1.5 shrink-0 ml-auto">
                    {beatIndex > 0 && (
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
                      className={`shrink-0 min-h-[44px] sm:min-h-[40px] px-3.5 py-1 rounded-lg font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                        isBeatStalled
                          ? 'bg-amber-400 hover:bg-amber-300 text-[#120b1c] ring-2 ring-amber-200/70'
                          : 'bg-[#ec4899] hover:bg-[#db2777] text-white'
                      }`}
                    >
                      <span>
                        {isBeatStalled
                          ? 'Force Advance'
                          : beatIndex < activeBeats.length - 1
                            ? 'Next Line'
                            : episode
                              ? 'Make Your Decision'
                              : 'Finish Scene'}
                      </span>
                      <FastForward className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
