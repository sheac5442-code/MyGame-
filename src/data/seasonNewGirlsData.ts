import {
  CAST_IDS,
  CAST_ROSTER,
  PERSONALITY_PROFILES,
  VOICE_PROFILES,
} from './charactersAndVoices';
import { registerCharacterRigAlias } from '../services/characterRigEngine';
import { sanitizeCharacterPortraitUrl } from '../services/customPortraitStorage';
import {
  BuiltInCharacterId,
  CastMember,
  CharacterId,
  CharacterRelationshipState,
  PersonalityArchetypeId,
  VenueId,
} from '../types/game';

export interface SeasonNewGirlCandidate {
  id: CharacterId;
  seasonNumber: number;
  slotNumber: 1 | 2 | 3 | 4;
  name: string;
  moniker: string;
  handle: string;
  age: number;
  hometown: string;
  personalityId: PersonalityArchetypeId;
  voiceProfileId: string;
  baseRigId: BuiltInCharacterId;
  portraitUrl: string;
  customOutfitTintHex: string | null;
  appearanceLabel: string;
  hairstyleLabel: string;
  outfitStyleLabel: string;
  attitudeSummary: string;
  senseOfHumor: string;
  personalHistory: string;
  motivation: string;
  secret: string;
  strengths: [string, string];
  weaknesses: [string, string];
  entranceQuote: string;
  entranceStyle: string;
  catchphrase: string;
  storylineArc: string;
  dramaticImpact: {
    targetRivalId: CharacterId;
    rivalryReason: string;
    targetAllyId: CharacterId;
    allianceReason: string;
    houseDramaBonus: number;
    popularityBonus: number;
    initialStanceSummary: string;
  };
}

/**
 * Canonical adult female characters used as Season Newcomer / Audition Entrants.
 * STRICT ANTI-DUPLICATE RULE: Every character ID has ONE permanent name, face,
 * portrait, backstory, and visual identity across the entire game.
 */
const CANONICAL_NEWCOMER_POOL: CharacterId[] = [
  'camille',
  'kory',
  'monae',
  'zora',
  'taliyah',
  'celeste',
  'tashia',
  'skylar',
  'chloe',
  'imani',
  'roxie',
  'raquel',
  'maya',
];

const SEASON_FEATURED_CAST_EXCLUSIONS: Record<number, CharacterId[]> = {
  1: ['carmen', 'jayda', 'saige', 'amara', 'nyx', 'tatiana', 'roxy', 'keisha', 'monique'],
  2: ['brielle', 'carmen', 'amara', 'saige', 'keisha', 'roxy', 'jayda', 'nyx', 'monique'],
  3: ['carmen', 'amara', 'brielle', 'jayda', 'keisha', 'saige', 'nyx', 'monique', 'tatiana', 'roxy'],
  4: ['roxy', 'brielle', 'carmen', 'monique', 'amara', 'keisha', 'saige', 'jayda', 'tatiana'],
  5: ['nyx', 'carmen', 'jayda', 'monique', 'amara', 'saige', 'keisha', 'tatiana', 'roxy'],
  6: ['saige', 'keisha', 'roxy', 'carmen', 'jayda', 'nyx', 'monique', 'amara'],
  7: ['amara', 'carmen', 'jayda', 'saige', 'roxy', 'nyx', 'monique', 'keisha'],
  8: ['lexi', 'tiana', 'valentina', 'diamond', 'saige', 'khalil', 'monique'],
  9: ['khalil', 'lexi', 'tiana', 'valentina', 'trey', 'carmen', 'monique'],
  10: ['trey', 'lexi', 'tiana', 'khalil', 'monique', 'malik'],
  11: ['darius', 'khalil', 'tiana', 'malik', 'trey', 'monique', 'diamond'],
  12: ['diamond', 'darius', 'trey', 'malik', 'khalil', 'monique', 'valentina'],
  13: ['lexi', 'valentina', 'darius', 'khalil', 'trey', 'malik', 'monique'],
  14: ['lexi', 'darius', 'malik', 'khalil', 'carmen', 'saige', 'trey', 'monique', 'zuri'],
  15: ['zuri', 'chanel', 'priya', 'zena', 'monique', 'julian'],
  16: ['zuri', 'julian', 'kenya', 'gisele', 'zari', 'chanel', 'zena', 'monique', 'nasir'],
  17: ['nasir', 'sasha', 'zuri', 'chanel', 'zari', 'kenya', 'monique', 'julian', 'zena', 'priya'],
  18: ['zuri', 'priya', 'chanel', 'nasir', 'kenya', 'zari', 'julian', 'monique', 'zena'],
  19: ['monique', 'carmen', 'lexi', 'zuri', 'saige', 'diamond', 'kenya', 'nasir', 'darius', 'chanel', 'priya', 'julian', 'zena'],
  20: ['monique', 'zuri', 'priya', 'zena', 'chanel', 'carmen', 'saige', 'nasir', 'julian', 'darius', 'lexi', 'diamond', 'keisha', 'gisele', 'zari', 'sasha', 'kenya', 'roxy'],
  21: ['raquel', 'maya', 'carmen', 'amara', 'nyx', 'saige', 'priya'],
  22: ['raquel', 'maya', 'carmen', 'amara', 'nyx', 'saige', 'priya'],
  23: ['raquel', 'maya', 'carmen', 'amara', 'nyx', 'saige', 'priya'],
  24: ['raquel', 'maya', 'carmen', 'amara', 'nyx', 'saige', 'priya'],
  25: ['raquel', 'maya', 'carmen', 'amara', 'nyx', 'saige', 'priya'],
};

