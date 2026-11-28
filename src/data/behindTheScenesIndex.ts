import {
  BtsCategoryId,
  BtsCategoryMeta,
  BtsCharacterDossier,
  BtsProgressState,
  BtsSceneDefinition,
} from '../types/behindTheScenes';
import { CharacterId } from '../types/game';
import { CAST_IDS, CAST_ROSTER } from './charactersAndVoices';
import { BTS_DOSSIERS_PART_1 } from './btsProfilesPart1';
import { BTS_DOSSIERS_PART_2 } from './btsProfilesPart2';
import { BTS_SCENES_PART_1 } from './btsScenesPart1';
import { BTS_SCENES_PART_2 } from './btsScenesPart2';
import { readProtectedStorage, writeProtectedStorage } from '../utils/secureSaveStorage';

export const BTS_STORAGE_KEY = 'b2b_behind_the_scenes_v1';

/**
 * Exact 7 Featured Group Characters from the Uploaded Group Reference
 * (Preserved 100% with their authentic sprites, voices, and outfits; zero replacement of other cast)
 */
export const FEATURED_GROUP_CAST_IDS: CharacterId[] = [
  'amara', // Nylah "Nyny"
  'zena',
  'jayda',
  'nyx',
  'luna',
  'priya',
  'saige',
];

export const BTS_CATEGORIES: BtsCategoryMeta[] = [
  {
    id: 'untold_story',
    order: 1,
    title: 'The Untold Story',
    shortTitle: 'Untold Story',
    tagline: 'Deeper stories behind major franchise turning points.',
    description:
      'Uncover the hidden catalysts behind the 1995 Founders Covenant, the Empire Project coalition, and the $1.84M Crown Tax.',
  },
  {
    id: 'behind_closed_doors',
    order: 2,
    title: 'Behind Closed Doors',
    shortTitle: 'Closed Doors',
    tagline: 'Private conversations players never witnessed.',
    description:
      'Step inside locked stairwells, velvet VIP booths, and midnight war rooms where alliances shifted out of sight.',
  },
  {
    id: 'before_the_fame',
    order: 3,
    title: 'Before the Fame',
    shortTitle: 'Before Fame',
    tagline: 'Character histories before entering the main storyline.',
    description:
      'Flashbacks to Detroit rainstorms, Houston diner napkins, and Atlanta driveways before the chandeliers turned on.',
  },
  {
    id: 'the_real_tea',
    order: 4,
    title: 'The Real Tea',
    shortTitle: 'The Real Tea',
    tagline: 'Secrets, rumors, hidden conflicts, and unexpected revelations.',
    description:
      'Follow the glam-room metadata trails, unsealed port manifests, and midnight receipts that blew open every cover-up.',
  },
  {
    id: 'confessionals',
    order: 5,
    title: 'Confessionals',
    shortTitle: 'Confessionals',
    tagline: 'Individual character interviews revealing their true thoughts.',
    description:
      'Sit across from the cast as they drop the armor, roast rivals, confess regrets, and speak directly into the documentary lens.',
  },
  {
    id: 'family_matters',
    order: 6,
    title: 'Family Matters',
    shortTitle: 'Family Matters',
    tagline: 'Family history, relationships, childhood, and personal struggles.',
    description:
      'Inside the verified founding households, married brotherhood, and Next-Chapter kids balancing love with legacy.',
  },
  {
    id: 'the_fallout',
    order: 7,
    title: 'The Fallout',
    shortTitle: 'The Fallout',
    tagline: 'What happened after major arguments, betrayals, and showdowns.',
    description:
      'Watch what unfolded ten minutes after the Investor Showdown and the morning after Season 2’s foreclosure battle.',
  },
  {
    id: 'deleted_scenes',
    order: 8,
    title: 'Deleted Scenes',
    shortTitle: 'Deleted Scenes',
    tagline: 'Uncut bonus scenes expanding the story without contradicting canon.',
    description:
      'From Jayda’s 7 AM pancake boycott to the husbands’ smoke-alarm cook-off tape—comedy and heat cut for broadcast time.',
  },
  {
    id: 'the_other_side',
    order: 9,
    title: 'The Other Side',
    shortTitle: 'The Other Side',
    tagline: 'Major clashes shown from another character’s perspective.',
    description:
      'Choose which side of the argument to explore—and unlock secret archive tapes when you watch both truths.',
  },
  {
    id: 'unseen_moments',
    order: 10,
    title: 'Unseen Moments',
    shortTitle: 'Unseen Moments',
    tagline: 'Emotional, funny, dramatic, and intimate moments off-camera.',
    description:
      'Midnight rooftop vows, empty foyer goodbyes after Season 20, and the Brass Vault letter after Stage 300.',
  },
];

