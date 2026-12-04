import {
  CharacterId,
  ChoiceIntentionTag,
  DialogueBeat,
  EmotionState,
  EpisodeChoiceBranch,
  EpisodeConflictFocus,
  EpisodeData,
  EpisodeDecisionCheckpoint,
  EpisodeStructureType,
  GenerationId,
  GestureState,
  VenueId,
} from '../../types/game';
import { VENUES } from '../venuesAndStore';
import { resolveGenerationEpisodeVenue } from '../generationEnvironmentsLibrary';
import { ALL_EPISODE_ENHANCEMENTS } from './enhancements';

export type RawEmotion = EmotionState | 'sad';
export type RawGesture = GestureState | 'laughing' | 'shocked';
export type RawCameraEffect = 'zoom_speaker' | 'shake_impact' | 'wide_group' | 'split_confessional';

export type RawStructureType =
  | EpisodeStructureType
  | 'luxury_trip'
  | 'party_blowup'
  | 'house_meeting'
  | 'talent_challenge'
  | 'house_party'
  | 'house_arrival'
  | 'elimination_shock'
  | 'reunion_special'
  | 'kitchen_argument'
  | 'alliance_formation'
  | 'betrayal';

export type RawConflictFocus =
  | EpisodeConflictFocus
  | 'reputation_image'
  | 'rank_status'
  | 'trust_betrayal'
  | 'eliminations_power'
  | 'competition_wins'
  | 'family_drama'
  | 'status_shift'
  | 'house_rules'
  | 'reputation_vs_image'
  | 'ambition_vs_friendship'
  | 'house_secrets'
  | 'betrayal'
  | 'love_and_heartbreak'
  | 'business_rivalry'
  | 'money_vs_loyalty'
  | 'vanity_war'
  | 'clout_vs_character';

export type RawIntentionTag =
  | ChoiceIntentionTag
  | 'spark_chaos'
  | 'make_peace'
  | 'expose_truth'
  | 'alliance_pact'
  | 'sabotage_rival'
  | 'play_peacemaker'
  | 'defend_ally'
  | 'social_media_clapback';

export type BeatSpec = [
  speakerId: CharacterId,
  targetOrConfessional: CharacterId | 'confessional' | 'player' | undefined,
  emotion: RawEmotion,
  gesture: RawGesture,
  cameraEffect: RawCameraEffect,
  voiceDirection: string,
  text: string,
  venueOverride?: VenueId,
];

export type RawRelationshipDelta = {
  friendship?: number;
  rivalry?: number;
  trust?: number;
  respect?: number;
  loyalty?: number;
  jealousy?: number;
  romanticInterest?: number;
  businessPartnership?: number;
  personalResentment?: number;
  familyBond?: number;
  professionalReputation?: number;
  reputation?: number;
  suspicion?: number;
  amusement?: number;
  popularity?: number;
  alliance?: boolean | number;
  romance?: boolean | number;
  betrayed?: boolean | number;
  eliminated?: boolean | number;
  returned?: boolean | number;
};

export interface OptionSpec {
  optionCode: 'A' | 'B' | 'C' | 'D';
  intentionTag?: RawIntentionTag;
  title: string;
  actionText: string;
  timerMinutes?: number;
  eventModeLabel: string;
  dramaDelta: number;
  popularityDelta: number;
  reputationDelta: number;
  influenceDelta: number;
  cashReward: number;
  relationshipChanges: Partial<Record<CharacterId, RawRelationshipDelta>>;
  memorySummary: string;
  continuityTag?: string;
  resolutionBeats: BeatSpec[];
}

export interface CheckpointSpec {
  stageIndex: 1 | 2 | 3;
  promptBanner: string;
  leadBeats: BeatSpec[];
  options: OptionSpec[];
}

export interface EpisodeScriptSpec {
  season: number;
  episodeInSeason: number;
  title: string;
  structureType: RawStructureType;
  conflictFocus?: RawConflictFocus;
  venueId: VenueId;
  settingLabel: string;
  activeCharacters: CharacterId[];
  visualDirection: string;
  audioTrackDescription: string;
  synopsis: string;
  isBonus?: boolean;
  isEliminationEpisode?: boolean;
  isReunionEpisode?: boolean;
  gemUnlockCost?: number;
  openingBeats: BeatSpec[];
  cp1: CheckpointSpec;
  cp2: CheckpointSpec;
  cp3: CheckpointSpec;
  cliffhanger?: string;
}

const normalizeSpeaker = (cid: CharacterId): CharacterId => {
  if (cid === 'nylah') return 'amara';
  if (cid === 'shea' || cid === 'tyshea') return 'monique';
  if (cid === 'roxanne') return 'roxie';
  return cid;
};

const normalizeEmotion = (raw: RawEmotion): EmotionState => {
  if (raw === 'sad') return 'suspicious';
  return raw;
};

const normalizeGesture = (raw: RawGesture): GestureState => {
  if (raw === 'laughing') return 'clapping_back';
  if (raw === 'shocked') return 'shrugging';
  return raw;
};

const normalizeStructureType = (raw: RawStructureType): EpisodeStructureType => {
  switch (raw) {
    case 'house_arrival':
      return 'premiere_arrival';
    case 'party_blowup':
    case 'house_party':
    case 'talent_challenge':
      return 'party_turnup';
    case 'kitchen_argument':
    case 'house_meeting':
      return 'feud_expose';
    case 'alliance_formation':
    case 'betrayal':
      return 'mole_alliance';
    case 'luxury_trip':
      return 'outside_world_trip';
    case 'elimination_shock':
      return 'elimination_night';
    case 'reunion_special':
      return 'reunion_finale';
    default:
      return raw;
  }
};