const VALID_SEASONS: number[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
  11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  21, 22, 23, 24, 25,
];

function buildCanonicalCandidateForSeason(
  charId: CharacterId,
  seasonNumber: number,
  slotNumber: 1 | 2 | 3 | 4
): SeasonNewGirlCandidate {
  const member = CAST_ROSTER[charId] || CAST_ROSTER.camille;
  const targetRivalId: CharacterId =
    member.initialEnemies[0] ||
    (seasonNumber <= 7
      ? 'carmen'
      : seasonNumber <= 14
        ? 'tiana'
        : seasonNumber <= 20
          ? 'chanel'
          : 'celeste');
  const targetAllyId: CharacterId =
    member.initialFriends[0] ||
    (seasonNumber <= 7
      ? 'jayda'
      : seasonNumber <= 14
        ? 'lexi'
        : seasonNumber <= 20
          ? 'zuri'
          : 'simone');

  const seasonLabel =
    seasonNumber >= 21
      ? `The Next Chapter · Season ${seasonNumber}`
      : `Season ${seasonNumber}`;

  const rivalName = CAST_ROSTER[targetRivalId]?.name || 'the frontrunner';
  const allyName = CAST_ROSTER[targetAllyId]?.name || 'her day-one allies';

  return {
    id: member.id,
    seasonNumber,
    slotNumber,
    name: member.name,
    moniker: member.moniker,
    handle: member.handle,
    age: member.age,
    hometown: member.hometown,
    personalityId: member.personalityId,
    voiceProfileId: member.voiceProfileId,
    baseRigId: (member.baseRigId || member.id) as BuiltInCharacterId,
    portraitUrl: member.portraitUrl,
    customOutfitTintHex: null,
    appearanceLabel: member.appearanceSummary,
    hairstyleLabel: member.hairstyle,
    outfitStyleLabel: member.fashionIdentity,
    attitudeSummary: member.attitudeSummary,
    senseOfHumor: member.senseOfHumor,
    personalHistory: member.personalHistory,
    motivation: member.goals,
    secret: member.secrets[0] || `${member.name} arrived with receipts nobody saw coming.`,
    strengths: [
      member.strengths[0] || 'Unshakeable presence',
      member.strengths[1] || 'Sharp strategic instincts',
    ],
    weaknesses: [
      member.weaknesses[0] || 'Refuses to take a back seat',
      member.weaknesses[1] || 'Tests boundaries early',
    ],
    entranceQuote: (() => {
      const rawLine =
        member.auditionConfessionalText ||
        member.catchphrases?.[0] ||
        "I'm here to stand on real business!";
      return rawLine.toLowerCase().includes(member.name.toLowerCase())
        ? rawLine
        : `What's up everybody! I'm ${member.name} from ${member.hometown}, and ${seasonLabel} just leveled up. ${rawLine}`;
    })(),
    entranceStyle:
      member.entranceStyle ||
      `Steps into the Grand Foyer in ${member.fashionIdentity.split('—')[0].trim()} claiming center frame.`,
    catchphrase:
      member.catchphrases?.[0] || `Remember the name ${member.name} when the finale rolls!`,
    storylineArc:
      seasonNumber >= 21
        ? `Joins ${seasonLabel} as a grounded alumni strategist and mentor, clashing early with ${rivalName} while backing ${allyName}.`
        : `Shakes up ${seasonLabel} on arrival by testing ${rivalName} and locking arms with ${allyName} for key votes.`,
    dramaticImpact: {
      targetRivalId,
      rivalryReason: `Sparks immediate friction with ${rivalName} over leadership and house direction.`,
      targetAllyId,
      allianceReason: `Builds an immediate bond with ${allyName} grounded in mutual respect.`,
      houseDramaBonus: 18 + ((seasonNumber + slotNumber) % 7),
      popularityBonus: 18 + ((seasonNumber + slotNumber) % 6),
      initialStanceSummary: `${member.name} (${member.moniker}) brings her permanent identity and signature voice straight into ${seasonLabel}.`,
    },
  };
}

