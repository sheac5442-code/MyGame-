/**
 * 100% Client-Side, Zero-API Procedural Background Music Engine (Native Web Audio API).
 *
 * Location-Based Beats (auto-crossfaded over 1.5s when rooms/scenes change):
 * - 'mansion'  : Mansion / Living Room / Foyer — Laid-back lo-fi rap beat
 * - 'bedroom'  : Bedroom / Glam Suite / Penthouse — Smooth slow-jam R&B instrumental
 * - 'club'     : Club / Lounge / Beach Club / Yacht — Filtered house/club ambient lounge beat
 * - 'kitchen'  : Kitchen / Default Rooms — Cozy, soft lo-fi chill beat
 *
 * Audio Safety & Anti-Irritation Architecture:
 * 1. Soft 15% max default volume (0.15) routed through a warm 1000Hz Lowpass BiquadFilterNode.
 * 2. Dual-deck GainNode crossfade engine for smooth 1.5-second room-to-room transitions.
 * 3. Automatic 60% ducking (gain -> 0.40) whenever phone calls ring, SFX play, or characters speak.
 * 4. Dedicated independent music GainNode bus + AudioContext, separate from game SFX, safely unlocked on first tap.
 */

export type MusicRoomZone = 'mansion' | 'bedroom' | 'club' | 'kitchen';

type MusicMuteListener = (muted: boolean) => void;
type MusicZoneListener = (zone: MusicRoomZone) => void;

const MUSIC_MUTE_STORAGE_KEY = 'b2b_bg_music_muted_v1';
const DEFAULT_MUSIC_VOLUME_CAP = 0.15; // Strict 15% soft cap
const LOWPASS_CUTOFF_HZ = 1000; // Warm, muffled, relaxing 1000Hz lowpass filter
const CROSSFADE_SECONDS = 1.5; // Smooth 1.5s room transition crossfade
const DUCK_TARGET_GAIN = 0.4; // 60% dip (1.0 -> 0.40)
const LOOKAHEAD_MS = 35;
const SCHEDULE_AHEAD_SEC = 0.14;

