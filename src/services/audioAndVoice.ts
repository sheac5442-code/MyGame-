import { CharacterId, EmotionState, GestureState, VoiceProfile } from '../types/game';
import { enforceMildProfanityFilter } from '../utils/dialogueContentFilter';
import { soundEngine } from './soundEngine';
import { backgroundMusicEngine } from './backgroundMusicEngine';

export interface AudioFailureState {
  message: string;
  errorMessage?: string;
  speakerId: CharacterId;
  text: string;
}

export interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  isMuted: boolean;
}

export type VocalMannerismType =
  | 'teeth_suck'
  | 'lip_smack'
  | 'tsk_snap'
  | 'exasperated_sigh'
  | 'loud_scoff'
  | 'sharp_inhale'
  | 'sarcastic_chuckle'
  | 'mm_hmm'
  | 'boss_throat_clear';

export interface VocalReactionEvent {
  speakerId: CharacterId;
  mannerism: VocalMannerismType;
  emotion: EmotionState;
  gesture: GestureState;
  isConfessional?: boolean;
  durationMs: number;
  intensity: number;
  timestamp: number;
}

export type RealityTvSfxType =
  | 'thud'
  | 'swoosh'
  | 'breaking_glass'
  | 'punch'
  | 'slap'
  | 'heels_walk'
  | 'door_open'
  | 'door_slam'
  | 'camera_shutter'
  | 'camera_record_beep'
  | 'crowd_gasp'
  | 'crowd_shout'
  | 'dramatic_sting'
  | 'suspense_drone'
  | 'record_scratch'
  | 'security_whistle'
  | 'button_click'
  | 'voting_chime'
  | 'bell_ding';

export type MouthViseme = 'rest' | 'slight' | 'mid' | 'wide' | 'round' | 'open';

type MouthCallback = (
  level: number,
  viseme: MouthViseme,
  activeSpeakerId: CharacterId | null
) => void;

type VocalReactionCallback = (event: VocalReactionEvent) => void;

export interface QueuedVoiceItem {
  speakerId: CharacterId;
  text: string;
  voiceProfile?: VoiceProfile;
  voiceDirection?: string;
  emotion?: EmotionState;
  gesture?: GestureState;
  isConfessional?: boolean;
  forceRestart?: boolean;
  ownerKey?: string;
  lineLockKey?: string;
  venueId?: string;
  isCliffhanger?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}

export type SpokenSfxCueType =
  | 'lip_smack'
  | 'teeth_smack'
  | 'laugh'
  | 'chuckle'
  | 'scoff'
  | 'sigh'
  | 'gasp'
  | 'groan'
  | 'hum'
  | 'throat_clear'
  | 'clap'
  | 'snap'
  | 'stomp'
  | 'slap'
  | 'slam'
  | 'sip'
  | 'mic_drop'
  | 'crowd_laugh'
  | 'crowd_cheer'
  | 'music_drop';

export interface SanitizedTtsPayload {
  spokenText: string;
  cues: SpokenSfxCueType[];
}

const SPEAKER_PREFIX_REGEX =
  /^\s*(?:CARMEN|JAYDA|SAIGE|NYX|PRIYA|ZENA|AMARA|NYLAH(?:\s+NYNY)?|MONIQUE|TYSHEA|SHEA|KEISHA|VALENTINA|DIAMOND|LEXI|TIANA|ZURI|CHANEL|ROXY|ROXIE|ROXANNE|TATIANA|BRIELLE|KHALIL|TREY|DARIUS|MALIK|RAVEN|JULIAN|NASIR|MARCUS|DEVONTE|AXEL|JADEN|MATEO|ROMEO|PETER|JOHN|DEVON|MILES|TYLER|TY|MARY|DEZI|LETTA|MAYA|CHLOE|IMANI|ZARI|KENYA|SASHA|GISELE|TASHIA|SKYLAR|RAQUEL|RACQUEL|CAMILLE|KORY|MONAE|ZORA|TALIYAH|CELESTE|SIMONE|PHOENIX|JORDAN|NIA|CAYLA|HOST|SPEAKER|NARRATOR|BROADCAST)\s*:\s*/i;

