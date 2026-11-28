/**
 * Global Dialogue & Content Filter — PG-13 / TV-14 Rating (Mild Profanity Only)
 *
 * Allowed language (authentic prime-time reality-TV spice):
 *   hell, damn, ass, bitch (sparingly in baddie catchphrases), shit, pissed,
 *   bullshit, screwed, badass, sharp clapbacks, seductive/flirtatious late-night tension.
 *
 * Strictly banned language:
 *   Heavy explicit profanity (F-bombs, C-words, etc.), racial/homophobic/ableist slurs,
 *   and graphic sexual/explicit NSFW dialogue.
 */

export const CONTENT_RATING_LABEL = 'TV-14 / PG-13 (Mild Profanity Only)';

export const MILD_PROFANITY_POLICY_RULES = {
  rating: 'TV-14 / PG-13',
  allowedMildProfanity: [
    'hell',
    'damn',
    'ass',
    'bitch',
    'shit',
    'pissed',
    'bullshit',
    'screwed',
    'badass',
  ] as const,
  bannedCategories: [
    'heavy_explicit_profanity',
    'slurs',
    'graphic_sexual_nsfw',
  ] as const,
} as const;

interface ReplacementRule {
  pattern: RegExp;
  replacement: string;
}

/**
 * Matches original casing of the matched token:
 * - ALL CAPS -> UPPERCASE
 * - Title Case -> Capitalized
 * - lowercase -> lowercase
 */
function matchWordCase(original: string, replacement: string): string {
  if (!original) return replacement;
  const lettersOnly = original.replace(/[^a-zA-Z]/g, '');
  if (lettersOnly.length > 1 && lettersOnly === lettersOnly.toUpperCase()) {
    return replacement.toUpperCase();
  }
  if (lettersOnly.length > 0 && lettersOnly[0] === lettersOnly[0].toUpperCase()) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement.toLowerCase();
}

/**
 * Ordered from most specific (compound words / slurs / explicit phrases)
 * to single-token heavy profanity so replacements read naturally and retain
 * punchy TV-14 reality-TV attitude.
 */
