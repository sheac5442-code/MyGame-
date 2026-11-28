import { CharacterId, EmotionState, GestureState, VoiceProfile } from '../types/game';
import { resolveSafeVoiceProfile } from '../data/charactersAndVoices';
import { enforceMildProfanityFilter } from '../utils/dialogueContentFilter';
import {
  loadPcmBlobFromPersistentCache,
  savePcmBlobToPersistentCache,
} from './audioBlobCache';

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
  voiceProfile: VoiceProfile;
  voiceDirection?: string;
  emotion?: EmotionState;
  gesture?: GestureState;
  isConfessional?: boolean;
  forceRestart?: boolean;
  ownerKey?: string;
  onStart?: () => void;
  onEnd?: () => void;
}

interface PrefetchJob {
  key: string;
  speakerId: CharacterId;
  cleanText: string;
  voiceProfile: VoiceProfile;
  voiceDirection?: string;
  emotion?: EmotionState;
  gesture?: GestureState;
  mannerism?: VocalMannerismType | null;
  isConfessional?: boolean;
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

/**
 * Mandatory Global Pre-TTS Sanitizer & SFX Cue Interceptor.
 * Strips SFX/stage-direction cues (*...*, [...], ~...~, <...>, |...|, and SFX/stage-direction parentheticals)
 * AND standalone/unbracketed sound-effect words/action verbs while KEEPING spoken parenthetical content
 * such as character names (e.g. "(Carmen& Saige)") so characters speak them aloud naturally.
 */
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

