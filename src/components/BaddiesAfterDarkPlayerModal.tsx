import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AFTER_DARK_CATEGORY_META,
  AfterDarkBeat,
  AfterDarkChoiceOption,
  AfterDarkProgram,
  resolveProgramBeatsForPlayerBranch,
} from '../data/baddiesAfterDarkData';
import {
  CUTSCENE_CAST_META,
  CutsceneStageActor,
} from '../data/cinematicCutscenesData';
import { audioEngine, MouthViseme } from '../services/audioAndVoice';
import { getRiggedCharacterAsset } from '../services/characterRigEngine';
import { cutsceneMusicEngine } from '../services/cutsceneMusicEngine';
import { CharacterId } from '../types/game';
import { UNIFIED_POST_SPEECH_PAUSE_MS, useActiveAudioRefs } from '../utils/dialoguePlaybackGate';
import { AnimatedCastCharacter } from './AnimatedCastCharacter';

interface BaddiesAfterDarkPlayerModalProps {
  isOpen: boolean;
  program: AfterDarkProgram | null;
  initialBeatIndex?: number;
  savedCutscene3Choice?: string | null;
  nextProgram?: AfterDarkProgram | null;
  subtitlesEnabled: boolean;
  isMuted: boolean;
  onToggleSubtitles: () => void;
  onToggleMute: () => void;
  onSaveProgress: (programId: string, beatIndex: number) => void;
  onRecordViewerChoice: (programId: string, optionId: string) => void;
  onComplete: (programId: string) => void;
  onPlayNextProgram?: (program: AfterDarkProgram) => void;
  onClose: () => void;
}

