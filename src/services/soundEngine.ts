/**
 * Realistic Local Environmental Sound Effect Engine for Baddies to Boardrooms.
 *
 * STRICT AUDIO POLICY:
 * - Zero character voices, zero TTS, zero speech synthesis, zero microphone access, zero external API calls.
 * - Zero artificial/electronic UI sounds (no chimes, beeps, rings, sweeps, ticks, blips, stingers, or typing ticks).
 * - ONLY locally stored realistic everyday environmental sounds:
 *   1. Footsteps (wood, tile, carpet, concrete — synchronized with character walking)
 *   2. Doors (open, close, latch — synchronized with visible door movement)
 *   3. Television (channel-changing & power relay — synchronized with TV usage, zero speech/voices)
 * - Existing room-based background music is preserved untouched via `backgroundMusicEngine`.
 */

import { backgroundMusicEngine } from './backgroundMusicEngine';
import {
  getDecodedLocalAudioBuffer,
  LocalAudioSfxKey,
  warmLocalAudioBuffersForContext,
} from './localAssetLoader';

export type AmbientSceneType = 'indoor' | 'city' | 'night' | 'none';
export type FootstepSurface = 'wood' | 'tile' | 'carpet' | 'concrete';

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

  private muted = false;
  private sfxVolume = 0.85;
  private ambientVolume = 0.35;
  private unlocked = false;

  private muteListeners = new Set<MuteListener>();
  private unlockListeners = new Set<UnlockListener>();

  // Anti-overlap cooldowns & active source tracking per category (no repeated or overlapping loops)
  private lastFootstepTs = 0;
  private lastDoorTs = 0;
  private lastTvTs = 0;
  private activeFootstepSource: AudioBufferSourceNode | null = null;
  private activeDoorSource: AudioBufferSourceNode | null = null;
  private activeTvSource: AudioBufferSourceNode | null = null;

  // Persistent browser audio session unlock keep-alive
  private keepAliveAudioEl: HTMLAudioElement | null = null;
  private keepAliveAudioUnlocked = false;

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

        this.masterGain.gain.value = this.muted ? 0 : 1;
        this.sfxGain.gain.value = this.sfxVolume;

        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.ctx.onstatechange = () => {
          const running = this.ctx?.state === 'running';
          if (running !== this.unlocked) {
            this.unlocked = Boolean(running);
            this.emitUnlock(this.unlocked);
          }
          if (running && this.ctx) {
            warmLocalAudioBuffersForContext(this.ctx);
          }
        };
      } catch {
        return null;
      }
    }
    return this.ctx;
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
            warmLocalAudioBuffersForContext(ctx);
          }
        });
      } catch {
        // ignore resume rejections prior to user gesture
      }
    }
    warmLocalAudioBuffersForContext(ctx);
    const isRunning = ctx.state === 'running';
    if (isRunning && !this.unlocked) {
      this.unlocked = true;
      this.emitUnlock(true);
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

  private readyForSfx(): { ctx: AudioContext; out: GainNode; now: number } | null {
    if (this.muted || this.sfxVolume <= 0.005) return null;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return null;
    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      void ctx.resume().catch(() => {});
      return null;
    }
    return { ctx, out: this.sfxGain, now: ctx.currentTime };
  }

  /**
   * Plays a preloaded local `/audio/sfx/*.wav` environmental recording with clean fade-in/out
   * and zero external API calls. Replaces any overlapping source in the same category.
   */
  private playLocalBuffer(
    category: 'footsteps' | 'door' | 'tv',
    key: LocalAudioSfxKey,
    volumeScale = 0.85,
    playbackRate = 1.0
  ): boolean {
    const r = this.readyForSfx();
    if (!r) return false;
    const { ctx, out, now } = r;

    const buffer = getDecodedLocalAudioBuffer(ctx, key);
    if (!buffer) return false;

    const stopExisting = (existing: AudioBufferSourceNode | null) => {
      if (!existing) return;
      try {
        existing.stop();
        existing.disconnect();
      } catch {
        // ignore already-stopped sources
      }
    };

    if (category === 'footsteps') {
      stopExisting(this.activeFootstepSource);
      this.activeFootstepSource = null;
    } else if (category === 'door') {
      stopExisting(this.activeDoorSource);
      this.activeDoorSource = null;
    } else {
      stopExisting(this.activeTvSource);
      this.activeTvSource = null;
    }

    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.setValueAtTime(playbackRate, now);

      const gain = ctx.createGain();
      const targetVol = Math.min(1.0, Math.max(0.08, volumeScale * 0.72));
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetVol, now + 0.008);

      src.connect(gain);
      gain.connect(out);
      src.onended = () => {
        if (category === 'footsteps' && this.activeFootstepSource === src) {
          this.activeFootstepSource = null;
        } else if (category === 'door' && this.activeDoorSource === src) {
          this.activeDoorSource = null;
        } else if (category === 'tv' && this.activeTvSource === src) {
          this.activeTvSource = null;
        }
        try {
          src.disconnect();
          gain.disconnect();
        } catch {
          // ignore cleanup errors
        }
      };

      if (category === 'footsteps') this.activeFootstepSource = src;
      else if (category === 'door') this.activeDoorSource = src;
      else this.activeTvSource = src;

      src.start(now);
      return true;
    } catch {
      return false;
    }
  }

  // ============================================================================
  // 1. APPROVED REALISTIC ENVIRONMENTAL SFX — FOOTSTEPS (WOOD / TILE / CARPET / CONCRETE)
  // ============================================================================

  /** Maps any scene/venue ID to its realistic floor material (carpet, tile, concrete, or wood). */
  public classifyFloorSurface(venueId?: string | null): FootstepSurface {
    if (!venueId) return 'wood';
    const v = venueId.toLowerCase();

    if (
      /bedroom|glam_suite|suite|penthouse|dorm|boudoir|lounge|vip_lounge|confessional|reunion|theater|dressing|hotseat|couch/.test(
        v
      )
    ) {
      return 'carpet';
    }
    if (
      /kitchen|foyer|grand_foyer|lobby|office_lobby|marble|bathroom|spa|salon|boutique|restaurant|bar|pool|cabana/.test(
        v
      )
    ) {
      return 'tile';
    }
    if (
      /street|driveway|curb|suv|alley|parking|rooftop|patio|exterior|arrival|sidewalk|beach|courtyard|balcony|tour_bus|garden|backyard|city/.test(
        v
      )
    ) {
      return 'concrete';
    }
    return 'wood';
  }

  /** Realistic footsteps synchronized with character walking across wood, tile, carpet, or concrete. */
  public playFootsteps(
    surface: FootstepSurface | 'hardwood' | 'pavement' = 'wood',
    volumeScale = 0.85
  ): void {
    const nowMs = performance.now();
    if (nowMs - this.lastFootstepTs < 650) return;
    this.lastFootstepTs = nowMs;

    const normalized: FootstepSurface =
      surface === 'hardwood'
        ? 'wood'
        : surface === 'pavement'
          ? 'concrete'
          : surface;

    const key: LocalAudioSfxKey =
      normalized === 'tile'
        ? 'footstepsTile'
        : normalized === 'carpet'
          ? 'footstepsCarpet'
          : normalized === 'concrete'
            ? 'footstepsConcrete'
            : 'footstepsWood';

    const naturalRate = 0.97 + Math.random() * 0.06;
    this.playLocalBuffer('footsteps', key, volumeScale, naturalRate);
  }

  /** Convenience helper: plays realistic footsteps matching the active scene's floor surface. */
  public playFootstepsForVenue(venueId?: string | null, volumeScale = 0.85): void {
    this.playFootsteps(this.classifyFloorSurface(venueId), volumeScale);
  }

  // ============================================================================
  // 2. APPROVED REALISTIC ENVIRONMENTAL SFX — DOORS (OPEN / CLOSE / LATCH)
  // ============================================================================

  /** Realistic door opening sound (natural handle latch + door swing). */
  public playDoorOpen(volumeScale = 0.88): void {
    const nowMs = performance.now();
    if (nowMs - this.lastDoorTs < 420) return;
    this.lastDoorTs = nowMs;
    this.playLocalBuffer('door', 'doorOpen', volumeScale, 0.98 + Math.random() * 0.04);
  }

  /** Realistic door closing sound (natural door frame settle + latch click). */
  public playDoorClose(volumeScale = 0.88): void {
    const nowMs = performance.now();
    if (nowMs - this.lastDoorTs < 420) return;
    this.lastDoorTs = nowMs;
    this.playLocalBuffer('door', 'doorClose', volumeScale, 0.98 + Math.random() * 0.04);
  }

  /** Subtle realistic door latch click. */
  public playDoorLatch(volumeScale = 0.8): void {
    const nowMs = performance.now();
    if (nowMs - this.lastDoorTs < 280) return;
    this.lastDoorTs = nowMs;
    this.playLocalBuffer('door', 'doorLatch', volumeScale, 1.0);
  }

  /** Legacy alias routed cleanly to natural door open sound. */
  public playDoorCreak(volumeScale = 0.85): void {
    this.playDoorOpen(volumeScale);
  }

  /** Legacy alias routed cleanly to natural door close sound. */
  public playDoorSlam(volumeScale = 0.9): void {
    this.playDoorClose(volumeScale);
  }

  // ============================================================================
  // 3. APPROVED REALISTIC ENVIRONMENTAL SFX — TELEVISION (CHANNEL CHANGE / POWER)
  // ============================================================================

  /** Realistic television channel-changing sound (natural tuner click + brief broadcast static, zero voices). */
  public playTvChannelChange(volumeScale = 0.82): void {
    const nowMs = performance.now();
    if (nowMs - this.lastTvTs < 180) return;
    this.lastTvTs = nowMs;
    this.playLocalBuffer('tv', 'tvChannelChange', volumeScale, 0.97 + Math.random() * 0.06);
  }

  /** Natural television power switch relay click (zero electronic chimes or beeps). */
  public playTvPower(_state: 'on' | 'off' = 'on', volumeScale = 0.8): void {
    const nowMs = performance.now();
    if (nowMs - this.lastTvTs < 220) return;
    this.lastTvTs = nowMs;
    this.playLocalBuffer('tv', 'tvPower', volumeScale, 1.0);
  }

  // ============================================================================
  // 4. VENUE MUSIC ROUTING (PRESERVES EXISTING GAME SOUNDTRACK, ZERO SYNTHETIC NOISE LOOPS)
  // ============================================================================

  public classifyVenueAmbient(_venueId?: string): AmbientSceneType {
    return 'none';
  }

  /** Preserves existing room-based background music transitions without adding artificial noise loops. */
  public setAmbientVenue(venueId?: string): void {
    if (venueId) {
      backgroundMusicEngine.setVenue(venueId);
    }
  }

  public stopAmbient(): void {
    // No synthetic ambient loops exist
  }

  /** Updates venue music only; never fires artificial or out-of-sync SFX from dialogue keywords. */
  public triggerContextSfxForBeat(ctxInfo: BeatSfxContext): void {
    if (ctxInfo.venueId) {
      backgroundMusicEngine.setVenue(ctxInfo.venueId);
    }
  }

  // ============================================================================
  // 5. REMOVED ARTIFICIAL & UNAPPROVED SFX (SILENT NO-OPS FOR SAFE COMPATIBILITY)
  // ============================================================================

  public playTypewriterTick(_speakerId?: string): void {}
  public playDialogueAdvance(): void {}
  public playChoiceChime(): void {}
  public playEpisodeTransition(): void {}
  public playCarDoorThud(_volumeScale = 1.0): void {}
  public playEngineIgnition(_volumeScale = 1.0): void {}
  public playPhoneVibrate(_volumeScale = 1.0): void {}
  public playTextNotification(_volumeScale = 1.0): void {}
  public playIncomingCallRingtone(_volumeScale = 1.0): void {}
  public playCallConnect(_volumeScale = 1.0): void {}
  public playCallDisconnect(_volumeScale = 1.0): void {}
  public playVoicemailBeep(_volumeScale = 1.0): void {}
  public playCameraShutter(_volumeScale = 1.0): void {}
  public playTensionSting(_volumeScale = 1.0): void {}
  public playGlassClink(_volumeScale = 1.0): void {}
  public playTableSlam(_volumeScale = 1.0): void {}
  public playHeartbeatPulse(_volumeScale = 1.0): void {}
  public playDramaBassThud(_volumeScale = 1.0): void {}
  public playCelebratoryChime(_volumeScale = 1.0): void {}
  public playSlap(_volumeScale = 1.0): void {}
  public playBreakingGlass(_volumeScale = 1.0): void {}
  public playCrowdGasp(_volumeScale = 1.0): void {}
  public playSecurityWhistle(_volumeScale = 1.0): void {}
  public playSnap(_volumeScale = 1.0): void {}
  public playClap(_volumeScale = 1.0): void {}
  public playPoetrySnapChorus(_volumeScale = 1.0): void {}
  public playCrowdApplause(_volumeScale = 1.0, _durationSec = 1.25): void {}
  public playCrowdLaughTrack(
    _intensity: 'chuckle' | 'laugh' | 'uproar' | 'roast' | 'ovation' = 'laugh',
    _volumeScale = 1.0
  ): void {}
  public playBellDing(_volumeScale = 1.0): void {}
  public playMicDrop(_volumeScale = 1.0): void {}
}

export const soundEngine = new SoundEngine();
