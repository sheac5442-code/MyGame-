import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CAST_ROSTER } from '../data/charactersAndVoices';
import { soundEngine } from '../services/soundEngine';

export type DialogueWordStyle = 'curse' | 'pink' | 'purple' | 'gold' | 'black';

interface StyledDialogueToken {
  text: string;
  isSpace: boolean;
  startIdx: number;
  endIdx: number;
  style: DialogueWordStyle;
}

// ============================================================================
// Profanity / Curse Word Detector (Exact Words + Common Inflections + Censored)
// Carefully avoids false positives on innocent words like hello, class, pass, shell, house.
// ============================================================================
const EXACT_CURSE_WORDS = new Set<string>([
  'fuck',
  'fucks',
  'fucked',
  'fucker',
  'fuckers',
  'fucking',
  'fuckin',
  'fck',
  'fckin',
  'fcking',
  'fuk',
  'fuking',
  'fukkin',
  'motherfuck',
  'motherfucker',
  'motherfuckers',
  'motherfucking',
  'motherfuckin',
  'mofo',
  'mf',
  'mfer',
  'mfers',
  'mfs',
  'clusterfuck',
  'bitch',
  'bitches',
  'bitchy',
  'bitching',
  'bitchin',
  'bitched',
  'btch',
  'biatch',
  'beyotch',
  'motherfucka',
  'motherfuckas',
  'fuckboy',
  'fuckboys',
  'fuckery',
  'cunt',
  'cunts',
  'twat',
  'twats',
  'prick',
  'pricks',
  'douche',
  'douchebag',
  'douchebags',
  'shit',
  'shits',
  'shitty',
  'shitting',
  'shittin',
  'shitted',
  'sht',
  'bullshit',
  'bullshitting',
  'bullshitter',
  'horseshit',
  'apeshit',
  'dipshit',
  'shitshow',
  'shitstorm',
  'ass',
  'asses',
  'asshole',
  'assholes',
  'ashole',
  'badass',
  'dumbass',
  'jackass',
  'smartass',
  'kickass',
  'punkass',
  'bitchass',
  'fakeass',
  'lameass',
  'weakass',
  'brokeass',
  'sorryass',
  'pettyass',
  'shadyass',
  'damn',
  'damned',
  'dammit',
  'damnit',
  'goddamn',
  'goddamned',
  'goddamnit',
  'hell',
  'crap',
  'crappy',
  'piss',
  'pissed',
  'pissing',
  'pissin',
  'bastard',
  'bastards',
  'dick',
  'dicks',
  'dickhead',
  'cock',
  'cocks',
  'pussy',
  'pussies',
  'slut',
  'sluts',
  'slutty',
  'whore',
  'whores',
  'hoe',
  'hoes',
  'skank',
  'skanks',
  'skanky',
  'thot',
  'thots',
  'wtf',
  'stfu',
  'lmfao',
  'bs',
]);