export const BTS_SCENES: BtsSceneDefinition[] = [
  ...BTS_SCENES_PART_1,
  ...BTS_SCENES_PART_2,
];

const HANDCRAFTED_DOSSIERS: BtsCharacterDossier[] = [
  ...BTS_DOSSIERS_PART_1,
  ...BTS_DOSSIERS_PART_2,
];

const HANDCRAFTED_DOSSIER_MAP = new Map<string, BtsCharacterDossier>(
  HANDCRAFTED_DOSSIERS.map((d) => [d.characterId, d])
);

/**
 * Generates an authentic, canon-grounded supplemental dossier & playable confessional
 * for any additional main cast member in CAST_ROSTER so ZERO established cast members
 * are left out of the Behind The Scenes Cast Dossiers library.
 */
function buildCanonGroundedDossierForCastMember(charId: CharacterId): BtsCharacterDossier | null {
  const member = CAST_ROSTER[charId];
  if (!member || charId === 'narrator') return null;

  const hometown = member.hometown || 'B2B Universe';
  const gen = (member.generation as 1 | 2 | 3 | 4) || 2;
  const familyInfo = member.familyConnections || 'Protected private family circle';
  const bioText =
    member.bio ||
    `${member.name} brings unmistakable ${hometown} energy to Baddies to Boardrooms.`;

  return {
    characterId: charId,
    displayName: member.name,
    moniker: member.moniker || 'Mansion Powerhouse',
    generation: gen,
    eraLabel: `Generation ${gen} Cast · ${hometown}`,
    hometown,
    featuredGroupMember: FEATURED_GROUP_CAST_IDS.includes(charId),
    establishedCanonFacts: [
      `${member.name} (“${member.moniker || 'Cast Icon'}”) hails from ${hometown}.`,
      bioText,
      `Family Connection: ${familyInfo}.`,
    ],
    supplementalDisclaimer:
      'Established game bio facts appear above; documentary psychology and private confessional below are supplemental fictional expansions faithful to canon.',
    lifeBeforeGame: `Before stepping into Baddies to Boardrooms, ${member.name} built real-world grit and reputation in ${hometown}, refusing to take shortcuts or let gatekeepers define their worth.`,
    upbringingAndChildhood: `Shaped by ${hometown} community roots and close family expectations (${familyInfo}), learning early to stand firm whenever challenged.`,
    familyRelationships: `${familyInfo} — keeping loved ones proud and protected remains the unspoken compass behind every on-camera decision.`,
    personality: `Authentic, fiercely self-respecting, sharp-tongued when provoked, and deeply loyal to people who prove they move with integrity.`,
    insecurities: `Quietly dislikes being reduced to a single viral argument when there is real craft, discipline, and heart behind the persona.`,
    biggestFears: `Trusting the wrong ally in a high-stakes room and watching a hard-earned venture get sabotaged.`,
    ambitions: `Scaling ${hometown} talent and ownership into permanent equity inside the B2B network.`,
    emotionalStruggles: `Balancing camera-ready toughness with the private exhaustion of carrying expectations for an entire circle back home.`,
    strengths: ['Authentic presence', 'Fast instinct for fake energy', 'Loyal to true allies', 'Unshakeable pride'],
    weaknesses: ['Slow to drop armor', 'Direct tone can spark quick heat', 'Hates asking for backup'],
    personalBoundaries: `Never disrespect ${hometown}, never drag family into house shade, and always bring receipts if you call their name.`,
    trustIssues: `Earned the hard way—measures loyalty by who stands beside them after cameras cut, not who cheers on red carpets.`,
    friendships: `Values real, zero-pretense bonds built on mutual respect and shared grind across the cast.`,
    rivalries: `Clashes immediately with clout-chasers, backroom gossips, and anyone trying to lowball the house.`,
    whatMakesThemAngry: `Two-faced energy, fake rumors, and people acting brave only when cameras roll.`,
    whatMakesThemEmotional: `Looking back at where they started in ${hometown} and seeing how far the whole cast climbed together.`,
    whatMakesThemLaugh: `Uncut kitchen roasts, backstage bloopers, and watching rivals fumble their own bluffs.`,
    whatTheyHide: `A much softer, protective heart than their sharpest on-camera clapbacks suggest.`,
    whatTheyRegret: `Letting loud rooms rush moments that deserved a quiet one-on-one conversation.`,
    whatTheyWishPeopleUnderstood: `Standing your ground loudly isn’t about starting drama—it’s about refusing to be erased.`,
    howExperiencesShapeDecisions: `Always protects ownership, family honor, and long-term freedom over temporary headlines.`,
    howTheyChangeAcrossSeasons: `Sharpens raw street-and-hustle instinct into confident executive poise without ever losing their ${hometown} soul.`,
    confessionalTitle: `Uncut Truth from ${hometown}`,
    confessionalSeasonRef: `Generation ${gen} Vault Interview`,
    confessionalQuotePreview: `"Everybody sees the highlight reel. Nobody sees what it took to walk out of ${hometown} and own every room we stepped into."`,
    confessionalBeats: [
      {
        id: `bts_auto_conf_${charId}_1`,
        speakerId: charId,
        speakerDisplayName: member.name,
        text: `Let’s keep it one hundred since the documentary camera is already rolling. Coming out of ${hometown}, nobody hands you marble floors or velvet booths—you fight for every inch of respect.`,
        cameraDirection: `EDITORIAL MEDIUM CLOSE-UP — Warm studio backlight frames ${member.name}.`,
        characterAction: `${member.name} leans forward with grounded confidence.`,
        facialExpression: 'Direct, authentic presence.',
        emotion: 'confident',
        gesture: 'leaning_in',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'luxury',
        backgroundSound: 'Quiet confessional studio room tone.',
      },
      {
        id: `bts_auto_conf_${charId}_2`,
        speakerId: charId,
        speakerDisplayName: member.name,
        text: `Yeah, we had wild nights, loud arguments, and moments I wish I handled smoother behind closed doors. Still—when the real threats showed up, this house locked arms and proved everybody wrong.`,
        cameraDirection: 'SLOW PUSH-IN — Genuine pride softens the stare.',
        characterAction: `${member.name} nods cleanly with a warm smirk.`,
        facialExpression: 'Unfiltered pride and loyalty.',
        emotion: 'amused',
        gesture: 'clapping_back',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'triumph',
        sceneTransition: 'FADE OUT',
      },
    ],
    confessionalEndingRevelation: `${member.name} quietly mentored newcomers behind the scenes in ${hometown}, making sure the next wave arrived knowing their worth.`,
  };
}

