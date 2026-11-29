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
  voiceVolume: number;
  sfxVolume: number;
  speechSpeed: number;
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

const ALWAYS_STRIP_SFX_PHRASES_REGEX =
  /\b(?:lip\s+smacks?|smacks?\s+lips|teeth\s+smacks?|smacks?\s+teeth|sucks?\s+teeth|sucking\s+teeth|kiss(?:es|ing)?\s+teeth|tsk(?:s|ing)?|tss+|mwah+|clearing\s+throat|clears?\s+throat|finger\s+snaps?|door\s+slams?|sips?\s+tea|mic\s+drop|drops?\s+mic|crowd\s+laughs?|crowd\s+cheers?|music\s+plays?|beat\s+drops?|uh-?huh|mm-?hmm?|mhm+|pfft+|hmm+)\b/gi;

const STANDALONE_SFX_WORDS_SOURCE =
  '(?:smacks?|laughs?|laughing|cackles?|cackling|chuckles?|chuckling|giggles?|giggling|snorts?|snorting|scoffs?|scoffing|sighs?|sighing|gasps?|gasping|groans?|groaning|grunts?|grunting|hums?|humming|huffs?|huffing|coughs?|coughing|claps?|clapping|applause|snaps?|stomps?|footsteps|slaps?|slams?|sips?|gulps?)';

const LEADING_STANDALONE_SFX_REGEX = new RegExp(
  `^\\s*(${STANDALONE_SFX_WORDS_SOURCE})(?:\\s*[,!.;:—–-]+|\\s+(?=[A-Z“"']))`,
  'i'
);

const DELIMITED_STANDALONE_SFX_REGEX = new RegExp(
  `(^|[.!?;:—–-]|,)\\s*(${STANDALONE_SFX_WORDS_SOURCE})(?=\\s*(?:[.!?;:—–-]|,|$))`,
  'gi'
);

const TRAILING_STANDALONE_SFX_REGEX = new RegExp(
  `(?:^|[.!?;:,—–-]\\s+)(${STANDALONE_SFX_WORDS_SOURCE})[.!?…]*\\s*$`,
  'i'
);

export function classifySfxCue(rawCue: string): SpokenSfxCueType | null {
  const s = rawCue.toLowerCase().trim();
  if (!s) return null;

  if (/\b(?:crowd\s+laughs?|audience\s+laughs?)\b/.test(s)) return 'crowd_laugh';
  if (/\b(?:crowd\s+cheers?|audience\s+cheers?|cheering|cheers)\b/.test(s)) return 'crowd_cheer';
  if (/\b(?:music\s+plays?|beat\s+drops?)\b/.test(s)) return 'music_drop';
  if (/\b(?:mic\s+drop|drops?\s+mic)\b/.test(s)) return 'mic_drop';
  if (/\b(?:door\s+slams?|slams?)\b/.test(s)) return 'slam';
  if (/\b(?:teeth\s+smacks?|smacks?\s+teeth|sucks?\s+teeth|sucking\s+teeth|kiss(?:es|ing)?\s+teeth|tsk(?:s|ing)?|tss+)\b/.test(s)) {
    return 'teeth_smack';
  }
  if (/\b(?:lip\s+smacks?|smacks?\s+lips|mwah+|smacks?)\b/.test(s)) return 'lip_smack';
  if (/\b(?:clearing\s+throat|clears?\s+throat|coughs?|coughing)\b/.test(s)) return 'throat_clear';
  if (/\b(?:finger\s+snaps?|snaps?)\b/.test(s)) return 'snap';
  if (/\b(?:claps?|clapping|applause)\b/.test(s)) return 'clap';
  if (/\b(?:stomps?|footsteps)\b/.test(s)) return 'stomp';
  if (/\b(?:slaps?)\b/.test(s)) return 'slap';
  if (/\b(?:sips?\s+tea|sips?|gulps?)\b/.test(s)) return 'sip';
  if (/\b(?:chuckles?|chuckling|snorts?|snorting)\b/.test(s)) return 'chuckle';
  if (/\b(?:laughs?|laughing|cackles?|cackling|giggles?|giggling)\b/.test(s)) return 'laugh';
  if (/\b(?:scoffs?|scoffing|pfft+|huffs?|huffing)\b/.test(s)) return 'scoff';
  if (/\b(?:sighs?|sighing|breath)\b/.test(s)) return 'sigh';
  if (/\b(?:gasps?|gasping|inhales?)\b/.test(s)) return 'gasp';
  if (/\b(?:groans?|groaning|grunts?|grunting)\b/.test(s)) return 'groan';
  if (/\b(?:hums?|humming|hmm+|uh-?huh|mm-?hmm?|mhm+)\b/.test(s)) return 'hum';
  return null;
}