const normalizeConflictFocus = (raw?: RawConflictFocus): EpisodeConflictFocus | undefined => {
  if (!raw) return undefined;
  switch (raw) {
    case 'reputation_image':
    case 'reputation_vs_image':
    case 'vanity_war':
    case 'clout_vs_character':
      return 'accountability_growth';
    case 'rank_status':
    case 'status_shift':
    case 'house_rules':
      return 'house_leadership';
    case 'trust_betrayal':
    case 'betrayal':
    case 'house_secrets':
      return 'investigation_papertrail';
    case 'eliminations_power':
      return 'legal_council';
    case 'competition_wins':
      return 'competition_game';
    case 'family_drama':
    case 'love_and_heartbreak':
    case 'ambition_vs_friendship':
      return 'family_personal';
    case 'business_rivalry':
    case 'money_vs_loyalty':
      return 'contracts_money';
    default:
      return raw;
  }
};

const normalizeIntentionTag = (raw?: RawIntentionTag): ChoiceIntentionTag | undefined => {
  if (!raw) return undefined;
  switch (raw) {
    case 'spark_chaos':
    case 'social_media_clapback':
      return 'confront_enemy';
    case 'make_peace':
    case 'play_peacemaker':
      return 'forgive_rival';
    case 'expose_truth':
      return 'expose_secret';
    case 'alliance_pact':
      return 'join_alliance';
    case 'sabotage_rival':
      return 'betray_alliance';
    case 'defend_ally':
      return 'defend_friend';
    default:
      return raw;
  }
};

const ORIGINAL_UNIVERSE_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bBeverly Hills\b/gi, 'Crestview Hills'],
  [/\bWall Street\b/gi, 'Meridian Row'],
  [/\bHollywood\b/gi, 'Starlight Row'],
  [/\bRolex\b/gi, 'Vanguard Chrono'],
  [/\bPrada\b/gi, 'Maison Vespera'],
  [/\bGucci\b/gi, 'House Valmont'],
  [/\bBirkin\b/gi, 'Sovereign Tote'],
  [/\bInstagram\b/gi, 'Boardroom Social'],
  [/\bYouTube\b/gi, 'B2B Stream'],
  [/\bTikTok\b/gi, 'Mansion Clips'],
  [/\bEiffel Tower\b/gi, 'Lumière Spire'],
  [/\bEiffel\b/gi, 'Lumière Spire'],
  [/\bNetflix\b/gi, 'B2B.TV'],
  [/\bHBO\b/gi, 'B2B.TV'],
  [/\bBravo\b/gi, 'B2B.TV'],
  [/\bZeus\b/gi, 'B2B.TV'],
  [/\bVH1\b/gi, 'B2B.TV'],
  [/\bGotham\b/gi, 'Metro Core'],
];

const sanitizeOriginalUniverseText = (text: string): string => {
  let clean = text;
  for (const [pattern, replacement] of ORIGINAL_UNIVERSE_REPLACEMENTS) {
    clean = clean.replace(pattern, replacement);
  }
  return clean;
};

const verifyScriptVenueAlignment = (
  settingLabel: string,
  candidateVenueId: VenueId
): VenueId => {
  const lower = (settingLabel || '').toLowerCase();
  if (/^executive kitchen\b/.test(lower)) return VenueId.EXECUTIVE_KITCHEN;
  if (/^glam suite\b|^glam bedroom\b/.test(lower)) return VenueId.GLAM_SUITE;
  if (/^neighborhood street\b/.test(lower)) return VenueId.NEIGHBORHOOD_STREET;
  if (/^rooftop restaurant\b/.test(lower)) return VenueId.ROOFTOP_RESTAURANT;
  if (/^penthouse apartment\b/.test(lower)) return VenueId.PENTHOUSE_APARTMENT;
  if (/^executive boardroom\b|^boardroom\b/.test(lower)) return VenueId.BOARDROOM_COURT;
  if (/^confessional\b/.test(lower)) return VenueId.CONFESSIONAL_ROOM;
  if (/reunion arena|reunion stage/.test(lower)) return VenueId.REUNION_STAGE;
  if (/international yacht|superyacht/.test(lower)) return VenueId.INTERNATIONAL_YACHT;
  return candidateVenueId;
};

const compileBeats = (beats: BeatSpec[], prefix: string): DialogueBeat[] =>
  beats.map((tuple, idx) => {
    const [
      rawSpeaker,
      targetOrConfessional,
      rawEmotion,
      rawGesture,
      cameraEffect,
      voiceDirection,
      text,
      venueOverride,
    ] = tuple;

    const isConfessional =
      targetOrConfessional === 'confessional' || cameraEffect === 'split_confessional';
    const targetCharacterId =
      targetOrConfessional && targetOrConfessional !== 'confessional'
        ? targetOrConfessional === 'player'
          ? 'player'
          : normalizeSpeaker(targetOrConfessional)
        : undefined;

    return {
      id: `${prefix}_b${idx + 1}`,
      speakerId: normalizeSpeaker(rawSpeaker),
      targetCharacterId,
      venueOverride,
      voiceDirection: sanitizeOriginalUniverseText(voiceDirection),
      text: sanitizeOriginalUniverseText(text),
      emotion: normalizeEmotion(rawEmotion),
      gesture: normalizeGesture(rawGesture),
      isConfessional,
      cameraEffect,
    };
  });

