import { CAST_ROSTER } from '../data/charactersAndVoices';
import { POETS_CORNER_POEMS, POET_PROFILES } from '../data/poetsCornerLibrary';
import {
  CharacterId,
  CharacterRelationshipState,
  EpisodeChoiceBranch,
  EpisodeData,
} from '../types/game';
import {
  PoemPiece,
  PoetPerformanceFormat,
  PoetStoryTriggerType,
  PoetryArchiveEntry,
  PoetryStyleTag,
} from '../types/poets';

const POETS_ARCHIVE_KEY = 'bgm_poets_corner_archive_v1';
const POETS_VERBATIM_KEY = 'bgm_poets_corner_verbatim_v1';
const POETS_USED_LEDGER_KEY = 'bgm_poets_corner_used_global_v1';

export interface UsedPoemsLedger {
  ids: string[];
  titles: string[];
}

// In-memory global backup so zero-repetition holds even within a session where storage is unavailable
const memoryUsedPoemIds = new Set<string>();
const memoryUsedPoemTitles = new Set<string>();

function normalizePoemTitleKey(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, ' ');
}

export interface VerbatimCreatorOverride {
  poemId: 'poem_ty_what_they_see' | 'poem_mary_conflict_within';
  rawText: string;
  updatedAt: number;
}

