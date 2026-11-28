import React, { useEffect, useMemo, useRef, useState } from 'react';
import { VENUES } from '../data/venuesAndStore';
import { CAST_ROSTER } from '../data/charactersAndVoices';
import { audioEngine, MouthViseme } from '../services/audioAndVoice';
import {
  cutsceneMusicEngine,
  CutsceneMusicMood,
  CutsceneSfxCue,
} from '../services/cutsceneMusicEngine';
import { AnimatedCastCharacter, StageSlot } from './AnimatedCastCharacter';
import { CharacterId, EmotionState, GestureState, VenueId } from '../types/game';

interface TrailerModeOverlayProps {
  isMuted: boolean;
  bgmVolume: number;
  sfxVolume: number;
  onFinish: () => void;
}

interface TrailerCastMember {
  id: CharacterId;
  slot: StageSlot;
  emotion: EmotionState;
  gesture: GestureState;
  isSpeaker?: boolean;
  targetSlot?: StageSlot;
}

interface TrailerBeat {
  id: string;
  durationMs: number;
  venueId: VenueId;
  layout: 'title_open' | 'cutscene' | 'choice_prompt' | 'end_card';
  eyebrow: string;
  headline: string;
  speakerName?: string;
  quote?: string;
  choices?: [string, string];
  highlightChoiceIndex?: 0 | 1;
  cast: TrailerCastMember[];
  zoomDir: 'in' | 'out' | 'pan_left' | 'pan_right';
  musicMood?: CutsceneMusicMood;
  sfxCue?: CutsceneSfxCue;
  accentHex: string;
}