const compileRelationshipChanges = (
  rawChanges: Partial<Record<CharacterId, RawRelationshipDelta>>
): EpisodeChoiceBranch['relationshipChanges'] => {
  const result: EpisodeChoiceBranch['relationshipChanges'] = {};
  for (const [rawCharId, delta] of Object.entries(rawChanges || {})) {
    if (!delta) continue;
    const cid = normalizeSpeaker(rawCharId);
    const cleaned: NonNullable<EpisodeChoiceBranch['relationshipChanges'][CharacterId]> = {};

    if (typeof delta.friendship === 'number') cleaned.friendship = delta.friendship;
    if (typeof delta.rivalry === 'number') cleaned.rivalry = delta.rivalry;
    if (typeof delta.trust === 'number') cleaned.trust = delta.trust;
    if (typeof delta.respect === 'number') cleaned.respect = delta.respect;
    if (typeof delta.loyalty === 'number') cleaned.loyalty = delta.loyalty;
    if (typeof delta.jealousy === 'number') cleaned.jealousy = delta.jealousy;
    if (typeof delta.romanticInterest === 'number')
      cleaned.romanticInterest = delta.romanticInterest;
    if (typeof delta.businessPartnership === 'number')
      cleaned.businessPartnership = delta.businessPartnership;
    if (typeof delta.personalResentment === 'number')
      cleaned.personalResentment = delta.personalResentment;
    if (typeof delta.familyBond === 'number') cleaned.familyBond = delta.familyBond;
    if (typeof delta.professionalReputation === 'number')
      cleaned.professionalReputation = delta.professionalReputation;
    if (typeof delta.reputation === 'number') cleaned.reputation = delta.reputation;

    if (typeof delta.suspicion === 'number' && delta.suspicion !== 0) {
      cleaned.personalResentment =
        (cleaned.personalResentment || 0) + Math.round(delta.suspicion * 0.5);
    }
    if (typeof delta.amusement === 'number' && delta.amusement !== 0) {
      cleaned.friendship = (cleaned.friendship || 0) + Math.round(delta.amusement * 0.5);
    }
    if (typeof delta.popularity === 'number' && delta.popularity !== 0) {
      cleaned.reputation = (cleaned.reputation || 0) + Math.round(delta.popularity * 0.5);
    }

    if (delta.alliance !== undefined) {
      cleaned.alliance = typeof delta.alliance === 'number' ? delta.alliance > 0 : delta.alliance;
    }
    if (delta.romance !== undefined) {
      cleaned.romance = typeof delta.romance === 'number' ? delta.romance > 0 : delta.romance;
    }
    if (delta.betrayed !== undefined) {
      cleaned.betrayed = typeof delta.betrayed === 'number' ? delta.betrayed > 0 : delta.betrayed;
    }
    if (delta.eliminated !== undefined) {
      cleaned.eliminated =
        typeof delta.eliminated === 'number' ? delta.eliminated > 0 : delta.eliminated;
    }
    if (delta.returned !== undefined) {
      cleaned.returned = typeof delta.returned === 'number' ? delta.returned > 0 : delta.returned;
    }

    result[cid] = cleaned;
  }
  return result;
};

const compileOptions = (options: OptionSpec[], prefix: string): EpisodeChoiceBranch[] =>
  options.map((opt) => ({
    optionCode: opt.optionCode,
    intentionTag: normalizeIntentionTag(opt.intentionTag),
    title: sanitizeOriginalUniverseText(opt.title),
    actionText: sanitizeOriginalUniverseText(opt.actionText),
    timerMinutes: typeof opt.timerMinutes === 'number' ? opt.timerMinutes : 15,
    eventModeLabel: sanitizeOriginalUniverseText(opt.eventModeLabel),
    dramaDelta: opt.dramaDelta,
    popularityDelta: opt.popularityDelta,
    reputationDelta: opt.reputationDelta,
    influenceDelta: opt.influenceDelta,
    cashReward: opt.cashReward,
    relationshipChanges: compileRelationshipChanges(opt.relationshipChanges),
    memorySummary: sanitizeOriginalUniverseText(opt.memorySummary),
    continuityTag: opt.continuityTag,
    resolutionBeats: compileBeats(opt.resolutionBeats, `${prefix}_opt${opt.optionCode}`),
  }));

const compileCheckpoint = (
  cp: CheckpointSpec,
  epCodePrefix: string
): EpisodeDecisionCheckpoint => {
  const cpPrefix = `${epCodePrefix}_cp${cp.stageIndex}`;
  return {
    stageIndex: cp.stageIndex,
    checkpointId: cpPrefix,
    promptBanner: sanitizeOriginalUniverseText(cp.promptBanner),
    leadBeats: compileBeats(cp.leadBeats, `${cpPrefix}_lead`),
    options: compileOptions(cp.options, cpPrefix),
  };
};

