import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  FileText,
  KeyRound,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BtsActorMotion,
  BtsCameraPreset,
  BtsCharacterDossier,
  BtsMusicMood,
  BtsPerspectiveBranch,
  BtsSceneDefinition,
  BtsScreenplayBeat,
} from '../types/behindTheScenes';
import { CharacterId, VenueId } from '../types/game';
import { CAST_ROSTER, getCharacterVoiceProfile, VOICE_PROFILES } from '../data/charactersAndVoices';
import { CUTSCENE_CAST_META } from '../data/cinematicCutscenesData';
import { ILLUSTRATED_2D_SPRITES } from '../data/illustratedCharacterSprites';
import { VENUES } from '../data/venuesAndStore';
import { audioEngine, MouthViseme } from '../services/audioAndVoice';
import { CutsceneMusicMood, cutsceneMusicEngine } from '../services/cutsceneMusicEngine';
import { UNIFIED_POST_SPEECH_PAUSE_MS, useActiveAudioRefs } from '../utils/dialoguePlaybackGate';
import { AnimatedCastCharacter, StageSlot } from './AnimatedCastCharacter';
import { AnimatedDialogueText, useHumanTypewriter } from './AnimatedDialogueText';

interface BehindTheScenesPlayerProps {
  /** Either a full multi-beat BTS scene OR a solo Character Dossier Confessional */
  scene?: BtsSceneDefinition | null;
  confessionalDossier?: BtsCharacterDossier | null;
  isMuted: boolean;
  subtitlesEnabled: boolean;
  exploredPerspectiveIds?: string[];
  onToggleMute: () => void;
  onToggleSubtitles: () => void;
  onCompleteScene?: (sceneId: string) => void;
  onCompleteConfessional?: (characterId: CharacterId) => void;
  onExplorePerspective?: (sceneId: string, perspectiveId: string) => void;
  onUnlockSecretEnding?: (secretEndingId: string) => void;
  onClose: () => void;
}

const MOTION_ANIM_CLASS: Record<BtsActorMotion, string> = {
  walk_in_left: 'animate-[fadeIn_0.55s_ease-out]',
  walk_in_right: 'animate-[fadeIn_0.55s_ease-out]',
  step_forward: 'scale-[1.03] -translate-y-1',
  turn_suspicious: '-rotate-1',
  walk_away: 'opacity-85 translate-x-2',
  idle: '',
};

const CAMERA_TRANSFORM: Record<BtsCameraPreset, string> = {
  wide: 'scale-100 translate-x-0 translate-y-0',
  left_closeup: 'scale-[1.05] translate-x-[2.5%] translate-y-0',
  right_closeup: 'scale-[1.05] -translate-x-[2.5%] translate-y-0',
  center_closeup: 'scale-[1.06] translate-x-0 translate-y-0',
  confessional_tight: 'scale-[1.07] translate-x-0 translate-y-0',
  over_shoulder: 'scale-[1.04] translate-x-[1.5%] translate-y-0',
};

function resolveCharacterMeta(charId: CharacterId) {
  if (charId === 'luna') {
    return {
      displayName: 'Luna',
      spriteUrl: ILLUSTRATED_2D_SPRITES.luna,
      accentHex: '#818cf8',
      voiceProfile: VOICE_PROFILES.voice_the_boss_f,
    };
  }
  const roster = CAST_ROSTER[charId];
  const vp =
    charId === 'narrator'
      ? VOICE_PROFILES.voice_narrator_broadcast
      : getCharacterVoiceProfile(charId) ||
        (roster?.voiceProfileId && VOICE_PROFILES[roster.voiceProfileId]) ||
        VOICE_PROFILES.voice_the_boss_f;

  return {
    displayName: roster?.name || charId,
    spriteUrl: charId === 'amara' ? CUTSCENE_CAST_META.nylah.spriteUrl : undefined,
    accentHex: roster?.accentColor || '#ec4899',
    voiceProfile: vp,
  };
}