export const BaddiesAfterDarkPlayerModal: React.FC<BaddiesAfterDarkPlayerModalProps> = ({
  isOpen,
  program,
  initialBeatIndex = 0,
  savedCutscene3Choice,
  nextProgram,
  subtitlesEnabled,
  isMuted,
  onToggleSubtitles,
  onToggleMute,
  onSaveProgress,
  onRecordViewerChoice,
  onComplete,
  onPlayNextProgram,
  onClose,
}) => {
  const [phase, setPhase] = useState<'intro' | 'playing' | 'finished'>('intro');
  const [beatIndex, setBeatIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [awaitingChoice, setAwaitingChoice] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<AfterDarkChoiceOption | null>(null);
  const [replayNonce, setReplayNonce] = useState(0);
  const [mouthState, setMouthState] = useState<{
    level: number;
    viseme: MouthViseme;
    speakerId: CharacterId | null;
  }>({ level: 0, viseme: 'rest', speakerId: null });

  useActiveAudioRefs();
  const ownerKeyRef = useRef(`after_dark_tv_${Date.now()}`);
  const timersRef = useRef<number[]>([]);
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const beatIndexRef = useRef(beatIndex);
  beatIndexRef.current = beatIndex;
  const initialBeatIndexRef = useRef(initialBeatIndex);
  initialBeatIndexRef.current = initialBeatIndex;
  const programRef = useRef(program);
  programRef.current = program;
  const onSaveProgressRef = useRef(onSaveProgress);
  onSaveProgressRef.current = onSaveProgress;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const selectedChoiceRef = useRef(selectedChoice);
  selectedChoiceRef.current = selectedChoice;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const baseBeats: AfterDarkBeat[] = useMemo(() => {
    if (!program) return [];
    return resolveProgramBeatsForPlayerBranch(program, savedCutscene3Choice);
  }, [program, savedCutscene3Choice]);

  const effectiveBeats: AfterDarkBeat[] = useMemo(() => {
    if (!baseBeats.length) return [];
    if (!selectedChoice || !selectedChoice.reactionBeats?.length) return baseBeats;
    const choiceIdx = baseBeats.findIndex((b) => Boolean(b.choicePrompt));
    if (choiceIdx < 0) return baseBeats;
    return [
      ...baseBeats.slice(0, choiceIdx + 1),
      ...selectedChoice.reactionBeats,
      ...baseBeats.slice(choiceIdx + 1),
    ];
  }, [baseBeats, selectedChoice]);

  const currentBeat = effectiveBeats[beatIndex] || null;
  const currentBeatRef = useRef(currentBeat);
  currentBeatRef.current = currentBeat;
  const effectiveBeatsLenRef = useRef(effectiveBeats.length);
  effectiveBeatsLenRef.current = effectiveBeats.length;

  // Reset cleanly ONLY when opening or switching to a different program (never when saving beat progress!)
  useEffect(() => {
    const activeProgram = programRef.current;
    if (!isOpen || !activeProgram) return;
    clearTimers();
    audioEngine.stopSpeechIfOwner(ownerKeyRef.current);
    cutsceneMusicEngine.unlock();
    cutsceneMusicEngine.setMuted(isMuted);

    const safeStart = Math.max(
      0,
      Math.min(initialBeatIndexRef.current, Math.max(0, baseBeats.length - 1))
    );
    setSelectedChoice(null);
    setAwaitingChoice(false);
    setIsPaused(false);
    setBeatIndex(safeStart);
    // If resuming mid-episode, skip the cold-open bumper straight to the saved beat
    setPhase(safeStart > 0 ? 'playing' : 'intro');
    setReplayNonce((n) => n + 1);

    // Preload character rigs used in this broadcast
    activeProgram.featuredCast.forEach((key) => {
      const meta = CUTSCENE_CAST_META[key];
      if (meta?.spriteUrl) {
        void getRiggedCharacterAsset(meta.rigCharacterId, meta.spriteUrl, null);
      }
    });

    return () => {
      clearTimers();
      audioEngine.stopSpeechIfOwner(ownerKeyRef.current);
      cutsceneMusicEngine.fadeOutAndStop(300);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, program?.id]);

  useEffect(() => {
    cutsceneMusicEngine.setMuted(isMuted);
  }, [isMuted]);

  // 60fps Lip-Sync bridge
  useEffect(() => {
    if (!isOpen) return undefined;
    const unsubscribe = audioEngine.subscribeMouthLevel((level, viseme, speakerId) => {
      setMouthState({ level, viseme, speakerId });
      cutsceneMusicEngine.setDialogueDucking(level > 0.04);
    });
    return () => unsubscribe();
  }, [isOpen]);

  // Phase 1: Broadcast Cold-Open Intro Bumper with Strict End-of-Speech Locking
  useEffect(() => {
    const activeProgram = programRef.current;
    if (!isOpen || !activeProgram || phase !== 'intro') return undefined;
    clearTimers();
    let cancelled = false;
    let settled = false;
    const localOwner = ownerKeyRef.current;

    cutsceneMusicEngine.unlock();
    cutsceneMusicEngine.startMood('hiphop_empire');
    cutsceneMusicEngine.playSfx('bass_drop');

    const narratorMeta = CUTSCENE_CAST_META.narrator;
    const finishIntro = () => {
      if (cancelled || settled) return;
      settled = true;
      setPhase('playing');
    };

    const audioSettings = audioEngine.getSettings();
    const effectiveMuted =
      (isMuted && audioSettings.isMuted) || audioSettings.voiceVolume <= 0.001;
    const minReadMs = Math.max(2800, audioEngine.getMinimumReadingDurationMs(activeProgram.voiceoverIntro));

    if (effectiveMuted || !narratorMeta) {
      const mutedTimer = window.setTimeout(finishIntro, minReadMs);
      timersRef.current.push(mutedTimer);
    } else {
      const startedAt = performance.now();
      let silentChecks = 0;

      const schedulePostIntroAdvance = () => {
        if (cancelled || settled) return;
        const pauseT = window.setTimeout(() => {
          if (cancelled || settled || audioEngine.isCurrentlySpeaking()) return;
          finishIntro();
        }, UNIFIED_POST_SPEECH_PAUSE_MS);
        timersRef.current.push(pauseT);
      };

      // Non-destructive silent-only recovery poll: NEVER cuts off active narrator speech
      const pollSilentRecovery = () => {
        if (cancelled || settled) return;
        if (audioEngine.isCurrentlySpeaking() || audioEngine.hasPendingBlockedTurn()) {
          silentChecks = 0;
          timersRef.current.push(window.setTimeout(pollSilentRecovery, 1500));
          return;
        }
        const elapsed = performance.now() - startedAt;
        if (elapsed < minReadMs) {
          silentChecks = 0;
          timersRef.current.push(
            window.setTimeout(pollSilentRecovery, Math.max(800, Math.ceil(minReadMs - elapsed) + 400))
          );
          return;
        }
        silentChecks += 1;
        if (silentChecks >= 3) {
          schedulePostIntroAdvance();
        } else {
          timersRef.current.push(window.setTimeout(pollSilentRecovery, 1400));
        }
      };
      timersRef.current.push(window.setTimeout(pollSilentRecovery, Math.max(8000, minReadMs + 4500)));

      cutsceneMusicEngine.setDialogueDucking(true);
      void audioEngine.speakCharacterLine({
        speakerId: narratorMeta.rigCharacterId,
        text: activeProgram.voiceoverIntro,
        voiceProfile: narratorMeta.voiceProfile,
        voiceDirection: 'Premium reality-TV broadcast voiceover announcer introducing Baddies After Dark',
        ownerKey: localOwner,
        lineLockKey: `${activeProgram.id}_intro_${replayNonce}`,
        forceRestart: true,
        onEnd: () => {
          cutsceneMusicEngine.setDialogueDucking(false);
          schedulePostIntroAdvance();
        },
      });
    }

    return () => {
      cancelled = true;
      clearTimers();
      audioEngine.stopSpeechIfOwner(localOwner);
    };
  }, [isOpen, program?.id, phase, isMuted, replayNonce, clearTimers]);

  const advanceToNextBeat = useCallback(() => {
    const activeProgram = programRef.current;
    if (!activeProgram) return;
    clearTimers();
    audioEngine.stopSpeechIfOwner(ownerKeyRef.current);

    const nextIdx = beatIndexRef.current + 1;
    if (nextIdx >= effectiveBeatsLenRef.current) {
      setPhase('finished');
      onCompleteRef.current(activeProgram.id);
      cutsceneMusicEngine.startMood('rooftop_finale');
      return;
    }
    setBeatIndex(nextIdx);
    onSaveProgressRef.current(activeProgram.id, nextIdx);
  }, [clearTimers]);

  const advanceToNextBeatRef = useRef(advanceToNextBeat);
  advanceToNextBeatRef.current = advanceToNextBeat;

  // Phase 2: Voiced Beat Playback — Strictly Locked on Audio `onEnd` + Clean 300ms-500ms Post-Line Pause
  useEffect(() => {
    const activeProgram = programRef.current;
    const beat = currentBeatRef.current;
    if (!isOpen || !activeProgram || phase !== 'playing' || !beat || isPaused || awaitingChoice) {
      return undefined;
    }

    clearTimers();
    let cancelled = false;
    const localOwner = ownerKeyRef.current;
    onSaveProgressRef.current(activeProgram.id, beatIndex);

    cutsceneMusicEngine.startMood(beat.musicMood || 'lounge_drama');
    if (beat.sfxCue) {
      cutsceneMusicEngine.playSfx(beat.sfxCue);
    }

    const speakerMeta = CUTSCENE_CAST_META[beat.speakerKey];
    const hasChoice = Boolean(beat.choicePrompt && !selectedChoiceRef.current);
    const postSpeechPauseMs = Math.max(
      300,
      Math.min(500, beat.pauseAfterMs ?? UNIFIED_POST_SPEECH_PAUSE_MS)
    );

    const handleBeatDone = () => {
      if (cancelled || isPausedRef.current) return;
      cutsceneMusicEngine.setDialogueDucking(false);
      if (hasChoice) {
        setAwaitingChoice(true);
        return;
      }
      const pauseTimer = window.setTimeout(() => {
        if (!cancelled && !isPausedRef.current && !audioEngine.isCurrentlySpeaking()) {
          advanceToNextBeatRef.current();
        }
      }, postSpeechPauseMs);
      timersRef.current.push(pauseTimer);
    };

    const minReadMs = Math.max(2400, audioEngine.getMinimumReadingDurationMs(beat.text));
    const audioSettings = audioEngine.getSettings();
    const effectiveMuted =
      (isMuted && audioSettings.isMuted) || audioSettings.voiceVolume <= 0.001;

    if (!speakerMeta || effectiveMuted) {
      const t = window.setTimeout(handleBeatDone, minReadMs);
      timersRef.current.push(t);
    } else {
      const startedAt = performance.now();
      let settled = false;
      let silentChecks = 0;

      const settleOnce = (fromAudioOnEnd = true) => {
        if (settled || cancelled) return;
        settled = true;
        const elapsed = performance.now() - startedAt;
        if (!fromAudioOnEnd || elapsed < Math.min(900, minReadMs)) {
          const pad = window.setTimeout(
            handleBeatDone,
            Math.max(postSpeechPauseMs, Math.ceil(minReadMs - elapsed))
          );
          timersRef.current.push(pad);
        } else {
          handleBeatDone();
        }
      };

      // Silent-only recovery poll: NEVER fires while speech is actively playing or waiting on audio unlock
      const pollSilentRecovery = () => {
        if (cancelled || settled || isPausedRef.current) return;
        if (audioEngine.isCurrentlySpeaking() || audioEngine.hasPendingBlockedTurn()) {
          silentChecks = 0;
          timersRef.current.push(window.setTimeout(pollSilentRecovery, 1500));
          return;
        }
        const elapsed = performance.now() - startedAt;
        if (elapsed < minReadMs) {
          silentChecks = 0;
          timersRef.current.push(
            window.setTimeout(pollSilentRecovery, Math.max(800, Math.ceil(minReadMs - elapsed) + 400))
          );
          return;
        }
        silentChecks += 1;
        if (silentChecks >= 3) {
          settleOnce(false);
        } else {
          timersRef.current.push(window.setTimeout(pollSilentRecovery, 1400));
        }
      };
      timersRef.current.push(window.setTimeout(pollSilentRecovery, Math.max(8000, minReadMs + 4500)));

      cutsceneMusicEngine.setDialogueDucking(true);
      void audioEngine.speakCharacterLine({
        speakerId: speakerMeta.rigCharacterId,
        text: beat.text,
        voiceProfile: speakerMeta.voiceProfile,
        voiceDirection:
          beat.stageDirection ||
          `${speakerMeta.displayName} speaking on Baddies After Dark: ${activeProgram.title}`,
        ownerKey: localOwner,
        lineLockKey: `${activeProgram.id}_${beat.id}_${replayNonce}`,
        forceRestart: true,
        onEnd: () => settleOnce(true),
      });
    }

    return () => {
      cancelled = true;
      clearTimers();
    };
  }, [
    isOpen,
    program?.id,
    phase,
    currentBeat?.id,
    beatIndex,
    isPaused,
    awaitingChoice,
    isMuted,
    replayNonce,
    clearTimers,
  ]);

  const handleTogglePause = () => {
    if (!program) return;
    if (isPaused) {
      setIsPaused(false);
      setReplayNonce((n) => n + 1);
    } else {
      clearTimers();
      audioEngine.stopSpeech();
      cutsceneMusicEngine.setDialogueDucking(false);
      onSaveProgress(program.id, beatIndex);
      setIsPaused(true);
    }
  };

  const handleReplayLine = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.stopPropagation();
    clearTimers();
    const cur = audioEngine.getSettings();
    if (cur.isMuted || cur.voiceVolume <= 0.05) {
      audioEngine.updateSettings({
        isMuted: false,
        voiceVolume: cur.voiceVolume <= 0.05 ? 1.0 : cur.voiceVolume,
      });
    }
    setIsPaused(false);
    setAwaitingChoice(false);

    if (program && phase === 'intro') {
      cutsceneMusicEngine.setDialogueDucking(true);
      audioEngine.replayCurrentLine({
        speakerId: 'narrator',
        text: program.voiceoverIntro,
        voiceProfile: CUTSCENE_CAST_META.narrator.voiceProfile,
        voiceDirection: `Late-night television announcer introducing ${program.title}`,
        ownerKey: ownerKeyRef.current,
      });
      return;
    }

    const activeBeat = currentBeat || effectiveBeats[effectiveBeats.length - 1];
    if (program && activeBeat && activeBeat.text.trim()) {
      const speakerMeta =
        CUTSCENE_CAST_META[activeBeat.speakerKey] || CUTSCENE_CAST_META.narrator;
      cutsceneMusicEngine.setDialogueDucking(true);
      audioEngine.replayCurrentLine({
        speakerId: speakerMeta.rigCharacterId,
        text: activeBeat.text,
        voiceProfile: speakerMeta.voiceProfile,
        voiceDirection:
          activeBeat.stageDirection ||
          `${speakerMeta.displayName} speaking on Baddies After Dark: ${program.title}`,
        ownerKey: ownerKeyRef.current,
      });
      return;
    }

    setReplayNonce((n) => n + 1);
  };

  const handleRestartProgram = () => {
    if (!program) return;
    audioEngine.unlockAudio();
    clearTimers();
    audioEngine.stopSpeech();
    setSelectedChoice(null);
    setAwaitingChoice(false);
    setIsPaused(false);
    setBeatIndex(0);
    onSaveProgress(program.id, 0);
    setPhase('intro');
    setReplayNonce((n) => n + 1);
  };

  const handleSafeClose = () => {
    clearTimers();
    audioEngine.stopSpeech();
    cutsceneMusicEngine.fadeOutAndStop(300);
    if (program && phase === 'playing') {
      onSaveProgress(program.id, beatIndex);
    }
    onClose();
  };

  if (!isOpen || !program) return null;

  const categoryMeta = AFTER_DARK_CATEGORY_META[program.categoryId];
  const speakerMeta = currentBeat ? CUTSCENE_CAST_META[currentBeat.speakerKey] : null;
  const progressPct =
    effectiveBeats.length > 0
      ? Math.round(((beatIndex + (phase === 'finished' ? 1 : 0)) / effectiveBeats.length) * 100)
      : 0;

  const getActorStyle = (actor: CutsceneStageActor, count: number): React.CSSProperties => {
    const leftPct = 50 + actor.slotX * (count >= 4 ? 38 : 34);
    const scale = actor.scale ?? 1;
    const bottomPct = 2 + (actor.groundOffsetPct ?? 0);
    return {
      left: `${Math.max(12, Math.min(88, leftPct))}%`,
      bottom: `${bottomPct}%`,
      transform: `translateX(-50%) scale(${scale})`,
      zIndex: currentBeat?.speakerKey === actor.speakerKey ? 28 : 16,
    };
  };

  return (
    <div
      className="fixed inset-0 z-[96] bg-[#050309] flex flex-col overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Baddies After Dark Player: ${program.title}`}
      onPointerDown={() => audioEngine.unlockAudio()}
    >
      {/* Top Broadcast Letterbox Bar */}
      <div className="relative z-40 h-14 px-4 sm:px-6 bg-black/95 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
        <div className="min-w-0 flex items-center gap-3">
          <span className="text-xs font-display font-black tracking-[0.18em] text-[#f472b6] whitespace-nowrap shrink-0">
            BADDIES AFTER DARK
          </span>
          <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-xs font-semibold text-white truncate hidden sm:inline">
            {program.code} — {program.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSubtitles}
            title={subtitlesEnabled ? 'Hide Subtitles' : 'Show Subtitles'}
            className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              subtitlesEnabled
                ? 'bg-white/10 border-amber-400/50 text-amber-200'
                : 'bg-white/5 border-white/15 text-slate-400 hover:text-white'
            }`}
          >
            <Subtitles className="w-3.5 h-3.5" />
            <span className="hidden md:inline">CC</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            className="min-h-[36px] px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 flex items-center gap-1.5 transition-colors"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-300" />}
          </button>

          <button
            type="button"
            onClick={handleSafeClose}
            className="min-h-[36px] px-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {/* Main Broadcast Stage */}
      <div className="relative flex-1 overflow-hidden bg-[#07040e]">
        {/* Custom After Dark Studio / Penthouse / Reunion Backdrop */}
        <img
          src={program.backdropUrl}
          alt={program.locationLabel}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-80 scale-[1.03] transition-transform duration-1000"
        />

        {/* Moody Late-Night Magenta / Violet / Gold Rim-Lighting Scrim */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(236,72,153,0.18), transparent 45%), radial-gradient(circle at 82% 22%, rgba(139,92,246,0.22), transparent 48%), linear-gradient(180deg, rgba(5,3,9,0.55) 0%, rgba(5,3,9,0.28) 45%, rgba(5,3,9,0.92) 100%)',
          }}
        />

        {/* Broadcast Location Watermark (Clean Unboxed Editorial Metadata) */}
        <div className="absolute top-4 left-4 sm:left-6 z-20 flex items-center gap-2 text-[11px] font-mono tracking-wider text-slate-200/90 drop-shadow">
          <span>{categoryMeta.shortLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{program.locationLabel}</span>
        </div>

        {/* PHASE 1: Cold-Open Network Intro Bumper */}
        {phase === 'intro' && (
          <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex items-center justify-center p-6">
            <div className="max-w-2xl w-full text-center space-y-5">
              <p className="text-xs font-mono tracking-[0.26em] uppercase text-amber-300">
                {program.isFlagshipPremiere
                  ? 'FRIDAY PREMIERE NIGHT · BADDIES AFTER DARK'
                  : `${categoryMeta.broadcastDayLabel.toUpperCase()} · BADDIES AFTER DARK`}
              </p>
              <h2 className="text-3xl sm:text-5xl font-display font-black tracking-tight text-white [text-wrap:balance]">
                {program.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-200 max-w-xl mx-auto leading-relaxed">
                {program.voiceoverIntro}
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                {program.featuredCast.slice(0, 5).map((key) => {
                  const meta = CUTSCENE_CAST_META[key];
                  if (!meta?.spriteUrl) return null;
                  return (
                    <div
                      key={key}
                      className="w-12 h-12 rounded-full overflow-hidden border border-amber-300/60 shadow-lg"
                    >
                      <img
                        src={meta.spriteUrl}
                        alt={meta.displayName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  );
                })}
              </div>
              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => {
                    clearTimers();
                    audioEngine.stopSpeech();
                    setPhase('playing');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white inline-flex items-center gap-2 transition-colors"
                >
                  <FastForward className="w-3.5 h-3.5 text-amber-300" />
                  <span>Skip Intro</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PHASE 2: Live Animated Cast Stage */}
        {phase === 'playing' && currentBeat && (
          <div className="absolute inset-0 z-10 pointer-events-none">
            {currentBeat.actors.map((actor) => {
              const meta = CUTSCENE_CAST_META[actor.speakerKey];
              if (!meta?.spriteUrl) return null;
              const isSpeaking =
                currentBeat.speakerKey === actor.speakerKey && !isPaused && !awaitingChoice;
              const activeMouthLevel =
                isSpeaking && mouthState.speakerId === meta.rigCharacterId ? mouthState.level : 0;
              const activeViseme: MouthViseme =
                isSpeaking && mouthState.speakerId === meta.rigCharacterId ? mouthState.viseme : 'rest';

              return (
                <div
                  key={`${actor.speakerKey}_${beatIndex}`}
                  className="absolute h-[82%] max-h-[520px] w-[190px] sm:w-[245px] transition-all duration-700 ease-out"
                  style={getActorStyle(actor, currentBeat.actors.length)}
                >
                  <AnimatedCastCharacter
                    characterId={meta.rigCharacterId}
                    rigIdOverride={meta.rigCharacterId}
                    portraitUrlOverride={meta.spriteUrl}
                    displayNameOverride={meta.displayName}
                    stageSlot={
                      currentBeat.actors.length === 1
                        ? 'solo'
                        : actor.slotX < -0.15
                          ? 'left'
                          : actor.slotX > 0.15
                            ? 'right'
                            : 'center'
                    }
                    activeSpeakerSlot={isSpeaking ? 'center' : null}
                    isFocusSpeaker={isSpeaking}
                    isActivelySpeakingAudio={
                      isSpeaking && mouthState.speakerId === meta.rigCharacterId
                    }
                    mouthLevel={activeMouthLevel}
                    mouthViseme={activeViseme}
                    emotion={actor.emotion}
                    gesture={actor.gesture}
                    venueAccentHex={meta.accentHex}
                    isSceneActive={!isPaused && !awaitingChoice}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Confessional / Hot Seat Lower-Third Nameplate */}
        {phase === 'playing' && currentBeat?.confessionalBanner && (
          <div className="absolute top-14 left-4 sm:left-6 z-20 bg-black/75 border border-white/15 rounded-xl px-4 py-2 backdrop-blur-md">
            <div className="text-sm font-display font-black text-white">
              {currentBeat.confessionalBanner.name}
            </div>
            <div className="text-[11px] font-medium text-amber-300">
              {currentBeat.confessionalBanner.role}
            </div>
          </div>
        )}

        {/* Interactive Reunion / After Dark Viewer Choice Overlay */}
        {phase === 'playing' && awaitingChoice && currentBeat?.choicePrompt && (
          <div className="absolute inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-xl rounded-2xl bg-[#110a1e] border border-amber-400/50 p-6 space-y-4 shadow-2xl">
              <div>
                <p className="text-xs font-mono tracking-wider uppercase text-amber-300">
                  Interactive Broadcast Moment
                </p>
                <h3 className="text-xl font-display font-black text-white mt-1">
                  {currentBeat.choicePrompt.promptTitle}
                </h3>
                <p className="text-sm text-slate-300 mt-1">
                  {currentBeat.choicePrompt.promptSubtitle}
                </p>
              </div>
              <div className="space-y-2.5">
                {currentBeat.choicePrompt.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      audioEngine.unlockAudio();
                      setSelectedChoice(opt);
                      setAwaitingChoice(false);
                      onRecordViewerChoice(program.id, opt.id);
                      const nextIdx = beatIndex + 1;
                      setBeatIndex(nextIdx);
                      onSaveProgress(program.id, nextIdx);
                    }}
                    className="w-full text-left p-4 rounded-xl bg-white/5 hover:bg-[#ec4899]/20 border border-white/15 hover:border-[#f472b6]/60 transition-all"
                  >
                    <div className="text-sm font-bold text-white">{opt.label}</div>
                    <div className="text-xs text-slate-400 mt-1">{opt.sublabel}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PHASE 3: Episode Complete + Next Up Preview */}
        {phase === 'finished' && (
          <div className="absolute inset-0 z-40 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-xl rounded-2xl bg-[#110a1f] border border-white/15 p-6 sm:p-8 space-y-5 shadow-2xl">
              <div className="space-y-1">
                <p className="text-xs font-mono tracking-widest uppercase text-amber-300">
                  Episode Complete · {program.code}
                </p>
                <h3 className="text-2xl font-display font-black text-white">{program.title}</h3>
                <p className="text-sm text-slate-300">{program.nextUpTeaser}</p>
              </div>

              {nextProgram && onPlayNextProgram && (
                <div className="rounded-xl bg-white/5 border border-white/10 p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <img
                    src={nextProgram.backdropUrl}
                    alt={nextProgram.title}
                    referrerPolicy="no-referrer"
                    className="w-full sm:w-28 h-20 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-amber-300 font-semibold">
                      Up Next · {nextProgram.code} · {nextProgram.durationLabel}
                    </div>
                    <div className="text-sm font-bold text-white truncate mt-0.5">
                      {nextProgram.title}
                    </div>
                    <div className="text-xs text-slate-400 line-clamp-2 mt-1">
                      {nextProgram.subtitle}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {nextProgram && onPlayNextProgram && (
                  <button
                    type="button"
                    onClick={() => onPlayNextProgram(nextProgram)}
                    className="px-5 py-2.5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Watch Next Episode</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRestartProgram}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Replay Episode</span>
                </button>
                <button
                  type="button"
                  onClick={handleSafeClose}
                  className="px-4 py-2.5 rounded-xl bg-transparent hover:bg-white/10 border border-white/15 text-slate-300 hover:text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <Tv className="w-4 h-4" />
                  <span>Back to Channel</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Subtitles & Dialogue Box */}
        {phase === 'playing' && currentBeat && subtitlesEnabled && (
          <div className="absolute inset-x-0 bottom-3 px-4 sm:px-8 z-30 flex justify-center pointer-events-none">
            <div className="w-full max-w-3xl rounded-2xl bg-[#090512]/90 border border-white/15 backdrop-blur-md px-5 py-4 shadow-2xl">
              <div className="flex items-center justify-between gap-3 mb-1.5">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span style={{ color: speakerMeta?.accentHex || '#f472b6' }}>
                    {speakerMeta?.displayName || 'Broadcast Host'}
                  </span>
                  {speakerMeta?.roleTag && (
                    <>
                      <span className="text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-slate-400 font-normal">{speakerMeta.roleTag}</span>
                    </>
                  )}
                </div>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {beatIndex + 1} / {effectiveBeats.length}
                </span>
              </div>
              {currentBeat.stageDirection && (
                <p className="text-xs italic text-amber-200/80 mb-1.5">
                  {currentBeat.stageDirection}
                </p>
              )}
              <p className="text-sm sm:text-base text-white leading-relaxed">{currentBeat.text}</p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Broadcast Control Bar */}
      <div className="relative z-40 bg-black/95 border-t border-white/10 px-4 sm:px-6 py-3 shrink-0 space-y-2">
        <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#ec4899] to-amber-300 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePause}
              disabled={phase !== 'playing'}
              className="min-h-[38px] px-3.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-bold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {isPaused ? <Play className="w-3.5 h-3.5 fill-white" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              type="button"
              onClick={handleReplayLine}
              disabled={!program}
              className="relative z-50 pointer-events-auto min-h-[38px] px-3 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-40 border border-white/15 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Replay Line</span>
            </button>

            <button
              type="button"
              onClick={handleRestartProgram}
              className="min-h-[38px] px-3 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>Restart</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (phase === 'intro') {
                clearTimers();
                audioEngine.stopSpeech();
                setPhase('playing');
              } else if (phase === 'playing' && !awaitingChoice) {
                advanceToNextBeat();
              }
            }}
            disabled={phase === 'finished' || awaitingChoice}
            className="min-h-[38px] px-4 rounded-lg bg-[#ec4899] hover:bg-[#db2777] disabled:opacity-40 text-xs font-bold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span>Next Scene</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