export const SEASON_NEW_GIRL_CANDIDATES: Record<number, SeasonNewGirlCandidate[]> = {};

VALID_SEASONS.forEach((seasonNum, idx) => {
  const excluded = new Set<CharacterId>(SEASON_FEATURED_CAST_EXCLUSIONS[seasonNum] || []);
  const eligible = CANONICAL_NEWCOMER_POOL.filter((cid) => !excluded.has(cid));
  const picks: CharacterId[] = [];
  for (let offset = 0; offset < eligible.length && picks.length < 4; offset++) {
    const candidateId = eligible[(idx * 4 + offset) % eligible.length];
    if (!picks.includes(candidateId)) {
      picks.push(candidateId);
    }
  }
  SEASON_NEW_GIRL_CANDIDATES[seasonNum] = picks.map((cid, slotIdx) =>
    buildCanonicalCandidateForSeason(cid, seasonNum, (slotIdx + 1) as 1 | 2 | 3 | 4)
  );
});

const LEGACY_NEWGIRL_ID_REMAP: Record<string, CharacterId> = {
  newgirl_s01_kamille: 'camille',
  newgirl_s01_breezy: 'kory',
  newgirl_s01_jazmine: 'monae',
  newgirl_s02_india: 'zora',
  newgirl_s02_sienna: 'taliyah',
  newgirl_s02_kendra: 'celeste',
};

/**
 * Resolves any saved Season New Girl ID (including legacy pre-deduplication IDs)
 * cleanly back to a permanent unique canonical cast character.
 */
export function resolveCanonicalNewGirlId(rawId?: CharacterId | null): CharacterId | undefined {
  if (!rawId) return undefined;
  if (CAST_ROSTER[rawId]) return rawId;
  if (LEGACY_NEWGIRL_ID_REMAP[rawId]) return LEGACY_NEWGIRL_ID_REMAP[rawId];
  if (rawId.startsWith('newgirl_')) {
    const tokens = rawId.split('_');
    const seasonMatch = tokens[1]?.match(/^s(\d+)$/);
    const slotNum = seasonMatch ? Number(seasonMatch[1]) : 1;
    const pool = getSeasonNewGirlCandidates(slotNum);
    return pool[0]?.id || 'camille';
  }
  return rawId;
}

/**
 * Retrieves the 4 unique candidates for any season (1..25)
 */
export function getSeasonNewGirlCandidates(seasonNumber: number): SeasonNewGirlCandidate[] {
  const normalized =
    seasonNumber >= 31 && seasonNumber <= 35 ? seasonNumber - 10 : seasonNumber;
  const s = VALID_SEASONS.includes(normalized)
    ? normalized
    : Math.min(25, Math.max(1, normalized));
  return SEASON_NEW_GIRL_CANDIDATES[s] || SEASON_NEW_GIRL_CANDIDATES[1];
}

/**
 * Ensures the selected Season Newcomer candidate exists on CAST_ROSTER without creating
 * a duplicate character identity or overriding an existing permanent face.
 */
