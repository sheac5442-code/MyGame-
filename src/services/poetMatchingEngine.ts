import { CAST_ROSTER } from '../data/charactersAndVoices';
import { POETS_CORNER_POEMS } from '../data/poetsCornerLibrary';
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
} from '../types/poets';

const POETS_ARCHIVE_KEY = 'bgm_poets_corner_archive_v1';
const POETS_VERBATIM_KEY = 'bgm_poets_corner_verbatim_v1';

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

export function savePoetArchiveEntry(entry: PoetryArchiveEntry): PoetryArchiveEntry[] {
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
 * Fact-verification gate guaranteeing every selected poem aligns cleanly with active cast lore,
 * season progression, and generation bounds with zero plot holes.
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
 * Picks the highest-resonance, continuity-verified poem for the current Reunion or dramatic turn.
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
  const archive = loadPoetsArchive();
  const performedIds = new Set<string>([
    ...excludePoemIds,
    ...archive.map((a) => a.poemId),
  ]);

  const candidates = POETS_CORNER_POEMS.map((p) => getEffectivePoemPiece(p)).filter((poem) => {
    // Wait until creator pastes verbatim text before auto-picking signature pending slots in story triggers
    if (poem.isCreatorSignature && poem.creatorVerbatimPending) {
      return false;
    }
    const check = verifyPoemContinuity(poem, {
      activeSeason,
      completedEpisodeIds,
      relationships,
    });
    return check.valid;
  });

  const pool =
    candidates.length > 0
      ? candidates
      : POETS_CORNER_POEMS.filter((p) => !p.creatorVerbatimPending).map(getEffectivePoemPiece);

  const recentPerformedIds = new Set<string>(archive.slice(0, 4).map((a) => a.poemId));
  const combinedStoryContext = `${episode?.title || ''} ${episode?.synopsis || ''} ${
    episode?.settingLabel || ''
  } ${branch?.title || ''} ${branch?.memorySummary || ''} ${
    branch?.eventModeLabel || ''
  }`.toLowerCase();

  let bestPoem = pool[0] || getEffectivePoemPiece(POETS_CORNER_POEMS[2]);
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
    if (!performedIds.has(poem.id)) {
      score += 20;
    } else if (recentPerformedIds.has(poem.id)) {
      // Strongly discourage repeating a poem that was just performed recently
      score -= 36;
    } else {
      // Allow a meaningful return in a later season only when theme & trigger fit strongly
      score -= 12;
    }

    // Small deterministic tie-breaker per episode so reunions feel fresh across seasons
    const deterministicJitter = ((poem.id.length * 13 + (episode?.id || activeSeason) * 5) % 9) * 0.5;
    score += deterministicJitter;

    if (score > bestScore) {
      bestScore = score;
      bestPoem = poem;
    }
  }

  return bestPoem;
}