// Matches common censored profanity tokens (e.g., f**k, f***, f*ck, b*tch, b****, s**t, sh*t, a$$, d*mn, h*ll, f@#k)
const CENSORED_CURSE_PATTERNS: RegExp[] = [
  /^f[*@#$!_-]+[a-z*@#$!_-]*$/i,
  /^b[*@#$!_-]+(?:ch|tch|[*@#$!_-]+)[a-z]*$/i,
  /^sh[*@#$!_-]+t[a-z]*$/i,
  /^s[*@#$!_-]+t[a-z]*$/i,
  /^s[*@#$!_-]{2,}$/i,
  /^a[$*@#!_]{2,}[a-z]*$/i,
  /^d[*@#$!_-]+mn[a-z]*$/i,
  /^h[*@#$!_-]+ll$/i,
  /^p[*@#$!_-]+ss[a-z]*$/i,
  /^wh[*@#$!_-]+re[a-z]*$/i,
  /^sl[*@#$!_-]+t[a-z]*$/i,
  /^m[*@#$!_-]+f[*@#$!_-]*$/i,
  /^(?:f|b|s)-word$/i,
];

function stripEdgePunctuation(raw: string): string {
  return raw.replace(/^[^A-Za-z0-9*@#$!]+|[^A-Za-z0-9*@#$!]+$/g, '');
}

export function isCurseWordToken(rawToken: string): boolean {
  const cleaned = stripEdgePunctuation(rawToken);
  if (!cleaned) return false;

  const lower = cleaned.toLowerCase();
  if (EXACT_CURSE_WORDS.has(lower)) return true;

  // Check hyphenated compound words (e.g., "fake-ass", "shady-ass", "bull-shit")
  if (lower.includes('-')) {
    const parts = lower.split('-').filter(Boolean);
    if (parts.some((p) => EXACT_CURSE_WORDS.has(p))) return true;
  }

  // Check apostrophe contractions / possessives (e.g., "bitch's", "hell's", "fuckin'")
  const noApostrophe = lower.replace(/['’]s$/i, '').replace(/['’]+$/g, '');
  if (noApostrophe && EXACT_CURSE_WORDS.has(noApostrophe)) return true;

  // Check censored variations containing censor symbols (*, @, #, $, !)
  if (/[*@#$!]/.test(cleaned)) {
    if (CENSORED_CURSE_PATTERNS.some((rx) => rx.test(cleaned))) {
      return true;
    }
    // Also detect common leetspeak substitutions like sh1t, b1tch, a$$
    const normalizedLeet = lower
      .replace(/\$/g, 's')
      .replace(/@/g, 'a')
      .replace(/!/g, 'i')
      .replace(/1/g, 'i')
      .replace(/0/g, 'o')
      .replace(/3/g, 'e');
    if (EXACT_CURSE_WORDS.has(normalizedLeet)) return true;
  }

  return false;
}

// ============================================================================
// Dynamic Multi-Color Palette Assignment (Pink, Purple, Gold, and Black)
// ============================================================================
const CAST_NAME_WORDS = new Set<string>(
  Object.values(CAST_ROSTER)
    .flatMap((m) => (m?.name ? m.name.toLowerCase().split(/\s+/) : []))
    .filter((w) => w.length >= 2)
);

const GOLD_EMPHASIS_WORDS = new Set<string>([
  'queen',
  'queens',
  'crown',
  'crowns',
  'boss',
  'bosses',
  'boardroom',
  'boardrooms',
  'mansion',
  'empire',
  'million',
  'millions',
  'money',
  'cash',
  'bag',
  'check',
  'checks',
  'contract',
  'contracts',
  'deal',
  'deals',
  'vip',
  'penthouse',
  'yacht',
  'jet',
  'diamond',
  'diamonds',
  'gold',
  'luxury',
  'icon',
  'icons',
  'legend',
  'legacy',
  'throne',
  'winner',
  'respect',
  'power',
  'reunion',
  'finale',
  'tonight',
  'season',
  'narrator',
]);

const PINK_EMPHASIS_WORDS = new Set<string>([
  'tea',
  'shade',
  'shady',
  'drama',
  'receipts',
  'receipt',
  'baddie',
  'baddies',
  'clapback',
  'exposed',
  'expose',
  'viral',
  'rumor',
  'rumors',
  'scandal',
  'secret',
  'secrets',
  'truth',
  'lie',
  'lies',
  'lying',
  'liar',
  'fake',
  'snake',
  'snakes',
  'betrayal',
  'betrayed',
  'loyalty',
  'loyal',
  'rival',
  'rivals',
  'alliance',
  'elimination',
  'eliminated',
  'fight',
  'love',
  'hate',
  'sorry',
  'stop',
  'listen',
  'watch',
  'enough',
  'never',
  'always',
  'real',
  'energy',
  'glam',
  'fabulous',
  'fierce',
  'fire',
  'period',
  'sis',
  'girl',
  'honey',
  'baby',
  'excuse',
  'audacity',
  'messy',
  'petty',
]);

const CONNECTOR_WORDS = new Set<string>([
  'a',
  'an',
  'the',
  'to',
  'of',
  'in',
  'on',
  'at',
  'by',
  'for',
  'from',
  'with',
  'and',
  'or',
  'but',
  'so',
  'as',
  'if',
  'is',
  'am',
  'are',
  'was',
  'were',
  'be',
  'been',
  'it',
  'its',
  'that',
  'this',
  'these',
  'those',
  'my',
  'your',
  'our',
  'their',
  'his',
  'her',
  'we',
  'you',
  'they',
  'she',
  'he',
  'i',
  'me',
  'us',
  'them',
  'do',
  'did',
  'does',
  'not',
  'no',
  'up',
  'out',
  'off',
  'into',
  'over',
  'than',
  'then',
  'just',
  'all',
  'here',
  'there',
  'about',
  'have',
  'has',
  'had',
  'will',
  'would',
  'can',
  'could',
]);

function hashWordSeed(word: string, wordIndex: number): number {
  let h = 2166136261 ^ wordIndex;
  for (let i = 0; i < word.length; i++) {
    h ^= word.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickWordStyle(
  rawWord: string,
  wordIndex: number,
  prevStyle: DialogueWordStyle | null
): DialogueWordStyle {
  if (isCurseWordToken(rawWord)) {
    return 'curse';
  }

  const alphaClean = rawWord
    .replace(/^[^A-Za-z0-9$]+|[^A-Za-z0-9]+$/g, '')
    .replace(/['’]s$/i, '');
  const lower = alphaClean.toLowerCase();

  // Currency or numbers -> Rich Gold
  if (/^\$?\d[\d,.]*[kmb%]?$/i.test(alphaClean)) {
    return 'gold';
  }

  // Cast names -> Gold or Pink highlight
  if (CAST_NAME_WORDS.has(lower)) {
    return prevStyle === 'gold' ? 'pink' : 'gold';
  }

  // ALL CAPS dramatic shout words (length >= 2) -> Hot Pink or Rich Gold
  if (alphaClean.length >= 2 && alphaClean === alphaClean.toUpperCase() && /[A-Z]/.test(alphaClean)) {
    return prevStyle === 'pink' ? 'gold' : 'pink';
  }

  // Exclaimed words ending with '!' -> vibrant Pink or Gold pop
  if (/[!]$/.test(rawWord) && alphaClean.length >= 2) {
    return prevStyle === 'pink' ? 'gold' : 'pink';
  }

  // Explicit high-impact vocabulary
  if (GOLD_EMPHASIS_WORDS.has(lower)) {
    return 'gold';
  }
  if (PINK_EMPHASIS_WORDS.has(lower)) {
    return 'pink';
  }

  // Mid-sentence Proper Nouns (capitalized word not at start of sentence) -> Purple or Gold
  const isCapitalized =
    alphaClean.length >= 3 &&
    /^[A-Z][a-z]/.test(alphaClean) &&
    wordIndex > 0;
  if (isCapitalized && !CONNECTOR_WORDS.has(lower)) {
    return prevStyle === 'purple' ? 'gold' : 'purple';
  }

  // Standard readable body mix: majority Deep Black (#111111 w/ crisp pearl halo) & Royal Purple (#9B30FF),
  // balanced cleanly with occasional Gold (#FFB800) and Pink (#FF1493) on meaningful words
  const seed = hashWordSeed(lower || rawWord, wordIndex);

  if (CONNECTOR_WORDS.has(lower)) {
    // Keep short connector words cleanly anchored in Black or Royal Purple for smooth reading flow
    if (prevStyle === 'black') return 'purple';
    if (prevStyle === 'purple') return 'black';
    return seed % 10 < 6 ? 'black' : 'purple';
  }

  // Meaningful standard words get a rich balanced 4-color rhythm (Black / Purple / Gold / Pink)
  const bucket = (wordIndex + (seed % 5)) % 10;
  let chosen: DialogueWordStyle;
  if (bucket <= 3) {
    chosen = 'black';
  } else if (bucket <= 6) {
    chosen = 'purple';
  } else if (bucket <= 8) {
    chosen = 'gold';
  } else {
    chosen = 'pink';
  }

  // Avoid monotonous back-to-back repeats on accented words
  if (chosen === prevStyle) {
    if (chosen === 'black') return 'purple';
    if (chosen === 'purple') return 'black';
    if (chosen === 'gold') return 'purple';
    if (chosen === 'pink') return 'black';
  }

  return chosen;
}

export function tokenizeStyledDialogue(text: string): StyledDialogueToken[] {
  if (!text) return [];
  const rawParts = text.split(/(\s+)/);
  const tokens: StyledDialogueToken[] = [];
  let cursor = 0;
  let wordIndex = 0;
  let prevStyle: DialogueWordStyle | null = null;

  for (const part of rawParts) {
    if (!part) continue;
    const startIdx = cursor;
    const endIdx = cursor + part.length;
    cursor = endIdx;

    if (/^\s+$/.test(part)) {
      tokens.push({
        text: part,
        isSpace: true,
        startIdx,
        endIdx,
        style: 'black',
      });
    } else {
      const style = pickWordStyle(part, wordIndex, prevStyle);
      tokens.push({
        text: part,
        isSpace: false,
        startIdx,
        endIdx,
        style,
      });
      prevStyle = style;
      wordIndex += 1;
    }
  }

  return tokens;
}

// ============================================================================
// Pure Local Typewriter Cadence (20-25ms/char + light natural punctuation breath)
// ============================================================================
export function computeNextHumanCharDelayMs(text: string, justTypedIndex: number): number {
  const ch = text[justTypedIndex] || '';
  const nextCh = text[justTypedIndex + 1] || '';

  // Pure local smooth cadence strictly between 20ms and 25ms per character
  const organicJitter = ((justTypedIndex * 17 + ch.charCodeAt(0) * 7) % 6); // 0..5
  const baseMs = 20 + organicJitter; // 20ms..25ms

  // Zero stall after the first character so every line flows immediately from char 1
  if (justTypedIndex <= 0) {
    return baseMs;
  }

  // Brief natural breath on sentence-ending punctuation without ever stalling
  if (ch === '.' || ch === '!' || ch === '?' || ch === '…') {
    const nextIsTerminalPunct =
      nextCh === '.' || nextCh === '!' || nextCh === '?' || nextCh === '…';
    if (!nextIsTerminalPunct) {
      return 110;
    }
    return 24;
  }

  // Light clause breath on commas/dashes
  if (ch === ',' || ch === ';' || ch === ':' || ch === '—' || ch === '–') {
    return 60;
  }

  // Smooth spacing cadence
  if (ch === ' ') {
    return 20;
  }

  return baseMs;
}

export interface TypewriterLipSyncState {
  speakerId: string | null;
  isTyping: boolean;
  isPausedAtPunctuation: boolean;
  currentChar: string;
  currentText: string;
  identityKey: string;
  updatedAtMs: number;
}

type TypewriterLipSyncListener = (state: TypewriterLipSyncState) => void;

const lipSyncListeners = new Set<TypewriterLipSyncListener>();
let currentLipSyncState: TypewriterLipSyncState = {
  speakerId: null,
  isTyping: false,
  isPausedAtPunctuation: false,
  currentChar: '',
  currentText: '',
  identityKey: '',
  updatedAtMs: 0,
};

function emitTypewriterLipSync(next: TypewriterLipSyncState): void {
  currentLipSyncState = next;
  for (const listener of lipSyncListeners) {
    try {
      listener(next);
    } catch {
      // ignore subscriber errors
    }
  }
}

export function getTypewriterLipSyncState(): TypewriterLipSyncState {
  return currentLipSyncState;
}

export function subscribeTypewriterLipSync(cb: TypewriterLipSyncListener): () => void {
  lipSyncListeners.add(cb);
  return () => {
    lipSyncListeners.delete(cb);
  };
}

export interface UseHumanTypewriterOptions {
  text: string;
  identityKey: string;
  active: boolean;
  speakerId?: string;
  playTicks?: boolean;
}

export interface UseHumanTypewriterResult {
  typedChars: number;
  isComplete: boolean;
  wasInstantCompleted: boolean;
  completeNow: () => void;
}

export function useHumanTypewriter({
  text,
  identityKey,
  active,
  speakerId = 'narrator',
  playTicks = true,
}: UseHumanTypewriterOptions): UseHumanTypewriterResult {
  const lineKey = active ? `${identityKey}::${text}` : '';
  const [state, setState] = useState<{
    key: string;
    typedChars: number;
    wasInstantCompleted: boolean;
  }>(() => ({
    key: lineKey,
    typedChars: !active ? text.length : text.length > 0 ? 1 : 0,
    wasInstantCompleted: !active,
  }));

  const timerRef = useRef<number | null>(null);
  const fullLenRef = useRef<number>(text.length);
  const lineKeyRef = useRef<string>(lineKey);
  const activeOwnerIdRef = useRef<string>('');
  const speakerIdRef = useRef<string>(speakerId);
  const playTicksRef = useRef<boolean>(playTicks);

  fullLenRef.current = text.length;
  lineKeyRef.current = lineKey;
  speakerIdRef.current = speakerId;
  playTicksRef.current = playTicks;

  const clearScheduler = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopLipSyncIfOwner = useCallback(() => {
    const owner = activeOwnerIdRef.current;
    if (owner && currentLipSyncState.identityKey === owner && currentLipSyncState.isTyping) {
      emitTypewriterLipSync({
        speakerId: null,
        isTyping: false,
        isPausedAtPunctuation: false,
        currentChar: '',
        currentText: currentLipSyncState.currentText,
        identityKey: owner,
        updatedAtMs: performance.now(),
      });
    }
  }, []);

  const completeNow = useCallback(() => {
    clearScheduler();
    stopLipSyncIfOwner();
    setState({
      key: lineKeyRef.current,
      typedChars: fullLenRef.current,
      wasInstantCompleted: true,
    });
  }, [clearScheduler, stopLipSyncIfOwner]);

  useEffect(() => {
    clearScheduler();
    const fullLen = text.length;
    const myIdentity = `${identityKey}::${speakerIdRef.current}`;
    activeOwnerIdRef.current = myIdentity;

    if (!active) {
      stopLipSyncIfOwner();
      setState({
        key: '',
        typedChars: fullLen,
        wasInstantCompleted: true,
      });
      return undefined;
    }
    if (fullLen === 0) {
      stopLipSyncIfOwner();
      setState({
        key: lineKey,
        typedChars: 0,
        wasInstantCompleted: false,
      });
      return undefined;
    }

    // Start immediately on character 1 with zero delay, zero network wait, and zero audio blocking
    let currentCount = 1;
    let lastTickChar = 0;
    setState({
      key: lineKey,
      typedChars: 1,
      wasInstantCompleted: false,
    });

    const firstChar = text[0] || '';
    emitTypewriterLipSync({
      speakerId: speakerIdRef.current,
      isTyping: fullLen > 1,
      isPausedAtPunctuation: false,
      currentChar: firstChar,
      currentText: text,
      identityKey: myIdentity,
      updatedAtMs: performance.now(),
    });

    if (fullLen <= 1) {
      return undefined;
    }

    // Pure local 20-25ms per-character timer (completely decoupled from audio, TTS, network, and rAF stalls):
    // Character 2 starts flowing immediately 20-25ms after character 1 and never freezes mid-line.
    let lastStepTs = performance.now();
    let accumMs = 0;
    let nextDelayMs = computeNextHumanCharDelayMs(text, 0);
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      const now = performance.now();
      // Wall-clock elapsed time guarantees smooth uninterrupted progress even during heavy scene frames
      const dt = Math.max(nextDelayMs, now - lastStepTs);
      lastStepTs = now;
      accumMs += dt;

      let advanced = 0;
      while (accumMs >= nextDelayMs && currentCount < fullLen && advanced < 8) {
        accumMs -= nextDelayMs;
        currentCount += 1;
        advanced += 1;

        const ch = text[currentCount - 1] || '';
        if (playTicksRef.current && currentCount - lastTickChar >= 3 && currentCount < fullLen) {
          if (ch && ch !== ' ') {
            try {
              soundEngine.playTypewriterTick(speakerIdRef.current);
            } catch {
              // Never allow audio errors to interrupt text flow
            }
            lastTickChar = currentCount;
          }
        }

        if (currentCount < fullLen) {
          nextDelayMs = computeNextHumanCharDelayMs(text, currentCount - 1);
          const isPunctPause = nextDelayMs >= 60 || /[,.!?;:…—–]/.test(ch);
          emitTypewriterLipSync({
            speakerId: speakerIdRef.current,
            isTyping: true,
            isPausedAtPunctuation: isPunctPause,
            currentChar: ch,
            currentText: text,
            identityKey: myIdentity,
            updatedAtMs: now,
          });
        }
      }

      if (accumMs > nextDelayMs) {
        accumMs = 0;
      }

      const nextCountSnapshot = currentCount;
      setState((prev) => {
        if (prev.key === lineKey && prev.wasInstantCompleted && prev.typedChars >= fullLen) {
          return prev;
        }
        return {
          key: lineKey,
          typedChars: nextCountSnapshot,
          wasInstantCompleted: false,
        };
      });

      if (currentCount >= fullLen) {
        timerRef.current = null;
        emitTypewriterLipSync({
          speakerId: null,
          isTyping: false,
          isPausedAtPunctuation: false,
          currentChar: '',
          currentText: text,
          identityKey: myIdentity,
          updatedAtMs: now,
        });
        return;
      }

      const waitMs = Math.max(16, Math.round(nextDelayMs - accumMs));
      timerRef.current = window.setTimeout(tick, waitMs);
    };

    timerRef.current = window.setTimeout(tick, nextDelayMs);

    return () => {
      cancelled = true;
      clearScheduler();
      stopLipSyncIfOwner();
    };
  }, [active, text, identityKey, lineKey, clearScheduler, stopLipSyncIfOwner]);

  // Synchronous render guard: when switching to a brand-new active line, render char 1 immediately
  // without flashing the previous line's character count or pausing on 0 characters.
  const isSyncedToCurrentLine = state.key === lineKey;
  const effectiveTypedChars = !active
    ? text.length
    : isSyncedToCurrentLine
      ? state.typedChars
      : text.length > 0
        ? 1
        : 0;
  const effectiveInstantCompleted = !active
    ? true
    : isSyncedToCurrentLine
      ? state.wasInstantCompleted
      : false;

  return {
    typedChars: effectiveTypedChars,
    isComplete: effectiveTypedChars >= text.length,
    wasInstantCompleted: effectiveInstantCompleted,
    completeNow,
  };
}

// ============================================================================
// Styled Popping Dialogue Text Renderer
// ============================================================================
const WORD_CLASS_MAP: Record<DialogueWordStyle, string> = {
  curse: 'b2b-word-curse',
  pink: 'b2b-word-pink',
  purple: 'b2b-word-purple',
  gold: 'b2b-word-gold',
  black: 'b2b-word-black',
};

interface AnimatedDialogueTextProps {
  text: string;
  typedChars: number;
  wasInstantCompleted?: boolean;
  quoteWrap?: boolean;
  className?: string;
}

export const AnimatedDialogueText: React.FC<AnimatedDialogueTextProps> = ({
  text,
  typedChars,
  wasInstantCompleted = false,
  quoteWrap = true,
  className = '',
}) => {
  const tokens = useMemo(() => tokenizeStyledDialogue(text), [text]);
  const safeCount = Math.max(0, Math.min(text.length, typedChars));
  const isComplete = safeCount >= text.length;
  const charAnimClass = wasInstantCompleted ? 'b2b-type-char-static' : 'b2b-type-char';

  return (
    <span className={`b2b-dialogue-text ${className}`}>
      {quoteWrap && <span className="b2b-quote-mark">“</span>}
      {tokens.map((token, tIdx) => {
        if (token.startIdx >= safeCount) return null;
        const visibleLen = Math.min(token.text.length, safeCount - token.startIdx);
        const visibleSlice = token.text.slice(0, visibleLen);

        if (token.isSpace) {
          return <React.Fragment key={`sp_${tIdx}`}>{visibleSlice}</React.Fragment>;
        }

        const wordStyleClass = WORD_CLASS_MAP[token.style];
        return (
          <span
            key={`w_${tIdx}`}
            className={`inline-block whitespace-nowrap ${wordStyleClass}`}
          >
            {Array.from(visibleSlice).map((ch, cIdx) => (
              <span key={`${tIdx}_${cIdx}`} className={charAnimClass}>
                {ch}
              </span>
            ))}
          </span>
        );
      })}
      {quoteWrap && isComplete && <span className="b2b-quote-mark">”</span>}
    </span>
  );
};

/**
 * Lightweight inline renderer for texts, messages, phone calls, voicemails, posts, and subtitles.
 * Preserves the exact inherited color, font, size, weight, and spacing of all normal words while
 * styling ONLY actual adult curse words in dark blue with a thin black outline — compatible with
 * character-by-character typewriter reveals via optional `visibleChars`.
 */
interface CurseStyledTextProps {
  text: string;
  visibleChars?: number;
  className?: string;
}

export const CurseStyledText: React.FC<CurseStyledTextProps> = ({
  text,
  visibleChars,
  className,
}) => {
  const parts = useMemo(() => {
    if (!text) return [];
    const split = text.split(/(\s+)/);
    const out: Array<{ text: string; isCurse: boolean; startIdx: number }> = [];
    let cursor = 0;
    for (const part of split) {
      if (!part) continue;
      const isSpace = /^\s+$/.test(part);
      out.push({
        text: part,
        isCurse: !isSpace && isCurseWordToken(part),
        startIdx: cursor,
      });
      cursor += part.length;
    }
    return out;
  }, [text]);

  if (!text) return null;
  const maxChars =
    typeof visibleChars === 'number' ? Math.max(0, Math.min(text.length, visibleChars)) : text.length;

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startIdx >= maxChars) return null;
        const slice = part.text.slice(0, Math.min(part.text.length, maxChars - part.startIdx));
        if (!part.isCurse) {
          return <React.Fragment key={`ct_${idx}`}>{slice}</React.Fragment>;
        }
        return (
          <span key={`ct_${idx}`} className="b2b-word-curse">
            {slice}
          </span>
        );
      })}
    </span>
  );
};