const NON_SPOKEN_STAGE_DIRECTION_PAREN_REGEX =
  /^(?:whispers?|whispering|shouts?|shouting|yells?|yelling|pauses?|beat|silence|rolls?\s+eyes?|leans?\s+(?:in|back)|stands?\s+up|sits?\s+down|walks?\s+(?:away|in|out|over)|shakes?\s+head|nods?|winks?|points?(?:\s+at\s+\w+)?|smirks?|grins?|smiles?|frowns?|stares?|glances?(?:\s+at\s+\w+)?|turns?\s+(?:to|around|away)|lowers?\s+voice|raises?\s+(?:brow|eyebrow)|crosses?\s+arms?|flips?\s+hair|hair\s+flip|softly|quietly|loudly|sarcastically|dramatically|deadpan|earnestly|sincerely|teasingly|playfully|angrily|calmly|coldly|warmly|crying|sobbing|sniffles?|blinks?|shrugs?|waves?|salutes?|bows?|exhales?|inhales?|to\s+(?:camera|self|crowd|room))$/i;

function normalizeAmpersandsForSpeech(text: string): string {
  return text.replace(/([A-Za-z0-9'’]{2,})\s*&\s*([A-Za-z0-9'’]{2,})/g, '$1 and $2');
}

export function sanitizeTextForTts(raw: string): SanitizedTtsPayload {
  if (!raw || typeof raw !== 'string') {
    return { spokenText: '', cues: [] };
  }

  const orderedMatches: Array<{ index: number; cue: SpokenSfxCueType }> = [];
  const pushCue = (index: number, rawFragment: string) => {
    const cue = classifySfxCue(rawFragment);
    if (cue) orderedMatches.push({ index, cue });
  };

  let s = enforceMildProfanityFilter(raw).replace(SPEAKER_PREFIX_REGEX, '');

  for (let pass = 0; pass < 3 && /\*\*[^*\n]*(?:\*(?!\*)[^*\n]*)*\*\*/.test(s); pass++) {
    s = s.replace(/\*\*((?:[^*\n]|\*(?!\*))+)\*\*/g, '$1');
  }
  s = s.replace(/`([^`\n]+)`/g, '$1');

  s = s.replace(/\*\(([^)\n]*)\)\*/g, (_match, inner: string, offset: number) => {
    const cleaned = inner.trim();
    if (!/^canon(?:EliminatedId|IncomingId)\s*:/i.test(cleaned)) {
      pushCue(offset, cleaned);
    }
    return ' ';
  });

  for (let pass = 0; pass < 3 && /\([^()\n]*\)/.test(s); pass++) {
    s = s.replace(/\(([^()\n]*)\)/g, (_match, rawInner: string, offset: number) => {
      const cleaned = rawInner.replace(/^[`*\s]+|[`*\s]+$/g, '').trim();
      if (!cleaned || /^canon(?:EliminatedId|IncomingId)\s*:/i.test(cleaned)) {
        return ' ';
      }
      if (classifySfxCue(cleaned)) {
        pushCue(offset, cleaned);
        return ' ';
      }
      if (NON_SPOKEN_STAGE_DIRECTION_PAREN_REGEX.test(cleaned)) {
        return ' ';
      }
      return ` ${normalizeAmpersandsForSpeech(cleaned)} `;
    });
  }

  const wrappedMarkupRegex = /(<[^>]+>|\|[^|\n]+\||\[[^\]\n]*\]|~[^~\n]+~)/g;
  s = s.replace(wrappedMarkupRegex, (match, _grp, offset: number) => {
    const inner = match
      .replace(/^[<|\[~]/, '')
      .replace(/[>|\]~]$/, '')
      .trim();
    if (!/^canon(?:EliminatedId|IncomingId)\s*:/i.test(inner)) {
      pushCue(offset, inner);
    }
    return ' ';
  });

  s = s.replace(/\*([^*\n]+)\*/g, (_match, rawInner: string, offset: number) => {
    const inner = rawInner.trim();
    if (!inner || /^canon(?:EliminatedId|IncomingId)\s*:/i.test(inner)) {
      return ' ';
    }
    if (classifySfxCue(inner)) {
      pushCue(offset, inner);
      return ' ';
    }
    const looksLikeSpokenQuote = /["“”‘’?!]/.test(inner) || inner.split(/\s+/).length >= 6;
    if (!looksLikeSpokenQuote && NON_SPOKEN_STAGE_DIRECTION_PAREN_REGEX.test(inner)) {
      return ' ';
    }
    return ` ${inner} `;
  });

  s = s.replace(ALWAYS_STRIP_SFX_PHRASES_REGEX, (match, offset: number) => {
    pushCue(offset, match);
    return ' ';
  });

  let guard = 0;
  while (LEADING_STANDALONE_SFX_REGEX.test(s) && guard < 6) {
    guard++;
    s = s.replace(LEADING_STANDALONE_SFX_REGEX, (_m, word: string) => {
      pushCue(0, word);
      return ' ';
    });
  }

  s = s.replace(DELIMITED_STANDALONE_SFX_REGEX, (_match, lead: string, word: string, offset: number) => {
    pushCue(offset, word);
    return lead === ',' ? ' ' : `${lead} `;
  });

  if (TRAILING_STANDALONE_SFX_REGEX.test(s)) {
    s = s.replace(TRAILING_STANDALONE_SFX_REGEX, (_m, word: string, offset: number) => {
      pushCue(offset, word);
      return '';
    });
  }

  s = normalizeAmpersandsForSpeech(s)
    .replace(/[*~`\[\]()]/g, ' ')
    .replace(/\s*[—–]\s*(?:[—–]\s*)+/g, ' — ')
    .replace(/\s*([,!?;:])\s*/g, '$1 ')
    .replace(/^[\s,;:.—–-]+/, '')
    .replace(/(?:,\s*){2,}/g, ', ')
    .replace(/([.!?])\s*[.,]+/g, '$1')
    .replace(/\s+([.!?,;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 3200);

  if (!/[a-z0-9]/i.test(s)) {
    const rescue = normalizeAmpersandsForSpeech(
      raw
        .replace(SPEAKER_PREFIX_REGEX, '')
        .replace(/\(\s*`?canon(?:EliminatedId|IncomingId)\s*:[^)]+\)/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\|[^|\n]+\|/g, ' ')
        .replace(/\[[^\]\n]*\]/g, ' ')
        .replace(/[*~`()]/g, ' ')
    )
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 3200);
    s = /[a-z0-9]/i.test(rescue) && orderedMatches.length === 0 ? rescue : '';
  }

  orderedMatches.sort((a, b) => a.index - b.index);
  const cues: SpokenSfxCueType[] = [];
  for (const item of orderedMatches) {
    if (cues.length === 0 || cues[cues.length - 1] !== item.cue) {
      cues.push(item.cue);
    }
    if (cues.length >= 3) break;
  }

  return { spokenText: s, cues };
}

