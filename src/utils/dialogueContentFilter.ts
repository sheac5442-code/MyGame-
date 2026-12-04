/**
 * Global Dialogue & Content Filter — 17+ Mature Prestige Reality-TV Standard (B2B.TV)
 *
 * Allowed language (authentic, unapologetic 17+ adult reality-TV & corporate warfare):
 *   hell, damn, ass, asshole, bitch, shit, pissed, bullshit, screwed, badass,
 *   fuck, fucking, fucked, motherfucker, sharp clapbacks, dark comedy, late-night tension.
 *
 * Strictly banned language (zero tolerance):
 *   Racial, homophobic, and ableist slurs, and graphic sexual/explicit NSFW dialogue.
 */

export const CONTENT_RATING_LABEL = '17+ Mature (Unapologetic Reality-TV & Corporate Warfare)';

export const MILD_PROFANITY_POLICY_RULES = {
  rating: '17+ Mature',
  allowedMildProfanity: [
    'hell',
    'damn',
    'ass',
    'asshole',
    'bitch',
    'shit',
    'pissed',
    'bullshit',
    'screwed',
    'badass',
    'fuck',
    'fucking',
    'fucked',
    'motherfucker',
  ] as const,
  bannedCategories: [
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
 * Enforces strict zero-tolerance filtering for slurs and graphic explicit NSFW phrasing
 * while preserving unapologetic 17+ adult profanity and Prestige TV dialogue.
 */
const BANNED_REPLACEMENT_RULES: ReplacementRule[] = [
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

  // Graphic sexual / explicit NSFW phrasing (keep late-night Baddies After Dark bold, never graphic)
  { pattern: /\bblow\s*job(?:s)?\b/gi, replacement: 'late-night favor' },
  { pattern: /\bhand\s*job(?:s)?\b/gi, replacement: 'late-night favor' },
  { pattern: /\bporn(?:ography|o|hub)?\b/gi, replacement: 'scandal tape' },
  { pattern: /\borgasm(?:s|ic)?\b/gi, replacement: 'rush' },
  { pattern: /\bcum(?:ming|shot|s)?\b/gi, replacement: 'spark' },
  { pattern: /\bejaculat(?:e|ed|ing|ion)\b/gi, replacement: 'explode' },
  { pattern: /\bmasturbat(?:e|ed|ing|ion)\b/gi, replacement: 'daydream' },
  { pattern: /\bpenis(?:es)?\b/gi, replacement: 'ego' },
  { pattern: /\bvagina(?:s)?\b/gi, replacement: 'mystique' },
  { pattern: /\bexplicit\s+sex\b/gi, replacement: 'late-night chemistry' },
  { pattern: /\bsex\s+tape(?:s)?\b/gi, replacement: 'scandal tape' },
];

/**
 * Enforces the global 17+ Mature B2B.TV dialogue standard across episodes,
 * cutscenes, Baddies After Dark, Mansion Tea, Social Network, roasts, and TTS.
 *
 * Preserves authentic 17+ adult profanity while strictly blocking slurs and
 * graphic sexual NSFW wording.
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