const ACTION_PAREN_REGEX =
  /\b(?:crowd\s+laughs?|audience\s+laughs?|crowd\s+cheers?|audience\s+cheers?|cheering|cheers|music\s+plays?|beat\s+drops?|mic\s+drop|drops?\s+mic|door\s+slams?|slams?|teeth\s+smacks?|smacks?\s+teeth|sucks?\s+teeth|sucking\s+teeth|kiss(?:es|ing)?\s+teeth|tsk(?:s|ing)?|tss+|lip\s+smacks?|smacks?\s+lips|mwah+|smacks?|clearing\s+throat|clears?\s+throat|coughs?|coughing|finger\s+snaps?|snaps?|claps?|clapping|applause|stomps?|footsteps|slaps?|sips?\s+tea|sips?|gulps?|chuckles?|chuckling|snorts?|snorting|laughs?|laughing|cackles?|cackling|giggles?|giggling|scoffs?|scoffing|pfft+|huffs?|huffing|sighs?|sighing|breath|gasps?|gasping|inhales?|groans?|groaning|grunts?|grunting|hums?|humming|hmm+|uh-?huh|mm-?hmm?|mhm+)\b/i;

export function classifySfxCue(rawCue: string): SpokenSfxCueType | null {
  const s = rawCue.toLowerCase().trim();
  if (!s) return null;
  if (ACTION_PAREN_REGEX.test(s)) return 'slam';
  return null;
}

export function sanitizeTextForTts(raw: string): SanitizedTtsPayload {
  return {
    spokenText: formatDialogueForSubtitle(enforceMildProfanityFilter(raw || '')),
    cues: [],
  };
}

export function stripNonSpokenText(raw: string): string {
  return formatDialogueForSubtitle(enforceMildProfanityFilter(raw || ''));
}

/**
 * Formats written dialogue cleanly for on-screen text presentation without altering story content.
 */