export function getCanonicalEpisodeTransitions(
  season: number,
  epInSeason: number
): Pick<EpisodeData, 'graduatingCharacters' | 'visitingCharacters'> {
  const grad: NonNullable<EpisodeData['graduatingCharacters']> = [];
  const visit: NonNullable<EpisodeData['visitingCharacters']> = [];

  // ── GRADUATIONS (went_home · Not Eliminated) ──────────────────────────
  if (season === 2 && epInSeason === 12) {
    grad.push({
      characterId: 'roxy',
      status: 'went_home',
      reason: 'Went Home (S2 · Not Eliminated) — Expanded Bourbon Street entertainment empire',
    });
  }
  if (season === 3 && epInSeason === 12) {
    grad.push({
      characterId: 'nyx',
      status: 'went_home',
      reason: 'Went Home (S3 · Not Eliminated) — Headlined National Comedy Showcase Tour in Chicago',
    });
  }
  if (season === 4 && epInSeason === 12) {
    grad.push({
      characterId: 'brielle',
      status: 'went_home',
      reason: 'Went Home (S4 · Not Eliminated) — Returned to Miami to lead Brickell Prime Real Estate',
    });
  }
  if (season === 5 && epInSeason === 12) {
    grad.push({
      characterId: 'amara',
      status: 'went_home',
      reason: 'Went Home (S5 · Not Eliminated) — Crowned Detroit Co-Op Logistics Mogul across 400 stores',
    });
  }
  if (season === 6 && epInSeason === 12) {
    grad.push({
      characterId: 'keisha',
      status: 'went_home',
      reason: 'Went Home (S6 · Not Eliminated) — Graduated to launch five North Philly Youth Boxing Gyms',
    });
  }
  if (season === 7 && epInSeason === 12) {
    grad.push(
      {
        characterId: 'carmen',
        status: 'went_home',
        reason: 'Went Home (S7 · Not Eliminated) — Founding Crown Graduation into Franchise Governance',
      },
      {
        characterId: 'jayda',
        status: 'went_home',
        reason: 'Went Home (S7 · Not Eliminated) — Founding Crown Graduation into Bronx Broadcast Media',
      },
      {
        characterId: 'saige',
        status: 'went_home',
        reason: 'Went Home (S7 · Not Eliminated) — Founding Legal Architect & Outside Charter Counsel',
      },
      {
        characterId: 'tatiana',
        status: 'went_home',
        reason: 'Went Home (S7 · Not Eliminated) — Returned to South Beach hospitality ventures',
      },
      {
        characterId: 'amara',
        status: 'went_home',
        reason: 'Went Home (S7 · Not Eliminated) — Gen 1 Founding Graduation after Tax Audit Victory',
      },
      {
        characterId: 'roxy',
        status: 'went_home',
        reason: 'Went Home (S7 · Not Eliminated) — Gen 1 Founding Graduation to NOLA Venue Empire',
      },
      {
        characterId: 'nyx',
        status: 'went_home',
        reason: 'Went Home (S7 · Not Eliminated) — Gen 1 Founding Graduation to National Tour',
      }
    );
  }
  if (season === 8 && epInSeason === 12) {
    grad.push({
      characterId: 'diamond',
      status: 'went_home',
      reason: 'Went Home (S8 · Not Eliminated) — Departed on National Tour Break (absent S9–S10)',
    });
  }
  if (season === 10 && epInSeason === 12) {
    grad.push({
      characterId: 'lexi',
      status: 'went_home',
      reason: 'Went Home (S10 · Not Eliminated) — Awarded National Media Law Fellowship',
    });
  }
  if (season === 11 && epInSeason === 12) {
    grad.push({
      characterId: 'tiana',
      status: 'went_home',
      reason: 'Went Home (S11 · Not Eliminated) — Flew out for Tokyo-Milan Executive Expansion',
    });
  }
  if (season === 12 && epInSeason === 12) {
    grad.push({
      characterId: 'diamond',
      status: 'went_home',
      reason: 'Went Home (S12 · Not Eliminated) — Departed for London-Dubai Global Entertainment Guild',
    });
  }
  if (season === 13 && epInSeason === 12) {
    grad.push({
      characterId: 'valentina',
      status: 'went_home',
      reason: 'Went Home (S13 · Not Eliminated) — Appointed Global Latin Arena Syndication Chair',
    });
  }
  if (season === 14 && epInSeason === 12) {
    grad.push(
      {
        characterId: 'lexi',
        status: 'went_home',
        reason: 'Went Home (S14 · Not Eliminated) — Graduated to Appellate Counsel Role',
      },
      {
        characterId: 'darius',
        status: 'went_home',
        reason: 'Went Home (S14 · Not Eliminated) — Gen 2 Graduation · Keys Passed to Gen 3',
      },
      {
        characterId: 'khalil',
        status: 'went_home',
        reason: 'Went Home (S14 · Not Eliminated) — Gen 2 Graduation · Harlem Global Fashion Syndicate',
      },
      {
        characterId: 'trey',
        status: 'went_home',
        reason: 'Went Home (S14 · Not Eliminated) — Gen 2 Graduation · Compton Studio & Catalog Expansion',
      },
      {
        characterId: 'malik',
        status: 'went_home',
        reason: 'Went Home (S14 · Not Eliminated) — Gen 2 Graduation · Chicago Athletic Foundation',
      }
    );
  }
  if (season === 15 && epInSeason === 12) {
    grad.push({
      characterId: 'priya',
      status: 'went_home',
      reason: 'Went Home (S15 · Not Eliminated) — Runway to Paris Luxury Creative Expansion',
    });
  }
  if (season === 16 && epInSeason === 12) {
    grad.push({
      characterId: 'gisele',
      status: 'went_home',
      reason: 'Went Home (S16 · Not Eliminated) — Salvador Sunset Global Art & Dance Showcase',
    });
  }
  if (season === 17 && epInSeason === 12) {
    grad.push({
      characterId: 'sasha',
      status: 'went_home',
      reason: 'Went Home (S17 · Not Eliminated) — St. Louis Crown Hospitality & Recording Deal',
    });
  }
  if (season === 18 && epInSeason === 12) {
    grad.push({
      characterId: 'zari',
      status: 'went_home',
      reason: 'Went Home (S18 · Not Eliminated) — Dallas Media Empire Expansion',
    });
  }
  if (season === 19 && epInSeason === 12) {
    grad.push(
      {
        characterId: 'kenya',
        status: 'went_home',
        reason: 'Went Home (S19 · Not Eliminated) — Charlotte Legacy Syndicate Expansion',
      },
      {
        characterId: 'carmen',
        status: 'went_home',
        reason: 'Went Home (S19 · Not Eliminated) — Concluded Season 19 Summit Governance Return',
      }
    );
  }
  if (season === 20 && epInSeason === 12) {
    grad.push({
      characterId: 'priya',
      status: 'went_home',
      reason: 'Went Home (S20 · Not Eliminated) — Harlem Conservatory Chair & Permanent Gen 3 Graduation',
    });
  }

  // ── GUEST VISITS & OFFICIAL RETURNS ───────────────────────────────────
  if (season === 3 && epInSeason === 8) {
    visit.push({
      characterId: 'roxy',
      mode: 'guest_visit',
      reason: 'Cabana Business Guest & New Orleans Venue Ally',
    });
  }
  if (season === 4 && epInSeason === 1) {
    visit.push({
      characterId: 'roxy',
      mode: 'official_return',
      reason: 'Official Return to the Mansion for Season 4–7',
    });
  }
  if (season === 4 && epInSeason === 12) {
    visit.push({
      characterId: 'nyx',
      mode: 'official_return',
      reason: 'Official Return to Reclaim Mansion Mic for Season 5–7',
    });
  }
  if (season === 6 && epInSeason === 12) {
    visit.push({
      characterId: 'amara',
      mode: 'official_return',
      reason: 'Official Return for Season 7 $1.84M Tax Audit Defense',
    });
  }
  if (season === 7 && epInSeason === 9) {
    visit.push({
      characterId: 'keisha',
      mode: 'guest_visit',
      reason: 'Returned briefly to stand ten toes down with Gen 1 sisters against Tax Lien',
    });
  }
  if (season === 8 && (epInSeason === 3 || epInSeason === 6)) {
    visit.push({
      characterId: 'saige',
      mode: 'guest_visit',
      reason: 'Velvet Audit & Gen 2 VIP List Legal Counsel',
    });
  }
  if (season === 9 && epInSeason === 7) {
    visit.push({
      characterId: 'carmen',
      mode: 'guest_visit',
      reason: 'Founding Architect Mansion Inspection',
    });
  }
  if (season === 11 && epInSeason === 7) {
    visit.push({
      characterId: 'diamond',
      mode: 'official_return',
      reason: 'Official Return from National Tour for Season 11–12',
    });
  }
  if (season === 12 && epInSeason === 7) {
    visit.push({
      characterId: 'valentina',
      mode: 'official_return',
      reason: '305 Queen Walks Back In — Official Return for Season 12–13',
    });
  }
  if ((season === 12 && epInSeason === 12) || (season === 13 && epInSeason === 1)) {
    visit.push({
      characterId: 'lexi',
      mode: 'official_return',
      reason: 'Counselor Back in Prada — Official Return for Season 13–14',
    });
  }
  if (season === 14 && [2, 4, 6, 7, 10, 11].includes(epInSeason)) {
    visit.push({
      characterId: 'saige',
      mode: 'guest_visit',
      reason: 'Gen 1 Legal Counsel — Clause 15-C Defense',
    });
  }
  if (season === 14 && [2, 5, 6, 7, 9, 11].includes(epInSeason)) {
    visit.push({
      characterId: 'carmen',
      mode: 'guest_visit',
      reason: 'Gen 1 Founding Mogul — Estate Defense',
    });
  }
  if (season === 17 && epInSeason === 12) {
    visit.push({
      characterId: 'priya',
      mode: 'official_return',
      reason: 'Harlem Homecoming — Official Return for Season 18–20',
    });
  }
  if (season === 19 && epInSeason >= 1 && epInSeason <= 12) {
    visit.push({
      characterId: 'carmen',
      mode: 'official_return',
      reason: 'Season 19 Franchise Summit Governance Return',
    });
  }
  if (season === 19 && [2, 4, 8].includes(epInSeason)) {
    visit.push({
      characterId: 'saige',
      mode: 'guest_visit',
      reason: 'Franchise Legal Architect — Final Receipts',
    });
  }
  if (season === 19 && [2, 5, 8].includes(epInSeason)) {
    visit.push({
      characterId: 'diamond',
      mode: 'guest_visit',
      reason: 'Global Entertainment Guild Guest Appearance',
    });
  }
  if (season === 19 && [1, 5, 7, 10].includes(epInSeason)) {
    visit.push({
      characterId: 'lexi',
      mode: 'guest_visit',
      reason: 'Appellate Media Counsel Briefing',
    });
  }
  if (season === 19 && [3, 6, 9].includes(epInSeason)) {
    visit.push({
      characterId: 'darius',
      mode: 'guest_visit',
      reason: 'Gen 2 Alumni Liaison for Legacy Summit',
    });
  }
  if (season === 20 && epInSeason === 2) {
    visit.push(
      {
        characterId: 'saige',
        mode: 'guest_visit',
        reason: 'Sovereign Series Constitutional Counsel',
      },
      {
        characterId: 'carmen',
        mode: 'guest_visit',
        reason: 'Founding Queen — Sovereign Series Governance',
      }
    );
  }
  if (season === 20 && epInSeason === 3) {
    visit.push(
      {
        characterId: 'lexi',
        mode: 'guest_visit',
        reason: 'Appellate Counsel Legacy Review',
      },
      {
        characterId: 'darius',
        mode: 'guest_visit',
        reason: 'Gen 2 Representative at Legacy Summit',
      }
    );
  }
  if (season === 20 && epInSeason === 4) {
    visit.push(
      {
        characterId: 'keisha',
        mode: 'guest_visit',
        reason: 'Mirror Check Across Twenty Seasons',
      },
      {
        characterId: 'diamond',
        mode: 'guest_visit',
        reason: 'Twenty-Season Icon Appearance',
      }
    );
  }
  if (season === 20 && epInSeason === 6) {
    visit.push(
      {
        characterId: 'carmen',
        mode: 'guest_visit',
        reason: 'Founding Queen — Franchise Charter Milestone',
      },
      {
        characterId: 'lexi',
        mode: 'guest_visit',
        reason: 'Special Legal Oversight for Finale Summit',
      }
    );
  }
  if (season === 20 && epInSeason === 7) {
    visit.push(
      {
        characterId: 'gisele',
        mode: 'guest_visit',
        reason: 'Gen 3 Alumni Homecoming Showcase',
      },
      {
        characterId: 'sasha',
        mode: 'guest_visit',
        reason: 'Gen 3 Alumni Homecoming Showcase',
      },
      {
        characterId: 'zari',
        mode: 'guest_visit',
        reason: 'Gen 3 Alumni Homecoming Showcase',
      },
      {
        characterId: 'kenya',
        mode: 'guest_visit',
        reason: 'Gen 3 Alumni Homecoming Showcase',
      }
    );
  }
  if (season === 20 && epInSeason === 8) {
    visit.push(
      {
        characterId: 'gisele',
        mode: 'guest_visit',
        reason: 'Gen 3 Legacy Panel Guest',
      },
      {
        characterId: 'zari',
        mode: 'guest_visit',
        reason: 'Dallas Media Legacy Panel Guest',
      }
    );
  }
  if (season === 20 && epInSeason === 9) {
    visit.push(
      {
        characterId: 'roxy',
        mode: 'guest_visit',
        reason: 'Gen 1 NOLA Legend Legacy Guest',
      },
      {
        characterId: 'diamond',
        mode: 'guest_visit',
        reason: 'Gen 2 Star Legacy Guest',
      },
      {
        characterId: 'sasha',
        mode: 'guest_visit',
        reason: 'Gen 3 St. Louis Crown Legacy Guest',
      }
    );
  }
  if (season === 20 && epInSeason === 10) {
    visit.push(
      {
        characterId: 'carmen',
        mode: 'guest_visit',
        reason: 'Founding Queen — Pre-Finale Mansion Briefing',
      },
      {
        characterId: 'lexi',
        mode: 'guest_visit',
        reason: 'Appellate Counsel — Final Ballot Audit',
      },
      {
        characterId: 'darius',
        mode: 'guest_visit',
        reason: 'Gen 2 Alumni Delegate',
      }
    );
  }
  if (season === 20 && epInSeason === 12) {
    visit.push({
      characterId: 'carmen',
      mode: 'guest_visit',
      reason: 'Founding Queen — Mansion Legacy Finale',
    });
  }

  // ── SEASONS 21–25 · THE NEXT CHAPTER GRADUATIONS & ALUMNI VISITS ──────
  if (season === 23 && epInSeason === 12) {
    grad.push({
      characterId: 'simone',
      status: 'went_home',
      reason: 'Graduated (S23 · Not Eliminated) — Departed cleanly to Atlanta Honors University after passing Council Co-Chair keys',
    });
  }

  if (season === 21 && epInSeason === 1) {
    visit.push(
      { characterId: 'carmen', mode: 'guest_visit', reason: 'Founding Queen — Next Chapter Orientation & Legacy Welcome' },
      { characterId: 'amara', mode: 'guest_visit', reason: 'Family 1 Matriarch (Nylah "Nyny") — Detroit Household & Youth Council Kickoff' },
      { characterId: 'saige', mode: 'guest_visit', reason: 'Family 3 Legal Architect — Youth Fellowship Charter Signing' }
    );
  }
  if (season === 21 && epInSeason === 3) {
    visit.push({ characterId: 'nyx', mode: 'guest_visit', reason: 'Family 4 Matriarch — Southside Comedy & Rock Mentor alongside Axel, Phoenix, & Sky' });
  }
  if (season === 21 && epInSeason === 4) {
    visit.push({ characterId: 'saige', mode: 'guest_visit', reason: 'Family 3 Counsel — Legal Literacy & D.C. Varsity Support for Protégé Jordan & Simone' });
  }
  if (season === 21 && epInSeason === 5) {
    visit.push({ characterId: 'priya', mode: 'guest_visit', reason: 'Family 7 Matriarch — Supporting Praise & Protégé Nia’s Harlem Couture Showroom Pop-Up (with Peter)' });
  }
  if (season === 21 && epInSeason === 12) {
    visit.push(
      { characterId: 'carmen', mode: 'guest_visit', reason: 'Founding Queen — Season 21 Reunion Youth Showcase Judge' },
      { characterId: 'amara', mode: 'guest_visit', reason: 'Detroit Matriarch — Season 21 Reunion Showcase Celebration' }
    );
  }
  if (season === 22 && epInSeason === 3) {
    visit.push({ characterId: 'saige', mode: 'guest_visit', reason: 'Lead Counsel — Tracing G2-S12 Subpoena & 904-CB Leak' });
  }
  if (season === 22 && epInSeason === 6) {
    visit.push(
      { characterId: 'carmen', mode: 'guest_visit', reason: 'Founding Queen — Penthouse Audit & Founders Summit' },
      { characterId: 'priya', mode: 'guest_visit', reason: 'Harlem Couture & Gen 3 Veteran — Penthouse Audit Guest Counsel' }
    );
  }
  if (season === 22 && epInSeason === 9) {
    visit.push({ characterId: 'priya', mode: 'guest_visit', reason: 'Harlem Couture Advisor — Zero-Waste Atelier Showcase & Nia Mentorship' });
  }
  if (season === 23 && epInSeason === 3) {
    visit.push({ characterId: 'saige', mode: 'guest_visit', reason: 'Legal Counsel — Judging Nationals Student Bill of Rights' });
  }
  if (season === 23 && epInSeason === 5) {
    visit.push({ characterId: 'priya', mode: 'guest_visit', reason: 'Family 7 Matriarch — Judging Harlem Zero-Waste Couture Gold Showcase' });
  }
  if (season === 23 && epInSeason === 7) {
    visit.push({ characterId: 'nyx', mode: 'guest_visit', reason: 'Family 4 Chicago Mentor — Supporting Phoenix, Sky, Miles, & Axel at Zine-Sound Fest' });
  }
  if (season === 23 && (epInSeason === 9 || epInSeason === 12)) {
    visit.push({
      characterId: 'carmen',
      mode: 'guest_visit',
      reason:
        epInSeason === 9
          ? 'Founding Trustee — Penthouse Cayla Documentary Screening & Double-Scholarship Vote'
          : 'Founding Trustee — Unveiling Doubled Youth Scholarships on Reunion Stage',
    });
  }
  if (season === 24 && epInSeason === 1) {
    visit.push(
      { characterId: 'carmen', mode: 'guest_visit', reason: 'Married Life Special — Atlanta Couple Balance Showcase (with Marcus)' },
      { characterId: 'amara', mode: 'guest_visit', reason: 'Married Life Special — Detroit Couple Balance Showcase (with Devon)' }
    );
  }
  if (season === 24 && epInSeason === 2) {
    visit.push({ characterId: 'priya', mode: 'guest_visit', reason: 'Married Life Special — Family 7 Melrose-Harlem 50/50 Flagship (with Peter)' });
  }
  if (season === 24 && epInSeason === 3) {
    visit.push({ characterId: 'nyx', mode: 'guest_visit', reason: 'Married Life Special — Chicago Tour Schedule Compromise (with Axel)' });
  }
  if (season === 24 && epInSeason === 4) {
    visit.push(
      { characterId: 'saige', mode: 'guest_visit', reason: 'Married Life Special — D.C. Home Time Check-In (with Jaden)' },
      { characterId: 'carmen', mode: 'guest_visit', reason: 'Married Life Special — Atlanta Couples Check-In (with Marcus)' }
    );
  }
  if (season === 24 && epInSeason === 6) {
    visit.push({ characterId: 'amara', mode: 'guest_visit', reason: 'Married Life Special — Adults-Only Mothers & Alumni Cabana Catchup' });
  }
  if (season === 24 && epInSeason === 7) {
    visit.push(
      { characterId: 'nyx', mode: 'guest_visit', reason: 'Married Life Special — Chicago vs. Harlem Couples Cook-Off (with Axel)' },
      { characterId: 'priya', mode: 'guest_visit', reason: 'Married Life Special — Harlem vs. Chicago Couples Cook-Off (with Peter)' }
    );
  }
  if (season === 24 && epInSeason === 8) {
    visit.push({ characterId: 'saige', mode: 'guest_visit', reason: 'Married Life Special — Honest Velvet Couples Confessional (with Jaden)' });
  }
  if (season === 24 && epInSeason === 9) {
    visit.push({ characterId: 'priya', mode: 'guest_visit', reason: 'Married Life Special — Family 7 & All-Couples Private Harbor Reception (with Peter)' });
  }
  if (season === 24 && epInSeason === 10) {
    visit.push({ characterId: 'nyx', mode: 'guest_visit', reason: 'Comedy Coach — Polishing Husbands’ Secret `"Still Choose You"` Anthem' });
  }
  if (season === 24 && epInSeason === 11) {
    visit.push(
      { characterId: 'carmen', mode: 'guest_visit', reason: 'Gala Co-Host — First Annual All-Couples Gratitude Gala' },
      { characterId: 'amara', mode: 'guest_visit', reason: 'Gala Co-Host — All-Couples Gratitude Gala & S25 Countdown' }
    );
  }
  if (season === 24 && epInSeason === 12) {
    visit.push({ characterId: 'carmen', mode: 'guest_visit', reason: 'Season 24 Reunion — Live Eight-Family & Founders Vow Renewals (with Marcus)' });
  }
  if (season === 25 && epInSeason === 1) {
    visit.push(
      { characterId: 'carmen', mode: 'guest_visit', reason: 'Founding Queen — Unlocking Brass Time Capsule & 1995 Century Parchment' },
      { characterId: 'simone', mode: 'guest_visit', reason: 'Invited Honors Alumna — Special Centennial Opening Return from Atlanta Campus' }
    );
  }
  if (season === 25 && epInSeason === 2) {
    visit.push({ characterId: 'amara', mode: 'guest_visit', reason: 'Family 1 Detroit Co-Op Advisor — Mapping Centennial Eight-City Showcase Hub' });
  }
  if (season === 25 && epInSeason === 4) {
    visit.push(
      { characterId: 'saige', mode: 'guest_visit', reason: 'Gen 1 Constitutional Architect — Ratifying 50/50 Legacy Charter' },
      { characterId: 'lexi', mode: 'guest_visit', reason: 'Gen 2 Appellate Counsel — Closing 1996 Bylaw Loophole Permanently' }
    );
  }
  if (season === 25 && epInSeason === 6) {
    visit.push({ characterId: 'priya', mode: 'guest_visit', reason: 'Family 7 Centennial Mother-Daughter Couture Tribute (with Praise & Peter)' });
  }
  if (season === 25 && epInSeason === 7) {
    visit.push({ characterId: 'keisha', mode: 'guest_visit', reason: 'North Philly Legend — Dedicating Elm Street Permanent Youth Community Wall' });
  }
  if (season === 25 && epInSeason === 8) {
    visit.push({ characterId: 'priya', mode: 'guest_visit', reason: 'Gen 3 Conservatory Chair — Centennial All-Era Roundtable Guest' });
  }
  if (season === 25 && epInSeason === 9) {
    visit.push({ characterId: 'nyx', mode: 'guest_visit', reason: 'Gen 1 Comedy Icon — Four-Era Confessional Roast & Heart Tribute' });
  }
  if (season === 25 && epInSeason === 10) {
    visit.push({ characterId: 'simone', mode: 'guest_visit', reason: 'Honors Alumna Speaker — Passing Permanent Legacy Scholarship Torch Live' });
  }
  if (season === 25 && epInSeason === 11) {
    visit.push(
      { characterId: 'carmen', mode: 'guest_visit', reason: 'Founding Queen — Sealing Irrevocable Sovereign Trust Deeds' },
      { characterId: 'saige', mode: 'guest_visit', reason: 'Constitutional Counsel — Executing Parcel 404 Sovereign Trust' }
    );
  }
  if (season === 25 && epInSeason === 12) {
    visit.push(
      { characterId: 'carmen', mode: 'guest_visit', reason: 'Founding Queen — Global Episode 300 Grand Series Finale Co-Signing' },
      { characterId: 'simone', mode: 'guest_visit', reason: 'Honors Alumna — Stage 300 Multi-Generation Curtain Call' }
    );
  }

  return {
    graduatingCharacters: grad.length > 0 ? grad : undefined,
    visitingCharacters: visit.length > 0 ? visit : undefined,
  };
}