export function stripNonSpokenText(raw: string): string {
  return sanitizeTextForTts(raw).spokenText;
}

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
      classifySfxCue(inner) ? `(${inner.trim()})` : inner.trim()
    )
    .replace(/\[([^\]\n]+)\]/g, (_m, inner: string) =>
      classifySfxCue(inner) ? `(${inner.trim()})` : ''
    )
    .replace(/~([^~\n]+)~/g, (_m, inner: string) =>
      classifySfxCue(inner) ? `(${inner.trim()})` : inner.trim()
    )
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/[*~`]/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * 100% Offline Text-Pacing & Procedural SFX Coordinator.
 * Zero AI TTS API calls, zero window.speechSynthesis, zero lip-sync mouth animations.
 * Drives crisp word-count reading timers and delegates all SFX & ambient room tones to SoundEngine.
 */
class OfflineStoryAudioEngine {
  private settings: AudioSettings = {
    musicVolume: 0.35,
    voiceVolume: 0,
    sfxVolume: 0.85,
    speechSpeed: 1.0,
    isMuted: soundEngine.isMuted(),
  };

  private activeSpeakerId: CharacterId | null = null;
  private activeOwnerKey: string | null = null;
  private currentLineLockKey: string | null = null;
  private readingTimerId: number | null = null;
  private speaking = false;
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

  public clearAudioFailure(): void {
    // No-op: offline engine never enters a TTS failure state
  }

  public retryFailedTurn(): boolean {
    return false;
  }

  public hasPendingBlockedTurn(): boolean {
    return false;
  }

  public getActiveSpeakerId(): CharacterId | null {
    return this.activeSpeakerId;
  }

  public isOwnerActive(ownerKey: string): boolean {
    return this.speaking && this.activeOwnerKey === ownerKey;
  }

  public getActivePlaybackRefs(): {
    utterance: null;
    audioEl: null;
  } {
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

  /** Natural comfortable reading duration: 2.2s minimum + 0.35s per word (scaled by speechSpeed) */
  public getMinimumReadingDurationMs(text: string): number {
    const clean = formatDialogueForSubtitle(text || '');
    const words = clean ? clean.split(/\s+/).filter(Boolean).length : 0;
    const speed = Math.max(0.7, Math.min(1.6, this.settings.speechSpeed || 1.0));
    const rawMs = Math.max(2200, Math.round((2200 + words * 350) / speed));
    return Math.min(14000, rawMs);
  }

  public isCurrentlySpeaking(): boolean {
    return this.speaking;
  }

  public unlockAudio(): boolean {
    return soundEngine.unlock();
  }

  public getSettings(): AudioSettings {
    return { ...this.settings, isMuted: soundEngine.isMuted() };
  }

  public getLastEngine(): 'gemini-live' | 'web-speech' {
    return 'web-speech';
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

  /** Audio-reactive mouth animation is completely disabled; always remains at rest */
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

  // Ambient / scene tone controls (replaces synthetic music loops with subtle ambient room tone)
  public startBeat(_bpm = 94): void {
    soundEngine.setAmbientVenue('indoor');
  }

  public setVenueBpm(_bpm: number): void {
    // No-op in SFX/ambient mode
  }

  public stopBeat(): void {
    soundEngine.stopAmbient();
  }

  public fadeOutBeat(_durationMs = 420): void {
    soundEngine.stopAmbient();
  }

  public fadeInBeat(_bpm: number, _durationMs = 480): void {
    soundEngine.setAmbientVenue('indoor');
  }

  public setPoetAmbienceMode(
    mode:
      | 'none'
      | 'off'
      | 'chill'
      | 'spotlight'
      | 'snap'
      | 'comedy_club'
      | 'duet_legacy'
      | 'mary_emotional'
      | 'ty_unfiltered'
  ): void {
    if (mode === 'off' || mode === 'none') {
      soundEngine.stopAmbient();
    } else if (mode === 'snap') {
      soundEngine.playSnap(0.8);
    } else {
      soundEngine.setAmbientVenue('indoor');
    }
  }

  public playDramaStinger(): void {
    soundEngine.playTensionSting(0.85);
  }

  public playCashChime(): void {
    soundEngine.playCelebratoryChime(0.85);
  }

  public setSfxVolume(vol: number): void {
    this.updateSettings({ sfxVolume: vol });
  }

  public setMusicVolume(vol: number): void {
    this.updateSettings({ musicVolume: vol });
  }

  public setVoiceVolume(_vol: number): void {
    this.settings = { ...this.settings, voiceVolume: 0 };
  }

  public toggleMute(): boolean {
    const nextMuted = soundEngine.toggleMute();
    this.settings = { ...this.settings, isMuted: nextMuted };
    return nextMuted;
  }

  public playSfx(type: RealityTvSfxType, volumeScale = 1.0, _slowMotion = false): void {
    switch (type) {
      case 'door_open':
        soundEngine.playDoorCreak(volumeScale);
        break;
      case 'door_slam':
        soundEngine.playDoorSlam(volumeScale);
        break;
      case 'heels_walk':
        soundEngine.playFootsteps('hardwood', volumeScale);
        break;
      case 'camera_shutter':
        soundEngine.playCameraShutter(volumeScale);
        break;
      case 'camera_record_beep':
        soundEngine.playTextNotification(volumeScale * 0.7);
        break;
      case 'breaking_glass':
        soundEngine.playBreakingGlass(volumeScale);
        break;
      case 'slap':
        soundEngine.playSlap(volumeScale);
        break;
      case 'punch':
      case 'thud':
        soundEngine.playTableSlam(volumeScale);
        break;
      case 'swoosh':
        soundEngine.playEpisodeTransition();
        break;
      case 'crowd_gasp':
        soundEngine.playCrowdGasp(volumeScale);
        break;
      case 'crowd_shout':
        soundEngine.playCelebratoryChime(volumeScale * 0.75);
        break;
      case 'dramatic_sting':
      case 'record_scratch':
        soundEngine.playTensionSting(volumeScale);
        break;
      case 'suspense_drone':
        soundEngine.playHeartbeatPulse(volumeScale);
        break;
      case 'security_whistle':
        soundEngine.playSecurityWhistle(volumeScale);
        break;
      case 'button_click':
        soundEngine.playDialogueAdvance();
        break;
      case 'voting_chime':
        soundEngine.playChoiceChime();
        break;
      case 'bell_ding':
        soundEngine.playBellDing(volumeScale);
        break;
      default:
        soundEngine.playDialogueAdvance();
        break;
    }
  }

  public playSFX(cueType: SpokenSfxCueType, volumeScale = 1.0): number {
    switch (cueType) {
      case 'slam':
        soundEngine.playDoorSlam(volumeScale);
        return 300;
      case 'slap':
        soundEngine.playSlap(volumeScale);
        return 140;
      case 'stomp':
        soundEngine.playFootsteps('hardwood', volumeScale);
        return 420;
      case 'snap':
        soundEngine.playSnap(volumeScale);
        return 90;
      case 'clap':
        soundEngine.playClap(volumeScale);
        return 140;
      case 'sip':
        soundEngine.playGlassClink(volumeScale * 0.85);
        return 320;
      case 'mic_drop':
        soundEngine.playMicDrop(volumeScale);
        return 360;
      case 'gasp':
        soundEngine.playCrowdGasp(volumeScale);
        return 260;
      case 'crowd_cheer':
        soundEngine.playCelebratoryChime(volumeScale * 0.8);
        return 420;
      case 'music_drop':
        soundEngine.playDramaBassThud(volumeScale);
        return 380;
      default:
        return 0;
    }
  }

  public stopSpeech(): void {
    this.generationSeq++;
    this.queue = [];
    if (this.readingTimerId !== null) {
      window.clearTimeout(this.readingTimerId);
      this.readingTimerId = null;
    }
    this.speaking = false;
    this.activeSpeakerId = null;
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

  /** Always immediately ready — zero audio buffering or network delay */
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

  /** No-op: zero TTS API prefetching */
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
    // 100% offline: no network TTS prefetching
  }

  /**
   * Drives crisp text-pacing & context-aware Web Audio SFX at 0ms delay.
   * Fires `onStart()` immediately, plays matching real-life SFX cues, and fires `onEnd()`
   * after the comfortable word-count reading pause so Auto Play works seamlessly.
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
      this.speaking
    ) {
      return;
    }

    this.stopSpeech();
    const mySeq = this.generationSeq;
    this.currentLineLockKey = params.lineLockKey || null;
    this.activeSpeakerId = params.speakerId;
    this.activeOwnerKey = params.ownerKey || null;
    this.speaking = true;

    // Trigger context-aware real-life Web Audio SFX based on dialogue & stage cues
    soundEngine.triggerContextSfxForBeat({
      text: params.text,
      voiceDirection: params.voiceDirection,
      emotion: params.emotion,
      gesture: params.gesture,
      venueId: params.venueId,
      isCliffhanger: params.isCliffhanger,
      speakerId: params.speakerId,
    });

    try {
      params.onStart?.();
    } catch {
      // ignore caller errors
    }

    const readingDurationMs = this.getMinimumReadingDurationMs(params.text);

    // Smoothly auto-duck background music while a character delivers dialogue
    backgroundMusicEngine.duckTemporarily(Math.min(readingDurationMs, 3200));

    this.readingTimerId = window.setTimeout(() => {
      if (this.generationSeq !== mySeq) return;
      this.readingTimerId = null;
      this.speaking = false;
      this.activeSpeakerId = null;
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
    if (!this.speaking) {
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

export const audioEngine = new OfflineStoryAudioEngine();
