import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Smartphone,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CINEMATIC_CUTSCENES,
  CUTSCENE_CAST_META,
  CUTSCENE_MAP,
  CUTSCENE_VISUAL_ASSETS,
  CutsceneActorMotion,
  CutsceneBeat,
  CutsceneChoiceOption,
  CutsceneId,
  CutsceneLightingGrade,
  CutsceneStageActor,
  resolveCutsceneActorMeta,
} from '../data/cinematicCutscenesData';
import { audioEngine, formatDialogueForSubtitle, MouthViseme } from '../services/audioAndVoice';
import { getRiggedCharacterAsset } from '../services/characterRigEngine';
import { cutsceneMusicEngine } from '../services/cutsceneMusicEngine';
import { DEFAULT_BACKGROUND_IMAGE, handleLocalImageError } from '../services/localAssetLoader';
import { soundEngine } from '../services/soundEngine';
import { CharacterId } from '../types/game';
import { UNIFIED_POST_SPEECH_PAUSE_MS, useActiveAudioRefs } from '../utils/dialoguePlaybackGate';
import { AnimatedCastCharacter } from './AnimatedCastCharacter';
import { AnimatedDialogueText, CurseStyledText, useHumanTypewriter } from './AnimatedDialogueText';
import { CinematicCutscene3DStage } from './CinematicCutscene3DStage';

interface CinematicCutscenePlayerModalProps {
  isOpen: boolean;
  initialCutsceneId: CutsceneId;
  cinematicCameraMode: boolean;
  subtitlesEnabled: boolean;
  isMuted: boolean;
  onToggleCinematicCamera: () => void;
  onToggleSubtitles: () => void;
  onToggleMute: () => void;
  onMarkCutsceneWatched: (cutsceneId: CutsceneId) => void;
  onSelectCutscene3Choice: (
    option: CutsceneChoiceOption,
    cutsceneMeta?: { id: CutsceneId; code?: string; title?: string }
  ) => void;
  onClose: () => void;
}

const MOTION_CLASS_MAP: Record<CutsceneActorMotion, string> = {
  walk_in_left: 'tv-actor-walk-left opacity-100',
  walk_in_right: 'tv-actor-walk-right opacity-100',
  step_forward: 'tv-actor-step-forward opacity-100',
  skate_in: 'tv-actor-skate-in opacity-100',
  elevator_step: 'tv-actor-elevator-step opacity-100',
  seated_table: 'tv-actor-seated opacity-100',
  turn_suspicious: 'tv-actor-turn-suspicious opacity-100',
  walk_away: 'translate-x-10 scale-90 opacity-65',
  stand_rooftop: 'tv-actor-rooftop-sway opacity-100',
  closeup_focus: 'tv-actor-closeup opacity-100',
  idle: 'opacity-100',
};