interface MusicDeck {
  zone: MusicRoomZone;
  deckGain: GainNode;
  stepIndex: number;
  nextNoteTime: number;
  timerId: number | null;
  fadingOut: boolean;
  stopTimeoutId: number | null;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class BackgroundMusicEngine {
  private ctx: AudioContext | null = null;
  private lowpassFilter: BiquadFilterNode | null = null;
  private duckGain: GainNode | null = null;
  private musicMasterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeDeck: MusicDeck | null = null;
  private fadingDecks = new Set<MusicDeck>();

  private currentZone: MusicRoomZone = 'mansion';
  private muted = false;
  private baseVolume = DEFAULT_MUSIC_VOLUME_CAP;
  private unlocked = false;

  // Auto-ducking state
  private sustainedDuckKeys = new Set<string>();
  private tempDuckUntilMs = 0;
  private duckRestoreTimerId: number | null = null;
  private isCurrentlyDucked = false;

  private muteListeners = new Set<MusicMuteListener>();
  private zoneListeners = new Set<MusicZoneListener>();

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = window.localStorage.getItem(MUSIC_MUTE_STORAGE_KEY);
        if (stored === 'true') {
          this.muted = true;
        }
      }
    } catch {
      // ignore storage errors
    }
    this.installFirstGestureUnlock();
  }

  private installFirstGestureUnlock(): void {
    if (typeof window === 'undefined') return;
    const handleFirstGesture = () => {
      this.unlock();
      if (this.unlocked) {
        window.removeEventListener('pointerdown', handleFirstGesture, true);
        window.removeEventListener('touchstart', handleFirstGesture, true);
        window.removeEventListener('click', handleFirstGesture, true);
        window.removeEventListener('keydown', handleFirstGesture, true);
      }
    };
    window.addEventListener('pointerdown', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('click', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { capture: true, passive: true });
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        // Dedicated AudioContext & GainNode bus completely separate from SFX engine
        this.ctx = new AudioCtx();

        this.lowpassFilter = this.ctx.createBiquadFilter();
        this.lowpassFilter.type = 'lowpass';
        this.lowpassFilter.frequency.value = LOWPASS_CUTOFF_HZ;
        this.lowpassFilter.Q.value = 0.7;

        this.duckGain = this.ctx.createGain();
        this.duckGain.gain.value = 1.0;

        this.musicMasterGain = this.ctx.createGain();
        this.musicMasterGain.gain.value = this.muted ? 0 : this.baseVolume;

        // Routing: [Deck A / Deck B GainNodes] -> lowpassFilter (1000Hz) -> duckGain -> musicMasterGain (<= 0.15) -> destination
        this.lowpassFilter.connect(this.duckGain);
        this.duckGain.connect(this.musicMasterGain);
        this.musicMasterGain.connect(this.ctx.destination);

        this.ctx.onstatechange = () => {
          const running = this.ctx?.state === 'running';
          if (running) {
            this.unlocked = true;
            if (!this.activeDeck) {
              this.startDeck(this.currentZone, true);
            }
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
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink-tinted noise so snares, snaps & brushed percussion feel velvety
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.4));
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /** Safely unlock Web Audio on the user's first tap/click */
  public unlock(): boolean {
    const ctx = this.ensureGraph();
    if (!ctx) return false;
    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      void ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') {
            this.unlocked = true;
            if (!this.activeDeck) {
              this.startDeck(this.currentZone, true);
            }
          }
        })
        .catch(() => {
          // ignore autoplay restriction before gesture
        });
    }
    // Pre-warm audio hardware pipeline with a 1-sample silent buffer & pre-cache noise buffer async
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }
    if (!this.noiseBuffer) {
      window.setTimeout(() => {
        if (this.ctx && !this.noiseBuffer) {
          this.getNoiseBuffer(this.ctx);
        }
      }, 0);
    }
    if (ctx.state === 'running') {
      this.unlocked = true;
      if (!this.activeDeck) {
        this.startDeck(this.currentZone, true);
      }
      return true;
    }
    return false;
  }

  /** Map any game VenueId or room string to one of the 4 location-based beats */
  public classifyRoomZone(venueId?: string | null): MusicRoomZone {
    if (!venueId) return 'kitchen';
    const v = venueId.toLowerCase();

    // 1. Bedroom / Glam Suite / Penthouse
    if (/bedroom|glam_suite|suite|penthouse|dorm|boudoir/.test(v)) {
      return 'bedroom';
    }

    // 2. Club / Lounge / Pool / Nightclub / Yacht
    if (/club|lounge|nightclub|beach_club|yacht|bar|party|vip_lounge|rooftop_club/.test(v)) {
      return 'club';
    }

    // 3. Mansion / Living Room / Foyer / Driveway / Stage / Boardroom
    if (
      /mansion|foyer|living|grand_foyer|driveway|boardroom|street|audition|reunion|soundstage/.test(
        v
      )
    ) {
      return 'mansion';
    }

    // 4. Kitchen / Default Rooms (Executive Kitchen, Confessional, Boutique, Restaurant, Poets Corner, etc.)
    return 'kitchen';
  }

  public getCurrentZone(): MusicRoomZone {
    return this.currentZone;
  }

  public getZoneDisplayLabel(zone: MusicRoomZone = this.currentZone): string {
    switch (zone) {
      case 'mansion':
        return 'Mansion Lo-Fi Rap';
      case 'bedroom':
        return 'Bedroom Slow-Jam R&B';
      case 'club':
        return 'Club Filtered House';
      case 'kitchen':
      default:
        return 'Cozy Lo-Fi Chill';
    }
  }

  /** Automatically switches beats with a smooth 1.5-second crossfade when the room changes */
  public setVenue(venueId?: string | null): void {
    const nextZone = this.classifyRoomZone(venueId);
    if (nextZone === this.currentZone && this.activeDeck) {
      return;
    }
    this.currentZone = nextZone;
    this.emitZone(nextZone);

    if (!this.ctx || this.ctx.state !== 'running') {
      // Will start directly on this zone once AudioContext unlocks on first user tap
      return;
    }
    this.crossfadeToZone(nextZone);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(nextMuted: boolean): boolean {
    const normalized = Boolean(nextMuted);
    this.muted = normalized;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(MUSIC_MUTE_STORAGE_KEY, String(normalized));
      }
    } catch {
      // ignore storage errors
    }

    if (this.ctx && this.musicMasterGain) {
      const now = this.ctx.currentTime;
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.setTargetAtTime(normalized ? 0 : this.baseVolume, now, 0.06);
    }

    this.emitMute(normalized);
    return normalized;
  }

  public toggleMute(): boolean {
    this.unlock();
    return this.setMuted(!this.muted);
  }

  public subscribeMute(cb: MusicMuteListener): () => void {
    this.muteListeners.add(cb);
    return () => {
      this.muteListeners.delete(cb);
    };
  }

  public subscribeZone(cb: MusicZoneListener): () => void {
    this.zoneListeners.add(cb);
    return () => {
      this.zoneListeners.delete(cb);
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

  private emitZone(zone: MusicRoomZone): void {
    for (const cb of this.zoneListeners) {
      try {
        cb(zone);
      } catch {
        // ignore listener errors
      }
    }
  }

  // ============================================================================
  // AUTO-DUCKING ENGINE (Smooth 60% Volume Dip During Calls, SFX & Character Speech)
  // ============================================================================

  /** Temporarily dip music volume by 60% (to 40% of normal) and smoothly recover after durationMs */
  public duckTemporarily(durationMs = 900): void {
    const targetUntil = performance.now() + Math.max(250, durationMs);
    if (targetUntil > this.tempDuckUntilMs) {
      this.tempDuckUntilMs = targetUntil;
    }
    this.applyDuckState(true);

    if (this.duckRestoreTimerId !== null) {
      window.clearTimeout(this.duckRestoreTimerId);
    }
    const waitMs = Math.max(250, this.tempDuckUntilMs - performance.now() + 40);
    this.duckRestoreTimerId = window.setTimeout(() => {
      this.duckRestoreTimerId = null;
      if (performance.now() >= this.tempDuckUntilMs && this.sustainedDuckKeys.size === 0) {
        this.applyDuckState(false);
      }
    }, waitMs);
  }

  /** Hold a sustained 60% duck while a phone call or cutscene is active */
  public setSustainedDuck(key: string, active: boolean): void {
    if (active) {
      this.sustainedDuckKeys.add(key);
      this.applyDuckState(true);
    } else {
      this.sustainedDuckKeys.delete(key);
      if (this.sustainedDuckKeys.size === 0 && performance.now() >= this.tempDuckUntilMs) {
        this.applyDuckState(false);
      }
    }
  }

  private applyDuckState(shouldDuck: boolean): void {
    if (!this.ctx || !this.duckGain) {
      this.isCurrentlyDucked = shouldDuck;
      return;
    }
    if (this.isCurrentlyDucked === shouldDuck) return;
    this.isCurrentlyDucked = shouldDuck;

    const now = this.ctx.currentTime;
    this.duckGain.gain.cancelScheduledValues(now);
    this.duckGain.gain.setValueAtTime(this.duckGain.gain.value, now);
    if (shouldDuck) {
      // Smooth, fast dip down by 60% (to 0.40)
      this.duckGain.gain.linearRampToValueAtTime(DUCK_TARGET_GAIN, now + 0.12);
    } else {
      // Relaxed smooth swell back up to 1.0
      this.duckGain.gain.linearRampToValueAtTime(1.0, now + 0.55);
    }
  }

  // ============================================================================
  // DUAL-DECK 1.5-SECOND CROSSFADE MANAGEMENT
  // ============================================================================

  private crossfadeToZone(nextZone: MusicRoomZone): void {
    if (!this.ctx || !this.lowpassFilter) return;
    if (this.activeDeck && this.activeDeck.zone === nextZone && !this.activeDeck.fadingOut) {
      return;
    }

    const prevDeck = this.activeDeck;
    if (prevDeck) {
      this.fadeOutAndRetireDeck(prevDeck, CROSSFADE_SECONDS);
    }
    this.startDeck(nextZone, true);
  }

  private fadeOutAndRetireDeck(deck: MusicDeck, fadeSec: number): void {
    if (!this.ctx || deck.fadingOut) return;
    deck.fadingOut = true;
    this.fadingDecks.add(deck);

    const now = this.ctx.currentTime;
    const g = deck.deckGain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(Math.max(0.0001, g.value), now);
    g.linearRampToValueAtTime(0.0001, now + fadeSec);

    deck.stopTimeoutId = window.setTimeout(() => {
      if (deck.timerId !== null) {
        window.clearInterval(deck.timerId);
        deck.timerId = null;
      }
      try {
        deck.deckGain.disconnect();
      } catch {
        // ignore disconnect errors
      }
      this.fadingDecks.delete(deck);
    }, Math.ceil(fadeSec * 1000) + 120);
  }

  private startDeck(zone: MusicRoomZone, fadeIn: boolean): void {
    if (!this.ctx || !this.lowpassFilter) return;
    const now = this.ctx.currentTime;

    const deckGain = this.ctx.createGain();
    deckGain.gain.setValueAtTime(fadeIn ? 0.0001 : 1.0, now);
    deckGain.connect(this.lowpassFilter);

    if (fadeIn) {
      deckGain.gain.linearRampToValueAtTime(1.0, now + CROSSFADE_SECONDS);
    }

    const deck: MusicDeck = {
      zone,
      deckGain,
      stepIndex: 0,
      nextNoteTime: now + 0.06,
      timerId: null,
      fadingOut: false,
      stopTimeoutId: null,
    };

    deck.timerId = window.setInterval(() => {
      this.schedulerTick(deck);
    }, LOOKAHEAD_MS);

    this.activeDeck = deck;

    // Ensure duck gain reflects any active call/SFX immediately
    if (this.duckGain) {
      const shouldDuck =
        this.sustainedDuckKeys.size > 0 || performance.now() < this.tempDuckUntilMs;
      this.isCurrentlyDucked = !shouldDuck; // force apply
      this.applyDuckState(shouldDuck);
    }
  }

  private getZoneBpm(zone: MusicRoomZone): number {
    switch (zone) {
      case 'mansion':
        return 82; // Laid-back lo-fi rap
      case 'bedroom':
        return 68; // Smooth slow-jam R&B
      case 'club':
        return 118; // Filtered house/club lounge
      case 'kitchen':
      default:
        return 74; // Cozy lo-fi chill
    }
  }

  private schedulerTick(deck: MusicDeck): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Skip scheduling notes while completely muted so CPU stays near 0%
    if (this.muted) {
      deck.nextNoteTime = this.ctx.currentTime + 0.08;
      return;
    }

    const bpm = this.getZoneBpm(deck.zone);
    const sixteenthDur = 60 / bpm / 4;

    // Guard against tab-backgrounding catch-up bursts
    if (deck.nextNoteTime < this.ctx.currentTime - 0.35) {
      deck.nextNoteTime = this.ctx.currentTime + 0.05;
    }

    while (deck.nextNoteTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      // Subtle human lo-fi swing on odd 16th steps
      const swingOffset =
        deck.zone === 'club'
          ? 0
          : deck.stepIndex % 2 === 1
            ? sixteenthDur * (deck.zone === 'mansion' ? 0.14 : 0.09)
            : 0;
      const playTime = deck.nextNoteTime + swingOffset;

      this.scheduleStepForZone(deck.zone, deck.stepIndex, playTime, sixteenthDur, deck.deckGain);

      deck.nextNoteTime += sixteenthDur;
      deck.stepIndex = (deck.stepIndex + 1) % 64; // 4-bar 16th-note loop (64 steps)
    }
  }

  // ============================================================================
  // PROCEDURAL INSTRUMENT SYNTHESIZERS (WARM, CHILL, NON-FATIGUING)
  // ============================================================================

  private playSoft808Sub(
    ctx: AudioContext,
    out: AudioNode,
    t: number,
    midiNote: number,
    dur: number,
    amp: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = midiToFreq(midiNote);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 1.18, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, t + 0.045);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(amp, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  private playWarmKick(
    ctx: AudioContext,
    out: AudioNode,
    t: number,
    amp: number,
    pitchStart = 115,
    pitchEnd = 42,
    decay = 0.2
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchStart, t);
    osc.frequency.exponentialRampToValueAtTime(pitchEnd, t + Math.min(0.09, decay * 0.5));

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(amp, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + decay + 0.02);
  }

  private playBoomBapSnare(ctx: AudioContext, out: AudioNode, t: number, amp: number): void {
    // Soft muffled papery snare body + warm noise tail
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(780, t);
    bp.Q.setValueAtTime(1.1, t);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, t);
    nGain.gain.linearRampToValueAtTime(amp, t + 0.006);
    nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(out);
    noise.start(t);
    noise.stop(t + 0.18);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(185, t);
    body.frequency.exponentialRampToValueAtTime(118, t + 0.08);
    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(amp * 0.45, t);
    bGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    body.connect(bGain);
    bGain.connect(out);
    body.start(t);
    body.stop(t + 0.1);
  }

  private playSoftFingerSnap(ctx: AudioContext, out: AudioNode, t: number, amp: number): void {
    // Organic R&B finger snap (double micro-transient bandpass)
    [0, 0.014].forEach((offset, idx) => {
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(idx === 0 ? 920 : 1280, t + offset);
      bp.Q.setValueAtTime(3.2, t + offset);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + offset);
      g.gain.linearRampToValueAtTime(amp * (idx === 0 ? 0.65 : 1.0), t + offset + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.055);

      noise.connect(bp);
      bp.connect(g);
      g.connect(out);
      noise.start(t + offset);
      noise.stop(t + offset + 0.065);
    });
  }

  private playBrushedHat(
    ctx: AudioContext,
    out: AudioNode,
    t: number,
    amp: number,
    dur = 0.065
  ): void {
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950, t);
    bp.Q.setValueAtTime(1.4, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    noise.connect(bp);
    bp.connect(g);
    g.connect(out);
    noise.start(t);
    noise.stop(t + dur + 0.02);
  }

  private playElectricPianoChord(
    ctx: AudioContext,
    out: AudioNode,
    t: number,
    midiNotes: number[],
    dur: number,
    amp: number,
    style: 'lofi_ep' | 'rhodes' | 'house_pad' | 'cozy_piano'
  ): void {
    const chordGain = ctx.createGain();
    const attack = style === 'rhodes' ? 0.05 : style === 'house_pad' ? 0.09 : 0.025;

    chordGain.gain.setValueAtTime(0.0001, t);
    chordGain.gain.linearRampToValueAtTime(amp, t + attack);
    chordGain.gain.exponentialRampToValueAtTime(amp * 0.52, t + dur * 0.65);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    chordGain.connect(out);

    midiNotes.forEach((midi, idx) => {
      const freq = midiToFreq(midi);
      const strum = style === 'rhodes' || style === 'cozy_piano' ? idx * 0.018 : idx * 0.007;
      const start = t + strum;

      const osc = ctx.createOscillator();
      osc.type = style === 'house_pad' ? 'triangle' : 'sine';
      // Subtle vintage lo-fi detune for warmth
      osc.frequency.setValueAtTime(freq * (1 + (idx % 2 === 0 ? 0.0016 : -0.0014)), start);

      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(1 / Math.max(2.6, midiNotes.length), start);

      osc.connect(voiceGain);
      voiceGain.connect(chordGain);
      osc.start(start);
      osc.stop(t + dur + 0.05);

      // Gentle warm 2nd harmonic bell tine for Rhodes & electric piano
      if (style === 'rhodes' || style === 'lofi_ep' || style === 'cozy_piano') {
        const tine = ctx.createOscillator();
        tine.type = 'triangle';
        tine.frequency.setValueAtTime(freq * 2, start);
        const tineGain = ctx.createGain();
        tineGain.gain.setValueAtTime(0.0001, start);
        tineGain.gain.linearRampToValueAtTime(
          style === 'rhodes' ? 0.09 : 0.055,
          start + 0.015
        );
        tineGain.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(0.42, dur * 0.45));
        tine.connect(tineGain);
        tineGain.connect(chordGain);
        tine.start(start);
        tine.stop(start + Math.min(0.45, dur * 0.5));
      }
    });
  }

  private playWarmSynthBass(
    ctx: AudioContext,
    out: AudioNode,
    t: number,
    midiNote: number,
    dur: number,
    amp: number
  ): void {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(midiToFreq(midiNote), t);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, t);
    lp.frequency.exponentialRampToValueAtTime(175, t + dur);
    lp.Q.setValueAtTime(1.2, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(amp, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  // ============================================================================
  // 4 LOCATION-BASED GROOVE SEQUENCERS (64 STEPS = 4 BARS)
  // ============================================================================

  private scheduleStepForZone(
    zone: MusicRoomZone,
    step: number,
    t: number,
    sixteenth: number,
    out: GainNode
  ): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const bar = Math.floor(step / 16); // 0..3
    const beatStep = step % 16; // 0..15

    if (zone === 'mansion') {
      // MANSION / LIVING ROOM / FOYER: Laid-back lo-fi rap beat (82 BPM)
      // Fm7 -> DbMaj7 -> Bbm7 -> C7
      const chords = [
        [53, 56, 60, 63], // Fm7
        [49, 53, 56, 60], // DbMaj7
        [46, 53, 56, 60], // Bbm9
        [48, 52, 55, 58], // C7
      ];
      const bassRoots = [41, 37, 34, 36]; // F2, Db2, Bb1, C2

      // Mellow minor electric piano chords on bar downbeat + subtle ghost stab on step 10
      if (beatStep === 0) {
        this.playElectricPianoChord(ctx, out, t, chords[bar], sixteenth * 12, 0.34, 'lofi_ep');
      } else if (beatStep === 10 && bar % 2 === 1) {
        this.playElectricPianoChord(ctx, out, t, chords[bar], sixteenth * 5, 0.16, 'lofi_ep');
      }

      // Soft muted 808 sub-bass
      if (beatStep === 0 || beatStep === 7 || (beatStep === 14 && bar % 2 === 0)) {
        const subNote = beatStep === 14 ? bassRoots[(bar + 1) % 4] : bassRoots[bar];
        this.playSoft808Sub(ctx, out, t, subNote, sixteenth * 5.2, 0.42);
      }

      // Laid-back boom-bap kick & gentle snare
      if (beatStep === 0 || beatStep === 7 || beatStep === 10) {
        this.playWarmKick(ctx, out, t, beatStep === 0 ? 0.38 : 0.25, 112, 44, 0.2);
      }
      if (beatStep === 4 || beatStep === 12) {
        this.playBoomBapSnare(ctx, out, t, 0.22);
      }
      if (beatStep % 2 === 0) {
        this.playBrushedHat(ctx, out, t, beatStep % 4 === 2 ? 0.055 : 0.032, 0.045);
      }
      return;
    }

    if (zone === 'bedroom') {
      // BEDROOM: Smooth slow-jam R&B instrumental (68 BPM)
      // Ebmaj9 -> Cm9 -> Abmaj9 -> Bb13
      const chords = [
        [51, 55, 58, 62, 65], // Ebmaj9
        [48, 51, 55, 58, 62], // Cm9
        [44, 48, 51, 55, 58], // Abmaj9
        [46, 50, 53, 56, 60], // Bb9
      ];
      const bassWalk = [
        [39, 39, 43], // Eb2 -> G2
        [36, 36, 39], // C2 -> Eb2
        [32, 32, 36], // Ab1 -> C2
        [34, 34, 38], // Bb1 -> D2
      ];

      // Warm Rhodes chords sustaining smoothly
      if (beatStep === 0) {
        this.playElectricPianoChord(ctx, out, t, chords[bar], sixteenth * 14.5, 0.36, 'rhodes');
      } else if (beatStep === 10) {
        // Gentle upper Rhodes sparkle voicing
        this.playElectricPianoChord(
          ctx,
          out,
          t,
          chords[bar].slice(2),
          sixteenth * 5.5,
          0.16,
          'rhodes'
        );
      }

      // Subtle smooth sine bassline
      if (beatStep === 0) {
        this.playSoft808Sub(ctx, out, t, bassWalk[bar][0], sixteenth * 7.5, 0.32);
      } else if (beatStep === 8) {
        this.playSoft808Sub(ctx, out, t, bassWalk[bar][1], sixteenth * 4.5, 0.24);
      } else if (beatStep === 14) {
        this.playSoft808Sub(ctx, out, t, bassWalk[bar][2], sixteenth * 2.5, 0.2);
      }

      // Soft slow-jam kick + finger snaps on 2 & 4
      if (beatStep === 0 || (beatStep === 11 && bar % 2 === 1)) {
        this.playWarmKick(ctx, out, t, 0.26, 96, 40, 0.24);
      }
      if (beatStep === 4 || beatStep === 12) {
        this.playSoftFingerSnap(ctx, out, t, 0.21);
      }
      return;
    }

    if (zone === 'club') {
      // CLUB / LOUNGE: Filtered house/club beat (118 BPM, warm muffled ambient lounge)
      // Am9 -> Fmaj7 -> Dm9 -> Em7
      const chords = [
        [57, 60, 64, 67, 71], // Am9
        [53, 57, 60, 64], // Fmaj7
        [50, 53, 57, 60, 64], // Dm9
        [52, 55, 59, 62], // Em7
      ];
      const bassRoots = [45, 41, 38, 40]; // A2, F2, D2, E2

      // Soft four-on-the-floor pulse
      if (beatStep % 4 === 0) {
        this.playWarmKick(ctx, out, t, 0.34, 108, 45, 0.17);
      }

      // Gentle muffled off-beat house hat/shaker
      if (beatStep % 4 === 2) {
        this.playBrushedHat(ctx, out, t, 0.065, 0.075);
      }

      // Warm syncopated house synth bass
      if (beatStep === 0 || beatStep === 3 || beatStep === 6 || beatStep === 10 || beatStep === 14) {
        const note = beatStep === 14 ? bassRoots[bar] + 7 : bassRoots[bar];
        this.playWarmSynthBass(ctx, out, t, note, sixteenth * 2.3, 0.28);
      }

      // Muffled deep-house lounge chords
      if (beatStep === 0 || beatStep === 6) {
        this.playElectricPianoChord(
          ctx,
          out,
          t,
          chords[bar],
          sixteenth * (beatStep === 0 ? 5.5 : 8),
          beatStep === 0 ? 0.26 : 0.19,
          'house_pad'
        );
      }
      return;
    }

    // KITCHEN / DEFAULT ROOMS: Cozy, soft lo-fi chill beat (74 BPM)
    // Cmaj7 -> Am7 -> Fmaj7 -> G6
    const chords = [
      [48, 52, 55, 59], // Cmaj7
      [45, 52, 55, 60], // Am7
      [41, 48, 52, 57], // Fmaj7
      [43, 50, 52, 59], // G6
    ];
    const gentleArpNotes = [64, 67, 71, 69, 64, 60, 62, 67];

    if (beatStep === 0) {
      this.playElectricPianoChord(ctx, out, t, chords[bar], sixteenth * 14, 0.31, 'cozy_piano');
    } else if (beatStep === 8 || beatStep === 12) {
      const noteIdx = (bar * 2 + (beatStep === 12 ? 1 : 0)) % gentleArpNotes.length;
      this.playElectricPianoChord(
        ctx,
        out,
        t,
        [gentleArpNotes[noteIdx]],
        sixteenth * 4.5,
        0.16,
        'cozy_piano'
      );
    }

    // Very light brushed rhythm & feather-soft muted kick
    if (beatStep === 0 || beatStep === 10) {
      this.playWarmKick(ctx, out, t, beatStep === 0 ? 0.22 : 0.14, 92, 42, 0.18);
    }
    if (beatStep === 4 || beatStep === 12) {
      this.playBrushedHat(ctx, out, t, 0.085, 0.12);
    } else if (beatStep % 2 === 0) {
      this.playBrushedHat(ctx, out, t, 0.028, 0.045);
    }
  }
}

export const backgroundMusicEngine = new BackgroundMusicEngine();