export function getVerbatimCreatorOverrides(): Record<string, VerbatimCreatorOverride> {
  try {
    const raw = window.localStorage.getItem(POETS_VERBATIM_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveVerbatimCreatorOverride(
  poemId: 'poem_ty_what_they_see' | 'poem_mary_conflict_within',
  rawText: string
): Record<string, VerbatimCreatorOverride> {
  const existing = getVerbatimCreatorOverrides();
  const trimmed = rawText.trim();
  if (!trimmed) {
    delete existing[poemId];
  } else {
    existing[poemId] = {
      poemId,
      rawText: trimmed,
      updatedAt: Date.now(),
    };
  }
  try {
    window.localStorage.setItem(POETS_VERBATIM_KEY, JSON.stringify(existing));
  } catch {
    // Ignore storage quota errors
  }
  return existing;
}

/**
 * Resolves a PoemPiece with any creator-provided verbatim stanzas intact (splitting by blank lines
 * into stanzas without modifying a single word of the user's text).
 */
export function getEffectivePoemPiece(piece: PoemPiece): PoemPiece {
  if (!piece.isCreatorSignature) return piece;
  const overrides = getVerbatimCreatorOverrides();
  const override = overrides[piece.id];
  if (!override || !override.rawText.trim()) return piece;

  const blocks = override.rawText
    .split(/\r?\n\s*\r?\n+/)
    .map((block) =>
      block
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
    )
    .filter((lines) => lines.length > 0);

  if (blocks.length === 0) return piece;

  const baseTurn = piece.turns[0];
  const isMary = piece.poetId === 'mary_poet';

  return {
    ...piece,
    creatorVerbatimPending: false,
    turns: blocks.map((lines, idx) => ({
      id: `${piece.id}_verbatim_${idx + 1}`,
      poetId: baseTurn?.poetId || (isMary ? 'mary_poet' : 'ty_poet'),
      poseId:
        baseTurn?.poseId ||
        (isMary
          ? idx === 0
            ? 'mary_emerald_gown'
            : 'mary_knit_journal'
          : idx === 0
            ? 'ty_red_blazer'
            : 'ty_stage_mic'),
      stanzaLabel: blocks.length > 1 ? `Stanza ${idx + 1}` : 'Original Performance',
      lines,
      emotion: baseTurn?.emotion || (isMary ? 'suspicious' : 'confident'),
      gesture: baseTurn?.gesture || (isMary ? 'idle' : 'pointing'),
      voiceDirection:
        baseTurn?.voiceDirection ||
        (isMary
          ? 'Deliver every verbatim line with intimate, aching emotional truth.'
          : 'Deliver every verbatim line with commanding, unfiltered truth.'),
    })),
  };
}

export function loadPoetsArchive(): PoetryArchiveEntry[] {
  try {
    const raw = window.localStorage.getItem(POETS_ARCHIVE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Loads the persistent global ledger of every poem ID and title ever shown or performed
 * across all episodes, scenes, and playthrough states (unioned with archive history).
 */
export function loadUsedPoemsLedger(): UsedPoemsLedger {
  const idSet = new Set<string>(memoryUsedPoemIds);
  const titleSet = new Set<string>(memoryUsedPoemTitles);

  try {
    const raw = window.localStorage.getItem(POETS_USED_LEDGER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UsedPoemsLedger>;
      if (Array.isArray(parsed?.ids)) {
        for (const id of parsed.ids) {
          if (typeof id === 'string' && id.trim()) idSet.add(id.trim());
        }
      }
      if (Array.isArray(parsed?.titles)) {
        for (const title of parsed.titles) {
          if (typeof title === 'string' && title.trim()) {
            titleSet.add(normalizePoemTitleKey(title));
          }
        }
      }
    }
  } catch {
    // Ignore storage read errors and fall back to memory + archive
  }

  // Union with previously archived poems so players upgrading never see past poems repeat
  const archive = loadPoetsArchive();
  for (const entry of archive) {
    if (entry.poemId) idSet.add(entry.poemId);
    if (entry.title) titleSet.add(normalizePoemTitleKey(entry.title));
  }

  return {
    ids: Array.from(idSet),
    titles: Array.from(titleSet),
  };
}

/**
 * Permanently marks a poem ID & title as used across the entire game so it is never
 * auto-selected or displayed a second time in any episode, scene, or playthrough state.
 */
export function markPoemAsUsed(poem: Pick<PoemPiece, 'id' | 'title'>): UsedPoemsLedger {
  const cleanId = poem.id.trim();
  const cleanTitle = normalizePoemTitleKey(poem.title);

  if (cleanId) memoryUsedPoemIds.add(cleanId);
  if (cleanTitle) memoryUsedPoemTitles.add(cleanTitle);

  const existing = loadUsedPoemsLedger();
  const idSet = new Set<string>(existing.ids);
  const titleSet = new Set<string>(existing.titles);
  if (cleanId) idSet.add(cleanId);
  if (cleanTitle) titleSet.add(cleanTitle);

  const next: UsedPoemsLedger = {
    ids: Array.from(idSet),
    titles: Array.from(titleSet),
  };

  try {
    window.localStorage.setItem(POETS_USED_LEDGER_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  return next;
}

export function isPoemUsed(
  poem: Pick<PoemPiece, 'id' | 'title'>,
  extraExcludeIds: string[] = []
): boolean {
  const ledger = loadUsedPoemsLedger();
  const usedIds = new Set<string>([...ledger.ids, ...extraExcludeIds]);
  const usedTitles = new Set<string>(ledger.titles);
  return usedIds.has(poem.id) || usedTitles.has(normalizePoemTitleKey(poem.title));
}

export function getRemainingUnusedPoems(excludePoemIds: string[] = []): PoemPiece[] {
  const ledger = loadUsedPoemsLedger();
  const usedIds = new Set<string>([...ledger.ids, ...excludePoemIds]);
  const usedTitles = new Set<string>(ledger.titles);
  return POETS_CORNER_POEMS.map((p) => getEffectivePoemPiece(p)).filter(
    (poem) => !usedIds.has(poem.id) && !usedTitles.has(normalizePoemTitleKey(poem.title))
  );
}

export function savePoetArchiveEntry(entry: PoetryArchiveEntry): PoetryArchiveEntry[] {
  // Always keep the global zero-repetition ledger locked in sync with archived performances
  markPoemAsUsed({ id: entry.poemId, title: entry.title });

  const current = loadPoetsArchive();
  const deduped = current.filter(
    (item) =>
      !(
        item.poemId === entry.poemId &&
        item.seasonNumber === entry.seasonNumber &&
        item.episodeInSeason === entry.episodeInSeason
      )
  );
  const next = [entry, ...deduped].slice(0, 120);
  try {
    window.localStorage.setItem(POETS_ARCHIVE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export interface ContinuityCheckResult {
  valid: boolean;
  reason?: string;
}

/**
 * Strict poet-to-poem style verification gate:
 * - Ty (raw slam/spoken word, sharp street-conscious, boardroom ambition, unfiltered accountability)
 * - Mary (soulful/melodic, heartbreak/healing, coastal confessional, emotional conflict & grace)
 * Guarantees a soft romantic/coastal poem is never assigned to Ty and a gritty slam indictment is never assigned to Mary.
 */
export function verifyPoetStyleMatch(poem: PoemPiece): ContinuityCheckResult {
  const tyAllowed = new Set<PoetryStyleTag>(POET_PROFILES.ty_poet.styleTags);
  const maryAllowed = new Set<PoetryStyleTag>(POET_PROFILES.mary_poet.styleTags);

  if (poem.poetId === 'ty_poet') {
    if (!tyAllowed.has(poem.styleTag)) {
      return {
        valid: false,
        reason: `Poem "${poem.title}" style (${poem.styleTag}) does not match Ty's profile.`,
      };
    }
    const invalidTurn = poem.turns.find((t) => t.poetId !== 'ty_poet');
    if (invalidTurn) {
      return {
        valid: false,
        reason: `Solo Ty poem "${poem.title}" contains non-Ty turn (${invalidTurn.id}).`,
      };
    }
    return { valid: true };
  }

  if (poem.poetId === 'mary_poet') {
    if (!maryAllowed.has(poem.styleTag)) {
      return {
        valid: false,
        reason: `Poem "${poem.title}" style (${poem.styleTag}) does not match Mary's profile.`,
      };
    }
    const invalidTurn = poem.turns.find((t) => t.poetId !== 'mary_poet');
    if (invalidTurn) {
      return {
        valid: false,
        reason: `Solo Mary poem "${poem.title}" contains non-Mary turn (${invalidTurn.id}).`,
      };
    }
    return { valid: true };
  }

  // Duet / Two-Perspectives: verify both voices participate and any turn-level styleTag matches its poet
  const hasTy = poem.turns.some((t) => t.poetId === 'ty_poet');
  const hasMary = poem.turns.some((t) => t.poetId === 'mary_poet');
  if (!hasTy || !hasMary) {
    return {
      valid: false,
      reason: `Duet poem "${poem.title}" must include both Ty and Mary turns.`,
    };
  }
  for (const turn of poem.turns) {
    if (!turn.styleTag) continue;
    const allowed = turn.poetId === 'ty_poet' ? tyAllowed : maryAllowed;
    if (!allowed.has(turn.styleTag)) {
      return {
        valid: false,
        reason: `Turn "${turn.id}" style (${turn.styleTag}) mismatches ${turn.poetId}.`,
      };
    }
  }
  return { valid: true };
}

/**
 * Fact-verification gate guaranteeing every selected poem aligns cleanly with active cast lore,
 * season progression, poet style profile, and generation bounds with zero plot holes.
 */
export function verifyPoemContinuity(
  poem: PoemPiece,
  options: {
    activeSeason: number;
    completedEpisodeIds?: number[];
    relationships?: Record<CharacterId, CharacterRelationshipState>;
  }
): ContinuityCheckResult {
  const { activeSeason, completedEpisodeIds = [], relationships } = options;

  const styleCheck = verifyPoetStyleMatch(poem);
  if (!styleCheck.valid) {
    return styleCheck;
  }

  if (poem.minSeason && activeSeason < poem.minSeason) {
    return {
      valid: false,
      reason: `Season ${activeSeason} precedes arc unlock (S${poem.minSeason}).`,
    };
  }
  if (poem.maxSeason && activeSeason > poem.maxSeason) {
    return {
      valid: false,
      reason: `Arc concluded after Season ${poem.maxSeason}.`,
    };
  }
  if (poem.spoilerSafeAfterEpisode && !completedEpisodeIds.includes(poem.spoilerSafeAfterEpisode)) {
    return {
      valid: false,
      reason: `Spoiler gate active until Episode ${poem.spoilerSafeAfterEpisode}.`,
    };
  }

  // Verify every referenced cast character exists in canon roster or active relationship store
  const checkChar = (cid?: CharacterId): boolean => {
    if (!cid) return true;
    return Boolean(CAST_ROSTER[cid] || relationships?.[cid]);
  };

  if (!checkChar(poem.subjectCharacterId) || !checkChar(poem.addressedCharacterId)) {
    return { valid: false, reason: 'Referenced primary cast ID missing from canon roster.' };
  }

  for (const relId of poem.relatedCharacterIds) {
    if (!checkChar(relId)) {
      return { valid: false, reason: `Related cast ID "${relId}" missing from canon roster.` };
    }
  }

  return { valid: true };
}

/**
 * Infers the emotional story trigger behind an episode + chosen branch without touching episode scripts.
 */
export function inferStoryTriggerFromEpisode(
  episode?: EpisodeData | null,
  branch?: EpisodeChoiceBranch | null
): PoetStoryTriggerType {
  if (!episode) return 'cast_portrait';
  if (episode.isReunionEpisode || episode.episodeInSeason === 12) {
    return 'reunion_finale';
  }

  if (episode.isEliminationEpisode || episode.structureType === 'elimination_night') {
    return 'elimination_tribute';
  }
  if (episode.conflictFocus === 'family_personal') {
    return 'family_revelation';
  }

  const combined = `${episode.title} ${episode.synopsis || ''} ${episode.settingLabel || ''} ${
    branch?.title || ''
  } ${branch?.memorySummary || ''} ${branch?.eventModeLabel || ''}`.toLowerCase();

  if (
    combined.includes('eliminat') ||
    combined.includes('evict') ||
    combined.includes('suitcase') ||
    combined.includes('sent home')
  ) {
    return 'elimination_tribute';
  }
  if (
    combined.includes('betray') ||
    combined.includes('backstab') ||
    combined.includes('receipt') ||
    combined.includes('leak') ||
    combined.includes('expose') ||
    combined.includes('abuse') ||
    combined.includes('unforgiv') ||
    combined.includes('walk away') ||
    combined.includes('broken trust')
  ) {
    return 'betrayal';
  }
  if (
    combined.includes('family') ||
    combined.includes('mother') ||
    combined.includes('father') ||
    combined.includes('sister') ||
    combined.includes('cousin') ||
    combined.includes('bloodline') ||
    combined.includes('deed')
  ) {
    return 'family_revelation';
  }
  if (
    combined.includes('return') ||
    combined.includes('comeback') ||
    combined.includes('redeem') ||
    combined.includes('forgiv') ||
    combined.includes('worth') ||
    combined.includes('growth') ||
    combined.includes('heal') ||
    combined.includes('crown') ||
    combined.includes('queen') ||
    combined.includes('faith') ||
    combined.includes('regret') ||
    combined.includes('rise') ||
    combined.includes('strength')
  ) {
    return 'comeback_redemption';
  }
  if (
    combined.includes('fake') ||
    combined.includes('break') ||
    combined.includes('fracture') ||
    combined.includes('fallout') ||
    combined.includes('rival') ||
    combined.includes('apart') ||
    combined.includes('temporary') ||
    combined.includes('boundar')
  ) {
    return 'friendship_broken';
  }

  return 'cast_portrait';
}

/**
 * Determines whether The Poet's Corner should open organically at the end of this episode:
 * - ALWAYS true for Reunion episodes (Ep 12 / isReunionEpisode)
 * - Unpredictable dramatic milestones on selected regular episodes (never every single episode)
 */
export function shouldTriggerPoetsCornerAfterEpisode(
  episode?: EpisodeData | null,
  branch?: EpisodeChoiceBranch | null,
  archive: PoetryArchiveEntry[] = []
): boolean {
  if (!episode) return false;
  if (episode.isReunionEpisode || episode.episodeInSeason === 12) {
    return true;
  }

  const trigger = inferStoryTriggerFromEpisode(episode, branch);
  if (trigger === 'cast_portrait') {
    return false;
  }

  // Cooldown so poetry stays special & unpredictable rather than appearing after every ordinary episode
  const recentlyPerformedThisSeason = archive.filter(
    (entry) =>
      entry.seasonNumber === episode.season &&
      entry.episodeInSeason !== undefined &&
      Math.abs(episode.episodeInSeason - entry.episodeInSeason) < 3
  );
  if (recentlyPerformedThisSeason.length > 0) {
    return false;
  }

  // Deterministic pseudo-unpredictable milestone cadence (e.g. mid-season turn E5/E6, betrayal E8/E9, semi-final E10/E11)
  const hash = (episode.id * 17 + episode.episodeInSeason * 7) % 10;
  if (trigger === 'elimination_tribute' || trigger === 'family_revelation') {
    return hash <= 6;
  }
  return hash <= 4;
}

export interface SelectPoemParams {
  activeSeason: number;
  episode?: EpisodeData | null;
  branch?: EpisodeChoiceBranch | null;
  preferredFormat?: PoetPerformanceFormat | 'auto';
  excludePoemIds?: string[];
  completedEpisodeIds?: number[];
  relationships?: Record<CharacterId, CharacterRelationshipState>;
}

/**
 * Picks the highest-resonance, continuity-verified, style-matched poem strictly from the
 * remaining globally UNUSED pool so no poem ID or title ever repeats across episodes or playthroughs.
 */
export function selectPoemForStoryMoment({
  activeSeason,
  episode,
  branch,
  preferredFormat = 'auto',
  excludePoemIds = [],
  completedEpisodeIds = [],
  relationships,
}: SelectPoemParams): PoemPiece {
  const trigger = inferStoryTriggerFromEpisode(episode, branch);
  const episodeCast = new Set<string>(episode?.activeCharacters || []);
  const ledger = loadUsedPoemsLedger();
  const usedIds = new Set<string>([...excludePoemIds, ...ledger.ids]);
  const usedTitles = new Set<string>(ledger.titles);

  const isUnused = (poem: PoemPiece): boolean =>
    !usedIds.has(poem.id) && !usedTitles.has(normalizePoemTitleKey(poem.title));

  const allReadyPoems = POETS_CORNER_POEMS.map((p) => getEffectivePoemPiece(p)).filter(
    (poem) =>
      !(poem.isCreatorSignature && poem.creatorVerbatimPending) &&
      verifyPoetStyleMatch(poem).valid
  );

  // STRICT GLOBAL ANTI-REPETITION: Pull strictly from the remaining unused pool first
  const allUnusedPoems = allReadyPoems.filter(isUnused);

  const continuityValidUnused = allUnusedPoems.filter(
    (poem) =>
      verifyPoemContinuity(poem, {
        activeSeason,
        completedEpisodeIds,
        relationships,
      }).valid
  );

  // If the player explicitly picked a format, prioritize unused poems matching that format
  const preferredFormatUnused =
    preferredFormat !== 'auto'
      ? continuityValidUnused.filter((p) => p.performanceFormat === preferredFormat)
      : [];

  let pool: PoemPiece[];
  if (preferredFormatUnused.length > 0) {
    pool = preferredFormatUnused;
  } else if (continuityValidUnused.length > 0) {
    pool = continuityValidUnused;
  } else if (allUnusedPoems.length > 0) {
    // Still strictly unused: expand across seasons rather than ever repeating a used poem
    const formatMatchedUnused =
      preferredFormat !== 'auto'
        ? allUnusedPoems.filter((p) => p.performanceFormat === preferredFormat)
        : [];
    pool = formatMatchedUnused.length > 0 ? formatMatchedUnused : allUnusedPoems;
  } else {
    // Only reachable once 100% of every poem in the entire library has been performed
    const continuityValidAny = allReadyPoems.filter(
      (poem) =>
        verifyPoemContinuity(poem, {
          activeSeason,
          completedEpisodeIds,
          relationships,
        }).valid
    );
    pool = continuityValidAny.length > 0 ? continuityValidAny : allReadyPoems;
  }

  const combinedStoryContext = `${episode?.title || ''} ${episode?.synopsis || ''} ${
    episode?.settingLabel || ''
  } ${branch?.title || ''} ${branch?.memorySummary || ''} ${
    branch?.eventModeLabel || ''
  }`.toLowerCase();

  let bestPoem = pool[0] || getEffectivePoemPiece(POETS_CORNER_POEMS[0]);
  let bestScore = -Infinity;

  for (const poem of pool) {
    let score = 0;

    if (preferredFormat !== 'auto' && poem.performanceFormat === preferredFormat) {
      score += 45;
    }
    if (poem.triggerType === trigger) {
      score += 36;
    } else if (poem.secondaryTriggerTypes?.includes(trigger)) {
      score += 28;
    }
    if (
      episode?.isReunionEpisode &&
      (poem.triggerType === 'reunion_finale' ||
        poem.secondaryTriggerTypes?.includes('reunion_finale'))
    ) {
      score += 24;
    }
    if (poem.themeKeywords && poem.themeKeywords.length > 0 && combinedStoryContext.trim()) {
      let keywordHits = 0;
      for (const kw of poem.themeKeywords) {
        if (combinedStoryContext.includes(kw.toLowerCase())) {
          keywordHits += 1;
        }
      }
      score += Math.min(30, keywordHits * 7);
    }
    if (poem.subjectCharacterId && episodeCast.has(poem.subjectCharacterId)) {
      score += 22;
    }
    if (poem.addressedCharacterId && episodeCast.has(poem.addressedCharacterId)) {
      score += 18;
    }
    for (const cid of poem.relatedCharacterIds) {
      if (episodeCast.has(cid)) score += 7;
    }
    if (episode && poem.generationFocus === episode.generation) {
      score += 12;
    }

    // Small deterministic tie-breaker per episode so reunions & milestones stay fresh across seasons
    const deterministicJitter =
      ((poem.id.length * 13 + (episode?.id || activeSeason) * 5 + ledger.ids.length * 3) % 9) * 0.5;
    score += deterministicJitter;

    if (score > bestScore) {
      bestScore = score;
      bestPoem = poem;
    }
  }

  return bestPoem;
}