const BANNED_REPLACEMENT_RULES: ReplacementRule[] = [
  // Heavy F-bomb variants & compounds
  { pattern: /\bmother\s*fuck(?:er|ers|ing|in'?|ed)?\b/gi, replacement: 'snake' },
  { pattern: /\bmf(?:er|ers|s)?\b/gi, replacement: 'fool' },
  { pattern: /\bcluster\s*fuck\b/gi, replacement: 'hot mess' },
  { pattern: /\bmind\s*fuck(?:ed|ing|s)?\b/gi, replacement: 'mind game' },
  { pattern: /\bfuck\s*boy(?:s)?\b/gi, replacement: 'player' },
  { pattern: /\bfuck(?:ing|in'?)\b/gi, replacement: 'damn' },
  { pattern: /\bfuck(?:er|ers)\b/gi, replacement: 'clown' },
  { pattern: /\bfucked\s+up\b/gi, replacement: 'messed up' },
  { pattern: /\bfucked\b/gi, replacement: 'screwed' },
  { pattern: /\bfuck\s+off\b/gi, replacement: 'back off' },
  { pattern: /\bfuck\s+you\b/gi, replacement: 'screw you' },
  { pattern: /\bwhat\s+the\s+fuck\b/gi, replacement: 'what the hell' },
  { pattern: /\bwho\s+the\s+fuck\b/gi, replacement: 'who the hell' },
  { pattern: /\bwhere\s+the\s+fuck\b/gi, replacement: 'where the hell' },
  { pattern: /\bwhy\s+the\s+fuck\b/gi, replacement: 'why the hell' },
  { pattern: /\bhow\s+the\s+fuck\b/gi, replacement: 'how the hell' },
  { pattern: /\bfucks\b/gi, replacement: 'messes' },
  { pattern: /\bfuck\b/gi, replacement: 'hell' },
  { pattern: /\bf[\*@#\$%]ck(?:ing|in'?|ed|er|ers|s)?\b/gi, replacement: 'damn' },
  { pattern: /\bwtf\b/gi, replacement: 'what the hell' },
  { pattern: /\bstfu\b/gi, replacement: 'shut it down' },

  // C-word & harsh explicit anatomical insults
  { pattern: /\bcunt(?:s|y)?\b/gi, replacement: 'viper' },
  { pattern: /\bc[\*@#\$%]nt(?:s|y)?\b/gi, replacement: 'viper' },
  { pattern: /\basshole(?:s)?\b/gi, replacement: 'jackass' },
  { pattern: /\bdick\s*head(?:s)?\b/gi, replacement: 'fool' },
  { pattern: /\bdick(?:s)?\b/gi, replacement: 'jerk' },
  { pattern: /\bcock\s*suck(?:er|ers|ing)\b/gi, replacement: 'sellout' },
  { pattern: /\bcock(?:s)?\b/gi, replacement: 'ego' },
  { pattern: /\bpuss(?:y|ies)\b/gi, replacement: 'coward' },
  { pattern: /\btwats?\b/gi, replacement: 'clown' },

  // Harsh degrading sexualized insults (softened to reality-TV shade)
  { pattern: /\bwhore(?:s|ish)?\b/gi, replacement: 'clout-chaser' },
  { pattern: /\bslut(?:s|ty)?\b/gi, replacement: 'scandal-chaser' },
  { pattern: /\bthot(?:s)?\b/gi, replacement: 'clout-chaser' },

  // Racial, homophobic, and ableist slurs (strict zero-tolerance)
  { pattern: /\bnigg(?:er|ers|a|as|ah|ahs)\b/gi, replacement: 'rival' },
  { pattern: /\bfag(?:got|gots|s)?\b/gi, replacement: 'hater' },
  { pattern: /\bdyke(?:s)?\b/gi, replacement: 'rival' },
  { pattern: /\btrann(?:y|ies)\b/gi, replacement: 'rival' },
  { pattern: /\bretard(?:ed|s)?\b/gi, replacement: 'clueless' },
  { pattern: /\bspic(?:s)?\b/gi, replacement: 'rival' },
  { pattern: /\bchink(?:s)?\b/gi, replacement: 'rival' },
  { pattern: /\bkike(?:s)?\b/gi, replacement: 'rival' },
  { pattern: /\bwetback(?:s)?\b/gi, replacement: 'rival' },

  // Graphic sexual / explicit NSFW phrasing (keep vibe bold/flirtatious, never explicit)
  { pattern: /\bblow\s*job(?:s)?\b/gi, replacement: 'late-night favor' },
  { pattern: /\bhand\s*job(?:s)?\b/gi, replacement: 'late-night favor' },
  { pattern: /\bporn(?:ography|o|hub)?\b/gi, replacement: 'scandal tape' },
  { pattern: /\borgasm(?:s|ic)?\b/gi, replacement: 'rush' },
  { pattern: /\bhorny\b/gi, replacement: 'heated' },
  { pattern: /\bcum(?:ming|shot|s)?\b/gi, replacement: 'spark' },
  { pattern: /\bejaculat(?:e|ed|ing|ion)\b/gi, replacement: 'explode' },
  { pattern: /\bmasturbat(?:e|ed|ing|ion)\b/gi, replacement: 'daydream' },
  { pattern: /\bpenis(?:es)?\b/gi, replacement: 'ego' },
  { pattern: /\bvagina(?:s)?\b/gi, replacement: 'mystique' },
  { pattern: /\btitt(?:y|ies)\b/gi, replacement: 'curves' },
  { pattern: /\btits\b/gi, replacement: 'curves' },
  { pattern: /\bboob(?:s|ies)\b/gi, replacement: 'curves' },
  { pattern: /\bstrip\s+([a-z\s]{1,24}?)\s+naked\b/gi, replacement: 'expose $1 wide open' },
  { pattern: /\bnaked\b/gi, replacement: 'exposed' },
  { pattern: /\bexplicit\s+sex\b/gi, replacement: 'late-night chemistry' },
  { pattern: /\bhave\s+sex\b/gi, replacement: 'hook up' },
  { pattern: /\bhaving\s+sex\b/gi, replacement: 'getting close' },
  { pattern: /\bsex\s+tape(?:s)?\b/gi, replacement: 'scandal tape' },
];

/**
 * Enforces the global PG-13 / TV-14 mild-profanity standard across any dialogue,
 * cutscene line, Baddies After Dark scene, social post, comment, DM, or TTS utterance.
 *
 * Preserves authentic mild reality-TV profanity (hell, damn, ass, shit, pissed,
 * bullshit, screwed, badass, sparing bitch) while automatically softening any
 * banned heavy profanity, slurs, or explicit NSFW wording.
 */
export function enforceMildProfanityFilter(input: string): string {
  if (!input || typeof input !== 'string') {
    return input;
  }

  let output = input;
  for (const rule of BANNED_REPLACEMENT_RULES) {
    output = output.replace(rule.pattern, (match, ...groups) => {
      if (rule.replacement.includes('$1') && typeof groups[0] === 'string') {
        const replaced = rule.replacement.replace('$1', groups[0]);
        return matchWordCase(match, replaced);
      }
      return matchWordCase(match, rule.replacement);
    });
  }
  return output;
}

/**
 * Returns true if the supplied text contains any strictly banned explicit profanity,
 * slurs, or graphic NSFW phrasing outside the TV-14 / PG-13 standard.
 */
export function containsBannedExplicitLanguage(input: string): boolean {
  if (!input || typeof input !== 'string') {
    return false;
  }
  return BANNED_REPLACEMENT_RULES.some((rule) => {
    rule.pattern.lastIndex = 0;
    return rule.pattern.test(input);
  });
}