export function formatDialogueForSubtitle(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(SPEAKER_PREFIX_REGEX, '')
    .replace(/<[^>]+>\s*/g, '')
    .replace(/\|[^|\n]+\|\s*/g, '')
    .replace(/\(\s*`?canon(?:EliminatedId|IncomingId)\s*:[^)]+\)/gi, '')
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .replace(/\*\(([^)\n]*)\)\*/g, '($1)')
    .replace(/\*([^*\n]+)\*/g, (_m, inner: string) =>
      ACTION_PAREN_REGEX.test(inner) ? `(${inner.trim()})` : inner.trim()
    )
    .replace(/\[([^\]\n]+)\]/g, (_m, inner: string) =>
      ACTION_PAREN_REGEX.test(inner) ? `(${inner.trim()})` : ''
    )
    .replace(/~([^~\n]+)~/g, (_m, inner: string) =>
      ACTION_PAREN_REGEX.test(inner) ? `(${inner.trim()})` : inner.trim()
    )
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/[*~`]/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * 100% Text-Only Story Reading Coordinator & Approved Environmental Audio Router.
 * - ZERO character voices, ZERO TTS, ZERO speech synthesis, ZERO voice APIs, ZERO microphone access.
 * - Routes ONLY approved realistic environmental sounds (footsteps, doors, television) and existing music.
 */
class TextOnlyStoryAudioCoordinator {
  private settings: AudioSettings = {
    musicVolume: 0.35,
    sfxVolume: 0.85,
    isMuted: soundEngine.isMuted(),
  };

  private activeOwnerKey: string | null = null;
  private currentLineLockKey: string | null = null;
  private readingTimerId: number | null = null;
  private queue: QueuedVoiceItem[] = [];
  private generationSeq = 0;

  constructor() {
    soundEngine.setSfxVolume(this.settings.sfxVolume);
    soundEngine.setAmbientVolume(this.settings.musicVolume);
    soundEngine.subscribeMute((muted) => {
      this.settings = { ...this.settings, isMuted: muted };
    });
  }

  public isAudioContextRunning(): boolean {
    return soundEngine.isRunning();
  }

  public onAudioUnlocked(cb: (running: boolean) => void): () => void {
    cb(soundEngine.isRunning());
    return soundEngine.subscribeUnlock(cb);
  }

  public getAudioFailure(): AudioFailureState | null {
    return null;
  }

  public hasFailedTurn(): boolean {
    return false;
  }

  public subscribeAudioFailure(_cb: (failure: AudioFailureState | null) => void): () => void {
    return () => {};
  }

  public clearAudioFailure(): void {}

  public retryFailedTurn(): boolean {
    return false;
  }

  public hasPendingBlockedTurn(): boolean {
    return false;
  }

  public getActiveSpeakerId(): CharacterId | null {
    return null;
  }

  public isOwnerActive(ownerKey: string): boolean {
    return this.readingTimerId !== null && this.activeOwnerKey === ownerKey;
  }

  public getActivePlaybackRefs(): { utterance: null; audioEl: null } {
    return { utterance: null, audioEl: null };
  }

  public subscribeActivePlaybackRefs(
    _cb: (refs: { utterance: null; audioEl: null }) => void
  ): () => void {
    return () => {};
  }

  public splitDialogueIntoSentenceChunks(text: string, maxChunkChars = 240): string[] {
    const trimmed = (text || '').trim();
    if (!trimmed) return [];
    if (trimmed.length <= maxChunkChars) return [trimmed];
    return trimmed
      .split(/(?<=[.!?])\s+/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  /** Standard comfortable text-reading duration: 2.2s minimum + 0.35s per word */
  public getMinimumReadingDurationMs(text: string): number {
    const clean = formatDialogueForSubtitle(text || '');
    const words = clean ? clean.split(/\s+/).filter(Boolean).length : 0;
    const rawMs = Math.max(2200, Math.round(2200 + words * 350));
    return Math.min(14000, rawMs);
  }

  /** Always false: character dialogue is strictly text-only */
  public isCurrentlySpeaking(): boolean {
    return false;
  }

  public unlockAudio(): boolean {
    return soundEngine.unlock();
  }

  public getSettings(): AudioSettings {
    return { ...this.settings, isMuted: soundEngine.isMuted() };
  }

  public updateSettings(partial: Partial<AudioSettings>): AudioSettings {
    this.settings = { ...this.settings, ...partial };
    if (typeof partial.isMuted === 'boolean') {
      soundEngine.setMuted(partial.isMuted);
    }
    if (typeof partial.sfxVolume === 'number') {
      soundEngine.setSfxVolume(partial.sfxVolume);
    }
    if (typeof partial.musicVolume === 'number') {
      soundEngine.setAmbientVolume(partial.musicVolume);
    }
    return this.getSettings();
  }

  /** Voice-reactive mouth output permanently disabled (text-only dialogue) */
  public subscribeMouthLevel(cb: MouthCallback): () => void {
    try {
      cb(0, 'rest', null);
    } catch {
      // ignore
    }
    return () => {};
  }

  public subscribeVocalReaction(_cb: VocalReactionCallback): () => void {
    return () => {};
  }

  // Legacy beat/ambience methods — existing music is managed by backgroundMusicEngine & cutsceneMusicEngine
  public startBeat(_bpm = 94): void {}
  public setVenueBpm(_bpm: number): void {}
  public stopBeat(): void {}
  public fadeOutBeat(_durationMs = 420): void {}
  public fadeInBeat(_bpm: number, _durationMs = 480): void {}
  public setPoetAmbienceMode(
    _mode:
      | 'none'
      | 'off'
      | 'chill'
      | 'spotlight'
      | 'snap'
      | 'comedy_club'
      | 'duet_legacy'
      | 'mary_emotional'
      | 'ty_unfiltered'
  ): void {}

  // Removed artificial/unapproved sound effects (strictly silent)
  public playDramaStinger(): void {}
  public playCashChime(): void {}
  public playPoetrySnapChorus(_volumeScale = 1.0): void {}
  public playCrowdApplause(_volumeScale = 1.0, _durationSec = 1.25): void {}
  public playCrowdLaughTrack(
    _intensity: 'chuckle' | 'laugh' | 'uproar' | 'roast' | 'ovation' = 'laugh',
    _volumeScale = 1.0
  ): void {}

  public setSfxVolume(vol: number): void {
    this.updateSettings({ sfxVolume: vol });
  }

  public setMusicVolume(vol: number): void {
    this.updateSettings({ musicVolume: vol });
  }

  public toggleMute(): boolean {
    const nextMuted = soundEngine.toggleMute();
    this.settings = { ...this.settings, isMuted: nextMuted };
    return nextMuted;
  }

  /**
   * Routes ONLY approved environmental SFX (doors & walking footsteps).
   * All chimes, beeps, rings, sweeps, ticks, blips, stingers, and crowd/slap/glass SFX are removed.
   */
  public playSfx(type: RealityTvSfxType, volumeScale = 1.0, _slowMotion = false): void {
    switch (type) {
      case 'door_open':
        soundEngine.playDoorOpen(volumeScale);
        break;
      case 'door_slam':
        soundEngine.playDoorClose(volumeScale);
        break;
      case 'heels_walk':
        soundEngine.playFootsteps('wood', volumeScale);
        break;
      default:
        // All other SFX outside approved list (footsteps, doors, TV) are intentionally silent
        break;
    }
  }

  public playSFX(_cueType: SpokenSfxCueType, _volumeScale = 1.0): number {
    return 0;
  }

  public stopSpeech(): void {
    this.generationSeq++;
    this.queue = [];
    if (this.readingTimerId !== null) {
      window.clearTimeout(this.readingTimerId);
      this.readingTimerId = null;
    }
    this.activeOwnerKey = null;
  }

  public stopSpeechIfOwner(ownerKey: string): void {
    if (this.activeOwnerKey === ownerKey) {
      this.stopSpeech();
    }
  }

  public clearLineLock(): void {
    this.currentLineLockKey = null;
  }

  public isLineAudioReadySync(_params: {
    speakerId: CharacterId;
    text: string;
    voiceProfile?: VoiceProfile;
    voiceDirection?: string;
    emotion?: EmotionState;
    gesture?: GestureState;
    isConfessional?: boolean;
    ownerKey?: string;
    lineLockKey?: string;
  }): boolean {
    return true;
  }

  public prefetchCharacterLine(_params: {
    speakerId: CharacterId;
    text: string;
    voiceProfile?: VoiceProfile;
    voiceDirection?: string;
    emotion?: EmotionState;
    gesture?: GestureState;
    isConfessional?: boolean;
    highPriority?: boolean;
    immediate?: boolean;
  }): void {
    // No-op: voice generation & TTS completely removed
  }

  /**
   * Pure text-only story pacing timer (zero spoken audio, zero voice APIs, zero synthetic SFX).
   * Updates venue background music if a venueId is supplied and fires `onStart` / `onEnd` callbacks
   * so all written dialogue, cutscenes, and choice branches continue functioning identically.
   */
  public async speakCharacterLine(params: {
    speakerId: CharacterId;
    text: string;
    voiceProfile?: VoiceProfile;
    voiceDirection?: string;
    emotion?: EmotionState;
    gesture?: GestureState;
    isConfessional?: boolean;
    forceRestart?: boolean;
    ownerKey?: string;
    lineLockKey?: string;
    venueId?: string;
    isCliffhanger?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
  }): Promise<void> {
    if (
      !params.forceRestart &&
      params.lineLockKey &&
      this.currentLineLockKey === params.lineLockKey &&
      this.readingTimerId !== null
    ) {
      return;
    }

    this.stopSpeech();
    const mySeq = this.generationSeq;
    this.currentLineLockKey = params.lineLockKey || null;
    this.activeOwnerKey = params.ownerKey || null;

    if (params.venueId) {
      backgroundMusicEngine.setVenue(params.venueId);
    }

    const readingDurationMs = this.getMinimumReadingDurationMs(params.text);

    try {
      params.onStart?.();
    } catch {
      // ignore caller errors
    }

    this.readingTimerId = window.setTimeout(() => {
      if (this.generationSeq !== mySeq) return;
      this.readingTimerId = null;
      try {
        params.onEnd?.();
      } catch {
        // ignore caller errors
      }
      this.pumpNextQueuedItem(mySeq);
    }, readingDurationMs);
  }

  public replayCurrentLine(params: {
    speakerId: CharacterId;
    text: string;
    voiceProfile?: VoiceProfile;
    voiceDirection?: string;
    emotion?: EmotionState;
    gesture?: GestureState;
    isConfessional?: boolean;
    ownerKey?: string;
    lineLockKey?: string;
    onStart?: () => void;
    onEnd?: () => void;
  }): void {
    void this.speakCharacterLine({ ...params, forceRestart: true });
  }

  public enqueueConversation(turns: QueuedVoiceItem[]): void {
    this.stopSpeech();
    if (!turns || turns.length === 0) return;
    this.queue = turns.slice(1);
    void this.speakCharacterLine({ ...turns[0], forceRestart: true });
  }

  public appendConversationTurns(turns: QueuedVoiceItem[], requiredOwnerKey?: string): void {
    if (!turns || turns.length === 0) return;
    if (requiredOwnerKey && this.activeOwnerKey && this.activeOwnerKey !== requiredOwnerKey) {
      return;
    }
    if (this.readingTimerId === null) {
      this.enqueueConversation(turns);
      return;
    }
    this.queue.push(...turns);
  }

  private pumpNextQueuedItem(expectedSeq: number): void {
    if (this.generationSeq !== expectedSeq || this.queue.length === 0) return;
    const next = this.queue.shift();
    if (next) {
      void this.speakCharacterLine({ ...next, forceRestart: true });
    }
  }
}

export const audioEngine = new TextOnlyStoryAudioCoordinator();