/**
 * Complete Cast Dossier Directory:
 * - Handcrafted deep 21-facet dossiers first (All 7 Featured Group + Core Gen 1, 2, 3, 4 leads)
 * - Followed by canon-grounded dossiers for EVERY remaining established cast member in CAST_ROSTER
 */
export const ALL_BTS_CHARACTER_DOSSIERS: BtsCharacterDossier[] = (() => {
  const result: BtsCharacterDossier[] = [...HANDCRAFTED_DOSSIERS];
  const seen = new Set<string>(result.map((d) => d.characterId));
  for (const cid of CAST_IDS) {
    if (seen.has(cid) || cid === 'narrator') continue;
    const generated = buildCanonGroundedDossierForCastMember(cid);
    if (generated) {
      result.push(generated);
      seen.add(cid);
    }
  }
  return result;
})();

export function getBtsDossierByCharacterId(charId: CharacterId): BtsCharacterDossier | undefined {
  return (
    HANDCRAFTED_DOSSIER_MAP.get(charId) ||
    ALL_BTS_CHARACTER_DOSSIERS.find((d) => d.characterId === charId)
  );
}

export function getBtsScenesByCategory(categoryId: BtsCategoryId): BtsSceneDefinition[] {
  return BTS_SCENES.filter((s) => s.categoryId === categoryId);
}