export const CinematicCutscenePlayerModal: React.FC<CinematicCutscenePlayerModalProps> = ({
  isOpen,
  initialCutsceneId,
  cinematicCameraMode,
  subtitlesEnabled,
  isMuted,
  onToggleCinematicCamera,
  onToggleSubtitles,
  onToggleMute,
  onMarkCutsceneWatched,
  onSelectCutscene3Choice,
  onClose,
}) => {
  useActiveAudioRefs();
  const [activeCutsceneId, setActiveCutsceneId] = useState<CutsceneId>(initialCutsceneId);
  const [isCutsceneSynced, setIsCutsceneSynced] = useState<boolean>(false);
  const [beatIndex, setBeatIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [awaitingChoice, setAwaitingChoice] = useState<boolean>(false);
  const [selectedChoiceInRun, setSelectedChoiceInRun] = useState<CutsceneChoiceOption | null>(null);
  const [cutsceneFinished, setCutsceneFinished] = useState<boolean>(false);
  const [replayNonce, setReplayNonce] = useState<number>(0);
  const [actorEntranceReady, setActorEntranceReady] = useState<boolean>(false);
  const [cinemaCurtainPhase, setCinemaCurtainPhase] = useState<'entering' | 'visible' | 'exiting'>(
    'entering'
  );
  const [letterboxOpen, setLetterboxOpen] = useState<boolean>(false);
  const exitTimerRef = useRef<number | null>(null);
  const isExitingRef = useRef<boolean>(false);
  const [mouthState, setMouthState] = useState<{
    level: number;
    viseme: MouthViseme;
    speakerId: CharacterId | null;
  }>({ level: 0, viseme: 'rest', speakerId: null });

  const [dockHeightPx, setDockHeightPx] = useState<number>(0);
  const bottomDockRef = useRef<HTMLDivElement | null>(null);
  const ownerKeyRef = useRef<string>(`cinematic_cutscene_${Date.now()}`);
  const timersRef = useRef<number[]>([]);
  const isPausedRef = useRef<boolean>(false);
  isPausedRef.current = isPaused;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onMarkCutsceneWatchedRef = useRef(onMarkCutsceneWatched);
  onMarkCutsceneWatchedRef.current = onMarkCutsceneWatched;

  // Continuously measure exact bottom subtitle + control dock height so full-body cast boots
  // always stand cleanly above the dock with zero knee/ankle overlap on every screen size.
  useEffect(() => {
    if (!isOpen || cutsceneFinished || awaitingChoice) {
      setDockHeightPx(0);
      return;
    }
    const el = bottomDockRef.current;
    if (!el) return;
    const measure = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0) setDockHeightPx(h);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [isOpen, cutsceneFinished, awaitingChoice, subtitlesEnabled, dockCollapsed, beatIndex]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const prefetchCutsceneBeat = useCallback(
    (targetBeat: CutsceneBeat | undefined, title: string, highPriority = false) => {
      if (!targetBeat || !targetBeat.text.trim() || targetBeat.speakerKey === 'title_card') return;
      const meta = resolveCutsceneActorMeta(targetBeat.speakerKey);
      audioEngine.prefetchCharacterLine({
        speakerId: meta.rigCharacterId,
        text: targetBeat.text,
        voiceProfile: meta.voiceProfile,
        voiceDirection:
          targetBeat.stageDirection ||
          `${meta.displayName} speaking naturally in ${title}`,
        highPriority,
      });
    },
    []
  );

  // Sync incoming cutscene id when modal opens; cleanly reset beatIndex to 0 (displaying 1 / N)
  // BEFORE unlocking playback via isCutsceneSynced so Line 1 never fires on a stale pre-reset render.
  useEffect(() => {
    if (!isOpen) {
      setIsCutsceneSynced(false);
      setBeatIndex(0);
      setIsPaused(false);
      setAwaitingChoice(false);
      setSelectedChoiceInRun(null);
      setCutsceneFinished(false);
      return undefined;
    }
    clearTimers();
    audioEngine.clearLineLock();
    setActiveCutsceneId(initialCutsceneId);
    setBeatIndex(0);
    setIsPaused(false);
    setAwaitingChoice(false);
    setSelectedChoiceInRun(null);
    setCutsceneFinished(false);
    setReplayNonce((n) => n + 1);
    setIsCutsceneSynced(true);

    const openingCutscene = CUTSCENE_MAP[initialCutsceneId] || CINEMATIC_CUTSCENES[0];
    const openingBeatActors = new Set(
      (openingCutscene?.beats?.[0]?.actors || []).map((a) => a.speakerKey)
    );
    const castKeys: Array<
      'nylah' | 'zena' | 'jayda' | 'nyx' | 'carmen' | 'priya' | 'saige' | 'executive'
    > = ['nylah', 'zena', 'jayda', 'nyx', 'carmen', 'priya', 'saige'];
    const immediateKeys = castKeys.filter((k) => openingBeatActors.has(k));
    const deferredKeys = castKeys.filter((k) => !openingBeatActors.has(k));

    immediateKeys.forEach((key) => {
      const meta = CUTSCENE_CAST_META[key];
      if (meta?.spriteUrl) {
        void getRiggedCharacterAsset(meta.rigCharacterId, meta.spriteUrl, null);
      }
    });

    const rigTimers: number[] = [];
    deferredKeys.forEach((key, idx) => {
      const id = window.setTimeout(() => {
        const meta = CUTSCENE_CAST_META[key];
        if (meta?.spriteUrl) {
          void getRiggedCharacterAsset(meta.rigCharacterId, meta.spriteUrl, null);
        }
      }, 950 + idx * 240);
      rigTimers.push(id);
    });

    return () => {
      rigTimers.forEach((id) => window.clearTimeout(id));
    };
  }, [isOpen, initialCutsceneId, clearTimers]);

  // Preload every character rig appearing in the currently active cutscene (supports all 86 cutscenes across Gen 1–4)
  useEffect(() => {
    if (!isOpen) return;
    const activeDef = CUTSCENE_MAP[activeCutsceneId];
    if (!activeDef) return;
    const seenKeys = new Set<string>();
    activeDef.beats.forEach((b) => {
      b.actors.forEach((a) => seenKeys.add(a.speakerKey));
      if (b.splitScreenActors) {
        seenKeys.add(b.splitScreenActors[0]);
        seenKeys.add(b.splitScreenActors[1]);
      }
    });
    seenKeys.forEach((key) => {
      const meta = resolveCutsceneActorMeta(key);
      if (meta?.spriteUrl) {
        void getRiggedCharacterAsset(meta.rigCharacterId, meta.spriteUrl, null);
      }
    });
  }, [isOpen, activeCutsceneId]);

  // Build effective beat list (injects branch reaction beats for ANY interactive choice cutscene, plus Cutscene 5 callback)
  const cutscene = CUTSCENE_MAP[activeCutsceneId] || CINEMATIC_CUTSCENES[0];

  const effectiveBeats = useMemo<CutsceneBeat[]>(() => {
    if (selectedChoiceInRun) {
      const idxChoice = cutscene.beats.findIndex((b) => Boolean(b.choicePrompt));
      if (idxChoice >= 0) {
        return [
          ...cutscene.beats.slice(0, idxChoice + 1),
          ...selectedChoiceInRun.reactionBeats,
          ...cutscene.beats.slice(idxChoice + 1),
        ];
      }
    }

    return cutscene.beats;
  }, [cutscene.beats, selectedChoiceInRun]);

  const currentBeat = effectiveBeats[Math.min(beatIndex, effectiveBeats.length - 1)] || effectiveBeats[0];
  const effectiveBeatsRef = useRef<CutsceneBeat[]>(effectiveBeats);
  effectiveBeatsRef.current = effectiveBeats;
  const cutsceneTitleRef = useRef<string>(cutscene.title);
  cutsceneTitleRef.current = cutscene.title;
  const selectedChoiceInRunRef = useRef<CutsceneChoiceOption | null>(selectedChoiceInRun);
  selectedChoiceInRunRef.current = selectedChoiceInRun;

  // Sync mute & volume with audioEngine
  useEffect(() => {
    const settings = audioEngine.getSettings();
    cutsceneMusicEngine.setMuted(isMuted || settings.isMuted);
    cutsceneMusicEngine.setVolumes(settings.musicVolume, settings.sfxVolume);
  }, [isMuted, isOpen]);

  // Subscribe to real-time 60fps audio lip-sync while cutscene modal is open
  useEffect(() => {
    if (!isOpen) return undefined;
    return audioEngine.subscribeMouthLevel((level, viseme, speakerId) => {
      setMouthState({ level, viseme, speakerId });
      cutsceneMusicEngine.setDialogueDucking(level > 0.04);
    });
  }, [isOpen]);

  // Smooth cinema fade-in & letterbox reveal when story cutscene opens
  useEffect(() => {
    if (!isOpen) {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      isExitingRef.current = false;
      setCinemaCurtainPhase('entering');
      setLetterboxOpen(false);
      return undefined;
    }
    isExitingRef.current = false;
    setCinemaCurtainPhase('entering');
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setCinemaCurtainPhase('visible');
        setLetterboxOpen(true);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [isOpen]);

  // Clean up speech & crossfade soundtrack when modal opens, closes, or unmounts
  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      audioEngine.stopSpeechIfOwner(ownerKeyRef.current);
      cutsceneMusicEngine.fadeOutAndStop(340);
      return;
    }
    // Smoothly crossfade background venue beat down into the cinematic cutscene score
    audioEngine.fadeOutBeat(420);
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      clearTimers();
      audioEngine.stopSpeechIfOwner(ownerKeyRef.current);
      cutsceneMusicEngine.fadeOutAndStop(340);
    };
  }, [isOpen, clearTimers]);

  // Smooth actor entrance animation trigger on beat change
  useEffect(() => {
    setActorEntranceReady(false);
    const id = window.requestAnimationFrame(() => {
      setActorEntranceReady(true);
    });
    return () => window.cancelAnimationFrame(id);
  }, [beatIndex, activeCutsceneId]);

  // Smooth 400ms cinematic fade-to-black exit dissolve (used on both natural finish and Skip Cutscene)
  const triggerCinematicExit = useCallback(
    (markWatched: boolean) => {
      if (isExitingRef.current) return;
      isExitingRef.current = true;
      clearTimers();
      audioEngine.stopSpeechIfOwner(ownerKeyRef.current);
      cutsceneMusicEngine.fadeOutAndStop(380);
      if (markWatched) {
        onMarkCutsceneWatchedRef.current(activeCutsceneId);
      }
      setLetterboxOpen(false);
      setCinemaCurtainPhase('exiting');
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      exitTimerRef.current = window.setTimeout(() => {
        exitTimerRef.current = null;
        onCloseRef.current();
      }, 390);
    },
    [activeCutsceneId, clearTimers]
  );

  const finishCutscenePlayback = useCallback(() => {
    triggerCinematicExit(true);
  }, [triggerCinematicExit]);

  const finishCutscenePlaybackRef = useRef(finishCutscenePlayback);
  finishCutscenePlaybackRef.current = finishCutscenePlayback;

  const advanceToNextBeat = useCallback(() => {
    clearTimers();
    audioEngine.stopSpeechIfOwner(ownerKeyRef.current);

    if (currentBeat?.choicePrompt && !selectedChoiceInRunRef.current) {
      setAwaitingChoice(true);
      return;
    }

    if (beatIndex < effectiveBeatsRef.current.length - 1) {
      setBeatIndex((prev) => (prev === beatIndex ? beatIndex + 1 : prev));
    } else {
      finishCutscenePlaybackRef.current();
    }
  }, [beatIndex, clearTimers, currentBeat]);

  // Drive playback for the active beat (music, SFX, voice dialogue, natural pauses).
  // Callback refs are intentionally excluded from deps so parent re-renders (e.g., speakingSpeakerId
  // updates or 1-second event timers) NEVER tear down or cut off an actively playing cutscene line!
  useEffect(() => {
    if (
      !isOpen ||
      !isCutsceneSynced ||
      isPaused ||
      awaitingChoice ||
      cutsceneFinished
    ) {
      return undefined;
    }

    const beatsSnapshot = effectiveBeatsRef.current;
    const activeBeatIndex = Math.min(beatIndex, Math.max(0, beatsSnapshot.length - 1));
    const beat = beatsSnapshot[activeBeatIndex];
    if (!beat) {
      return undefined;
    }

    let effectCancelled = false;
    let beatCompleted = false;
    const localOwnerKey = ownerKeyRef.current;

    clearTimers();

    const scheduleLocalTimer = (fn: () => void, ms: number): number => {
      const id = window.setTimeout(() => {
        if (effectCancelled) return;
        fn();
      }, ms);
      timersRef.current.push(id);
      return id;
    };

    // Update cinematic soundtrack mood asynchronously so Beat 0 typewriter never stalls
    scheduleLocalTimer(() => {
      audioEngine.unlockAudio();
      cutsceneMusicEngine.startMood(beat.musicMood);
    }, 0);

    // Trigger approved environmental scene foley if configured
    if (beat.sfxCue) {
      scheduleLocalTimer(() => {
        cutsceneMusicEngine.playSfx(beat.sfxCue!);
      }, activeBeatIndex === 0 ? 180 : 120);
    }

    // Synchronize realistic surface-matched footsteps strictly when actors visibly walk into frame
    const hasWalkingActor = (beat.actors || []).some(
      (actor) => actor.motion === 'walk_in_left' || actor.motion === 'walk_in_right'
    );
    if (hasWalkingActor) {
      scheduleLocalTimer(() => {
        soundEngine.playFootstepsForVenue(beat.environmentId, 0.82);
      }, 140);
    }

    const pauseBefore = activeBeatIndex === 0 ? 0 : (beat.pauseBeforeMs ?? 180);
    const pauseAfter = UNIFIED_POST_SPEECH_PAUSE_MS;

    const startBeatSpeech = () => {
      if (effectCancelled || isPausedRef.current) return;

      const isSpokenBeat =
        Boolean(beat.text.trim()) && beat.speakerKey !== 'title_card';

      if (!isSpokenBeat) {
        // Player-paced manual reading: title cards & silent establishing shots wait for player tap/Next Line
        return;
      }

      const audioSettings = audioEngine.getSettings();
      const effectiveMuted = isMuted && audioSettings.isMuted;
      if (effectiveMuted) {
        // Player-paced manual reading: never auto-skip when muted
        return;
      }

      const speakerMeta = resolveCutsceneActorMeta(beat.speakerKey);
      const lineKey = `${activeCutsceneId}_${beat.id}_${activeBeatIndex}_r${replayNonce}`;

      const finishOnce = (fromAudioOnEnd = true) => {
        if (effectCancelled || beatCompleted) return;
        if (!fromAudioOnEnd || audioEngine.hasFailedTurn()) return;
        beatCompleted = true;
        // Manual player-paced reading: wait for player tap / Next Line (or open choice prompt if present)
        if (beat.choicePrompt && !selectedChoiceInRunRef.current) {
          scheduleLocalTimer(() => {
            if (effectCancelled || isPausedRef.current) return;
            setAwaitingChoice(true);
          }, pauseAfter);
        }
      };

      audioEngine.clearLineLock();
      void audioEngine.speakCharacterLine({
        speakerId: speakerMeta.rigCharacterId,
        text: beat.text,
        voiceProfile: speakerMeta.voiceProfile,
        voiceDirection:
          beat.stageDirection ||
          `${speakerMeta.displayName} speaking naturally in ${cutsceneTitleRef.current}`,
        ownerKey: localOwnerKey,
        lineLockKey: lineKey,
        forceRestart: true,
        onEnd: () => finishOnce(true),
      });
    };

    // Launch cutscene audio/SFX asynchronously at 0ms alongside the immediately-starting typewriter
    // so Beat 0 has zero cold-start lag and text never waits on audio initialization.
    if (activeBeatIndex === 0 || pauseBefore <= 0) {
      scheduleLocalTimer(() => {
        startBeatSpeech();
      }, 0);
    } else {
      scheduleLocalTimer(startBeatSpeech, pauseBefore);
    }

    // Queue upcoming beats AFTER the current beat has already claimed the foreground TTS slot
    // so background prefetches NEVER compete with or delay Beat 0's narrator speech!
    scheduleLocalTimer(() => {
      for (let offset = 1; offset <= 2; offset++) {
        const upcoming = beatsSnapshot[activeBeatIndex + offset];
        prefetchCutsceneBeat(upcoming, cutsceneTitleRef.current, offset === 1);
      }
    }, pauseBefore + 650);

    return () => {
      effectCancelled = true;
      clearTimers();
      audioEngine.stopSpeechIfOwner(localOwnerKey);
    };
  }, [
    activeCutsceneId,
    awaitingChoice,
    beatIndex,
    clearTimers,
    cutsceneFinished,
    effectiveBeats.length,
    isCutsceneSynced,
    isMuted,
    isOpen,
    isPaused,
    prefetchCutsceneBeat,
    replayNonce,
    selectedChoiceInRun?.id,
  ]);

  const handleReplayCurrentBeat = useCallback(() => {
    clearTimers();
    setIsPaused(false);
    setAwaitingChoice(false);
    setCutsceneFinished(false);
    setIsCutsceneSynced(true);
    setReplayNonce((n) => n + 1);
  }, [clearTimers]);

  const handleSkipOrClose = useCallback(() => {
    triggerCinematicExit(true);
  }, [triggerCinematicExit]);

  const handlePickChoice = useCallback(
    (option: CutsceneChoiceOption) => {
      cutsceneMusicEngine.playSfx('bass_drop');
      const meta = CUTSCENE_MAP[activeCutsceneId];
      onSelectCutscene3Choice(option, {
        id: activeCutsceneId,
        code: meta?.code,
        title: meta?.title,
      });
      setSelectedChoiceInRun(option);
      setAwaitingChoice(false);
      setBeatIndex((prev) => prev + 1);
    },
    [activeCutsceneId, onSelectCutscene3Choice]
  );

  const activeCameraMotionClass = useMemo(() => {
    if (isPaused || awaitingChoice || currentBeat?.cutToBlack) {
      return '';
    }
    const tvMove = currentBeat?.cameraMove;
    if (tvMove === 'wide_establish') return 'tv-cam-wide-establish';
    if (tvMove === 'slow_push_in') return 'tv-cam-slow-push-in';
    if (tvMove === 'whip_pan_left') return 'tv-cam-whip-pan-left';
    if (tvMove === 'whip_pan_right') return 'tv-cam-whip-pan-right';
    if (tvMove === 'handheld_shake') return 'tv-cam-handheld-shake';
    if (tvMove === 'split_screen') return 'cutscene-cinema-push-in';

    const preset = currentBeat?.cameraPreset || '';
    if (/closeup|reveal|zoom|impact|suspense|showdown/i.test(preset)) {
      return 'cutscene-cinema-zoom-cut';
    }
    if (/pan|aerial|curb|lobby|rooftop|hallway|wide/i.test(preset)) {
      return 'cutscene-cinema-pan';
    }
    return 'cutscene-cinema-push-in';
  }, [
    awaitingChoice,
    currentBeat?.cameraMove,
    currentBeat?.cameraPreset,
    currentBeat?.cutToBlack,
    isPaused,
  ]);

  const lightingOverlayStyle = useMemo<React.CSSProperties | null>(() => {
    const grade: CutsceneLightingGrade | undefined = currentBeat?.lightingGrade;
    if (!grade || grade === 'none') return null;
    switch (grade) {
      case 'golden_hour':
        return {
          background:
            'linear-gradient(135deg, rgba(251,191,36,0.22) 0%, rgba(249,115,22,0.12) 48%, rgba(30,14,42,0.34) 100%)',
          mixBlendMode: 'screen',
        };
      case 'cool_tension':
        return {
          background:
            'linear-gradient(180deg, rgba(14,32,68,0.44) 0%, rgba(56,189,248,0.12) 52%, rgba(6,10,24,0.58) 100%)',
        };
      case 'crimson_clash':
        return {
          background:
            'radial-gradient(ellipse at center, rgba(236,72,153,0.08) 35%, rgba(190,18,60,0.42) 100%)',
        };
      case 'velvet_glam':
        return {
          background:
            'linear-gradient(135deg, rgba(147,51,234,0.26) 0%, rgba(236,72,153,0.14) 55%, rgba(212,175,55,0.18) 100%)',
        };
      case 'noir_shadow':
        return {
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(15,23,42,0.08) 28%, rgba(2,4,12,0.78) 100%)',
        };
      case 'flashbulbs':
        return {
          background:
            'linear-gradient(180deg, rgba(255,250,235,0.14) 0%, rgba(18,10,32,0.26) 100%)',
        };
      default:
        return null;
    }
  }, [currentBeat?.lightingGrade]);

  const cutsceneDialogueText = formatDialogueForSubtitle(currentBeat?.text || '');
  const {
    typedChars: cutsceneTypedChars,
    isComplete: isCutsceneTypeComplete,
    wasInstantCompleted: wasCutsceneInstantCompleted,
    completeNow: completeCutsceneTypeNow,
  } = useHumanTypewriter({
    text: cutsceneDialogueText,
    identityKey: `${activeCutsceneId}::${replayNonce}::${beatIndex}`,
    active:
      isOpen &&
      !isPaused &&
      !cutsceneFinished &&
      Boolean(currentBeat && !currentBeat.cutToBlack),
    speakerId: currentBeat?.speakerKey || 'narrator',
    playTicks: true,
  });

  if (!isOpen) return null;

  const speakerMeta = currentBeat
    ? resolveCutsceneActorMeta(currentBeat.speakerKey)
    : CUTSCENE_CAST_META.narrator;
  const isSplitScreenShot = Boolean(
    !currentBeat?.cutToBlack &&
      currentBeat?.cameraMove === 'split_screen' &&
      currentBeat?.splitScreenActors &&
      currentBeat.splitScreenActors.length === 2
  );
  const progressPct =
    effectiveBeats.length > 0
      ? Math.round(((beatIndex + 1) / effectiveBeats.length) * 100)
      : 0;

  // Determine actor entrance offset & natural floor grounding cleanly above the bottom subtitle/control dock
  const getActorTransformStyle = (
    actor: CutsceneStageActor,
    actorCount: number
  ): React.CSSProperties => {
    const spreadFactor = actorCount >= 5 ? 43 : 37;
    const leftPct = 50 + actor.slotX * spreadFactor;
    const baseBottomPct = Math.max(0, actor.groundOffsetPct || 0);
    let initialShiftX = 0;
    const normalizedScale =
      actorCount >= 5
        ? Math.min(1, Math.max(0.92, actor.scale))
        : Math.min(1.02, Math.max(0.88, actor.scale));
    let initialScale = normalizedScale;
    if (!actorEntranceReady) {
      if (actor.motion === 'walk_in_left' || actor.motion === 'skate_in') initialShiftX = -10;
      if (actor.motion === 'walk_in_right') initialShiftX = 10;
      if (actor.motion === 'elevator_step') initialScale = normalizedScale * 0.92;
    }
    return {
      left: `${leftPct + initialShiftX}%`,
      bottom: `${baseBottomPct}%`,
      transform: `translateX(-50%) scale(${initialScale})`,
      zIndex: currentBeat?.speakerKey === actor.speakerKey ? 28 : 22,
    };
  };

  // Keep full-body cast feet & floor contact shadows cleanly visible above the live subtitle/control dock
  const fallbackStageBottomPx =
    subtitlesEnabled && !dockCollapsed
      ? 248
      : subtitlesEnabled && dockCollapsed
        ? 156
        : !subtitlesEnabled && !dockCollapsed
          ? 124
          : 52;
  const resolvedStageBottomPx =
    dockHeightPx > 0 ? dockHeightPx + 6 : fallbackStageBottomPx;

  return (
    <div
      className="fixed inset-0 z-[75] bg-[#06040b] text-white flex flex-col overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Cinematic Cutscene: ${cutscene.title}`}
      onPointerDown={() => {
        audioEngine.unlockAudio();
      }}
    >
      {/* ================================================================= */}
      {/* FULL-SCREEN 3D WEBGL CINEMATIC STAGE                              */}
      {/* ================================================================= */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        <div
          key={`cam_${activeCutsceneId}_${beatIndex}`}
          className={`absolute inset-0 will-change-transform ${activeCameraMotionClass}`}
        >
          {cutscene.venueBackgroundUrl ? (
            <div className="relative w-full h-full bg-[#090512]">
              <img
                src={cutscene.venueBackgroundUrl}
                alt={cutscene.locationLabel}
                referrerPolicy="no-referrer"
                onError={(e) => handleLocalImageError(e, DEFAULT_BACKGROUND_IMAGE)}
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#06040b]/85 via-transparent to-[#06040b]/45" />
            </div>
          ) : (
            <CinematicCutscene3DStage
              environmentId={currentBeat?.environmentId || 'city_sunrise'}
              cameraPreset={currentBeat?.cameraPreset || 'aerial_sunrise'}
              cinematicCameraMode={cinematicCameraMode}
              wallScreenHeadline={currentBeat?.wallScreenHeadline}
              wallScreenSubtext={currentBeat?.wallScreenSubtext}
              wallScreenMode={currentBeat?.wallScreenMode}
              elevatorOpen={currentBeat?.elevatorOpen}
              showSuv={currentBeat?.showSuv}
              showSkateboard={currentBeat?.showSkateboard}
              showLaptopOpen={currentBeat?.showLaptopOpen}
              showHelicopter={currentBeat?.showHelicopter}
              lightsFlicker={currentBeat?.lightsFlicker}
              rainEffect={currentBeat?.rainEffect}
              isPaused={isPaused || awaitingChoice}
            />
          )}
        </div>

        {/* TV-Series Lighting & Color-Grade Tint Overlay */}
        {lightingOverlayStyle && !currentBeat?.cutToBlack && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none z-10 transition-opacity duration-500"
            style={lightingOverlayStyle}
          />
        )}

        {/* Paparazzi / Red-Carpet Camera Flashbulbs Layer */}
        {currentBeat?.lightingGrade === 'flashbulbs' &&
          !currentBeat?.cutToBlack && (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none z-15 tv-flashbulb-layer"
            />
          )}

        {/* Subtle Cinema Vignette (no backdrop-blur over WebGL) */}
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 48%, rgba(6,4,11,0.72) 100%)',
          }}
        />

        {/* Animated Anamorphic Widescreen Letterbox Bars (Smoothly Slide In & Retract) */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-8 sm:h-11 bg-black z-30 pointer-events-none transition-transform duration-500 ease-out ${
            letterboxOpen ? 'translate-y-0' : '-translate-y-full'
          }`}
        />
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 bottom-0 h-8 sm:h-11 bg-black z-30 pointer-events-none transition-transform duration-500 ease-out ${
            letterboxOpen ? 'translate-y-0' : 'translate-y-full'
          }`}
        />

        {/* =============================================================== */}
        {/* 3D BOARDROOM EXECUTIVE MONITOR OVERLAY (Cutscene 2)             */}
        {/* =============================================================== */}
        {currentBeat?.showExecutiveMonitor && !currentBeat.cutToBlack && (
          <div className="absolute top-[11%] left-1/2 -translate-x-1/2 z-20 w-[min(420px,86vw)] rounded-xl overflow-hidden border-2 border-amber-400/70 bg-[#070812] shadow-2xl">
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#0e1222] border-b border-white/15 text-[11px] font-mono text-amber-300">
              <span>LIVE EXECUTIVE TRANSMISSION</span>
              <span>ENCRYPTED FEED</span>
            </div>
            <div className="relative aspect-[16/10] bg-black overflow-hidden">
              <img
                src={CUTSCENE_VISUAL_ASSETS.executivePortrait}
                alt="Mysterious Executive"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.opacity = '0';
                }}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-x-0 bottom-0 px-3 py-2 bg-gradient-to-t from-black/90 via-black/55 to-transparent">
                <p className="text-[11px] sm:text-xs font-bold tracking-wider text-amber-300 uppercase text-center">
                  {currentBeat.wallScreenHeadline || 'ONE MILLION DOLLAR BUSINESS OPPORTUNITY'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* 3 BUSINESS INVESTORS PANEL VIEW (Cutscene 5)                    */}
        {/* =============================================================== */}
        {currentBeat?.showInvestorsPanel && !currentBeat.cutToBlack && (
          <div className="absolute inset-x-0 top-[10%] bottom-[24%] z-20 flex items-center justify-center px-4 pointer-events-none">
            <div className="relative w-full max-w-4xl h-full max-h-[470px] rounded-2xl overflow-hidden border border-amber-400/45 bg-[#090812] shadow-2xl">
              <img
                src={CUTSCENE_VISUAL_ASSETS.investorsPanelImg}
                alt="Business Investors Panel"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.opacity = '0';
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/35" />
              <div className="absolute bottom-3 inset-x-4 flex items-center justify-between text-xs font-semibold">
                {(['Investor 1', 'Investor 2', 'Investor 3'] as const).map((label, idx) => {
                  const isActive = currentBeat.activeInvestorIndex === idx;
                  return (
                    <span
                      key={label}
                      className={`px-2.5 py-1 rounded-md border ${
                        isActive
                          ? 'bg-amber-500/90 text-black border-amber-300 font-bold'
                          : 'bg-black/70 text-slate-300 border-white/15'
                      }`}
                    >
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* EXECUTIVE EMAIL / COMPETITOR REVEAL OVERLAY (Cutscenes 7 & 12)  */}
        {/* =============================================================== */}
        {currentBeat?.emailOverlay && !currentBeat.cutToBlack && (
          <div className="absolute top-[11%] left-1/2 -translate-x-1/2 z-30 w-[min(480px,90vw)] rounded-2xl overflow-hidden border border-amber-400/70 bg-[#0b0a18]/96 shadow-[0_24px_60px_rgba(0,0,0,0.8)]">
            <div className="flex items-center justify-between gap-2 px-4 py-2 bg-[#161028] border-b border-white/10 text-[11px] font-mono">
              <span className="text-rose-400 font-bold tracking-wider uppercase truncate">
                {currentBeat.emailOverlay.highlightBadge || 'PRIORITY ALERT'}
              </span>
              <span className="text-slate-400 shrink-0 truncate">
                {currentBeat.emailOverlay.from}
              </span>
            </div>
            <div className="px-4 py-3.5 space-y-2">
              <p className="text-xs sm:text-sm font-display font-black tracking-wide text-amber-200 uppercase">
                {currentBeat.emailOverlay.subject}
              </p>
              <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                <CurseStyledText text={currentBeat.emailOverlay.body} />
              </p>
              {currentBeat.emailOverlay.companyName && (
                <div className="pt-2 mt-1 border-t border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400">
                    ENTITY MATCH
                  </span>
                  <span className="text-xs sm:text-sm font-display font-black tracking-[0.14em] text-rose-300 uppercase">
                    {currentBeat.emailOverlay.companyName}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* HIJACKED 7-MEMBER DOSSIER MONITOR (Cutscene 12 Finale Reveal)   */}
        {/* =============================================================== */}
        {currentBeat?.showSevenPhotosMonitor && !currentBeat.cutToBlack && (
          <div className="absolute top-[10%] left-1/2 -translate-x-1/2 z-30 w-[min(680px,94vw)] rounded-2xl overflow-hidden border-2 border-rose-500/75 bg-[#07060f]/96 shadow-[0_24px_70px_rgba(0,0,0,0.88)]">
            <div className="flex items-center justify-between gap-2 px-4 py-2 bg-[#190915] border-b border-rose-500/35 text-[11px] font-mono">
              <span className="text-rose-400 font-bold tracking-widest uppercase">
                PRE-RECORDED HIJACK · ENCRYPTED FEED
              </span>
              <span className="text-amber-300 font-semibold uppercase">
                7 TARGETS LOCKED
              </span>
            </div>
            <div className="p-3 sm:p-4 grid grid-cols-4 sm:grid-cols-7 gap-2">
              {(
                [
                  { key: 'nylah', file: 'B2B-01' },
                  { key: 'zena', file: 'B2B-02' },
                  { key: 'jayda', file: 'B2B-03' },
                  { key: 'nyx', file: 'B2B-04' },
                  { key: 'carmen', file: 'B2B-05' },
                  { key: 'priya', file: 'B2B-06' },
                  { key: 'saige', file: 'B2B-07' },
                ] as const
              ).map(({ key, file }) => {
                const member = CUTSCENE_CAST_META[key];
                return (
                  <div
                    key={key}
                    className="rounded-lg overflow-hidden border border-white/20 bg-[#120d22] flex flex-col"
                  >
                    <div className="relative aspect-[3/4] bg-[#0b0816] overflow-hidden">
                      {member.spriteUrl && (
                        <img
                          src={member.spriteUrl}
                          alt={member.displayName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top scale-125"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                      <span className="absolute top-1 left-1 text-[8px] font-mono font-bold text-rose-300 bg-black/75 px-1 rounded">
                        {file}
                      </span>
                    </div>
                    <div className="px-1 py-1 text-center bg-[#0d0919] border-t border-white/10">
                      <p className="text-[10px] font-display font-bold text-white uppercase truncate">
                        {member.displayName}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="px-4 py-2 bg-[#140712] border-t border-rose-500/30 flex items-center justify-between text-xs font-display font-black tracking-[0.18em] text-amber-200 uppercase">
              <span>{currentBeat.wallScreenHeadline || 'PROJECT BOARDROOM — PHASE TWO'}</span>
              <span className="text-[10px] font-mono text-rose-400">ACTIVE</span>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* VIRAL SOCIAL MEDIA LEAK OVERLAY (Cutscene 17)                   */}
        {/* =============================================================== */}
        {currentBeat?.socialLeakOverlay && !currentBeat.cutToBlack && (
          <div className="absolute top-[11%] left-1/2 -translate-x-1/2 z-30 w-[min(460px,90vw)] rounded-2xl overflow-hidden border border-rose-500/70 bg-[#0b0916]/96 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between gap-2 px-4 py-2 bg-[#1c0a18] border-b border-rose-500/35 text-[11px] font-mono">
              <span className="text-rose-400 font-bold tracking-wider uppercase truncate">
                {currentBeat.socialLeakOverlay.sourceHandle}
              </span>
              <span className="text-amber-300 font-bold shrink-0">TRENDING #1</span>
            </div>
            <div className="px-4 py-3 space-y-2.5">
              <p className="text-sm sm:text-base font-display font-black text-white leading-snug uppercase">
                {currentBeat.socialLeakOverlay.headline}
              </p>
              <p className="text-xs text-slate-300 leading-snug">
                {currentBeat.socialLeakOverlay.subcopy}
              </p>
              <div className="space-y-1.5 pt-2 border-t border-white/10">
                {currentBeat.socialLeakOverlay.comments.map((c, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs"
                  >
                    <span className="font-mono font-bold text-amber-300 mr-2">{c.user}</span>
                    <span className="text-slate-100">
                      &ldquo;<CurseStyledText text={c.text} />&rdquo;
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* ENCRYPTED UNKNOWN WOMAN VIDEO CALL MONITOR (Cutscene 20)        */}
        {/* =============================================================== */}
        {currentBeat?.showUnknownWomanCall && !currentBeat.cutToBlack && (
          <div className="absolute top-[11%] left-1/2 -translate-x-1/2 z-30 w-[min(440px,88vw)] rounded-2xl overflow-hidden border-2 border-rose-500/80 bg-[#07050e]/96 shadow-[0_24px_70px_rgba(0,0,0,0.9)]">
            <div className="flex items-center justify-between px-4 py-2 bg-[#1a0814] border-b border-rose-500/40 text-[11px] font-mono">
              <span className="text-rose-400 font-bold tracking-widest uppercase">
                INCOMING VIDEO CALL
              </span>
              <span className="text-amber-300 font-bold">CALLER ID: UNKNOWN</span>
            </div>
            <div className="relative px-6 py-5 flex flex-col items-center justify-center bg-gradient-to-b from-[#130716] via-[#090512] to-[#05030a]">
              {/* Enigmatic shadowed female silhouette */}
              <div className="w-20 h-20 rounded-full border-2 border-rose-500/65 bg-gradient-to-b from-[#2b102c] to-[#090510] flex items-center justify-center shadow-[0_0_28px_rgba(225,29,72,0.35)]">
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <path
                    d="M32 10 C22 10 17 18 17 28 C17 34 19 38 15 44 C19 46 23 44 25 42 C27 44 29.5 45 32 45 C34.5 45 37 44 39 42 C41 44 45 46 49 44 C45 38 47 34 47 28 C47 18 42 10 32 10 Z"
                    fill="#09050f"
                    stroke="#fb7185"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M14 58 C16 49 23 46 32 46 C41 46 48 49 50 58 Z"
                    fill="#09050f"
                    stroke="#fb7185"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
              <p className="mt-3 text-[11px] font-mono tracking-[0.22em] text-rose-300 uppercase">
                ENCRYPTED CHANNEL · UNKNOWN CALLER
              </p>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* REALITY-TV SPLIT-SCREEN TENSION SHOT (Face-to-Face Rivals)      */}
        {/* =============================================================== */}
        {isSplitScreenShot && currentBeat?.splitScreenActors && (
          <div
            key={`split_${activeCutsceneId}_${beatIndex}`}
            style={{ bottom: `${resolvedStageBottomPx}px` }}
            className="absolute inset-x-0 top-[calc(4.75rem+env(safe-area-inset-top))] z-25 pointer-events-none grid grid-cols-2 gap-0 px-2 sm:px-6 overflow-hidden transition-[bottom] duration-300"
          >
            {currentBeat.splitScreenActors.map((splitKey, panelIdx) => {
              const splitMeta = resolveCutsceneActorMeta(splitKey);
              const matchingActor = currentBeat.actors.find((a) => a.speakerKey === splitKey);
              const isFocus = currentBeat.speakerKey === splitKey;
              const isLeft = panelIdx === 0;
              const isAudioSpeaking = mouthState.speakerId === splitMeta.rigCharacterId;
              const splitSpeakerSlot: 'left' | 'right' | null =
                currentBeat.speakerKey === currentBeat.splitScreenActors?.[0]
                  ? 'left'
                  : currentBeat.speakerKey === currentBeat.splitScreenActors?.[1]
                    ? 'right'
                    : null;
              const activeSpeakerEmotion =
                currentBeat.actors.find((a) => a.speakerKey === currentBeat.speakerKey)?.emotion ||
                'angry';
              const isActivelyTalking =
                isFocus && !isPaused && (isAudioSpeaking || !isCutsceneTypeComplete);
              return (
                <div
                  key={`${splitKey}_${panelIdx}`}
                  className={`relative h-full overflow-hidden border-y-2 ${
                    isLeft
                      ? 'tv-split-left border-l-2 border-r-2 rounded-l-2xl border-amber-400/75 bg-gradient-to-br from-[#21091f]/82 via-[#12071b]/75 to-black/88'
                      : 'tv-split-right border-r-2 border-l-2 rounded-r-2xl border-rose-500/80 bg-gradient-to-bl from-[#240818]/82 via-[#12071b]/75 to-black/88'
                  } ${isFocus ? 'ring-2 ring-amber-300/80 shadow-[0_0_32px_rgba(236,72,153,0.45)]' : 'opacity-85'}`}
                >
                  <div className="absolute top-2.5 inset-x-3 z-20 flex items-center justify-between">
                    <span
                      className="px-2.5 py-0.5 rounded-md text-[10px] sm:text-xs font-display font-black uppercase tracking-wider text-white border border-white/25"
                      style={{ backgroundColor: `${splitMeta.accentHex}cc` }}
                    >
                      {splitMeta.displayName}
                    </span>
                    {isFocus && (
                      <span className="px-2 py-0.5 rounded bg-amber-400 text-black text-[9px] font-mono font-black uppercase tracking-wider">
                        LIVE FOCUS
                      </span>
                    )}
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-[92%] flex items-end justify-center">
                    <div className="w-[76%] sm:w-[68%] max-w-[290px] h-full flex items-end justify-center">
                      <AnimatedCastCharacter
                        characterId={splitMeta.rigCharacterId}
                        rigIdOverride={splitMeta.rigCharacterId}
                        portraitUrlOverride={splitMeta.spriteUrl}
                        displayNameOverride={splitMeta.displayName}
                        stageSlot={isLeft ? 'left' : 'right'}
                        activeSpeakerSlot={splitSpeakerSlot}
                        isFocusSpeaker={isFocus}
                        isActivelySpeakingAudio={isActivelyTalking}
                        mouthLevel={isActivelyTalking ? (isAudioSpeaking ? mouthState.level : 0.56) : 0}
                        mouthViseme={isActivelyTalking ? (isAudioSpeaking ? mouthState.viseme : 'mid') : 'rest'}
                        emotion={matchingActor?.emotion || (isFocus ? 'angry' : 'suspicious')}
                        speakerEmotion={activeSpeakerEmotion}
                        isDirectListener={!isFocus}
                        gesture={matchingActor?.gesture || (isFocus ? 'clapping_back' : 'leaning_in')}
                        dialogueText={isFocus ? cutsceneDialogueText : undefined}
                        isFightScene={currentBeat.lightingGrade === 'crimson_clash'}
                        venueAccentHex={splitMeta.accentHex}
                        isSceneActive={!isPaused}
                        onReplayVoice={handleReplayCurrentBeat}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
            {/* Center VS Tension Slash Badge */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-[#ff1493] via-rose-600 to-amber-500 border-2 border-amber-200 shadow-[0_0_24px_rgba(255,20,147,0.8)] flex items-center justify-center">
              <span className="text-xs sm:text-sm font-display font-black text-white tracking-wider">
                VS
              </span>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* SEMI-REALISTIC 3D ANIMATED CAST LAYER (All Cast Members)        */}
        {/* =============================================================== */}
        {!isSplitScreenShot && !currentBeat?.cutToBlack && currentBeat?.actors.length > 0 && (
          <div
            style={{ bottom: `${resolvedStageBottomPx}px` }}
            className="absolute inset-x-0 top-[calc(4.75rem+env(safe-area-inset-top))] z-20 pointer-events-none overflow-visible transition-[bottom] duration-300"
          >
            {(() => {
              const speakingActor = currentBeat.actors.find(
                (a) => a.speakerKey === currentBeat.speakerKey
              );
              const resolveSlot = (slotX: number, total: number): 'left' | 'center' | 'right' | 'solo' =>
                total === 1 ? 'solo' : slotX < -0.15 ? 'left' : slotX > 0.15 ? 'right' : 'center';
              const activeSpeakerSlot = speakingActor
                ? resolveSlot(speakingActor.slotX, currentBeat.actors.length)
                : null;
              const isFightLikeBeat =
                currentBeat.cameraMove === 'handheld_shake' ||
                currentBeat.lightingGrade === 'crimson_clash';
              const isConfessionalBeat = Boolean(currentBeat.confessionalBanner);

              return currentBeat.actors.map((actor) => {
                const meta = resolveCutsceneActorMeta(actor.speakerKey);
                const isFocus = currentBeat.speakerKey === actor.speakerKey;
                const isAudioSpeaking = mouthState.speakerId === meta.rigCharacterId;
                const isActivelyTalking =
                  isFocus && !isPaused && (isAudioSpeaking || !isCutsceneTypeComplete);
                const actorSlot = resolveSlot(actor.slotX, currentBeat.actors.length);

                return (
                  <div
                    key={`${actor.speakerKey}_${actor.slotX}_${beatIndex}`}
                    style={getActorTransformStyle(actor, currentBeat.actors.length)}
                    className={`absolute transition-all duration-700 ease-out origin-bottom flex items-end justify-center ${
                      MOTION_CLASS_MAP[actor.motion]
                    } ${
                      currentBeat.actors.length >= 5
                        ? 'w-[18vw] sm:w-[15vw] md:w-[140px] lg:w-[175px] h-[min(92%,46dvh)] sm:h-[min(94%,52dvh)] max-h-[450px]'
                        : currentBeat.actors.length >= 2
                          ? 'w-[38vw] sm:w-[26vw] md:w-[230px] lg:w-[270px] h-[min(94%,52dvh)] sm:h-[min(95%,56dvh)] max-h-[490px]'
                          : 'w-[54vw] sm:w-[32vw] md:w-[280px] lg:w-[320px] h-[min(94%,52dvh)] sm:h-[min(95%,56dvh)] max-h-[510px]'
                    }`}
                  >
                    {/* Realistic Floor Contact Shadow Anchored Directly Beneath Shoes */}
                    <div
                      aria-hidden="true"
                      className="absolute bottom-[0.4%] left-1/2 -translate-x-1/2 w-[58%] h-[16px] rounded-full pointer-events-none"
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(4,3,9,0.74) 0%, rgba(4,3,9,0.34) 52%, transparent 78%)',
                        filter: 'blur(3px)',
                      }}
                    />
                    <AnimatedCastCharacter
                      characterId={meta.rigCharacterId}
                      rigIdOverride={meta.rigCharacterId}
                      portraitUrlOverride={meta.spriteUrl}
                      displayNameOverride={meta.displayName}
                      stageSlot={actorSlot}
                      activeSpeakerSlot={activeSpeakerSlot}
                      isFocusSpeaker={isFocus}
                      isActivelySpeakingAudio={isActivelyTalking}
                      mouthLevel={
                        isActivelyTalking ? (isAudioSpeaking ? mouthState.level : 0.56) : 0
                      }
                      mouthViseme={
                        isActivelyTalking ? (isAudioSpeaking ? mouthState.viseme : 'mid') : 'rest'
                      }
                      emotion={actor.emotion}
                      speakerEmotion={speakingActor?.emotion}
                      isDirectListener={!isFocus && currentBeat.actors.length > 1}
                      gesture={actor.gesture}
                      dialogueText={isFocus ? cutsceneDialogueText : undefined}
                      isConfessional={isConfessionalBeat}
                      isFightScene={isFightLikeBeat}
                      venueAccentHex={meta.accentHex}
                      isSceneActive={!isPaused}
                      onReplayVoice={handleReplayCurrentBeat}
                    />
                  </div>
                );
              });
            })()}
          </div>
        )}

        {/* =============================================================== */}
        {/* REALITY-SHOW CONFESSIONAL STUDIO NAMEPLATE (Cutscene 10)        */}
        {/* =============================================================== */}
        {currentBeat?.confessionalBanner && !currentBeat.cutToBlack && (
          <div
            style={{ bottom: `${resolvedStageBottomPx + 14}px` }}
            className="absolute left-4 sm:left-10 z-30 pointer-events-none transition-[bottom] duration-300"
          >
            <div className="rounded-xl bg-[#110820]/94 border border-purple-400/50 px-4 py-2.5 shadow-2xl flex items-center gap-3">
              <div
                className="w-1.5 h-9 rounded-full shrink-0"
                style={{ backgroundColor: currentBeat.confessionalBanner.accentHex }}
              />
              <div>
                <p className="text-[10px] font-mono font-bold tracking-[0.22em] text-amber-300 uppercase">
                  PRIVATE CONFESSIONAL
                </p>
                <p className="text-base sm:text-lg font-display font-black text-white uppercase leading-tight">
                  {currentBeat.confessionalBanner.name}
                </p>
                <p className="text-[11px] text-purple-200/90 font-medium">
                  {currentBeat.confessionalBanner.role}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* ANIMATED SMARTPHONE MESSAGE OVERLAY (Cutscenes 3, 4, 10, 11, 12)*/}
        {/* =============================================================== */}
        {currentBeat?.phoneNotification && !currentBeat.cutToBlack && (
          <div className="absolute right-4 sm:right-12 top-1/2 -translate-y-1/2 z-30 w-[min(320px,84vw)] rounded-[28px] border-4 border-slate-700 bg-[#0b0d17] p-4 shadow-2xl space-y-3">
            <div className="w-16 h-1.5 rounded-full bg-slate-700 mx-auto" />
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span className="flex items-center gap-1.5 text-rose-400 font-bold">
                <Smartphone className="w-3.5 h-3.5" />
                {currentBeat.phoneNotification.sender}
              </span>
              <span>{currentBeat.phoneNotification.timeLabel || 'NOW'}</span>
            </div>
            <div className="rounded-2xl bg-[#181229] border border-rose-500/40 p-4">
              <p className="text-sm sm:text-base font-bold text-white leading-snug">
                &ldquo;<CurseStyledText text={currentBeat.phoneNotification.message} />&rdquo;
              </p>
            </div>
            {currentBeat.phoneNotification.replyMessage && (
              <div className="rounded-2xl bg-[#241022] border border-amber-400/50 p-3.5 ml-5 text-right">
                <p className="text-[10px] font-mono text-amber-300/90 uppercase tracking-wider mb-1">
                  REPLY RECEIVED
                </p>
                <p className="text-sm sm:text-base font-black text-amber-100 leading-snug">
                  &ldquo;<CurseStyledText text={currentBeat.phoneNotification.replyMessage} />&rdquo;
                </p>
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* CUT TO BLACK & DRAMATIC TITLE CARDS                             */}
        {/* =============================================================== */}
        {currentBeat?.cutToBlack && (
          <div
            onClick={advanceToNextBeat}
            className="absolute inset-0 z-30 bg-black flex flex-col items-center justify-center px-6 text-center cursor-pointer"
          >
            <div className="max-w-3xl space-y-5">
              {(currentBeat.titleCardLines || [currentBeat.text]).map((line, idx) => {
                const isBrand = line.toUpperCase().includes('BADDIES TO BOARDROOMS');
                return (
                  <p
                    key={idx}
                    className={
                      isBrand
                        ? 'text-3xl sm:text-5xl lg:text-6xl font-display font-black tracking-[0.14em] text-transparent bg-clip-text bg-gradient-to-r from-[#ec4899] via-amber-300 to-[#f472b6]'
                        : 'text-base sm:text-2xl font-display font-bold tracking-[0.18em] text-slate-100 uppercase'
                    }
                  >
                    {line}
                  </p>
                );
              })}
              <p className="text-xs font-bold tracking-widest uppercase text-[#FFD166]/85 pt-4">
                Tap anywhere or press Next Line to continue →
              </p>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* MINIMAL TOP CINEMA HEADER BAR (Story Playback · Skip Scene >>)  */}
        {/* =============================================================== */}
        <div className="absolute inset-x-0 top-0 z-40 pt-[calc(0.85rem+env(safe-area-inset-top))] px-4 sm:px-6 flex items-center justify-between gap-4 pointer-events-auto">
          <div className="min-w-0 bg-[#0a0714]/88 border border-white/15 rounded-xl px-3.5 py-2">
            <div className="flex items-center gap-2 text-[11px] font-mono text-amber-300/90">
              <span>{cutscene.code}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{currentBeat?.sceneHeader || cutscene.locationLabel}</span>
            </div>
            <h2 className="text-sm sm:text-base font-display font-bold text-white truncate">
              {cutscene.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSkipOrClose}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0e0a1c]/90 hover:bg-[#ec4899] border border-white/20 text-xs font-bold text-white flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
              <span>Skip Scene &gt;&gt;</span>
            </button>
          </div>
        </div>

        {/* =============================================================== */}
        {/* INTERACTIVE PLAYER CHOICE OVERLAY (Cutscene 3 Pause)            */}
        {/* =============================================================== */}
        {awaitingChoice && currentBeat?.choicePrompt && (
          <div className="absolute inset-0 z-50 bg-[#07050e]/85 flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-2xl rounded-2xl bg-[#120b22] border border-[#ec4899]/50 p-5 sm:p-7 space-y-5 shadow-2xl">
              <div className="space-y-1.5">
                <p className="text-xs font-mono font-semibold text-amber-300 uppercase tracking-wider">
                  Interactive Story Decision · {CUTSCENE_MAP[activeCutsceneId]?.title || activeCutsceneId}
                </p>
                <h3 className="text-xl sm:text-2xl font-display font-black text-white">
                  {currentBeat.choicePrompt.promptTitle}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300">
                  {currentBeat.choicePrompt.promptSubtitle}
                </p>
              </div>

              <div className="space-y-3">
                {currentBeat.choicePrompt.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handlePickChoice(opt)}
                    className="w-full min-h-[56px] text-left rounded-xl bg-[#1b1232] hover:bg-[#271947] border border-white/15 hover:border-[#ec4899] p-4 transition-all flex items-start justify-between gap-4 group"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-amber-300">
                          CHOICE {opt.id}
                        </span>
                        <span aria-hidden="true" className="text-slate-500">
                          ·
                        </span>
                        <span className="text-xs text-[#f472b6] font-medium">
                          {opt.strategyBadge}
                        </span>
                      </div>
                      <p className="text-sm sm:text-base font-bold text-white group-hover:text-amber-200 transition-colors">
                        {opt.label}
                      </p>
                      <p className="text-xs text-slate-400">{opt.subtitle}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-white shrink-0 mt-2" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* CUTSCENE COMPLETED END-CARD ACTIONS (Story Continuation Only)   */}
        {/* =============================================================== */}
        {cutsceneFinished && (
          <div className="absolute inset-0 z-50 bg-[#06040b]/92 flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-2xl bg-[#120b22] border border-white/15 p-6 sm:p-8 text-center space-y-5 shadow-2xl">
              <div className="space-y-1.5">
                <p className="text-xs font-mono text-amber-300 uppercase tracking-widest">
                  {cutscene.code} Complete
                </p>
                <h3 className="text-2xl sm:text-3xl font-display font-black text-white">
                  {cutscene.title}
                </h3>
                <p className="text-sm text-slate-300">{cutscene.subtitle}</p>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSkipOrClose}
                  className="w-full sm:w-auto min-h-[44px] px-6 py-3 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Continue Game</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* SUBTITLES + COLLAPSIBLE BOTTOM CINEMA DOCK                      */}
        {/* =============================================================== */}
        {!cutsceneFinished && !awaitingChoice && (
          <div
            ref={bottomDockRef}
            className="absolute inset-x-0 bottom-0 z-40 pb-[calc(0.5rem+env(safe-area-inset-bottom))] px-3 sm:px-6 flex flex-col items-center gap-1.5 pointer-events-none"
          >
            {/* Dialogue Subtitles & Speaker Identification */}
            {subtitlesEnabled && currentBeat && !currentBeat.cutToBlack && (
              <div
                onClick={() => {
                  if (!isCutsceneTypeComplete) {
                    completeCutsceneTypeNow();
                    return;
                  }
                  advanceToNextBeat();
                }}
                className="b2b-dialogue-box w-full max-w-3xl rounded-2xl px-4 sm:px-5 py-2.5 sm:py-3 pointer-events-auto cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 mb-1 pb-1 border-b border-[#D4AF37]/40">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="b2b-speaker-badge inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-black tracking-wide uppercase">
                      <span
                        className="w-2 h-2 rounded-sm shrink-0"
                        style={{ backgroundColor: speakerMeta.accentHex }}
                      />
                      <span>{speakerMeta.displayName}</span>
                    </span>
                    <span aria-hidden="true" className="text-[#E9D5FF]/50">
                      ·
                    </span>
                    <span className="text-[#E9D5FF] font-bold">
                      {speakerMeta.roleTag}
                    </span>
                  </div>
                  <div className="relative z-50 pointer-events-auto flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleReplayCurrentBeat();
                      }}
                      title="Replay current dialogue line"
                      className="relative z-50 pointer-events-auto min-h-[30px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 border border-[#D4AF37]/45 text-[11px] font-bold text-[#F8F4FF] flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Replay Line</span>
                    </button>
                    <span className="text-[11px] font-mono tabular-nums font-bold text-[#FFD166]">
                      {beatIndex + 1} / {effectiveBeats.length}
                    </span>
                  </div>
                </div>

                {currentBeat.text ? (
                  <p className="text-sm sm:text-base leading-relaxed">
                    <AnimatedDialogueText
                      text={cutsceneDialogueText}
                      typedChars={cutsceneTypedChars}
                      wasInstantCompleted={wasCutsceneInstantCompleted}
                    />
                  </p>
                ) : null}

                {currentBeat.stageDirection && (
                  <p className="text-xs text-[#E9D5FF]/85 font-semibold italic mt-1 leading-snug">
                    {currentBeat.stageDirection}
                  </p>
                )}
              </div>
            )}

            {/* Collapsible Bottom Dock Toggle */}
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              className="pointer-events-auto px-3.5 py-1 rounded-full bg-[#0d0919]/92 border border-white/15 text-[11px] font-semibold text-slate-300 hover:text-white flex items-center gap-1 transition-colors"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Show Cinema Controls</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Hide Controls</span>
                </>
              )}
            </button>

            {/* Unified Bottom Cinema Control Dock */}
            {!dockCollapsed && (
              <div className="pointer-events-auto w-full max-w-3xl rounded-2xl bg-[#0b0716]/94 border border-white/15 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-2xl">
                {/* Progress Strip */}
                <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#ec4899] to-amber-400 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setIsPaused((p) => !p)}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                    <span>{isPaused ? 'Resume' : 'Pause'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isCutsceneTypeComplete && !currentBeat?.cutToBlack) {
                        completeCutsceneTypeNow();
                        return;
                      }
                      advanceToNextBeat();
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-xs font-extrabold text-white flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <span>Next Line</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={onToggleCinematicCamera}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      cinematicCameraMode
                        ? 'bg-[#ec4899]/25 border-[#ec4899] text-white'
                        : 'bg-white/10 border-white/15 text-slate-300'
                    }`}
                  >
                    <Camera className="w-4 h-4" />
                    <span>{cinematicCameraMode ? 'Cinematic Cam' : 'Classic Cam'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleSubtitles}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      subtitlesEnabled
                        ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                        : 'bg-white/10 border-white/15 text-slate-300'
                    }`}
                  >
                    <Subtitles className="w-4 h-4" />
                    <span>Subtitles</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Smooth Cinematic Fade-To-Black / Cross-Dissolve Transition Curtain (400ms) */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 z-[90] bg-black pointer-events-none transition-opacity duration-[400ms] ease-out ${
            cinemaCurtainPhase === 'visible' ? 'opacity-0' : 'opacity-100'
          }`}
        />
      </div>
    </div>
  );
};
