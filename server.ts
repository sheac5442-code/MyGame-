import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Modality, ThinkingLevel, Type } from '@google/genai';
import type { LiveServerMessage } from '@google/genai';
import Stripe from 'stripe';
import { enforceMildProfanityFilter } from './src/utils/dialogueContentFilter.ts';

process.on('unhandledRejection', (reason) => {
  console.error('[Baddies Server] Unhandled promise rejection (caught to prevent crash):', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Baddies Server] Uncaught exception (caught to prevent crash):', err);
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI | null {
  const metaEnv =
    typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      : undefined;
  const rawKey =
    metaEnv?.VITE_GEMINI_API_KEY ||
    metaEnv?.VITE_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.VITE_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.API_KEY;
  const apiKey = typeof rawKey === 'string' ? rawKey.trim() : '';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Extract vocal emotion cues (<laugh>, <gasp>, <breath>) into persona notes and return clean verbatim spoken text
const SPEAKER_PREFIX_REGEX =
  /^\s*(?:CARMEN|JAYDA|SAIGE|NYX|PRIYA|ZENA|AMARA|NYLAH(?:\s+NYNY)?|MONIQUE|TYSHEA|SHEA|KEISHA|VALENTINA|DIAMOND|LEXI|TIANA|ZURI|CHANEL|ROXY|ROXIE|ROXANNE|TATIANA|BRIELLE|KHALIL|TREY|DARIUS|MALIK|RAVEN|JULIAN|NASIR|MARCUS|DEVONTE|AXEL|JADEN|MATEO|ROMEO|PETER|JOHN|DEVON|MILES|TYLER|MAYA|CHLOE|IMANI|ZARI|KENYA|SASHA|GISELE|TASHIA|SKYLAR|RAQUEL|RACQUEL|CAMILLE|KORY|MONAE|ZORA|TALIYAH|CELESTE|SIMONE|PHOENIX|JORDAN|NIA|CAYLA|HOST|SPEAKER|NARRATOR|BROADCAST)\s*:\s*/i;

function getMannerismVocalCueInstruction(mannerism?: string): string {
  switch ((mannerism || '').toLowerCase()) {
    case 'exasperated_sigh':
      return 'Vocal tone: Weary, exasperated reality-TV attitude with natural human pacing (never pronounce stage directions or sound effect words).';
    case 'loud_scoff':
      return 'Vocal tone: Sharp, dismissive disbelief with crisp cutting attitude (never pronounce stage directions or sound effect words).';
    case 'sarcastic_chuckle':
      return 'Vocal tone: Playful, petty, amused smiling delivery (never pronounce stage directions or sound effect words).';
    case 'sharp_inhale':
      return 'Vocal tone: Startled, stunned disbelief with crisp energetic tempo (never pronounce stage directions or sound effect words).';
    case 'lip_smack':
    case 'teeth_suck':
    case 'tsk_snap':
      return 'Vocal tone: Impatient, unimpressed sharp clapback attitude (never pronounce stage directions or sound effect words).';
    case 'mm_hmm':
      return 'Vocal tone: Knowing, shady, unimpressed conversational cadence (never pronounce stage directions or sound effect words).';
    case 'boss_throat_clear':
      return 'Vocal tone: Calm, grounded, unbothered executive authority (never pronounce stage directions or sound effect words).';
    default:
      return '';
  }
}

function injectHiddenNaturalPauses(
  input: string,
  emotion: string,
  gesture: string,
  mannerism?: string
): string {
  let s = input.trim();
  if (!s) return s;

  // Normalize clunky separators into natural breath pauses
  s = s.replace(/\s*;\s*/g, ' — ').replace(/\s+-\s+/g, ' — ');

  // Add subtle dramatic beat pauses after classic urban/reality-TV opening hooks
  s = s.replace(
    /^((?:Look|Listen|Honestly|Hold up|Wait|Girl|Baby|Sis|Bro|Man|Yo|Nah|Oh|Please|Excuse me|First of all|Excuse you)(?:\s+[a-z']+)?),\s+/i,
    '$1... '
  );

  // Shape delivery pacing based on active character emotion & gesture (strictly hidden from UI)
  if (emotion === 'suspicious' || emotion === 'scheming' || emotion === 'amused') {
    // Slow-burn side-eye & petty punchline hang-time
    s = s
      .replace(/,\s+(and|but|so|because|cause|or)\s+/gi, '... $1 ')
      .replace(/\?\s+/g, '?... ');
  } else if (emotion === 'angry' || gesture === 'clapping_back' || gesture === 'pointing') {
    // Snappy heated clapback punch breaks
    s = s
      .replace(/,\s+(and|but|because|cause|before|or)\s+/gi, ' — $1 ')
      .replace(/!\s+/g, '! — ');
  } else if (emotion === 'shocked') {
    // Staccato disbelief pauses
    s = s.replace(/,\s+/g, '... ').replace(/\?!\s*/g, '?!... ');
  } else if (emotion === 'confident') {
    // Executive poise beat before key assertion
    s = s.replace(/,\s+(because|cause|so)\s+/gi, ' — $1 ');
  }

  return s.replace(/\s{2,}/g, ' ').trim();
}

function buildEmotionAcousticStyle(
  emotion: string,
  gesture: string,
  isConfessional?: boolean,
  mannerism?: string
): string {
  const emo = emotion.toLowerCase();
  const gest = gesture.toLowerCase();
  const parts: string[] = [];

  const cueText = getMannerismVocalCueInstruction(mannerism);
  if (cueText) {
    parts.push(cueText);
  }

  switch (emo) {
    case 'angry':
      parts.push(
        'Delivery (HEATED): Fiery, raw confrontation energy, sharp onset, fierce pitch spikes on stressed words, cutting attitude.'
      );
      break;
    case 'suspicious':
      parts.push(
        'Delivery (SIDE-EYEING): Skeptical, unimpressed slow-burn shade, sarcastic upward inflection, dry dramatic pauses.'
      );
      break;
    case 'amused':
      parts.push(
        'Delivery (PETTY SMIRK): Sly, amused superiority dripping with shade, smiling vocal color, teasing cadence on punchlines.'
      );
      break;
    case 'shocked':
      parts.push(
        'Delivery (GAGGED): Wide-eyed stunned disbelief, crisp breathless tempo shifts, higher surprise inflections.'
      );
      break;
    case 'scheming':
      parts.push(
        'Delivery (PLOTTING): Razor-sharp mastermind poise, controlled knowing cadence with pointed sarcastic emphasis.'
      );
      break;
    case 'laughing':
      parts.push(
        'Delivery (ROASTING): Animated comedic roast energy, audible smile and chuckle in the voice, bouncy pitch swings.'
      );
      break;
    case 'confident':
    default:
      parts.push(
        'Delivery (BOSS ENERGY): Bold, grounded chest projection, decisive downward authority on final words, natural human rhythm.'
      );
      break;
  }

  if (gest === 'clapping_back') {
    parts.push('Rhythmic clapback emphasis hitting key syllables cleanly.');
  } else if (gest === 'hair_flip') {
    parts.push('Unbothered diva flair with breezy attitude.');
  } else if (gest === 'leaning_in') {
    parts.push('Intimate, direct forward focus.');
  } else if (gest === 'pointing') {
    parts.push('Sharp accusing staccato emphasis.');
  } else if (gest === 'shrugging') {
    parts.push('Nonchalant upward shrug inflection.');
  }

  if (isConfessional) {
    parts.push('Setting: Close-mic Confessional diary room—raw, unfiltered reality-TV commentary.');
  }

  return parts.join(' ');
}

const SERVER_ALWAYS_STRIP_SFX_REGEX =
  /\b(?:lip\s+smacks?|smacks?\s+lips|teeth\s+smacks?|smacks?\s+teeth|sucks?\s+teeth|sucking\s+teeth|kiss(?:es|ing)?\s+teeth|tsk(?:s|ing)?|tss+|mwah+|clearing\s+throat|clears?\s+throat|finger\s+snaps?|door\s+slams?|sips?\s+tea|mic\s+drop|drops?\s+mic|crowd\s+laughs?|crowd\s+cheers?|music\s+plays?|beat\s+drops?|uh-?huh|mm-?hmm?|mhm+|pfft+|hmm+)\b/gi;

const SERVER_STANDALONE_SFX_SOURCE =
  '(?:smacks?|laughs?|laughing|cackles?|cackling|chuckles?|chuckling|giggles?|giggling|snorts?|snorting|scoffs?|scoffing|sighs?|sighing|gasps?|gasping|groans?|groaning|grunts?|grunting|hums?|humming|huffs?|huffing|coughs?|coughing|claps?|clapping|applause|snaps?|stomps?|footsteps|slaps?|slams?|sips?|gulps?)';

const SERVER_LEADING_SFX_REGEX = new RegExp(
  `^\\s*(${SERVER_STANDALONE_SFX_SOURCE})(?:\\s*[,!.;:—–-]+|\\s+(?=[A-Z“"']))`,
  'i'
);

const SERVER_DELIMITED_SFX_REGEX = new RegExp(
  `(^|[.!?;:—–-]|,)\\s*(${SERVER_STANDALONE_SFX_SOURCE})(?=\\s*(?:[.!?;:—–-]|,|$))`,
  'gi'
);

const SERVER_TRAILING_SFX_REGEX = new RegExp(
  `(?:^|[.!?;:,—–-]\\s+)(${SERVER_STANDALONE_SFX_SOURCE})[.!?…]*\\s*$`,
  'i'
);

const SERVER_SFX_IN_PAREN_REGEX =
  /\b(?:crowd\s+laughs?|audience\s+laughs?|crowd\s+cheers?|audience\s+cheers?|cheering|cheers|music\s+plays?|beat\s+drops?|mic\s+drop|drops?\s+mic|door\s+slams?|slams?|teeth\s+smacks?|smacks?\s+teeth|sucks?\s+teeth|sucking\s+teeth|kiss(?:es|ing)?\s+teeth|tsk(?:s|ing)?|tss+|lip\s+smacks?|smacks?\s+lips|mwah+|smacks?|clearing\s+throat|clears?\s+throat|coughs?|coughing|finger\s+snaps?|snaps?|claps?|clapping|applause|stomps?|footsteps|slaps?|sips?\s+tea|sips?|gulps?|chuckles?|chuckling|snorts?|snorting|laughs?|laughing|cackles?|cackling|giggles?|giggling|scoffs?|scoffing|pfft+|huffs?|huffing|sighs?|sighing|breath|gasps?|gasping|inhales?|groans?|groaning|grunts?|grunting|hums?|humming|hmm+|uh-?huh|mm-?hmm?|mhm+)\b/i;

const SERVER_STAGE_DIRECTION_PAREN_REGEX =
  /^(?:whispers?|whispering|shouts?|shouting|yells?|yelling|pauses?|beat|silence|rolls?\s+eyes?|leans?\s+(?:in|back)|stands?\s+up|sits?\s+down|walks?\s+(?:away|in|out|over)|shakes?\s+head|nods?|winks?|points?(?:\s+at\s+\w+)?|smirks?|grins?|smiles?|frowns?|stares?|glances?(?:\s+at\s+\w+)?|turns?\s+(?:to|around|away)|lowers?\s+voice|raises?\s+(?:brow|eyebrow)|crosses?\s+arms?|flips?\s+hair|hair\s+flip|softly|quietly|loudly|sarcastically|dramatically|deadpan|earnestly|sincerely|teasingly|playfully|angrily|calmly|coldly|warmly|crying|sobbing|sniffles?|blinks?|shrugs?|waves?|salutes?|bows?|exhales?|inhales?|to\s+(?:camera|self|crowd|room))$/i;

function normalizeServerAmpersandsForSpeech(text: string): string {
  return text.replace(/([A-Za-z0-9'’]{2,})\s*&\s*([A-Za-z0-9'’]{2,})/g, '$1 and $2');
}

function prepareDialogueAndCueNotes(
  raw: string,
  opts?: { emotion?: string; gesture?: string; isConfessional?: boolean; mannerism?: string }
): {
  spokenDialogue: string;
  flashTtsText: string;
  liveTtsText: string;
  cueNotes: string;
} {
  const stripAllSfxAndCues = (input: string): string => {
    let s = input.replace(SPEAKER_PREFIX_REGEX, '');
    for (let pass = 0; pass < 3 && /\*\*[^*\n]*(?:\*(?!\*)[^*\n]*)*\*\*/.test(s); pass++) {
      s = s.replace(/\*\*((?:[^*\n]|\*(?!\*))+)\*\*/g, '$1');
    }
    s = s
      .replace(/`([^`\n]+)`/g, '$1')
      .replace(/\*\(([^)\n]*)\)\*/g, ' ');

    // Keep spoken parenthetical content (e.g. "(Carmen& Saige)") while still stripping SFX/stage-direction cues
    for (let pass = 0; pass < 3 && /\([^()\n]*\)/.test(s); pass++) {
      s = s.replace(/\(([^()\n]*)\)/g, (_match, rawInner: string) => {
        const cleaned = rawInner.replace(/^[`*\s]+|[`*\s]+$/g, '').trim();
        if (!cleaned || /^canon(?:EliminatedId|IncomingId)\s*:/i.test(cleaned)) {
          return ' ';
        }
        if (
          SERVER_SFX_IN_PAREN_REGEX.test(cleaned) ||
          SERVER_STAGE_DIRECTION_PAREN_REGEX.test(cleaned)
        ) {
          return ' ';
        }
        return ` ${normalizeServerAmpersandsForSpeech(cleaned)} `;
      });
    }

    s = s.replace(/(<[^>]+>|\|[^|\n]+\||\[[^\]\n]*\]|~[^~\n]+~)/g, ' ');
    s = s.replace(/\*([^*\n]+)\*/g, (_match, rawInner: string) => {
      const inner = rawInner.trim();
      if (!inner || /^canon(?:EliminatedId|IncomingId)\s*:/i.test(inner)) {
        return ' ';
      }
      if (SERVER_SFX_IN_PAREN_REGEX.test(inner)) {
        return ' ';
      }
      const looksLikeSpokenQuote = /["“”‘’?!]/.test(inner) || inner.split(/\s+/).length >= 6;
      if (!looksLikeSpokenQuote && SERVER_STAGE_DIRECTION_PAREN_REGEX.test(inner)) {
        return ' ';
      }
      return ` ${inner} `;
    });
    s = s.replace(SERVER_ALWAYS_STRIP_SFX_REGEX, ' ');

    let guard = 0;
    while (SERVER_LEADING_SFX_REGEX.test(s) && guard < 6) {
      guard++;
      s = s.replace(SERVER_LEADING_SFX_REGEX, ' ');
    }
    s = s
      .replace(SERVER_DELIMITED_SFX_REGEX, (_m, lead: string) => (lead === ',' ? ' ' : `${lead} `))
      .replace(SERVER_TRAILING_SFX_REGEX, '');

    s = normalizeServerAmpersandsForSpeech(s)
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

    if (/[a-z0-9]/i.test(s)) return s;
    const rescue = normalizeServerAmpersandsForSpeech(
      input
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
    return /[a-z0-9]/i.test(rescue) ? rescue : '';
  };

  const spokenDialogue = enforceMildProfanityFilter(stripAllSfxAndCues(raw));
  const emotion = (opts?.emotion || 'confident').toLowerCase();
  const gesture = (opts?.gesture || 'idle').toLowerCase();

  const flashTtsText =
    injectHiddenNaturalPauses(spokenDialogue, emotion, gesture, opts?.mannerism) || spokenDialogue;
  const liveTtsText = flashTtsText || spokenDialogue;

  const emotionStyle = buildEmotionAcousticStyle(
    emotion,
    gesture,
    opts?.isConfessional,
    opts?.mannerism
  );

  return {
    spokenDialogue,
    flashTtsText,
    liveTtsText,
    cueNotes: emotionStyle,
  };
}

function sanitizeCharacterDialogueOnly(raw: string): string {
  return prepareDialogueAndCueNotes(raw).spokenDialogue;
}

// Persistent two-tier 24kHz 16-bit mono PCM cache (in-memory LRU + /tmp disk cache across restarts)
const DISK_CACHE_DIR = '/tmp/bgm_tts_pcm_v11';
try {
  fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
} catch {
  // ignore if read-only tmp
}

/**
 * Broadcast-grade 16-bit signed LE mono PCM loudness normalizer for complete turns.
 * Boosts quiet/husky Live turns (e.g. contralto & low-register reads) up to crisp, loud studio presence
 * with soft-knee limiting so every single character is 100% clearly audible with zero clipping.
 * Strictly returns an even-byte-length Buffer (2-byte Int16LE aligned).
 */
function normalizePcm16MonoBuffer(rawPcm: Buffer): Buffer {
  const usableBytes = rawPcm.length - (rawPcm.length % 2);
  if (usableBytes < 4) return Buffer.alloc(0);
  const totalSamples = usableBytes / 2;

  // Trim excessive leading/trailing dead silence while preserving clean natural breath margins
  // (prevents 2+ seconds of trailing zero-silence from stalling turns or triggering watchdogs)
  const silenceThreshold = 140;
  let firstActive = -1;
  let lastActive = -1;
  for (let i = 0; i < totalSamples; i++) {
    const abs = Math.abs(rawPcm.readInt16LE(i * 2));
    if (abs >= silenceThreshold) {
      if (firstActive === -1) firstActive = i;
      lastActive = i;
    }
  }

  let trimmedPcm = rawPcm.subarray(0, usableBytes);
  if (firstActive !== -1 && lastActive > firstActive) {
    // Keep up to 80ms (1920 samples) leading breath and 140ms (3360 samples) natural tail
    const startSample = Math.max(0, firstActive - 1920);
    const endSample = Math.min(totalSamples, lastActive + 3360);
    if (endSample - startSample >= 600) {
      trimmedPcm = rawPcm.subarray(startSample * 2, endSample * 2);
    }
  }

  const trimmedBytes = trimmedPcm.length - (trimmedPcm.length % 2);
  if (trimmedBytes < 4) return Buffer.alloc(0);
  const sampleCount = trimmedBytes / 2;

  let sumSq = 0;
  let activeFrames = 0;
  let peak = 0;
  for (let i = 0; i < sampleCount; i++) {
    const s = trimmedPcm.readInt16LE(i * 2);
    const abs = Math.abs(s);
    if (abs > peak) peak = abs;
    // Only include non-silent frames in RMS calculation so natural pauses don't skew loudness
    if (abs > 260) {
      sumSq += s * s;
      activeFrames += 1;
    }
  }

  if (peak < 120) return trimmedPcm.subarray(0, trimmedBytes);

  const rms = Math.sqrt(sumSq / Math.max(1, activeFrames || sampleCount));
  const targetRms = 7400; // ~ -12.9 dBFS crisp, loud broadcast speech
  const targetPeak = 30500; // ~ -0.6 dBFS ceiling

  let gain = rms > 100 ? targetRms / rms : targetPeak / peak;
  gain = Math.max(1.0, Math.min(3.8, gain));
  if (peak * gain > 33500) {
    gain = Math.max(1.0, 30800 / peak);
  }

  if (Math.abs(gain - 1.0) < 0.05) {
    return trimmedPcm.subarray(0, trimmedBytes);
  }

  const out = Buffer.allocUnsafe(trimmedBytes);
  for (let i = 0; i < sampleCount; i++) {
    let amplified = trimmedPcm.readInt16LE(i * 2) * gain;
    if (amplified > 28000) {
      amplified = 28000 + Math.tanh((amplified - 28000) / 6000) * 4200;
    } else if (amplified < -28000) {
      amplified = -28000 + Math.tanh((amplified + 28000) / 6000) * 4200;
    }
    const clamped = Math.max(-32767, Math.min(32767, Math.round(amplified)));
    out.writeInt16LE(clamped, i * 2);
  }
  return out;
}

/**
 * Uniform soft-limited presence boost for progressive streaming chunks.
 * Uses a fixed 1.32x gain (never variable per-chunk RMS) so live streaming has zero volume pumping
 * and strictly preserves 2-byte Int16LE sample alignment.
 */
function boostLiveStreamChunk(evenPcm: Buffer): Buffer {
  const usableBytes = evenPcm.length - (evenPcm.length % 2);
  if (usableBytes < 2) return Buffer.alloc(0);
  const sampleCount = usableBytes / 2;
  const out = Buffer.allocUnsafe(usableBytes);
  const liveGain = 1.85;
  for (let i = 0; i < sampleCount; i++) {
    let amplified = evenPcm.readInt16LE(i * 2) * liveGain;
    if (amplified > 25500) {
      amplified = 25500 + Math.tanh((amplified - 25500) / 8000) * 6500;
    } else if (amplified < -25500) {
      amplified = -25500 + Math.tanh((amplified + 25500) / 8000) * 6500;
    }
    const clamped = Math.max(-32767, Math.min(32767, Math.round(amplified)));
    out.writeInt16LE(clamped, i * 2);
  }
  return out;
}

const pcmMemoryCache = new Map<string, Buffer>();
const MAX_PCM_MEMORY_ITEMS = 600;

function makeCacheHash(
  characterId: string,
  voiceName: string,
  spokenDialogue: string,
  emotion = 'confident',
  mannerism = '',
  styleFingerprint = '',
  pitchOffset?: number,
  speakingRate?: number
): string {
  const normalized = spokenDialogue.toLowerCase().trim();
  const normEmotion = emotion.toLowerCase().trim() || 'confident';
  const normMannerism = mannerism.toLowerCase().trim() || 'none';
  const normStyle = styleFingerprint.slice(0, 160).toLowerCase().trim();
  const pitchTag = typeof pitchOffset === 'number' && Number.isFinite(pitchOffset) ? pitchOffset.toFixed(2) : '1.00';
  const rateTag = typeof speakingRate === 'number' && Number.isFinite(speakingRate) ? speakingRate.toFixed(2) : '1.00';
  return crypto
    .createHash('sha1')
    .update(`v11::${characterId}::${voiceName}::p${pitchTag}::r${rateTag}::${normEmotion}::${normMannerism}::${normStyle}::${normalized}`)
    .digest('hex');
}

function isPcmBufferAudible(pcm: Buffer, minBytes = 1200, minPeak = 160): boolean {
  const usable = pcm.length - (pcm.length % 2);
  if (usable < minBytes) return false;
  let peak = 0;
  for (let i = 0; i < usable; i += 8) {
    const abs = Math.abs(pcm.readInt16LE(i));
    if (abs > peak) peak = abs;
    if (peak >= minPeak) return true;
  }
  return peak >= minPeak;
}

function getCachedPcm(hash: string): Buffer | null {
  const mem = pcmMemoryCache.get(hash);
  if (mem && mem.length > 800) {
    const evenLen = mem.length - (mem.length % 2);
    const aligned = evenLen === mem.length ? mem : mem.subarray(0, evenLen);
    if (isPcmBufferAudible(aligned, 1200, 150)) {
      pcmMemoryCache.delete(hash);
      pcmMemoryCache.set(hash, aligned);
      return aligned;
    }
    pcmMemoryCache.delete(hash);
  }
  try {
    const filePath = path.join(DISK_CACHE_DIR, `${hash}.pcm`);
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      const evenLen = buf.length - (buf.length % 2);
      if (evenLen > 800) {
        const aligned = evenLen === buf.length ? buf : buf.subarray(0, evenLen);
        if (isPcmBufferAudible(aligned, 1200, 150)) {
          saveCachedPcmToMem(hash, aligned);
          return aligned;
        }
        // Purge corrupted/silent cached clip from disk so it regenerates cleanly
        try {
          fs.unlinkSync(filePath);
        } catch {
          // ignore
        }
      }
    }
  } catch {
    // ignore disk read errors
  }
  return null;
}

function saveCachedPcmToMem(hash: string, pcm: Buffer): void {
  if (pcmMemoryCache.size >= MAX_PCM_MEMORY_ITEMS) {
    const oldest = pcmMemoryCache.keys().next().value;
    if (oldest) pcmMemoryCache.delete(oldest);
  }
  pcmMemoryCache.set(hash, pcm);
}

function saveCachedPcm(hash: string, rawPcm: Buffer): Buffer {
  if (rawPcm.length <= 800) return rawPcm.subarray(0, rawPcm.length - (rawPcm.length % 2));
  const normalized = normalizePcm16MonoBuffer(rawPcm);
  if (!isPcmBufferAudible(normalized, 1200, 150)) return normalized;
  saveCachedPcmToMem(hash, normalized);
  try {
    const filePath = path.join(DISK_CACHE_DIR, `${hash}.pcm`);
    fs.writeFile(filePath, normalized, () => {});
  } catch {
    // ignore disk write errors
  }
  return normalized;
}

/**
 * Wraps raw 24kHz, 16-bit signed little-endian mono PCM into a standard 44-byte RIFF WAV file.
 */
function wrapPcm24kMonoToWav(pcmBuffer: Buffer): Buffer {
  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length - (pcmBuffer.length % 2);

  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer.subarray(0, dataSize)]);
}

const FEMALE_STUDIO_VOICES = new Set([
  'Achernar',
  'Aoede',
  'Autonoe',
  'Callirrhoe',
  'Despina',
  'Erinome',
  'Gacrux',
  'Kore',
  'Laomedeia',
  'Leda',
  'Pulcherrima',
  'Sulafat',
  'Vindemiatrix',
  'Zephyr',
]);
const MALE_STUDIO_VOICES = new Set([
  'Achird',
  'Algenib',
  'Algieba',
  'Alnilam',
  'Charon',
  'Enceladus',
  'Fenrir',
  'Iapetus',
  'Orus',
  'Puck',
  'Rasalgethi',
  'Sadachbia',
  'Sadaltager',
  'Schedar',
  'Umbriel',
  'Zubenelgenubi',
]);
const ALLOWED_STUDIO_VOICES = new Set<string>([
  ...FEMALE_STUDIO_VOICES,
  ...MALE_STUDIO_VOICES,
]);

type LiveWorkerVoiceName = 'Kore' | 'Zephyr' | 'Aoede' | 'Leda' | 'Fenrir' | 'Puck' | 'Charon';
type CoreFlashVoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

const AFRICAN_AMERICAN_MALE_IDS = new Set<string>([
  'khalil',
  'trey',
  'malik',
  'raven',
  'darius',
  'marcus',
  'julian',
  'nasir',
  'devonte',
  'jaden',
  'mateo',
  'romeo',
  'devon',
  'miles',
]);
const ALL_MALE_CHARACTER_IDS = new Set<string>([
  ...AFRICAN_AMERICAN_MALE_IDS,
  'axel',
  'executive',
  'unknown_caller',
  'mysterious_voice',
  'investor_1',
  'investor_3',
]);

function normalizeServerCharacterId(rawId: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .toLowerCase()
    .replace(/^audition_/, '');
  if (cleaned === 'nylah' || cleaned === 'nyny') return 'amara';
  if (cleaned === 'shea' || cleaned === 'tyshea') return 'monique';
  if (cleaned === 'roxanne') return 'roxie';
  if (cleaned === 'racquel') return 'raquel';
  if (cleaned === 'ty' || cleaned.startsWith('ty_poet')) return 'ty_poet';
  if (cleaned === 'mary' || cleaned.startsWith('mary_poet')) return 'mary_poet';
  if (cleaned === 'dezi' || cleaned.startsWith('dezi_')) return 'dezi_comedian';
  if (cleaned === 'letta' || cleaned.startsWith('letta_')) return 'letta_comedian';
  if (
    cleaned === 'host' ||
    cleaned === 'broadcast' ||
    cleaned === 'reunion_host' ||
    cleaned === 'show_narrator'
  ) {
    return 'narrator';
  }
  return cleaned;
}

function mapVoiceToLiveWorker(voice: string): LiveWorkerVoiceName {
  if (
    voice === 'Kore' ||
    voice === 'Zephyr' ||
    voice === 'Aoede' ||
    voice === 'Leda' ||
    voice === 'Fenrir' ||
    voice === 'Puck' ||
    voice === 'Charon'
  ) {
    return voice;
  }
  if (MALE_STUDIO_VOICES.has(voice)) {
    if (voice === 'Algenib' || voice === 'Algieba' || voice === 'Alnilam' || voice === 'Orus') {
      return 'Fenrir';
    }
    if (voice === 'Iapetus' || voice === 'Rasalgethi' || voice === 'Schedar') {
      return 'Puck';
    }
    return 'Charon';
  }
  // Balanced 4-way female Live worker mapping so contrasting cast voices never collide:
  // Kore: Kore, Gacrux (Tyshea), Sulafat, Pulcherrima
  // Zephyr: Zephyr (Sasha), Laomedeia, Autonoe
  // Leda: Leda, Achernar, Erinome
  // Aoede: Aoede, Despina, Vindemiatrix, Callirrhoe
  if (voice === 'Gacrux' || voice === 'Sulafat' || voice === 'Pulcherrima') {
    return 'Kore';
  }
  if (voice === 'Laomedeia' || voice === 'Autonoe') {
    return 'Zephyr';
  }
  if (voice === 'Achernar' || voice === 'Erinome') {
    return 'Leda';
  }
  return 'Aoede';
}

function mapVoiceToCoreFlashFallback(voice: string): CoreFlashVoiceName {
  const live = mapVoiceToLiveWorker(voice);
  if (live === 'Aoede') return 'Kore';
  if (live === 'Leda') return 'Zephyr';
  return live;
}

function resolveAuthoritativeVoiceAndPersona(params: {
  characterId: string;
  requestedVoiceName: string;
  stylePrompt: string;
  cueNotes: string;
  pitchOffset?: number;
  speakingRate?: number;
}): {
  selectedVoice: string;
  urbanPersona: string;
} {
  const normId = normalizeServerCharacterId(params.characterId);
  const isAnyMale = ALL_MALE_CHARACTER_IDS.has(normId);
  const isAaMale = AFRICAN_AMERICAN_MALE_IDS.has(normId);
  const isYouthMale = normId === 'devon' || normId === 'miles';

  let selectedVoice = ALLOWED_STUDIO_VOICES.has(params.requestedVoiceName)
    ? params.requestedVoiceName
    : isAnyMale
      ? isYouthMale
        ? 'Puck'
        : 'Charon'
      : 'Kore';

  // Enforce strict sex match while preserving all 30 unique studio voices
  if (isAnyMale && !MALE_STUDIO_VOICES.has(selectedVoice)) {
    selectedVoice = isYouthMale ? 'Puck' : 'Charon';
  } else if (!isAnyMale && MALE_STUDIO_VOICES.has(selectedVoice)) {
    selectedVoice = 'Kore';
  }

  const isMaleVoice = isAnyMale || MALE_STUDIO_VOICES.has(selectedVoice);
  const hasDetailedPersona = /Speaker persona:/i.test(params.stylePrompt || '');

  const vocalGuardrail = hasDetailedPersona
    ? isAaMale && !isYouthMale
      ? 'Maintain authentic African-American masculine vocal resonance matching the exact age and regional heritage above—never feminine.'
      : isMaleVoice
        ? 'Maintain natural masculine vocal resonance matching the exact age and regional heritage above.'
        : 'Preserve the exact age, vocal texture, pitch register, speaking tempo, cultural heritage, and bilingual pronunciation described above.'
    : isAaMale && !isYouthMale
      ? 'Voice identity: Authentic African American male with rich, grounded masculine resonance and natural regional cadence.'
      : isMaleVoice
        ? 'Voice identity: Authentic urban American male with natural pacing matching the character age.'
        : 'Voice identity: Authentic expressive female speaker matching the exact character age and background.';

  let acousticDirection = '';
  if (typeof params.pitchOffset === 'number' && Number.isFinite(params.pitchOffset) && !/Vocal pitch register:/i.test(params.stylePrompt || '')) {
    if (!isMaleVoice) {
      if (params.pitchOffset <= 0.90) {
        acousticDirection += ' Keep vocal register deeply grounded in a rich low alto tone.';
      } else if (params.pitchOffset >= 1.12) {
        acousticDirection += ' Keep vocal register noticeably bright, sharp, and elevated in a higher soprano-mezzo tone.';
      }
    } else if (params.pitchOffset <= 0.80) {
      acousticDirection += ' Keep vocal register deep and resonant in a low bass-baritone.';
    } else if (params.pitchOffset >= 0.96) {
      acousticDirection += ' Keep vocal register lighter and brighter in an energetic youthful tenor-baritone.';
    }
  }
  if (typeof params.speakingRate === 'number' && Number.isFinite(params.speakingRate) && !/Speaking tempo:/i.test(params.stylePrompt || '')) {
    if (params.speakingRate <= 0.94) {
      acousticDirection += ' Speak at a steady, measured, deliberate pace.';
    } else if (params.speakingRate >= 1.06) {
      acousticDirection += ' Speak at a brisk, punchy, energetic pace.';
    }
  }

  const cleanStylePrompt = (params.stylePrompt || '')
    .replace(/(\*[^*\n]+\*|\[[^\]\n]*\]|~[^~\n]+~|<[^>]+>|\|[^|\n]+\|)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const urbanPersona = `${cleanStylePrompt}${acousticDirection} ${params.cueNotes} ${vocalGuardrail} Speak clearly into the studio mic with natural human breath, expressive timing, authentic bilingual/regional pronunciation, and zero robotic flatness. Speak ONLY the literal scripted dialogue words—never vocalize sound effects, action verbs, or stage directions aloud.`.trim();

  return { selectedVoice, urbanPersona };
}

const LIVE_VOICE_ACTOR_INSTRUCTION =
  'You are a professional voice actor performing scripted character lines for an urban American reality-TV drama series. ' +
  'Speak ONLY the exact spoken dialogue words written after DIALOGUE: verbatim from the very first word to the very last word. ' +
  'Never speak or vocalize sound effects, action cues, or stage directions aloud (never say words like lip smack, teeth smack, sigh, gasp, scoff, laugh, chuckle, clap, snap, or mic drop unless they are part of normal spoken sentences in DIALOGUE:). ' +
  'Never skip, truncate, summarize, or paraphrase any scripted words. ' +
  'Perform loud, clear, and close to the studio mic with 100% authentic human warmth, natural urban street cadence, sharp comedic timing, and the exact vocal attitude described in PERSONA:.';

const LIVE_AA_MALE_ACTOR_INSTRUCTION =
  'You are an African American male voice actor with a rich, grounded Black American masculine baritone voice performing scripted character lines for an urban reality-TV drama series. ' +
  'Always maintain a natural, deep African American male vocal timbre with warm chest resonance and authentic African-American cadence—never sound bright, high-pitched, theatrical, or feminine. ' +
  'Speak ONLY the exact spoken dialogue words written after DIALOGUE: verbatim from the very first word to the very last word. ' +
  'Never speak or vocalize sound effects, action cues, or stage directions aloud. ' +
  'Never skip, truncate, summarize, or paraphrase any scripted words. ' +
  'Perform loud, clear, and close to the studio mic following the exact regional flavor in PERSONA:.';

interface LiveTurnResult {
  pcm: Buffer;
  completedCleanly: boolean;
}

interface LiveTurnRequest {
  persona: string;
  dialogue: string;
  priority?: 'high' | 'prefetch';
  onChunk: (chunk: Buffer) => void;
  resolve: (result: LiveTurnResult) => void;
  reject: (err: Error) => void;
}

/**
 * Persistent warm Gemini Live voice session worker (`gemini-3.8-live` with fallback to `gemini-3.1-flash-live-preview`).
 * Delivers sub-550ms first-chunk streaming audio with strict 2-byte PCM alignment and liveness-aware watchdogs
 * so long dramatic monologues never get cut off mid-sentence or cache truncated partials!
 */
class WarmLiveVoiceWorker {
  private voiceName: LiveWorkerVoiceName;
  private sessionPromise: Promise<any> | null = null;
  private sessionRef: any = null;
  private activeJob: {
    req: LiveTurnRequest;
    chunks: Buffer[];
    carryByte: number | null;
    maxCeilingTimeoutId: NodeJS.Timeout;
    firstChunkTimeoutId: NodeJS.Timeout | null;
    inactivityTimeoutId: NodeJS.Timeout | null;
    bumpInactivity: () => void;
    clearTimers: () => void;
  } | null = null;
  private queue: LiveTurnRequest[] = [];
  private isProcessing = false;
  private turnsCompletedOnSession = 0;
  private idleTimer: NodeJS.Timeout | null = null;

  constructor(voiceName: LiveWorkerVoiceName) {
    this.voiceName = voiceName;
  }

  public isBusy(): boolean {
    return this.isProcessing || this.queue.length > 0;
  }

  public preconnect(): void {
    void this.ensureSession().catch(() => {});
  }

  private resetSession(): void {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    const old = this.sessionRef;
    this.sessionRef = null;
    this.sessionPromise = null;
    this.turnsCompletedOnSession = 0;
    if (old) {
      try {
        old.close();
      } catch {
        // ignore close errors
      }
    }
  }

  private bumpIdleTimer(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      if (!this.isProcessing && this.queue.length === 0) {
        this.resetSession();
      }
    }, 180_000);
  }

  private async ensureSession(): Promise<any> {
    if (this.sessionRef && this.turnsCompletedOnSession < 4) {
      return this.sessionRef;
    }
    if (this.turnsCompletedOnSession >= 4) {
      this.resetSession();
    }
    if (this.sessionPromise) {
      return this.sessionPromise;
    }

    const ai = getAiClient();
    if (!ai) {
      throw new Error('Gemini API key is not configured.');
    }

    this.sessionPromise = (async () => {
      const modelsToTry = ['gemini-3.8-live', 'gemini-3.1-flash-live-preview'];
      let lastErr: unknown = null;

      for (const modelName of modelsToTry) {
        let connectTimedOut = false;
        let connectTimer: NodeJS.Timeout | null = null;
        try {
          const connectPromise = ai.live.connect({
            model: modelName,
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: this.voiceName },
                },
              },
              systemInstruction:
                this.voiceName === 'Fenrir' || this.voiceName === 'Charon'
                  ? LIVE_AA_MALE_ACTOR_INSTRUCTION
                  : LIVE_VOICE_ACTOR_INSTRUCTION,
            },
            callbacks: {
              onmessage: (message: LiveServerMessage) => {
                const job = this.activeJob;
                if (!job) return;
                const parts = message.serverContent?.modelTurn?.parts ?? [];
                for (const part of parts) {
                  if (part.inlineData?.data) {
                    const rawBytes = Buffer.from(part.inlineData.data, 'base64');
                    if (rawBytes.length > 0) {
                      if (job.firstChunkTimeoutId) {
                        clearTimeout(job.firstChunkTimeoutId);
                        job.firstChunkTimeoutId = null;
                      }
                      job.bumpInactivity();

                      let combined: Buffer;
                      if (job.carryByte !== null) {
                        combined = Buffer.allocUnsafe(rawBytes.length + 1);
                        combined[0] = job.carryByte;
                        rawBytes.copy(combined, 1);
                        job.carryByte = null;
                      } else {
                        combined = rawBytes;
                      }

                      if (combined.length % 2 === 1) {
                        job.carryByte = combined[combined.length - 1];
                        combined = combined.subarray(0, combined.length - 1);
                      }

                      if (combined.length >= 2) {
                        job.chunks.push(combined);
                        job.req.onChunk(combined);
                      }
                    }
                  }
                }
                if (message.serverContent?.turnComplete) {
                  job.clearTimers();
                  const full = Buffer.concat(job.chunks);
                  this.activeJob = null;
                  this.turnsCompletedOnSession += 1;
                  if (full.length >= 1600) {
                    job.req.resolve({ pcm: full, completedCleanly: true });
                  } else {
                    job.req.reject(new Error('Live voice turn returned empty/short audio'));
                  }
                }
              },
              onerror: (err: any) => {
                const job = this.activeJob;
                this.activeJob = null;
                this.resetSession();
                if (job) {
                  job.clearTimers();
                  job.req.reject(
                    new Error(err?.message || 'Live voice WebSocket error')
                  );
                }
              },
              onclose: () => {
                const job = this.activeJob;
                this.activeJob = null;
                this.sessionRef = null;
                this.sessionPromise = null;
                if (job) {
                  job.clearTimers();
                  const partial = Buffer.concat(job.chunks);
                  if (partial.length > 3600) {
                    job.req.resolve({ pcm: partial, completedCleanly: false });
                  } else {
                    job.req.reject(new Error('Live voice session closed mid-turn'));
                  }
                }
              },
            },
          });

          const connected = await Promise.race([
            connectPromise,
            new Promise<never>((_, reject) => {
              connectTimer = setTimeout(() => {
                connectTimedOut = true;
                reject(new Error(`Live voice connect timed out (${modelName})`));
              }, 6000);
            }),
          ]);
          if (connectTimer) clearTimeout(connectTimer);
          if (connectTimedOut) {
            try {
              connected.close();
            } catch {
              // ignore
            }
            throw new Error(`Live voice connect timed out (${modelName})`);
          }

          this.sessionRef = connected;
          this.turnsCompletedOnSession = 0;
          this.bumpIdleTimer();
          return connected;
        } catch (err) {
          if (connectTimer) clearTimeout(connectTimer);
          lastErr = err;
        }
      }
      this.sessionPromise = null;
      throw lastErr instanceof Error ? lastErr : new Error('Unable to connect Gemini Live voice worker');
    })();

    return this.sessionPromise;
  }

  public enqueueTurn(req: LiveTurnRequest): void {
    if (req.priority === 'high') {
      this.queue.unshift(req);
    } else {
      this.queue.push(req);
    }
    void this.drainQueue();
  }

  private async drainQueue(): Promise<void> {
    if (this.isProcessing || this.queue.length === 0) return;
    this.isProcessing = true;

    while (this.queue.length > 0) {
      const nextReq = this.queue.shift()!;
      let succeeded = false;
      const maxAttempts = nextReq.priority === 'prefetch' ? 1 : 2;

      for (let attempt = 0; attempt < maxAttempts && !succeeded; attempt++) {
        const emittedChunks: Buffer[] = [];
        try {
          const session = await this.ensureSession();
          const result = await new Promise<LiveTurnResult>((resolve, reject) => {
            const clearTimers = () => {
              if (!this.activeJob) return;
              clearTimeout(this.activeJob.maxCeilingTimeoutId);
              if (this.activeJob.firstChunkTimeoutId) {
                clearTimeout(this.activeJob.firstChunkTimeoutId);
                this.activeJob.firstChunkTimeoutId = null;
              }
              if (this.activeJob.inactivityTimeoutId) {
                clearTimeout(this.activeJob.inactivityTimeoutId);
                this.activeJob.inactivityTimeoutId = null;
              }
            };

            const firstChunkTimeoutId = setTimeout(() => {
              if (this.activeJob && this.activeJob.chunks.length === 0) {
                clearTimers();
                this.activeJob = null;
                this.resetSession();
                reject(new Error('Live voice first-chunk watchdog triggered'));
              }
            }, 5500);

            const maxCeilingMs = Math.max(
              32_000,
              Math.min(60_000, nextReq.dialogue.length * 145)
            );
            const maxCeilingTimeoutId = setTimeout(() => {
              if (this.activeJob) {
                clearTimers();
                const collected = Buffer.concat(this.activeJob.chunks);
                this.activeJob = null;
                this.resetSession();
                if (collected.length > 4800) {
                  resolve({ pcm: collected, completedCleanly: false });
                } else {
                  reject(new Error('Live voice turn exceeded max ceiling'));
                }
              }
            }, maxCeilingMs);

            const bumpInactivity = () => {
              if (!this.activeJob) return;
              if (this.activeJob.inactivityTimeoutId) {
                clearTimeout(this.activeJob.inactivityTimeoutId);
              }
              this.activeJob.inactivityTimeoutId = setTimeout(() => {
                if (!this.activeJob) return;
                clearTimers();
                const collected = Buffer.concat(this.activeJob.chunks);
                this.activeJob = null;
                this.resetSession();
                if (collected.length > 4800) {
                  resolve({ pcm: collected, completedCleanly: false });
                } else {
                  reject(new Error('Live voice stream stalled mid-turn'));
                }
              }, 7500);
            };

            this.activeJob = {
              req: {
                ...nextReq,
                onChunk: (evenRawChunk) => {
                  const boosted = boostLiveStreamChunk(evenRawChunk);
                  if (boosted.length >= 2) {
                    emittedChunks.push(boosted);
                    nextReq.onChunk(boosted);
                  }
                },
                resolve,
                reject,
              },
              chunks: [],
              carryByte: null,
              maxCeilingTimeoutId,
              firstChunkTimeoutId,
              inactivityTimeoutId: null,
              bumpInactivity,
              clearTimers,
            };

            session.sendRealtimeInput({
              text: `PERSONA: ${nextReq.persona}\nDIALOGUE: ${nextReq.dialogue}`,
            });
          });

          if (result.pcm.length >= 1600) {
            this.bumpIdleTimer();
            nextReq.resolve(result);
            succeeded = true;
          } else {
            this.resetSession();
          }
        } catch (err) {
          this.resetSession();
          const totalEmittedBytes = emittedChunks.reduce((sum, b) => sum + b.length, 0);
          if (totalEmittedBytes > 0) {
            // Audio was ALREADY emitted to the live stream — NEVER retry and speak the line twice!
            if (totalEmittedBytes >= 1200) {
              nextReq.resolve({
                pcm: Buffer.concat(emittedChunks),
                completedCleanly: false,
              });
            } else {
              nextReq.reject(err instanceof Error ? err : new Error('Voice stream ended early'));
            }
            succeeded = true;
          } else if (attempt >= maxAttempts - 1) {
            nextReq.reject(err instanceof Error ? err : new Error('Voice synthesis failed'));
            succeeded = true;
          }
        }
      }
    }

    this.isProcessing = false;
  }
}

// Strictly Isolated Foreground (3 per voice) + Background Prefetch Worker Pools so prefetches NEVER block active speech!
const foregroundWorkers: Record<LiveWorkerVoiceName, WarmLiveVoiceWorker[]> = {
  Kore: [
    new WarmLiveVoiceWorker('Kore'),
    new WarmLiveVoiceWorker('Kore'),
    new WarmLiveVoiceWorker('Kore'),
  ],
  Zephyr: [
    new WarmLiveVoiceWorker('Zephyr'),
    new WarmLiveVoiceWorker('Zephyr'),
    new WarmLiveVoiceWorker('Zephyr'),
  ],
  Aoede: [
    new WarmLiveVoiceWorker('Aoede'),
    new WarmLiveVoiceWorker('Aoede'),
    new WarmLiveVoiceWorker('Aoede'),
  ],
  Leda: [
    new WarmLiveVoiceWorker('Leda'),
    new WarmLiveVoiceWorker('Leda'),
    new WarmLiveVoiceWorker('Leda'),
  ],
  Fenrir: [
    new WarmLiveVoiceWorker('Fenrir'),
    new WarmLiveVoiceWorker('Fenrir'),
  ],
  Puck: [
    new WarmLiveVoiceWorker('Puck'),
    new WarmLiveVoiceWorker('Puck'),
  ],
  Charon: [
    new WarmLiveVoiceWorker('Charon'),
    new WarmLiveVoiceWorker('Charon'),
  ],
};

const prefetchWorkers: Record<LiveWorkerVoiceName, WarmLiveVoiceWorker> = {
  Kore: new WarmLiveVoiceWorker('Kore'),
  Zephyr: new WarmLiveVoiceWorker('Zephyr'),
  Aoede: new WarmLiveVoiceWorker('Aoede'),
  Leda: new WarmLiveVoiceWorker('Leda'),
  Fenrir: new WarmLiveVoiceWorker('Fenrir'),
  Puck: new WarmLiveVoiceWorker('Puck'),
  Charon: new WarmLiveVoiceWorker('Charon'),
};

let rrCounter = 0;

function pickWorker(voice: string, priority: 'high' | 'prefetch'): WarmLiveVoiceWorker {
  const workerVoice = mapVoiceToLiveWorker(voice);
  if (priority === 'prefetch') {
    // STRICT ISOLATION: Background prefetch NEVER borrows foreground workers!
    return prefetchWorkers[workerVoice];
  }
  const fgPool = foregroundWorkers[workerVoice];
  const freeFg = fgPool.find((w) => !w.isBusy());
  if (freeFg) return freeFg;
  if (!prefetchWorkers[workerVoice].isBusy()) return prefetchWorkers[workerVoice];
  rrCounter = (rrCounter + 1) % fgPool.length;
  return fgPool[rrCounter];
}

function getMinValidPcmBytes(dialogue: string): number {
  const cleanLen = dialogue.trim().length;
  if (cleanLen <= 8) return 1200; // >= 25ms for sharp 1-word exclamations ("Bet.", "Huh?", "No!")
  if (cleanLen <= 25) return 2400;
  return 4800; // >= 100ms of 24kHz mono 16-bit speech
}

function getMaxReasonablePcmBytes(dialogue: string): number {
  const cleanLen = Math.max(20, dialogue.trim().length);
  // Generous ceiling (minimum 20s @ 24kHz mono PCM) so slow dramatic narrator lines never slice mid-sentence
  return Math.max(960_000, cleanLen * 9600);
}

// Lightweight concurrency gate so background prefetches NEVER starve active foreground lines
const MAX_CONCURRENT_SERVER_PREFETCH = 2;
let activeServerPrefetches = 0;
interface ServerPrefetchWaiter {
  grant: () => void;
  bypassAsHighPriority: () => void;
}
const serverPrefetchWaiters: ServerPrefetchWaiter[] = [];

async function acquireServerPrefetchSlot(
  onWaiterRegistered?: (bypass: () => void) => void
): Promise<boolean> {
  if (activeServerPrefetches < MAX_CONCURRENT_SERVER_PREFETCH) {
    activeServerPrefetches += 1;
    return true;
  }
  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (acquiredSlot: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(waitTimeout);
      const idx = serverPrefetchWaiters.indexOf(waiter);
      if (idx !== -1) serverPrefetchWaiters.splice(idx, 1);
      if (acquiredSlot) {
        activeServerPrefetches += 1;
      }
      resolve(acquiredSlot);
    };
    const waiter: ServerPrefetchWaiter = {
      grant: () => finish(true),
      bypassAsHighPriority: () => finish(false),
    };
    const waitTimeout = setTimeout(() => {
      // Never let a background prefetch sit deadlocked in the queue forever
      finish(false);
    }, 10_000);
    serverPrefetchWaiters.push(waiter);
    onWaiterRegistered?.(waiter.bypassAsHighPriority);
  });
}

function releaseServerPrefetchSlot(): void {
  activeServerPrefetches = Math.max(0, activeServerPrefetches - 1);
  const next = serverPrefetchWaiters.shift();
  if (next) next.grant();
}

async function synthesizeViaFlashTtsStream(params: {
  model: 'gemini-3.8-flash-tts' | 'gemini-3.8-flash-lite-tts';
  voice: string;
  persona: string;
  flashTtsText: string;
  plainDialogue: string;
  priority?: 'high' | 'prefetch';
  onChunk: (chunk: Buffer) => void;
}): Promise<Buffer> {
  const ai = getAiClient();
  if (!ai) {
    throw new Error('Gemini API key is not configured.');
  }

  const coreFallbackVoice = mapVoiceToCoreFlashFallback(params.voice);
  const isPrefetch = params.priority === 'prefetch';
  const attempts: Array<{ voiceName: string; text: string }> = [];
  if (params.model === 'gemini-3.8-flash-tts') {
    attempts.push({ voiceName: params.voice, text: params.flashTtsText });
    // If vocal-burst tags (<breath>/<laugh>/<gasp>/|mhm|) caused a refusal/stall, retry the exact same voice with clean text
    if (!isPrefetch && params.flashTtsText !== params.plainDialogue) {
      attempts.push({ voiceName: params.voice, text: params.plainDialogue });
    }
    if (!isPrefetch && params.voice !== coreFallbackVoice) {
      attempts.push({ voiceName: coreFallbackVoice, text: params.plainDialogue });
    }
  } else {
    attempts.push({ voiceName: params.voice, text: params.plainDialogue });
    if (!isPrefetch && params.voice !== coreFallbackVoice) {
      attempts.push({ voiceName: coreFallbackVoice, text: params.plainDialogue });
    }
  }

  let lastErr: unknown = null;
  for (const attempt of attempts) {
    const activeVoiceName = attempt.voiceName;
    const minBytes = getMinValidPcmBytes(params.plainDialogue);
    const textToSpeak = attempt.text;

    const controller = new AbortController();
    const firstChunkMs = isPrefetch ? 7000 : 6000;
    const firstChunkWatchdog = setTimeout(() => controller.abort(), firstChunkMs);
    let totalWatchdog: NodeJS.Timeout | null = null;
    let gotFirstChunk = false;
    let emittedAnyToCaller = false;

    try {
      const partPayload = {
        text: textToSpeak,
        speechMetadata: {
          style: params.persona.slice(0, 1100),
        },
      };

      const responseStream = await ai.models.generateContentStream({
        model: params.model,
        contents: [
          {
            role: 'user',
            parts: [partPayload as any],
          },
        ],
        config: {
          abortSignal: controller.signal,
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: activeVoiceName },
            },
          },
        },
      });

      totalWatchdog = setTimeout(() => controller.abort(), 45_000);

      const rawChunks: Buffer[] = [];
      const emittedChunks: Buffer[] = [];
      let pendingInitialChunks: Buffer[] = [];
      let pendingInitialBytes = 0;
      let pendingInitialPeak = 0;
      let passedInitialThreshold = false;
      let carryByte: number | null = null;
      const initialCommitBytes = Math.min(4800, Math.max(2400, minBytes));

      for await (const chunk of responseStream) {
        const b64 = chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!b64) continue;
        const rawBytes = Buffer.from(b64, 'base64');
        if (rawBytes.length === 0) continue;

        if (!gotFirstChunk) {
          gotFirstChunk = true;
          clearTimeout(firstChunkWatchdog);
        }

        let combined: Buffer;
        if (carryByte !== null) {
          combined = Buffer.allocUnsafe(rawBytes.length + 1);
          combined[0] = carryByte;
          rawBytes.copy(combined, 1);
          carryByte = null;
        } else {
          combined = rawBytes;
        }

        if (combined.length % 2 === 1) {
          carryByte = combined[combined.length - 1];
          combined = combined.subarray(0, combined.length - 1);
        }

        if (combined.length >= 2) {
          rawChunks.push(combined);
          const boosted = boostLiveStreamChunk(combined);
          if (boosted.length >= 2) {
            if (!passedInitialThreshold) {
              pendingInitialChunks.push(boosted);
              pendingInitialBytes += boosted.length;
              if (pendingInitialPeak < 180) {
                for (let i = 0; i < boosted.length; i += 8) {
                  const abs = Math.abs(boosted.readInt16LE(i));
                  if (abs > pendingInitialPeak) pendingInitialPeak = abs;
                  if (pendingInitialPeak >= 180) break;
                }
              }
              // Only commit HTTP 200 OK stream headers once real audible speech is confirmed!
              if (pendingInitialBytes >= initialCommitBytes && pendingInitialPeak >= 160) {
                passedInitialThreshold = true;
                const flush = Buffer.concat(pendingInitialChunks);
                pendingInitialChunks = [];
                emittedChunks.push(flush);
                emittedAnyToCaller = true;
                params.onChunk(flush);
              }
            } else {
              emittedChunks.push(boosted);
              emittedAnyToCaller = true;
              params.onChunk(boosted);
            }
          }
        }
      }

      clearTimeout(firstChunkWatchdog);
      if (totalWatchdog) clearTimeout(totalWatchdog);

      const rawTotal = Buffer.concat(rawChunks);
      if (rawTotal.length < minBytes || !isPcmBufferAudible(rawTotal, minBytes, 150)) {
        throw new Error(`${params.model} returned insufficient or silent audio (${rawTotal.length} bytes)`);
      }
      if (pendingInitialChunks.length > 0) {
        const flush = Buffer.concat(pendingInitialChunks);
        emittedChunks.push(flush);
        emittedAnyToCaller = true;
        params.onChunk(flush);
      }
      return rawTotal;
    } catch (err) {
      clearTimeout(firstChunkWatchdog);
      if (totalWatchdog) clearTimeout(totalWatchdog);
      lastErr = err;
      // Only try next attempt/fallback if nothing was committed to the HTTP stream yet
      if (emittedAnyToCaller) {
        throw err instanceof Error ? err : new Error(`${params.model} streaming synthesis failed`);
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`${params.model} streaming synthesis failed`);
}

async function synthesizeViaLiveFallback(params: {
  voice: string;
  persona: string;
  dialogue: string;
  priority: 'high' | 'prefetch';
  onChunk: (chunk: Buffer) => void;
}): Promise<{ pcm: Buffer; completedCleanly: boolean }> {
  const minBytes = getMinValidPcmBytes(params.dialogue);
  const maxBytes = getMaxReasonablePcmBytes(params.dialogue);
  const worker = pickWorker(params.voice, params.priority);

  let pendingInitial: Buffer[] = [];
  let pendingBytes = 0;
  let pendingPeak = 0;
  let committed = false;
  const commitMinBytes = Math.min(4800, Math.max(2400, minBytes));

  const guardedOnChunk = (chunk: Buffer) => {
    if (committed) {
      params.onChunk(chunk);
      return;
    }
    pendingInitial.push(chunk);
    pendingBytes += chunk.length;
    if (pendingPeak < 160) {
      for (let i = 0; i < chunk.length; i += 8) {
        const abs = Math.abs(chunk.readInt16LE(i));
        if (abs > pendingPeak) pendingPeak = abs;
        if (pendingPeak >= 160) break;
      }
    }
    if (pendingBytes >= commitMinBytes && pendingPeak >= 160) {
      committed = true;
      const merged = Buffer.concat(pendingInitial);
      pendingInitial = [];
      params.onChunk(merged);
    }
  };

  const result = await new Promise<LiveTurnResult>((resolve, reject) => {
    worker.enqueueTurn({
      persona: params.persona,
      dialogue: params.dialogue,
      priority: params.priority,
      onChunk: guardedOnChunk,
      resolve,
      reject,
    });
  });

  if (result.pcm.length < minBytes || !isPcmBufferAudible(result.pcm, minBytes, 150)) {
    throw new Error(`Live voice returned short or silent audio (${result.pcm.length} bytes)`);
  }
  if (!committed && pendingInitial.length > 0) {
    committed = true;
    params.onChunk(Buffer.concat(pendingInitial));
    pendingInitial = [];
  }
  if (result.pcm.length > maxBytes) {
    return {
      pcm: result.pcm.subarray(0, maxBytes - (maxBytes % 2)),
      completedCleanly: false,
    };
  }
  return result;
}

// Broadcast deduplicator for identical in-flight synthesis requests
interface InFlightBroadcast {
  priority: 'high' | 'prefetch';
  startedAtMs: number;
  wakePrefetchWaiter?: () => void;
  chunksSoFar: Buffer[];
  subscribers: Set<{
    onChunk: (chunk: Buffer) => void;
    onDone: (full: Buffer) => void;
    onError: (err: Error) => void;
  }>;
}
const inFlightSyntheses = new Map<string, InFlightBroadcast>();

function synthesizeOrSubscribePcm(params: {
  cacheHash: string;
  voice: string;
  persona: string;
  dialogue: string;
  flashTtsText?: string;
  priority: 'high' | 'prefetch';
  onChunk?: (chunk: Buffer) => void;
}): Promise<Buffer> {
  const cached = getCachedPcm(params.cacheHash);
  if (cached) {
    params.onChunk?.(cached);
    return Promise.resolve(cached);
  }

  // Always attach to any existing in-flight synthesis for the exact same line (zero duplicate Gemini API calls!)
  const existing = inFlightSyntheses.get(params.cacheHash);
  if (existing && Date.now() - existing.startedAtMs < 24_000) {
    if (params.priority === 'high') {
      existing.priority = 'high';
      // If this synthesis was waiting in the background prefetch queue, promote and wake it IMMEDIATELY!
      if (existing.wakePrefetchWaiter) {
        const wake = existing.wakePrefetchWaiter;
        existing.wakePrefetchWaiter = undefined;
        wake();
      }
    }
    return new Promise<Buffer>((resolve, reject) => {
      for (const prev of existing.chunksSoFar) {
        params.onChunk?.(prev);
      }
      existing.subscribers.add({
        onChunk: (c) => params.onChunk?.(c),
        onDone: resolve,
        onError: reject,
      });
    });
  } else if (existing) {
    // Evict any stale/hung in-flight entry older than 24s so foreground speech can never get stuck behind it
    inFlightSyntheses.delete(params.cacheHash);
  }

  const broadcastKey = params.cacheHash;
  const broadcast: InFlightBroadcast = {
    priority: params.priority,
    startedAtMs: Date.now(),
    chunksSoFar: [],
    subscribers: new Set(),
  };
  inFlightSyntheses.set(broadcastKey, broadcast);

  return new Promise<Buffer>((resolve, reject) => {
    broadcast.subscribers.add({
      onChunk: (c) => params.onChunk?.(c),
      onDone: resolve,
      onError: reject,
    });

    const emitChunkToSubs = (chunk: Buffer) => {
      broadcast.chunksSoFar.push(chunk);
      for (const sub of broadcast.subscribers) {
        sub.onChunk(chunk);
      }
    };

    const flashText = params.flashTtsText || params.dialogue;
    const isPrefetch = params.priority === 'prefetch';

    void (async () => {
      let acquiredPrefetchSlot = false;
      try {
        if (isPrefetch && broadcast.priority === 'prefetch') {
          acquiredPrefetchSlot = await acquireServerPrefetchSlot((bypass) => {
            if (broadcast.priority === 'high') {
              bypass();
            } else {
              broadcast.wakePrefetchWaiter = bypass;
            }
          });
          broadcast.wakePrefetchWaiter = undefined;
          // Re-check cache in case another request finished while waiting in queue
          const warmCached = getCachedPcm(params.cacheHash);
          if (warmCached) {
            emitChunkToSubs(warmCached);
            inFlightSyntheses.delete(broadcastKey);
            for (const sub of broadcast.subscribers) {
              sub.onDone(warmCached);
            }
            return;
          }
        }

        let finalRawPcm: Buffer | null = null;
        let completedCleanly = false;
        const activePriority = broadcast.priority;

        // 1. Primary: Dedicated stateless Flagship Flash TTS (`gemini-3.8-flash-tts`) with Voice Design + zero multi-turn drift
        try {
          finalRawPcm = await synthesizeViaFlashTtsStream({
            model: 'gemini-3.8-flash-tts',
            voice: params.voice,
            persona: params.persona,
            flashTtsText: flashText,
            plainDialogue: params.dialogue,
            priority: activePriority,
            onChunk: (c) => {
              emitChunkToSubs(c);
            },
          });
          completedCleanly = true;
        } catch {
          // Only fall back to secondary models if we haven't already started audible streaming to subscribers
          if (broadcast.chunksSoFar.length > 0) {
            const partial = Buffer.concat(broadcast.chunksSoFar);
            if (
              partial.length >= getMinValidPcmBytes(params.dialogue) &&
              isPcmBufferAudible(partial, getMinValidPcmBytes(params.dialogue), 150)
            ) {
              finalRawPcm = partial;
              completedCleanly = false;
            } else {
              throw new Error('Primary TTS stream aborted prematurely');
            }
          }
        }

        // 2. Secondary: Fast dedicated Lite TTS (`gemini-3.8-flash-lite-tts`) — ONLY if zero chunks were committed yet
        if (!finalRawPcm && broadcast.chunksSoFar.length === 0) {
          try {
            finalRawPcm = await synthesizeViaFlashTtsStream({
              model: 'gemini-3.8-flash-lite-tts',
              voice: params.voice,
              persona: params.persona,
              flashTtsText: params.dialogue,
              plainDialogue: params.dialogue,
              priority: broadcast.priority,
              onChunk: (c) => {
                emitChunkToSubs(c);
              },
            });
            completedCleanly = true;
          } catch {
            if (broadcast.chunksSoFar.length > 0) {
              const partial = Buffer.concat(broadcast.chunksSoFar);
              if (
                partial.length >= getMinValidPcmBytes(params.dialogue) &&
                isPcmBufferAudible(partial, getMinValidPcmBytes(params.dialogue), 150)
              ) {
                finalRawPcm = partial;
                completedCleanly = false;
              } else {
                throw new Error('Secondary TTS stream aborted prematurely');
              }
            }
          }
        }

        // 3. Tertiary: Warm Gemini Live Voice Worker (`gemini-3.8-live`) — ONLY if zero chunks were committed yet
        if (!finalRawPcm && broadcast.chunksSoFar.length === 0) {
          const liveRes = await synthesizeViaLiveFallback({
            voice: params.voice,
            persona: params.persona,
            dialogue: params.dialogue,
            priority: broadcast.priority,
            onChunk: (c) => {
              emitChunkToSubs(c);
            },
          });
          finalRawPcm = liveRes.pcm;
          completedCleanly = liveRes.completedCleanly;
        }

        if (
          !finalRawPcm ||
          !isPcmBufferAudible(finalRawPcm, getMinValidPcmBytes(params.dialogue), 150)
        ) {
          throw new Error('TTS produced no playable audio');
        }

        inFlightSyntheses.delete(broadcastKey);
        const normalized = completedCleanly
          ? saveCachedPcm(params.cacheHash, finalRawPcm)
          : normalizePcm16MonoBuffer(finalRawPcm);
        for (const sub of broadcast.subscribers) {
          sub.onDone(normalized);
        }
      } catch (err) {
        inFlightSyntheses.delete(broadcastKey);
        const errorObj = err instanceof Error ? err : new Error('Voice synthesis failed');
        for (const sub of broadcast.subscribers) {
          sub.onError(errorObj);
        }
      } finally {
        broadcast.wakePrefetchWaiter = undefined;
        if (acquiredPrefetchSlot) {
          releaseServerPrefetchSlot();
        }
      }
    })();
  });
}

interface StripeStoreProduct {
  id: 'b2b_full_game_no_ads' | 'b2b_behind_the_scenes';
  name: string;
  tagline: string;
  description: string;
  priceDisplay: string;
  unitAmountCents: number;
  grantsAdFree: boolean;
  grantsFullGame: boolean;
  grantsVip: boolean;
  grantsWardrobePass: boolean;
  grantsBehindTheScenes: boolean;
  badge?: string;
}

const STRIPE_STORE_CATALOG: Record<StripeStoreProduct['id'], StripeStoreProduct> = {
  b2b_full_game_no_ads: {
    id: 'b2b_full_game_no_ads',
    name: 'Full Game Unlock',
    tagline: 'Season 1 (Ep 1–12) Free · Unlock All 25 Seasons & 300 Episodes',
    description:
      'Season 1 (Episodes 1–12) is free to play. Unlock the full game across all 25 seasons and 300 episodes, Executive Producer VIP badge, and all Designer Wardrobe outfits with a single one-time purchase.',
    priceDisplay: '$9.99',
    unitAmountCents: 999,
    grantsAdFree: true,
    grantsFullGame: true,
    grantsVip: true,
    grantsWardrobePass: true,
    grantsBehindTheScenes: false,
    badge: 'FULL GAME',
  },
  b2b_behind_the_scenes: {
    id: 'b2b_behind_the_scenes',
    name: 'Behind The Scenes: The Untold Stories',
    tagline: 'All 10 Exclusive Documentary Categories · 23 Scenes · 56 Cast Dossiers & Confessionals',
    description:
      'Unlock the complete Behind The Scenes: The Untold Stories expansion — including all 10 exclusive documentary categories, 23 voiced animated scenes, multi-perspective showdowns, secret tapes, and 56 character dossiers with uncut confessionals. Requires completing all 25 seasons (300 episodes) of Baddies to Boardrooms.',
    priceDisplay: '$4.99',
    unitAmountCents: 499,
    grantsAdFree: true,
    grantsFullGame: false,
    grantsVip: false,
    grantsWardrobePass: false,
    grantsBehindTheScenes: true,
    badge: 'BEHIND THE SCENES',
  },
};

function cleanEnvSecret(raw: string | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/^['"]|['"]$/g, '').trim();
}

function isStripeSecretKeyValue(val: string): boolean {
  return (
    val.startsWith('sk_live_') ||
    val.startsWith('sk_test_') ||
    val.startsWith('rk_live_') ||
    val.startsWith('rk_test_')
  );
}

function resolveStripeSecretKey(): string {
  const preferredNames = [
    'STRIPE_SECRET_KEY',
    'STRIPE_LIVE_SECRET_KEY',
    'STRIPE_API_KEY',
    'STRIPE_SECRET',
    'STRIPE_KEY',
    'STRIPE_PRIVATE_KEY',
    'STRIPE_LIVE_KEY',
    'STRIPE_TEST_SECRET_KEY',
    'STRIPE_TEST_KEY',
  ];

  for (const name of preferredNames) {
    const val = cleanEnvSecret(process.env[name]);
    if (isStripeSecretKeyValue(val)) {
      return val;
    }
  }

  // Fallback: detect any user-stored secret in process.env whose value is a Stripe secret/restricted key
  for (const [, rawVal] of Object.entries(process.env)) {
    const val = cleanEnvSecret(rawVal);
    if (isStripeSecretKeyValue(val)) {
      return val;
    }
  }

  return '';
}

function resolveStripeWebhookSecret(): string {
  const preferredNames = [
    'STRIPE_WEBHOOK_SECRET',
    'STRIPE_SIGNING_SECRET',
    'STRIPE_ENDPOINT_SECRET',
    'WEBHOOK_SECRET',
  ];

  for (const name of preferredNames) {
    const val = cleanEnvSecret(process.env[name]);
    if (val.startsWith('whsec_')) {
      return val;
    }
  }

  for (const [, rawVal] of Object.entries(process.env)) {
    const val = cleanEnvSecret(rawVal);
    if (val.startsWith('whsec_')) {
      return val;
    }
  }

  return '';
}

function isExpansion499EnvName(name: string): boolean {
  return /499|4_99|4\.99|BTS|BEHIND_THE_SCENES|UNTOLD|NO_ADS|AD_FREE|REMOVE_ADS/i.test(name);
}

function resolveStripeSecretKeyFor499(): string {
  const preferred499Names = [
    'STRIPE_SECRET_KEY_499',
    'STRIPE_499_SECRET_KEY',
    'STRIPE_499_KEY',
    'STRIPE_KEY_499',
    'STRIPE_BEHIND_THE_SCENES_SECRET_KEY',
    'STRIPE_BEHIND_THE_SCENES_KEY',
    'STRIPE_BTS_SECRET_KEY',
    'STRIPE_BTS_KEY',
    'STRIPE_NO_ADS_SECRET_KEY',
    'STRIPE_NO_ADS_KEY',
    'STRIPE_AD_FREE_KEY',
  ];

  for (const name of preferred499Names) {
    const val = cleanEnvSecret(process.env[name]);
    if (isStripeSecretKeyValue(val)) {
      return val;
    }
  }

  for (const [envName, rawVal] of Object.entries(process.env)) {
    if (!isExpansion499EnvName(envName)) continue;
    const val = cleanEnvSecret(rawVal);
    if (isStripeSecretKeyValue(val)) {
      return val;
    }
  }

  return '';
}

function resolveStripePriceIdFor499(): string {
  const preferredPriceNames = [
    'STRIPE_PRICE_ID_499',
    'STRIPE_499_PRICE_ID',
    'STRIPE_PRICE_499',
    'STRIPE_BEHIND_THE_SCENES_PRICE_ID',
    'STRIPE_BTS_PRICE_ID',
    'STRIPE_NO_ADS_PRICE_ID',
    'STRIPE_AD_FREE_PRICE_ID',
  ];

  for (const name of preferredPriceNames) {
    const val = cleanEnvSecret(process.env[name]);
    if (val.startsWith('price_')) {
      return val;
    }
  }

  for (const [envName, rawVal] of Object.entries(process.env)) {
    if (!isExpansion499EnvName(envName)) continue;
    const val = cleanEnvSecret(rawVal);
    if (val.startsWith('price_')) {
      return val;
    }
  }

  return '';
}

function getStripeClient(): Stripe | null {
  const key = resolveStripeSecretKey();
  if (!key) {
    return null;
  }
  return new Stripe(key);
}

function getStripeClientForProduct(productId: StripeStoreProduct['id']): Stripe | null {
  if (productId === 'b2b_behind_the_scenes') {
    const dedicatedKey = resolveStripeSecretKeyFor499();
    if (dedicatedKey) {
      return new Stripe(dedicatedKey);
    }
  }
  return getStripeClient();
}

function resolveSafeReturnBaseUrl(req: Request): string {
  const envUrl = (process.env.APP_URL || '').trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // fall back to request host
    }
  }
  const forwardedProto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
  const proto = forwardedProto === 'https' || forwardedProto === 'http' ? forwardedProto : req.protocol || 'https';
  const forwardedHost = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim();
  const rawHost = forwardedHost || req.get('host') || `localhost:${PORT}`;
  const cleanHost = rawHost.replace(/[^a-zA-Z0-9.:-]/g, '');
  return `${proto}://${cleanHost}`;
}

const verifiedWebhookSessions = new Map<string, { productId: StripeStoreProduct['id']; paidAt: number }>();

function recordVerifiedStripeSession(sessionId: string, productId: StripeStoreProduct['id']): void {
  if (verifiedWebhookSessions.size >= 2000 && !verifiedWebhookSessions.has(sessionId)) {
    const oldestKey = verifiedWebhookSessions.keys().next().value;
    if (oldestKey) verifiedWebhookSessions.delete(oldestKey);
  }
  verifiedWebhookSessions.set(sessionId, { productId, paidAt: Date.now() });
}

async function startServer() {
  const app = express();

  // Stripe Webhook (must be mounted BEFORE express.json() so signature verification receives the exact raw body)
  app.post(
    '/api/stripe/webhook',
    express.raw({ type: 'application/json' }),
    (req: Request, res: Response) => {
      const stripe = getStripeClient();
      const webhookSecret = resolveStripeWebhookSecret();
      if (!stripe || !webhookSecret) {
        return res.status(400).json({ error: 'Stripe webhook is not configured on this server.' });
      }
      const sig = req.headers['stripe-signature'];
      if (!sig || typeof sig !== 'string') {
        return res.status(400).json({ error: 'Missing stripe-signature header.' });
      }
      try {
        const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
        if (
          event.type === 'checkout.session.completed' ||
          event.type === 'checkout.session.async_payment_succeeded'
        ) {
          const session = event.data.object as Stripe.Checkout.Session;
          const productId = session.metadata?.productId as StripeStoreProduct['id'] | undefined;
          if (
            session.id &&
            session.payment_status === 'paid' &&
            productId &&
            Object.prototype.hasOwnProperty.call(STRIPE_STORE_CATALOG, productId)
          ) {
            recordVerifiedStripeSession(session.id, productId);
          }
        }
        return res.status(200).json({ received: true });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Webhook signature verification failed';
        return res.status(400).json({ error: msg });
      }
    }
  );

  app.use(express.json({ limit: '4mb' }));

  // Pre-connect backup Live voice workers quietly after boot
  if (getAiClient()) {
    setTimeout(() => {
      foregroundWorkers.Aoede[0].preconnect();
      foregroundWorkers.Kore[0].preconnect();
      foregroundWorkers.Charon[0].preconnect();
      foregroundWorkers.Fenrir[0].preconnect();
    }, 350);
  }

  // Google AdSense publisher authorization file (/ads.txt)
  app.get('/ads.txt', (_req: Request, res: Response) => {
    res
      .status(200)
      .set('Content-Type', 'text/plain; charset=utf-8')
      .set('Cache-Control', 'public, max-age=3600')
      .send('google.com, pub-6374737843991672, DIRECT, f08c47fec0942fa0\n');
  });

  // Search & AdSense crawler rules (/robots.txt) — explicitly allow Mediapartners-Google & Googlebot
  app.get('/robots.txt', (_req: Request, res: Response) => {
    res
      .status(200)
      .set('Content-Type', 'text/plain; charset=utf-8')
      .set('Cache-Control', 'public, max-age=3600')
      .send(
        'User-agent: Mediapartners-Google\nAllow: /\n\nUser-agent: Googlebot\nAllow: /\n\nUser-agent: *\nAllow: /\n'
      );
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    const ai = getAiClient();
    const stripe = getStripeClient();
    res.json({
      ok: true,
      aiConfigured: Boolean(ai),
      stripeConfigured: Boolean(stripe),
      mode: 'authentic-urban-flash-and-live-tts',
      cachedClips: pcmMemoryCache.size,
    });
  });

  // Public Stripe Storefront Config & Server-Authoritative Product Catalog
  app.get('/api/stripe/config', (_req: Request, res: Response) => {
    const key = resolveStripeSecretKey();
    const dedicated499Key = resolveStripeSecretKeyFor499();
    const priceId499 = resolveStripePriceIdFor499();
    const stripe = getStripeClient();
    const effectiveKey = key || dedicated499Key;
    const mode = !effectiveKey
      ? 'unconfigured'
      : effectiveKey.startsWith('sk_live_') || effectiveKey.startsWith('rk_live_')
        ? 'live'
        : 'test';
    res.json({
      configured: Boolean(stripe || dedicated499Key),
      mode,
      btsDedicatedKeyConfigured: Boolean(dedicated499Key),
      btsPriceIdLinked: Boolean(priceId499),
      products: Object.values(STRIPE_STORE_CATALOG),
    });
  });

  // Create Server-Authoritative Stripe Checkout Session (never trusts client amounts or redirect hosts)
  app.post('/api/stripe/create-checkout-session', async (req: Request, res: Response) => {
    try {
      const rawProductId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
      if (!Object.prototype.hasOwnProperty.call(STRIPE_STORE_CATALOG, rawProductId)) {
        return res.status(400).json({ error: 'Invalid product selected.' });
      }
      const product = STRIPE_STORE_CATALOG[rawProductId as StripeStoreProduct['id']];
      const stripe = getStripeClientForProduct(product.id);
      if (!stripe) {
        return res.status(503).json({
          error:
            'Stripe checkout is not yet active on this server. Add your STRIPE_SECRET_KEY in Settings -> Secrets to enable live payments.',
        });
      }

      const baseUrl = resolveSafeReturnBaseUrl(req);
      const dynamicLineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: product.unitAmountCents,
            product_data: {
              name: `Baddies to Boardrooms — ${product.name}`,
              description: product.description,
            },
          },
        },
      ];

      const linked499PriceId =
        product.id === 'b2b_behind_the_scenes' ? resolveStripePriceIdFor499() : '';

      const createSessionParams = (
        lineItems: Stripe.Checkout.SessionCreateParams.LineItem[]
      ): Stripe.Checkout.SessionCreateParams => ({
        mode: 'payment',
        line_items: lineItems,
        metadata: {
          productId: product.id,
          app: 'baddies_to_boardrooms',
        },
        success_url: `${baseUrl}/?stripe_status=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/?stripe_status=cancelled`,
      });

      let session: Stripe.Checkout.Session;
      if (linked499PriceId) {
        try {
          session = await stripe.checkout.sessions.create(
            createSessionParams([{ quantity: 1, price: linked499PriceId }])
          );
        } catch (priceErr) {
          console.warn(
            '[Stripe Checkout] Linked $4.99 price ID failed, falling back to server $4.99 price_data:',
            priceErr instanceof Error ? priceErr.message : 'price error'
          );
          session = await stripe.checkout.sessions.create(createSessionParams(dynamicLineItems));
        }
      } else {
        session = await stripe.checkout.sessions.create(createSessionParams(dynamicLineItems));
      }

      if (!session.url) {
        return res.status(500).json({ error: 'Stripe did not return a checkout URL.' });
      }

      return res.json({
        sessionId: session.id,
        url: session.url,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start Stripe Checkout';
      console.error('[Stripe Checkout Error]', msg);
      return res.status(500).json({ error: 'Unable to initialize Stripe Checkout right now.' });
    }
  });

  // Verify Completed Stripe Checkout Session directly with Stripe API before granting entitlements
  app.get('/api/stripe/verify-session', async (req: Request, res: Response) => {
    try {
      const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id.trim() : '';
      if (!/^cs_(test|live)_[A-Za-z0-9_]{8,140}$/.test(sessionId)) {
        return res.status(400).json({ verified: false, error: 'Invalid checkout session ID.' });
      }

      const cached = verifiedWebhookSessions.get(sessionId);
      if (cached) {
        return res.json({
          verified: true,
          sessionId,
          productId: cached.productId,
          product: STRIPE_STORE_CATALOG[cached.productId],
        });
      }

      const primaryStripe = getStripeClient();
      const dedicated499Key = resolveStripeSecretKeyFor499();
      const primaryKey = resolveStripeSecretKey();
      const expansionStripe =
        dedicated499Key && dedicated499Key !== primaryKey ? new Stripe(dedicated499Key) : null;

      if (!primaryStripe && !expansionStripe) {
        return res.status(503).json({ verified: false, error: 'Stripe is not configured.' });
      }

      let session: Stripe.Checkout.Session | null = null;
      let hadUpstreamError = false;
      const clientsToTry = [primaryStripe, expansionStripe].filter(
        (c): c is Stripe => Boolean(c)
      );
      for (const client of clientsToTry) {
        try {
          session = await client.checkout.sessions.retrieve(sessionId);
          if (session) break;
        } catch (retrieveErr: unknown) {
          const errObj = retrieveErr as { statusCode?: number; code?: string } | null;
          if (errObj?.statusCode !== 404 && errObj?.code !== 'resource_missing') {
            hadUpstreamError = true;
          }
        }
      }

      if (!session) {
        if (hadUpstreamError) {
          return res.status(503).json({
            verified: false,
            error: 'Could not reach Stripe right now. Please try verifying again shortly.',
          });
        }
        return res.status(404).json({ verified: false, error: 'Checkout session not found.' });
      }

      const productId = session.metadata?.productId as StripeStoreProduct['id'] | undefined;
      if (
        session.payment_status !== 'paid' ||
        !productId ||
        !Object.prototype.hasOwnProperty.call(STRIPE_STORE_CATALOG, productId)
      ) {
        return res.status(402).json({ verified: false, error: 'Payment has not been completed.' });
      }

      recordVerifiedStripeSession(session.id, productId);
      return res.json({
        verified: true,
        sessionId: session.id,
        productId,
        product: STRIPE_STORE_CATALOG[productId],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to verify Stripe session';
      console.error('[Stripe Verify Error]', msg);
      return res.status(500).json({ verified: false, error: 'Unable to verify checkout session.' });
    }
  });

  // Progressive Zero-Lag 24kHz PCM Streaming Character TTS Endpoint
  app.post('/api/tts-stream', async (req: Request, res: Response) => {
    try {
      const {
        text,
        characterId,
        voiceName = 'Kore',
        stylePrompt = '',
        pitchOffset,
        speakingRate,
        priority = 'high',
        emotion = 'confident',
        gesture = 'idle',
        mannerism = '',
        isConfessional = false,
      } = (req.body || {}) as {
        text?: string;
        characterId?: string;
        voiceName?: string;
        stylePrompt?: string;
        pitchOffset?: number;
        speakingRate?: number;
        priority?: 'high' | 'prefetch';
        emotion?: string;
        gesture?: string;
        mannerism?: string;
        isConfessional?: boolean;
      };

      if (!characterId || typeof characterId !== 'string') {
        res.status(400).json({ error: 'TTS is restricted strictly to cast characters.' });
        return;
      }
      if (!text || typeof text !== 'string') {
        res.status(400).json({ error: 'Character dialogue text is required.' });
        return;
      }

      const { spokenDialogue, flashTtsText, liveTtsText, cueNotes } = prepareDialogueAndCueNotes(
        text,
        { emotion, gesture, mannerism, isConfessional }
      );
      if (!spokenDialogue) {
        res.status(400).json({ error: 'No speakable character dialogue remained.' });
        return;
      }

      const { selectedVoice, urbanPersona } = resolveAuthoritativeVoiceAndPersona({
        characterId,
        requestedVoiceName: voiceName,
        stylePrompt,
        cueNotes,
        pitchOffset,
        speakingRate,
      });

      const cacheHash = makeCacheHash(
        characterId,
        selectedVoice,
        spokenDialogue,
        emotion,
        mannerism,
        stylePrompt,
        pitchOffset,
        speakingRate
      );
      const cachedPcm = getCachedPcm(cacheHash);
      if (cachedPcm) {
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('X-Sample-Rate', '24000');
        res.setHeader('X-Cache-Hit', 'true');
        res.setHeader('Cache-Control', 'no-store');
        res.end(cachedPcm);
        return;
      }

      if (!getAiClient()) {
        res.status(503).json({
          error: 'Gemini API key is required for authentic urban AI voices.',
        });
        return;
      }

      let responseClosed = false;
      let streamHeadersSent = false;
      res.on('close', () => {
        responseClosed = true;
      });

      const ensureStreamHeaders = () => {
        if (!streamHeadersSent && !responseClosed && !res.headersSent) {
          streamHeadersSent = true;
          res.setHeader('Content-Type', 'application/octet-stream');
          res.setHeader('X-Sample-Rate', '24000');
          res.setHeader('X-Cache-Hit', 'false');
          res.setHeader('Cache-Control', 'no-store');
          res.flushHeaders();
        }
      };

      await synthesizeOrSubscribePcm({
        cacheHash,
        voice: selectedVoice,
        persona: urbanPersona,
        dialogue: liveTtsText,
        flashTtsText,
        priority: priority === 'prefetch' ? 'prefetch' : 'high',
        onChunk: (chunk) => {
          if (!responseClosed && !res.writableEnded && chunk.length >= 2) {
            try {
              ensureStreamHeaders();
              res.write(chunk);
            } catch {
              responseClosed = true;
            }
          }
        },
      });

      if (!responseClosed && !res.writableEnded) {
        if (!streamHeadersSent) {
          res.status(500).json({ error: 'TTS produced zero audio chunks.' });
        } else {
          res.end();
        }
      }
    } catch (err: unknown) {
      if (!res.headersSent) {
        const message = err instanceof Error ? err.message : 'Streaming TTS failed';
        res.status(500).json({ error: message });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Unary WAV Character TTS Endpoint (shares exact same persistent cache & warm Live pool)
  app.post('/api/tts', async (req: Request, res: Response) => {
    try {
      const {
        text,
        characterId,
        voiceName = 'Kore',
        stylePrompt = '',
        pitchOffset,
        speakingRate,
        priority = 'high',
        emotion = 'confident',
        gesture = 'idle',
        mannerism = '',
        isConfessional = false,
      } = (req.body || {}) as {
        text?: string;
        characterId?: string;
        voiceName?: string;
        stylePrompt?: string;
        pitchOffset?: number;
        speakingRate?: number;
        priority?: 'high' | 'prefetch';
        emotion?: string;
        gesture?: string;
        mannerism?: string;
        isConfessional?: boolean;
      };

      if (!characterId || typeof characterId !== 'string') {
        res.status(400).json({ error: 'TTS is restricted strictly to cast characters.' });
        return;
      }
      if (!text || typeof text !== 'string') {
        res.status(400).json({ error: 'Character dialogue text is required.' });
        return;
      }

      const { spokenDialogue, flashTtsText, liveTtsText, cueNotes } = prepareDialogueAndCueNotes(
        text,
        { emotion, gesture, mannerism, isConfessional }
      );
      if (!spokenDialogue) {
        res.status(400).json({ error: 'No speakable character dialogue remained.' });
        return;
      }

      const { selectedVoice, urbanPersona } = resolveAuthoritativeVoiceAndPersona({
        characterId,
        requestedVoiceName: voiceName,
        stylePrompt,
        cueNotes,
        pitchOffset,
        speakingRate,
      });

      const cacheHash = makeCacheHash(
        characterId,
        selectedVoice,
        spokenDialogue,
        emotion,
        mannerism,
        stylePrompt,
        pitchOffset,
        speakingRate
      );
      const cachedPcm = getCachedPcm(cacheHash);
      if (cachedPcm) {
        const wav = wrapPcm24kMonoToWav(cachedPcm);
        res.json({
          audioBase64: wav.toString('base64'),
          mimeType: 'audio/wav',
          cached: true,
        });
        return;
      }

      if (!getAiClient()) {
        res.status(503).json({
          error: 'Gemini API key is required for authentic urban AI voices.',
        });
        return;
      }

      const fullPcm = await synthesizeOrSubscribePcm({
        cacheHash,
        voice: selectedVoice,
        persona: urbanPersona,
        dialogue: liveTtsText,
        flashTtsText,
        priority: priority === 'prefetch' ? 'prefetch' : 'high',
      });

      const wav = wrapPcm24kMonoToWav(fullPcm);
      res.json({
        audioBase64: wav.toString('base64'),
        mimeType: 'audio/wav',
        cached: false,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'TTS generation failed';
      res.status(500).json({ error: message });
    }
  });

  // Single Character Personality Reaction
  app.post('/api/character-react', async (req: Request, res: Response) => {
    try {
      const {
        characterName,
        characterId,
        archetypeTitle,
        slangList,
        attitudeSummary,
        situation,
        memorySummary,
      } = (req.body || {}) as {
        characterName?: string;
        characterId?: string;
        archetypeTitle?: string;
        slangList?: string[];
        attitudeSummary?: string;
        situation?: string;
        memorySummary?: string;
      };

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({ error: 'AI service unavailable' });
        return;
      }

      const normReactId = normalizeServerCharacterId(characterId || characterName || '');
      const isMaleSpeaker =
        ALL_MALE_CHARACTER_IDS.has(normReactId) ||
        AFRICAN_AMERICAN_MALE_IDS.has(normReactId);
      const voicePerspective = isMaleSpeaker
        ? 'Speak naturally as a real African American man—never use feminine self-references.'
        : 'Sound like a real person from a lively urban neighborhood—sharp humor, real confidence, zero robotic or corporate phrasing.';

      const systemInstruction = `You write 1-2 short, spontaneous, hilarious, authentic urban American street/reality-TV dialogue sentences for ${characterName || 'Carmen'} (${archetypeTitle || 'The Boss'}).
Personality & Attitude: ${attitudeSummary || 'Bold, witty, fearless urban icon.'}
Signature slang (use naturally, never forced): ${(slangList || []).join(', ')}.
Memory of past events: ${memorySummary || 'Fresh on the timeline.'}
Rules:
- Keep strictly under 28 words.
- ${voicePerspective}
- Keep strictly PG-13 / TV-14 prime-time reality-TV rating (MILD PROFANITY ONLY): natural reality-TV slang, bold attitude, shade, flirtatious glamour, and mild profanity (hell, damn, ass, shit, pissed, bullshit, screwed, badass, and "bitch" sparingly in dramatic baddie catchphrases) are allowed.
- STRICTLY BANNED: NEVER generate heavy explicit profanity, F-bombs, C-words, racial/homophobic/ableist slurs, or graphic sexual/explicit NSFW dialogue.
- Output ONLY the spoken line with no quotes, no speaker name, and no stage directions.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: `React in character to this event: ${situation || 'Someone just flexed a new upgrade.'}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const line = sanitizeCharacterDialogueOnly(response.text || '');
      res.json({ line });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Reaction generation failed';
      const isRateLimited = /429|resource_exhausted|quota|rate.?limit/i.test(message);
      const isUnavailable = /503|unavailable|high demand|overloaded/i.test(message);
      res.status(isRateLimited ? 429 : isUnavailable ? 503 : 500).json({ error: message });
    }
  });

  // Autonomous Multi-Character Back-and-Forth Conversation Generator
  app.post('/api/autonomous-banter', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        speakers?: Array<{
          id: string;
          name: string;
          archetype: string;
          attitude: string;
          slang: string[];
        }>;
        venueName?: string;
        speakerA?: { id: string; name: string; personality: string; slang: string[] };
        speakerB?: { id: string; name: string; personality: string; slang: string[] };
        topic?: string;
        memorySummary?: string;
      };

      const normalizedSpeakers =
        body.speakers && body.speakers.length >= 2
          ? body.speakers
          : body.speakerA && body.speakerB
            ? [
                {
                  id: body.speakerA.id,
                  name: body.speakerA.name,
                  archetype: body.speakerA.personality,
                  attitude: body.speakerA.personality,
                  slang: body.speakerA.slang || [],
                },
                {
                  id: body.speakerB.id,
                  name: body.speakerB.name,
                  archetype: body.speakerB.personality,
                  attitude: body.speakerB.personality,
                  slang: body.speakerB.slang || [],
                },
              ]
            : [];

      const ai = getAiClient();
      if (!ai || normalizedSpeakers.length < 2) {
        res.status(503).json({ error: 'AI banter unavailable' });
        return;
      }

      const castBrief = normalizedSpeakers
        .map((s) => {
          const isAaMale = AFRICAN_AMERICAN_MALE_IDS.has(normalizeServerCharacterId(s.id));
          const maleNote = isAaMale ? ' [African American Male]' : '';
          return `- ${s.id} (${s.name}${maleNote}, ${s.archetype}): ${s.attitude}. Slang: ${s.slang.join(', ')}`;
        })
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: `Generate a spontaneous 3-turn back-and-forth urban street reality-TV conversation inside ${body.venueName || 'the VIP Lounge'} between these characters about: "${body.topic || 'who really runs Baddies to Boardrooms today'}".
Characters:
${castBrief}
Recent Story Memory: ${body.memorySummary || 'Season 1 drama is heating up.'}`,
        config: {
          systemInstruction:
            'Write authentic, sharp, dramatic PG-13 / TV-14 prime-time reality-TV urban street and boardroom dialogue (MILD PROFANITY ONLY). Natural reality-TV slang, shade, bold late-night tension, and mild profanity (hell, damn, ass, shit, pissed, bullshit, screwed, badass, and "bitch" sparingly) are welcome where natural. STRICTLY BANNED: never use F-bombs, C-words, heavy explicit profanity, slurs, or graphic sexual/NSFW language. Each character must sound completely distinct according to their personality and identity (male characters must speak naturally as men). Strictly 1 short punchy sentence per turn (under 24 words). No stage directions.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                speakerId: { type: Type.STRING },
                text: { type: Type.STRING },
                emotion: { type: Type.STRING },
              },
              required: ['speakerId', 'text', 'emotion'],
            },
          },
        },
      });

      const rawJson = (response.text || '[]')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const parsed = JSON.parse(rawJson || '[]');
      const sanitizedTurns = Array.isArray(parsed)
        ? parsed.map((turn: { speakerId?: string; text?: string; emotion?: string }) => ({
            ...turn,
            text: enforceMildProfanityFilter(String(turn?.text || '')),
          }))
        : [];
      res.json({ turns: sanitizedTurns });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Banter generation failed';
      const isRateLimited = /429|resource_exhausted|quota|rate.?limit/i.test(message);
      const isUnavailable = /503|unavailable|high demand|overloaded/i.test(message);
      res.status(isRateLimited ? 429 : isUnavailable ? 503 : 500).json({
        error: isRateLimited
          ? 'AI rate limit reached'
          : isUnavailable
            ? 'AI model temporarily busy'
            : message,
        code: isRateLimited ? 'RATE_LIMITED' : isUnavailable ? 'AI_UNAVAILABLE' : 'BANTER_ERROR',
      });
    }
  });

  // =========================================================================
  // REAL PLAYER COMMUNITY CHAT BACKEND API & PERSISTENT STORAGE
  // =========================================================================
  interface ChatMessage {
    id: string;
    channel: string;
    userId: string;
    username: string;
    userAvatar: string;
    userBadge: string;
    text: string;
    createdAt: number;
    reactions: Record<string, number>;
  }

  interface ChatStore {
    messages: ChatMessage[];
    users: Record<
      string,
      {
        userId: string;
        username: string;
        userAvatar: string;
        userBadge: string;
        lastActive: number;
      }
    >;
  }

  const CHAT_STORE_FILE = '/tmp/bgm_player_chat_store_v1.json';

  const INITIAL_SEED_MESSAGES: ChatMessage[] = [
    {
      id: 'msg_seed_1',
      channel: 'general-mansion',
      userId: 'usr_tyshea_fan',
      username: 'TysheaSupremacy',
      userAvatar: '2d://monique',
      userBadge: '👑 Executive Producer VIP',
      text: 'Tyshea stepping in as Executive Producer in Season 1 Episode 1 changed EVERYTHING! Nobody checks Tyshea on her own set!',
      createdAt: Date.now() - 3600000 * 4,
      reactions: { '👑': 14, '🔥': 22 },
    },
    {
      id: 'msg_seed_2',
      channel: 'general-mansion',
      userId: 'usr_carmen_stan',
      username: 'CarmenATL_Boss',
      userAvatar: '2d://carmen',
      userBadge: '💅 Bad Girl Veteran',
      text: 'Carmen telling everybody to check the receipts before checking her name was the coldest moment in TV history! 💯',
      createdAt: Date.now() - 3600000 * 3,
      reactions: { '🔥': 19, '💅': 12 },
    },
    {
      id: 'msg_seed_3',
      channel: 'elimination-watch',
      userId: 'usr_reality_scout',
      username: 'RealityScout_TV',
      userAvatar: '2d://saige',
      userBadge: '💣 Strategy Master',
      text: 'The rule is crystal clear now: ELIMINATIONS ONLY HAPPEN AT THE END OF EPISODE 12. Episode 11 is strictly storyline!',
      createdAt: Date.now() - 3600000 * 2,
      reactions: { '💣': 25, '🔥': 15 },
    },
    {
      id: 'msg_seed_4',
      channel: 'alliances-beef',
      userId: 'usr_bronx_heat',
      username: 'BronxNightmare',
      userAvatar: '2d://keisha',
      userBadge: '🔥 Chaos Coordinator',
      text: 'When Carmen and Jayda collided in the foyer, the whole mansion shook! Did y’all take Choice A or Choice B?!',
      createdAt: Date.now() - 3600000 * 1,
      reactions: { '💀': 18, '🔥': 11 },
    },
    {
      id: 'msg_seed_5',
      channel: 'episode-reactions',
      userId: 'usr_houston_heir',
      username: 'HoustonOilEmpire',
      userAvatar: '2d://raven',
      userBadge: '💎 Mogul Insider',
      text: 'Raven entering Gen 2 with the Houston oil money is going to disrupt every alliance on the floor! Watch out!',
      createdAt: Date.now() - 1800000,
      reactions: { '💎': 16, '🔥': 20 },
    },
  ];

  function loadChatStore(): ChatStore {
    try {
      if (fs.existsSync(CHAT_STORE_FILE)) {
        const raw = fs.readFileSync(CHAT_STORE_FILE, 'utf-8');
        return JSON.parse(raw);
      }
    } catch {
      // ignore
    }
    const initial: ChatStore = {
      messages: INITIAL_SEED_MESSAGES,
      users: {
        usr_tyshea_fan: {
          userId: 'usr_tyshea_fan',
          username: 'TysheaSupremacy',
          userAvatar: '2d://monique',
          userBadge: '👑 Executive Producer VIP',
          lastActive: Date.now(),
        },
      },
    };
    try {
      fs.writeFileSync(CHAT_STORE_FILE, JSON.stringify(initial, null, 2));
    } catch {}
    return initial;
  }

  function saveChatStore(store: ChatStore) {
    try {
      fs.writeFileSync(CHAT_STORE_FILE, JSON.stringify(store, null, 2));
    } catch {}
  }

  // Register or login player account
  app.post('/api/chat/account', (req: Request, res: Response) => {
    const { username, userAvatar, userBadge, userId: existingId } = req.body || {};
    const cleanName = String(username || 'MansionBoss').trim().slice(0, 32);
    const cleanAvatar = String(userAvatar || '2d://carmen').trim();
    const cleanBadge = String(userBadge || '👑 Executive Producer').trim().slice(0, 40);
    const userId = existingId && typeof existingId === 'string' ? existingId : `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const store = loadChatStore();
    store.users[userId] = {
      userId,
      username: cleanName,
      userAvatar: cleanAvatar,
      userBadge: cleanBadge,
      lastActive: Date.now(),
    };
    saveChatStore(store);

    res.json({
      success: true,
      user: store.users[userId],
    });
  });

  // Get messages for a channel
  app.get('/api/chat/messages', (req: Request, res: Response) => {
    const channel = String(req.query.channel || 'general-mansion');
    const limit = Math.min(100, Math.max(10, Number(req.query.limit) || 50));
    const since = Number(req.query.since) || 0;

    const store = loadChatStore();
    const filtered = store.messages
      .filter((m) => m.channel === channel && m.createdAt > since)
      .slice(-limit);

    res.json({
      success: true,
      channel,
      messages: filtered,
      serverTime: Date.now(),
    });
  });

  // Send a new player message
  app.post('/api/chat/send', (req: Request, res: Response) => {
    const { channel, userId, username, userAvatar, userBadge, text } = req.body || {};
    const cleanText = enforceMildProfanityFilter(String(text || '').trim()).slice(0, 480);
    if (!cleanText) {
      res.status(400).json({ success: false, error: 'Message cannot be empty.' });
      return;
    }

    const cleanChannel = String(channel || 'general-mansion').trim();
    const store = loadChatStore();
    const uid = String(userId || `usr_${Date.now()}`);
    const uname = String(username || 'BadGirlFan').trim().slice(0, 32);
    const uavatar = String(userAvatar || '2d://carmen');
    const ubadge = String(userBadge || '💅 Bad Girl Veteran');

    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      channel: cleanChannel,
      userId: uid,
      username: uname,
      userAvatar: uavatar,
      userBadge: ubadge,
      text: cleanText,
      createdAt: Date.now(),
      reactions: {},
    };

    store.messages.push(newMsg);
    // Keep max 800 messages
    if (store.messages.length > 800) {
      store.messages = store.messages.slice(-800);
    }
    store.users[uid] = {
      userId: uid,
      username: uname,
      userAvatar: uavatar,
      userBadge: ubadge,
      lastActive: Date.now(),
    };
    saveChatStore(store);

    res.json({
      success: true,
      message: newMsg,
    });
  });

  // Add emoji reaction to a message
  app.post('/api/chat/react', (req: Request, res: Response) => {
    const { messageId, reaction } = req.body || {};
    const cleanEmoji = String(reaction || '🔥').trim();
    const store = loadChatStore();

    const target = store.messages.find((m) => m.id === messageId);
    if (!target) {
      res.status(404).json({ success: false, error: 'Message not found' });
      return;
    }

    target.reactions = target.reactions || {};
    target.reactions[cleanEmoji] = (target.reactions[cleanEmoji] || 0) + 1;
    saveChatStore(store);

    res.json({
      success: true,
      messageId,
      reactions: target.reactions,
    });
  });

  // Get active community channels and online counts
  app.get('/api/chat/channels', (_req: Request, res: Response) => {
    const store = loadChatStore();
    const now = Date.now();
    const activeUsersCount = Math.max(
      18,
      Object.values(store.users).filter((u) => now - u.lastActive < 3600000 * 24).length + 42
    );

    res.json({
      success: true,
      onlineCount: activeUsersCount,
      channels: [
        {
          id: 'general-mansion',
          name: '#general-mansion',
          description: 'Live mansion chatter, house drama & Executive Producer discussions',
          icon: '👑',
        },
        {
          id: 'episode-reactions',
          name: '#episode-reactions',
          description: 'Real-time reactions to choices, cliffhangers & confrontations',
          icon: '📺',
        },
        {
          id: 'alliances-beef',
          name: '#alliances-beef',
          description: 'Secret alliance whispers, betrayal receipts & fight breakdowns',
          icon: '🔥',
        },
        {
          id: 'elimination-watch',
          name: '#elimination-watch',
          description: 'Episode 12 chopping block forecasts & new housemate entrance watch',
          icon: '💣',
        },
      ],
    });
  });

  const isProductionRuntime =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event !== 'dev' &&
      fs.existsSync(path.join(__dirname, 'dist', 'index.html')));

  if (!isProductionRuntime) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // When HMR/WS is disabled in middlewareMode, Vite 8's default /@vite/client still tries
    // to open a WebSocket and logs "WebSocket closed without opened." Serve a compliant
    // no-WebSocket client shim that preserves CSS injection (updateStyle/removeStyle) and module exports.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
class ErrorOverlay extends HTMLElement {}
export { ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle };
`);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const errObj = err as { type?: string; status?: number; statusCode?: number } | null;
    if (errObj?.type === 'entity.parse.failed' || errObj?.status === 400 || errObj?.statusCode === 400) {
      if (!res.headersSent) {
        res.status(400).json({ error: 'Invalid JSON request payload' });
      }
      return;
    }
    console.error('[Baddies Server] Express route error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Baddies to Boardrooms Story Engine running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