export function registerSeasonNewGirl(candidate: SeasonNewGirlCandidate): CastMember {
  const existing = CAST_ROSTER[candidate.id];
  if (existing) {
    if (!existing.featuredSeasons.includes(candidate.seasonNumber)) {
      existing.featuredSeasons = Array.from(
        new Set([...existing.featuredSeasons, candidate.seasonNumber])
      ).sort((a, b) => a - b);
    }
    return existing;
  }

  const resolvedBaseRigId = candidate.baseRigId;
  const resolvedPortraitUrl = sanitizeCharacterPortraitUrl(
    candidate.id,
    candidate.portraitUrl,
    resolvedBaseRigId,
    candidate.name
  );

  registerCharacterRigAlias(candidate.id, resolvedBaseRigId);

  const vp = VOICE_PROFILES[candidate.voiceProfileId] || VOICE_PROFILES.voice_the_boss_f;

  const member: CastMember = {
    id: candidate.id,
    name: candidate.name,
    handle: candidate.handle,
    moniker: candidate.moniker,
    sex: 'female',
    role: 'contestant',
    generation:
      candidate.seasonNumber <= 7
        ? 1
        : candidate.seasonNumber <= 14
          ? 2
          : candidate.seasonNumber <= 20
            ? 3
            : 4,
    debutSeason: candidate.seasonNumber,
    featuredSeasons: [candidate.seasonNumber],
    age: candidate.age,
    hometown: candidate.hometown,
    languages: 'English',
    appearanceSummary: candidate.appearanceLabel,
    skinTone: 'Warm radiant caramel',
    bodyType: 'Curvy glam hourglass',
    hairstyle: candidate.hairstyleLabel,
    fashionIdentity: candidate.outfitStyleLabel,
    attitudeSummary: candidate.attitudeSummary,
    senseOfHumor: candidate.senseOfHumor,
    voiceIdentityLabel: vp.label,
    personalHistory: candidate.personalHistory,
    strengths: [...candidate.strengths],
    weaknesses: [...candidate.weaknesses],
    secrets: [candidate.secret],
    romanticHistory: 'Keeps her private life strictly separate from camera games.',
    catchphrases: [candidate.catchphrase, candidate.entranceQuote],
    initialFriends: [candidate.dramaticImpact.targetAllyId],
    initialEnemies: [candidate.dramaticImpact.targetRivalId],
    portraitUrl: resolvedPortraitUrl,
    accentColor: candidate.customOutfitTintHex || '#ec4899',
    defaultVenue: VenueId.GRAND_FOYER,
    bio: `${candidate.moniker} from ${candidate.hometown}. ${candidate.attitudeSummary}`,
    goals: candidate.motivation,
    likes: ['Loyalty', 'Respect', 'Winning', 'Clean style', 'Good food'],
    dislikes: ['Fake friends', 'Sneaky votes', 'Cold tea', 'Excuses'],
    personalityId: candidate.personalityId,
    voiceProfileId: candidate.voiceProfileId,
    baseFriendship: 55,
    baseRivalry: 35,
    baseTrust: 55,
    baseRespect: 68,
    baseLoyalty: 62,
    baseBusiness: 66,
    baseReputation: 74,
    isCustomCreated: false,
    baseRigId: resolvedBaseRigId,
    customOutfitTintHex: null,
    entranceStyle: candidate.entranceStyle,
    auditionConfessionalText: candidate.entranceQuote,
    auditionShadeText: candidate.secret,
  };

  CAST_ROSTER[candidate.id] = member;
  if (!CAST_IDS.includes(candidate.id)) {
    CAST_IDS.push(candidate.id);
  }

  return member;
}

/**
 * Creates initial relationship state for the selected entrant.
 */
export function buildRelationshipStateForNewGirl(
  candidate: SeasonNewGirlCandidate
): CharacterRelationshipState {
  const existing = CAST_ROSTER[candidate.id];
  return {
    friendship: existing?.baseFriendship ?? 56,
    rivalry: existing?.baseRivalry ?? 32,
    trust: existing?.baseTrust ?? 56,
    respect: existing?.baseRespect ?? 68,
    loyalty: existing?.baseLoyalty ?? 64,
    jealousy: 25,
    romanticInterest: 15,
    businessPartnership: existing?.baseBusiness ?? 64,
    personalResentment: 18,
    familyBond: 20,
    professionalReputation: existing?.baseReputation ?? 72,
    inAlliance: false,
    eliminated: false,
    voiceProfileId: candidate.voiceProfileId,
    personalityId: candidate.personalityId,
    unlockedOutfits: [`fit_${candidate.id}`],
    activeOutfitId: `fit_${candidate.id}`,
  };
}