export const BehindTheScenesPlayer: React.FC<BehindTheScenesPlayerProps> = ({
  scene,
  confessionalDossier,
  isMuted,
  subtitlesEnabled,
  exploredPerspectiveIds = [],
  onToggleMute,
  onToggleSubtitles,
  onCompleteScene,
  onCompleteConfessional,
  onExplorePerspective,
  onUnlockSecretEnding,
  onClose,
}) => {
  const isConfessionalMode = Boolean(confessionalDossier && !scene);

  const [beatIndex, setBeatIndex] = useState(0);
  const isAutoPlay = false;
  const [isPaused, setIsPaused] = useState(false);
  const [showScreenplay, setShowScreenplay] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);
  const [phase, setPhase] = useState<'main' | 'choose_perspective' | 'perspective' | 'secret' | 'complete'>('main');
  const [activePerspective, setActivePerspective] = useState<BtsPerspectiveBranch | null>(null);
  const [localExploredPersps, setLocalExploredPersps] = useState<string[]>(exploredPerspectiveIds);
  const [mouthState, setMouthState] = useState<{
    level: number;
    speakerId: string | null;
    viseme: MouthViseme;
  }>({ level: 0, speakerId: null, viseme: 'rest' });

  useActiveAudioRefs();
  const ownerKeyRef = useRef(`bts_player_${Date.now()}`);
  const timersRef = useRef<number[]>([]);
  const isAutoPlayRef = useRef(isAutoPlay);
  isAutoPlayRef.current = isAutoPlay;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  // Reset when scene/confessional changes
  useEffect(() => {
    clearTimers();
    audioEngine.stopSpeech();
    setBeatIndex(0);
    setPhase('main');
    setActivePerspective(null);
    setIsPaused(false);
    setLocalExploredPersps(exploredPerspectiveIds);
    setReplayNonce((n) => n + 1);
  }, [scene?.id, confessionalDossier?.characterId, clearTimers]);

  // Subscribe to live lip-sync state
  useEffect(() => {
    const unsub = audioEngine.subscribeMouthLevel((level, viseme, speakerId) => {
      setMouthState({ level, speakerId, viseme });
    });
    return () => {
      unsub();
      clearTimers();
      audioEngine.stopSpeechIfOwner(ownerKeyRef.current);
      cutsceneMusicEngine.stopMusic();
    };
  }, [clearTimers]);

  // Sync mute state to score engine
  useEffect(() => {
    cutsceneMusicEngine.setMuted(isMuted);
  }, [isMuted]);

  const activeBeats: BtsScreenplayBeat[] = useMemo(() => {
    if (isConfessionalMode && confessionalDossier) {
      return confessionalDossier.confessionalBeats;
    }
    if (!scene) return [];
    if (phase === 'perspective' && activePerspective) {
      return activePerspective.beats;
    }
    if (phase === 'secret' && scene.secretEnding) {
      return scene.secretEnding.beats;
    }
    return scene.beats;
  }, [isConfessionalMode, confessionalDossier, scene, phase, activePerspective]);

  const currentBeat = activeBeats[beatIndex] || activeBeats[0] || null;
  const btsDialogueText = currentBeat?.text || '';
  const {
    typedChars: btsTypedChars,
    isComplete: isBtsTypeComplete,
    wasInstantCompleted: wasBtsInstantCompleted,
    completeNow: completeBtsTypeNow,
  } = useHumanTypewriter({
    text: btsDialogueText,
    identityKey: `${scene?.id || confessionalDossier?.characterId || 'bts'}::${phase}::${beatIndex}::${replayNonce}`,
    active: phase !== 'complete' && phase !== 'choose_perspective' && !isPaused && Boolean(currentBeat),
    speakerId: currentBeat?.speakerId || 'narrator',
    playTicks: true,
  });

  const activeVenueId: VenueId = useMemo(() => {
    if (currentBeat?.venueOverride) return currentBeat.venueOverride;
    if (currentBeat?.isConfessional || isConfessionalMode) return VenueId.CONFESSIONAL_ROOM;
    return scene?.venueId || VenueId.BOARDROOM_COURT;
  }, [currentBeat?.venueOverride, currentBeat?.isConfessional, isConfessionalMode, scene?.venueId]);

  const venueMeta = VENUES[activeVenueId] || VENUES[VenueId.BOARDROOM_COURT];

  const stageCastIds: CharacterId[] = useMemo(() => {
    if (currentBeat?.isConfessional || isConfessionalMode) {
      const sp = currentBeat?.speakerId || confessionalDossier?.characterId || 'amara';
      return sp === 'narrator' ? [] : [sp];
    }
    if (currentBeat?.stageCastIds && currentBeat.stageCastIds.length > 0) {
      return currentBeat.stageCastIds.slice(0, 3);
    }
    const base = (scene?.charactersPresent || []).filter((id) => id !== 'narrator').slice(0, 3);
    return base.length > 0 ? base : ['amara'];
  }, [currentBeat, isConfessionalMode, confessionalDossier?.characterId, scene?.charactersPresent]);

  const hasPerspectiveBranches = Boolean(scene?.perspectiveBranches && scene.perspectiveBranches.length > 0);
  const allPerspectivesExplored = useMemo(() => {
    if (!scene?.perspectiveBranches || scene.perspectiveBranches.length === 0) return false;
    return scene.perspectiveBranches.every((b) => localExploredPersps.includes(b.id));
  }, [scene?.perspectiveBranches, localExploredPersps]);

  const handleFinishBeatSequence = useCallback(() => {
    clearTimers();
    audioEngine.stopSpeechIfOwner(ownerKeyRef.current);

    if (isConfessionalMode && confessionalDossier) {
      onCompleteConfessional?.(confessionalDossier.characterId);
      setPhase('complete');
      return;
    }

    if (!scene) return;

    if (phase === 'main') {
      if (hasPerspectiveBranches) {
        setPhase('choose_perspective');
        return;
      }
      onCompleteScene?.(scene.id);
      setPhase('complete');
      return;
    }

    if (phase === 'perspective' && activePerspective) {
      const nextExplored = Array.from(new Set([...localExploredPersps, activePerspective.id]));
      setLocalExploredPersps(nextExplored);
      onExplorePerspective?.(scene.id, activePerspective.id);
      onCompleteScene?.(scene.id);
      if (
        scene.secretEnding &&
        scene.perspectiveBranches?.every((b) => nextExplored.includes(b.id))
      ) {
        onUnlockSecretEnding?.(scene.secretEnding.id);
      }
      setPhase('complete');
      return;
    }

    if (phase === 'secret') {
      if (scene.secretEnding) {
        onUnlockSecretEnding?.(scene.secretEnding.id);
      }
      setPhase('complete');
    }
  }, [
    clearTimers,
    isConfessionalMode,
    confessionalDossier,
    scene,
    phase,
    hasPerspectiveBranches,
    activePerspective,
    localExploredPersps,
    onCompleteConfessional,
    onCompleteScene,
    onExplorePerspective,
    onUnlockSecretEnding,
  ]);

  const handleAdvanceBeat = useCallback(() => {
    clearTimers();
    audioEngine.stopSpeechIfOwner(ownerKeyRef.current);
    if (beatIndex < activeBeats.length - 1) {
      setBeatIndex((i) => i + 1);
    } else {
      handleFinishBeatSequence();
    }
  }, [beatIndex, activeBeats.length, clearTimers, handleFinishBeatSequence]);

  const handlePrevBeat = useCallback(() => {
    clearTimers();
    audioEngine.unlockAudio();
    audioEngine.clearLineLock();
    audioEngine.stopSpeechIfOwner(ownerKeyRef.current);
    setIsPaused(false);
    if (beatIndex > 0) {
      setBeatIndex((i) => i - 1);
      setReplayNonce((n) => n + 1);
    } else {
      setReplayNonce((n) => n + 1);
    }
  }, [beatIndex, clearTimers]);

  const ensureAudioReadyForReplay = useCallback(() => {
    audioEngine.unlockAudio();
    const cur = audioEngine.getSettings();
    if (cur.isMuted || cur.voiceVolume <= 0.05) {
      audioEngine.updateSettings({
        isMuted: false,
        voiceVolume: cur.voiceVolume <= 0.05 ? 0.95 : cur.voiceVolume,
      });
    }
    cutsceneMusicEngine.setMuted(false);
    if (isMuted) {
      onToggleMute();
    }
  }, [isMuted, onToggleMute]);

  const handleReplayCurrentLine = useCallback(
    (e?: React.MouseEvent<HTMLButtonElement>) => {
      e?.stopPropagation();
      clearTimers();
      ensureAudioReadyForReplay();
      setIsPaused(false);
      if (phase === 'choose_perspective' || phase === 'complete') {
        audioEngine.clearLineLock();
        audioEngine.stopSpeech();
        setPhase('main');
        setActivePerspective(null);
        setBeatIndex(0);
        setReplayNonce((n) => n + 1);
        return;
      }
      if (currentBeat) {
        const meta = resolveCharacterMeta(currentBeat.speakerId);
        audioEngine.replayCurrentLine({
          speakerId: currentBeat.speakerId,
          text: currentBeat.text,
          voiceProfile: meta.voiceProfile,
          voiceDirection: `${currentBeat.facialExpression} — ${currentBeat.characterAction}`,
          emotion: currentBeat.emotion,
          gesture: currentBeat.gesture,
          isConfessional: Boolean(currentBeat.isConfessional || isConfessionalMode),
          ownerKey: ownerKeyRef.current,
        });
        return;
      }
      setReplayNonce((n) => n + 1);
    },
    [clearTimers, currentBeat, ensureAudioReadyForReplay, isConfessionalMode, phase]
  );

  const handleReplayWholeScene = useCallback(() => {
    clearTimers();
    ensureAudioReadyForReplay();
    audioEngine.clearLineLock();
    audioEngine.stopSpeech();
    setPhase('main');
    setActivePerspective(null);
    setBeatIndex(0);
    setIsPaused(false);
    setReplayNonce((n) => n + 1);
  }, [clearTimers, ensureAudioReadyForReplay]);

  const handleSelectPerspective = useCallback(
    (branch: BtsPerspectiveBranch) => {
      clearTimers();
      audioEngine.unlockAudio();
      audioEngine.clearLineLock();
      audioEngine.stopSpeechIfOwner(ownerKeyRef.current);
      setActivePerspective(branch);
      setBeatIndex(0);
      setPhase('perspective');
      setIsPaused(false);
      setReplayNonce((n) => n + 1);
    },
    [clearTimers]
  );

  const handlePlaySecretEnding = useCallback(() => {
    if (!scene?.secretEnding) return;
    clearTimers();
    audioEngine.unlockAudio();
    audioEngine.clearLineLock();
    audioEngine.stopSpeechIfOwner(ownerKeyRef.current);
    setBeatIndex(0);
    setPhase('secret');
    setIsPaused(false);
    setReplayNonce((n) => n + 1);
  }, [clearTimers, scene?.secretEnding]);

  const currentBeatRef = useRef(currentBeat);
  currentBeatRef.current = currentBeat;
  const activeBeatsRef = useRef(activeBeats);
  activeBeatsRef.current = activeBeats;
  const handleFinishBeatSequenceRef = useRef(handleFinishBeatSequence);
  handleFinishBeatSequenceRef.current = handleFinishBeatSequence;

  // Core voice + background score effect (strictly keyed on primitive identity so re-renders never cancel active speech)
  useEffect(() => {
    clearTimers();
    const beat = currentBeatRef.current;
    if (phase === 'choose_perspective' || phase === 'complete' || isPaused || !beat) {
      audioEngine.stopSpeechIfOwner(ownerKeyRef.current);
      return;
    }

    const rawMood: BtsMusicMood = beat.musicCue || scene?.musicMood || 'luxury';
    const moodMap: Record<BtsMusicMood, CutsceneMusicMood> = {
      luxury: 'hiphop_empire',
      emotional: 'lounge_drama',
      tension: 'boardroom_tension',
      suspense: 'night_suspense',
      triumph: 'rooftop_finale',
      hiphop_empire: 'hiphop_empire',
      boardroom_tension: 'boardroom_tension',
      lounge_drama: 'lounge_drama',
      night_suspense: 'night_suspense',
      investor_showdown: 'investor_showdown',
      rooftop_finale: 'rooftop_finale',
      silent: 'silent',
    };
    const audioSettings = audioEngine.getSettings();
    const effectiveMuted = (isMuted && audioSettings.isMuted) || audioSettings.voiceVolume <= 0.001;
    cutsceneMusicEngine.setMuted(effectiveMuted);
    cutsceneMusicEngine.startMood(moodMap[rawMood]);
    if (beat.sfxCue && !effectiveMuted) {
      cutsceneMusicEngine.playSfx(beat.sfxCue);
    }

    let cancelled = false;
    let finished = false;
    const localOwner = ownerKeyRef.current;

    const finishBeatOnce = () => {
      if (cancelled || finished) return;
      finished = true;
      clearTimers();
      if (!isAutoPlayRef.current) return;
      scheduleTimer(() => {
        if (cancelled || audioEngine.isCurrentlySpeaking()) return;
        if (beatIndex < activeBeatsRef.current.length - 1) {
          setBeatIndex((i) => i + 1);
        } else {
          handleFinishBeatSequenceRef.current();
        }
      }, UNIFIED_POST_SPEECH_PAUSE_MS);
    };

    const meta = resolveCharacterMeta(beat.speakerId);
    const minReadMs = audioEngine.getMinimumReadingDurationMs(beat.text);

    if (effectiveMuted) {
      scheduleTimer(finishBeatOnce, Math.max(2800, minReadMs));
      return () => {
        cancelled = true;
        clearTimers();
      };
    }

    const lineKey = `bts_${scene?.id || confessionalDossier?.characterId}_${phase}_${beatIndex}_${replayNonce}`;
    audioEngine.clearLineLock();
    void audioEngine.speakCharacterLine({
      speakerId: beat.speakerId,
      text: beat.text,
      voiceProfile: meta.voiceProfile,
      voiceDirection: `${beat.facialExpression} — ${beat.characterAction}`,
      emotion: beat.emotion,
      gesture: beat.gesture,
      isConfessional: Boolean(beat.isConfessional || isConfessionalMode),
      ownerKey: localOwner,
      lineLockKey: lineKey,
      forceRestart: true,
      onEnd: finishBeatOnce,
    });

    // Prefetch next line AFTER current beat speech has started so Beat 0 never competes for TTS bandwidth
    const nextBeat = activeBeatsRef.current[beatIndex + 1];
    if (nextBeat) {
      scheduleTimer(() => {
        if (cancelled) return;
        const nextMeta = resolveCharacterMeta(nextBeat.speakerId);
        audioEngine.prefetchCharacterLine({
          speakerId: nextBeat.speakerId,
          text: nextBeat.text,
          voiceProfile: nextMeta.voiceProfile,
          voiceDirection: nextBeat.facialExpression,
          emotion: nextBeat.emotion,
          gesture: nextBeat.gesture,
          isConfessional: Boolean(nextBeat.isConfessional),
        });
      }, 450);
    }

    return () => {
      cancelled = true;
      clearTimers();
      audioEngine.stopSpeechIfOwner(localOwner);
    };
  }, [
    currentBeat?.id,
    beatIndex,
    phase,
    isPaused,
    isMuted,
    replayNonce,
    scene?.id,
    scene?.musicMood,
    confessionalDossier?.characterId,
    isConfessionalMode,
    clearTimers,
    scheduleTimer,
  ]);

  if (!scene && !confessionalDossier) return null;

  const title = isConfessionalMode
    ? `${confessionalDossier!.displayName}: ${confessionalDossier!.confessionalTitle}`
    : scene!.title;
  const headerMeta = isConfessionalMode
    ? `Uncut Confessional · ${confessionalDossier!.confessionalSeasonRef}`
    : `${scene!.code} · ${scene!.timelineRelation} S${String(scene!.seasonNumber).padStart(2, '0')}${
        scene!.episodeNumber ? ` E${String(scene!.episodeNumber).padStart(2, '0')}` : ''
      } · ${scene!.canonStatus}`;

  const activeRevelation =
    phase === 'perspective' && activePerspective
      ? activePerspective.endingRevelation
      : phase === 'secret' && scene?.secretEnding
        ? scene.secretEnding.endingRevelation
        : isConfessionalMode
          ? confessionalDossier!.confessionalEndingRevelation
          : scene!.endingRevelation;

  const slotList: StageSlot[] =
    stageCastIds.length === 1
      ? ['solo']
      : stageCastIds.length === 2
        ? ['left', 'right']
        : ['left', 'center', 'right'];

  const speakerIdx = currentBeat ? stageCastIds.indexOf(currentBeat.speakerId) : -1;
  const activeSpeakerSlot: StageSlot | null = speakerIdx >= 0 ? slotList[speakerIdx] : null;
  const cameraClass = currentBeat ? CAMERA_TRANSFORM[currentBeat.cameraPreset] : CAMERA_TRANSFORM.wide;

  return (
    <div className="fixed inset-0 z-[130] bg-[#07060b] text-white flex flex-col overflow-hidden">
      {/* Top Broadcast Documentary Control Bar */}
      <header className="relative z-40 flex items-center justify-between gap-4 px-4 sm:px-6 py-3 bg-[#09080f]/95 border-b border-white/10 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              clearTimers();
              audioEngine.stopSpeech();
              cutsceneMusicEngine.stopMusic();
              onClose();
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Vault</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-white truncate">{title}</h2>
            <p className="text-[11px] text-amber-300/90 truncate">{headerMeta}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleReplayWholeScene();
            }}
            title="Replay Scene from Beginning"
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-xs font-bold text-amber-100 flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>
          <button
            type="button"
            onClick={() => setShowScreenplay((v) => !v)}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              showScreenplay
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{showScreenplay ? 'Hide Screenplay' : 'Screenplay'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleSubtitles}
            title="Toggle Subtitles"
            className={`min-h-[40px] min-w-[40px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer ${
              subtitlesEnabled
                ? 'bg-white/10 border-white/20 text-white'
                : 'bg-white/5 border-white/10 text-slate-400'
            }`}
          >
            <Subtitles className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            className="min-h-[40px] min-w-[40px] px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
          </button>
          <button
            type="button"
            onClick={() => {
              clearTimers();
              audioEngine.stopSpeech();
              cutsceneMusicEngine.stopMusic();
              onClose();
            }}
            aria-label="Close Behind The Scenes Player"
            className="min-h-[40px] min-w-[40px] rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Split Stage + Optional Live Screenplay Inspector */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        {/* Cinematic Stage Viewport */}
        <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-black">
          {/* HD Venue Environment Layer */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <img
              src={venueMeta.backgroundUrl}
              alt={venueMeta.name}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-700 ease-out ${cameraClass}`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07060b] via-[#07060b]/25 to-[#07060b]/70" />
          </div>

          {/* Documentary Location & Time Stamp Bar */}
          <div className="relative z-20 px-4 sm:px-8 pt-4 flex items-center justify-between gap-4 text-xs text-slate-300">
            <div className="min-w-0 truncate">
              <span className="font-semibold text-white">
                {isConfessionalMode ? 'CONFESSIONAL STUDIO — PRIVATE INTERVIEW' : scene!.sceneLocation}
              </span>
              <span className="mx-2 text-slate-500">·</span>
              <span className="text-slate-300">
                {isConfessionalMode ? confessionalDossier!.confessionalSeasonRef : scene!.timeOfDay}
              </span>
            </div>
            {phase !== 'complete' && phase !== 'choose_perspective' && (
              <div className="font-mono tabular-nums text-xs text-slate-300 whitespace-nowrap shrink-0">
                {phase === 'perspective' && activePerspective ? `${activePerspective.characterName} · ` : ''}
                {phase === 'secret' ? 'Secret Tape · ' : ''}
                Beat {beatIndex + 1} / {activeBeats.length}
              </div>
            )}
          </div>

          {/* Grounded 3D Animated Characters Stage */}
          {phase !== 'complete' && phase !== 'choose_perspective' && (
            <div
              className={`relative z-10 flex-1 min-h-0 w-full flex items-end justify-center px-4 sm:px-10 pt-4 pb-1 overflow-x-clip overflow-y-visible transition-transform duration-700 ease-out ${cameraClass}`}
            >
              <div
                className={`w-full flex items-end justify-evenly overflow-visible ${
                  stageCastIds.length === 1
                    ? 'h-full max-w-[clamp(220px,54vw,390px)] justify-center'
                    : stageCastIds.length === 2
                      ? 'h-[min(100%,56dvh)] sm:h-full max-w-[clamp(320px,84vw,760px)] gap-3 sm:gap-8'
                      : 'h-[min(100%,48dvh)] sm:h-full max-w-[clamp(320px,90vw,940px)] gap-1.5 sm:gap-4'
                }`}
              >
                {stageCastIds.map((cid, idx) => {
                  const slot = slotList[idx] || 'center';
                  const isFocus = currentBeat?.speakerId === cid;
                  const isTalkingAudio =
                    mouthState.speakerId === cid ||
                    (cid === 'amara' && mouthState.speakerId === 'nylah');
                  const meta = resolveCharacterMeta(cid);
                  const motionClass =
                    isFocus && currentBeat?.actorMotion ? MOTION_ANIM_CLASS[currentBeat.actorMotion] : '';

                  return (
                    <div
                      key={`${cid}-${idx}`}
                      className={`h-full flex-1 min-w-0 flex items-end justify-center overflow-visible transition-all duration-500 ${motionClass}`}
                    >
                      <AnimatedCastCharacter
                        characterId={cid}
                        rigIdOverride={cid === 'luna' ? 'luna' : undefined}
                        portraitUrlOverride={meta.spriteUrl}
                        stageSlot={slot}
                        activeSpeakerSlot={activeSpeakerSlot}
                        targetSlot={
                          currentBeat?.isConfessional || currentBeat?.targetCharacterId === 'player'
                            ? 'solo'
                            : isFocus
                              ? slot === 'left'
                                ? 'right'
                                : 'left'
                              : activeSpeakerSlot
                        }
                        isFocusSpeaker={isFocus}
                        isActivelySpeakingAudio={isTalkingAudio}
                        mouthLevel={isTalkingAudio ? mouthState.level : 0}
                        mouthViseme={isTalkingAudio ? mouthState.viseme : 'rest'}
                        emotion={isFocus && currentBeat ? currentBeat.emotion : 'confident'}
                        speakerEmotion={currentBeat?.emotion || 'confident'}
                        isDirectListener={!isFocus && currentBeat?.targetCharacterId === cid}
                        gesture={isFocus && currentBeat ? currentBeat.gesture : 'idle'}
                        isConfessional={Boolean(currentBeat?.isConfessional || isConfessionalMode)}
                        venueId={activeVenueId}
                        venueAccentHex={meta.accentHex}
                        isSceneActive={!isPaused}
                        onReplayVoice={handleReplayCurrentLine}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Interactive Perspective Choice Overlay */}
          {phase === 'choose_perspective' && scene?.perspectiveBranches && (
            <div className="relative z-30 flex-1 min-h-0 flex items-center justify-center p-4 sm:p-8 overflow-y-auto">
              <div className="w-full max-w-3xl bg-[#0e0c16]/95 border border-white/15 rounded-2xl p-6 sm:p-8 space-y-6 backdrop-blur-md">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-amber-300">Interactive Perspective Split</p>
                  <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    Whose side of the story do you want to see?
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Exploring perspectives never alters your main game save. Watch both sides to unlock the hidden archive tape.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {scene.perspectiveBranches.map((branch) => {
                    const watched = localExploredPersps.includes(branch.id);
                    return (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => handleSelectPerspective(branch)}
                        className="text-left p-5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/15 hover:border-amber-400/60 transition-all space-y-2 cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-xs text-amber-300 font-semibold">
                          <span>{branch.characterName}</span>
                          <span>{watched ? 'Watched · Replay' : 'Play Perspective'}</span>
                        </div>
                        <div className="text-base font-bold text-white">{branch.label}</div>
                        <p className="text-xs text-slate-300 leading-relaxed">{branch.summary}</p>
                      </button>
                    );
                  })}
                </div>

                {scene.secretEnding && allPerspectivesExplored && (
                  <button
                    type="button"
                    onClick={handlePlaySecretEnding}
                    className="w-full py-3.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#09080f] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Play Unlocked Secret Tape: {scene.secretEnding.title}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Scene Completion & Ending Revelation Card */}
          {phase === 'complete' && (
            <div className="relative z-30 flex-1 min-h-0 flex items-center justify-center p-4 sm:p-8 overflow-y-auto">
              <div className="w-full max-w-2xl bg-[#0e0c16]/95 border border-white/15 rounded-2xl p-6 sm:p-8 space-y-6 backdrop-blur-md">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-amber-300">Ending Revelation · Vault Record Logged</p>
                  <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{title}</h3>
                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed pt-1">
                    {activeRevelation}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10 text-xs text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-amber-300 font-semibold flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5" />
                    Vault Key Progress Saved
                  </span>
                  <span>·</span>
                  <span>Main storyline &amp; progress completely preserved</span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleReplayWholeScene}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Replay Full Scene</span>
                  </button>

                  {scene?.perspectiveBranches && scene.perspectiveBranches.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPhase('choose_perspective')}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#ec4899]/20 hover:bg-[#ec4899]/30 border border-[#ec4899]/50 text-white font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Clapperboard className="w-4 h-4 text-[#f472b6]" />
                      <span>Switch Perspective</span>
                    </button>
                  )}

                  {scene?.secretEnding && allPerspectivesExplored && (
                    <button
                      type="button"
                      onClick={handlePlaySecretEnding}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#09080f] font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Watch Secret Tape</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-bold text-sm ml-auto transition-colors cursor-pointer"
                  >
                    Return to Vault
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Cinema Dialogue & Transport Controls */}
          {phase !== 'complete' && phase !== 'choose_perspective' && currentBeat && (
            <div className="relative z-30 px-3 sm:px-8 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
              <div
                onClick={() => {
                  if (!isBtsTypeComplete) {
                    completeBtsTypeNow();
                    return;
                  }
                  handleAdvanceBeat();
                }}
                className="b2b-dialogue-box max-w-4xl mx-auto rounded-2xl p-4 sm:p-5 space-y-3 cursor-pointer"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D4AF37]/40">
                  <div className="flex items-center gap-2 text-xs min-w-0">
                    <span className="b2b-speaker-badge inline-flex items-center px-2.5 py-0.5 rounded-md font-black text-xs sm:text-sm uppercase tracking-wide shrink-0">
                      {currentBeat.speakerDisplayName}
                    </span>
                    <span className="text-[#E9D5FF]/50">·</span>
                    <span className="text-[#E9D5FF] font-bold truncate">{currentBeat.facialExpression}</span>
                  </div>
                  <div className="relative z-50 pointer-events-auto flex items-center gap-2 text-xs shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleReplayCurrentLine(e);
                      }}
                      className="relative z-50 pointer-events-auto min-h-[36px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-[#D4AF37]/45 text-[#F8F4FF] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Replay Line</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsPaused((p) => !p);
                      }}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-[#D4AF37]/45 text-[#F8F4FF] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                      <span>{isPaused ? 'Resume' : 'Pause'}</span>
                    </button>
                  </div>
                </div>

                {subtitlesEnabled ? (
                  <p className="text-sm sm:text-base leading-relaxed">
                    <AnimatedDialogueText
                      text={btsDialogueText}
                      typedChars={btsTypedChars}
                      wasInstantCompleted={wasBtsInstantCompleted}
                    />
                  </p>
                ) : (
                  <p className="text-xs italic text-[#E9D5FF]/85 font-semibold">
                    Subtitles hidden — listening to cast performance.
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#D4AF37]/30">
                  <p className="text-[11px] font-semibold text-[#E9D5FF]/85 truncate max-w-md">
                    {currentBeat.cameraDirection}
                  </p>

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-2 ml-auto shrink-0"
                  >
                    <button
                      type="button"
                      onClick={handlePrevBeat}
                      disabled={beatIndex === 0}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 border border-[#D4AF37]/45 text-xs font-bold text-[#F8F4FF] flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Prev</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleReplayWholeScene}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-[#D4AF37]/45 text-xs font-bold text-[#F8F4FF] transition-colors cursor-pointer"
                    >
                      Restart
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!isBtsTypeComplete) {
                          completeBtsTypeNow();
                          return;
                        }
                        handleAdvanceBeat();
                      }}
                      className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#ec4899] hover:bg-[#db2777] text-xs font-bold text-white flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>
                        {beatIndex < activeBeats.length - 1
                          ? 'Next Line'
                          : phase === 'main' && hasPerspectiveBranches
                            ? 'Choose Perspective'
                            : 'Finish Scene'}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Toggleable Professional Screenplay Inspector Sidebar */}
        {showScreenplay && (
          <aside className="w-full sm:w-[380px] lg:w-[420px] shrink-0 bg-[#0d0c14] border-l border-white/10 overflow-y-auto p-5 space-y-5 z-40">
            <div className="space-y-1 pb-4 border-b border-white/10">
              <p className="text-xs font-semibold text-amber-300">Production Screenplay</p>
              <h3 className="text-lg font-bold text-white">{title}</h3>
              {scene && (
                <p className="text-xs text-slate-400 leading-relaxed">{scene.canonBoundaryNote}</p>
              )}
            </div>

            <dl className="space-y-3 text-xs">
              <div>
                <dt className="text-slate-400 font-semibold">SCENE LOCATION</dt>
                <dd className="text-slate-100 mt-0.5">
                  {isConfessionalMode ? 'CONFESSIONAL STUDIO — PRIVATE INTERVIEW' : scene!.sceneLocation}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400 font-semibold">TIME OF DAY</dt>
                <dd className="text-slate-100 mt-0.5">
                  {isConfessionalMode ? confessionalDossier!.confessionalSeasonRef : scene!.timeOfDay}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400 font-semibold">CHARACTERS PRESENT</dt>
                <dd className="text-slate-100 mt-0.5">
                  {(isConfessionalMode
                    ? [confessionalDossier!.displayName]
                    : scene!.charactersPresent.map((id) => resolveCharacterMeta(id).displayName)
                  ).join(', ')}
                </dd>
              </div>
              {currentBeat && (
                <>
                  <div className="pt-3 border-t border-white/10">
                    <dt className="text-amber-300 font-semibold">CAMERA DIRECTIONS</dt>
                    <dd className="text-slate-100 mt-0.5">{currentBeat.cameraDirection}</dd>
                  </div>
                  <div>
                    <dt className="text-amber-300 font-semibold">CHARACTER ACTIONS</dt>
                    <dd className="text-slate-100 mt-0.5">{currentBeat.characterAction}</dd>
                  </div>
                  <div>
                    <dt className="text-amber-300 font-semibold">FACIAL EXPRESSIONS</dt>
                    <dd className="text-slate-100 mt-0.5">{currentBeat.facialExpression}</dd>
                  </div>
                  <div>
                    <dt className="text-amber-300 font-semibold">DIALOGUE</dt>
                    <dd className="text-white mt-0.5 leading-relaxed">
                      {currentBeat.speakerDisplayName}: “{currentBeat.text}”
                    </dd>
                  </div>
                </>
              )}
              <div className="pt-3 border-t border-white/10">
                <dt className="text-slate-400 font-semibold">BACKGROUND SOUND</dt>
                <dd className="text-slate-200 mt-0.5">
                  {currentBeat?.backgroundSound || scene?.backgroundSound || 'Quiet confessional studio ambience.'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400 font-semibold">MUSIC</dt>
                <dd className="text-slate-200 mt-0.5">
                  {scene?.musicScore || 'Intimate documentary piano & warm low strings.'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400 font-semibold">SCENE TRANSITIONS</dt>
                <dd className="text-slate-200 mt-0.5">
                  {currentBeat?.sceneTransition || scene?.sceneTransitions || 'HARD CUT -> FADE TO BLACK'}
                </dd>
              </div>
              <div className="pt-3 border-t border-white/10">
                <dt className="text-rose-300 font-semibold">ENDING REVELATION</dt>
                <dd className="text-slate-200 mt-0.5 leading-relaxed">
                  {phase === 'complete'
                    ? activeRevelation
                    : 'Finish watching this scene to reveal the vault twist.'}
                </dd>
              </div>
            </dl>
          </aside>
        )}
      </div>
    </div>
  );
};