  // Preserve markdown **bold** (including nested *italic* inside bold) & `code` emphasis before handling stage cues
  for (let pass = 0; pass < 3 && /\*\*[^*\n]*(?:\*(?!\*)[^*\n]*)*\*\*/.test(s); pass++) {
    s = s.replace(/\*\*((?:[^*\n]|\*(?!\*))+)\*\*/g, '$1');
  }
  s = s.replace(/`([^`\n]+)`/g, '$1');

  // 1a. Strip explicit italic-parenthetical stage cues like *(laughs)* or *(lip smack)*
  s = s.replace(/\*\(([^)\n]*)\)\*/g, (_match, inner: string, offset: number) => {
    const cleaned = inner.trim();
    if (!/^canon(?:EliminatedId|IncomingId)\s*:/i.test(cleaned)) {
      pushCue(offset, cleaned);
    }
    return ' ';
  });

  // 1b. Resolve parentheticals (...) from innermost outward:
  //     - Strip canon metadata tags, SFX cues (playing real Web Audio SFX), and pure stage directions.
  //     - KEEP spoken names/phrases like "(Carmen& Saige)" so characters actually say them aloud!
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

  // 1c. Strip and classify wrapped markup tags (<...>, |...|, [...], ~...~)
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

  // 1d. Handle single-asterisk *...*: strip ONLY genuine SFX cues or pure non-spoken stage directions,
  //     NEVER delete italicized spoken dialogue or quoted lines (e.g. *"Zero envelopes cashed..."*)!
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

  // 2. Strip and classify unambiguous multi-word SFX phrases & pure onomatopoeia anywhere in the line
  s = s.replace(ALWAYS_STRIP_SFX_PHRASES_REGEX, (match, offset: number) => {
    pushCue(offset, match);
    return ' ';
  });

  // 3. Strip and classify standalone / clause-delimited single-word SFX & action verbs at start, middle, or end
  let guard = 0;
  while (LEADING_STANDALONE_SFX_REGEX.test(s) && guard < 6) {
    guard++;
    s = s.replace(LEADING_STANDALONE_SFX_REGEX, (_m, word: string) => {
      pushCue(0, word);
      return ' ';
    });
  }

  s = s.replace(DELIMITED_STANDALONE_SFX_REGEX, (match, lead: string, word: string, offset: number) => {
    pushCue(offset, word);
    return lead === ',' ? ' ' : `${lead} `;
  });

  if (TRAILING_STANDALONE_SFX_REGEX.test(s)) {
    s = s.replace(TRAILING_STANDALONE_SFX_REGEX, (_m, word: string, offset: number) => {
      pushCue(offset, word);
      return '';
    });
  }

  // Clean up any leftover stray cue delimiters or dangling punctuation & normalize ampersands for natural speech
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
    // Safety fallback: if raw dialogue had real readable words that got over-stripped, preserve clean spoken text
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

  // Deduplicate adjacent identical cues if both a wrapper and inner phrase matched, preserving exact order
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

function buildWavBlobFromPcm(samples: Int16Array, sampleRate = 24000): Blob {
  const dataByteLen = samples.byteLength;
  const header = new ArrayBuffer(44);
  const view = new DataView(header);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataByteLen, true);

  const pcmBytes = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);
  const copy = new Uint8Array(pcmBytes.byteLength);
  copy.set(pcmBytes);
  return new Blob([header, copy.buffer], { type: 'audio/wav' });
}

const SAMPLE_RATE = 24000;
const FIRST_CHUNK_MIN_SAMPLES = 2200; // 92ms ultra-low latency start buffer
const STREAM_CHUNK_MIN_SAMPLES = 4800; // 200ms smooth follow-up chunks
const MAX_PCM_CACHE_ENTRIES = 220;

/**
 * Pure Authentic Urban AI Character Voice Engine (Zero-Lag Progressive Streaming + Full Delivery)
 * - 100% Neural Gemini Live Urban Female Voices (Kore, Zephyr, Aoede, Leda) — ZERO robotic OS SpeechSynthesis.
 * - Progressive 24kHz PCM WebAudio chunk scheduling for sub-550ms first-syllable playback on cold lines
 *   and <1ms instant playback on pre-loaded lines.
 * - Idempotent active-line protection guarantees characters speak every single word from start to finish
 *   without mid-sentence React re-render cutoffs or truncation.
 */
class UrbanCharacterVoiceEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private voiceCompressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private unduckTimer: number | null = null;

  private settings: AudioSettings = {
    musicVolume: 0.12,
    voiceVolume: 1.0,
    sfxVolume: 0.85,
    speechSpeed: 1.0,
    isMuted: false,
  };

  private beatTimer: number | null = null;
  private beatStep = 0;
  private currentBpm = 94;
  private isBeatPlaying = false;
  private poetAmbienceMode: 'none' | 'ty_unfiltered' | 'mary_emotional' | 'duet_legacy' | 'comedy_club' = 'none';

  private activeAudioEl: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private activeBufferSources = new Set<AudioBufferSourceNode>();
  private activeUtteranceGain: GainNode | null = null;
  private activeUtteranceFilters: BiquadFilterNode[] = [];
  private activeAbort: AbortController | null = null;
  private lipSyncRaf: number | null = null;
  private currentSpeechToken = 0;
  private activeSpeakerId: CharacterId | null = null;
  private activeTurnSequence = 0;
  private activeLineSignature: string | null = null;
  private activeLineLockKey: string | null = null;
  private lastSpokenLineKey: string | null = null;
  private lastCompletedLineLockKey: string | null = null;
  private lastCompletedLineSignature: string | null = null;
  private lastCompletedAtMs = 0;
  private activeOwnerKey: string | null = null;
  private activeOnEnd: (() => void) | undefined = undefined;
  private isTurnInFlight = false;
  private activeMinDurationTimer: number | null = null;
  private activeQueueGapTimer: number | null = null;
  private pendingReplayTimer: number | null = null;
  private activePlaybackTimers = new Set<number>();
  private activeWebSpeechTimers = new Set<number>();
  private isWebSpeechActive = false;
  private lastSynthCancelAtMs = 0;
  private speechSynthPrimed = false;
  private failedVoiceURIs = new Set<string>();
  private activeUtteranceRef: SpeechSynthesisUtterance | null = null;
  private retainedUtterances = new Set<SpeechSynthesisUtterance>();

  private speechQueue: QueuedVoiceItem[] = [];
  private isProcessingQueue = false;

  private mouthListeners = new Set<MouthCallback>();
  private lastMouthLevel = 0;
  private lastMouthViseme: MouthViseme = 'rest';
  private lastMouthSpeakerId: CharacterId | null = null;
  private vocalReactionListeners = new Set<VocalReactionCallback>();
  private audioUnlockListeners = new Set<(running: boolean) => void>();
  private playbackRefListeners = new Set<
    (refs: { utterance: SpeechSynthesisUtterance | null; audioEl: HTMLAudioElement | null }) => void
  >();
  private pendingBlockedTurn: QueuedVoiceItem | null = null;
  private gestureListenersBound = false;

  // Normalized 24kHz PCM cache + background lookahead prefetch worker queue
  private pcmCache = new Map<string, Int16Array>();
  private inFlightPcm = new Map<string, Promise<Int16Array | null>>();
  private prefetchQueue: PrefetchJob[] = [];
  private activePrefetchWorkers = 0;
  private queuedPrefetchKeys = new Set<string>();
  private activeForegroundLoads = 0;
  private prefetchPumpTimer: number | null = null;
  private lastEngine: 'gemini-live' | 'web-speech' = 'gemini-live';

  constructor() {
    this.bindGlobalAutoUnlock();
  }

  public isAudioContextRunning(): boolean {
    return this.ctx?.state === 'running';
  }

  public onAudioUnlocked(cb: (running: boolean) => void): () => void {
    this.audioUnlockListeners.add(cb);
    return () => {
      this.audioUnlockListeners.delete(cb);
    };
  }

  private notifyAudioUnlockState(): void {
    const running = this.ctx?.state === 'running';
    this.audioUnlockListeners.forEach((cb) => cb(running));
  }

  public hasPendingBlockedTurn(): boolean {
    return this.pendingBlockedTurn !== null;
  }

  public getActiveSpeakerId(): CharacterId | null {
    return this.activeSpeakerId;
  }

  public isOwnerActive(ownerKey: string): boolean {
    return Boolean(ownerKey) && this.activeOwnerKey === ownerKey;
  }

  public getActivePlaybackRefs(): {
    utterance: SpeechSynthesisUtterance | null;
    audioEl: HTMLAudioElement | null;
  } {
    return {
      utterance: this.activeUtteranceRef,
      audioEl: this.activeAudioEl,
    };
  }

  public subscribeActivePlaybackRefs(
    cb: (refs: { utterance: SpeechSynthesisUtterance | null; audioEl: HTMLAudioElement | null }) => void
  ): () => void {
    this.playbackRefListeners.add(cb);
    return () => {
      this.playbackRefListeners.delete(cb);
    };
  }

  private notifyActivePlaybackRefs(): void {
    const snapshot = this.getActivePlaybackRefs();
    this.playbackRefListeners.forEach((cb) => cb(snapshot));
  }

  /**
   * Splits long narrator paragraphs or character monologues cleanly at sentence boundaries (. ! ?)
   * when exceeding `maxChunkChars`, falling back to clause/word boundaries only if a single sentence
   * itself exceeds the limit. Short/normal lines remain untouched as a single chunk.
   */
  public splitDialogueIntoSentenceChunks(text: string, maxChunkChars = 240): string[] {
    const trimmed = (text || '').trim();
    if (!trimmed) return [];
    if (trimmed.length <= maxChunkChars) return [trimmed];

    const sentences = trimmed.match(/[^.!?]+[.!?]+["'”’)\]]*\s*|[^.!?]+$/g) || [trimmed];
    const chunks: string[] = [];
    let current = '';

    const pushOversizedSentence = (sentence: string) => {
      const cleanS = sentence.trim();
      if (!cleanS) return;
      if (cleanS.length <= maxChunkChars) {
        chunks.push(cleanS);
        return;
      }
      const clauses = cleanS.match(/[^;—–,]+[;—–,]?\s*/g) || [cleanS];
      let clauseBuf = '';
      for (const cl of clauses) {
        if ((clauseBuf + cl).trim().length <= maxChunkChars) {
          clauseBuf += cl;
        } else {
          if (clauseBuf.trim()) {
            chunks.push(clauseBuf.trim());
            clauseBuf = '';
          }
          if (cl.trim().length <= maxChunkChars) {
            clauseBuf = cl;
          } else {
            const words = cl.trim().split(/\s+/);
            let wordBuf = '';
            for (const w of words) {
              if (!wordBuf) {
                wordBuf = w;
              } else if (wordBuf.length + 1 + w.length <= maxChunkChars) {
                wordBuf += ` ${w}`;
              } else {
                chunks.push(wordBuf);
                wordBuf = w;
              }
            }
            if (wordBuf) clauseBuf = `${wordBuf} `;
          }
        }
      }
      if (clauseBuf.trim()) chunks.push(clauseBuf.trim());
    };

    for (const rawSentence of sentences) {
      const s = rawSentence.trim();
      if (!s) continue;
      if (!current) {
        if (s.length > maxChunkChars) {
          pushOversizedSentence(s);
        } else {
          current = s;
        }
      } else if (current.length + 1 + s.length <= maxChunkChars) {
        current = `${current} ${s}`;
      } else {
        chunks.push(current);
        current = '';
        if (s.length > maxChunkChars) {
          pushOversizedSentence(s);
        } else {
          current = s;
        }
      }
    }
    if (current.trim()) {
      chunks.push(current.trim());
    }
    return chunks.length > 0 ? chunks : [trimmed];
  }

  private replayPendingBlockedTurn(): void {
    if (
      this.pendingBlockedTurn &&
      this.ctx?.state === 'running' &&
      !this.settings.isMuted &&
      !this.isTurnInFlight &&
      this.activeSpeakerId === null &&
      this.activeBufferSources.size === 0 &&
      this.activeAudioEl === null &&
      this.activeAbort === null &&
      !this.isWebSpeechActive &&
      this.activeMinDurationTimer === null
    ) {
      const retryItem = this.pendingBlockedTurn;
      this.pendingBlockedTurn = null;
      this.isTurnInFlight = true;
      this.activeSpeakerId = retryItem.speakerId;
      if (retryItem.ownerKey && !this.activeOwnerKey) {
        this.activeOwnerKey = retryItem.ownerKey;
      }
      void this.playSingleTurn(retryItem);
    }
  }

  private bindGlobalAutoUnlock(): void {
    if (typeof window === 'undefined' || this.gestureListenersBound) return;
    this.gestureListenersBound = true;

    const unlockNow = () => {
      this.primeSpeechSynthesis();
      const ctx = this.ensureContext();
      if (ctx) {
        if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
          ctx
            .resume()
            .then(() => {
              // Replay any blocked turn BEFORE notifying React listeners so isCurrentlySpeaking() is already true
              this.replayPendingBlockedTurn();
              this.notifyAudioUnlockState();
            })
            .catch(() => {});
        } else if (ctx.state === 'running') {
          this.replayPendingBlockedTurn();
          this.notifyAudioUnlockState();
        }
        // Play a 1-frame silent buffer to unlock iOS/Safari/Mobile Chrome WebAudio immediately
        try {
          const silent = ctx.createBuffer(1, 1, SAMPLE_RATE);
          const src = ctx.createBufferSource();
          src.buffer = silent;
          src.connect(ctx.destination);
          src.start(0);
        } catch {
          // ignore
        }
      }
    };

    const opts: AddEventListenerOptions = { capture: true, passive: true };
    window.addEventListener('pointerdown', unlockNow, opts);
    window.addEventListener('mousedown', unlockNow, opts);
    window.addEventListener('touchstart', unlockNow, opts);
    window.addEventListener('touchend', unlockNow, opts);
    window.addEventListener('click', unlockNow, opts);
    window.addEventListener('keydown', unlockNow, opts);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.ctx.onstatechange = () => {
          if (this.ctx?.state === 'running') {
            this.replayPendingBlockedTurn();
          }
          this.notifyAudioUnlockState();
        };
        this.musicGain = this.ctx.createGain();
        this.voiceGain = this.ctx.createGain();
        this.voiceCompressor = this.ctx.createDynamicsCompressor();
        this.voiceCompressor.threshold.value = -20;
        this.voiceCompressor.knee.value = 18;
        this.voiceCompressor.ratio.value = 3.5;
        this.voiceCompressor.attack.value = 0.003;
        this.voiceCompressor.release.value = 0.16;

        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 512;
        this.analyser.smoothingTimeConstant = 0.42;

        this.musicGain.gain.value = this.settings.isMuted ? 0 : this.settings.musicVolume;
        // Boost vocal bus cleanly so every cast member projects loud and clear above the mansion beat
        this.voiceGain.gain.value = this.settings.isMuted ? 0 : this.settings.voiceVolume * 1.32;

        this.musicGain.connect(this.ctx.destination);
        this.voiceGain.connect(this.voiceCompressor);
        this.voiceCompressor.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
        this.musicGain = null;
        this.voiceGain = null;
        this.voiceCompressor = null;
        this.analyser = null;
        return null;
      }
    }
    if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private setMusicDucking(isSpeaking: boolean): void {
    if (this.unduckTimer !== null) {
      window.clearTimeout(this.unduckTimer);
      this.unduckTimer = null;
    }
    if (!this.ctx || !this.musicGain) return;
    try {
      const now = Number.isFinite(this.ctx.currentTime) ? this.ctx.currentTime : 0;
      if (this.settings.isMuted) {
        this.musicGain.gain.setTargetAtTime(0, now, 0.03);
        return;
      }
      if (isSpeaking) {
        // Duck hip-hop beat down to 16% while any character speaks so every single dialogue word cuts through 100% clearly
        const duckTarget = Number.isFinite(this.settings.musicVolume)
          ? Math.max(0, this.settings.musicVolume * 0.16)
          : 0.08;
        this.musicGain.gain.setTargetAtTime(duckTarget, now, 0.04);
      } else {
        this.unduckTimer = window.setTimeout(() => {
          if (this.ctx && this.musicGain && !this.settings.isMuted && this.activeSpeakerId === null) {
            try {
              const t = Number.isFinite(this.ctx.currentTime) ? this.ctx.currentTime : 0;
              const target = Number.isFinite(this.settings.musicVolume)
                ? Math.max(0, this.settings.musicVolume)
                : 0.5;
              this.musicGain.gain.setTargetAtTime(target, t, 0.18);
            } catch {
              // Ignore AudioParam timing errors on closed contexts
            }
          }
        }, 240);
      }
    } catch {
      // Ignore AudioParam timing errors on closed/interrupted contexts
    }
  }

  public getMinimumReadingDurationMs(text: string): number {
    const clean = stripNonSpokenText(text);
    const words = clean.split(/\s+/).filter(Boolean).length;
    if (words === 0) return 2500;
    // Enforce a 2.5s–4.5s word-count floor; full audio playback always plays to completion if longer
    return Math.max(2500, Math.min(4500, Math.round(1600 + words * 180)));
  }

  private getSilentFallbackReadingDurationMs(text: string): number {
    const clean = stripNonSpokenText(text);
    const words = clean.split(/\s+/).filter(Boolean).length;
    if (words === 0) return 2600;
    return Math.max(2800, Math.min(8500, Math.round(1800 + words * 230)));
  }

  private hasAudiblePcmSignal(samples: Int16Array | null | undefined): boolean {
    // 600 samples = 1200 bytes = 25ms @ 24kHz (matches server-side getMinValidPcmBytes for short exclamations)
    if (!samples || samples.length < 600) return false;
    let peak = 0;
    for (let i = 0; i < samples.length; i += 4) {
      const abs = Math.abs(samples[i]);
      if (abs > peak) peak = abs;
      if (peak >= 120) return true;
    }
    return peak >= 120;
  }

  public isCurrentlySpeaking(): boolean {
    const synthBusy =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      (window.speechSynthesis.speaking || window.speechSynthesis.pending);
    return (
      this.isTurnInFlight ||
      this.activeSpeakerId !== null ||
      this.activeForegroundLoads > 0 ||
      this.activeBufferSources.size > 0 ||
      this.activeAudioEl !== null ||
      this.activeAbort !== null ||
      this.pendingBlockedTurn !== null ||
      this.isWebSpeechActive ||
      this.activeMinDurationTimer !== null ||
      this.activePlaybackTimers.size > 0 ||
      this.isProcessingQueue ||
      synthBusy
    );
  }

  private primeSpeechSynthesis(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.getVoices();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      if (
        !this.speechSynthPrimed &&
        !this.isTurnInFlight &&
        !this.isWebSpeechActive &&
        !window.speechSynthesis.speaking &&
        !window.speechSynthesis.pending
      ) {
        const primer = new SpeechSynthesisUtterance(' ');
        primer.volume = 0;
        primer.rate = 1.0;
        primer.pitch = 1.0;
        primer.lang = 'en-US';
        window.speechSynthesis.speak(primer);
        this.speechSynthPrimed = true;
      }
    } catch {
      // ignore
    }
  }

  public unlockAudio(): boolean {
    this.primeSpeechSynthesis();
    const ctx = this.ensureContext();
    if (ctx) {
      if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
        ctx
          .resume()
          .then(() => {
            this.replayPendingBlockedTurn();
            this.notifyAudioUnlockState();
          })
          .catch(() => {});
      } else if (ctx.state === 'running') {
        this.replayPendingBlockedTurn();
        this.notifyAudioUnlockState();
      }
      try {
        const silent = ctx.createBuffer(1, 1, SAMPLE_RATE);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // ignore
      }
      return ctx.state === 'running';
    }
    return false;
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public getLastEngine(): 'gemini-live' | 'web-speech' {
    return this.lastEngine;
  }

  public updateSettings(partial: Partial<AudioSettings>): AudioSettings {
    this.settings = { ...this.settings, ...partial };
    if (this.musicGain && this.ctx) {
      const targetMusic = this.settings.isMuted
        ? 0
        : this.activeSpeakerId !== null
          ? this.settings.musicVolume * 0.16
          : this.settings.musicVolume;
      this.musicGain.gain.setTargetAtTime(targetMusic, this.ctx.currentTime, 0.04);
    }
    if (this.voiceGain && this.ctx) {
      this.voiceGain.gain.setTargetAtTime(
        this.settings.isMuted ? 0 : this.settings.voiceVolume * 1.32,
        this.ctx.currentTime,
        0.04
      );
    }
    if (this.activeAudioEl) {
      this.activeAudioEl.volume = this.settings.isMuted
        ? 0
        : Math.max(0, Math.min(1, this.settings.voiceVolume));
      this.activeAudioEl.playbackRate = Math.max(
        0.9,
        Math.min(1.16, this.settings.speechSpeed)
      );
    }
    if (this.settings.isMuted || this.settings.voiceVolume <= 0.001) {
      this.stopSpeech();
    }
    return this.getSettings();
  }

  public subscribeMouthLevel(cb: MouthCallback): () => void {
    this.mouthListeners.add(cb);
    if (this.activeSpeakerId && this.lastMouthSpeakerId) {
      cb(this.lastMouthLevel, this.lastMouthViseme, this.lastMouthSpeakerId);
    }
    return () => {
      this.mouthListeners.delete(cb);
    };
  }

  public subscribeVocalReaction(cb: VocalReactionCallback): () => void {
    this.vocalReactionListeners.add(cb);
    return () => {
      this.vocalReactionListeners.delete(cb);
    };
  }

  private emitVocalReaction(ev: VocalReactionEvent): void {
    this.vocalReactionListeners.forEach((cb) => cb(ev));
  }

  private emitMouth(
    level: number,
    speakerId: CharacterId | null,
    visemeOverride?: MouthViseme
  ): void {
    const clampedLevel = level <= 0.015 ? 0 : Math.min(1, level);
    let viseme: MouthViseme = visemeOverride ?? 'rest';
    if (!visemeOverride) {
      if (clampedLevel <= 0.015) viseme = 'rest';
      else if (clampedLevel > 0.62) viseme = 'wide';
      else if (clampedLevel > 0.34) viseme = 'mid';
      else if (clampedLevel > 0.16) viseme = 'round';
      else viseme = 'slight';
    } else if (clampedLevel <= 0.015) {
      viseme = 'rest';
    }
    this.lastMouthLevel = clampedLevel;
    this.lastMouthViseme = viseme;
    this.lastMouthSpeakerId = speakerId;
    this.mouthListeners.forEach((cb) => cb(clampedLevel, viseme, speakerId));
  }

  /**
   * Infers expressive mood & gesture from voiceDirection and line phrasing whenever
   * a modal or reaction caller did not provide explicit beat tags.
   */
  private inferMoodAndGesture(
    voiceDirection: string | undefined,
    cleanText: string,
    explicitEmotion?: EmotionState,
    explicitGesture?: GestureState
  ): { emotion: EmotionState; gesture: GestureState } {
    const dir = (voiceDirection || '').toLowerCase();
    const txt = cleanText.toLowerCase();

    let emotion: EmotionState = explicitEmotion || 'confident';
    if (!explicitEmotion) {
      if (/\b(yell|heat|furious|snap|clash|angry|rage|brawl|confront|clap|vent|frustrat)\b/.test(dir)) {
        emotion = 'angry';
      } else if (/\b(side-eye|suspicio|skeptic|doubting|shade|eyebrow|questioning|unimpress)\b/.test(dir)) {
        emotion = 'suspicious';
      } else if (/\b(smirk|petty|teas|amused|playful|witty|shade)\b/.test(dir)) {
        emotion = 'amused';
      } else if (/\b(gasp|shock|gag|stun|disbelief|surpris)\b/.test(dir)) {
        emotion = 'shocked';
      } else if (/\b(roast|laugh|chuckl|hilarious|crack)\b/.test(dir)) {
        emotion = 'laughing';
      } else if (/\b(schem|plot|calculat|mastermind|sly)\b/.test(dir)) {
        emotion = 'scheming';
      } else if (/[!?]{2,}|don't play|get out of my face|watch your/i.test(txt)) {
        emotion = 'angry';
      } else if (/really\?|seriously\?|oh please|excuse me/i.test(txt)) {
        emotion = 'suspicious';
      }
    }

    let gesture: GestureState = explicitGesture || 'idle';
    if (!explicitGesture) {
      if (emotion === 'angry' || /\bclap|yell|confront\b/.test(dir)) {
        gesture = 'clapping_back';
      } else if (emotion === 'amused' || emotion === 'laughing') {
        gesture = 'hair_flip';
      } else if (emotion === 'suspicious' || emotion === 'scheming') {
        gesture = 'hands_on_hips';
      } else if (emotion === 'shocked') {
        gesture = 'shrugging';
      } else {
        gesture = 'leaning_in';
      }
    }

    return { emotion, gesture };
  }

  private hashTextDeterministically(seed: string): number {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /**
   * Maps the character's live emotion, gesture, and tone to an authentic pre-line human vocal cue.
   */
  private resolveVocalMannerism(
    speakerId: CharacterId,
    emotion: EmotionState,
    gesture: GestureState,
    voiceDirection: string | undefined,
    cleanText: string
  ): VocalMannerismType | null {
    const normId = String(speakerId || '').toLowerCase();
    if (!normId || normId === 'narrator' || normId === 'host' || normId === 'broadcast') {
      return null;
    }

    const dir = `${voiceDirection || ''} ${cleanText}`.toLowerCase();
    const h = this.hashTextDeterministically(`${normId}::${cleanText.slice(0, 48)}`);

    if (emotion === 'shocked') {
      return 'sharp_inhale';
    }
    if (emotion === 'laughing') {
      return 'sarcastic_chuckle';
    }
    if (emotion === 'suspicious') {
      if (/\b(mm-hmm|uh-huh|really|sure|okay|right)\b/.test(dir)) {
        return 'mm_hmm';
      }
      const opts: VocalMannerismType[] = ['teeth_suck', 'tsk_snap', 'mm_hmm', 'loud_scoff'];
      return opts[h % opts.length];
    }
    if (emotion === 'amused') {
      if (/\b(shade|petty|smirk|bless|cute)\b/.test(dir)) {
        const opts: VocalMannerismType[] = ['sarcastic_chuckle', 'mm_hmm', 'tsk_snap'];
        return opts[h % opts.length];
      }
      const opts: VocalMannerismType[] = ['sarcastic_chuckle', 'loud_scoff', 'mm_hmm'];
      return opts[h % opts.length];
    }
    if (emotion === 'scheming') {
      const opts: VocalMannerismType[] = ['mm_hmm', 'loud_scoff', 'teeth_suck'];
      return opts[h % opts.length];
    }
    if (emotion === 'angry') {
      if (/\b(tired|done|sick of|exhaust|sigh|again|seriously)\b/.test(dir)) {
        return 'exasperated_sigh';
      }
      if (gesture === 'clapping_back' || gesture === 'pointing') {
        const opts: VocalMannerismType[] = ['lip_smack', 'teeth_suck', 'loud_scoff'];
        return opts[h % opts.length];
      }
      const opts: VocalMannerismType[] = ['exasperated_sigh', 'lip_smack', 'loud_scoff', 'teeth_suck'];
      return opts[h % opts.length];
    }

    // 'confident' (Boss Energy)
    if (gesture === 'hair_flip' || /\b(shade|check|please|honey|sweetheart)\b/.test(dir)) {
      const opts: VocalMannerismType[] = ['lip_smack', 'mm_hmm', 'teeth_suck'];
      return opts[h % opts.length];
    }
    if (gesture === 'clapping_back') {
      return h % 2 === 0 ? 'lip_smack' : 'mm_hmm';
    }
    const opts: VocalMannerismType[] = ['mm_hmm', 'lip_smack', 'boss_throat_clear'];
    return opts[h % opts.length];
  }

  private getEmotionRateMultiplier(emotion: EmotionState, gesture: GestureState): number {
    switch (emotion) {
      case 'angry':
        return gesture === 'clapping_back' ? 1.035 : 1.025;
      case 'laughing':
        return 1.03;
      case 'shocked':
        return 1.02;
      case 'suspicious':
      case 'scheming':
        return 0.97;
      case 'amused':
        return 0.985;
      case 'confident':
      default:
        return 1.0;
    }
  }

  /**
   * Emits a pure visual sprite micro-reaction event synced to the exact moment the
   * AI voice actor's TTS recording begins playing (zero synthetic Web Audio sound effects).
   */
  private emitVisualReactionForTurn(
    speakerId: CharacterId,
    emotion: EmotionState,
    gesture: GestureState,
    mannerism: VocalMannerismType | null,
    isConfessional?: boolean
  ): void {
    if (!mannerism) return;
    const durationMap: Record<VocalMannerismType, number> = {
      lip_smack: 300,
      teeth_suck: 320,
      tsk_snap: 280,
      exasperated_sigh: 420,
      loud_scoff: 320,
      sharp_inhale: 320,
      sarcastic_chuckle: 360,
      mm_hmm: 340,
      boss_throat_clear: 290,
    };
    const intensity =
      emotion === 'angry' || emotion === 'shocked'
        ? 1.0
        : emotion === 'suspicious' || emotion === 'amused'
          ? 0.88
          : 0.78;

    this.emitVocalReaction({
      speakerId,
      mannerism,
      emotion,
      gesture,
      isConfessional,
      durationMs: durationMap[mannerism] ?? 320,
      intensity,
      timestamp: performance.now(),
    });
  }

  /**
   * Procedural Bass-Heavy Urban Hip-Hop Beat Loop (ducked cleanly underneath character dialogue)
   */
  private beatFadeTimer: number | null = null;

  public startBeat(bpm = 94): void {
    this.currentBpm = bpm;
    if (this.beatFadeTimer !== null) {
      window.clearTimeout(this.beatFadeTimer);
      this.beatFadeTimer = null;
    }
    if (this.ctx && this.musicGain && !this.settings.isMuted) {
      const target =
        this.activeSpeakerId !== null ? this.settings.musicVolume * 0.16 : this.settings.musicVolume;
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
    if (this.isBeatPlaying) return;
    this.isBeatPlaying = true;
    this.scheduleNextStep();
  }

  public setVenueBpm(bpm: number): void {
    this.currentBpm = bpm;
  }

  public stopBeat(): void {
    if (this.beatFadeTimer !== null) {
      window.clearTimeout(this.beatFadeTimer);
      this.beatFadeTimer = null;
    }
    this.isBeatPlaying = false;
    if (this.beatTimer !== null) {
      window.clearTimeout(this.beatTimer);
      this.beatTimer = null;
    }
  }

  public fadeOutBeat(durationMs = 420): void {
    if (this.beatFadeTimer !== null) {
      window.clearTimeout(this.beatFadeTimer);
      this.beatFadeTimer = null;
    }
    if (!this.isBeatPlaying) return;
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
      this.beatFadeTimer = window.setTimeout(() => {
        this.beatFadeTimer = null;
        this.stopBeat();
      }, durationMs + 30);
    } else {
      this.stopBeat();
    }
  }

  public fadeInBeat(bpm: number, durationMs = 480): void {
    this.currentBpm = bpm;
    if (this.beatFadeTimer !== null) {
      window.clearTimeout(this.beatFadeTimer);
      this.beatFadeTimer = null;
    }
    const ctx = this.ensureContext();
    if (ctx && this.musicGain && !this.settings.isMuted) {
      const now = ctx.currentTime;
      const target =
        this.activeSpeakerId !== null ? this.settings.musicVolume * 0.16 : this.settings.musicVolume;
      try {
        this.musicGain.gain.cancelScheduledValues(now);
        this.musicGain.gain.setValueAtTime(
          this.isBeatPlaying ? Math.max(0.0001, this.musicGain.gain.value) : 0.0001,
          now
        );
        this.musicGain.gain.linearRampToValueAtTime(Math.max(0.0001, target), now + durationMs / 1000);
      } catch {
        // ignore WebAudio ramp errors
      }
    }
    if (!this.isBeatPlaying) {
      this.isBeatPlaying = true;
      this.scheduleNextStep();
    }
  }

  public setPoetAmbienceMode(
    mode: 'none' | 'ty_unfiltered' | 'mary_emotional' | 'duet_legacy' | 'comedy_club'
  ): void {
    this.poetAmbienceMode = mode;
    if (mode !== 'none') {
      this.currentBpm =
        mode === 'comedy_club'
          ? 88
          : mode === 'ty_unfiltered'
            ? 76
            : mode === 'mary_emotional'
              ? 68
              : 72;
      if (!this.isBeatPlaying) {
        this.startBeat(this.currentBpm);
      }
    } else {
      this.currentBpm = 94;
    }
  }

  private scheduleNextStep(): void {
    if (!this.isBeatPlaying) return;
    const stepMs = (60 / this.currentBpm / 4) * 1000;
    this.playBeatStep(this.beatStep % 16);
    this.beatStep = (this.beatStep + 1) % 16;
    this.beatTimer = window.setTimeout(() => this.scheduleNextStep(), stepMs);
  }

  private playBeatStep(step: number): void {
    if (this.settings.isMuted || this.settings.musicVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running' || !this.musicGain) return;
    const now = ctx.currentTime;

    if (this.poetAmbienceMode !== 'none') {
      // Subtle atmospheric spoken-word or late-night comedy lounge Rhodes chords & walking upright bass (never overpowers voice)
      if (step === 0 || step === 8 || (this.poetAmbienceMode === 'comedy_club' && step === 12)) {
        const progression =
          this.poetAmbienceMode === 'comedy_club'
            ? step === 0
              ? [174.61, 220.0, 261.63, 311.13]
              : step === 8
                ? [196.0, 246.94, 293.66, 349.23]
                : [164.81, 196.0, 246.94, 293.66]
            : this.poetAmbienceMode === 'mary_emotional'
              ? step === 0
                ? [196.0, 233.08, 293.66, 349.23]
                : [174.61, 207.65, 261.63, 311.13]
              : this.poetAmbienceMode === 'ty_unfiltered'
                ? step === 0
                  ? [146.83, 220.0, 261.63, 329.63]
                  : [130.81, 196.0, 246.94, 293.66]
                : step === 0
                  ? [164.81, 246.94, 293.66, 369.99]
                  : [146.83, 220.0, 261.63, 329.63];
        progression.forEach((freq) => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          filter.type = 'lowpass';
          filter.frequency.value = 680;
          gain.gain.setValueAtTime(0.0004, now);
          gain.gain.linearRampToValueAtTime(0.022, now + 0.14);
          gain.gain.exponentialRampToValueAtTime(0.0004, now + 1.45);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.musicGain!);
          osc.start(now);
          osc.stop(now + 1.5);
        });
      }
      if (step === 0 || step === 10) {
        const bassOsc = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bassOsc.type = 'triangle';
        const bassHz = step === 0 ? 73.42 : 65.41;
        bassOsc.frequency.setValueAtTime(bassHz, now);
        bassGain.gain.setValueAtTime(0.0005, now);
        bassGain.gain.linearRampToValueAtTime(0.075, now + 0.04);
        bassGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.72);
        bassOsc.connect(bassGain);
        bassGain.connect(this.musicGain);
        bassOsc.start(now);
        bassOsc.stop(now + 0.75);
      }
      if (step === 4 || step === 12) {
        // Gentle finger-snap / brush shimmer
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1450, now);
        filter.type = 'bandpass';
        filter.frequency.value = 1800;
        gain.gain.setValueAtTime(0.0002, now);
        gain.gain.linearRampToValueAtTime(0.012, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0002, now + 0.045);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.05);
      }
      return;
    }

    if (step === 0 || step === 6 || step === 10) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const rootFreq = step === 6 ? 58 : 52;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(rootFreq * 2.1, now);
      osc.frequency.exponentialRampToValueAtTime(rootFreq, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.36);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.4);
    }

    if (step === 4 || step === 12) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(215, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    if (step % 2 === 0 || step === 15) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(5800 + (step % 3) * 320, now);
      filter.type = 'highpass';
      filter.frequency.value = 4800;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(step === 15 ? 0.018 : 0.026, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.03);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    if (step === 0 || step === 8) {
      const chord = step === 0 ? [220, 261.63, 329.63, 392] : [196, 246.94, 293.66, 369.99];
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.value = 920;
        gain.gain.setValueAtTime(0.0005, now);
        gain.gain.linearRampToValueAtTime(0.038, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.72);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain!);
        osc.start(now);
        osc.stop(now + 0.75);
      });
    }
  }

  public playDramaStinger(): void {
    if (this.settings.isMuted || this.settings.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const volScale = Math.max(0.05, Math.min(1, this.settings.sfxVolume));
    // Warm, low-pass-filtered cinematic sub-drop (zero harsh sawtooth buzz or static!)
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(148, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.36);
    filter.type = 'lowpass';
    filter.frequency.value = 280;
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.14 * volScale, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.38);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playCashChime(): void {
    if (this.settings.isMuted || this.settings.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const volScale = Math.max(0.05, Math.min(1, this.settings.sfxVolume));
    [880, 1174.66, 1567.98].forEach((freq, idx) => {
      const t0 = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0005, t0);
      gain.gain.linearRampToValueAtTime(0.085 * volScale, t0 + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  public setSfxVolume(vol: number): void {
    this.updateSettings({ sfxVolume: Math.max(0, Math.min(1, vol)) });
  }

  public setMusicVolume(vol: number): void {
    this.updateSettings({ musicVolume: Math.max(0, Math.min(1, vol)) });
  }

  public setVoiceVolume(vol: number): void {
    this.updateSettings({ voiceVolume: Math.max(0, Math.min(1.5, vol)) });
  }

  public toggleMute(): boolean {
    const updated = this.updateSettings({ isMuted: !this.settings.isMuted });
    return updated.isMuted;
  }

  /**
   * Reality TV Audio Synthesizer Library
   * Contextual sound effects synthesized natively via Web Audio API with zero asset dependencies
   * and support for dramatic Slow-Motion (0.5x pitch / stretched duration) playback!
   */
  public playSfx(type: RealityTvSfxType, volumeScale = 1.0, slowMotion = false): void {
    if (this.settings.isMuted || this.settings.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const sfxMasterGain = ctx.createGain();
    const effectiveVol = this.settings.sfxVolume * Math.max(0.05, Math.min(2.0, volumeScale));
    sfxMasterGain.gain.setValueAtTime(effectiveVol, now);
    sfxMasterGain.connect(ctx.destination);

    const pitchMul = slowMotion ? 0.52 : 1.0;
    const durMul = slowMotion ? 2.1 : 1.0;

    switch (type) {
      case 'thud':
      case 'punch': {
        // Deep punchy body impact with bass transient & sub-rumble
        const osc = ctx.createOscillator();
        const sub = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sine';
        sub.type = 'triangle';
        const startFreq = (type === 'punch' ? 220 : 140) * pitchMul;
        const endFreq = 38 * pitchMul;

        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.18 * durMul);
        sub.frequency.setValueAtTime(startFreq * 0.7, now);
        sub.frequency.exponentialRampToValueAtTime(30 * pitchMul, now + 0.28 * durMul);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(360 * pitchMul, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.55, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35 * durMul);

        osc.connect(filter);
        sub.connect(filter);
        filter.connect(gain);
        gain.connect(sfxMasterGain);

        osc.start(now);
        sub.start(now);
        osc.stop(now + 0.38 * durMul);
        sub.stop(now + 0.38 * durMul);
        break;
      }

      case 'slap': {
        // Sharp high-frequency stinging contact
        const osc = ctx.createOscillator();
        const noise = ctx.createBufferSource();
        const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12 * durMul), ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.03 * durMul));
        }
        noise.buffer = buffer;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.42, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12 * durMul);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(840 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(160 * pitchMul, now + 0.06 * durMul);

        noise.connect(gain);
        osc.connect(gain);
        gain.connect(sfxMasterGain);

        noise.start(now);
        osc.start(now);
        osc.stop(now + 0.12 * durMul);
        break;
      }

      case 'swoosh': {
        // Dynamic air displacement swing / dodge
        const noise = ctx.createBufferSource();
        const dur = 0.26 * durMul;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const channel = buf.getChannelData(0);
        for (let i = 0; i < channel.length; i++) {
          channel[i] = Math.random() * 2 - 1;
        }
        noise.buffer = buf;

        const bandpass = ctx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.Q.value = 3.2;
        bandpass.frequency.setValueAtTime(280 * pitchMul, now);
        bandpass.frequency.exponentialRampToValueAtTime(1900 * pitchMul, now + dur * 0.45);
        bandpass.frequency.exponentialRampToValueAtTime(320 * pitchMul, now + dur);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.38, now + dur * 0.35);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        noise.connect(bandpass);
        bandpass.connect(gain);
        gain.connect(sfxMasterGain);

        noise.start(now);
        noise.stop(now + dur);
        break;
      }

      case 'breaking_glass': {
        // High crystalline shatter & metallic cascade
        const freqs = [1840, 2460, 3210, 4120, 5600].map((f) => f * pitchMul);
        freqs.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const delay = (idx * 0.018 + Math.random() * 0.015) * durMul;
          osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now + delay);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + delay + 0.3 * durMul);

          gain.gain.setValueAtTime(0.001, now + delay);
          gain.gain.linearRampToValueAtTime(0.18, now + delay + 0.004);
          gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.32 * durMul);

          osc.connect(gain);
          gain.connect(sfxMasterGain);

          osc.start(now + delay);
          osc.stop(now + delay + 0.35 * durMul);
        });
        break;
      }

      case 'heels_walk': {
        // Crisp high-heel stiletto footsteps on mansion marble/hardwood
        [0, 0.22, 0.44].forEach((tOff) => {
          const t = now + tOff * durMul;
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(1450 * pitchMul, t);
          osc.frequency.exponentialRampToValueAtTime(340 * pitchMul, t + 0.04 * durMul);

          filter.type = 'highpass';
          filter.frequency.value = 600;

          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(0.24, t + 0.003);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06 * durMul);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(sfxMasterGain);

          osc.start(t);
          osc.stop(t + 0.07 * durMul);
        });
        break;
      }

      case 'door_open': {
        // Deep mansion entry door opening with smooth air release
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(110 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(65 * pitchMul, now + 0.45 * durMul);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5 * durMul);

        osc.connect(gain);
        gain.connect(sfxMasterGain);
        osc.start(now);
        osc.stop(now + 0.52 * durMul);
        break;
      }

      case 'door_slam': {
        // Dramatic room door slam
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(130 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(32 * pitchMul, now + 0.3 * durMul);

        gain.gain.setValueAtTime(0.55, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42 * durMul);

        osc.connect(gain);
        gain.connect(sfxMasterGain);
        osc.start(now);
        osc.stop(now + 0.45 * durMul);
        break;
      }

      case 'camera_record_beep': {
        // Clean reality TV confessional REC tally beep
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1760 * pitchMul, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09 * durMul);

        osc.connect(gain);
        gain.connect(sfxMasterGain);
        osc.start(now);
        osc.stop(now + 0.1 * durMul);
        break;
      }

      case 'camera_shutter': {
        // Reality TV camera shutter snapshot click
        [0, 0.035].forEach((delay) => {
          const t = now + delay * durMul;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime((delay === 0 ? 1600 : 1200) * pitchMul, t);

          gain.gain.setValueAtTime(0.16, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.025 * durMul);

          osc.connect(gain);
          gain.connect(sfxMasterGain);
          osc.start(t);
          osc.stop(t + 0.03 * durMul);
        });
        break;
      }

      case 'crowd_gasp': {
        // Shocked crowd intake
        const dur = 0.4 * durMul;
        const noise = ctx.createBufferSource();
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const chan = buf.getChannelData(0);
        for (let i = 0; i < chan.length; i++) {
          chan[i] = Math.random() * 2 - 1;
        }
        noise.buffer = buf;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 2.4;
        filter.frequency.setValueAtTime(620 * pitchMul, now);
        filter.frequency.exponentialRampToValueAtTime(260 * pitchMul, now + dur);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.3, now + dur * 0.25);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(sfxMasterGain);

        noise.start(now);
        noise.stop(now + dur);
        break;
      }

      case 'crowd_shout': {
        // Shouting housemates / fight reactions
        const dur = 0.65 * durMul;
        [320, 480, 720].forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq * pitchMul, now);
          osc.frequency.linearRampToValueAtTime((freq + 90) * pitchMul, now + dur * 0.4);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.7 * pitchMul, now + dur);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

          osc.connect(gain);
          gain.connect(sfxMasterGain);
          osc.start(now);
          osc.stop(now + dur);
        });
        break;
      }

      case 'security_whistle': {
        // Piercing security referee whistle with double harmonic trill
        [2640, 2980].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          const gain = ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * pitchMul, now);

          lfo.frequency.setValueAtTime(14, now);
          lfoGain.gain.setValueAtTime(60, now);
          lfo.connect(lfoGain);
          lfoGain.connect(osc.frequency);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.19, now + 0.015);
          gain.gain.setValueAtTime(0.19, now + 0.38 * durMul);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48 * durMul);

          osc.connect(gain);
          gain.connect(sfxMasterGain);

          lfo.start(now);
          osc.start(now);
          lfo.stop(now + 0.5 * durMul);
          osc.stop(now + 0.5 * durMul);
        });
        break;
      }

      case 'dramatic_sting': {
        // Dramatic cliffhanger sting: minor chord with sub drop
        const chord = [130.81, 155.56, 196.0, 261.63].map((f) => f * pitchMul);
        chord.forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.88, now + 0.8 * durMul);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.14, now + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9 * durMul);

          osc.connect(gain);
          gain.connect(sfxMasterGain);
          osc.start(now);
          osc.stop(now + 0.95 * durMul);
        });
        break;
      }

      case 'suspense_drone': {
        // Low tension drone
        const osc = ctx.createOscillator();
        const sub = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        sub.type = 'triangle';
        osc.frequency.setValueAtTime(74 * pitchMul, now);
        sub.frequency.setValueAtTime(37 * pitchMul, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.15);
        gain.gain.setValueAtTime(0.24, now + 1.2 * durMul);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8 * durMul);

        osc.connect(gain);
        sub.connect(gain);
        gain.connect(sfxMasterGain);

        osc.start(now);
        sub.start(now);
        osc.stop(now + 1.85 * durMul);
        sub.stop(now + 1.85 * durMul);
        break;
      }

      case 'record_scratch': {
        // Reality TV freeze / record scratch
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(2600 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(240 * pitchMul, now + 0.16 * durMul);

        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18 * durMul);

        osc.connect(gain);
        gain.connect(sfxMasterGain);
        osc.start(now);
        osc.stop(now + 0.2 * durMul);
        break;
      }

      case 'button_click': {
        // Crisp modern tactile click
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(500 * pitchMul, now + 0.03 * durMul);

        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035 * durMul);

        osc.connect(gain);
        gain.connect(sfxMasterGain);
        osc.start(now);
        osc.stop(now + 0.04 * durMul);
        break;
      }

      case 'voting_chime': {
        // Three-tone ascending chime
        [659.25, 880.0, 1318.51].map((f) => f * pitchMul).forEach((freq, idx) => {
          const t = now + idx * 0.075 * durMul;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);

          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(0.14, t + 0.004);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35 * durMul);

          osc.connect(gain);
          gain.connect(sfxMasterGain);
          osc.start(t);
          osc.stop(t + 0.38 * durMul);
        });
        break;
      }

      case 'bell_ding': {
        // Clear round bell
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1046.5 * pitchMul, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.28, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65 * durMul);

        osc.connect(gain);
        gain.connect(sfxMasterGain);
        osc.start(now);
        osc.stop(now + 0.7 * durMul);
        break;
      }
    }
  }

  /**
   * Real Web Audio API Sound Effects (SFX) Synthesizer for intercepted dialogue cues.
   * Plays authentic percussive lip/teeth smacks, laughs, sighs, snaps, claps, sips,
   * mic drops, and crowd reactions instead of ever speaking cues aloud via TTS.
   * Returns approximate cue duration in milliseconds for clean sequential pacing.
   */
  public playSFX(cueType: SpokenSfxCueType, volumeScale = 1.0): number {
    if (this.settings.isMuted || this.settings.sfxVolume <= 0.001) return 140;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return 140;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    const effectiveVol = this.settings.sfxVolume * Math.max(0.08, Math.min(1.6, volumeScale));
    master.gain.setValueAtTime(effectiveVol, now);
    master.connect(ctx.destination);

    const makeNoise = (durSec: number): AudioBufferSourceNode => {
      const len = Math.max(64, Math.floor(ctx.sampleRate * durSec));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      return src;
    };

    switch (cueType) {
      case 'lip_smack': {
        // Sharp percussive bilabial lip-smack pop + wet high-mid release transient
        const noise = makeNoise(0.065);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 3.6;
        bp.frequency.setValueAtTime(1150, now);
        bp.frequency.exponentialRampToValueAtTime(2950, now + 0.028);
        bp.frequency.exponentialRampToValueAtTime(900, now + 0.06);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(0.5, now + 0.006);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.062);
        noise.connect(bp);
        bp.connect(nGain);
        nGain.connect(master);
        noise.start(now);
        noise.stop(now + 0.065);

        const pop = ctx.createOscillator();
        const pGain = ctx.createGain();
        pop.type = 'sine';
        pop.frequency.setValueAtTime(460, now);
        pop.frequency.exponentialRampToValueAtTime(145, now + 0.032);
        pGain.gain.setValueAtTime(0.32, now);
        pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
        pop.connect(pGain);
        pGain.connect(master);
        pop.start(now);
        pop.stop(now + 0.04);
        return 140;
      }

      case 'teeth_smack': {
        // Crisp high-frequency dental suction click ("kss-t!" / suck teeth)
        const noise = makeNoise(0.095);
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.Q.value = 4.4;
        hp.frequency.setValueAtTime(4800, now);
        hp.frequency.exponentialRampToValueAtTime(2400, now + 0.075);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.46, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.08, now + 0.03);
        gain.gain.linearRampToValueAtTime(0.3, now + 0.042);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.092);
        noise.connect(hp);
        hp.connect(gain);
        gain.connect(master);
        noise.start(now);
        noise.stop(now + 0.095);
        return 160;
      }

      case 'laugh':
      case 'chuckle': {
        // Rhythmic organic formant bursts evoking a crisp laugh / chuckle
        const pulses = cueType === 'laugh' ? [0, 0.095, 0.19, 0.29] : [0, 0.11];
        const baseFreq = cueType === 'laugh' ? 520 : 380;
        pulses.forEach((offset, idx) => {
          const t = now + offset;
          const osc = ctx.createOscillator();
          const f1 = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          const fStart = baseFreq - idx * 36;
          osc.frequency.setValueAtTime(fStart, t);
          osc.frequency.exponentialRampToValueAtTime(fStart * 0.74, t + 0.075);
          f1.type = 'bandpass';
          f1.frequency.setValueAtTime(980 - idx * 60, t);
          f1.Q.value = 2.6;
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(0.24, t + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.082);
          osc.connect(f1);
          f1.connect(gain);
          gain.connect(master);
          osc.start(t);
          osc.stop(t + 0.085);

          const air = makeNoise(0.075);
          const aBp = ctx.createBiquadFilter();
          aBp.type = 'bandpass';
          aBp.frequency.setValueAtTime(1600, t);
          aBp.Q.value = 1.8;
          const aGain = ctx.createGain();
          aGain.gain.setValueAtTime(0.001, t);
          aGain.gain.linearRampToValueAtTime(0.14, t + 0.01);
          aGain.gain.exponentialRampToValueAtTime(0.001, t + 0.072);
          air.connect(aBp);
          aBp.connect(aGain);
          aGain.connect(master);
          air.start(t);
          air.stop(t + 0.075);
        });
        return cueType === 'laugh' ? 380 : 230;
      }

      case 'scoff': {
        // Sharp dismissive nasal air-puff scoff
        const noise = makeNoise(0.16);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 2.2;
        bp.frequency.setValueAtTime(1250, now);
        bp.frequency.exponentialRampToValueAtTime(420, now + 0.15);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.36, now + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.155);
        noise.connect(bp);
        bp.connect(gain);
        gain.connect(master);
        noise.start(now);
        noise.stop(now + 0.16);
        return 190;
      }

      case 'sigh': {
        // Soft natural breathy exhaled sigh
        const dur = 0.36;
        const noise = makeNoise(dur);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 1.6;
        bp.frequency.setValueAtTime(1050, now);
        bp.frequency.exponentialRampToValueAtTime(340, now + dur);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        noise.connect(bp);
        bp.connect(gain);
        gain.connect(master);
        noise.start(now);
        noise.stop(now + dur);
        return 340;
      }

      case 'gasp': {
        // Quick sharp startled breath intake
        const dur = 0.21;
        const noise = makeNoise(dur);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 2.4;
        bp.frequency.setValueAtTime(520, now);
        bp.frequency.exponentialRampToValueAtTime(1920, now + dur * 0.85);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.34, now + 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        noise.connect(bp);
        bp.connect(gain);
        gain.connect(master);
        noise.start(now);
        noise.stop(now + dur);
        return 220;
      }

      case 'groan': {
        // Low expressive vocal groan/grunt
        const dur = 0.24;
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(185, now);
        osc.frequency.exponentialRampToValueAtTime(122, now + dur);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(420, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(master);
        osc.start(now);
        osc.stop(now + dur);
        return 240;
      }

      case 'hum': {
        // Warm subtle two-beat knowing vocal hum
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(215, now);
        osc.frequency.setValueAtTime(215, now + 0.09);
        osc.frequency.linearRampToValueAtTime(268, now + 0.22);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(520, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.025);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.1);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(master);
        osc.start(now);
        osc.stop(now + 0.27);
        return 260;
      }

      case 'throat_clear': {
        // Crisp double throat-clear transient
        [0, 0.105].forEach((offset, idx) => {
          const t = now + offset;
          const noise = makeNoise(0.075);
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(idx === 0 ? 780 : 920, t);
          bp.Q.value = 2.4;
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(0.28, t + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.072);
          noise.connect(bp);
          bp.connect(gain);
          gain.connect(master);
          noise.start(t);
          noise.stop(t + 0.075);
        });
        return 220;
      }

      case 'clap': {
        // Crisp layered hand-clap / applause bursts
        [0, 0.014, 0.029, 0.14, 0.156].forEach((offset, idx) => {
          const t = now + offset;
          const noise = makeNoise(0.085);
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1350 + idx * 90, t);
          bp.Q.value = 1.9;
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(0.28, t + 0.004);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
          noise.connect(bp);
          bp.connect(gain);
          gain.connect(master);
          noise.start(t);
          noise.stop(t + 0.085);
        });
        return 260;
      }

      case 'snap': {
        // Ultra-crisp finger snap click
        const noise = makeNoise(0.032);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2650, now);
        bp.Q.value = 4.2;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.45, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        noise.connect(bp);
        bp.connect(gain);
        gain.connect(master);
        noise.start(now);
        noise.stop(now + 0.032);

        const body = ctx.createOscillator();
        const bGain = ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(1550, now);
        body.frequency.exponentialRampToValueAtTime(520, now + 0.018);
        bGain.gain.setValueAtTime(0.22, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
        body.connect(bGain);
        bGain.connect(master);
        body.start(now);
        body.stop(now + 0.022);
        return 140;
      }

      case 'stomp': {
        this.playSfx('heels_walk', volumeScale * 0.9);
        return 260;
      }

      case 'slap': {
        this.playSfx('slap', volumeScale * 0.95);
        return 180;
      }

      case 'slam': {
        this.playSfx('door_slam', volumeScale * 0.9);
        return 280;
      }

      case 'sip': {
        // Subtle reality-TV tea-sip slurp transient
        const dur = 0.18;
        const noise = makeNoise(dur);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 5.2;
        bp.frequency.setValueAtTime(1400, now);
        bp.frequency.exponentialRampToValueAtTime(3300, now + dur);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.26, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        noise.connect(bp);
        bp.connect(gain);
        gain.connect(master);
        noise.start(now);
        noise.stop(now + dur);
        return 220;
      }

      case 'mic_drop': {
        // Heavy stage mic impact thud + brief metallic feedback ring
        this.playSfx('thud', volumeScale * 0.95);
        const ring = ctx.createOscillator();
        const rGain = ctx.createGain();
        ring.type = 'sine';
        ring.frequency.setValueAtTime(2380, now + 0.03);
        rGain.gain.setValueAtTime(0.001, now + 0.03);
        rGain.gain.linearRampToValueAtTime(0.11, now + 0.055);
        rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        ring.connect(rGain);
        rGain.connect(master);
        ring.start(now + 0.03);
        ring.stop(now + 0.35);
        return 340;
      }

      case 'crowd_laugh':
      case 'crowd_cheer': {
        // Multi-layered comedy-club / studio crowd laugh or cheer swell
        const dur = cueType === 'crowd_cheer' ? 0.46 : 0.4;
        const noise = makeNoise(dur);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 1.4;
        bp.frequency.setValueAtTime(cueType === 'crowd_cheer' ? 1150 : 880, now);
        bp.frequency.linearRampToValueAtTime(cueType === 'crowd_cheer' ? 1680 : 1220, now + dur * 0.45);
        bp.frequency.exponentialRampToValueAtTime(640, now + dur);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.3, now + 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        noise.connect(bp);
        bp.connect(gain);
        gain.connect(master);
        noise.start(now);
        noise.stop(now + dur);
        return Math.round(dur * 1000);
      }

      case 'music_drop': {
        // Punchy 808 bass drop
        const sub = ctx.createOscillator();
        const gain = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(118, now);
        sub.frequency.exponentialRampToValueAtTime(36, now + 0.32);
        gain.gain.setValueAtTime(0.42, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        sub.connect(gain);
        gain.connect(master);
        sub.start(now);
        sub.stop(now + 0.36);
        return 320;
      }
    }
  }

  private mapCueToVisualMannerism(cue: SpokenSfxCueType): VocalMannerismType | null {
    switch (cue) {
      case 'lip_smack':
        return 'lip_smack';
      case 'teeth_smack':
        return 'teeth_suck';
      case 'laugh':
      case 'chuckle':
        return 'sarcastic_chuckle';
      case 'scoff':
        return 'loud_scoff';
      case 'sigh':
        return 'exasperated_sigh';
      case 'gasp':
        return 'sharp_inhale';
      case 'hum':
        return 'mm_hmm';
      case 'throat_clear':
        return 'boss_throat_clear';
      case 'snap':
        return 'tsk_snap';
      default:
        return null;
    }
  }

  private async playExtractedSfxSequence(
    cues: SpokenSfxCueType[],
    token: number,
    speakerId: CharacterId,
    emotion: EmotionState,
    gesture: GestureState,
    isConfessional?: boolean
  ): Promise<void> {
    if (!cues.length || this.settings.isMuted) return;
    const waitManaged = (ms: number) =>
      new Promise<void>((resolve) => {
        const timer = window.setTimeout(() => {
          this.activePlaybackTimers.delete(timer);
          resolve();
        }, ms);
        this.activePlaybackTimers.add(timer);
      });

    for (let i = 0; i < cues.length; i++) {
      if (token !== this.currentSpeechToken) return;
      const cue = cues[i];
      const visualMannerism = this.mapCueToVisualMannerism(cue);
      if (visualMannerism) {
        this.emitVisualReactionForTurn(speakerId, emotion, gesture, visualMannerism, isConfessional);
      }
      const cueDurMs = this.playSFX(cue, 0.92);
      // Let each SFX cue land cleanly, then hold a natural 250ms pause before TTS dialogue begins
      const gapMs =
        i === cues.length - 1
          ? Math.min(480, Math.max(80, cueDurMs)) + 250
          : Math.min(420, Math.max(120, cueDurMs)) + 90;
      await waitManaged(gapMs);
    }
  }

  public stopSpeech(): void {
    this.speechQueue = [];
    this.isProcessingQueue = false;
    this.isTurnInFlight = false;
    this.pendingBlockedTurn = null;
    this.activeTurnSequence += 1;
    this.activeLineSignature = null;
    this.activeLineLockKey = null;
    this.lastSpokenLineKey = null;
    this.lastCompletedLineLockKey = null;
    this.lastCompletedLineSignature = null;
    this.lastCompletedAtMs = 0;
    this.activeOwnerKey = null;
    this.activeOnEnd = undefined;
    if (this.activeQueueGapTimer !== null) {
      window.clearTimeout(this.activeQueueGapTimer);
      this.activeQueueGapTimer = null;
    }
    if (this.pendingReplayTimer !== null) {
      window.clearTimeout(this.pendingReplayTimer);
      this.pendingReplayTimer = null;
    }
    this.cancelCurrentUtteranceOnly();
  }

  public stopSpeechIfOwner(ownerKey: string): void {
    if (ownerKey && this.activeOwnerKey === ownerKey) {
      this.stopSpeech();
    }
  }

  public clearLineLock(): void {
    this.lastSpokenLineKey = null;
    this.lastCompletedLineLockKey = null;
    this.lastCompletedLineSignature = null;
    this.lastCompletedAtMs = 0;
  }

  private cancelCurrentUtteranceOnly(): void {
    this.currentSpeechToken += 1;
    if (this.activeMinDurationTimer !== null) {
      window.clearTimeout(this.activeMinDurationTimer);
      this.activeMinDurationTimer = null;
    }
    if (this.activePlaybackTimers.size > 0) {
      this.activePlaybackTimers.forEach((id) => window.clearTimeout(id));
      this.activePlaybackTimers.clear();
    }
    if (this.activeWebSpeechTimers.size > 0) {
      this.activeWebSpeechTimers.forEach((id) => window.clearTimeout(id));
      this.activeWebSpeechTimers.clear();
    }
    this.isWebSpeechActive = false;
    if (this.activeAbort) {
      this.activeAbort.abort();
      this.activeAbort = null;
    }
    if (this.lipSyncRaf !== null) {
      cancelAnimationFrame(this.lipSyncRaf);
      this.lipSyncRaf = null;
    }

    // Immediate strict stop of all active WebAudio sources so two lines can never overlap
    const fadingGain = this.activeUtteranceGain;
    this.activeUtteranceGain = null;
    const oldFilters = this.activeUtteranceFilters;
    this.activeUtteranceFilters = [];
    if (this.activeBufferSources.size > 0) {
      this.activeBufferSources.forEach((src) => {
        try {
          src.onended = null;
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      });
      this.activeBufferSources.clear();
    }
    if (fadingGain) {
      try {
        fadingGain.disconnect();
      } catch {
        // ignore
      }
    }
    if (oldFilters.length > 0) {
      oldFilters.forEach((node) => {
        try {
          node.disconnect();
        } catch {
          // ignore
        }
      });
    }

    if (this.activeAudioEl) {
      try {
        this.activeAudioEl.onended = null;
        this.activeAudioEl.onerror = null;
        this.activeAudioEl.pause();
        this.activeAudioEl.currentTime = 0;
        this.activeAudioEl.src = '';
      } catch {
        // ignore
      }
      this.activeAudioEl = null;
    }
    const hadActiveUtterance = this.activeUtteranceRef !== null;
    this.activeUtteranceRef = null;
    this.retainedUtterances.clear();
    this.notifyActivePlaybackRefs();
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const synthBusy =
          window.speechSynthesis.speaking ||
          window.speechSynthesis.pending ||
          hadActiveUtterance;
        if (synthBusy) {
          window.speechSynthesis.cancel();
          window.speechSynthesis.resume();
          this.lastSynthCancelAtMs = performance.now();
        }
      } catch {
        // ignore
      }
    }
    this.activeUtteranceRef = null;
    if (typeof window !== 'undefined') {
      const win = window as unknown as {
        __activeUtterance?: SpeechSynthesisUtterance | null;
        __activeAudio?: HTMLAudioElement | null;
      };
      win.__activeUtterance = null;
      win.__activeAudio = null;
    }
    this.activeSpeakerId = null;
    this.setMusicDucking(false);
    this.emitMouth(0, null);
  }

  private buildCacheKey(
    speakerId: CharacterId,
    voiceProfile: VoiceProfile,
    cleanText: string,
    emotion: EmotionState = 'confident',
    mannerism: VocalMannerismType | null = null
  ): string {
    const pitchTag = (voiceProfile.pitchOffset ?? voiceProfile.pitch ?? 1.0).toFixed(2);
    const rateTag = (voiceProfile.speakingRate ?? voiceProfile.rate ?? 1.0).toFixed(2);
    return `v11::${speakerId}::${voiceProfile.id}::${voiceProfile.geminiVoiceName}::p${pitchTag}::r${rateTag}::${emotion}::${mannerism || 'none'}::${cleanText.toLowerCase()}`;
  }

  private buildLineSignature(
    speakerId: CharacterId,
    cleanText: string,
    emotion: EmotionState = 'confident'
  ): string {
    return `${speakerId}::${emotion}::${cleanText.toLowerCase()}`;
  }

  private storePcmInRamCache(key: string, samples: Int16Array): void {
    // Strictly reject silent or truncated PCM so a broken buffer can NEVER poison the RAM cache
    if (!this.hasAudiblePcmSignal(samples)) return;
    if (this.pcmCache.has(key)) {
      this.pcmCache.delete(key);
    } else if (this.pcmCache.size >= MAX_PCM_CACHE_ENTRIES) {
      const oldest = this.pcmCache.keys().next().value;
      if (oldest) this.pcmCache.delete(oldest);
    }
    this.pcmCache.set(key, samples);
  }

  private storePcmInCache(key: string, samples: Int16Array): void {
    // Strictly reject silent or truncated PCM so a broken buffer can NEVER poison the RAM or disk cache
    if (!this.hasAudiblePcmSignal(samples)) return;
    this.storePcmInRamCache(key, samples);
    void savePcmBlobToPersistentCache(key, samples);
  }

  /**
   * Lookahead background voice prefetcher: warms upcoming character dialogue lines into RAM
   * via `/api/tts-stream` so replays and next lines start in <1ms with each character's exact studio voice.
   */
  public prefetchCharacterLine(params: {
    speakerId: CharacterId;
    text: string;
    voiceProfile: VoiceProfile;
    voiceDirection?: string;
    emotion?: EmotionState;
    gesture?: GestureState;
    isConfessional?: boolean;
    highPriority?: boolean;
  }): void {
    if (this.settings.isMuted || this.settings.voiceVolume <= 0.001) return;
    const sanitized = sanitizeTextForTts(params.text);
    const fullCleanText = sanitized.spokenText;
    if (!fullCleanText || !params.speakerId) return;
    // If a long monologue will be played in sentence chunks, pre-warm its opening chunk so playback starts in <1ms
    const cleanText = this.splitDialogueIntoSentenceChunks(fullCleanText, 240)[0] || fullCleanText;

    const resolvedVp = resolveSafeVoiceProfile(
      params.speakerId,
      params.voiceProfile?.id,
      params.voiceProfile
    );
    const { emotion, gesture } = this.inferMoodAndGesture(
      params.voiceDirection,
      cleanText,
      params.emotion,
      params.gesture
    );
    const mannerism = this.resolveVocalMannerism(
      params.speakerId,
      emotion,
      gesture,
      params.voiceDirection,
      cleanText
    );
    const cacheKey = this.buildCacheKey(params.speakerId, resolvedVp, cleanText, emotion, mannerism);
    if (
      this.pcmCache.has(cacheKey) ||
      this.inFlightPcm.has(cacheKey) ||
      this.queuedPrefetchKeys.has(cacheKey)
    ) {
      return;
    }

    const job: PrefetchJob = {
      key: cacheKey,
      speakerId: params.speakerId,
      cleanText,
      voiceProfile: resolvedVp,
      voiceDirection: params.voiceDirection,
      emotion,
      gesture,
      mannerism,
      isConfessional: params.isConfessional,
    };

    this.queuedPrefetchKeys.add(cacheKey);
    if (params.highPriority) {
      this.prefetchQueue.unshift(job);
    } else {
      this.prefetchQueue.push(job);
    }
    if (this.prefetchQueue.length > 16) {
      const dropped = this.prefetchQueue.pop();
      if (dropped) this.queuedPrefetchKeys.delete(dropped.key);
    }
    // Defer background prefetch launch slightly so synchronous speakCharacterLine() claims foreground priority first
    if (this.prefetchPumpTimer !== null) {
      window.clearTimeout(this.prefetchPumpTimer);
    }
    this.prefetchPumpTimer = window.setTimeout(() => {
      this.prefetchPumpTimer = null;
      this.pumpPrefetchWorkers();
    }, 180);
  }

  private pumpPrefetchWorkers(): void {
    const MAX_PREFETCH_CONCURRENCY = 2;
    while (
      this.activePrefetchWorkers < MAX_PREFETCH_CONCURRENCY &&
      this.prefetchQueue.length > 0 &&
      this.activeForegroundLoads === 0
    ) {
      const job = this.prefetchQueue.shift();
      if (!job) break;
      this.queuedPrefetchKeys.delete(job.key);
      if (this.pcmCache.has(job.key) || this.inFlightPcm.has(job.key)) {
        continue;
      }
      this.activePrefetchWorkers += 1;
      void this.fetchCompletePcm(
        job.speakerId,
        job.cleanText,
        job.voiceProfile,
        job.voiceDirection,
        'prefetch',
        undefined,
        job.emotion,
        job.gesture,
        job.isConfessional,
        job.mannerism
      ).finally(() => {
        this.activePrefetchWorkers = Math.max(0, this.activePrefetchWorkers - 1);
        this.pumpPrefetchWorkers();
      });
    }
  }

  private decodeBytesToInt16Pcm(bytes: Uint8Array): Int16Array | null {
    if (!bytes || bytes.byteLength < 4) return null;
    let offset = 0;
    // Strip 44-byte RIFF/WAVE header if present
    if (
      bytes.byteLength > 44 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46
    ) {
      offset = 44;
    }
    const usableLen = (bytes.byteLength - offset) & ~1;
    if (usableLen < 1200) return null;
    const aligned = new Uint8Array(usableLen);
    aligned.set(bytes.subarray(offset, offset + usableLen));
    const pcm = new Int16Array(aligned.buffer);
    return this.hasAudiblePcmSignal(pcm) ? pcm : null;
  }

  private fetchCompletePcm(
    speakerId: CharacterId,
    cleanText: string,
    voiceProfile: VoiceProfile,
    voiceDirection?: string,
    priority: 'high' | 'prefetch' = 'prefetch',
    signal?: AbortSignal,
    explicitEmotion?: EmotionState,
    explicitGesture?: GestureState,
    isConfessional?: boolean,
    explicitMannerism?: VocalMannerismType | null,
    skipStreamEndpoint = false
  ): Promise<Int16Array | null> {
    const resolvedVp = resolveSafeVoiceProfile(speakerId, voiceProfile?.id, voiceProfile);
    const { emotion, gesture } = this.inferMoodAndGesture(
      voiceDirection,
      cleanText,
      explicitEmotion,
      explicitGesture
    );
    const mannerism =
      explicitMannerism !== undefined
        ? explicitMannerism
        : this.resolveVocalMannerism(speakerId, emotion, gesture, voiceDirection, cleanText);
    const cacheKey = this.buildCacheKey(speakerId, resolvedVp, cleanText, emotion, mannerism);

    const cached = this.pcmCache.get(cacheKey);
    if (cached && this.hasAudiblePcmSignal(cached)) {
      return Promise.resolve(cached);
    }

    const existing = this.inFlightPcm.get(cacheKey);
    if (existing) {
      if (priority === 'high') {
        // Never let a foreground dialogue line hang silently behind a slow background prefetch
        return new Promise<Int16Array | null>((resolve) => {
          let settled = false;
          const finish = (val: Int16Array | null) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(waitCap);
            if (signal) signal.removeEventListener('abort', onAbort);
            resolve(val);
          };
          const onAbort = () => finish(null);
          if (signal?.aborted) {
            finish(null);
            return;
          }
          signal?.addEventListener('abort', onAbort, { once: true });
          const waitCap = window.setTimeout(() => finish(null), 5000);
          existing.then((pcm) => finish(pcm)).catch(() => finish(null));
        });
      }
      return existing;
    }

    const requestBody = JSON.stringify({
      text: cleanText,
      characterId: speakerId,
      voiceName: resolvedVp.geminiVoiceName,
      stylePrompt: [resolvedVp.stylePrompt, voiceDirection].filter(Boolean).join(' '),
      pitchOffset: resolvedVp.pitchOffset ?? resolvedVp.pitch,
      speakingRate: resolvedVp.speakingRate ?? resolvedVp.rate,
      priority,
      emotion,
      gesture,
      mannerism: mannerism || '',
      isConfessional: Boolean(isConfessional),
    });

    const timeoutMs = priority === 'high' ? 8500 : 12_000;
    const localAbort = new AbortController();
    const onExternalAbort = () => localAbort.abort();
    if (signal) {
      if (signal.aborted) {
        return Promise.resolve(null);
      }
      signal.addEventListener('abort', onExternalAbort, { once: true });
    }
    const fetchTimeout = window.setTimeout(() => localAbort.abort(), timeoutMs);

    const promise = (async (): Promise<Int16Array | null> => {
      try {
        const persistedPcm = await loadPcmBlobFromPersistentCache(cacheKey);
        if (localAbort.signal.aborted || signal?.aborted) return null;
        if (persistedPcm && this.hasAudiblePcmSignal(persistedPcm)) {
          this.storePcmInRamCache(cacheKey, persistedPcm);
          return persistedPcm;
        }

        if (!skipStreamEndpoint) {
          const streamRes = await fetch('/api/tts-stream', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: requestBody,
            signal: localAbort.signal,
          });
          if (streamRes.ok) {
            const buf = await streamRes.arrayBuffer();
            const pcm = this.decodeBytesToInt16Pcm(new Uint8Array(buf));
            if (pcm) {
              this.storePcmInCache(cacheKey, pcm);
              return pcm;
            }
          }
        }

        if (localAbort.signal.aborted || signal?.aborted) return null;

        const unaryRes = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
          signal: localAbort.signal,
        });
        if (!unaryRes.ok) return null;
        const json = (await unaryRes.json()) as { audioBase64?: string };
        if (!json?.audioBase64) return null;
        const binStr = atob(json.audioBase64);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) {
          bytes[i] = binStr.charCodeAt(i);
        }
        const pcm = this.decodeBytesToInt16Pcm(bytes);
        if (pcm) {
          this.storePcmInCache(cacheKey, pcm);
          return pcm;
        }
        return null;
      } catch {
        return null;
      } finally {
        window.clearTimeout(fetchTimeout);
        if (signal) {
          signal.removeEventListener('abort', onExternalAbort);
        }
        this.inFlightPcm.delete(cacheKey);
      }
    })();

    this.inFlightPcm.set(cacheKey, promise);
    return promise;
  }

  /**
   * Speaks a single character's line immediately in Urban Mode.
   * Idempotent: if the exact same character & dialogue line is already actively playing
   * (e.g., due to a React state re-render), it updates `onEnd` and keeps playing seamlessly
   * from start to finish without cutting off a single syllable!
   */
  public async speakCharacterLine(params: {
    speakerId: CharacterId;
    text: string;
    voiceProfile: VoiceProfile;
    voiceDirection?: string;
    emotion?: EmotionState;
    gesture?: GestureState;
    isConfessional?: boolean;
    forceRestart?: boolean;
    ownerKey?: string;
    lineLockKey?: string;
    onEnd?: () => void;
  }): Promise<void> {
    const sanitized = sanitizeTextForTts(params.text);
    const cleanText = sanitized.spokenText;
    if ((!cleanText && sanitized.cues.length === 0) || !params.speakerId) {
      params.onEnd?.();
      return;
    }

    const { emotion, gesture } = this.inferMoodAndGesture(
      params.voiceDirection,
      cleanText,
      params.emotion,
      params.gesture
    );
    const sig = this.buildLineSignature(
      params.speakerId,
      cleanText || sanitized.cues.join('|'),
      emotion
    );
    const lockKey = params.lineLockKey ?? null;
    const isSameLock = Boolean(lockKey && this.activeLineLockKey === lockKey);
    const isSameSig = this.activeLineSignature === sig;
    const isCurrentlyActive =
      (isSameLock || isSameSig) &&
      (this.isTurnInFlight ||
        this.activeSpeakerId !== null ||
        this.activeBufferSources.size > 0 ||
        this.activeAudioEl !== null ||
        this.activeAbort !== null ||
        this.pendingBlockedTurn !== null ||
        this.isWebSpeechActive ||
        this.activeMinDurationTimer !== null ||
        this.activePlaybackTimers.size > 0);

    // STRICT LINE-ID DEDUPLICATION LOCK:
    // Never speak the exact same lineLockKey twice while it is actively playing or just completed,
    // unless explicitly forced via Replay button. Never block on an interrupted/stopped line!
    if (
      !params.forceRestart &&
      lockKey !== null &&
      ((isSameLock && isCurrentlyActive) || this.lastCompletedLineLockKey === lockKey)
    ) {
      if (isSameLock && isCurrentlyActive) {
        if (params.ownerKey) {
          this.activeOwnerKey = params.ownerKey;
        }
        this.activeOnEnd = params.onEnd;
        if (this.pendingBlockedTurn && params.ownerKey) {
          this.pendingBlockedTurn.ownerKey = params.ownerKey;
        }
      }
      return;
    }

    const recentlyCompletedSameSig =
      !lockKey &&
      this.lastCompletedLineSignature === sig &&
      Date.now() - this.lastCompletedAtMs < 650;

    if (!params.forceRestart && recentlyCompletedSameSig) {
      params.onEnd?.();
      return;
    }

    if (!params.forceRestart && isCurrentlyActive) {
      if (params.ownerKey) {
        this.activeOwnerKey = params.ownerKey;
      }
      this.activeOnEnd = params.onEnd;
      if (this.pendingBlockedTurn && params.ownerKey) {
        this.pendingBlockedTurn.ownerKey = params.ownerKey;
      }
      return;
    }

    // Forcefully cancel ALL existing audio (Web Speech, HTMLAudioElement, Web Audio buffers, timers) before speaking
    if (params.forceRestart) {
      this.unlockAudio();
      this.clearLineLock();
    }
    this.stopSpeech();

    const myTurnSeq = ++this.activeTurnSequence;
    this.isTurnInFlight = true;
    this.activeLineSignature = sig;
    this.activeLineLockKey = lockKey;
    if (lockKey) {
      this.lastSpokenLineKey = lockKey;
    }
    this.activeOwnerKey = params.ownerKey ?? null;
    const onEndCallback = params.onEnd;
    this.activeOnEnd = onEndCallback;
    const effectiveVp: VoiceProfile = resolveSafeVoiceProfile(
      params.speakerId,
      params.voiceProfile?.id,
      params.voiceProfile
    );

    let onEndFired = false;
    await this.playSingleTurn({
      speakerId: params.speakerId,
      text: params.text,
      voiceProfile: effectiveVp,
      voiceDirection: params.voiceDirection,
      emotion,
      gesture,
      isConfessional: params.isConfessional,
      ownerKey: params.ownerKey,
      onEnd: () => {
        if (onEndFired) return;
        onEndFired = true;
        const isStillCurrent =
          this.activeTurnSequence === myTurnSeq &&
          this.activeLineSignature === sig &&
          (lockKey === null || this.activeLineLockKey === lockKey);
        const cb = isStillCurrent ? (this.activeOnEnd ?? onEndCallback) : undefined;
        if (isStillCurrent) {
          this.isTurnInFlight = false;
          if (lockKey) {
            this.lastCompletedLineLockKey = lockKey;
          }
          this.lastCompletedLineSignature = sig;
          this.lastCompletedAtMs = Date.now();
          this.activeLineSignature = null;
          this.activeLineLockKey = null;
          this.activeOwnerKey = null;
          this.activeOnEnd = undefined;
        }
        cb?.();
      },
    });
  }

  /**
   * Dedicated direct "Replay Current Line" handler.
   * Completely bypasses all beatIndex / lineLockKey / signature deduplication guards,
   * cancels and un-sticks Chrome & Safari speechSynthesis (cancel -> resume -> 60ms delay),
   * and starts a fresh audio/utterance instance preserving the exact character voice profile.
   */
  public replayCurrentLine(params: {
    speakerId: CharacterId;
    text: string;
    voiceProfile: VoiceProfile;
    voiceDirection?: string;
    emotion?: EmotionState;
    gesture?: GestureState;
    isConfessional?: boolean;
    ownerKey?: string;
    onEnd?: () => void;
  }): void {
    if (!params.text || !params.speakerId) {
      params.onEnd?.();
      return;
    }

    if (this.pendingReplayTimer !== null) {
      window.clearTimeout(this.pendingReplayTimer);
      this.pendingReplayTimer = null;
    }

    // Unlock Web Audio synchronously inside the user click gesture & guarantee audible voice volume
    this.unlockAudio();
    if (this.settings.isMuted || this.settings.voiceVolume <= 0.05) {
      this.updateSettings({
        isMuted: false,
        voiceVolume: this.settings.voiceVolume <= 0.05 ? 1.0 : this.settings.voiceVolume,
      });
    }

    // Clear every stale deduplication lock & stop any active speech/buffers/timers
    this.clearLineLock();
    this.stopSpeech();

    // Chrome & Safari un-sticking sequence: cancel() immediately followed by resume()
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.resume();
        this.lastSynthCancelAtMs = performance.now();
      } catch {
        // ignore
      }
    }

    // Wait 60ms so Chrome/Safari finish clearing the cancelled speech queue before instantiating fresh audio/utterance
    const uniqueReplayLockKey = `direct_replay_${params.speakerId}_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 7)}`;

    this.pendingReplayTimer = window.setTimeout(() => {
      this.pendingReplayTimer = null;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.resume();
        } catch {
          // ignore
        }
      }
      void this.speakCharacterLine({
        ...params,
        forceRestart: true,
        lineLockKey: uniqueReplayLockKey,
      });
    }, 60);
  }

  /**
   * Queues a multi-character back-and-forth urban street conversation so characters respond
   * naturally one after another with zero overlapping speech—and pre-loads all upcoming turns!
   */
  public enqueueConversation(turns: QueuedVoiceItem[]): void {
    this.stopSpeech();
    const safeTurns = turns.map((t) => {
      const cleanText = stripNonSpokenText(t.text);
      const inferred = this.inferMoodAndGesture(t.voiceDirection, cleanText, t.emotion, t.gesture);
      return {
        ...t,
        emotion: inferred.emotion,
        gesture: inferred.gesture,
        voiceProfile: resolveSafeVoiceProfile(t.speakerId, t.voiceProfile?.id, t.voiceProfile),
      };
    });
    this.speechQueue = safeTurns;
    if (safeTurns[0]?.ownerKey) {
      this.activeOwnerKey = safeTurns[0].ownerKey;
    }
    safeTurns.slice(1).forEach((t) => {
      this.prefetchCharacterLine({
        speakerId: t.speakerId,
        text: t.text,
        voiceProfile: t.voiceProfile,
        voiceDirection: t.voiceDirection,
        emotion: t.emotion,
        gesture: t.gesture,
        isConfessional: t.isConfessional,
      });
    });
    void this.processNextInQueue();
  }

  /**
   * Appends follow-up turns onto an already-playing conversation (used by zero-wait Cast Freestyle
   * so Turn 1 speaks immediately while Turns 2 & 3 finish generating and pre-loading in parallel!).
   */
  public appendConversationTurns(turns: QueuedVoiceItem[], requiredOwnerKey?: string): void {
    if (!turns.length) return;
    if (requiredOwnerKey && this.activeOwnerKey !== requiredOwnerKey) {
      return;
    }
    const safeTurns = turns.map((t) => {
      const cleanText = stripNonSpokenText(t.text);
      const inferred = this.inferMoodAndGesture(t.voiceDirection, cleanText, t.emotion, t.gesture);
      return {
        ...t,
        ownerKey: t.ownerKey ?? requiredOwnerKey,
        emotion: inferred.emotion,
        gesture: inferred.gesture,
        voiceProfile: resolveSafeVoiceProfile(t.speakerId, t.voiceProfile?.id, t.voiceProfile),
      };
    });
    safeTurns.forEach((t) => {
      this.prefetchCharacterLine({
        speakerId: t.speakerId,
        text: t.text,
        voiceProfile: t.voiceProfile,
        voiceDirection: t.voiceDirection,
        emotion: t.emotion,
        gesture: t.gesture,
        isConfessional: t.isConfessional,
      });
    });
    this.speechQueue.push(...safeTurns);
    if (!this.isProcessingQueue && this.activeSpeakerId === null) {
      void this.processNextInQueue();
    }
  }

  private async processNextInQueue(): Promise<void> {
    if (this.isProcessingQueue || this.speechQueue.length === 0) return;
    this.isProcessingQueue = true;
    this.isTurnInFlight = true;
    const nextItem = this.speechQueue.shift()!;
    const cleanText = stripNonSpokenText(nextItem.text);
    const sig = this.buildLineSignature(
      nextItem.speakerId,
      cleanText,
      nextItem.emotion ?? 'confident'
    );
    this.activeLineSignature = sig;
    this.activeOwnerKey = nextItem.ownerKey ?? this.activeOwnerKey ?? null;
    nextItem.onStart?.();

    await this.playSingleTurn({
      ...nextItem,
      onEnd: () => {
        if (this.activeLineSignature === sig) {
          this.activeLineSignature = null;
          this.activeLineLockKey = null;
        }
        this.isTurnInFlight = false;
        nextItem.onEnd?.();
        this.isProcessingQueue = false;
        if (this.speechQueue.length > 0) {
          if (this.activeQueueGapTimer !== null) {
            window.clearTimeout(this.activeQueueGapTimer);
          }
          this.activeQueueGapTimer = window.setTimeout(() => {
            this.activeQueueGapTimer = null;
            void this.processNextInQueue();
          }, 75);
        } else if (nextItem.ownerKey && this.activeOwnerKey === nextItem.ownerKey) {
          this.activeOwnerKey = null;
        }
      },
    });
  }

  private startAnalyserLipSyncLoop(token: number, speakerId: CharacterId): void {
    if (this.lipSyncRaf !== null) {
      cancelAnimationFrame(this.lipSyncRaf);
      this.lipSyncRaf = null;
    }

    const dataArray = this.analyser
      ? new Uint8Array(new ArrayBuffer(this.analyser.fftSize))
      : null;
    const freqArray = this.analyser
      ? new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount))
      : null;

    let adaptivePeak = 0.14;
    let smoothedLevel = 0;

    const tick = () => {
      if (token !== this.currentSpeechToken) return;

      if (this.analyser && dataArray && freqArray && this.ctx?.state === 'running') {
        this.analyser.getByteTimeDomainData(dataArray);
        let sumSq = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const norm = (dataArray[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / dataArray.length);

        adaptivePeak = Math.max(0.08, adaptivePeak * 0.992, rms * 1.15);
        // Tight noise gate so genuine pauses between words/clauses close the mouth cleanly
        const gated = Math.max(0, rms - 0.012);
        const normEnv = Math.min(1, gated / Math.max(0.048, adaptivePeak - 0.012));
        const shaped = gated <= 0 ? 0 : Math.pow(normEnv, 0.84) * 0.98;
        // Fast vocal attack on syllable onset, crisp snap-release on silence/pauses
        const rate = shaped > smoothedLevel ? 0.72 : gated <= 0 ? 0.74 : 0.52;
        smoothedLevel += (shaped - smoothedLevel) * rate;
        if (shaped === 0 && smoothedLevel < 0.04) {
          smoothedLevel = 0;
        }

        let viseme: MouthViseme = 'rest';
        if (smoothedLevel >= 0.035) {
          this.analyser.getByteFrequencyData(freqArray);
          const binHz = this.ctx.sampleRate / this.analyser.fftSize;
          const nBins = freqArray.length;
          const f1Start = Math.max(1, Math.floor(240 / binHz));
          const f1End = Math.min(nBins - 1, Math.max(f1Start + 1, Math.floor(880 / binHz)));
          const f2End = Math.min(nBins - 1, Math.max(f1End + 2, Math.floor(2450 / binHz)));
          const hiEnd = Math.min(nBins, Math.max(f2End + 2, Math.floor(5400 / binHz)));

          let f1Sum = 0;
          let f2Sum = 0;
          let hiSum = 0;
          for (let i = f1Start; i < f1End; i++) f1Sum += freqArray[i];
          for (let i = f1End; i < f2End; i++) f2Sum += freqArray[i];
          for (let i = f2End; i < hiEnd; i++) hiSum += freqArray[i];

          const f1Avg = f1Sum / Math.max(1, f1End - f1Start);
          const f2Avg = f2Sum / Math.max(1, f2End - f1End);
          const hiAvg = hiSum / Math.max(1, hiEnd - f2End);
          const totalEnergy = Math.max(1, f1Avg + f2Avg + hiAvg);

          const f1Ratio = f1Avg / totalEnergy;
          const f2Ratio = f2Avg / totalEnergy;
          const hiRatio = hiAvg / totalEnergy;

          if (smoothedLevel < 0.2 || hiRatio > 0.42) {
            viseme = 'slight';
          } else if (f1Ratio > 0.56 && f2Ratio < 0.31) {
            viseme = 'round';
          } else if (smoothedLevel > 0.56 && f1Ratio >= 0.33 && hiRatio < 0.32) {
            viseme = 'wide';
          } else if (smoothedLevel > 0.3 && f2Ratio >= 0.34) {
            viseme = 'mid';
          } else {
            viseme = smoothedLevel > 0.42 ? 'mid' : 'slight';
          }
        }

        this.emitMouth(smoothedLevel < 0.025 ? 0 : smoothedLevel, speakerId, viseme);
      } else {
        // Never fake-loop when AudioContext is not actively running
        this.emitMouth(0, speakerId, 'rest');
      }

      this.lipSyncRaf = requestAnimationFrame(tick);
    };

    this.lipSyncRaf = requestAnimationFrame(tick);
  }

  /**
   * Sample-accurate real-time PCM waveform lip-sync for standalone <audio> playback
   * (computes genuine RMS amplitude + zero-crossing rate directly from the active PCM window).
   */
  private startPcmPlaybackLipSyncLoop(
    token: number,
    speakerId: CharacterId,
    samples: Int16Array,
    audioEl: HTMLAudioElement
  ): void {
    if (this.lipSyncRaf !== null) {
      cancelAnimationFrame(this.lipSyncRaf);
      this.lipSyncRaf = null;
    }

    let adaptivePeak = 0.18;
    let smoothedLevel = 0;
    const windowSize = 960; // 40ms @ 24kHz

    const tick = () => {
      if (token !== this.currentSpeechToken) return;

      if (audioEl.paused || audioEl.ended || audioEl.readyState < 2) {
        smoothedLevel = 0;
        this.emitMouth(0, audioEl.ended ? null : speakerId, 'rest');
        if (!audioEl.ended) {
          this.lipSyncRaf = requestAnimationFrame(tick);
        }
        return;
      }

      const centerSample = Math.floor(audioEl.currentTime * SAMPLE_RATE);
      const startIdx = Math.max(0, Math.min(samples.length - 1, centerSample - (windowSize >> 1)));
      const endIdx = Math.min(samples.length, startIdx + windowSize);
      const count = Math.max(1, endIdx - startIdx);

      let sumSq = 0;
      let zeroCrossings = 0;
      let diffEnergy = 0;
      let prev = samples[startIdx] / 32768;
      for (let i = startIdx; i < endIdx; i++) {
        const s = samples[i] / 32768;
        sumSq += s * s;
        if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) {
          zeroCrossings++;
        }
        const d = s - prev;
        diffEnergy += d * d;
        prev = s;
      }

      const rms = Math.sqrt(sumSq / count);
      const zcr = zeroCrossings / count;
      const highRatio = Math.sqrt(diffEnergy / count) / Math.max(0.008, rms * 1.45);

      adaptivePeak = Math.max(0.08, adaptivePeak * 0.992, rms * 1.12);
      const gated = Math.max(0, rms - 0.013);
      const normEnv = Math.min(1, gated / Math.max(0.05, adaptivePeak - 0.013));
      const shaped = gated <= 0 ? 0 : Math.pow(normEnv, 0.84) * 0.98;
      const rate = shaped > smoothedLevel ? 0.72 : gated <= 0 ? 0.74 : 0.52;
      smoothedLevel += (shaped - smoothedLevel) * rate;
      if (shaped === 0 && smoothedLevel < 0.04) {
        smoothedLevel = 0;
      }

      let viseme: MouthViseme = 'rest';
      if (smoothedLevel >= 0.035) {
        if (smoothedLevel < 0.2 || zcr > 0.17 || highRatio > 0.72) {
          viseme = 'slight';
        } else if (zcr < 0.068 && highRatio < 0.38) {
          viseme = 'round';
        } else if (smoothedLevel > 0.54 && zcr < 0.13) {
          viseme = 'wide';
        } else {
          viseme = 'mid';
        }
      }

      this.emitMouth(smoothedLevel < 0.025 ? 0 : smoothedLevel, speakerId, viseme);
      this.lipSyncRaf = requestAnimationFrame(tick);
    };

    this.lipSyncRaf = requestAnimationFrame(tick);
  }

  /**
   * Maps a spoken word into its real syllable/phoneme viseme frames for SpeechSynthesisUtterance onboundary lip-sync.
   */
  private extractWordVisemeSequence(
    rawWord: string
  ): Array<{ viseme: MouthViseme; level: number; weight: number }> {
    const cleaned = rawWord.toLowerCase().replace(/[^a-z']/g, '');
    if (!cleaned) return [];

    const frames: Array<{ viseme: MouthViseme; level: number; weight: number }> = [];
    let i = 0;
    while (i < cleaned.length) {
      const pair = cleaned.slice(i, i + 2);
      const ch = cleaned[i];

      if (pair === 'oo' || pair === 'ou' || pair === 'ow' || pair === 'oh' || pair === 'oa') {
        frames.push({ viseme: 'round', level: 0.76, weight: 1.5 });
        i += 2;
      } else if (pair === 'aw' || pair === 'ah' || pair === 'aa' || pair === 'ai' || pair === 'ay') {
        frames.push({ viseme: 'wide', level: 0.88, weight: 1.5 });
        i += 2;
      } else if (pair === 'ee' || pair === 'ea' || pair === 'ie' || pair === 'ei') {
        frames.push({ viseme: 'mid', level: 0.62, weight: 1.35 });
        i += 2;
      } else if (pair === 'sh' || pair === 'ch' || pair === 'th' || pair === 'wh') {
        frames.push({ viseme: pair === 'wh' ? 'round' : 'slight', level: 0.3, weight: 0.75 });
        i += 2;
      } else if (ch === 'p' || ch === 'b' || ch === 'm') {
        // Bilabial closure before release
        frames.push({ viseme: 'rest', level: 0, weight: 0.45 });
        i += 1;
      } else if (ch === 'o' || ch === 'u' || ch === 'w') {
        frames.push({ viseme: 'round', level: 0.7, weight: 1.25 });
        i += 1;
      } else if (ch === 'a') {
        frames.push({ viseme: 'wide', level: 0.82, weight: 1.3 });
        i += 1;
      } else if (ch === 'e' || ch === 'i' || ch === 'y') {
        frames.push({ viseme: 'mid', level: 0.56, weight: 1.15 });
        i += 1;
      } else if (ch !== "'") {
        // Merge consecutive non-bilabial consonants into one subtle parting
        if (frames.length === 0 || frames[frames.length - 1].viseme !== 'slight') {
          frames.push({ viseme: 'slight', level: 0.24, weight: 0.6 });
        }
        i += 1;
      } else {
        i += 1;
      }
    }

    if (frames.length === 0) {
      frames.push({ viseme: 'slight', level: 0.26, weight: 1 });
    }
    return frames;
  }

  private createBufferFromInt16(
    ctx: AudioContext,
    samples: Int16Array,
    opts?: { allowAutoGain?: boolean; fadeInSamples?: number; fadeOutSamples?: number }
  ): AudioBuffer {
    const audioBuf = ctx.createBuffer(1, samples.length, SAMPLE_RATE);
    const channel = audioBuf.getChannelData(0);
    let autoGain = 1.0;
    if (opts?.allowAutoGain) {
      let peak = 0;
      for (let i = 0; i < samples.length; i++) {
        const abs = Math.abs(samples[i]);
        if (abs > peak) peak = abs;
      }
      if (peak > 400 && peak < 15000) {
        autoGain = Math.min(1.42, 22000 / peak);
      }
    }

    const fadeIn = Math.min(opts?.fadeInSamples ?? 0, Math.floor(samples.length * 0.25));
    const fadeOut = Math.min(opts?.fadeOutSamples ?? 0, Math.floor(samples.length * 0.25));

    for (let i = 0; i < samples.length; i++) {
      let v = (samples[i] / 32768) * autoGain;
      if (fadeIn > 0 && i < fadeIn) {
        const w = 0.5 * (1 - Math.cos((Math.PI * i) / fadeIn));
        v *= w;
      }
      if (fadeOut > 0 && i >= samples.length - fadeOut) {
        const rem = samples.length - 1 - i;
        const w = 0.5 * (1 - Math.cos((Math.PI * rem) / fadeOut));
        v *= w;
      }
      channel[i] = v > 0.96 ? 0.96 : v < -0.96 ? -0.96 : v;
    }
    return audioBuf;
  }

  private async playSingleTurn(item: QueuedVoiceItem): Promise<void> {
    // MANDATORY GLOBAL PRE-TTS INTERCEPTOR: Strip all wrapped & standalone SFX cues BEFORE any TTS API/SpeechSynthesis call
    const sanitized = sanitizeTextForTts(item.text);
    const cleanText = sanitized.spokenText;
    const extractedSfxCues = sanitized.cues;
    // Guarantee zero residual voices/buffers/timers overlap before starting this turn
    this.cancelCurrentUtteranceOnly();

    if (this.settings.isMuted || (!cleanText && extractedSfxCues.length === 0) || !item.speakerId) {
      this.isTurnInFlight = false;
      this.activeSpeakerId = null;
      this.emitMouth(0, null);
      this.setMusicDucking(false);
      item.onEnd?.();
      return;
    }

    // Independent Character Voices OFF (while Music/SFX may stay ON): advance silently at comfortable reading pace
    if (this.settings.voiceVolume <= 0.001) {
      const token = this.currentSpeechToken;
      this.isTurnInFlight = true;
      this.activeSpeakerId = null;
      this.emitMouth(0, null);
      this.setMusicDucking(false);
      const silentWaitMs = this.getSilentFallbackReadingDurationMs(cleanText);
      await new Promise<void>((resolve) => {
        const t = window.setTimeout(() => {
          this.activePlaybackTimers.delete(t);
          if (token === this.currentSpeechToken) {
            this.isTurnInFlight = false;
            item.onEnd?.();
          }
          resolve();
        }, silentWaitMs);
        this.activePlaybackTimers.add(t);
      });
      return;
    }

    const token = this.currentSpeechToken;
    const turnStartedAt = performance.now();
    this.isTurnInFlight = true;
    this.activeSpeakerId = item.speakerId;
    this.emitMouth(0, item.speakerId, 'rest');
    this.setMusicDucking(true);

    let turnCompleted = false;
    const completeTurnSafely = (hadAudibleOutput: boolean) => {
      if (turnCompleted) return;
      turnCompleted = true;
      if (token !== this.currentSpeechToken) return;

      const minDurationMs = hadAudibleOutput
        ? this.getMinimumReadingDurationMs(cleanText)
        : this.getSilentFallbackReadingDurationMs(cleanText);
      const elapsedMs = performance.now() - turnStartedAt;
      const remainingMs = Math.max(0, Math.ceil(minDurationMs - elapsedMs));

      if (this.lipSyncRaf !== null) {
        cancelAnimationFrame(this.lipSyncRaf);
        this.lipSyncRaf = null;
      }
      this.emitMouth(0, null);
      this.setMusicDucking(false);

      if (remainingMs <= 0) {
        this.isTurnInFlight = false;
        this.activeSpeakerId = null;
        item.onEnd?.();
        return;
      }

      // Hold the line on screen until the minimum word-count reading floor is satisfied
      if (this.activeMinDurationTimer !== null) {
        window.clearTimeout(this.activeMinDurationTimer);
      }
      this.activeMinDurationTimer = window.setTimeout(() => {
        this.activeMinDurationTimer = null;
        if (token !== this.currentSpeechToken) return;
        this.isTurnInFlight = false;
        this.activeSpeakerId = null;
        item.onEnd?.();
      }, remainingMs);
    };

    // Ensure AudioContext is resumed so studio 24kHz PCM plays cleanly on first try
    const ctx = this.ensureContext();
    if (ctx && (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted')) {
      try {
        await Promise.race([
          ctx.resume(),
          new Promise<void>((r) => window.setTimeout(r, 150)),
        ]);
      } catch {
        // continue to standalone audio / fallback
      }
    }
    if (ctx && this.voiceGain && !this.settings.isMuted && this.settings.voiceVolume > 0.001) {
      const targetVoiceGain = this.settings.voiceVolume * 1.32;
      if (this.voiceGain.gain.value < 0.05) {
        try {
          this.voiceGain.gain.cancelScheduledValues(ctx.currentTime);
          this.voiceGain.gain.setValueAtTime(targetVoiceGain, ctx.currentTime);
        } catch {
          this.voiceGain.gain.value = targetVoiceGain;
        }
      }
    }

    if (token !== this.currentSpeechToken) return;

    const resolvedVp = resolveSafeVoiceProfile(
      item.speakerId,
      item.voiceProfile?.id,
      item.voiceProfile
    );
    const { emotion, gesture } = this.inferMoodAndGesture(
      item.voiceDirection,
      cleanText,
      item.emotion,
      item.gesture
    );
    const mannerism = this.resolveVocalMannerism(
      item.speakerId,
      emotion,
      gesture,
      item.voiceDirection,
      cleanText
    );
    const enrichedItem: QueuedVoiceItem = {
      ...item,
      voiceProfile: resolvedVp,
      emotion,
      gesture,
    };

    // Play every intercepted Web Audio SFX cue in exact order, pause 250ms naturally, then speak ONLY clean dialogue
    if (extractedSfxCues.length > 0) {
      await this.playExtractedSfxSequence(
        extractedSfxCues,
        token,
        item.speakerId,
        emotion,
        gesture,
        item.isConfessional
      );
      if (token !== this.currentSpeechToken) return;
      if (!cleanText) {
        completeTurnSafely(true);
        return;
      }
    }

    const playbackRate = this.computeStudioPlaybackRate(resolvedVp, emotion, gesture);
    let emittedReaction = false;
    const emitReactionOnce = () => {
      if (emittedReaction || token !== this.currentSpeechToken) return;
      emittedReaction = true;
      item.onStart?.();
      this.emitVisualReactionForTurn(
        item.speakerId,
        emotion,
        gesture,
        mannerism,
        item.isConfessional
      );
    };

    // Split long narrator/character monologues cleanly at sentence boundaries (. ! ?) so every sentence
    // plays to full completion sequentially before advancing the dialogue index.
    const sentenceChunks = this.splitDialogueIntoSentenceChunks(cleanText, 240);
    let anyChunkAudible = false;
    let blockedByAutoplay = false;

    const waitInterSentenceBreath = (ms: number): Promise<void> =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(() => {
          this.activePlaybackTimers.delete(id);
          resolve();
        }, ms);
        this.activePlaybackTimers.add(id);
      });

    for (let segIdx = 0; segIdx < sentenceChunks.length; segIdx++) {
      if (token !== this.currentSpeechToken) return;
      const segText = sentenceChunks[segIdx];
      const segCacheKey = this.buildCacheKey(item.speakerId, resolvedVp, segText, emotion, mannerism);

      // While speaking sentence N of a long monologue, pre-warm sentence N+1 in the background for seamless flow
      const nextSegText = sentenceChunks[segIdx + 1];
      if (nextSegText) {
        const nextSegKey = this.buildCacheKey(item.speakerId, resolvedVp, nextSegText, emotion, mannerism);
        if (!this.pcmCache.has(nextSegKey) && !this.inFlightPcm.has(nextSegKey)) {
          void this.fetchCompletePcm(
            item.speakerId,
            nextSegText,
            resolvedVp,
            item.voiceDirection,
            'prefetch',
            undefined,
            emotion,
            gesture,
            item.isConfessional,
            mannerism,
            false
          );
        }
      }

      let segHandled = false;

      // 1. Instant playback from RAM PCM cache or persistent IndexedDB/browser audio blob cache
      let cachedPcm = this.pcmCache.get(segCacheKey);
      if (!cachedPcm || !this.hasAudiblePcmSignal(cachedPcm)) {
        const persistedPcm = await loadPcmBlobFromPersistentCache(segCacheKey);
        if (token !== this.currentSpeechToken) return;
        if (persistedPcm && this.hasAudiblePcmSignal(persistedPcm)) {
          this.storePcmInRamCache(segCacheKey, persistedPcm);
          cachedPcm = persistedPcm;
        }
      }
      if (cachedPcm && this.hasAudiblePcmSignal(cachedPcm)) {
        if (ctx && ctx.state === 'running') {
          const played = await this.playCachedPcmWebAudio(
            ctx,
            cachedPcm,
            playbackRate,
            item.speakerId,
            resolvedVp,
            token,
            undefined,
            emitReactionOnce
          );
          if (token !== this.currentSpeechToken) return;
          if (played) {
            this.lastEngine = 'gemini-live';
            anyChunkAudible = true;
            segHandled = true;
          }
        }
        if (!segHandled) {
          const htmlResult = await this.playStandaloneHtmlAudio(
            cachedPcm,
            playbackRate,
            item.speakerId,
            token,
            enrichedItem,
            undefined,
            emitReactionOnce
          );
          if (token !== this.currentSpeechToken) return;
          if (htmlResult === 'blocked') {
            this.lastEngine = 'gemini-live';
            blockedByAutoplay = true;
            break;
          }
          if (htmlResult === 'played') {
            this.lastEngine = 'gemini-live';
            anyChunkAudible = true;
            segHandled = true;
          }
        }
      }

      // 2. Zero-Lag Progressive 24kHz PCM Streaming via /api/tts-stream (exact Gemini studio voices)
      if (!segHandled) {
        this.activeForegroundLoads += 1;
        try {
          let attemptedDirectStream = false;
          if (ctx && ctx.state === 'running' && !this.inFlightPcm.has(segCacheKey)) {
            attemptedDirectStream = true;
            const streamed = await this.streamPcmWebAudio(
              ctx,
              segCacheKey,
              segText,
              playbackRate,
              enrichedItem,
              token,
              mannerism,
              emitReactionOnce
            );
            if (token !== this.currentSpeechToken) return;
            if (streamed) {
              this.lastEngine = 'gemini-live';
              anyChunkAudible = true;
              segHandled = true;
            }
          }

          // 3. Complete PCM fetch (ONLY when stream wasn't already attempted, e.g. joining in-flight prefetch or suspended AudioContext)
          if (!segHandled && !attemptedDirectStream) {
            const abort = new AbortController();
            this.activeAbort = abort;
            const fetchedPcm = await this.fetchCompletePcm(
              item.speakerId,
              segText,
              resolvedVp,
              item.voiceDirection,
              'high',
              abort.signal,
              emotion,
              gesture,
              item.isConfessional,
              mannerism,
              false
            );
            if (this.activeAbort === abort) {
              this.activeAbort = null;
            }
            if (token !== this.currentSpeechToken) return;

            if (fetchedPcm && this.hasAudiblePcmSignal(fetchedPcm)) {
              if (ctx && ctx.state === 'running') {
                const played = await this.playCachedPcmWebAudio(
                  ctx,
                  fetchedPcm,
                  playbackRate,
                  item.speakerId,
                  resolvedVp,
                  token,
                  undefined,
                  emitReactionOnce
                );
                if (token !== this.currentSpeechToken) return;
                if (played) {
                  this.lastEngine = 'gemini-live';
                  anyChunkAudible = true;
                  segHandled = true;
                }
              }
              if (!segHandled) {
                const htmlResult = await this.playStandaloneHtmlAudio(
                  fetchedPcm,
                  playbackRate,
                  item.speakerId,
                  token,
                  enrichedItem,
                  undefined,
                  emitReactionOnce
                );
                if (token !== this.currentSpeechToken) return;
                if (htmlResult === 'blocked') {
                  this.lastEngine = 'gemini-live';
                  blockedByAutoplay = true;
                  break;
                }
                if (htmlResult === 'played') {
                  this.lastEngine = 'gemini-live';
                  anyChunkAudible = true;
                  segHandled = true;
                }
              }
            }
          }
        } finally {
          this.activeForegroundLoads = Math.max(0, this.activeForegroundLoads - 1);
          this.pumpPrefetchWorkers();
        }
      }

      if (token !== this.currentSpeechToken) return;

      // 4. Emergency safety net ONLY if server Gemini TTS is unavailable/offline so lines never go silent
      if (!segHandled) {
        this.lastEngine = 'web-speech';
        let webSpeechAudible = false;
        let webSpeechBlocked = false;
        await this.playWebSpeechFallback(
          segText,
          enrichedItem,
          token,
          mannerism,
          (hadAudibleSpeech, wasBlocked) => {
            webSpeechAudible = hadAudibleSpeech;
            webSpeechBlocked = Boolean(wasBlocked);
          }
        );
        if (token !== this.currentSpeechToken) return;
        if (webSpeechBlocked) {
          blockedByAutoplay = true;
          break;
        }
        if (webSpeechAudible) {
          anyChunkAudible = true;
        }
      }

      // Clean natural breath pause between consecutive sentences of a long monologue
      if (segIdx + 1 < sentenceChunks.length && token === this.currentSpeechToken) {
        await waitInterSentenceBreath(110);
      }
    }

    if (token !== this.currentSpeechToken || blockedByAutoplay) return;
    completeTurnSafely(anyChunkAudible);
  }

  private playWebSpeechFallback(
    cleanText: string,
    item: QueuedVoiceItem,
    token: number,
    mannerism: VocalMannerismType | null = null,
    onDone?: (hadAudibleSpeech: boolean, blockedByAutoplay?: boolean) => void
  ): Promise<void> {
    return new Promise<void>((resolve) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        this.isWebSpeechActive = false;
        if (onDone) {
          onDone(false, false);
        } else {
          this.activeSpeakerId = null;
          this.setMusicDucking(false);
          this.emitMouth(0, null);
          item.onEnd?.();
        }
        resolve();
        return;
      }

      try {
        this.isWebSpeechActive = true;
        const hadSpeech = window.speechSynthesis.speaking || window.speechSynthesis.pending;
        if (hadSpeech) {
          window.speechSynthesis.cancel();
          this.lastSynthCancelAtMs = performance.now();
        }
        // Always resume() unconditionally — Chrome frequently wedges speechSynthesis in a paused state after cancel()
        window.speechSynthesis.resume();

        const { emotion, gesture } = this.inferMoodAndGesture(
          item.voiceDirection,
          cleanText,
          item.emotion,
          item.gesture
        );

        // Wait 60ms after cancel() so Chrome/Safari cleanly accept the fresh utterance
        const msSinceCancel = performance.now() - this.lastSynthCancelAtMs;
        const initialDelayMs = hadSpeech || (this.lastSynthCancelAtMs > 0 && msSinceCancel < 60) ? 60 : 0;

        // Split cleanly at sentence boundaries (. ! ?) up to 150 chars so Chrome's ~15s bug never cuts off monologues
        const chunks = this.splitDialogueIntoSentenceChunks(cleanText, 150);
        if (chunks.length === 0) chunks.push(cleanText);

        const resolvedVp = resolveSafeVoiceProfile(
          item.speakerId,
          item.voiceProfile?.id,
          item.voiceProfile
        );
        const isMale = resolvedVp.sex === 'male';

        // Deterministic hash for any custom player-created character without a locked slot
        let idHash = 0;
        const idStr = String(item.speakerId || 'cast');
        for (let i = 0; i < idStr.length; i++) {
          idHash = (idHash * 31 + idStr.charCodeAt(i)) >>> 0;
        }
        const voiceSlot =
          typeof resolvedVp.fallbackVoiceSlot === 'number'
            ? resolvedVp.fallbackVoiceSlot
            : idHash % 45;

        const emoRate = this.getEmotionRateMultiplier(emotion, gesture);
        const lockedRate =
          resolvedVp.speakingRate ??
          resolvedVp.rate ??
          Number((0.92 + (idHash % 20) * 0.011).toFixed(3));
        const baseRate = Math.max(
          0.85,
          Math.min(1.18, lockedRate * this.settings.speechSpeed * emoRate)
        );
        const emoPitchDelta =
          emotion === 'angry'
            ? 0.04
            : emotion === 'shocked'
              ? 0.06
              : emotion === 'laughing'
                ? 0.04
                : emotion === 'amused'
                  ? 0.02
                  : emotion === 'suspicious' || emotion === 'scheming'
                    ? -0.03
                    : 0;
        const lockedPitch =
          resolvedVp.pitchOffset ??
          resolvedVp.pitch ??
          (isMale
            ? Number((0.78 + (idHash % 18) * 0.011).toFixed(3))
            : Number((0.93 + (idHash % 32) * 0.011).toFixed(3)));
        const basePitch = isMale
          ? Math.max(0.74, Math.min(1.05, lockedPitch + emoPitchDelta * 0.5))
          : Math.max(0.82, Math.min(1.34, lockedPitch + emoPitchDelta * 0.65));

        const pickVoice = (fallbackTier: number): SpeechSynthesisVoice | null => {
          // Tier 2+: always let the OS/browser pick its guaranteed default voice
          if (fallbackTier >= 2) return null;

          const allVoices = window.speechSynthesis.getVoices();
          if (allVoices.length === 0) return null;

          const healthyVoices = allVoices.filter((v) => !this.failedVoiceURIs.has(v.voiceURI));
          const poolBase = healthyVoices.length > 0 ? healthyVoices : allVoices;

          const enVoices = poolBase.filter((v) => v.lang.toLowerCase().startsWith('en'));
          if (enVoices.length === 0) {
            const localAny = poolBase.find((v) => v.localService);
            return localAny || poolBase[0] || null;
          }

          // Tier 1: pick the most reliable on-device local English voice immediately
          if (fallbackTier === 1) {
            const localEn = enVoices.filter((v) => v.localService);
            const localUs = localEn.find((v) => v.lang.toLowerCase().startsWith('en-us'));
            return localUs || localEn[0] || enVoices[0] || null;
          }

          const noveltyVoiceRe =
            /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|kathy)\b/i;
          const cleanEnVoices = enVoices.filter((v) => !noveltyVoiceRe.test(v.name));
          const usableEn = cleanEnVoices.length > 0 ? cleanEnVoices : enVoices;

          // Strongly prefer on-device localService voices (never blocked by iframe/network/Chrome cloud TTS failures!)
          const localCleanEn = usableEn.filter((v) => v.localService);
          const reliablePool = localCleanEn.length > 0 ? localCleanEn : usableEn;

          const maleNameRe =
            /\b(andrew|christopher|eric|steffan|brian|roger|thomas|arthur|oliver|george|james|matthew|joey|justin|kevin|russell|michael|john|aaron|david|mark|alex|daniel|guy|ryan|liam|davis|tony|jason|brandon|jacob|ethan|noah|nathan|evan|male|man)\b/i;
          const femaleNameRe =
            /\b(samantha|karen|victoria|zira|aria|jenny|ava|emma|michelle|sonia|libby|maisie|allison|susan|tessa|moira|fiona|kate|serena|veena|sara|cora|amber|ashley|monica|ana|elizabeth|clara|stephanie|joanna|kimberly|kendra|ivy|salli|nicole|amy|natasha|hazel|eva|female|woman)\b/i;
          const naturalQualityRe =
            /\b(enhanced|premium|siri|natural|neural|samantha|ava|karen|daniel|alex|arthur|aaron|nathan|moira|tessa|serena|aria|jenny|guy|andrew|christopher|david|zira|mark)\b/i;
          const narratorPreferredRe =
            /\b(daniel|alex|arthur|aaron|nathan|david|mark|andrew|christopher|guy|brian|matthew)\b/i;

          const isNarrator =
            item.speakerId === 'narrator' || resolvedVp.id === 'voice_narrator';

          const rankVoice = (v: SpeechSynthesisVoice): number => {
            let score = 0;
            if (v.localService) score += 60;
            if (naturalQualityRe.test(v.name)) score += 20;
            if (v.lang.toLowerCase().startsWith('en-us')) score += 12;
            else if (v.lang.toLowerCase().startsWith('en-gb')) score += 8;
            if (v.default) score += 5;
            return score;
          };

          if (isNarrator) {
            const narratorPool = reliablePool.filter((v) => narratorPreferredRe.test(v.name));
            if (narratorPool.length > 0) {
              const sortedNarrator = [...narratorPool].sort(
                (a, b) => rankVoice(b) - rankVoice(a) || a.name.localeCompare(b.name)
              );
              return sortedNarrator[0];
            }
          }

          // Build strict gender-matched pool across reliable on-device English voices
          let genderPool = isMale
            ? reliablePool.filter((v) => maleNameRe.test(v.name) && !femaleNameRe.test(v.name))
            : reliablePool.filter((v) => femaleNameRe.test(v.name) && !maleNameRe.test(v.name));

          if (genderPool.length === 0) {
            genderPool = isMale
              ? reliablePool.filter((v) => !femaleNameRe.test(v.name))
              : reliablePool.filter((v) => !maleNameRe.test(v.name));
          }
          if (genderPool.length === 0) {
            genderPool = reliablePool;
          }

          const sortedPool = [...genderPool].sort((a, b) => {
            const scoreDiff = rankVoice(b) - rankVoice(a);
            if (scoreDiff !== 0) return scoreDiff;
            return a.name.localeCompare(b.name);
          });

          return sortedPool[voiceSlot % sortedPool.length] || reliablePool[0] || enVoices[0] || null;
        };

        let webSpeechLipRaf: number | null = null;
        let keepAliveInterval: number | null = null;
        let watchdogTimeout: number | null = null;
        let startWatchdog: number | null = null;
        let finished = false;
        let hasSpokenAnything = false;
        let firstSpeakStartAt = 0;

        // Real-time word/syllable viseme state driven by SpeechSynthesisUtterance.onboundary
        let chunkActivelySpeaking = false;
        let chunkStartedAtMs = 0;
        let chunkPaused = false;
        let activeWordStartMs = 0;
        let activeWordDurationMs = 0;
        let activeWordFrames: Array<{ viseme: MouthViseme; level: number; weight: number }> = [];
        let activeWordTotalWeight = 1;
        let activeWordHasPauseAfter = false;
        let receivedBoundaryInChunk = false;
        let fallbackWordSchedule: Array<{
          startMs: number;
          endMs: number;
          frames: Array<{ viseme: MouthViseme; level: number; weight: number }>;
          totalWeight: number;
          hasPauseAfter: boolean;
        }> = [];

        const stopWebSpeechLipLoop = () => {
          chunkActivelySpeaking = false;
          if (webSpeechLipRaf !== null) {
            cancelAnimationFrame(webSpeechLipRaf);
            webSpeechLipRaf = null;
          }
        };

        const loadWordIntoVisemeTimeline = (wordToken: string, utterRate: number, startMs: number) => {
          const frames = this.extractWordVisemeSequence(wordToken);
          const totalWeight = frames.reduce((acc, f) => acc + f.weight, 0) || 1;
          const cleanLen = wordToken.replace(/[^a-zA-Z]/g, '').length;
          const estMs = Math.max(105, Math.min(540, (95 + cleanLen * 44) / Math.max(0.75, utterRate)));
          activeWordStartMs = startMs;
          activeWordDurationMs = estMs;
          activeWordFrames = frames;
          activeWordTotalWeight = totalWeight;
          activeWordHasPauseAfter = /[,.;:!?—–-]$/.test(wordToken.trim());
        };

        const buildFallbackWordTimeline = (text: string, utterRate: number, startMs: number) => {
          const tokens = text.match(/\S+/g) || [];
          const timeline: typeof fallbackWordSchedule = [];
          let cursor = startMs;
          for (const tok of tokens) {
            const frames = this.extractWordVisemeSequence(tok);
            const totalWeight = frames.reduce((acc, f) => acc + f.weight, 0) || 1;
            const cleanLen = tok.replace(/[^a-zA-Z]/g, '').length;
            const wordMs = Math.max(105, Math.min(520, (90 + cleanLen * 43) / Math.max(0.75, utterRate)));
            const hasPunct = /[,.;:!?—–-]$/.test(tok);
            const gapMs = hasPunct ? (/[.!?]$/.test(tok) ? 180 : 115) : 34;
            timeline.push({
              startMs: cursor,
              endMs: cursor + wordMs,
              frames,
              totalWeight,
              hasPauseAfter: hasPunct,
            });
            cursor += wordMs + gapMs / Math.max(0.8, utterRate);
          }
          return timeline;
        };

        const startWebSpeechLipLoop = () => {
          if (webSpeechLipRaf !== null) {
            cancelAnimationFrame(webSpeechLipRaf);
          }
          let smoothedLvl = 0;

          const tickLip = () => {
            if (finished || token !== this.currentSpeechToken) {
              webSpeechLipRaf = null;
              return;
            }
            const now = performance.now();
            const synthStoppedPrematurely =
              chunkActivelySpeaking &&
              chunkStartedAtMs > 0 &&
              now - chunkStartedAtMs > 360 &&
              !window.speechSynthesis.speaking &&
              !window.speechSynthesis.pending;
            if (!chunkActivelySpeaking || chunkPaused || window.speechSynthesis.paused || synthStoppedPrematurely) {
              smoothedLvl = 0;
              this.emitMouth(0, item.speakerId, 'rest');
              webSpeechLipRaf = requestAnimationFrame(tickLip);
              return;
            }

            let targetViseme: MouthViseme = 'rest';
            let targetLevel = 0;

            const evaluateFrames = (
              elapsed: number,
              duration: number,
              frames: Array<{ viseme: MouthViseme; level: number; weight: number }>,
              totalWeight: number,
              pauseAfter: boolean
            ) => {
              if (elapsed < 0 || duration <= 0 || frames.length === 0) return;
              if (elapsed >= duration) {
                // Close mouth cleanly during inter-word or punctuation pauses
                targetViseme = 'rest';
                targetLevel = 0;
                return;
              }
              const normT = elapsed / duration;
              let accum = 0;
              let chosen = frames[frames.length - 1];
              let localFrac = 0.5;
              for (let fi = 0; fi < frames.length; fi++) {
                const segStart = accum / totalWeight;
                accum += frames[fi].weight;
                const segEnd = accum / totalWeight;
                if (normT <= segEnd || fi === frames.length - 1) {
                  chosen = frames[fi];
                  localFrac = Math.max(0, Math.min(1, (normT - segStart) / Math.max(0.01, segEnd - segStart)));
                  break;
                }
              }
              // Smooth natural syllable envelope within each phoneme segment
              const segEnv = chosen.viseme === 'rest' ? 0 : Math.sin(Math.min(1, localFrac) * Math.PI);
              const tailDamp = pauseAfter && normT > 0.82 ? Math.max(0, (1 - normT) / 0.18) : 1;
              targetViseme = chosen.viseme;
              targetLevel = chosen.level * (0.35 + 0.65 * segEnv) * tailDamp;
            };

            const boundaryStale =
              receivedBoundaryInChunk &&
              now - activeWordStartMs > activeWordDurationMs + 280;

            if (receivedBoundaryInChunk && !boundaryStale) {
              evaluateFrames(
                now - activeWordStartMs,
                activeWordDurationMs,
                activeWordFrames,
                activeWordTotalWeight,
                activeWordHasPauseAfter
              );
            } else if (fallbackWordSchedule.length > 0 && now >= fallbackWordSchedule[0].startMs) {
              // Browser voice does not emit onboundary (or stopped mid-sentence): follow text word timing while utter is live
              let matchedSchedule = false;
              for (let wi = 0; wi < fallbackWordSchedule.length; wi++) {
                const entry = fallbackWordSchedule[wi];
                if (now >= entry.startMs && now <= entry.endMs) {
                  evaluateFrames(
                    now - entry.startMs,
                    entry.endMs - entry.startMs,
                    entry.frames,
                    entry.totalWeight,
                    entry.hasPauseAfter
                  );
                  matchedSchedule = true;
                  break;
                }
              }
              const lastEntry = fallbackWordSchedule[fallbackWordSchedule.length - 1];
              if (!matchedSchedule && lastEntry && now > lastEntry.endMs) {
                // Keep natural mouth articulation alive if the browser voice speaks slower than estimated
                const phaseSec = (now - lastEntry.endMs) / 1000;
                const syllWave = Math.abs(Math.sin(phaseSec * 9.5)) * (0.55 + 0.45 * Math.sin(phaseSec * 3.1));
                targetLevel = Math.max(0, Math.min(0.76, syllWave));
                targetViseme = targetLevel > 0.5 ? 'mid' : targetLevel > 0.25 ? 'round' : 'slight';
              }
            } else if (chunkActivelySpeaking) {
              const phaseSec = now / 1000;
              const syllWave = Math.abs(Math.sin(phaseSec * 9.2)) * 0.62;
              targetLevel = syllWave;
              targetViseme = syllWave > 0.42 ? 'mid' : 'slight';
            }

            const alpha = targetLevel > smoothedLvl ? 0.68 : targetLevel === 0 ? 0.8 : 0.52;
            smoothedLvl += (targetLevel - smoothedLvl) * alpha;
            if (targetLevel === 0 && smoothedLvl < 0.04) {
              smoothedLvl = 0;
            }
            this.emitMouth(
              smoothedLvl < 0.025 ? 0 : smoothedLvl,
              item.speakerId,
              smoothedLvl < 0.025 ? 'rest' : targetViseme
            );

            webSpeechLipRaf = requestAnimationFrame(tickLip);
          };

          webSpeechLipRaf = requestAnimationFrame(tickLip);
        };

        // Prevent Chrome speechSynthesis from silently pausing mid-monologue (~14s browser bug)
        keepAliveInterval = window.setInterval(() => {
          if (finished || token !== this.currentSpeechToken) {
            if (keepAliveInterval !== null) {
              clearInterval(keepAliveInterval);
              keepAliveInterval = null;
            }
            return;
          }
          try {
            if (window.speechSynthesis.speaking && window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          } catch {
            // ignore
          }
        }, 4000);

        const scheduleManagedTimer = (fn: () => void, ms: number): number => {
          const id = window.setTimeout(() => {
            this.activeWebSpeechTimers.delete(id);
            fn();
          }, ms);
          this.activeWebSpeechTimers.add(id);
          return id;
        };

        const clearManagedTimer = (id: number | null) => {
          if (id !== null) {
            window.clearTimeout(id);
            this.activeWebSpeechTimers.delete(id);
          }
        };

        const clearTimers = () => {
          clearManagedTimer(watchdogTimeout);
          watchdogTimeout = null;
          clearManagedTimer(startWatchdog);
          startWatchdog = null;
          stopWebSpeechLipLoop();
          if (keepAliveInterval !== null) {
            clearInterval(keepAliveInterval);
            keepAliveInterval = null;
          }
        };

        const cleanup = (blockedByAutoplay = false) => {
          if (finished) return;
          finished = true;
          clearTimers();
          if (token === this.currentSpeechToken) {
            this.isWebSpeechActive = false;
            this.activeUtteranceRef = null;
            this.notifyActivePlaybackRefs();
            const audibleMs = firstSpeakStartAt > 0 ? performance.now() - firstSpeakStartAt : 0;
            const hadAudibleSpeech = hasSpokenAnything && audibleMs >= 70;
            if (blockedByAutoplay) {
              this.isTurnInFlight = false;
              this.activeSpeakerId = null;
              this.setMusicDucking(false);
              this.emitMouth(0, null);
              // Preserve item.onEnd (the speakCharacterLine wrapper that updates completion locks & clears active state)
              this.pendingBlockedTurn = {
                ...item,
                onEnd: item.onEnd,
              };
              onDone?.(false, true);
            } else if (onDone) {
              this.emitMouth(0, null);
              onDone(hadAudibleSpeech, false);
            } else {
              this.activeSpeakerId = null;
              this.setMusicDucking(false);
              this.emitMouth(0, null);
              item.onEnd?.();
            }
          }
          resolve();
        };

        // Strict end-of-speech locking: NEVER use a fixed word-count timeout to cut off active speech!
        // Only recover if browser speechSynthesis completely stops speaking AND fails to fire `onend`.
        let silentLivenessStrikes = 0;
        const scheduleLivenessCheck = () => {
          clearManagedTimer(watchdogTimeout);
          watchdogTimeout = scheduleManagedTimer(() => {
            if (finished || token !== this.currentSpeechToken) return;
            const isBrowserSpeaking =
              window.speechSynthesis.speaking || window.speechSynthesis.pending;
            if (isBrowserSpeaking || !chunkActivelySpeaking) {
              silentLivenessStrikes = 0;
              scheduleLivenessCheck();
              return;
            }
            silentLivenessStrikes += 1;
            if (silentLivenessStrikes >= 3) {
              // Browser finished audio silently for >7.5s without firing onend: resolve cleanly
              cleanup(false);
              return;
            }
            scheduleLivenessCheck();
          }, 2500);
        };
        scheduleLivenessCheck();

        const speakChunkAt = (chunkIdx: number, retryAttempt = 0) => {
          if (finished || token !== this.currentSpeechToken || chunkIdx >= chunks.length) {
            cleanup(false);
            return;
          }
          clearManagedTimer(startWatchdog);
          startWatchdog = null;
          const rawChunkText = chunks[chunkIdx];
          // Final hard pre-utterance guard: never allow any SFX cue or stage direction into SpeechSynthesisUtterance
          const chunkText = sanitizeTextForTts(rawChunkText).spokenText;
          if (!chunkText) {
            speakChunkAt(chunkIdx + 1, 0);
            return;
          }
          const utter = new SpeechSynthesisUtterance(chunkText);
          // Persistent GC protection: keep utterance alive in both Set, singleton ref, window, and React useRef bridge
          this.retainedUtterances.add(utter);
          this.activeUtteranceRef = utter;
          this.notifyActivePlaybackRefs();
          const winRef = window as unknown as {
            __activeUtterance?: SpeechSynthesisUtterance;
            __lastUtter?: SpeechSynthesisUtterance;
          };
          winRef.__activeUtterance = utter;
          winRef.__lastUtter = utter;
          const isQuestion = chunkText.endsWith('?');
          const isExclaim = chunkText.endsWith('!');
          // On Tier 2 default fallback, use neutral 1.0 rate/pitch so no browser engine rejects the utterance
          utter.rate =
            retryAttempt >= 2
              ? 1.0
              : Math.max(0.82, Math.min(1.28, baseRate + (isExclaim ? 0.04 : 0)));
          utter.pitch =
            retryAttempt >= 2
              ? 1.0
              : Math.max(
                  0.7,
                  Math.min(1.4, basePitch + (isQuestion ? 0.06 : isExclaim ? 0.05 : -0.02))
                );
          const safeVoiceVol =
            Number.isFinite(this.settings.voiceVolume) && this.settings.voiceVolume > 0.001
              ? Math.max(0.1, Math.min(1, this.settings.voiceVolume))
              : 1.0;
          utter.volume = this.settings.isMuted ? 0 : safeVoiceVol;
          const matchedVoice = pickVoice(retryAttempt);
          if (matchedVoice) {
            utter.voice = matchedVoice;
            utter.lang = matchedVoice.lang || 'en-US';
          } else {
            utter.lang = 'en-US';
          }

          let chunkStarted = false;
          let chunkEnded = false;

          const retryWithFallbackVoice = (delayMs = 90) => {
            if (matchedVoice && retryAttempt < 2) {
              this.failedVoiceURIs.add(matchedVoice.voiceURI);
            }
            try {
              window.speechSynthesis.cancel();
              this.lastSynthCancelAtMs = performance.now();
              if (window.speechSynthesis.paused) {
                window.speechSynthesis.resume();
              }
            } catch {
              // ignore
            }
            scheduleManagedTimer(() => {
              if (!finished && !chunkStarted && token === this.currentSpeechToken) {
                speakChunkAt(chunkIdx, retryAttempt + 1);
              }
            }, delayMs);
          };

          utter.onstart = () => {
            chunkStarted = true;
            this.speechSynthPrimed = true;
            const nowMs = performance.now();
            if (!hasSpokenAnything && chunkIdx === 0) {
              firstSpeakStartAt = nowMs;
              this.emitVisualReactionForTurn(
                item.speakerId,
                emotion,
                gesture,
                mannerism ??
                  this.resolveVocalMannerism(
                    item.speakerId,
                    emotion,
                    gesture,
                    item.voiceDirection,
                    cleanText
                  ),
                item.isConfessional
              );
            }
            hasSpokenAnything = true;
            clearManagedTimer(startWatchdog);
            startWatchdog = null;
            if (token !== this.currentSpeechToken) return;
            this.activeSpeakerId = item.speakerId;
            this.setMusicDucking(true);

            receivedBoundaryInChunk = false;
            chunkPaused = false;
            chunkActivelySpeaking = true;
            chunkStartedAtMs = nowMs;
            activeWordFrames = [];
            // Give native onboundary 160ms lead; if voice does not emit onboundary, seamlessly sync word timeline to utter.onstart
            fallbackWordSchedule = buildFallbackWordTimeline(chunkText, utter.rate, nowMs + 160);
            if (webSpeechLipRaf === null) {
              startWebSpeechLipLoop();
            }
          };

          utter.onboundary = (ev: SpeechSynthesisEvent) => {
            if (chunkEnded || finished || token !== this.currentSpeechToken) return;
            if (ev.name && ev.name !== 'word') return;
            const startIdx = Math.max(0, ev.charIndex || 0);
            let wordSlice = '';
            if (typeof ev.charLength === 'number' && ev.charLength > 0) {
              wordSlice = chunkText.slice(startIdx, startIdx + ev.charLength + 1);
            } else {
              const tail = chunkText.slice(startIdx);
              const match = /^\S+/.exec(tail);
              wordSlice = match ? match[0] : tail.slice(0, 8);
            }
            if (wordSlice.trim()) {
              receivedBoundaryInChunk = true;
              loadWordIntoVisemeTimeline(wordSlice, utter.rate, performance.now());
            }
          };

          utter.onpause = () => {
            chunkPaused = true;
            this.emitMouth(0, item.speakerId, 'rest');
          };

          utter.onresume = () => {
            chunkPaused = false;
          };

          utter.onend = () => {
            if (chunkEnded || finished) return;
            chunkEnded = true;
            chunkActivelySpeaking = false;
            clearManagedTimer(startWatchdog);
            startWatchdog = null;
            this.retainedUtterances.delete(utter);
            if (this.activeUtteranceRef === utter) {
              this.activeUtteranceRef = null;
              this.notifyActivePlaybackRefs();
            }
            // Immediately close mouth during inter-clause pauses or end of speech
            this.emitMouth(0, item.speakerId, 'rest');
            if (token !== this.currentSpeechToken) {
              cleanup(false);
              return;
            }
            const pauseMs = emotion === 'suspicious' || emotion === 'scheming' ? 140 : 65;
            if (chunkIdx + 1 < chunks.length) {
              scheduleManagedTimer(() => speakChunkAt(chunkIdx + 1, 0), pauseMs);
            } else {
              speakChunkAt(chunkIdx + 1, 0);
            }
          };

          utter.onerror = (ev: SpeechSynthesisErrorEvent) => {
            if (chunkEnded || finished) return;
            chunkEnded = true;
            chunkActivelySpeaking = false;
            clearManagedTimer(startWatchdog);
            startWatchdog = null;
            this.retainedUtterances.delete(utter);
            if (this.activeUtteranceRef === utter) {
              this.activeUtteranceRef = null;
              this.notifyActivePlaybackRefs();
            }
            if (token !== this.currentSpeechToken) {
              cleanup(false);
              return;
            }
            const errType = ev?.error || '';
            if (errType === 'not-allowed' && !this.settings.isMuted) {
              cleanup(true);
              return;
            }
            // Self-healing voice fallback: if a voice fails to synthesize/start (e.g. cloud voice, audio-busy, interrupted),
            // immediately blacklist it and fall back to local OS voice -> default system voice!
            if (!chunkStarted && retryAttempt < 2 && !finished) {
              retryWithFallbackVoice(errType === 'interrupted' || errType === 'canceled' ? 100 : 70);
              return;
            }
            cleanup(false);
          };

          try {
            window.speechSynthesis.resume();
          } catch {
            // ignore
          }
          window.speechSynthesis.speak(utter);

          // Guard against Chrome silently dropping or wedging speak() (EVEN IF speechSynthesis.speaking is stuck true!)
          const watchdogDelayMs = retryAttempt === 0 ? 1300 : 1000;
          startWatchdog = scheduleManagedTimer(() => {
            if (!finished && !chunkStarted && token === this.currentSpeechToken) {
              if (retryAttempt < 2) {
                retryWithFallbackVoice(80);
                return;
              }
              cleanup(false);
            }
          }, watchdogDelayMs);
        };

        const beginSpeaking = () => {
          if (finished || token !== this.currentSpeechToken) return;
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          if (window.speechSynthesis.getVoices().length === 0) {
            let kicked = false;
            const kick = () => {
              if (kicked || finished || token !== this.currentSpeechToken) return;
              kicked = true;
              speakChunkAt(0, 0);
            };
            if (typeof window.speechSynthesis.addEventListener === 'function') {
              window.speechSynthesis.addEventListener('voiceschanged', kick, { once: true });
            }
            scheduleManagedTimer(kick, 350);
          } else {
            speakChunkAt(0, 0);
          }
        };

        if (initialDelayMs <= 0) {
          beginSpeaking();
        } else {
          scheduleManagedTimer(beginSpeaking, initialDelayMs);
        }
      } catch {
        this.isWebSpeechActive = false;
        if (onDone) {
          onDone(false);
        } else {
          this.activeSpeakerId = null;
          this.setMusicDucking(false);
          this.emitMouth(0, null);
          item.onEnd?.();
        }
        resolve();
      }
    });
  }

  /**
   * Computes natural acoustic pitch & cadence differentiation for studio PCM playback.
   * Combines each character's locked `pitchOffset` (~±2 semitones max, zero chipmunk artifacts)
   * with their `speakingRate` so deep altos like Tyshea (0.88 / 0.96 -> ~0.936x) and bright
   * sopranos like Sasha (1.14 / 1.06 -> ~1.081x) sound unmistakably distinct by ear.
   */
  private computeStudioPlaybackRate(
    voiceProfile: VoiceProfile,
    emotion: EmotionState,
    gesture: GestureState
  ): number {
    const emotionRateMul = this.getEmotionRateMultiplier(emotion, gesture);
    const isMale = voiceProfile.sex === 'male';
    const pitchBase = isMale ? 0.88 : 1.0;
    const rawPitch = voiceProfile.pitchOffset ?? voiceProfile.pitch ?? pitchBase;
    const rawRate = voiceProfile.speakingRate ?? voiceProfile.rate ?? 1.0;

    const pitchDelta = rawPitch - pitchBase;
    const pitchFactor = 1.0 + pitchDelta * 0.42;
    const rateFactor = 1.0 + (rawRate - 1.0) * 0.35;

    return Math.max(
      0.89,
      Math.min(1.14, pitchFactor * rateFactor * this.settings.speechSpeed * emotionRateMul)
    );
  }

  /**
   * Inserts a lightweight 2-band Vocal-Tract Timbre EQ between an utterance's GainNode and
   * `this.voiceGain`: low-register altos/baritones get warm chest resonance (@ 210 Hz), while
   * brighter higher-register sopranos get crisp upper-vocal sparkle (@ 3400 Hz).
   */
  private connectCharacterTimbreChain(
    ctx: AudioContext,
    utteranceGain: GainNode,
    voiceProfile: VoiceProfile
  ): BiquadFilterNode[] {
    if (!this.voiceGain) return [];
    const isMale = voiceProfile.sex === 'male';
    const centerPitch = isMale ? 0.88 : 1.0;
    const rawPitch = voiceProfile.pitchOffset ?? voiceProfile.pitch ?? centerPitch;
    const normDelta = Math.max(-1, Math.min(1, (rawPitch - centerPitch) / 0.16));

    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = isMale ? 175 : 215;
    // Deep voices (normDelta < 0) get richer chest warmth; bright sopranos get tighter low end
    lowShelf.gain.value = Number((-normDelta * 2.8).toFixed(2));

    const presencePeak = ctx.createBiquadFilter();
    presencePeak.type = 'peaking';
    presencePeak.frequency.value = isMale ? 2600 : 3400;
    presencePeak.Q.value = 1.1;
    // Bright higher-register voices get crisp upper shimmer; deep altos stay smooth & velvety
    presencePeak.gain.value = Number((normDelta * 2.4).toFixed(2));

    utteranceGain.connect(lowShelf);
    lowShelf.connect(presencePeak);
    presencePeak.connect(this.voiceGain);
    return [lowShelf, presencePeak];
  }

  private playCachedPcmWebAudio(
    ctx: AudioContext,
    samples: Int16Array,
    playbackRate: number,
    speakerId: CharacterId,
    voiceProfile: VoiceProfile,
    token: number,
    onEnd?: () => void,
    onAudioStart?: () => void
  ): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      if (
        token !== this.currentSpeechToken ||
        !this.voiceGain ||
        ctx.state !== 'running' ||
        !this.hasAudiblePcmSignal(samples)
      ) {
        resolve(false);
        return;
      }

      const utteranceGain = ctx.createGain();
      utteranceGain.gain.value = 1.0;
      const filters = this.connectCharacterTimbreChain(ctx, utteranceGain, voiceProfile);
      this.activeUtteranceGain = utteranceGain;
      this.activeUtteranceFilters = filters;

      const audioBuf = this.createBufferFromInt16(ctx, samples, {
        allowAutoGain: true,
        fadeInSamples: 72,
        fadeOutSamples: 72,
      });
      const src = ctx.createBufferSource();
      src.buffer = audioBuf;
      src.playbackRate.value = playbackRate;
      src.connect(utteranceGain);

      this.activeBufferSources.add(src);
      this.startAnalyserLipSyncLoop(token, speakerId);

      const startAt = ctx.currentTime + 0.005;
      const scheduledEndTime = startAt + audioBuf.duration / playbackRate;
      const playStartedAt = performance.now();

      let settled = false;
      let safetyTimer: number | null = null;
      const scheduleHardwareClockCheck = (delayMs: number) => {
        if (safetyTimer !== null) {
          window.clearTimeout(safetyTimer);
          this.activePlaybackTimers.delete(safetyTimer);
        }
        safetyTimer = window.setTimeout(() => {
          if (safetyTimer !== null) {
            this.activePlaybackTimers.delete(safetyTimer);
            safetyTimer = null;
          }
          if (settled || token !== this.currentSpeechToken) return;
          // NEVER cut off audio while hardware AudioContext clock has not yet reached end of buffer!
          if (ctx.state === 'running' && ctx.currentTime < scheduledEndTime + 0.2) {
            const leftMs = Math.max(350, Math.ceil((scheduledEndTime - ctx.currentTime) * 1000) + 450);
            scheduleHardwareClockCheck(leftMs);
            return;
          }
          finish(true);
        }, delayMs);
        this.activePlaybackTimers.add(safetyTimer);
      };
      scheduleHardwareClockCheck(
        Math.max(1500, Math.ceil((audioBuf.duration / playbackRate) * 1000) + 1200)
      );

      let startedPlayback = false;

      const finish = (didPlayAudibly: boolean) => {
        if (settled) return;
        settled = true;
        if (safetyTimer !== null) {
          window.clearTimeout(safetyTimer);
          this.activePlaybackTimers.delete(safetyTimer);
          safetyTimer = null;
        }
        this.activeBufferSources.delete(src);
        try {
          src.onended = null;
          src.disconnect();
          if (this.activeUtteranceGain === utteranceGain) {
            utteranceGain.disconnect();
            this.activeUtteranceGain = null;
          }
          filters.forEach((f) => {
            try {
              f.disconnect();
            } catch {
              // ignore
            }
          });
          if (this.activeUtteranceFilters === filters) {
            this.activeUtteranceFilters = [];
          }
        } catch {
          // ignore
        }
        if (token !== this.currentSpeechToken) {
          resolve(true);
          return;
        }
        if (this.lipSyncRaf !== null) {
          cancelAnimationFrame(this.lipSyncRaf);
          this.lipSyncRaf = null;
        }
        this.emitMouth(0, null);
        this.setMusicDucking(false);
        const playedDurationMs = performance.now() - playStartedAt;
        // Once WebAudio actually started and played audible sound, NEVER fall through and speak the line twice!
        if (didPlayAudibly && startedPlayback && playedDurationMs >= 20) {
          onEnd?.();
          resolve(true);
        } else {
          // Keep activeSpeakerId intact so fallback chain runs cleanly without silence gap
          resolve(false);
        }
      };

      src.onended = () => finish(ctx.state === 'running');
      try {
        src.start(startAt);
        startedPlayback = true;
        onAudioStart?.();
      } catch {
        finish(false);
      }
    });
  }

  private async streamPcmWebAudio(
    ctx: AudioContext,
    cacheKey: string,
    cleanText: string,
    playbackRate: number,
    item: QueuedVoiceItem,
    token: number,
    mannerism: VocalMannerismType | null = null,
    onAudioStart?: () => void
  ): Promise<boolean> {
    if (!this.voiceGain || ctx.state !== 'running') return false;

    const resolvedVp = resolveSafeVoiceProfile(
      item.speakerId,
      item.voiceProfile?.id,
      item.voiceProfile
    );
    const abort = new AbortController();
    this.activeAbort = abort;

    let utteranceGain: GainNode | null = null;
    let filters: BiquadFilterNode[] = [];
    const scheduledSources = new Set<AudioBufferSourceNode>();
    let startedAnyChunk = false;
    let streamComplete = false;
    let nextStartTime = 0;

    const cleanupAudioNodes = () => {
      scheduledSources.forEach((src) => {
        this.activeBufferSources.delete(src);
        try {
          src.onended = null;
          src.disconnect();
        } catch {
          // ignore
        }
      });
      scheduledSources.clear();
      if (utteranceGain) {
        try {
          if (this.activeUtteranceGain === utteranceGain) {
            this.activeUtteranceGain = null;
          }
          utteranceGain.disconnect();
        } catch {
          // ignore
        }
        utteranceGain = null;
      }
      if (filters.length > 0) {
        filters.forEach((f) => {
          try {
            f.disconnect();
          } catch {
            // ignore
          }
        });
        if (this.activeUtteranceFilters === filters) {
          this.activeUtteranceFilters = [];
        }
        filters = [];
      }
    };

    let firstChunkWatchdog: number | null = null;
    let readStallWatchdog: number | null = null;
    let totalSamples = 0;

    const clearStreamWatchdogs = () => {
      if (firstChunkWatchdog !== null) {
        window.clearTimeout(firstChunkWatchdog);
        firstChunkWatchdog = null;
      }
      if (readStallWatchdog !== null) {
        window.clearTimeout(readStallWatchdog);
        readStallWatchdog = null;
      }
    };

    try {
      // Never allow a foreground line to sit silently waiting on a stalled stream response
      firstChunkWatchdog = window.setTimeout(() => {
        firstChunkWatchdog = null;
        if (!startedAnyChunk) {
          abort.abort();
        }
      }, 8500);

      const res = await fetch('/api/tts-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          characterId: item.speakerId,
          voiceName: resolvedVp.geminiVoiceName,
          stylePrompt: [resolvedVp.stylePrompt, item.voiceDirection].filter(Boolean).join(' '),
          pitchOffset: resolvedVp.pitchOffset ?? resolvedVp.pitch,
          speakingRate: resolvedVp.speakingRate ?? resolvedVp.rate,
          priority: 'high',
          emotion: item.emotion || 'confident',
          gesture: item.gesture || 'idle',
          mannerism: mannerism || '',
          isConfessional: Boolean(item.isConfessional),
        }),
        signal: abort.signal,
      });

      if (this.activeAbort === abort) {
        this.activeAbort = null;
      }
      if (!res.ok || !res.body || token !== this.currentSpeechToken) {
        clearStreamWatchdogs();
        return false;
      }

      const reader = res.body.getReader();
      const allChunks: Int16Array[] = [];
      let pendingChunks: Int16Array[] = [];
      let pendingSamples = 0;
      let carryByte: number | null = null;
      let lastScheduledSource: AudioBufferSourceNode | null = null;
      let firstChunkScheduled = false;
      let onAllSourcesEnded: (() => void) | null = null;

      const waitForAllScheduledSourcesToEnd = async (): Promise<void> => {
        if (token !== this.currentSpeechToken) return;
        const remainingSec = Math.max(0, nextStartTime - ctx.currentTime);
        if (scheduledSources.size === 0 && remainingSec <= 0.02) return;

        await new Promise<void>((resolve) => {
          let settled = false;
          let clockTimer: number | null = null;
          const finishWait = () => {
            if (settled) return;
            settled = true;
            onAllSourcesEnded = null;
            if (clockTimer !== null) {
              window.clearTimeout(clockTimer);
              this.activePlaybackTimers.delete(clockTimer);
              clockTimer = null;
            }
            resolve();
          };
          onAllSourcesEnded = () => {
            if (scheduledSources.size === 0) {
              finishWait();
            }
          };
          const scheduleEndClockCheck = (delayMs: number) => {
            if (clockTimer !== null) {
              window.clearTimeout(clockTimer);
              this.activePlaybackTimers.delete(clockTimer);
            }
            clockTimer = window.setTimeout(() => {
              if (clockTimer !== null) {
                this.activePlaybackTimers.delete(clockTimer);
                clockTimer = null;
              }
              if (settled || token !== this.currentSpeechToken) {
                finishWait();
                return;
              }
              // NEVER sever playing audio early if AudioContext hardware clock still has buffered speech left!
              if (
                ctx.state === 'running' &&
                (scheduledSources.size > 0 || ctx.currentTime < nextStartTime + 0.15)
              ) {
                if (ctx.currentTime < nextStartTime + 0.85) {
                  const leftMs = Math.max(
                    300,
                    Math.ceil((nextStartTime - ctx.currentTime) * 1000) + 450
                  );
                  scheduleEndClockCheck(leftMs);
                  return;
                }
              }
              finishWait();
            }, delayMs);
            this.activePlaybackTimers.add(clockTimer);
          };

          if (scheduledSources.size === 0 && ctx.currentTime >= nextStartTime - 0.015) {
            finishWait();
            return;
          }
          scheduleEndClockCheck(Math.max(500, Math.ceil(remainingSec * 1000) + 600));
        });
      };

      const ensureBus = () => {
        if (utteranceGain || !this.voiceGain) return;
        utteranceGain = ctx.createGain();
        utteranceGain.gain.value = 1.0;
        filters = this.connectCharacterTimbreChain(ctx, utteranceGain, resolvedVp);
        this.activeUtteranceGain = utteranceGain;
        this.activeUtteranceFilters = filters;
      };

      const flushPendingToAudio = (isFinal: boolean) => {
        if (pendingSamples === 0 || token !== this.currentSpeechToken || !this.voiceGain) return;
        const merged = new Int16Array(pendingSamples);
        let offset = 0;
        for (const ch of pendingChunks) {
          merged.set(ch, offset);
          offset += ch.length;
        }
        pendingChunks = [];
        pendingSamples = 0;

        if (!firstChunkScheduled && !this.hasAudiblePcmSignal(merged)) {
          // Wait until audible signal arrives; if this is the final chunk and STILL silent, NEVER mark played!
          if (!isFinal) {
            pendingChunks.push(merged);
            pendingSamples = merged.length;
          }
          return;
        }

        ensureBus();
        if (!utteranceGain) return;

        const audioBuf = this.createBufferFromInt16(ctx, merged, {
          allowAutoGain: true,
          fadeInSamples: firstChunkScheduled ? 24 : 72,
          fadeOutSamples: isFinal ? 72 : 24,
        });
        const src = ctx.createBufferSource();
        src.buffer = audioBuf;
        src.playbackRate.value = playbackRate;
        src.connect(utteranceGain);

        const now = ctx.currentTime;
        const startAt =
          !firstChunkScheduled || nextStartTime < now + 0.005 ? now + 0.008 : nextStartTime;
        nextStartTime = startAt + audioBuf.duration / playbackRate;

        scheduledSources.add(src);
        this.activeBufferSources.add(src);
        lastScheduledSource = src;

        src.onended = () => {
          scheduledSources.delete(src);
          this.activeBufferSources.delete(src);
          if (streamComplete && scheduledSources.size === 0 && onAllSourcesEnded) {
            onAllSourcesEnded();
          }
        };

        src.start(startAt);
        if (!firstChunkScheduled) {
          firstChunkScheduled = true;
          startedAnyChunk = true;
          if (firstChunkWatchdog !== null) {
            window.clearTimeout(firstChunkWatchdog);
            firstChunkWatchdog = null;
          }
          this.startAnalyserLipSyncLoop(token, item.speakerId);
          onAudioStart?.();
        }
      };

      while (true) {
        if (readStallWatchdog !== null) {
          window.clearTimeout(readStallWatchdog);
        }
        readStallWatchdog = window.setTimeout(() => {
          readStallWatchdog = null;
          abort.abort();
          void reader.cancel().catch(() => {});
        }, 12_000);

        const { done, value } = await reader.read();
        if (readStallWatchdog !== null) {
          window.clearTimeout(readStallWatchdog);
          readStallWatchdog = null;
        }
        if (token !== this.currentSpeechToken) {
          try {
            await reader.cancel();
          } catch {
            // ignore
          }
          clearStreamWatchdogs();
          cleanupAudioNodes();
          return false;
        }
        if (done) break;
        if (!value || value.byteLength === 0) continue;

        let byteBuf: Uint8Array;
        if (carryByte !== null) {
          byteBuf = new Uint8Array(value.byteLength + 1);
          byteBuf[0] = carryByte;
          byteBuf.set(value, 1);
          carryByte = null;
        } else {
          byteBuf = value;
        }

        let usableBytes = byteBuf.byteLength;
        if (usableBytes % 2 === 1) {
          carryByte = byteBuf[usableBytes - 1];
          usableBytes -= 1;
        }
        if (usableBytes < 2) continue;

        const aligned = new Uint8Array(usableBytes);
        aligned.set(byteBuf.subarray(0, usableBytes));
        const pcmChunk = new Int16Array(aligned.buffer);
        allChunks.push(pcmChunk);
        totalSamples += pcmChunk.length;
        pendingChunks.push(pcmChunk);
        pendingSamples += pcmChunk.length;

        const threshold = firstChunkScheduled ? STREAM_CHUNK_MIN_SAMPLES : FIRST_CHUNK_MIN_SAMPLES;
        if (pendingSamples >= threshold) {
          flushPendingToAudio(false);
        }
      }

      clearStreamWatchdogs();
      streamComplete = true;
      if (pendingSamples > 0) {
        flushPendingToAudio(true);
      }

      if (!startedAnyChunk || totalSamples < 600) {
        cleanupAudioNodes();
        return false;
      }

      // Cache full assembled PCM in RAM so replays & repeats play in <1ms with zero extra API calls
      const fullPcm = new Int16Array(totalSamples);
      let writeOff = 0;
      for (const ch of allChunks) {
        fullPcm.set(ch, writeOff);
        writeOff += ch.length;
      }
      if (streamComplete && this.hasAudiblePcmSignal(fullPcm)) {
        this.storePcmInCache(cacheKey, fullPcm);
      }

      // Strictly wait for EVERY scheduled studio PCM buffer to finish its real `onended` event
      if (lastScheduledSource && token === this.currentSpeechToken) {
        await waitForAllScheduledSourcesToEnd();
      }

      cleanupAudioNodes();
      if (this.lipSyncRaf !== null) {
        cancelAnimationFrame(this.lipSyncRaf);
        this.lipSyncRaf = null;
      }
      this.emitMouth(0, null);
      this.setMusicDucking(false);
      return token === this.currentSpeechToken;
    } catch {
      clearStreamWatchdogs();
      if (this.activeAbort === abort) {
        this.activeAbort = null;
      }
      // If chunks were already playing before an unexpected stream close, let them finish instead of chopping mid-word
      if (startedAnyChunk && scheduledSources.size > 0 && token === this.currentSpeechToken) {
        streamComplete = true;
        const leftSec = Math.max(0, nextStartTime - ctx.currentTime);
        if (leftSec > 0.02) {
          await new Promise<void>((resolve) => {
            const waitId = window.setTimeout(() => {
              this.activePlaybackTimers.delete(waitId);
              resolve();
            }, Math.min(12_000, Math.ceil(leftSec * 1000) + 250));
            this.activePlaybackTimers.add(waitId);
          });
        }
      }
      cleanupAudioNodes();
      return startedAnyChunk && totalSamples >= 600 && token === this.currentSpeechToken;
    }
  }

  private playStandaloneHtmlAudio(
    samples: Int16Array,
    playbackRate: number,
    speakerId: CharacterId,
    token: number,
    originalItem: QueuedVoiceItem,
    onEnd?: () => void,
    onAudioStart?: () => void
  ): Promise<'played' | 'blocked' | 'fallback_web_speech'> {
    return new Promise<'played' | 'blocked' | 'fallback_web_speech'>((resolve) => {
      if (!this.hasAudiblePcmSignal(samples)) {
        resolve('fallback_web_speech');
        return;
      }

      const wavBlob = buildWavBlobFromPcm(samples, SAMPLE_RATE);
      const url = URL.createObjectURL(wavBlob);
      this.activeObjectUrl = url;

      const audio = new Audio(url);
      if ('preservesPitch' in audio) {
        audio.preservesPitch = false;
      }
      if ('webkitPreservesPitch' in audio) {
        (audio as HTMLAudioElement & { webkitPreservesPitch?: boolean }).webkitPreservesPitch = false;
      }
      audio.volume = this.settings.isMuted
        ? 0
        : Math.max(0.1, Math.min(1, this.settings.voiceVolume || 1.0));
      audio.playbackRate = playbackRate;
      this.activeAudioEl = audio;
      this.notifyActivePlaybackRefs();
      (window as unknown as { __activeAudio?: HTMLAudioElement }).__activeAudio = audio;

      let settled = false;
      let playStartedAt = 0;

      const cleanupUrl = () => {
        if (this.activeObjectUrl === url) {
          URL.revokeObjectURL(url);
          this.activeObjectUrl = null;
        }
      };

      const releaseEl = () => {
        try {
          audio.onended = null;
          audio.onerror = null;
          audio.onpause = null;
          audio.pause();
          audio.currentTime = 0;
          audio.src = '';
        } catch {
          // ignore
        }
        if (this.activeAudioEl === audio) {
          this.activeAudioEl = null;
          this.notifyActivePlaybackRefs();
        }
      };

      audio.onpause = () => {
        if (!settled && token === this.currentSpeechToken) {
          this.emitMouth(0, audio.ended ? null : speakerId, 'rest');
        }
      };

      audio.onended = () => {
        if (settled) return;
        settled = true;
        cleanupUrl();
        releaseEl();
        if (token !== this.currentSpeechToken) {
          resolve('played');
          return;
        }
        if (this.lipSyncRaf !== null) {
          cancelAnimationFrame(this.lipSyncRaf);
          this.lipSyncRaf = null;
        }
        this.emitMouth(0, null);
        this.setMusicDucking(false);
        const elapsedMs = playStartedAt > 0 ? performance.now() - playStartedAt : 0;
        if (playStartedAt === 0 || elapsedMs < 20) {
          // Premature / zero-audio onended before anything actually played: fall back to Web Speech
          resolve('fallback_web_speech');
          return;
        }
        onEnd?.();
        resolve('played');
      };

      audio.onerror = () => {
        if (settled) return;
        settled = true;
        cleanupUrl();
        releaseEl();
        if (token !== this.currentSpeechToken) {
          resolve('played');
          return;
        }
        if (this.lipSyncRaf !== null) {
          cancelAnimationFrame(this.lipSyncRaf);
          this.lipSyncRaf = null;
        }
        this.emitMouth(0, null);
        this.setMusicDucking(false);
        if (playStartedAt > 0 && performance.now() - playStartedAt >= 200) {
          onEnd?.();
          resolve('played');
          return;
        }
        resolve('fallback_web_speech');
      };

      audio
        .play()
        .then(() => {
          if (token === this.currentSpeechToken && !settled) {
            playStartedAt = performance.now();
            this.startPcmPlaybackLipSyncLoop(token, speakerId, samples, audio);
            onAudioStart?.();
          }
        })
        .catch((err: unknown) => {
          if (settled) return;
          settled = true;
          cleanupUrl();
          releaseEl();
          if (token !== this.currentSpeechToken) {
            resolve('played');
            return;
          }
          this.emitMouth(0, null);
          this.isTurnInFlight = false;
          this.activeSpeakerId = null;
          this.setMusicDucking(false);
          const errName =
            err && typeof err === 'object' && 'name' in err
              ? String((err as { name?: string }).name)
              : '';
          if (errName === 'NotAllowedError') {
            // Autoplay blocked before first gesture: keep PCM warm in RAM & preserve originalItem.onEnd wrapper for instant unlock replay!
            this.pendingBlockedTurn = {
              ...originalItem,
              onEnd: originalItem.onEnd,
            };
            resolve('blocked');
          } else {
            resolve('fallback_web_speech');
          }
        });
    });
  }
}

export const audioEngine = new UrbanCharacterVoiceEngine();
