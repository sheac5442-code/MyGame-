/**
 * Self-contained procedural Web Audio API Sound Effects (SFX) & Ambient Room Tone Engine.
 * 100% offline/local — zero external .mp3 files, zero API calls, zero TTS/voice synthesis.
 * Unlocks AudioContext cleanly on the player's very first tap, click, or keydown.
 */

import { backgroundMusicEngine } from './backgroundMusicEngine';
import {
  getDecodedLocalAudioBuffer,
  LocalAudioSfxKey,
  warmLocalAudioBuffersForContext,
} from './localAssetLoader';

export type AmbientSceneType = 'indoor' | 'city' | 'night' | 'none';

export interface BeatSfxContext {
  text?: string;
  voiceDirection?: string;
  emotion?: string;
  gesture?: string;
  cameraEffect?: string;
  venueId?: string;
  isCliffhanger?: boolean;
  speakerId?: string;
}

type MuteListener = (muted: boolean) => void;
type UnlockListener = (unlocked: boolean) => void;

const MUTE_STORAGE_KEY = 'b2b_sfx_muted_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private sfxVolume = 0.85;
  private ambientVolume = 0.35;
  private unlocked = false;

  private muteListeners = new Set<MuteListener>();
  private unlockListeners = new Set<UnlockListener>();

  // Ambient scene graph state
  private currentAmbientType: AmbientSceneType = 'none';
  private activeAmbientNodes: AudioNode[] = [];
  private ambientCricketInterval: number | null = null;
  private ambientTrafficInterval: number | null = null;

  // Cooldown tracking so overlapping ticks/cues stay crisp and pleasant
  private lastTickTs = 0;
  private lastContextCueTs = 0;

  // Persistent browser audio session keep-alive (prevents iOS Safari / Android / desktop mid-episode suspension)
  private keepAliveAudioEl: HTMLAudioElement | null = null;
  private keepAliveAudioUnlocked = false;
  private keepAliveIntervalId: number | null = null;

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = window.localStorage.getItem(MUTE_STORAGE_KEY);
        if (stored === 'true') {
          this.muted = true;
        }
      }
    } catch {
      // ignore storage failures
    }
    this.installFirstGestureUnlock();
  }

  private installFirstGestureUnlock(): void {
    if (typeof window === 'undefined') return;
    const handleGesture = () => {
      if (!this.unlocked || !this.keepAliveAudioUnlocked || (this.ctx && this.ctx.state !== 'running')) {
        this.unlock();
      }
    };
    window.addEventListener('pointerdown', handleGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', handleGesture, { capture: true, passive: true });
    window.addEventListener('click', handleGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleGesture, { capture: true, passive: true });

    const handleVisibilityResume = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible' && this.ctx) {
        if (this.ctx.state !== 'running') {
          void this.ctx.resume().catch(() => {});
        }
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityResume);
    }
    window.addEventListener('pageshow', handleVisibilityResume);
    window.addEventListener('focus', handleVisibilityResume);
  }

  private unlockHtmlAudioElement(): void {
    if (typeof window === 'undefined' || typeof Audio === 'undefined' || this.keepAliveAudioUnlocked) {
      return;
    }
    try {
      if (!this.keepAliveAudioEl) {
        // 1-sample silent PCM WAV data URI (100% local, zero network requests)
        const silentWavDataUri =
          'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
        const el = new Audio(silentWavDataUri);
        el.preload = 'auto';
        el.muted = false;
        el.volume = 0.001;
        el.setAttribute('playsinline', 'true');
        this.keepAliveAudioEl = el;
      }
      const playPromise = this.keepAliveAudioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            this.keepAliveAudioUnlocked = true;
            try {
              this.keepAliveAudioEl?.pause();
              if (this.keepAliveAudioEl) this.keepAliveAudioEl.currentTime = 0;
            } catch {
              // ignore
            }
          })
          .catch(() => {
            // Will retry automatically on next user gesture
          });
      } else {
        this.keepAliveAudioUnlocked = true;
      }
    } catch {
      // ignore HTMLAudioElement unlock errors
    }
  }

  private startAudioKeepAliveHeartbeat(): void {
    if (typeof window === 'undefined' || this.keepAliveIntervalId !== null) return;
    this.keepAliveIntervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
        void this.ctx.resume().catch(() => {});
      }
      if (this.ctx.state === 'running') {
        try {
          const silent = this.ctx.createBuffer(1, 1, 22050);
          const src = this.ctx.createBufferSource();
          src.buffer = silent;
          src.connect(this.ctx.destination);
          src.start(0);
        } catch {
          // ignore
        }
      }
    }, 10000);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.ambientGain = this.ctx.createGain();

        this.masterGain.gain.value = this.muted ? 0 : 1;
        this.sfxGain.gain.value = this.sfxVolume;
        this.ambientGain.gain.value = this.ambientVolume;

        this.sfxGain.connect(this.masterGain);
        this.ambientGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.ctx.onstatechange = () => {
          const running = this.ctx?.state === 'running';
          if (running !== this.unlocked) {
            this.unlocked = Boolean(running);
            this.emitUnlock(this.unlocked);
          }
          if (running && this.currentAmbientType !== 'none' && this.activeAmbientNodes.length === 0) {
            this.startAmbientGraph(this.currentAmbientType);
          }
        };
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public unlock(): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.unlockHtmlAudioElement();
    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      try {
        void ctx.resume().then(() => {
          if (ctx.state === 'running' && !this.unlocked) {
            this.unlocked = true;
            this.emitUnlock(true);
            this.startAudioKeepAliveHeartbeat();
            if (this.currentAmbientType !== 'none' && this.activeAmbientNodes.length === 0) {
              this.startAmbientGraph(this.currentAmbientType);
            }
          }
        });
      } catch {
        // ignore resume rejections prior to user gesture
      }
    }
    // Pre-warm audio hardware pipeline & decode preloaded local /audio/sfx/*.wav buffers
    warmLocalAudioBuffersForContext(ctx);
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore pre-warm errors
    }
    // Pre-compute cached noise buffer asynchronously so first-beat SFX never blocks the main thread
    if (!this.noiseBuffer) {
      window.setTimeout(() => {
        if (this.ctx && !this.noiseBuffer) {
          this.getNoiseBuffer(this.ctx);
        }
      }, 0);
    }
    const isRunning = ctx.state === 'running';
    if (isRunning) {
      this.startAudioKeepAliveHeartbeat();
      if (!this.unlocked) {
        this.unlocked = true;
        this.emitUnlock(true);
        if (this.currentAmbientType !== 'none' && this.activeAmbientNodes.length === 0) {
          this.startAmbientGraph(this.currentAmbientType);
        }
      }
    }
    return isRunning;
  }

  public isRunning(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(nextMuted: boolean): boolean {
    const normalized = Boolean(nextMuted);
    this.muted = normalized;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(MUTE_STORAGE_KEY, String(normalized));
      }
    } catch {
      // ignore storage errors
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(normalized ? 0 : 1, now, 0.025);
    }
    this.emitMute(normalized);
    return normalized;
  }

  public toggleMute(): boolean {
    this.unlock();
    return this.setMuted(!this.muted);
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.03);
    }
  }

  public setAmbientVolume(vol: number): void {
    this.ambientVolume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(this.ambientVolume, this.ctx.currentTime, 0.08);
    }
  }

  public subscribeMute(cb: MuteListener): () => void {
    this.muteListeners.add(cb);
    return () => {
      this.muteListeners.delete(cb);
    };
  }

  public subscribeUnlock(cb: UnlockListener): () => void {
    this.unlockListeners.add(cb);
    return () => {
      this.unlockListeners.delete(cb);
    };
  }

  private emitMute(muted: boolean): void {
    for (const cb of this.muteListeners) {
      try {
        cb(muted);
      } catch {
        // ignore listener errors
      }
    }
  }

  private emitUnlock(unlocked: boolean): void {
    for (const cb of this.unlockListeners) {
      try {
        cb(unlocked);
      } catch {
        // ignore listener errors
      }
    }
  }

  private readyForSfx(skipMusicDuck = false): { ctx: AudioContext; out: GainNode; now: number } | null {
    if (this.muted || this.sfxVolume <= 0.005) return null;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
      return null;
    }
    if (!skipMusicDuck) {
      backgroundMusicEngine.duckTemporarily(950);
    }
    return { ctx, out: this.sfxGain, now: ctx.currentTime };
  }

  private hashSpeakerPitch(speakerId?: string): number {
    if (!speakerId) return 520;
    const id = speakerId.toLowerCase();
    if (id === 'narrator') return 310;
    // Slight subtle character pitch offsets so each castmate feels distinct without harshness
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
    }
    const maleIds = new Set([
      'khalil',
      'trey',
      'darius',
      'malik',
      'julian',
      'nasir',
      'marcus',
      'devonte',
      'axel',
      'jaden',
      'mateo',
      'romeo',
      'peter',
      'john',
      'devon',
      'miles',
      'tyler',
      'ty',
      'kory',
    ]);
    const base = maleIds.has(id) ? 340 : 490;
    return base + (hash % 180);
  }

  // ============================================================================
  // 1. UI & DIALOGUE PACING SFX
  // ============================================================================

  /** Soft, low-volume dialogue typewriter tick/blip pitched slightly differently per speaker */
  public playTypewriterTick(speakerId?: string): void {
    const nowMs = performance.now();
    if (nowMs - this.lastTickTs < 42) return;
    this.lastTickTs = nowMs;

    // Auto-duck background music smoothly while a character is speaking/typing
    backgroundMusicEngine.duckTemporarily(850);

    const r = this.readyForSfx(true);
    if (!r) return;
    const { ctx, out, now } = r;

    const baseFreq = this.hashSpeakerPitch(speakerId);
    const jitter = (Math.random() - 0.5) * 28;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq + jitter, now);
    osc.frequency.exponentialRampToValueAtTime((baseFreq + jitter) * 0.72, now + 0.026);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc.start(now);
    osc.stop(now + 0.032);
  }

  /** Plays a preloaded local `/audio/sfx/*.wav` buffer if decoded; returns false for instant procedural fallback. */
  private tryPlayLocalSfx(
    ctx: AudioContext,
    out: GainNode,
    now: number,
    key: LocalAudioSfxKey,
    volumeScale = 1.0
  ): boolean {
    try {
      const buffer = getDecodedLocalAudioBuffer(ctx, key);
      if (!buffer) return false;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(Math.min(1.4, Math.max(0.15, volumeScale)), now);
      src.connect(gain);
      gain.connect(out);
      src.start(now);
      return true;
    } catch {
      return false;
    }
  }

  /** Subtle soft tap/pop on dialogue line advance */
  public playDialogueAdvance(): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    if (this.tryPlayLocalSfx(ctx, out, now, 'dialogueAdvance', 0.8)) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.055);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** Crisp two-note harmonic chime on choice selection */
  public playChoiceChime(): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    if (this.tryPlayLocalSfx(ctx, out, now, 'choiceChime', 0.85)) return;

    const notes = [587.33, 880]; // D5 -> A5
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, start);

      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.18, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);

      osc.connect(gain);
      harmonic.connect(hGain);
      hGain.connect(gain);
      gain.connect(out);

      osc.start(start);
      harmonic.start(start);
      osc.stop(start + 0.3);
      harmonic.stop(start + 0.3);
    });
  }

  /** Silky episode/scene transition whoosh */
  public playEpisodeTransition(): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;

    // Sweeping filtered air whoosh
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.6, now);
    bp.frequency.setValueAtTime(220, now);
    bp.frequency.exponentialRampToValueAtTime(1750, now + 0.19);
    bp.frequency.exponentialRampToValueAtTime(360, now + 0.44);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.18, now + 0.16);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(out);
    noise.start(now);
    noise.stop(now + 0.48);

    // Subtle warm sub bloom
    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(58, now + 0.36);
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.linearRampToValueAtTime(0.12, now + 0.08);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    sub.connect(sGain);
    sGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.4);
  }

  // ============================================================================
  // 2. DOORS & MOVEMENT SFX
  // ============================================================================

  /** Realistic wooden door creak */
  public playDoorCreak(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    // Stick-slip sawtooth excited through wooden resonant bandpass filters
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.linearRampToValueAtTime(168, now + 0.18);
    osc.frequency.linearRampToValueAtTime(142, now + 0.34);
    osc.frequency.linearRampToValueAtTime(215, now + 0.56);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(22, now);
    lfo.frequency.linearRampToValueAtTime(11, now + 0.56);
    lfoGain.gain.setValueAtTime(18, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const formant1 = ctx.createBiquadFilter();
    formant1.type = 'bandpass';
    formant1.frequency.setValueAtTime(720, now);
    formant1.frequency.linearRampToValueAtTime(980, now + 0.56);
    formant1.Q.setValueAtTime(6.5, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16 * v, now + 0.06);
    gain.gain.setValueAtTime(0.13 * v, now + 0.42);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    osc.connect(formant1);
    formant1.connect(gain);
    gain.connect(out);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.62);
    lfo.stop(now + 0.62);
  }

  /** Heavy wooden door latch click & slam */
  public playDoorSlam(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    // Metallic latch click
    const clickNoise = ctx.createBufferSource();
    clickNoise.buffer = this.getNoiseBuffer(ctx);
    const clickHp = ctx.createBiquadFilter();
    clickHp.type = 'bandpass';
    clickHp.frequency.setValueAtTime(2800, now);
    clickHp.Q.setValueAtTime(3.0, now);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.26 * v, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    clickNoise.connect(clickHp);
    clickHp.connect(clickGain);
    clickGain.connect(out);
    clickNoise.start(now);
    clickNoise.stop(now + 0.05);

    // Heavy door frame bass impact
    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(112, now + 0.01);
    thud.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.45 * v, now + 0.01);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    thud.connect(thudGain);
    thudGain.connect(out);
    thud.start(now + 0.01);
    thud.stop(now + 0.3);

    // Low woody slap burst
    const bodyNoise = ctx.createBufferSource();
    bodyNoise.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, now + 0.01);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.32 * v, now + 0.01);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    bodyNoise.connect(lp);
    lp.connect(bodyGain);
    bodyGain.connect(out);
    bodyNoise.start(now + 0.01);
    bodyNoise.stop(now + 0.18);
  }

  /** Brisk footsteps on hardwood or pavement */
  public playFootsteps(surface: 'hardwood' | 'pavement' = 'hardwood', volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    const steps = [0, 0.22, 0.43];
    steps.forEach((offset, idx) => {
      const t = now + offset;
      const stepVol = (idx === 1 ? 0.92 : 1.0) * v;

      // Crisp heel/sole transient
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(surface === 'hardwood' ? 1950 + idx * 90 : 2850 + idx * 120, t);
      bp.Q.setValueAtTime(surface === 'hardwood' ? 2.4 : 1.4, t);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.18 * stepVol, t);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);

      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(out);
      noise.start(t);
      noise.stop(t + 0.05);

      // Floor resonance thump
      const thump = ctx.createOscillator();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(surface === 'hardwood' ? 165 : 120, t);
      thump.frequency.exponentialRampToValueAtTime(52, t + 0.065);
      const tGain = ctx.createGain();
      tGain.gain.setValueAtTime((surface === 'hardwood' ? 0.16 : 0.11) * stepVol, t);
      tGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);

      thump.connect(tGain);
      tGain.connect(out);
      thump.start(t);
      thump.stop(t + 0.08);
    });
  }

  /** Solid luxury car door thud */
  public playCarDoorThud(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    // Double-stage latch click
    [0, 0.028].forEach((offset, i) => {
      const n = ctx.createBufferSource();
      n.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(i === 0 ? 1800 : 2400, now + offset);
      bp.Q.setValueAtTime(4, now + offset);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16 * v, now + offset);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.025);
      n.connect(bp);
      bp.connect(g);
      g.connect(out);
      n.start(now + offset);
      n.stop(now + offset + 0.03);
    });

    // Damped cabin air compression thump
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, now + 0.015);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.19);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.42 * v, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now + 0.015);
    osc.stop(now + 0.23);
  }

  /** Realistic car engine ignition crank + rumble settle */
  public playEngineIgnition(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    // Starter crank pulsing (0s - 0.36s)
    const crank = ctx.createOscillator();
    crank.type = 'sawtooth';
    crank.frequency.setValueAtTime(52, now);
    crank.frequency.linearRampToValueAtTime(76, now + 0.36);
    const crankFilter = ctx.createBiquadFilter();
    crankFilter.type = 'lowpass';
    crankFilter.frequency.setValueAtTime(280, now);
    const crankGain = ctx.createGain();
    crankGain.gain.setValueAtTime(0.0001, now);
    crankGain.gain.linearRampToValueAtTime(0.16 * v, now + 0.04);
    crankGain.gain.setValueAtTime(0.14 * v, now + 0.32);
    crankGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    crank.connect(crankFilter);
    crankFilter.connect(crankGain);
    crankGain.connect(out);
    crank.start(now);
    crank.stop(now + 0.45);

    // Engine catch roar -> deep luxury idle rumble (0.3s - 1.35s)
    const engine = ctx.createOscillator();
    const engineSub = ctx.createOscillator();
    engine.type = 'sawtooth';
    engineSub.type = 'triangle';
    engine.frequency.setValueAtTime(64, now + 0.3);
    engine.frequency.exponentialRampToValueAtTime(118, now + 0.48);
    engine.frequency.exponentialRampToValueAtTime(48, now + 1.15);
    engineSub.frequency.setValueAtTime(32, now + 0.3);
    engineSub.frequency.exponentialRampToValueAtTime(58, now + 0.48);
    engineSub.frequency.exponentialRampToValueAtTime(28, now + 1.15);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(380, now + 0.3);
    lp.frequency.exponentialRampToValueAtTime(150, now + 1.2);

    const eGain = ctx.createGain();
    eGain.gain.setValueAtTime(0.0001, now + 0.3);
    eGain.gain.linearRampToValueAtTime(0.24 * v, now + 0.44);
    eGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

    engine.connect(lp);
    engineSub.connect(lp);
    lp.connect(eGain);
    eGain.connect(out);
    engine.start(now + 0.3);
    engineSub.start(now + 0.3);
    engine.stop(now + 1.38);
    engineSub.stop(now + 1.38);
  }

  // ============================================================================
  // 3. PHONES & TECH SFX
  // ============================================================================

  /** Realistic dual-pulse smartphone vibration buzz */
  public playPhoneVibrate(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    [0, 0.28].forEach((offset) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(148, t);
      mod.type = 'sine';
      mod.frequency.setValueAtTime(34, t);
      modGain.gain.setValueAtTime(16, t);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(360, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.18 * v, t + 0.015);
      gain.gain.setValueAtTime(0.16 * v, t + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.21);

      mod.connect(modGain);
      modGain.connect(osc.frequency);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(out);

      osc.start(t);
      mod.start(t);
      osc.stop(t + 0.22);
      mod.stop(t + 0.22);
    });
  }

  /** Crisp modern text message notification chime */
  public playTextNotification(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));
    if (this.tryPlayLocalSfx(ctx, out, now, 'notificationPing', v * 0.85)) return;

    const notes = [1046.5, 1318.51]; // C6 -> E6
    notes.forEach((freq, i) => {
      const t = now + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.16 * v, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Realistic smartphone incoming call ringtone */
  public playIncomingCallRingtone(volumeScale = 1.0): void {
    backgroundMusicEngine.duckTemporarily(2600);
    const r = this.readyForSfx(true);
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    const melody = [
      { f: 659.25, t: 0.0, d: 0.13 },
      { f: 783.99, t: 0.14, d: 0.13 },
      { f: 987.77, t: 0.28, d: 0.16 },
      { f: 783.99, t: 0.46, d: 0.13 },
      { f: 987.77, t: 0.6, d: 0.22 },
    ];
    melody.forEach((n) => {
      const t = now + n.t;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const oGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f, t);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(n.f * 2, t);
      oGain.gain.setValueAtTime(0.14, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.14 * v, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + n.d);

      osc.connect(gain);
      overtone.connect(oGain);
      oGain.connect(gain);
      gain.connect(out);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + n.d + 0.02);
      overtone.stop(t + n.d + 0.02);
    });
  }

  /** Crisp smartphone call connect double-chirp click */
  public playCallConnect(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    const tones = [
      { f: 523.25, t: 0, d: 0.07 },
      { f: 783.99, t: 0.065, d: 0.11 },
    ];
    tones.forEach((tone) => {
      const t = now + tone.t;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tone.f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.16 * v, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + tone.d);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + tone.d + 0.02);
    });
  }

  /** Realistic smartphone call disconnect descending hang-up tone & click */
  public playCallDisconnect(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    const tones = [
      { f: 587.33, t: 0, d: 0.085 },
      { f: 440.0, t: 0.08, d: 0.09 },
      { f: 329.63, t: 0.16, d: 0.14 },
    ];
    tones.forEach((tone) => {
      const t = now + tone.t;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tone.f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.15 * v, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + tone.d);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + tone.d + 0.02);
    });
  }

  /** Authentic lightweight Web Audio voicemail playback chime & beep */
  public playVoicemailBeep(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    // Soft system click-chirp followed by crisp 1000Hz voicemail beep
    const tones = [
      { f: 660, t: 0, d: 0.06, amp: 0.1 },
      { f: 1000, t: 0.11, d: 0.24, amp: 0.16 },
    ];
    tones.forEach((tone) => {
      const t = now + tone.t;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tone.f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(tone.amp * v, t + 0.01);
      gain.gain.setValueAtTime(tone.amp * v * 0.9, t + tone.d - 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + tone.d);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + tone.d + 0.02);
    });
  }

  /** Mechanical camera shutter snap */
  public playCameraShutter(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    [0, 0.055].forEach((offset, i) => {
      const t = now + offset;
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(i === 0 ? 3400 : 2500, t);
      hp.Q.setValueAtTime(1.8, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime((i === 0 ? 0.26 : 0.19) * v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
      noise.connect(hp);
      hp.connect(g);
      g.connect(out);
      noise.start(t);
      noise.stop(t + 0.045);
    });
  }

  // ============================================================================
  // 4. SOCIAL & DRAMA CUES SFX
  // ============================================================================

  /** Sharp gasp / record-scratch reality-TV tension sting */
  public playTensionSting(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    // Vinyl scratch zip
    const scratch = ctx.createOscillator();
    scratch.type = 'sawtooth';
    scratch.frequency.setValueAtTime(920, now);
    scratch.frequency.exponentialRampToValueAtTime(210, now + 0.09);
    scratch.frequency.exponentialRampToValueAtTime(640, now + 0.15);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1500, now);
    bp.Q.setValueAtTime(2.5, now);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.18 * v, now);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    scratch.connect(bp);
    bp.connect(sGain);
    sGain.connect(out);
    scratch.start(now);
    scratch.stop(now + 0.2);

    // Dissonant dramatic chord + sub hit
    [110, 155.56, 233.08].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.04);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + 0.04);
      g.gain.linearRampToValueAtTime(0.12 * v, now + 0.07);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(g);
      g.connect(out);
      osc.start(now + 0.04);
      osc.stop(now + 0.58);
    });
  }

  /** Realistic champagne / cocktail glass clink */
  public playGlassClink(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    const partials = [2637, 3960, 5280];
    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const gain = ctx.createGain();
      const amp = (idx === 0 ? 0.16 : idx === 1 ? 0.11 : 0.06) * v;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45 - idx * 0.08);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  }

  /** Heavy wooden table slam / fist thud */
  public playTableSlam(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    // Low wooden impact resonance
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.46 * v, now);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(oGain);
    oGain.connect(out);
    osc.start(now);
    osc.stop(now + 0.24);

    // Palm slap crack
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(950, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.32 * v, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(out);
    noise.start(now);
    noise.stop(now + 0.11);
  }

  /** Realistic lub-dub heartbeat pulse for tense scenes */
  public playHeartbeatPulse(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));

    const beats = [
      { t: 0, f1: 72, f2: 36, a: 0.36 },
      { t: 0.19, f1: 64, f2: 34, a: 0.24 },
      { t: 0.78, f1: 72, f2: 36, a: 0.34 },
      { t: 0.97, f1: 64, f2: 34, a: 0.22 },
    ];
    beats.forEach((b) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(b.f1, now + b.t);
      osc.frequency.exponentialRampToValueAtTime(b.f2, now + b.t + 0.14);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + b.t);
      gain.gain.linearRampToValueAtTime(b.a * v, now + b.t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + b.t + 0.17);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + b.t);
      osc.stop(now + b.t + 0.19);
    });
  }

  /** Subtle dramatic bass thud on intense or cliffhanger dialogue lines */
  public playDramaBassThud(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));
    if (this.tryPlayLocalSfx(ctx, out, now, 'dramaStinger', v * 0.9)) return;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.42);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.34 * v, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  /** Celebratory sparkling chime */
  public playCelebratoryChime(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));
    if (this.tryPlayLocalSfx(ctx, out, now, 'cashChime', v * 0.85)) return;

    const chord = [523.25, 659.25, 783.99, 1046.5, 1174.66]; // C5 E5 G5 C6 D6
    chord.forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.13 * v, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  // Additional realistic reality-TV cues for compatibility with existing triggers
  public playSlap(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.Q.setValueAtTime(1.2, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.38 * v, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    noise.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    noise.start(now);
    noise.stop(now + 0.1);
  }

  public playBreakingGlass(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));
    // Burst + cascading crystal shards
    const shards = [2400, 3150, 4200, 5100, 3600, 4800];
    shards.forEach((f, i) => {
      const t = now + i * 0.032;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f + Math.random() * 400, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11 * v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.15);
    });
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2800, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.22 * v, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(out);
    noise.start(now);
    noise.stop(now + 0.28);
  }

  public playCrowdGasp(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(680, now);
    bp.frequency.exponentialRampToValueAtTime(1450, now + 0.18);
    bp.Q.setValueAtTime(2.2, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18 * v, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    noise.connect(bp);
    bp.connect(g);
    g.connect(out);
    noise.start(now);
    noise.stop(now + 0.3);
  }

  public playSecurityWhistle(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2750, now);
    lfo.frequency.setValueAtTime(38, now);
    lfoGain.gain.setValueAtTime(110, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14 * v, now + 0.02);
    g.gain.setValueAtTime(0.12 * v, now + 0.24);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.36);
    lfo.stop(now + 0.36);
  }

  public playSnap(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600, now);
    bp.Q.setValueAtTime(3.2, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24 * v, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    noise.connect(bp);
    bp.connect(g);
    g.connect(out);
    noise.start(now);
    noise.stop(now + 0.04);
  }

  public playClap(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));
    [0, 0.014, 0.029].forEach((offset, idx) => {
      const t = now + offset;
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1250 + idx * 140, t);
      bp.Q.setValueAtTime(1.5, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16 * v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      noise.connect(bp);
      bp.connect(g);
      g.connect(out);
      noise.start(t);
      noise.stop(t + 0.055);
    });
  }

  /** Intimate poetry lounge finger-snap chorus for spoken-word stanzas and finales */
  public playPoetrySnapChorus(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.25, volumeScale));
    const offsets = [0, 0.08, 0.14, 0.23, 0.31, 0.42, 0.54, 0.68];
    offsets.forEach((offset, idx) => {
      const t = now + offset;
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200 + (idx % 4) * 260, t);
      bp.Q.setValueAtTime(3.0, t);
      const g = ctx.createGain();
      const peak = (0.14 + (idx % 3) * 0.03) * v * (1 - offset * 0.45);
      g.gain.setValueAtTime(Math.max(0.02, peak), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
      noise.connect(bp);
      bp.connect(g);
      g.connect(out);
      noise.start(t);
      noise.stop(t + 0.045);
    });
  }

  /** Warm studio audience applause swell for poem & comedy set finales */
  public playCrowdApplause(volumeScale = 1.0, durationSec = 1.25): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.25, volumeScale));
    const dur = Math.max(0.6, Math.min(2.2, durationSec));

    // Underlying room applause bed
    const bed = ctx.createBufferSource();
    bed.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, now);
    bp.Q.setValueAtTime(0.85, now);
    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.0001, now);
    bedGain.gain.linearRampToValueAtTime(0.11 * v, now + 0.18);
    bedGain.gain.setValueAtTime(0.1 * v, now + dur * 0.62);
    bedGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    bed.connect(bp);
    bp.connect(bedGain);
    bedGain.connect(out);
    bed.start(now);
    bed.stop(now + dur + 0.04);

    // Individual overlapping hand claps across the swell
    const clapCount = Math.min(18, Math.max(8, Math.round(dur * 13)));
    for (let i = 0; i < clapCount; i++) {
      const progress = i / clapCount;
      const t = now + progress * (dur * 0.85) + (i % 3) * 0.013;
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const cbp = ctx.createBiquadFilter();
      cbp.type = 'bandpass';
      cbp.frequency.setValueAtTime(1100 + (i % 5) * 210, t);
      cbp.Q.setValueAtTime(1.6, t);
      const cg = ctx.createGain();
      const env = Math.sin(Math.min(1, progress) * Math.PI);
      cg.gain.setValueAtTime(Math.max(0.015, 0.11 * v * (0.45 + env * 0.65)), t);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);
      noise.connect(cbp);
      cbp.connect(cg);
      cg.connect(out);
      noise.start(t);
      noise.stop(t + 0.055);
    }
  }

  /** Comedy club crowd laugh track & audience reaction SFX (chuckle / laugh / uproar / roast / ovation) */
  public playCrowdLaughTrack(
    intensity: 'chuckle' | 'laugh' | 'uproar' | 'roast' | 'ovation' = 'laugh',
    volumeScale = 1.0
  ): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.25, volumeScale));

    if (intensity === 'roast') {
      this.playCrowdGasp(0.95 * v);
    }

    const burstCount =
      intensity === 'chuckle'
        ? 4
        : intensity === 'laugh'
          ? 6
          : intensity === 'roast'
            ? 7
            : 9;
    const startDelay = intensity === 'roast' ? 0.14 : 0;

    for (let i = 0; i < burstCount; i++) {
      const t = now + startDelay + i * 0.095 + (i % 2) * 0.012;
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);

      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(720 + (i % 3) * 180, t);
      formant.frequency.exponentialRampToValueAtTime(520 + (i % 2) * 110, t + 0.085);
      formant.Q.setValueAtTime(2.6, t);

      const g = ctx.createGain();
      const decay = 1 - (i / burstCount) * 0.55;
      const peak = (intensity === 'chuckle' ? 0.09 : 0.14) * v * decay;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(Math.max(0.015, peak), t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.092);

      noise.connect(formant);
      formant.connect(g);
      g.connect(out);
      noise.start(t);
      noise.stop(t + 0.1);
    }

    if (intensity === 'uproar' || intensity === 'ovation') {
      window.setTimeout(() => {
        this.playCrowdApplause(intensity === 'ovation' ? 1.0 * v : 0.72 * v, intensity === 'ovation' ? 1.3 : 0.85);
      }, 180);
    }
  }

  public playBellDing(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1567.98, now); // G6
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18 * v, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  public playMicDrop(volumeScale = 1.0): void {
    const r = this.readyForSfx();
    if (!r) return;
    const { ctx, out, now } = r;
    const v = Math.min(1.4, Math.max(0.2, volumeScale));
    this.playTableSlam(0.75 * v);
    const fb = ctx.createOscillator();
    fb.type = 'sine';
    fb.frequency.setValueAtTime(2150, now + 0.04);
    fb.frequency.linearRampToValueAtTime(1920, now + 0.34);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now + 0.04);
    g.gain.linearRampToValueAtTime(0.07 * v, now + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    fb.connect(g);
    g.connect(out);
    fb.start(now + 0.04);
    fb.stop(now + 0.38);
  }

  // ============================================================================
  // 5. CONTEXT-AWARE AUTOMATIC CUE TRIGGERING
  // ============================================================================

  /** Automatically detects scene actions, stage directions & dialogue cues and triggers matching realistic SFX */
  public triggerContextSfxForBeat(ctxInfo: BeatSfxContext): void {
    const nowMs = performance.now();
    if (nowMs - this.lastContextCueTs < 180) return;
    this.lastContextCueTs = nowMs;

    const combined = `${ctxInfo.text || ''} ${ctxInfo.voiceDirection || ''}`.toLowerCase();
    const emotion = (ctxInfo.emotion || '').toLowerCase();
    const gesture = (ctxInfo.gesture || '').toLowerCase();
    const camera = (ctxInfo.cameraEffect || '').toLowerCase();
    const venue = (ctxInfo.venueId || '').toLowerCase();

    // Update ambient room tone if venue provided
    if (ctxInfo.venueId) {
      this.setAmbientVenue(ctxInfo.venueId);
    }

    // 1. Phones & Tech cues
    if (/\b(ringing|ringtone|incoming call|phone rings?|calling her|picks? up the phone|dial tone)\b/.test(combined)) {
      this.playIncomingCallRingtone(0.85);
      return;
    }
    if (/\b(vibrat(?:es?|ing)|buzz(?:es?|ing)|phone buzz)\b/.test(combined)) {
      this.playPhoneVibrate(0.95);
      return;
    }
    if (/\b(text(?:ed|ing| message)?|dm(?:s|ed)?|group chat|notification|ping(?:s|ed)?|alert|screenshot|receipts? drop|posted online)\b/.test(combined)) {
      this.playTextNotification(0.85);
      return;
    }
    if (/\b(camera|shutter|paparazzi|flash(?:es|ing)?|photo|selfie|red carpet|spotlight)\b/.test(combined)) {
      this.playCameraShutter(0.85);
      return;
    }

    // 2. Doors & Movement cues
    if (/\b(engine|ignition|starts? the car|pulls? up|sprinter|suv|limo|drove off|speed(?:s|ing)? off)\b/.test(combined)) {
      this.playEngineIgnition(0.85);
      return;
    }
    if (/\b(car door|slams? the car|steps? out of the (?:car|suv|sprinter|limo))\b/.test(combined)) {
      this.playCarDoorThud(0.95);
      return;
    }
    if (/\b(slams? (?:the )?door|door slams?|storms? out|shuts? the door)\b/.test(combined)) {
      this.playDoorSlam(0.95);
      return;
    }
    if (/\b(door creaks?|opens? the door|walks? through the door|front door|knocks? on)\b/.test(combined)) {
      this.playDoorCreak(0.85);
      return;
    }
    if (/\b(heels?|footsteps?|walks? (?:in|up|over|away)|struts?|marching|stomps?)\b/.test(combined)) {
      const outdoor = /street|driveway|alley|parking|rooftop|patio|pool|beach|exterior/.test(venue);
      this.playFootsteps(outdoor ? 'pavement' : 'hardwood', 0.85);
      return;
    }

    // 3. Social & Drama cues
    if (/\b(shatter|breaks? glass|throws? (?:a |the )?(?:glass|drink|cup)|smashes?)\b/.test(combined)) {
      this.playBreakingGlass(0.9);
      return;
    }
    if (/\b(slaps?|smacks?)\b/.test(combined) && !/\b(lips|teeth)\b/.test(combined)) {
      this.playSlap(0.9);
      return;
    }
    if (/\b(slams? (?:the |her |his )?(?:table|desk|hand|fist)|pounds? (?:the )?table|bangs?)\b/.test(combined) || camera === 'shake_impact') {
      this.playTableSlam(0.9);
      return;
    }
    if (/\b(cheers|toast|champagne|wine|clinks?|cocktail|sips? (?:tea|wine|champagne))\b/.test(combined)) {
      this.playGlassClink(0.85);
      return;
    }
    if (/\b(mic drop|drops? the mic)\b/.test(combined)) {
      this.playMicDrop(0.9);
      return;
    }
    if (/\b(security|whistle|break it up|hold her back)\b/.test(combined)) {
      this.playSecurityWhistle(0.75);
      return;
    }
    if (/\b(heartbeat|heart (?:is )?(?:racing|pounding)|holds? (?:her|his|their) breath|elimination|packing (?:her|your) bags|voted out|final verdict|secret revealed)\b/.test(combined)) {
      this.playHeartbeatPulse(0.9);
      return;
    }
    if (/\b(congratulations|crowned|winner|promoted|deal signed|million|celebrat(?:e|ing|ion)|boardroom boss|champion)\b/.test(combined)) {
      this.playCelebratoryChime(0.85);
      return;
    }
    if (
      /\b(gasp|plot twist|betray(?:ed|al)|exposed|caught red-handed|wait a minute|hold everything|record scratch)\b/.test(combined) ||
      emotion === 'shocked'
    ) {
      this.playTensionSting(0.8);
      return;
    }
    if (
      ctxInfo.isCliffhanger ||
      emotion === 'angry' ||
      emotion === 'scheming' ||
      gesture === 'pointing_finger' ||
      /\b(cliffhanger|next time on|to be continued|war|done with you|pack your bags|you're fired)\b/.test(combined)
    ) {
      this.playDramaBassThud(0.82);
    }
  }

  // ============================================================================
  // 6. SUBTLE AMBIENT ROOM TONE (INDOOR / CITY / NIGHT) WITH SMOOTH CROSS-FADE
  // ============================================================================

  public classifyVenueAmbient(venueId?: string): AmbientSceneType {
    if (!venueId) return 'indoor';
    const v = venueId.toLowerCase();
    if (
      /pool|patio|balcony|garden|terrace|night|after_dark|beach|bonfire|courtyard|cabana|backyard/.test(v)
    ) {
      return 'night';
    }
    if (
      /street|driveway|club|rooftop|exterior|arrival|parking|alley|city|penthouse_terrace|vip_entrance|tour_bus|strip/.test(v)
    ) {
      return 'city';
    }
    return 'indoor';
  }

  public setAmbientVenue(venueId?: string): void {
    if (venueId) {
      backgroundMusicEngine.setVenue(venueId);
    }
    const nextType = this.classifyVenueAmbient(venueId);
    if (nextType === this.currentAmbientType && this.activeAmbientNodes.length > 0) {
      return;
    }
    this.currentAmbientType = nextType;
    if (!this.ctx || this.ctx.state !== 'running') {
      return;
    }
    this.startAmbientGraph(nextType);
  }

  public stopAmbient(): void {
    this.currentAmbientType = 'none';
    this.teardownAmbientGraph();
  }

  private teardownAmbientGraph(): void {
    if (this.ambientCricketInterval !== null) {
      window.clearInterval(this.ambientCricketInterval);
      this.ambientCricketInterval = null;
    }
    if (this.ambientTrafficInterval !== null) {
      window.clearInterval(this.ambientTrafficInterval);
      this.ambientTrafficInterval = null;
    }
    const nodes = this.activeAmbientNodes;
    this.activeAmbientNodes = [];
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const node of nodes) {
      try {
        if (node instanceof GainNode) {
          node.gain.cancelScheduledValues(now);
          node.gain.setTargetAtTime(0.0001, now, 0.14);
          window.setTimeout(() => {
            try {
              node.disconnect();
            } catch {
              // ignore
            }
          }, 550);
        } else if (node instanceof AudioScheduledSourceNode) {
          node.stop(now + 0.5);
        }
      } catch {
        // ignore cleanup errors
      }
    }
  }

  private startAmbientGraph(type: AmbientSceneType): void {
    this.teardownAmbientGraph();
    if (type === 'none' || !this.ctx || !this.ambientGain || this.ctx.state !== 'running') {
      return;
    }
    const ctx = this.ctx;
    const out = this.ambientGain;
    const now = ctx.currentTime;

    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.0001, now);
    bedGain.connect(out);

    // Filtered low-level noise bed
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    if (type === 'indoor') {
      // Soft luxury HVAC / warm interior room tone
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(190, now);
      bedGain.gain.linearRampToValueAtTime(0.038, now + 0.9);
    } else if (type === 'city') {
      // Distant muted urban street air
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(260, now);
      filter.Q.setValueAtTime(0.7, now);
      bedGain.gain.linearRampToValueAtTime(0.055, now + 0.9);
    } else {
      // Evening outdoor air
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(280, now);
      bedGain.gain.linearRampToValueAtTime(0.03, now + 0.9);
    }

    noise.connect(filter);
    filter.connect(bedGain);
    noise.start(now);

    this.activeAmbientNodes.push(noise, filter, bedGain);

    // Warm subtle room hum harmonic for indoor scenes
    if (type === 'indoor') {
      const hum = ctx.createOscillator();
      const humGain = ctx.createGain();
      hum.type = 'sine';
      hum.frequency.setValueAtTime(60, now);
      humGain.gain.setValueAtTime(0.0001, now);
      humGain.gain.linearRampToValueAtTime(0.014, now + 1.0);
      hum.connect(humGain);
      humGain.connect(out);
      hum.start(now);
      this.activeAmbientNodes.push(hum, humGain);
    }

    // Occasional distant city traffic swell
    if (type === 'city') {
      this.ambientTrafficInterval = window.setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.ambientGain) return;
        const t = this.ctx.currentTime;
        const passNoise = this.ctx.createBufferSource();
        passNoise.buffer = this.getNoiseBuffer(this.ctx);
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(320, t);
        bp.frequency.exponentialRampToValueAtTime(160, t + 1.8);
        bp.Q.setValueAtTime(1.2, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.032, t + 0.7);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.0);
        passNoise.connect(bp);
        bp.connect(g);
        g.connect(this.ambientGain);
        passNoise.start(t);
        passNoise.stop(t + 2.05);
      }, 6500);
    }

    // Soft evening crickets for night / poolside / patio scenes
    if (type === 'night') {
      this.ambientCricketInterval = window.setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.ambientGain) return;
        const t = this.ctx.currentTime;
        const chirpCount = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < chirpCount; i++) {
          const ct = t + i * 0.085;
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(4250 + (Math.random() - 0.5) * 140, ct);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, ct);
          g.gain.linearRampToValueAtTime(0.012, ct + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, ct + 0.055);
          osc.connect(g);
          g.connect(this.ambientGain);
          osc.start(ct);
          osc.stop(ct + 0.06);
        }
      }, 2800);
    }
  }
}

export const soundEngine = new SoundEngine();
