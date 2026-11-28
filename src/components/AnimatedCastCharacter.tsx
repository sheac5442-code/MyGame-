import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CAST_ROSTER, COMEDIANS_ROSTER, POETS_ROSTER } from '../data/charactersAndVoices';
import {
  audioEngine,
  MouthViseme,
  VocalMannerismType,
} from '../services/audioAndVoice';
import {
  getRiggedCharacterAsset,
  RiggedCharacterAsset,
} from '../services/characterRigEngine';
import { getEffectivePortrait } from '../services/customPortraitStorage';
import { subscribeMouthCalibration } from '../services/mouthCalibrationStore';
import { resolveActiveSceneWardrobe } from '../services/wardrobeEngine';
import {
  CharacterId,
  DialogueBeat,
  EmotionState,
  EpisodeData,
  GestureState,
  VenueId,
} from '../types/game';

export type StageSlot = 'left' | 'center' | 'right' | 'solo';

interface AnimatedCastCharacterProps {
  characterId: CharacterId;
  stageSlot: StageSlot;
  activeSpeakerSlot: StageSlot | null;
  targetSlot?: StageSlot | null;
  isFocusSpeaker: boolean;
  isActivelySpeakingAudio: boolean;
  mouthLevel?: number;
  mouthViseme?: MouthViseme;
  emotion: EmotionState;
  speakerEmotion?: EmotionState;
  isDirectListener?: boolean;
  gesture: GestureState;
  activeOutfitId?: string;
  seasonNumber?: number;
  episode?: EpisodeData | null;
  venueId?: VenueId | string;
  beat?: DialogueBeat | null;
  isConfessional?: boolean;
  isFightScene?: boolean;
  eliminated?: boolean;
  venueAccentHex: string;
  compactPreview?: boolean;
  isSceneActive?: boolean;
  dialogueText?: string;
  rigIdOverride?: string;
  portraitUrlOverride?: string;
  displayNameOverride?: string;
  onSelectCharacter?: (characterId: CharacterId) => void;
  onReplayVoice?: () => void;
}

const SEED_OFFSETS: Record<string, number> = {
  carmen: 0.3,
  jayda: 1.9,
  saige: 3.4,
  nyx: 4.8,
  priya: 2.6,
  zena: 5.7,
  amara: 1.1,
  monique: 2.2,
  keisha: 4.1,
  valentina: 0.8,
  diamond: 5.2,
  lexi: 3.9,
  tiana: 1.5,
  zuri: 2.9,
  chanel: 4.5,
  brielle: 3.1,
  roxie: 3.7,
  roxy: 2.4,
  camille: 0.9,
  kory: 2.1,
  monae: 3.3,
  zora: 4.7,
  taliyah: 1.6,
  celeste: 5.1,
  devon: 0.7,
  nia: 1.8,
  jordan: 2.7,
  cayla: 3.8,
  miles: 4.4,
  simone: 5.3,
  phoenix: 1.3,
};

function parseSeasonFromOutfitId(outfitId?: string): number | undefined {
  if (!outfitId) return undefined;
  const m = /^season_(\d+)_/.exec(outfitId);
  return m ? Number(m[1]) : undefined;
}

function normalizeSpeakerAlias(id: CharacterId | null | undefined): string {
  if (!id) return '';
  const stripped = String(id).trim().toLowerCase().replace(/^audition_/, '');
  if (stripped === 'nylah') return 'amara';
  if (stripped === 'shea' || stripped === 'tyshea') return 'monique';
  if (stripped === 'roxanne') return 'roxie';
  if (stripped === 'india') return 'tiana';
  if (stripped === 'sienna') return 'diamond';
  if (stripped === 'racquel') return 'raquel';
  if (stripped === 'ty' || stripped.startsWith('ty_poet')) return 'ty_poet';
  if (stripped === 'mary' || stripped.startsWith('mary_poet')) return 'mary_poet';
  if (stripped === 'dezi' || stripped.startsWith('dezi_')) return 'dezi_comedian';
  if (stripped === 'letta' || stripped.startsWith('letta_')) return 'letta_comedian';
  return stripped;
}

