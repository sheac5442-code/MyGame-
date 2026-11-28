/**
 * Procedural Web Audio Cinematic Music & Foley Engine for Baddies to Boardrooms Cutscenes.
 * Zero external audio files — 100% synthesized in real time via Web Audio API.
 * Respects mute/volume state and ducks automatically when dialogue is speaking.
 */

export type CutsceneMusicMood =
  | 'hiphop_empire'
  | 'boardroom_tension'
  | 'lounge_drama'
  | 'night_suspense'
  | 'investor_showdown'
  | 'rooftop_finale'
  | 'silent';

export type CutsceneSfxCue =
  | 'suv_engine'
  | 'elevator_ding'
  | 'elevator_doors'
  | 'skateboard_roll'
  | 'phone_ring'
  | 'phone_text'
  | 'tv_power_on'
  | 'tv_power_off'
  | 'helicopter_pass'
  | 'bass_drop'
  | 'group_laugh'
  | 'suspense_hit'
  | 'crowd_gasp'
  | 'laptop_chime';

class CutsceneMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private currentMood: CutsceneMusicMood = 'silent';
  private stepIndex = 0;
  private isMuted = false;
  private musicVolume = 0.24;
  private sfxVolume = 0.45;
  private duckFactor = 1.0;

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
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.syncGains();
      } catch {
        this.ctx = null;
        this.masterGain = null;
        this.musicGain = null;
        this.sfxGain = null;
        return null;
      }
    }
    if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private syncGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    try {
      const now = Number.isFinite(this.ctx.currentTime) ? this.ctx.currentTime : 0;
      const musicTarget = Number.isFinite(this.musicVolume * this.duckFactor)
        ? Math.max(0, this.musicVolume * this.duckFactor)
        : 0.24;
      const sfxTarget = Number.isFinite(this.sfxVolume) ? Math.max(0, this.sfxVolume) : 0.45;
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 1, now, 0.04);
      this.musicGain.gain.setTargetAtTime(musicTarget, now, 0.08);
      this.sfxGain.gain.setTargetAtTime(sfxTarget, now, 0.04);
    } catch {
      // Ignore AudioParam timing errors on closed/interrupted contexts
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    this.syncGains();
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      void ctx.resume().catch(() => {});
    }
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }
  }

  public setVolumes(musicVol: number, sfxVol: number): void {
    this.musicVolume = Math.max(0, Math.min(0.65, musicVol * 1.45));
    this.sfxVolume = Math.max(0, Math.min(0.85, sfxVol * 0.75));
    this.syncGains();
  }

  public setDialogueDucking(speaking: boolean): void {
    this.duckFactor = speaking ? 0.36 : 1.0;
    this.syncGains();
  }

  private fadeOutTimer: number | null = null;

  public startMood(mood: CutsceneMusicMood): void {
    if (this.fadeOutTimer !== null) {
      window.clearTimeout(this.fadeOutTimer);
      this.fadeOutTimer = null;
    }
    if (mood === 'silent') {
      this.stopMusic();
      return;
    }
    if (this.currentMood === mood && this.loopTimer !== null) {
      return;
    }
    const wasSilent = this.currentMood === 'silent' || this.loopTimer === null;
    this.stopMusic();
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (wasSilent && this.musicGain && !this.isMuted) {
      const now = ctx.currentTime;
      const target = Math.max(0.0001, this.musicVolume * this.duckFactor);
      try {
        this.musicGain.gain.cancelScheduledValues(now);
        this.musicGain.gain.setValueAtTime(0.0001, now);
        this.musicGain.gain.linearRampToValueAtTime(target, now + 0.45);
      } catch {
        // ignore WebAudio ramp errors
      }
    }

    this.currentMood = mood;
    this.stepIndex = 0;

    const bpm =
      mood === 'hiphop_empire'
        ? 86
        : mood === 'boardroom_tension'
          ? 78
          : mood === 'lounge_drama'
            ? 84
            : mood === 'night_suspense'
              ? 68
              : mood === 'investor_showdown'
                ? 82
                : 76;

    const sixteenthMs = (60 / bpm / 4) * 1000;

    const tick = () => {
      if (this.currentMood !== mood) return;
      this.scheduleMusicStep(mood, this.stepIndex);
      this.stepIndex = (this.stepIndex + 1) % 32;
    };

    tick();
    this.loopTimer = window.setInterval(tick, sixteenthMs);
  }

  public fadeOutAndStop(durationMs = 380): void {
    if (this.fadeOutTimer !== null) {
      window.clearTimeout(this.fadeOutTimer);
      this.fadeOutTimer = null;
    }
    if (this.loopTimer === null && this.currentMood === 'silent') return;
    const ctx = this.ctx;
    if (ctx && this.musicGain && ctx.state === 'running') {
      const now = ctx.currentTime;
      try {
        this.musicGain.gain.cancelScheduledValues(now);
        this.musicGain.gain.setValueAtTime(Math.max(0.0001, this.musicGain.gain.value), now);
        this.musicGain.gain.linearRampToValueAtTime(0.0001, now + durationMs / 1000);
      } catch {
        // ignore WebAudio ramp errors
      }
      this.fadeOutTimer = window.setTimeout(() => {
        this.fadeOutTimer = null;
        this.stopMusic();
        this.syncGains();
      }, durationMs + 30);
    } else {
      this.stopMusic();
    }
  }

  public stopMusic(): void {
    if (this.fadeOutTimer !== null) {
      window.clearTimeout(this.fadeOutTimer);
      this.fadeOutTimer = null;
    }
    this.currentMood = 'silent';
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private scheduleMusicStep(mood: CutsceneMusicMood, step: number): void {
    const ctx = this.ctx;
    const out = this.musicGain;
    if (!ctx || !out || ctx.state !== 'running' || this.isMuted) return;

    const now = ctx.currentTime + 0.015;

    if (mood === 'hiphop_empire') {
      // Deep cinematic hip-hop beat: booming 808 bassline + crisp hats + dramatic minor brass/keys
      if (step === 0 || step === 10 || step === 16 || step === 22) {
        this.play808Kick(ctx, out, now, step === 0 ? 52 : step === 16 ? 46 : 55, 0.55);
      }
      if (step === 4 || step === 12 || step === 20 || step === 28) {
        this.playSnare(ctx, out, now, 0.22);
      }
      if (step % 2 === 0 || step === 15 || step === 31) {
        this.playHiHat(ctx, out, now, step % 4 === 0 ? 0.09 : 0.045);
      }
      if (step === 0) {
        this.playCinematicPad(ctx, out, now, [110, 130.81, 164.81, 220], 2.2, 0.14);
      } else if (step === 16) {
        this.playCinematicPad(ctx, out, now, [87.31, 130.81, 174.61, 207.65], 2.2, 0.14);
      }
      if (step === 6 || step === 14 || step === 24) {
        const note = step === 6 ? 329.63 : step === 14 ? 392.0 : 293.66;
        this.playPluckBell(ctx, out, now, note, 0.08);
      }
    } else if (mood === 'boardroom_tension' || mood === 'investor_showdown') {
      // Sleek high-stakes executive drama underscore
      if (step === 0 || step === 16) {
        this.play808Kick(ctx, out, now, mood === 'investor_showdown' ? 44 : 49, 0.42);
      }
      if (step % 4 === 0) {
        this.playSubPulse(ctx, out, now, step < 16 ? 55 : 49, 0.15);
      }
      if (step === 8 || step === 24) {
        this.playHiHat(ctx, out, now, 0.05);
      }
      if (step === 0) {
        this.playCinematicPad(ctx, out, now, [146.83, 174.61, 220], 2.6, 0.11);
      } else if (step === 16) {
        this.playCinematicPad(ctx, out, now, [130.81, 164.81, 196], 2.6, 0.11);
      }
    } else if (mood === 'lounge_drama') {
      // Smooth R&B/hip-hop groove with tension accents
      if (step === 0 || step === 14 || step === 18) {
        this.play808Kick(ctx, out, now, 58, 0.36);
      }
      if (step === 4 || step === 20) {
        this.playSnare(ctx, out, now, 0.15);
      }
      if (step === 0) {
        this.playCinematicPad(ctx, out, now, [174.61, 220, 261.63], 2.1, 0.1);
      } else if (step === 16) {
        this.playCinematicPad(ctx, out, now, [146.83, 196, 246.94], 2.1, 0.1);
      }
    } else if (mood === 'night_suspense') {
      // Moody thriller pulse for Nyx's secret phone call
      if (step === 0 || step === 16) {
        this.playSubPulse(ctx, out, now, 41.2, 0.22);
      }
      if (step === 0) {
        this.playCinematicPad(ctx, out, now, [82.41, 123.47, 155.56], 3.0, 0.12);
      }
      if (step === 10 || step === 26) {
        this.playPluckBell(ctx, out, now, step === 10 ? 493.88 : 466.16, 0.06);
      }
    } else if (mood === 'rooftop_finale') {
      // Sweeping empire finale anthem
      if (step === 0 || step === 12 || step === 16) {
        this.play808Kick(ctx, out, now, step === 16 ? 49 : 55, 0.48);
      }
      if (step === 8 || step === 24) {
        this.playSnare(ctx, out, now, 0.18);
      }
      if (step === 0) {
        this.playCinematicPad(ctx, out, now, [110, 164.81, 220, 329.63], 2.8, 0.16);
      } else if (step === 16) {
        this.playCinematicPad(ctx, out, now, [98, 146.83, 196, 293.66], 2.8, 0.16);
      }
    }
  }

  private play808Kick(
    ctx: AudioContext,
    out: GainNode,
    time: number,
    baseFreq: number,
    gainVal: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 2.6, time);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, time + 0.09);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.78, time + 0.48);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainVal, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.52);

    osc.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + 0.55);
  }

  private playSubPulse(
    ctx: AudioContext,
    out: GainNode,
    time: number,
    freq: number,
    gainVal: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainVal, time + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);
    osc.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + 0.38);
  }

  private playSnare(ctx: AudioContext, out: GainNode, time: number, gainVal: number): void {
    const bufferSize = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(time);
  }

  private playHiHat(ctx: AudioContext, out: GainNode, time: number, gainVal: number): void {
    const bufferSize = Math.floor(ctx.sampleRate * 0.045);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(time);
  }

  private playCinematicPad(
    ctx: AudioContext,
    out: GainNode,
    time: number,
    freqs: number[],
    duration: number,
    gainVal: number
  ): void {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(720, time);
    filter.connect(out);

    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, time);
      gain.gain.setValueAtTime(0.0005, time);
      gain.gain.linearRampToValueAtTime(gainVal / freqs.length, time + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0005, time + duration);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    });
  }

  private playPluckBell(
    ctx: AudioContext,
    out: GainNode,
    time: number,
    freq: number,
    gainVal: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainVal, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.6);
    osc.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + 0.65);
  }

  public playSfx(cue: CutsceneSfxCue): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain;
    if (!ctx || !out || this.isMuted) return;

    const now = ctx.currentTime + 0.01;

    switch (cue) {
      case 'suv_engine': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(52, now);
        osc.frequency.linearRampToValueAtTime(76, now + 0.55);
        osc.frequency.linearRampToValueAtTime(44, now + 1.3);
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 180;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.28, now + 0.25);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
        osc.connect(filt);
        filt.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 1.4);
        break;
      }

      case 'elevator_ding': {
        this.playPluckBell(ctx, out, now, 1318.5, 0.32);
        this.playPluckBell(ctx, out, now + 0.14, 1046.5, 0.24);
        break;
      }

      case 'elevator_doors': {
        const bufferSize = Math.floor(ctx.sampleRate * 0.75);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          const env = Math.sin((i / bufferSize) * Math.PI);
          data[i] = (Math.random() * 2 - 1) * env * 0.35;
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const filt = ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(420, now);
        filt.frequency.linearRampToValueAtTime(680, now + 0.75);
        const gain = ctx.createGain();
        gain.gain.value = 0.26;
        src.connect(filt);
        filt.connect(gain);
        gain.connect(out);
        src.start(now);
        break;
      }

      case 'skateboard_roll': {
        const bufferSize = Math.floor(ctx.sampleRate * 0.9);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          const t = i / bufferSize;
          const rattle = 0.65 + 0.35 * Math.sin(i * 0.045);
          data[i] = (Math.random() * 2 - 1) * rattle * (1 - t * 0.7);
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const filt = ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = 340;
        const gain = ctx.createGain();
        gain.gain.value = 0.24;
        src.connect(filt);
        filt.connect(gain);
        gain.connect(out);
        src.start(now);
        break;
      }

      case 'phone_ring':
      case 'phone_text': {
        break;
      }

      case 'tv_power_on': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.26);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.4);
        break;
      }

      case 'tv_power_off': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.24);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.3);
        break;
      }

      case 'helicopter_pass': {
        const bufferSize = Math.floor(ctx.sampleRate * 2.4);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          const sec = i / ctx.sampleRate;
          const env = Math.sin((i / bufferSize) * Math.PI);
          const chop = 0.5 + 0.5 * Math.sin(sec * Math.PI * 2 * 13);
          data[i] = (Math.random() * 2 - 1) * chop * env * 0.55;
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 320;
        const gain = ctx.createGain();
        gain.gain.value = 0.4;
        src.connect(filt);
        filt.connect(gain);
        gain.connect(out);
        src.start(now);
        break;
      }

      case 'bass_drop':
      case 'suspense_hit': {
        this.play808Kick(ctx, out, now, 38, 0.65);
        this.playCinematicPad(ctx, out, now, [55, 82.41, 116.54], 1.4, 0.25);
        break;
      }

      case 'crowd_gasp': {
        const bufferSize = Math.floor(ctx.sampleRate * 0.45);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          const env = Math.sin((i / bufferSize) * Math.PI);
          data[i] = (Math.random() * 2 - 1) * env * 0.35;
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const filt = ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(900, now);
        filt.frequency.linearRampToValueAtTime(1450, now + 0.35);
        const gain = ctx.createGain();
        gain.gain.value = 0.25;
        src.connect(filt);
        filt.connect(gain);
        gain.connect(out);
        src.start(now);
        break;
      }

      case 'group_laugh': {
        [0, 0.14, 0.28, 0.44].forEach((offset, idx) => {
          this.playPluckBell(ctx, out, now + offset, 520 + idx * 65, 0.12);
        });
        break;
      }

      case 'laptop_chime': {
        this.playPluckBell(ctx, out, now, 783.99, 0.16);
        this.playPluckBell(ctx, out, now + 0.08, 1046.5, 0.18);
        break;
      }
    }
  }
}

export const cutsceneMusicEngine = new CutsceneMusicEngine();