export const compileSeasonEpisodes = (specs: EpisodeScriptSpec[]): EpisodeData[] =>
  specs.map((spec) => {
    const id = (spec.season - 1) * 12 + spec.episodeInSeason;
    const code = `S${String(spec.season).padStart(2, '0')}E${String(spec.episodeInSeason).padStart(
      2,
      '0'
    )}`;
    const generation: GenerationId =
      spec.season <= 6 ? 1 : spec.season <= 12 ? 2 : spec.season <= 19 ? 3 : 4;
    const normalizedStructure = normalizeStructureType(spec.structureType);

    const enhancement = ALL_EPISODE_ENHANCEMENTS[code];
    const cp1Spec =
      enhancement?.cp1Extra && enhancement.cp1Extra.length > 0
        ? { ...spec.cp1, leadBeats: [...enhancement.cp1Extra, ...spec.cp1.leadBeats] }
        : spec.cp1;
    const cp2Spec =
      enhancement?.cp2Extra && enhancement.cp2Extra.length > 0
        ? { ...spec.cp2, leadBeats: [...enhancement.cp2Extra, ...spec.cp2.leadBeats] }
        : spec.cp2;

    const cp1 = compileCheckpoint(cp1Spec, code.toLowerCase());
    const cp2 = compileCheckpoint(cp2Spec, code.toLowerCase());
    const cp3 = compileCheckpoint(spec.cp3, code.toLowerCase());

    const fallbackChoices = cp3.options.length >= 2 ? cp3.options : cp1.options;
    const transitions = getCanonicalEpisodeTransitions(spec.season, spec.episodeInSeason);
    const resolvedVenueId = verifyScriptVenueAlignment(
      spec.settingLabel,
      resolveGenerationEpisodeVenue(code, spec.venueId)
    );

    return {
      id,
      code,
      title: sanitizeOriginalUniverseText(spec.title),
      season: spec.season,
      episodeInSeason: spec.episodeInSeason,
      generation,
      structureType: normalizedStructure,
      conflictFocus: normalizeConflictFocus(spec.conflictFocus),
      venueId: resolvedVenueId,
      settingLabel: sanitizeOriginalUniverseText(spec.settingLabel),
      activeCharacters: Array.from(new Set(spec.activeCharacters.map(normalizeSpeaker))),
      visualDirection: sanitizeOriginalUniverseText(spec.visualDirection),
      audioTrackDescription: sanitizeOriginalUniverseText(spec.audioTrackDescription),
      synopsis: sanitizeOriginalUniverseText(spec.synopsis),
      thumbnailUrl:
        VENUES[resolvedVenueId]?.backgroundUrl || VENUES[VenueId.GRAND_FOYER].backgroundUrl,
      isBonus: spec.isBonus,
      isEliminationEpisode: [cp1, cp2, cp3].some((cp) =>
        cp.options.some((opt) =>
          Object.values(opt.relationshipChanges || {}).some((delta) => Boolean(delta?.eliminated))
        )
      ),
      isReunionEpisode: spec.isReunionEpisode ?? normalizedStructure === 'reunion_finale',
      gemUnlockCost: spec.gemUnlockCost,
      graduatingCharacters: transitions.graduatingCharacters,
      visitingCharacters: transitions.visitingCharacters,
      openingBeats: compileBeats(spec.openingBeats, `${code.toLowerCase()}_open`),
      decisionCheckpoints: [cp1, cp2, cp3],
      choiceA: fallbackChoices[0],
      choiceB: fallbackChoices[1] || fallbackChoices[0],
      choiceC: fallbackChoices[2],
      seasonCliffhangerText: spec.cliffhanger
        ? sanitizeOriginalUniverseText(spec.cliffhanger)
        : undefined,
    };
  });