// Exactly 30,000 ms (30.0 seconds) fast-paced highlight showcase
const TRAILER_BEATS: TrailerBeat[] = [
  {
    id: 'beat_title_open',
    durationMs: 3500,
    venueId: VenueId.MANSION_DRIVEWAY,
    layout: 'title_open',
    eyebrow: 'FROM THE STREETS TO THE SUITES',
    headline: 'BADDIES TO BOARDROOMS',
    cast: [
      { id: 'carmen', slot: 'left', emotion: 'confident', gesture: 'hands_on_hips', targetSlot: 'right' },
      { id: 'amara', slot: 'right', emotion: 'scheming', gesture: 'leaning_in', targetSlot: 'left' },
    ],
    zoomDir: 'in',
    musicMood: 'hiphop_empire',
    sfxCue: 'bass_drop',
    accentHex: '#ec4899',
  },
  {
    id: 'beat_foyer_cutscene',
    durationMs: 4000,
    venueId: VenueId.GRAND_FOYER,
    layout: 'cutscene',
    eyebrow: 'DRAMATIC CUTSCENES',
    headline: 'GRAND FOYER TAKEOVER',
    speakerName: CAST_ROSTER.jayda?.name || 'Jayda',
    quote:
      'You walked through these marble doors thinking it was a reality show. Welcome to a hostile takeover.',
    cast: [
      { id: 'jayda', slot: 'left', emotion: 'confident', gesture: 'pointing', isSpeaker: true, targetSlot: 'right' },
      { id: 'carmen', slot: 'center', emotion: 'amused', gesture: 'hands_on_hips', targetSlot: 'left' },
      { id: 'saige', slot: 'right', emotion: 'angry', gesture: 'leaning_in', targetSlot: 'left' },
    ],
    zoomDir: 'pan_right',
    sfxCue: 'suspense_hit',
    accentHex: '#eab308',
  },
  {
    id: 'beat_boardroom_reveal',
    durationMs: 4300,
    venueId: VenueId.BOARDROOM_COURT,
    layout: 'cutscene',
    eyebrow: 'BOARDROOM REVEALS',
    headline: 'CLAUSE 15-C EXPOSED',
    speakerName: CAST_ROSTER.amara?.name || 'Amara',
    quote:
      'Read the fine print out loud. Every signature in this boardroom just shifted majority ownership.',
    cast: [
      { id: 'amara', slot: 'left', emotion: 'confident', gesture: 'pointing', isSpeaker: true, targetSlot: 'right' },
      { id: 'monique', slot: 'center', emotion: 'scheming', gesture: 'leaning_in', targetSlot: 'right' },
      { id: 'priya', slot: 'right', emotion: 'shocked', gesture: 'shrugging', targetSlot: 'left' },
    ],
    zoomDir: 'in',
    musicMood: 'boardroom_tension',
    sfxCue: 'suspense_hit',
    accentHex: '#f59e0b',
  },
  {
    id: 'beat_boardroom_choice',
    durationMs: 4200,
    venueId: VenueId.BOARDROOM_COURT,
    layout: 'choice_prompt',
    eyebrow: 'EVERY CHOICE CHANGES THE EMPIRE',
    headline: 'MAKE YOUR BOARDROOM MOVE',
    choices: [
      'DROP THE RECEIPTS LIVE — Expose the hidden clause on camera',
      'LOCK THE SILENT VOTE — Buy out the controlling shares tonight',
    ],
    highlightChoiceIndex: 0,
    cast: [
      { id: 'carmen', slot: 'left', emotion: 'scheming', gesture: 'leaning_in', targetSlot: 'right' },
      { id: 'monique', slot: 'right', emotion: 'confident', gesture: 'hands_on_hips', targetSlot: 'left' },
    ],
    zoomDir: 'out',
    sfxCue: 'laptop_chime',
    accentHex: '#f59e0b',
  },
  {
    id: 'beat_vip_lounge_faceoff',
    durationMs: 4300,
    venueId: VenueId.VIP_LOUNGE,
    layout: 'cutscene',
    eyebrow: 'VIP LOUNGE FACE-OFFS',
    headline: 'VELVET BOOTH COLLISION',
    speakerName: CAST_ROSTER.jayda?.name || 'Jayda',
    quote:
      "Don't whisper my name across velvet booths when you can't survive five seconds at my table!",
    cast: [
      { id: 'jayda', slot: 'left', emotion: 'angry', gesture: 'clapping_back', isSpeaker: true, targetSlot: 'right' },
      { id: 'lexi', slot: 'center', emotion: 'shocked', gesture: 'shrugging', targetSlot: 'left' },
      { id: 'nyx', slot: 'right', emotion: 'angry', gesture: 'pointing', targetSlot: 'left' },
    ],
    zoomDir: 'pan_left',
    musicMood: 'lounge_drama',
    sfxCue: 'crowd_gasp',
    accentHex: '#ec4899',
  },
  {
    id: 'beat_reunion_choice',
    durationMs: 4000,
    venueId: VenueId.REUNION_STAGE,
    layout: 'choice_prompt',
    eyebrow: 'PRIME-TIME REUNION STAGE',
    headline: 'SETTLE IT UNDER THE SPOTLIGHTS',
    choices: [
      'AIR THE UNEDITED TAPE — Bring out the secret receipt wall',
      'CLAIM THE FRANCHISE CROWN — Seal the Season Finale takeover',
    ],
    highlightChoiceIndex: 1,
    cast: [
      { id: 'saige', slot: 'left', emotion: 'angry', gesture: 'pointing', targetSlot: 'center' },
      { id: 'tiana', slot: 'center', emotion: 'confident', gesture: 'clapping_back', isSpeaker: true, targetSlot: 'right' },
      { id: 'diamond', slot: 'right', emotion: 'amused', gesture: 'hands_on_hips', targetSlot: 'center' },
    ],
    zoomDir: 'in',
    musicMood: 'investor_showdown',
    sfxCue: 'bass_drop',
    accentHex: '#eab308',
  },
  {
    id: 'beat_empire_climax',
    durationMs: 2900,
    venueId: VenueId.PENTHOUSE_APARTMENT,
    layout: 'cutscene',
    eyebrow: '25 SEASONS · 300 EPISODES',
    headline: 'OWN THE BOARDROOM',
    speakerName: CAST_ROSTER.carmen?.name || 'Carmen',
    quote: 'They brought drama. We brought deeds.',
    cast: [
      { id: 'monique', slot: 'left', emotion: 'confident', gesture: 'hands_on_hips', targetSlot: 'center' },
      { id: 'carmen', slot: 'center', emotion: 'confident', gesture: 'pointing', isSpeaker: true, targetSlot: 'solo' },
      { id: 'amara', slot: 'right', emotion: 'confident', gesture: 'leaning_in', targetSlot: 'center' },
    ],
    zoomDir: 'out',
    musicMood: 'rooftop_finale',
    sfxCue: 'bass_drop',
    accentHex: '#38bdf8',
  },
  {
    id: 'beat_end_card',
    durationMs: 2800,
    venueId: VenueId.ROOFTOP_RESTAURANT,
    layout: 'end_card',
    eyebrow: 'DRAMA. POWER. OWNERSHIP.',
    headline: 'BADDIES TO BOARDROOMS',
    cast: [],
    zoomDir: 'in',
    accentHex: '#ec4899',
  },
];