export function getBtsScenesByCharacter(charId: CharacterId): BtsSceneDefinition[] {
  return BTS_SCENES.filter(
    (s) =>
      s.charactersPresent.includes(charId) ||
      s.beats.some((b) => b.speakerId === charId || b.stageCastIds?.includes(charId))
  );
}

export function getBtsScenesBySeason(seasonNumber: number): BtsSceneDefinition[] {
  return BTS_SCENES.filter((s) => s.seasonNumber === seasonNumber);
}

export interface BtsCollectionMeta {
  id: string;
  title: string;
  subtitle: string;
  filterFn: (scene: BtsSceneDefinition) => boolean;
}

export const BTS_CURATED_COLLECTIONS: BtsCollectionMeta[] = [
  {
    id: 'featured_group',
    title: 'Featured Seven: The Empire Project Vault',
    subtitle: 'Exclusive scenes with Nylah, Zena, Jayda, Nyx, Luna, Priya, and Saige.',
    filterFn: (s) => Boolean(s.featuredGroupCast),
  },
  {
    id: 'rivalries_and_betrayals',
    title: 'Rivalries, Leaks & Secret Calls',
    subtitle: 'The stairwells, cloud metadata trails, forged notes, and investor bluffs.',
    filterFn: (s) =>
      s.categoryId === 'behind_closed_doors' ||
      s.categoryId === 'the_real_tea' ||
      s.categoryId === 'the_other_side',
  },
  {
    id: 'family_and_legacy',
    title: 'Bloodlines, Marriages & The Next Chapter',
    subtitle: 'Founding families, Sunday dinners, cook-off comedy, and the Brass Vault.',
    filterFn: (s) => s.categoryId === 'family_matters' || s.generation === 4,
  },
  {
    id: 'before_and_after',
    title: 'Before the Cameras & After the Lights',
    subtitle: 'Origin flashbacks, 3 AM boardrooms, and unseen rooftop vows.',
    filterFn: (s) =>
      s.categoryId === 'before_the_fame' ||
      s.categoryId === 'unseen_moments' ||
      s.categoryId === 'the_fallout',
  },
];

export const DEFAULT_BTS_PROGRESS: BtsProgressState = {
  unlockedSceneIds: BTS_SCENES.filter((s) => s.unlockKeyCost === 0).map((s) => s.id),
  watchedSceneIds: [],
  watchedConfessionalIds: [],
  unlockedSecretEndingIds: [],
  exploredPerspectives: {},
  vaultKeys: 3, // Start players with 3 complimentary Vault Keys + earn +1 per watched scene/confessional
  spoilerShieldEnabled: true,
};

export function loadBtsProgress(): BtsProgressState {
  try {
    const raw = readProtectedStorage(BTS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BTS_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<BtsProgressState>;
    const baseFreeIds = BTS_SCENES.filter((s) => s.unlockKeyCost === 0).map((s) => s.id);
    return {
      unlockedSceneIds: Array.from(
        new Set([...baseFreeIds, ...(Array.isArray(parsed.unlockedSceneIds) ? parsed.unlockedSceneIds : [])])
      ),
      watchedSceneIds: Array.isArray(parsed.watchedSceneIds) ? parsed.watchedSceneIds : [],
      watchedConfessionalIds: Array.isArray(parsed.watchedConfessionalIds)
        ? parsed.watchedConfessionalIds
        : [],
      unlockedSecretEndingIds: Array.isArray(parsed.unlockedSecretEndingIds)
        ? parsed.unlockedSecretEndingIds
        : [],
      exploredPerspectives:
        parsed.exploredPerspectives && typeof parsed.exploredPerspectives === 'object'
          ? parsed.exploredPerspectives
          : {},
      vaultKeys:
        typeof parsed.vaultKeys === 'number' && Number.isFinite(parsed.vaultKeys)
          ? Math.max(0, parsed.vaultKeys)
          : DEFAULT_BTS_PROGRESS.vaultKeys,
      spoilerShieldEnabled:
        typeof parsed.spoilerShieldEnabled === 'boolean'
          ? parsed.spoilerShieldEnabled
          : true,
    };
  } catch {
    return { ...DEFAULT_BTS_PROGRESS };
  }
}

export function saveBtsProgress(state: BtsProgressState): void {
  try {
    writeProtectedStorage(BTS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues safely
  }
}