export const AnimatedCastCharacter: React.FC<AnimatedCastCharacterProps> = ({
  characterId,
  stageSlot,
  activeSpeakerSlot,
  targetSlot = null,
  isFocusSpeaker,
  isActivelySpeakingAudio,
  mouthLevel = 0,
  mouthViseme = 'rest',
  emotion,
  speakerEmotion,
  isDirectListener = false,
  gesture,
  activeOutfitId,
  seasonNumber,
  episode,
  venueId,
  beat,
  isConfessional,
  isFightScene,
  eliminated = false,
  venueAccentHex,
  compactPreview = false,
  isSceneActive = true,
  rigIdOverride,
  portraitUrlOverride,
  displayNameOverride,
  onSelectCharacter,
  onReplayVoice,
}) => {
  const normalizedLookupId = normalizeSpeakerAlias(characterId);
  const member =
    COMEDIANS_ROSTER[characterId] ||
    COMEDIANS_ROSTER[normalizedLookupId] ||
    POETS_ROSTER[characterId] ||
    POETS_ROSTER[normalizedLookupId] ||
    CAST_ROSTER[characterId] ||
    CAST_ROSTER[normalizedLookupId] ||
    CAST_ROSTER.carmen;
  const displayName = displayNameOverride || member.name;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rigAsset, setRigAsset] = useState<RiggedCharacterAsset | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [calibrationVersion, setCalibrationVersion] = useState(0);

  useEffect(() => {
    return subscribeMouthCalibration(() => {
      setCalibrationVersion((v) => v + 1);
    });
  }, []);

  const charSeed = useMemo(() => {
    if (SEED_OFFSETS[characterId] !== undefined) return SEED_OFFSETS[characterId];
    let hash = 0;
    for (let i = 0; i < characterId.length; i++) {
      hash = (hash * 31 + characterId.charCodeAt(i)) % 1000;
    }
    return 0.4 + (hash % 50) * 0.1;
  }, [characterId]);

  const effectiveSeasonNumber =
    seasonNumber || episode?.season || parseSeasonFromOutfitId(activeOutfitId) || 1;

  const resolvedWardrobe = useMemo(() => {
    return resolveActiveSceneWardrobe({
      characterId: normalizedLookupId,
      seasonNumber: effectiveSeasonNumber,
      episode,
      venueId,
      beat,
      isConfessional,
      isFightScene,
      equippedOutfitId: activeOutfitId,
    });
  }, [
    normalizedLookupId,
    effectiveSeasonNumber,
    episode,
    venueId,
    beat,
    isConfessional,
    isFightScene,
    activeOutfitId,
  ]);

  const outfitTint = useMemo(() => {
    return null;
  }, []);

  // Direct 60fps audio mouth ref subscription so root App never has to re-render 60x/sec!
  const liveMouthRef = useRef<{
    speakerId: CharacterId | null;
    level: number;
    viseme: MouthViseme;
  }>({
    speakerId: null,
    level: 0,
    viseme: 'rest',
  });

  const [microPulseClass, setMicroPulseClass] = useState<string>('');
  const microPulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isSceneActive) {
      liveMouthRef.current = { speakerId: null, level: 0, viseme: 'rest' };
      return undefined;
    }
    const existingSpeaker = audioEngine.getActiveSpeakerId();
    if (existingSpeaker && !liveMouthRef.current.speakerId) {
      liveMouthRef.current = { speakerId: existingSpeaker, level: 0, viseme: 'rest' };
    }
    return audioEngine.subscribeMouthLevel((lvl, viseme, speaker) => {
      liveMouthRef.current = { speakerId: speaker, level: lvl, viseme };
    });
  }, [isSceneActive]);

  useEffect(() => {
    if (!isSceneActive) {
      setMicroPulseClass('');
      return undefined;
    }
    const unsub = audioEngine.subscribeVocalReaction((evt) => {
      const normEvt = normalizeSpeakerAlias(evt.speakerId);
      if (evt.speakerId !== characterId && normEvt !== normalizedLookupId) {
        return;
      }
      const st = smoothStateRef.current;
      st.activeReaction = {
        mannerism: evt.mannerism,
        emotion: evt.emotion,
        gesture: evt.gesture,
        startTimeSec: performance.now() / 1000,
        durationSec: Math.max(0.24, evt.durationMs / 1000),
        intensity: evt.intensity,
      };
      if (
        evt.mannerism === 'teeth_suck' ||
        evt.mannerism === 'tsk_snap' ||
        evt.mannerism === 'loud_scoff'
      ) {
        st.eyeRollUntil = performance.now() / 1000 + Math.max(0.45, evt.durationMs / 1000 + 0.14);
      }

      const nextPulse =
        evt.mannerism === 'exasperated_sigh'
          ? 'animate-micro-sigh'
          : evt.mannerism === 'sharp_inhale' || evt.emotion === 'shocked'
            ? 'animate-micro-gasp'
            : evt.emotion === 'angry' ||
                evt.gesture === 'clapping_back' ||
                evt.mannerism === 'lip_smack' ||
                evt.mannerism === 'boss_throat_clear'
              ? 'animate-micro-clapback'
              : 'animate-micro-scoff';

      if (microPulseTimerRef.current !== null) {
        window.clearTimeout(microPulseTimerRef.current);
      }
      // Clear first if repeating same class so CSS keyframe restarts crisply
      setMicroPulseClass('');
      window.requestAnimationFrame(() => {
        setMicroPulseClass(nextPulse);
      });
      microPulseTimerRef.current = window.setTimeout(() => {
        setMicroPulseClass('');
        microPulseTimerRef.current = null;
      }, 580);
    });

    return () => {
      unsub();
      if (microPulseTimerRef.current !== null) {
        window.clearTimeout(microPulseTimerRef.current);
        microPulseTimerRef.current = null;
      }
    };
  }, [isSceneActive, characterId, normalizedLookupId]);

  // Live animation refs read at 60fps without restarting the RAF loop
  const normalizedRigOverrideId = normalizeSpeakerAlias(rigIdOverride);
  const animInputRef = useRef({
    stageSlot,
    activeSpeakerSlot,
    targetSlot,
    isFocusSpeaker,
    isActivelySpeakingAudio,
    mouthLevel,
    mouthViseme,
    emotion,
    speakerEmotion: speakerEmotion || emotion,
    isDirectListener,
    gesture,
    eliminated,
    venueAccentHex,
    normalizedRigOverrideId,
  });
  animInputRef.current = {
    stageSlot,
    activeSpeakerSlot,
    targetSlot,
    isFocusSpeaker,
    isActivelySpeakingAudio,
    mouthLevel,
    mouthViseme,
    emotion,
    speakerEmotion: speakerEmotion || emotion,
    isDirectListener,
    gesture,
    eliminated,
    venueAccentHex,
    normalizedRigOverrideId,
  };

  // Smooth interpolated state across frames so turns, weight shifts & lip-sync never snap
  const smoothStateRef = useRef({
    lookDir: 0,
    headAngle: 0,
    headNodY: 0,
    hipShiftX: 0,
    torsoLeanX: 0,
    mouthOpen: 0,
    mouthWide: 0.5,
    mouthRound: 0,
    mouthFrame: 0 as 0 | 1 | 2,
    nextMouthStepAt: 0,
    mouthStepIndex: 0,
    upperLipLift: 0,
    speechEnergy: 0,
    speechEnergySlow: 0,
    shoulderLiftY: 0,
    gestureLeanX: 0,
    nextBlinkAt: 1.8 + (charSeed % 2.4),
    blinkEndAt: 0,
    eyeRollUntil: 0,
    lastEmotion: emotion,
    // Coordinated conversational eye contact & natural glance-away
    gazeAversionX: 0,
    nextGazeAversionAt: 2.8 + (charSeed % 3.0),
    gazeAversionEndAt: 0,
    // Synced pre-line vocal mannerism reaction envelope
    activeReaction: null as null | {
      mannerism: VocalMannerismType;
      emotion: EmotionState;
      gesture: GestureState;
      startTimeSec: number;
      durationSec: number;
      intensity: number;
    },
  });

  const effectivePortraitUrl = useMemo(() => {
    if (portraitUrlOverride) return portraitUrlOverride;
    return getEffectivePortrait(
      characterId,
      member.portraitUrl,
      member.name,
      member.baseRigId
    );
  }, [portraitUrlOverride, characterId, member.name, member.portraitUrl, member.baseRigId]);

  const effectiveRigKey = rigIdOverride || characterId;

  useEffect(() => {
    let cancelled = false;
    setLoadFailed(false);
    getRiggedCharacterAsset(
      effectiveRigKey,
      effectivePortraitUrl,
      outfitTint,
      resolvedWardrobe.visualSpec
    )
      .then((asset) => {
        if (!cancelled) {
          setRigAsset(asset);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadFailed(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    effectiveRigKey,
    effectivePortraitUrl,
    outfitTint,
    resolvedWardrobe.visualSpec.cacheKey,
    calibrationVersion,
  ]);

  // Trigger natural eye-roll when a listening character hears an angry/rival clapback
  useEffect(() => {
    const st = smoothStateRef.current;
    if (st.lastEmotion !== emotion) {
      st.lastEmotion = emotion;
      if (!isFocusSpeaker && (emotion === 'angry' || emotion === 'amused')) {
        if (characterId === 'carmen' || characterId === 'jayda' || characterId === 'priya' || characterId === 'saige') {
          st.eyeRollUntil = performance.now() / 1000 + 0.95;
        }
      }
    }
  }, [emotion, isFocusSpeaker, characterId]);

  const stageMetrics = useMemo(() => {
    if (!rigAsset || rigAsset.width <= 0 || rigAsset.height <= 0) {
      return {
        logicalW: 1,
        logicalH: 1,
        padX: 0,
        padTop: 0,
        padBottom: 0,
        footBaselineY: 1,
        leftPct: 50,
        topPct: 2,
      };
    }
    // Strict uniform floor baseline & balanced human proportion across all 2-person and 3-person lineups
    // (Executive Kitchen, Prime-Time Reunion Stage, Grand Foyer, Boardroom, etc.):
    // Clamp eye-level stature compensation narrowly within [1.07..1.13] of rigAsset.height so
    // short-haired characters (e.g. Monae) and tall-haired characters (e.g. Cayla, Zora, Jayda)
    // share consistent scale with shoe soles locked to the exact same horizontal floor baseline.
    const FLOOR_MARGIN_FRAC = 0.014;
    const TARGET_EYE_TO_SOLE_FRAC = 0.785;
    const eyeToSolePx = Math.max(
      rigAsset.height * 0.74,
      Math.min(rigAsset.height * 0.91, rigAsset.height - Math.max(0, rigAsset.face.eyeY))
    );
    const rawIdealLogicalH = Math.round(eyeToSolePx / TARGET_EYE_TO_SOLE_FRAC);
    const minBalancedH = Math.round(rigAsset.height * 1.08);
    const maxBalancedH = Math.round(rigAsset.height * 1.105);
    const clampedIdealH = Math.min(maxBalancedH, Math.max(minBalancedH, rawIdealLogicalH));
    const minTopHeadroom = Math.max(10, Math.round(clampedIdealH * 0.014));
    const requiredMinLogicalH = Math.ceil(
      (rigAsset.height + minTopHeadroom) / (1 - FLOOR_MARGIN_FRAC)
    );
    const logicalH = Math.max(1, clampedIdealH, requiredMinLogicalH);
    const padBottom = Math.max(3, Math.round(logicalH * FLOOR_MARGIN_FRAC));
    const footBaselineY = logicalH - padBottom;
    const padTop = footBaselineY - rigAsset.height;
    const padX = Math.round(rigAsset.width * 0.14);
    const logicalW = Math.max(1, rigAsset.width + padX * 2);

    const leftPct = Math.min(80, Math.max(20, ((padX + rigAsset.face.centerX) / logicalW) * 100));
    const topPct = Math.min(48, Math.max(0, (padTop / logicalH) * 100));
    return { logicalW, logicalH, padX, padTop, padBottom, footBaselineY, leftPct, topPct };
  }, [rigAsset]);

  const headAnchor = { leftPct: stageMetrics.leftPct, topPct: stageMetrics.topPct };

  useEffect(() => {
    if (!rigAsset || rigAsset.width <= 0 || rigAsset.height <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { logicalW, logicalH, padX, padTop, footBaselineY } = stageMetrics;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(logicalW * dpr));
    canvas.height = Math.max(1, Math.round(logicalH * dpr));

    const seed = charSeed;
    let rafId = 0;
    let disposed = false;

    const renderFrame = (nowMs: number) => {
      if (disposed) return;
      const {
        bodyCoreCanvas,
        headCanvas,
        lowerJawCanvas,
        closedEyesCanvas,
      } = rigAsset;
      if (
        canvas.width <= 0 ||
        canvas.height <= 0 ||
        bodyCoreCanvas.width <= 0 ||
        bodyCoreCanvas.height <= 0 ||
        headCanvas.width <= 0 ||
        headCanvas.height <= 0
      ) {
        return;
      }
      const t = nowMs / 1000;
      const inp = animInputRef.current;
      const liveMouth = liveMouthRef.current;
      const liveNorm = normalizeSpeakerAlias(liveMouth.speakerId);
      const anyoneSpeakingAudio = Boolean(liveMouth.speakerId);
      const matchesSpeaker =
        anyoneSpeakingAudio &&
        (liveMouth.speakerId === characterId ||
          liveNorm === normalizedLookupId ||
          (Boolean(inp.normalizedRigOverrideId) && liveNorm === inp.normalizedRigOverrideId));

      // Strict Active-Speaker Audio Isolation:
      // Mouth animation is driven EXCLUSIVELY by live audio output for this exact speaking character.
      // When another character is speaking, non-speaking idle characters stay 100% locked closed.
      const propFallbackActive =
        !anyoneSpeakingAudio &&
        inp.isActivelySpeakingAudio &&
        (inp.mouthLevel ?? 0) > 0.015;
      const isActiveAudioSpeaker = matchesSpeaker || propFallbackActive;
      const effectiveMouthLevel = matchesSpeaker
        ? liveMouth.level
        : propFallbackActive
          ? (inp.mouthLevel ?? 0)
          : 0;
      const effectiveViseme: MouthViseme = matchesSpeaker
        ? liveMouth.viseme
        : propFallbackActive
          ? inp.mouthViseme !== 'rest'
            ? inp.mouthViseme
            : effectiveMouthLevel > 0.62
              ? 'wide'
              : effectiveMouthLevel > 0.34
                ? 'mid'
                : effectiveMouthLevel > 0.16
                  ? 'round'
                  : 'slight'
          : 'rest';
      const isSpeakingNow =
        isActiveAudioSpeaker && effectiveMouthLevel > 0.015 && effectiveViseme !== 'rest';
      const sm = smoothStateRef.current;

      // === REALISTIC FACE-TO-FACE CONVERSATIONAL LOOK DIRECTION ===
      let targetLook = 0;
      if (inp.isFocusSpeaker) {
        // Speaker directs words toward the target character slot
        if (inp.targetSlot === 'right') {
          targetLook = inp.stageSlot === 'center' ? 0.75 : 0.92;
        } else if (inp.targetSlot === 'left') {
          targetLook = inp.stageSlot === 'center' ? -0.75 : -0.92;
        } else if (inp.targetSlot === 'center') {
          targetLook = inp.stageSlot === 'left' ? 0.65 : -0.65;
        } else if (inp.targetSlot === 'solo' || inp.stageSlot === 'solo') {
          // Direct camera / player eye contact!
          targetLook = 0;
        } else {
          // Default speaker facing the rest of the stage
          targetLook = inp.stageSlot === 'left' ? 0.85 : inp.stageSlot === 'right' ? -0.85 : 0;
        }
      } else {
        // Listener turns head and eyes to acknowledge and focus on the active speaker
        if (inp.activeSpeakerSlot === 'left') {
          targetLook = inp.stageSlot === 'right' ? -0.92 : -0.72;
        } else if (inp.activeSpeakerSlot === 'right') {
          targetLook = inp.stageSlot === 'left' ? 0.92 : 0.72;
        } else if (inp.activeSpeakerSlot === 'center') {
          targetLook = inp.stageSlot === 'left' ? 0.65 : -0.65;
        } else if (inp.activeSpeakerSlot === 'solo') {
          targetLook = 0;
        } else {
          targetLook = inp.stageSlot === 'left' ? 0.45 : inp.stageSlot === 'right' ? -0.45 : 0;
        }
      }

      // Natural glance away & refocus cycle so characters never stare rigidly
      if (t >= sm.nextGazeAversionAt) {
        sm.gazeAversionEndAt = t + 0.68 + (seed % 0.3);
        sm.gazeAversionX = (Math.sin(t * 4.6 + seed) > 0 ? 0.16 : -0.16);
        sm.nextGazeAversionAt = t + 3.6 + ((Math.sin(t * 1.8 + seed) + 1) * 1.6);
      }
      if (t < sm.gazeAversionEndAt) {
        const aversionRem = (sm.gazeAversionEndAt - t) / 0.85;
        const aversionWave = Math.sin(aversionRem * Math.PI);
        targetLook += sm.gazeAversionX * aversionWave;
      }

      // === SYNCED PRE-LINE VOCAL MANNERISM MICRO-REACTIONS ===
      let cueHeadDeg = 0;
      let cueNodY = 0;
      let cueLookShift = 0;
      let cueShoulderLift = 0;
      let cueChestScale = 0;
      let cueLeanX = 0;
      let cueEyeRollLid = 0;

      if (sm.activeReaction) {
        const elapsed = t - sm.activeReaction.startTimeSec;
        if (elapsed >= 0 && elapsed <= sm.activeReaction.durationSec + 0.16) {
          const normP = Math.min(1, elapsed / sm.activeReaction.durationSec);
          // Asymmetric fast-attack, smooth-settle curve
          const env =
            normP < 1
              ? Math.sin(Math.pow(normP, 0.72) * Math.PI)
              : Math.max(0, 1 - (elapsed - sm.activeReaction.durationSec) / 0.16) * 0.18;
          const amp = env * sm.activeReaction.intensity;
          const dir = sm.lookDir >= 0 ? 1 : -1;
          const m = sm.activeReaction.mannerism;

          if (m === 'lip_smack' || m === 'teeth_suck' || m === 'tsk_snap') {
            // Snappy side head tilt + quick eye-roll half-lid + shoulder pop
            cueHeadDeg = -dir * 7.8 * amp;
            cueNodY = -2.2 * amp;
            cueLookShift = -dir * 0.24 * amp;
            cueShoulderLift = -3.6 * amp;
            cueEyeRollLid = Math.max(cueEyeRollLid, 0.74 * amp);
          } else if (m === 'loud_scoff') {
            // Sharp scoff head whip away + half-lid eye-roll + shoulder shrug
            cueHeadDeg = -dir * 9.2 * amp;
            cueNodY = -2.8 * amp;
            cueLookShift = -dir * 0.32 * amp;
            cueShoulderLift = -5.2 * amp;
            cueLeanX = -dir * rigAsset.width * 0.016 * amp;
            cueEyeRollLid = Math.max(cueEyeRollLid, 0.66 * amp);
          } else if (m === 'exasperated_sigh') {
            // Dramatic inhale rise -> heavy exasperated exhale slump + slow lid lower
            const inhaleWave = Math.sin(Math.min(1, normP * 2.1) * Math.PI);
            const exhaleWave = Math.max(0, Math.sin(Math.max(0, (normP - 0.32) / 0.68) * Math.PI));
            cueShoulderLift = (-4.5 * inhaleWave + 4.2 * exhaleWave) * sm.activeReaction.intensity;
            cueChestScale = 0.022 * inhaleWave - 0.014 * exhaleWave;
            cueNodY = (-1.6 * inhaleWave + 4.4 * exhaleWave) * sm.activeReaction.intensity;
            cueHeadDeg = dir * 4.5 * exhaleWave * sm.activeReaction.intensity;
            cueEyeRollLid = Math.max(cueEyeRollLid, 0.82 * exhaleWave * sm.activeReaction.intensity);
          } else if (m === 'sharp_inhale') {
            // Gagged/shocked quick recoil + chest expand
            cueNodY = -4.2 * amp;
            cueShoulderLift = -4.8 * amp;
            cueChestScale = 0.02 * amp;
            cueLeanX = -dir * rigAsset.width * 0.022 * amp;
            cueHeadDeg = -dir * 3.8 * amp;
          } else if (m === 'sarcastic_chuckle') {
            // Petty double-bounce shoulder & amused chin tilt
            const bounce = Math.abs(Math.sin(normP * Math.PI * 2.5));
            cueHeadDeg = dir * 6.4 * amp;
            cueNodY = -1.6 * bounce * sm.activeReaction.intensity;
            cueShoulderLift = -3.8 * bounce * sm.activeReaction.intensity;
            cueEyeRollLid = Math.max(cueEyeRollLid, 0.45 * amp);
          } else if (m === 'mm_hmm' || m === 'boss_throat_clear') {
            // Sharp double affirmative/boss head-nod & chin set
            const nodDouble = Math.sin(normP * Math.PI * 2);
            cueNodY = (m === 'mm_hmm' ? 3.8 * Math.abs(nodDouble) : -2.1) * amp;
            cueHeadDeg = dir * 4.2 * amp;
            cueShoulderLift = -3.2 * amp;
            cueLeanX = dir * rigAsset.width * 0.014 * amp;
          }
        } else if (elapsed > sm.activeReaction.durationSec + 0.16) {
          sm.activeReaction = null;
        }
      }

      // Passive listener eye-roll envelope triggered when hearing rival clapbacks
      if (t < sm.eyeRollUntil) {
        const erProgress = Math.max(0, 1 - (sm.eyeRollUntil - t) / 0.95);
        const erWave = Math.sin(erProgress * Math.PI);
        cueEyeRollLid = Math.max(cueEyeRollLid, 0.62 * erWave);
        cueLookShift += (sm.lookDir >= 0 ? -0.18 : 0.18) * erWave;
        cueHeadDeg += (sm.lookDir >= 0 ? -3.4 : 3.4) * erWave;
      }

      sm.lookDir += (targetLook + cueLookShift - sm.lookDir) * 0.14;

      // Contrapposto leg/hip weight shifting
      const swayFreq = isSpeakingNow ? 1.05 : 0.68;
      const swayAmp = isSpeakingNow ? rigAsset.width * 0.012 : rigAsset.width * 0.008;
      const rawHipShift = Math.sin(t * swayFreq + seed) * swayAmp;
      sm.hipShiftX += (rawHipShift - sm.hipShiftX) * 0.09;

      // Conversational torso lean & 3D body orientation toward conversation partner
      let desiredLeanX = sm.lookDir * rigAsset.width * 0.024 + cueLeanX;
      let targetGestureLeanX = 0;
      if (inp.isFocusSpeaker) {
        if (inp.gesture === 'leaning_in' || inp.emotion === 'angry') {
          desiredLeanX += sm.lookDir * rigAsset.width * 0.022;
        } else if (inp.emotion === 'shocked') {
          desiredLeanX -= sm.lookDir * rigAsset.width * 0.016;
        }
      } else {
        // Listener posture: lean slightly in when directly addressed, subtle recoil on rival clapback
        if (inp.isDirectListener) {
          if (inp.speakerEmotion === 'angry') {
            desiredLeanX -= sm.lookDir * rigAsset.width * 0.012; // firm defensive recoil
          } else {
            desiredLeanX += sm.lookDir * rigAsset.width * 0.015; // attentive engagement lean
          }
        }
      }
      if (isSpeakingNow) {
        const phraseWave = Math.sin(t * 2.6 + seed * 1.3);
        if (inp.gesture === 'pointing' || inp.gesture === 'leaning_in') {
          targetGestureLeanX =
            (sm.lookDir !== 0 ? Math.sign(sm.lookDir) : 1) *
              rigAsset.width *
              0.01 +
            phraseWave * rigAsset.width * 0.006;
        } else if (inp.gesture === 'clapping_back') {
          targetGestureLeanX = Math.sin(t * 3.4 + seed) * rigAsset.width * 0.011;
        } else {
          targetGestureLeanX = phraseWave * rigAsset.width * 0.006;
        }
      }
      sm.torsoLeanX += (desiredLeanX - sm.torsoLeanX) * 0.1;
      sm.gestureLeanX += (targetGestureLeanX - sm.gestureLeanX) * 0.08;

      // Track live speech vocal energy & syllable emphasis peaks (active speaker only)
      const rawSpeakEnergy = isActiveAudioSpeaker ? effectiveMouthLevel : 0;
      sm.speechEnergy +=
        (rawSpeakEnergy - sm.speechEnergy) *
        (rawSpeakEnergy > sm.speechEnergy ? 0.34 : 0.22);
      sm.speechEnergySlow += (rawSpeakEnergy - sm.speechEnergySlow) * 0.08;
      const syllableAccent = Math.max(0, sm.speechEnergy - sm.speechEnergySlow);

      // Subtle natural breathing (calm idle for listeners, gently enriched chest/shoulder breath for active speaker)
      const breathFreq = isActiveAudioSpeaker ? 1.85 : 1.45;
      const breathWave = Math.sin(t * breathFreq + seed);
      const speakingBreathBoost = isActiveAudioSpeaker
        ? 0.0055 + sm.speechEnergy * 0.005
        : 0;
      const chestScaleX =
        1 + breathWave * (0.0065 + speakingBreathBoost) + cueChestScale;
      let targetShoulderLift =
        breathWave * (isActiveAudioSpeaker ? -1.45 : -0.85) + cueShoulderLift;
      if (isActiveAudioSpeaker && inp.gesture === 'shrugging') {
        targetShoulderLift = -3.6 + Math.sin(t * 2.4 + seed) * 1.2 + cueShoulderLift;
      } else if (isActiveAudioSpeaker && inp.emotion === 'laughing') {
        targetShoulderLift = Math.sin(t * 7.8) * 2.0 - 0.9 + cueShoulderLift;
      } else if (isActiveAudioSpeaker) {
        targetShoulderLift += -syllableAccent * 1.65;
      }
      sm.shoulderLiftY += (targetShoulderLift - sm.shoulderLiftY) * 0.18;

      // === SUBTLE NATURAL TALKING MOTION (ACTIVE SPEAKER ONLY) & POISED IDLE LISTENERS ===
      let targetHeadDeg = sm.lookDir * 9.5 + Math.sin(t * 1.1 + seed) * 0.42 + cueHeadDeg;
      let targetNodY = Math.sin(t * 1.55 + seed) * 0.38 + cueNodY;

      if (isActiveAudioSpeaker) {
        // Organic micro-head nod coupled directly to live speech cadence & syllable emphasis
        const phraseTilt =
          Math.sin(t * 2.15 + seed) * (0.45 + sm.speechEnergy * 1.15);
        const microNod =
          syllableAccent * 2.35 +
          sm.speechEnergy * 0.95 +
          Math.sin(t * 2.85 + seed * 0.7) * (0.28 + sm.speechEnergy * 0.45);
        targetHeadDeg += phraseTilt;
        targetNodY += microNod;

        if (inp.emotion === 'angry') {
          targetHeadDeg += Math.sin(t * 4.6) * (0.65 + sm.speechEnergy * 0.8);
        } else if (inp.emotion === 'amused' || inp.emotion === 'scheming') {
          targetHeadDeg += 1.6 * (sm.lookDir >= 0 ? 1 : -1);
        }
      } else {
        // Listening characters stay calmly composed in their idle expression (no speaking nod/mouth motion)
        if (inp.speakerEmotion === 'angry') {
          targetHeadDeg += sm.lookDir >= 0 ? -1.2 : 1.2;
        } else if (inp.speakerEmotion === 'shocked') {
          targetNodY -= 1.2;
        } else if (inp.speakerEmotion === 'amused') {
          targetHeadDeg += sm.lookDir >= 0 ? 1.2 : -1.2;
        }
      }

      const targetHeadRad = (targetHeadDeg * Math.PI) / 180;
      sm.headAngle += (targetHeadRad - sm.headAngle) * 0.22;
      sm.headNodY += (targetNodY - sm.headNodY) * 0.24;

      // === SUBTLE 3-FRAME CONVERSATIONAL MOUTH CADENCE (6–8 Hz, ACTIVE SPEAKER ONLY, INSTANT CLOSED SNAP) ===
      // State 0 = Closed (original untouched artwork), State 1 = Slightly Open, State 2 = Medium Open.
      if (!isSpeakingNow) {
        sm.mouthFrame = 0;
        sm.mouthOpen = 0;
        sm.mouthWide = 0.5;
        sm.mouthRound = 0;
        sm.nextMouthStepAt = 0;
        sm.mouthStepIndex = 0;
      } else {
        const strongSyllable =
          effectiveMouthLevel > 0.44 ||
          effectiveViseme === 'wide' ||
          effectiveViseme === 'mid';

        if (sm.nextMouthStepAt === 0) {
          // Immediate crisp onset on the first spoken syllable
          sm.mouthFrame = strongSyllable ? 2 : 1;
          sm.mouthStepIndex = 1;
          sm.nextMouthStepAt = t + 0.135;
        } else if (t >= sm.nextMouthStepAt) {
          sm.mouthStepIndex += 1;
          // Natural 6.25–7.7 transitions/sec conversational cadence (130ms–160ms per step)
          const jitterMs = ((sm.mouthStepIndex * 37 + Math.round(seed * 19)) % 4) * 0.01;
          sm.nextMouthStepAt = t + 0.13 + jitterMs;

          const cycleSlot = sm.mouthStepIndex % 7;
          if (sm.mouthFrame === 0) {
            sm.mouthFrame = strongSyllable && cycleSlot % 2 === 1 ? 2 : 1;
          } else if (cycleSlot === 0 || cycleSlot === 4) {
            // Brief natural consonant closure between syllables
            sm.mouthFrame = 0;
          } else if (strongSyllable) {
            sm.mouthFrame = sm.mouthFrame === 2 ? 1 : 2;
          } else {
            sm.mouthFrame = sm.mouthFrame === 1 && cycleSlot === 2 ? 0 : 1;
          }
        }

        const targetOpen = sm.mouthFrame === 2 ? 1.0 : sm.mouthFrame === 1 ? 0.52 : 0;
        const targetRound = effectiveViseme === 'round' ? 0.85 : 0.08;
        const targetWide =
          effectiveViseme === 'wide' ? 0.85 : effectiveViseme === 'round' ? 0.25 : 0.62;

        if (sm.mouthFrame === 0) {
          sm.mouthOpen = 0;
        } else {
          sm.mouthOpen += (targetOpen - sm.mouthOpen) * 0.72;
        }
        sm.mouthWide += (targetWide - sm.mouthWide) * 0.42;
        sm.mouthRound += (targetRound - sm.mouthRound) * 0.42;
      }
      sm.upperLipLift = 0;

      // Blink scheduler (independent natural human blink every 2.4s - 5.4s)
      if (t >= sm.nextBlinkAt) {
        sm.blinkEndAt = t + 0.145;
        // Occasional sassy double-blink when speaking or amused
        const doDouble =
          (isSpeakingNow || inp.emotion === 'amused') &&
          Math.sin(t * 17.3 + seed) > 0.68;
        sm.nextBlinkAt = doDouble
          ? t + 0.28
          : t + 2.5 + ((Math.sin(t * 7.1 + seed) + 1) * 1.45);
      }
      let blinkAmount = cueEyeRollLid;
      if (t < sm.blinkEndAt) {
        const rem = (sm.blinkEndAt - t) / 0.145;
        blinkAmount = Math.max(blinkAmount, Math.sin(rem * Math.PI));
      }

      // === BEGIN DRAWING ===
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, logicalW, logicalH);
      ctx.filter = 'none';

      const originX = padX;
      const originY = padTop;
      const footGroundY = footBaselineY;
      const footGroundX = originX + rigAsset.joints.footCenterX;
      const leftShoeX = originX + rigAsset.joints.leftFootX;
      const rightShoeX = originX + rigAsset.joints.rightFootX;

      // 1. Grounding Shadow (Standing Floor & Dual-Shoe Shadows)
      const shadowRadX = Math.max(logicalH * 0.098, rigAsset.joints.footSpreadWidth * 0.76);
      const shadowRadY = Math.max(6.5, logicalH * 0.0155);

      const shadowGrad = ctx.createRadialGradient(
        footGroundX + sm.hipShiftX * 0.18,
        footGroundY,
        shadowRadY * 0.16,
        footGroundX + sm.hipShiftX * 0.18,
        footGroundY,
        shadowRadX
      );
      shadowGrad.addColorStop(0, 'rgba(3, 1, 8, 0.86)');
      shadowGrad.addColorStop(0.55, 'rgba(6, 4, 14, 0.48)');
      shadowGrad.addColorStop(1, 'rgba(6, 4, 14, 0)');

      ctx.save();
      ctx.translate(footGroundX + sm.hipShiftX * 0.18, footGroundY);
      ctx.scale(1, shadowRadY / Math.max(1, shadowRadX));
      ctx.beginPath();
      ctx.arc(0, 0, shadowRadX, 0, Math.PI * 2);
      ctx.fillStyle = shadowGrad;
      ctx.fill();
      ctx.restore();

      // Tight soft dark sole-to-floor contact patches directly beneath BOTH left & right shoes
      const drawSoleContactShadow = (sx: number) => {
        const soleRx = Math.max(logicalH * 0.03, rigAsset.joints.footSpreadWidth * 0.27);
        const soleRy = Math.max(4.2, logicalH * 0.0088);
        const soleGrad = ctx.createRadialGradient(sx, footGroundY, 1, sx, footGroundY, soleRx);
        soleGrad.addColorStop(0, 'rgba(2, 1, 6, 0.96)');
        soleGrad.addColorStop(0.54, 'rgba(5, 3, 12, 0.66)');
        soleGrad.addColorStop(1, 'rgba(5, 3, 12, 0)');
        ctx.save();
        ctx.translate(sx, footGroundY);
        ctx.scale(1, soleRy / soleRx);
        ctx.beginPath();
        ctx.arc(0, 0, soleRx, 0, Math.PI * 2);
        ctx.fillStyle = soleGrad;
        ctx.fill();
        ctx.restore();
      };
      drawSoleContactShadow(leftShoeX);
      drawSoleContactShadow(rightShoeX);

      // Helper to compute smooth continuous spine displacement at normalized height v (0 = top, 1 = shoe sole)
      const getSpineOffsetAtV = (v: number): { dx: number; dy: number; scaleX: number } => {
        // Feet (v >= 0.91) are 100% pinned to the floor!
        if (v >= 0.91) {
          return { dx: 0, dy: 0, scaleX: 1 };
        }
        // Ankles -> Hips (0.46 .. 0.91): contrapposto weight shift smooth curve
        if (v >= 0.46) {
          const legT = (0.91 - v) / 0.45; // 0 at ankle, 1 at hip
          const smoothLeg = Math.sin(legT * Math.PI * 0.5);
          return {
            dx: sm.hipShiftX * smoothLeg,
            dy: Math.abs(sm.hipShiftX) * 0.05 * smoothLeg,
            scaleX: 1,
          };
        }
        // Hips -> Shoulders/Neck (0.0 .. 0.46): smooth hip sway + conversational torso & phrasing lean + calm chest breathing
        const rawUpper = Math.min(1, Math.max(0, (0.46 - v) / 0.28)); // 0 at hip, 1 at shoulder
        const upperT = rawUpper * rawUpper * (3 - 2 * rawUpper);
        const dx =
          sm.hipShiftX * (1 - upperT * 0.35) +
          (sm.torsoLeanX + sm.gestureLeanX) * upperT;
        const dy = sm.shoulderLiftY * upperT;
        const chestBand =
          v > 0.2 && v < 0.4 ? Math.sin(((v - 0.2) / 0.2) * Math.PI) : 0;
        const turnPerspective = 1 - Math.abs(sm.lookDir) * 0.035 * upperT;
        return {
          dx,
          dy,
          scaleX: turnPerspective + (chestScaleX - 1) * chestBand,
        };
      };

      // 2. Render Unified Seamless Full-Body Skeletal Mesh (Zero Leg Cropping)
      const STRIPS = 36;
      const stripH = rigAsset.height / STRIPS;
      for (let s = 0; s < STRIPS; s++) {
        const sy = s * stripH;
        const sh = Math.min(
          bodyCoreCanvas.height - sy,
          rigAsset.height - sy,
          stripH + 1.1
        );
        const sw = Math.min(bodyCoreCanvas.width, rigAsset.width);
        if (sw <= 0 || sh <= 0) continue;
        const vMid = (sy + sh * 0.5) / rigAsset.height;
        const { dx, dy, scaleX } = getSpineOffsetAtV(vMid);
        const drawY = originY + sy + dy;
        const drawH = sh;
        const drawW = rigAsset.width * scaleX;
        const drawX = originX + dx - (drawW - rigAsset.width) * 0.5;

        if (drawW > 0 && drawH > 0) {
          ctx.drawImage(bodyCoreCanvas, 0, sy, sw, sh, drawX, drawY, drawW, drawH);
        }
      }

      // 3. Render Independent Articulated Head & Neck Layer + Live Facial Expressions & Lip-Sync!
      const neckSpine = getSpineOffsetAtV(rigAsset.joints.neckY / rigAsset.height);
      const neckScreenX = originX + rigAsset.joints.neckX + neckSpine.dx;
      const neckScreenY =
        originY + rigAsset.joints.neckY + neckSpine.dy + sm.headNodY * 0.45;

      ctx.save();
      ctx.translate(neckScreenX, neckScreenY);
      ctx.rotate(sm.headAngle);
      // Perspective head turn: 3D yaw foreshortening and translation toward the conversational partner
      const turnSquashX = 1 - Math.abs(sm.lookDir) * 0.052;
      ctx.scale(turnSquashX, 1);
      ctx.translate(
        -rigAsset.joints.neckX + sm.lookDir * 7.5,
        -rigAsset.joints.neckY + sm.headNodY * 0.55
      );

      // Base Head & Hair Artwork
      ctx.drawImage(headCanvas, 0, 0);

      const fc = rigAsset.face;

      // 4A. PRISTINE 3D STUDIO EYE GAZE & NATURAL FACE-TO-FACE ORIENTATION
      // Characters look directly and naturally toward each other via 3D head yaw rotation,
      // neck articulation, contrapposto weight shifts, and camera perspective framing.
      // The authentic high-definition 2D illustrated eye rendering on headCanvas remains 100% crisp,
      // anatomically aligned, and completely unwarped (zero cross-eyed synthetic artifacts).

      // 4B. Natural 2D Eyelid Blink (Zero Floating White Dots Above Eyelids, Zero Double-Lash / Extra-Eye Artifacts!)
      // When eyes are open, 100% of the character's crisp 2D illustrated eyes, lashes & catchlights remain untouched.
      if (
        fc.facialAnimationEnabled &&
        !fc.hasSunglasses &&
        !fc.hasGlasses &&
        blinkAmount > 0.14 &&
        closedEyesCanvas.width > 0 &&
        closedEyesCanvas.height > 0
      ) {
        const eb = rigAsset.closedEyesBox;
        // Snappy human upper-lid sweep: smoothly reveals the feathered 2D closed eyelid from top crease to lower lash line
        const closeProgress = Math.min(1, (blinkAmount - 0.14) / 0.72);
        const safeEbW = Math.min(closedEyesCanvas.width, eb.width);
        const revealH = Math.min(closedEyesCanvas.height, eb.height * closeProgress);
        if (safeEbW >= 1 && revealH >= 1) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, closeProgress * 1.25);
          ctx.drawImage(
            closedEyesCanvas,
            0,
            0,
            safeEbW,
            revealH,
            eb.x,
            eb.y,
            safeEbW,
            revealH
          );
          ctx.restore();
        }
      }

      // 4C. Clean Symmetrical Vertical-Only Lower-Lip Micro-Animation
      // Strictly centered at (fc.mouthX, fc.mouthY) with ZERO horizontal X shift, ZERO rotation, and ZERO skew.
      // Upper lip, nose, cheeks, and eyes stay 100% stationary; snaps cleanly back to 0 when silent.
      if (
        fc.mouthAnimationEnabled &&
        isSpeakingNow &&
        sm.mouthFrame > 0 &&
        sm.mouthOpen > 0.04
      ) {
        const jb = rigAsset.jawPatchBox;
        const openT = Math.min(1, Math.max(0, sm.mouthOpen));
        const isMediumFrame = sm.mouthFrame === 2;
        const dropY = Math.min(
          jb.maxDropPx,
          Math.max(1.6, jb.maxDropPx * (0.34 + openT * 0.66))
        );
        const lipScaleY = 1 + openT * 0.085;
        const halfW = Math.max(3.0, fc.mouthWidth * (isMediumFrame ? 0.34 : 0.27));
        const topAnchorY = fc.mouthY;
        const bottomCavityY = topAnchorY + dropY;

        // 1. Subtle, strictly symmetrical inner mouth parting directly beneath the stationary upper lip center
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(fc.mouthX - halfW, topAnchorY);
        ctx.quadraticCurveTo(fc.mouthX, topAnchorY, fc.mouthX + halfW, topAnchorY);
        ctx.quadraticCurveTo(fc.mouthX, bottomCavityY + 0.5, fc.mouthX - halfW, topAnchorY);
        ctx.closePath();

        const cavityGrad = ctx.createLinearGradient(
          fc.mouthX,
          topAnchorY,
          fc.mouthX,
          bottomCavityY + 0.5
        );
        cavityGrad.addColorStop(0, fc.cavityDarkCss);
        cavityGrad.addColorStop(0.65, fc.cavityMidCss);
        cavityGrad.addColorStop(1, fc.cavityDarkCss);
        ctx.globalAlpha = isMediumFrame ? 0.92 : 0.84;
        ctx.fillStyle = cavityGrad;
        ctx.fill();
        ctx.restore();

        // 2. Pure vertical-only downward drop + subtle scaleY of the character's own symmetric lower-lip patch
        if (lowerJawCanvas.width > 0 && lowerJawCanvas.height > 0 && jb.width > 0 && jb.height > 0) {
          ctx.save();
          ctx.translate(fc.mouthX, topAnchorY + dropY);
          ctx.scale(1, lipScaleY);
          ctx.translate(-fc.mouthX, -topAnchorY);
          ctx.drawImage(lowerJawCanvas, jb.x, jb.y, jb.width, jb.height);
          ctx.restore();
        }
      }

      ctx.restore(); // end head transform
      ctx.restore(); // end DPR scale

      if (isSceneActive) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    if (isSceneActive) {
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      // Render a single clean grounded idle frame when slide is pre-mounted adjacent to viewport
      renderFrame(performance.now());
    }
    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [rigAsset, stageMetrics, characterId, compactPreview, isSceneActive]);

  return (
    <div
      onClick={onSelectCharacter ? () => onSelectCharacter(characterId) : undefined}
      role={onSelectCharacter ? 'button' : undefined}
      tabIndex={onSelectCharacter ? 0 : undefined}
      onKeyDown={
        onSelectCharacter
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectCharacter(characterId);
              }
            }
          : undefined
      }
      aria-label={onSelectCharacter ? `Interact with ${displayName}` : displayName}
      className={`relative flex items-end justify-center select-none w-full h-full overflow-visible origin-bottom outline-none ring-0 focus:outline-none focus-visible:outline-none focus-visible:ring-0 ${
        onSelectCharacter ? 'cursor-pointer' : ''
      } transition-transform duration-300 ${
        isFocusSpeaker && !compactPreview ? 'z-20' : 'z-10'
      } ${!compactPreview && microPulseClass ? microPulseClass : ''}`}
    >
      {loadFailed ? (
        <div className="h-[85%] aspect-[1/2] rounded-2xl bg-gradient-to-b from-[#261638] to-[#110a1a] border border-white/15 flex flex-col items-center justify-center p-3 text-center">
          <span className="text-sm font-bold text-white">{displayName}</span>
          <span className="text-[11px] text-slate-300 mt-1">{member.moniker}</span>
        </div>
      ) : (
        <div
          className={`relative flex items-end justify-center overflow-visible ${
            compactPreview ? 'w-full h-full' : 'h-full w-fit shrink-0'
          }`}
        >
          {/* Live Speaking & Replay Button Anchored Directly Centered Above Character's Head */}
          {(isActivelySpeakingAudio || (isFocusSpeaker && Boolean(onReplayVoice))) && !compactPreview && (
            <button
              type="button"
              onClick={
                onReplayVoice
                  ? (e) => {
                      e.stopPropagation();
                      onReplayVoice();
                    }
                  : undefined
              }
              title={onReplayVoice ? `Speak / Replay ${displayName}'s line` : `${displayName} speaking`}
              aria-label={onReplayVoice ? `Replay ${displayName}'s line` : `${displayName} speaking`}
              style={{
                left: `${headAnchor.leftPct}%`,
                top: `max(6px, calc(${headAnchor.topPct}% - 20px))`,
              }}
              className={`absolute -translate-x-1/2 z-30 px-2.5 py-0.5 rounded-md bg-black/85 backdrop-blur-sm border flex items-center gap-1.5 shadow-lg transition-colors ${
                isActivelySpeakingAudio
                  ? 'border-[#ec4899]/70'
                  : 'border-white/25 hover:border-[#ec4899]/80'
              } ${
                onReplayVoice ? 'pointer-events-auto cursor-pointer active:scale-95' : 'pointer-events-none'
              }`}
            >
              <span className="text-[10px] sm:text-[11px] font-bold text-white tracking-wide whitespace-nowrap">
                {displayName}
              </span>
              <span
                className={`flex items-end gap-0.5 h-2.5 ${isActivelySpeakingAudio ? 'animate-pulse' : 'opacity-85'}`}
                aria-hidden="true"
              >
                <span className="w-0.5 h-2 bg-[#ec4899] rounded-full" />
                <span className="w-0.5 h-2.5 bg-amber-300 rounded-full" />
                <span className="w-0.5 h-1.5 bg-[#ec4899] rounded-full" />
              </span>
            </button>
          )}

          <canvas
            ref={canvasRef}
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            className={`${
              compactPreview
                ? 'w-full h-full max-w-full max-h-full object-contain object-bottom'
                : 'h-full w-auto max-w-none shrink-0'
            } block pointer-events-none drop-shadow-[0_0_8px_rgba(0,0,0,0.34)]`}
          />
        </div>
      )}
    </div>
  );
};