export const TrailerModeOverlay: React.FC<TrailerModeOverlayProps> = ({
  isMuted,
  bgmVolume,
  sfxVolume,
  onFinish,
}) => {
  const [beatIndex, setBeatIndex] = useState(0);
  const [beatProgress, setBeatProgress] = useState(0);
  const [flashWhite, setFlashWhite] = useState(false);
  const [mouthPulse, setMouthPulse] = useState<{ level: number; viseme: MouthViseme }>({
    level: 0,
    viseme: 'rest',
  });
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const lastTouchTapRef = useRef<number>(0);

  const activeBeat = TRAILER_BEATS[Math.min(beatIndex, TRAILER_BEATS.length - 1)];
  const venue = VENUES[activeBeat.venueId] || VENUES[VenueId.GRAND_FOYER];

  // Stop any active game voice lines & configure dramatic trailer soundtrack
  useEffect(() => {
    audioEngine.stopSpeech();
    cutsceneMusicEngine.unlock();
    cutsceneMusicEngine.setMuted(isMuted);
    cutsceneMusicEngine.setVolumes(Math.max(0.24, bgmVolume), Math.max(0.42, sfxVolume));

    // Preload all trailer backdrop images immediately so cuts are instant with zero blank frames
    TRAILER_BEATS.forEach((b) => {
      const url = VENUES[b.venueId]?.backgroundUrl;
      if (url) {
        const img = new Image();
        img.src = url;
      }
    });

    return () => {
      cutsceneMusicEngine.stopMusic();
    };
  }, [isMuted, bgmVolume, sfxVolume]);

  // Invisible Escape key exit (no visible UI buttons during recording)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cutsceneMusicEngine.stopMusic();
        onFinishRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Trigger per-beat music mood, punchy transition flash & SFX
  useEffect(() => {
    if (activeBeat.musicMood) {
      cutsceneMusicEngine.startMood(activeBeat.musicMood);
    }
    if (activeBeat.sfxCue) {
      cutsceneMusicEngine.playSfx(activeBeat.sfxCue);
    }
    if (beatIndex > 0) {
      setFlashWhite(true);
      const ft = window.setTimeout(() => setFlashWhite(false), 120);
      return () => window.clearTimeout(ft);
    }
    return undefined;
  }, [beatIndex, activeBeat]);

  // Fade music cleanly during the final end card
  useEffect(() => {
    if (activeBeat.layout === 'end_card') {
      const fadeTimer = window.setTimeout(() => {
        cutsceneMusicEngine.fadeOutAndStop(750);
      }, 1700);
      return () => window.clearTimeout(fadeTimer);
    }
    return undefined;
  }, [activeBeat]);

  // Master 30-second precision timeline scheduler
  useEffect(() => {
    const startMs = performance.now();
    const beatStarts: number[] = [];
    let acc = 0;
    for (let i = 0; i < TRAILER_BEATS.length; i++) {
      beatStarts.push(acc);
      acc += TRAILER_BEATS[i].durationMs;
    }
    const totalDurationMs = acc; // 30,000 ms

    let rafId = 0;
    let finished = false;
    let lastBeatIdx = 0;
    let lastMouthTick = 0;

    const tick = (nowMs: number) => {
      if (finished) return;
      const elapsed = nowMs - startMs;

      if (elapsed >= totalDurationMs) {
        finished = true;
        cutsceneMusicEngine.stopMusic();
        onFinishRef.current();
        return;
      }

      let currentIdx = TRAILER_BEATS.length - 1;
      for (let i = 0; i < TRAILER_BEATS.length; i++) {
        if (elapsed < beatStarts[i] + TRAILER_BEATS[i].durationMs) {
          currentIdx = i;
          break;
        }
      }

      const b = TRAILER_BEATS[currentIdx];
      const localElapsed = Math.max(0, elapsed - beatStarts[currentIdx]);
      const localProg = Math.min(1, localElapsed / Math.max(1, b.durationMs));

      if (currentIdx !== lastBeatIdx) {
        lastBeatIdx = currentIdx;
        setBeatIndex(currentIdx);
      }
      setBeatProgress(localProg);

      // Rhythmic lip-sync pulse for the featured speaker on talking showcase beats
      const hasSpeaker = b.cast.some((c) => c.isSpeaker);
      if (hasSpeaker && localProg > 0.08 && localProg < 0.88) {
        if (nowMs - lastMouthTick >= 115) {
          lastMouthTick = nowMs;
          const phase = Math.floor(localElapsed / 140) % 6;
          if (phase === 0 || phase === 4) {
            setMouthPulse({ level: 0, viseme: 'rest' });
          } else if (phase === 2 || phase === 5) {
            setMouthPulse({ level: 0.78, viseme: 'wide' });
          } else {
            setMouthPulse({ level: 0.45, viseme: 'mid' });
          }
        }
      } else if (nowMs - lastMouthTick >= 115) {
        lastMouthTick = nowMs;
        setMouthPulse({ level: 0, viseme: 'rest' });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      finished = true;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Smooth Ken Burns camera motion per beat
  const bgTransform = useMemo(() => {
    const p = beatProgress;
    if (activeBeat.zoomDir === 'in') {
      const s = 1.03 + p * 0.09;
      return `scale(${s.toFixed(4)})`;
    }
    if (activeBeat.zoomDir === 'out') {
      const s = 1.12 - p * 0.08;
      return `scale(${s.toFixed(4)})`;
    }
    if (activeBeat.zoomDir === 'pan_left') {
      const tx = 1.8 - p * 3.6;
      return `scale(1.09) translateX(${tx.toFixed(2)}%)`;
    }
    const tx = -1.8 + p * 3.6;
    return `scale(1.09) translateX(${tx.toFixed(2)}%)`;
  }, [activeBeat.zoomDir, beatProgress]);

  const activeSpeakerMember = activeBeat.cast.find((c) => c.isSpeaker);
  const activeSpeakerSlot: StageSlot | null = activeSpeakerMember?.slot || null;
  const choiceRevealed = activeBeat.layout === 'choice_prompt' && beatProgress >= 0.42;

  return (
    <div
      className="fixed inset-0 z-[150] bg-black overflow-hidden select-none cursor-none"
      onDoubleClick={() => {
        cutsceneMusicEngine.stopMusic();
        onFinishRef.current();
      }}
      onTouchEnd={() => {
        const now = Date.now();
        if (now - lastTouchTapRef.current < 320) {
          lastTouchTapRef.current = 0;
          cutsceneMusicEngine.stopMusic();
          onFinishRef.current();
        } else {
          lastTouchTapRef.current = now;
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Full-bleed animated venue backdrop */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          key={activeBeat.id}
          src={venue.backgroundUrl}
          alt=""
          draggable={false}
          style={{ transform: bgTransform }}
          className="w-full h-full object-cover object-center transition-opacity duration-200 will-change-transform"
        />
        {/* Cinematic vignette + color grading */}
        <div
          className="absolute inset-0"
          style={{
            background:
              activeBeat.layout === 'end_card'
                ? 'radial-gradient(circle at 50% 45%, rgba(236,72,153,0.22) 0%, rgba(12,6,22,0.86) 52%, rgba(4,2,10,0.97) 100%)'
                : 'linear-gradient(180deg, rgba(6,3,14,0.68) 0%, rgba(6,3,14,0.16) 30%, rgba(6,3,14,0.2) 60%, rgba(5,2,12,0.92) 100%)',
          }}
        />
      </div>

      {/* Cinematic top & bottom letterbox bars for clean widescreen promo look */}
      <div className="pointer-events-none absolute top-0 inset-x-0 h-[6dvh] sm:h-[7dvh] bg-black z-30" />
      <div className="pointer-events-none absolute bottom-0 inset-x-0 h-[6dvh] sm:h-[7dvh] bg-black z-30" />

      {/* Crisp cinema beat-cut flash */}
      <div
        className={`pointer-events-none absolute inset-0 bg-white z-40 transition-opacity duration-150 ${
          flashWhite ? 'opacity-25' : 'opacity-0'
        }`}
      />

      {/* Active Cast Showcase Stage */}
      {activeBeat.cast.length > 0 && (
        <div className="absolute inset-x-0 bottom-[6dvh] sm:bottom-[7dvh] top-[14dvh] z-10 flex items-end justify-center pointer-events-none px-2 sm:px-8">
          <div className="w-full max-w-5xl h-full flex items-end justify-center gap-1 sm:gap-4">
            {activeBeat.cast.map((actor) => {
              const isSpeaker = Boolean(actor.isSpeaker);
              const isThreeUp = activeBeat.cast.length === 3;
              return (
                <div
                  key={`${activeBeat.id}_${actor.id}`}
                  className={`relative h-[74dvh] sm:h-[78dvh] flex items-end justify-center transition-transform duration-500 ${
                    isThreeUp ? 'w-[34%] max-w-[300px]' : 'w-[46%] max-w-[360px]'
                  } ${isSpeaker ? 'scale-[1.04] z-20' : 'scale-[0.97] z-10'}`}
                >
                  <AnimatedCastCharacter
                    characterId={actor.id}
                    stageSlot={actor.slot}
                    activeSpeakerSlot={activeSpeakerSlot}
                    targetSlot={actor.targetSlot || null}
                    isFocusSpeaker={isSpeaker}
                    isActivelySpeakingAudio={isSpeaker && mouthPulse.level > 0.05}
                    mouthLevel={isSpeaker ? mouthPulse.level : 0}
                    mouthViseme={isSpeaker ? mouthPulse.viseme : 'rest'}
                    emotion={actor.emotion}
                    speakerEmotion={activeSpeakerMember?.emotion || actor.emotion}
                    isDirectListener={!isSpeaker}
                    gesture={actor.gesture}
                    venueId={activeBeat.venueId}
                    venueAccentHex={activeBeat.accentHex}
                    isSceneActive={true}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Layout 1: Dramatic Title Open */}
      {activeBeat.layout === 'title_open' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
          <div
            className="px-4 py-1 rounded-full bg-black/70 border text-[11px] sm:text-xs font-extrabold tracking-[0.28em] uppercase mb-3 shadow-xl"
            style={{ borderColor: `${activeBeat.accentHex}88`, color: '#f9a8d4' }}
          >
            {activeBeat.eyebrow}
          </div>
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.95)] leading-none">
            BADDIES{' '}
            <span className="bg-gradient-to-r from-[#f472b6] via-[#fbbf24] to-[#ec4899] bg-clip-text text-transparent">
              TO
            </span>{' '}
            BOARDROOMS
          </h1>
          <div className="mt-3 h-1 w-28 rounded-full bg-gradient-to-r from-[#ec4899] via-[#fbbf24] to-[#a855f7] shadow-lg" />
        </div>
      )}

      {/* Layout 2: Fast-Paced Cutscene / Boardroom / VIP Face-Off Overlay */}
      {activeBeat.layout === 'cutscene' && (
        <>
          <div className="absolute top-[9dvh] inset-x-0 z-20 flex flex-col items-center text-center px-4 pointer-events-none">
            <span
              className="px-3.5 py-1 rounded-full bg-black/75 border text-[10px] sm:text-xs font-extrabold tracking-[0.26em] uppercase shadow-lg"
              style={{ borderColor: `${activeBeat.accentHex}88`, color: activeBeat.accentHex }}
            >
              {activeBeat.eyebrow}
            </span>
            <h2 className="mt-1.5 text-2xl sm:text-4xl font-black tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)] uppercase">
              {activeBeat.headline}
            </h2>
          </div>

          {activeBeat.quote && (
            <div className="absolute bottom-[9.5dvh] inset-x-0 z-20 flex justify-center px-4 pointer-events-none">
              <div className="w-full max-w-2xl rounded-2xl bg-black/80 backdrop-blur-md border border-white/15 px-5 py-3.5 shadow-2xl">
                {activeBeat.speakerName && (
                  <div
                    className="text-[11px] font-black uppercase tracking-[0.2em] mb-1"
                    style={{ color: activeBeat.accentHex }}
                  >
                    {activeBeat.speakerName}
                  </div>
                )}
                <p className="text-sm sm:text-lg font-bold text-white leading-snug">
                  “{activeBeat.quote}”
                </p>
              </div>
            </div>
          )}
        </>
      )}

      {/* Layout 3: High-Stakes Choice Prompt Showcase */}
      {activeBeat.layout === 'choice_prompt' && activeBeat.choices && (
        <>
          <div className="absolute top-[9dvh] inset-x-0 z-20 flex flex-col items-center text-center px-4 pointer-events-none">
            <span
              className="px-3.5 py-1 rounded-full bg-black/75 border text-[10px] sm:text-xs font-extrabold tracking-[0.26em] uppercase shadow-lg"
              style={{ borderColor: `${activeBeat.accentHex}88`, color: activeBeat.accentHex }}
            >
              {activeBeat.eyebrow}
            </span>
            <h2 className="mt-1.5 text-2xl sm:text-4xl font-black tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)] uppercase">
              {activeBeat.headline}
            </h2>
          </div>

          <div className="absolute bottom-[9.5dvh] inset-x-0 z-20 flex justify-center px-4 pointer-events-none">
            <div className="w-full max-w-xl space-y-2.5">
              {activeBeat.choices.map((label, idx) => {
                const isSelected =
                  choiceRevealed && activeBeat.highlightChoiceIndex === idx;
                return (
                  <div
                    key={label}
                    className={`rounded-xl px-4 py-3 border backdrop-blur-md transition-all duration-300 shadow-2xl flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#ec4899]/90 via-[#db2777]/85 to-[#f59e0b]/85 border-amber-200 scale-[1.03] text-white'
                        : 'bg-black/80 border-white/20 text-slate-100'
                    }`}
                  >
                    <span className="text-xs sm:text-sm font-extrabold tracking-wide leading-snug">
                      {label}
                    </span>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                        isSelected
                          ? 'bg-black/35 text-amber-200'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {isSelected ? 'LOCKED IN' : `CHOICE ${idx + 1}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Layout 4: Clean Promo End Card */}
      {activeBeat.layout === 'end_card' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
          <div className="text-[11px] sm:text-sm font-extrabold tracking-[0.34em] uppercase text-amber-300 mb-3">
            {activeBeat.eyebrow}
          </div>
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight text-white drop-shadow-[0_8px_32px_rgba(236,72,153,0.45)] leading-none">
            BADDIES{' '}
            <span className="bg-gradient-to-r from-[#f472b6] via-[#fbbf24] to-[#ec4899] bg-clip-text text-transparent">
              TO
            </span>{' '}
            BOARDROOMS
          </h1>
          <div className="mt-5 px-6 py-2 rounded-full bg-gradient-to-r from-[#ec4899] to-[#f59e0b] text-white text-xs sm:text-sm font-black tracking-[0.26em] uppercase shadow-[0_0_30px_rgba(236,72,153,0.6)]">
            PLAY NOW
          </div>
          <p className="mt-6 text-[11px] font-semibold tracking-wider text-slate-300/80">
            © 2026 Tyshea Carter. All Rights Reserved.
          </p>
        </div>
      )}
    </div>
  );
};
