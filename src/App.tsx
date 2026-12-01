import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sanitizeCurrency } from './utils/qaFailsafes';
import {
  Award,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Feather,
  Globe,
  GraduationCap,
  HelpCircle,
  Home,
  Layers,
  Lock,
  Menu,
  MessageSquare,
  Music,
  Pause,
  Play,
  Settings,
  Share2,
  Smartphone,
  Swords,
  Tv,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AuditionsCastingModal } from './components/AuditionsCastingModal';
import {
  BadgirlsSocialNetworkModal,
  RelationshipImpactDelta,
} from './components/BadgirlsSocialNetworkModal';
import { BehindTheScenesHub } from './components/BehindTheScenesHub';
import {
  BTS_SCENES,
  loadBtsProgress,
  saveBtsProgress,
} from './data/behindTheScenesIndex';
import { BtsProgressState } from './types/behindTheScenes';
import { CinematicCutscenePlayerModal } from './components/CinematicCutscenePlayerModal';
import { CinematicFightModal } from './components/CinematicFightModal';
import { CinematicHouseEntranceModal } from './components/CinematicHouseEntranceModal';
import {
  CinematicCutsceneProgress,
  clearSeenCutscenes,
  CUTSCENE_CAST_META,
  CUTSCENE_MAP,
  CutsceneChoiceImpact,
  CutsceneChoiceOption,
  CutsceneId,
  loadCinematicCutsceneProgress,
  saveCinematicCutsceneProgress,
} from './data/cinematicCutscenesData';
import { BaddiesAfterDarkModal } from './components/BaddiesAfterDarkModal';
import { BaddiesAfterDarkPlayerModal } from './components/BaddiesAfterDarkPlayerModal';
import {
  AfterDarkProgram,
  BADDIES_AFTER_DARK_PROGRAMS,
} from './data/baddiesAfterDarkData';
import {
  BaddiesAfterDarkState,
  clearBaddiesAfterDarkState,
  getNewlyAvailableNotifications,
  loadBaddiesAfterDarkState,
  saveBaddiesAfterDarkState,
} from './services/baddiesAfterDarkStore';
import { ComedyStageModal, ComedyStageTab } from './components/ComedyStageModal';
import {
  DailyMissionsModal,
  DailyMissionsSaveState,
  DailyMissionTaskId,
  countClaimableDailyMissions,
  createDefaultDailyMissionsState,
  getDailyMissionReward,
  normalizeDailyMissionsState,
} from './components/DailyMissionsModal';
import { EliminationAndConfessionalModal } from './components/EliminationAndConfessionalModal';
import { EpisodePlayerModal } from './components/EpisodePlayerModal';
import { GameHomeMenuModal } from './components/GameHomeMenuModal';
import { GameHomeScreen } from './components/GameHomeScreen';
import { HelpCenterModal } from './components/HelpCenterModal';
import { HousemateReplacementModal } from './components/HousemateReplacementModal';
import {
  getSavedLegalAcceptanceTimestamp,
  LegalAgreementModal,
} from './components/LegalAgreementModal';
import { LegalAndSupportModal, LegalSupportTab } from './components/LegalAndSupportModal';
import { MiniVisualTutorialModal } from './components/MiniVisualTutorialModal';
import {
  PrePublishQARunnerModal,
  QATabTarget,
} from './components/PrePublishQARunnerModal';
import { PlayerCommunityChatModal } from './components/PlayerCommunityChatModal';
import { PoetsCornerModal, PoetsCornerTab } from './components/PoetsCornerModal';
import { HubTab, RosterAndStoreDrawer } from './components/RosterAndStoreDrawer';
import { SeasonNewGirlEntranceModal } from './components/SeasonNewGirlEntranceModal';
import { SettingsAndHelpModal } from './components/SettingsAndHelpModal';
import { MouthCalibrationModal } from './components/MouthCalibrationModal';
import { TrailerModeOverlay } from './components/TrailerModeOverlay';
import { ShareGameModal } from './components/ShareGameModal';
import { SocialShadeFeed } from './components/SocialShadeFeed';
import { StoryReelSlide } from './components/StoryReelSlide';
import { useStoryProgression } from './contexts/StoryProgressionContext';
import { StripeEntitlementsState, StripeStoreModal } from './components/StripeStoreModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SaveBackupPayload } from './utils/saveBackupCodec';
import {
  readProtectedStorage,
  unsealSaveString,
  writeProtectedStorage,
} from './utils/secureSaveStorage';
import {
  buildRelationshipStateForNewGirl,
  getSeasonNewGirlCandidates,
  registerSeasonNewGirl,
  SeasonNewGirlCandidate,
} from './data/seasonNewGirlsData';
import {
  adaptEpisodeForCastingAndReplacements,
  buildRelationshipStateForMember,
  CANONICAL_GRADUATION_REASONS,
  CANONICAL_GRADUATION_SEASONS,
  CANONICAL_RETURN_SEASONS,
  ensureAuditionChallengersRegistered,
  registerDynamicCastMember,
} from './data/auditionsAndCastingData';
import {
  CAST_IDS,
  CAST_ROSTER,
  PERSONALITY_PROFILES,
  pickContextualCharacterLine,
  VOICE_PROFILES,
} from './data/charactersAndVoices';
import {
  ALL_SEASON_NUMBERS,
  getEpisodeById,
  getEpisodesBySeason,
  getFreeEpisodeIds,
  getLatestNonCompletedEpisode,
  TOTAL_FRANCHISE_EPISODES,
} from './data/episodes';
import { SEASONS_CATALOG } from './data/franchiseCatalog';
import { INITIAL_SOCIAL_POSTS } from './data/socialFeedData';
import {
  INITIAL_ACHIEVEMENTS,
  INITIAL_SECRET_MISSIONS,
  VENUE_ACTION_SCENES,
  VENUE_ORDER,
  VENUES,
} from './data/venuesAndStore';
import {
  audioEngine,
  MouthViseme,
  QueuedVoiceItem,
} from './services/audioAndVoice';
import { cutsceneMusicEngine } from './services/cutsceneMusicEngine';
import {
  purgeLegacyPortraitCaches,
  sanitizeCharacterPortraitUrl,
} from './services/customPortraitStorage';
import {
  buildEpisodeNetworkUpdate,
  loadAndSyncSocialNetworkState,
  saveSocialNetworkState,
} from './services/socialNetworkEngine';
import {
  buildInitialMansionTeaState,
  getUnreadMansionTeaCount,
  loadMansionTeaState,
  MansionTeaBanner,
  MansionTeaCallEvent,
  MansionTeaImpactPayload,
  MansionTeaState,
  MansionTeaTab,
  saveMansionTeaState,
  triggerMansionTeaForEpisodeEvent,
} from './services/mansionTeaEngine';
import { soundEngine } from './services/soundEngine';
import { backgroundMusicEngine } from './services/backgroundMusicEngine';
import { MansionTeaPhoneOverlay } from './components/MansionTeaPhoneOverlay';
import {
  getSeasonOutfitId,
  isPurchasedLuxuryOutfitId,
  isSeasonAutoOutfitId,
} from './services/wardrobeEngine';
import { CastPortraitImg } from './components/CastPortraitImg';
import {
  Achievement,
  ActiveTimedEvent,
  CharacterId,
  CharacterRelationshipState,
  CinematicFightData,
  ContinuityDatabase,
  ContinuityEventRecord,
  CustomBadGirlProfile,
  EpisodeChoiceBranch,
  EpisodeData,
  FightRecord,
  GenerationId,
  HouseEntranceData,
  MidSeasonReplacementRecord,
  OutfitItem,
  PendingReplacementTrigger,
  ReactiveSituation,
  SeasonCastingRecord,
  SecretMission,
  SocialPost,
  UserConfession,
  VenueActionScene,
  VenueId,
} from './types/game';
import { BadgirlsSocialNetworkState } from './types/socialNetwork';

ensureAuditionChallengersRegistered();
purgeLegacyPortraitCaches();

const STORAGE_KEY = 'badgirls_mansion_reboot_20s_240e_v1';
const LEGACY_STORAGE_KEY = 'badgirls_mansion_freemium_v5';
const PROGRESS_CHECKPOINT_KEY = 'bgm_progress_checkpoint_v1';

type FeedFilter = 'episodes' | 'showdowns';

interface CompactProgressCheckpoint {
  activeSeason: number;
  activeReelIndex: number;
  feedFilter: FeedFilter;
  completedEpisodes: number[];
  watchedShowdowns: string[];
  lastPlayedEpisodeId: number;
  unlockedSeasons: number[];
  purchasedEpisodes: number[];
  hasSeasonPass: boolean;
  hasCastingPass: boolean;
  hasFranchisePass: boolean;
  hasVipPass?: boolean;
  adFreeUnlocked?: boolean;
  cash?: number;
  shadeTokens?: number;
  teaTokens?: number;
  seasonNewGirlChoices?: Record<number, CharacterId>;
  lockedNewGirlSeasons?: Record<number, boolean>;
  seasonNewGirlEntrancePlayed?: Record<number, boolean>;
  confirmedCastSeasons?: number[];
  updatedAt: number;
}

interface ReelFeedItem {
  id: string;
  mode: 'episode' | 'showdown';
  venueId: VenueId;
  episode?: EpisodeData;
  venueScene?: VenueActionScene;
}

function buildInitialRelationships(): Record<CharacterId, CharacterRelationshipState> {
  const map = {} as Record<CharacterId, CharacterRelationshipState>;
  CAST_IDS.forEach((cid) => {
    const member = CAST_ROSTER[cid];
    const defaultFit = `fit_${cid}`;
      const season1Fit = getSeasonOutfitId(1, cid);
      map[cid] = {
        friendship: member.baseFriendship,
        rivalry: member.baseRivalry,
        trust: member.baseTrust ?? 56,
        respect: member.baseRespect ?? 68,
        loyalty: member.baseLoyalty ?? 62,
        jealousy: Math.max(10, Math.round(member.baseRivalry * 0.65)),
        romanticInterest: 15,
        businessPartnership: member.baseBusiness ?? 65,
        personalResentment: Math.max(8, Math.round(member.baseRivalry * 0.55)),
        familyBond: cid === 'zuri' || cid === 'carmen' || cid === 'monique' ? 68 : 45,
        familyConnectionLabel: member.familyConnections || 'Mansion Sisterhood',
        professionalReputation: member.baseReputation ?? 74,
        reputationScore: member.baseReputation ?? (cid === 'amara' || cid === 'carmen' || cid === 'jayda' || cid === 'saige' ? 65 : 50),
        inAlliance: false,
        eliminated: false,
        homeStatus: 'active',
        castState: 'active',
        romanceSpark: false,
        betrayalCount: 0,
        voiceProfileId: member.voiceProfileId,
        personalityId: member.personalityId,
        unlockedOutfits: Array.from(new Set([defaultFit, season1Fit])),
        activeOutfitId: season1Fit,
      };
    });
    return map;
}

function buildInitialContinuityDb(): ContinuityDatabase {
  const fanFavoriteScores = {} as Record<CharacterId, number>;
  CAST_IDS.forEach((cid, idx) => {
    fanFavoriteScores[cid] = 78 - (idx % 7) * 3;
  });
  return {
    events: [],
    betrayedCharacterIds: [],
    romancedCharacterIds: [],
    exposedSecretIds: [],
    seasonEliminations: {},
    seasonReturns: {},
    unresolvedConflicts: [],
    fanFavoriteScores,
    completedEpisodeIds: [],
    unlockedAlternateSceneIds: [],
    lastPlayedEpisodeId: 0,
  };
}

function migrateAmaraText(s: string): string {
  return String(s || '')
    .replace(/@AmaraBigMotion/g, '@NylahNynyBigMotion')
    .replace(/@NylahNyNyBigMotion/g, '@NylahNynyBigMotion')
    .replace(/@SheaCreatorBGM/g, '@TysheaCreatorBGM')
    .replace(/@MayaHeiress/g, '@ChanelHeiress')
    .replace(/@RaquelMiami/g, '@RacquelMiami')
    .replace(/@DevonteDetroit/g, '@DevonDetroit')
    .replace(/\bAmara’s\b/g, 'Nylah’s')
    .replace(/\bAmara's\b/g, "Nylah's")
    .replace(/\bAmara\b/g, 'Nylah "Nyny"')
    .replace(/\bMaya\s+Jr\.?/g, '__DAUGHTER_MAYA__')
    .replace(/\b(daughters?\s+)Maya\b/gi, '$1__DAUGHTER_MAYA__')
    .replace(/\bMaya(\s*&\s*Kai)/g, '__DAUGHTER_MAYA__$1')
    .replace(/\bMaya’s\b/g, 'Chanel’s')
    .replace(/\bMaya's\b/g, "Chanel's")
    .replace(/\bMaya\b/g, 'Chanel')
    .replace(/__DAUGHTER_MAYA__/g, 'Maya')
    .replace(/\bRacquel\s+Jr\.?/g, 'Racquel')
    .replace(/\bRaquel’s\b/g, 'Racquel’s')
    .replace(/\bRaquel's\b/g, "Racquel's")
    .replace(/\bRaquel\b/g, 'Racquel')
    .replace(/\bDevonte’s\b/g, 'Devon’s')
    .replace(/\bDevonte's\b/g, "Devon's")
    .replace(/\bDevonte\b/g, 'Devon')
    .replace(/\bA['’]miyah\b/g, 'Amiyah')
    .replace(/\b(?:Monique|Shea)’s\b/g, 'Tyshea’s')
    .replace(/\b(?:Monique|Shea)'s\b/g, "Tyshea's")
    .replace(/\b(?:Monique|Shea)\b/g, 'Tyshea')
    .replace(/\bMaliyah\b/g, 'Malik');
}

function normalizeCharIdForLoad(cid: string): CharacterId {
  if (cid === 'nylah') return 'amara';
  if (cid === 'shea' || cid === 'tyshea') return 'monique';
  if (cid === 'roxanne') return 'roxie';
  return cid as CharacterId;
}

interface HydratedGameSnapshot {
  feedFilter: FeedFilter;
  activeSeason: number;
  activeReelIndex: number;
  cash: number;
  dramaMeter: number;
  popularityMeter: number;
  influenceMeter: number;
  purchasedEpisodes: number[];
  unlockedSeasons: number[];
  hasSeasonPass: boolean;
  hasCastingPass: boolean;
  hasFranchisePass: boolean;
  hasVipPass: boolean;
  adFreeUnlocked: boolean;
  shadeTokens: number;
  teaTokens: number;
  relationships: Record<CharacterId, CharacterRelationshipState>;
  completedEpisodes: number[];
  watchedShowdowns: string[];
  playerChoices: Record<string, 'A' | 'B' | 'C' | 'D'>;
  continuityDb: ContinuityDatabase;
  memoryLog: string[];
  unlockedUpgrades: string[];
  missions: SecretMission[];
  achievements: Achievement[];
  socialPosts: SocialPost[];
  userConfessions: UserConfession[];
  customCharacters: CustomBadGirlProfile[];
  seasonCastingLedger: Record<number, SeasonCastingRecord>;
  seasonReplacements: Record<number, MidSeasonReplacementRecord[]>;
  seasonNewGirlChoices: Record<number, CharacterId>;
  lockedNewGirlSeasons: Record<number, boolean>;
  seasonNewGirlEntrancePlayed: Record<number, boolean>;
  sanitizedEliminatedCastIds?: CharacterId[];
  dailyMissions: DailyMissionsSaveState;
  hasExistingLocalSave: boolean;
}

const FREE_TRIAL_EPISODE_IDS: number[] = Array.from({ length: 24 }, (_, idx) => idx + 1);

function loadInitialGameSnapshot(): HydratedGameSnapshot {
  const defaultRelationships = buildInitialRelationships();
  const defaultContinuity = buildInitialContinuityDb();

  const snapshot: HydratedGameSnapshot = {
    feedFilter: 'episodes',
    activeSeason: 1,
    activeReelIndex: 0,
    cash: 0,
    dramaMeter: 0,
    popularityMeter: 0,
    influenceMeter: 0,
    purchasedEpisodes: [...FREE_TRIAL_EPISODE_IDS],
    unlockedSeasons: [1, 2],
    hasSeasonPass: false,
    hasCastingPass: false,
    hasFranchisePass: false,
    hasVipPass: false,
    adFreeUnlocked: false,
    shadeTokens: 0,
    teaTokens: 0,
    relationships: defaultRelationships,
    completedEpisodes: [],
    watchedShowdowns: [],
    playerChoices: {},
    continuityDb: defaultContinuity,
    memoryLog: [],
    unlockedUpgrades: [],
    missions: INITIAL_SECRET_MISSIONS,
    achievements: INITIAL_ACHIEVEMENTS,
    socialPosts: INITIAL_SOCIAL_POSTS,
    userConfessions: [],
    customCharacters: [],
    seasonCastingLedger: {},
    seasonReplacements: {},
    seasonNewGirlChoices: {},
    lockedNewGirlSeasons: {},
    seasonNewGirlEntrancePlayed: {},
    dailyMissions: createDefaultDailyMissionsState(),
    hasExistingLocalSave: false,
  };

  let parsed: Record<string, any> | null = null;
  let checkpoint: Partial<CompactProgressCheckpoint> | null = null;

  try {
    const raw =
      readProtectedStorage(STORAGE_KEY) || readProtectedStorage(LEGACY_STORAGE_KEY);
    if (raw) {
      const json = JSON.parse(raw);
      if (json && typeof json === 'object') {
        parsed = json;
      }
    }
  } catch {
    // ignore corrupt main storage
  }

  try {
    const rawCp = readProtectedStorage(PROGRESS_CHECKPOINT_KEY);
    if (rawCp) {
      const jsonCp = JSON.parse(rawCp);
      if (jsonCp && typeof jsonCp === 'object') {
        checkpoint = jsonCp;
      }
    }
  } catch {
    // ignore corrupt checkpoint
  }

  if (!parsed && !checkpoint) {
    return snapshot;
  }

  snapshot.hasExistingLocalSave = true;

  try {
    if (typeof parsed?.cash === 'number' && Number.isFinite(parsed.cash)) {
      snapshot.cash = sanitizeCurrency(parsed.cash, snapshot.cash);
    } else if (typeof checkpoint?.cash === 'number' && Number.isFinite(checkpoint.cash)) {
      snapshot.cash = sanitizeCurrency(checkpoint.cash, snapshot.cash);
    }
    if (
      typeof checkpoint?.cash === 'number' &&
      Number.isFinite(checkpoint.cash) &&
      typeof checkpoint?.updatedAt === 'number' &&
      typeof parsed?.updatedAt === 'number' &&
      checkpoint.updatedAt > parsed.updatedAt
    ) {
      snapshot.cash = sanitizeCurrency(checkpoint.cash, snapshot.cash);
    }
    if (typeof parsed?.dramaMeter === 'number' && Number.isFinite(parsed.dramaMeter)) {
      snapshot.dramaMeter = Math.min(100, Math.max(0, Math.round(parsed.dramaMeter)));
    }
    if (typeof parsed?.popularityMeter === 'number' && Number.isFinite(parsed.popularityMeter)) {
      snapshot.popularityMeter = Math.min(100, Math.max(0, Math.round(parsed.popularityMeter)));
    }
    if (typeof parsed?.influenceMeter === 'number' && Number.isFinite(parsed.influenceMeter)) {
      snapshot.influenceMeter = Math.min(100, Math.max(0, Math.round(parsed.influenceMeter)));
    }
  } catch {
    // ignore stats errors
  }

  // Reconcile completedEpisodes & watchedShowdowns from both main save and compact checkpoint
  const mainCompleted: number[] = Array.isArray(parsed?.completedEpisodes)
    ? parsed!.completedEpisodes.filter(
        (id: unknown): id is number =>
          typeof id === 'number' && id >= 1 && id <= TOTAL_FRANCHISE_EPISODES
      )
    : [];
  const cpCompleted: number[] = Array.isArray(checkpoint?.completedEpisodes)
    ? checkpoint!.completedEpisodes.filter(
        (id: unknown): id is number =>
          typeof id === 'number' && id >= 1 && id <= TOTAL_FRANCHISE_EPISODES
      )
    : [];
  const mergedCompleted = Array.from(new Set([...mainCompleted, ...cpCompleted]));
  snapshot.completedEpisodes = mergedCompleted;

  const mainShowdowns: string[] = Array.isArray(parsed?.watchedShowdowns)
    ? parsed!.watchedShowdowns
    : [];
  const cpShowdowns: string[] = Array.isArray(checkpoint?.watchedShowdowns)
    ? checkpoint!.watchedShowdowns
    : [];
  snapshot.watchedShowdowns = Array.from(new Set([...mainShowdowns, ...cpShowdowns]));

  const normalizeLegacySeason = (s: number): number =>
    s >= 31 && s <= 35 ? s - 10 : s;

  // Restore passes & unlocks cleanly from both sources
  const mainUnlocked = Array.isArray(parsed?.unlockedSeasons)
    ? parsed!.unlockedSeasons.map((s: unknown) =>
        typeof s === 'number' ? normalizeLegacySeason(s) : 1
      )
    : [];
  const cpUnlocked = Array.isArray(checkpoint?.unlockedSeasons)
    ? checkpoint!.unlockedSeasons.map((s: unknown) =>
        typeof s === 'number' ? normalizeLegacySeason(s) : 1
      )
    : [];
  snapshot.hasCastingPass = Boolean(parsed?.hasCastingPass) || Boolean(checkpoint?.hasCastingPass);
  snapshot.hasFranchisePass =
    Boolean(parsed?.hasFranchisePass) || Boolean(checkpoint?.hasFranchisePass);
  snapshot.hasVipPass =
    Boolean(parsed?.hasVipPass) ||
    Boolean(checkpoint?.hasVipPass) ||
    snapshot.hasFranchisePass;
  snapshot.adFreeUnlocked =
    Boolean(parsed?.adFreeUnlocked) ||
    Boolean(checkpoint?.adFreeUnlocked) ||
    snapshot.hasVipPass ||
    snapshot.hasFranchisePass;
  snapshot.hasSeasonPass =
    Boolean(parsed?.hasSeasonPass) || Boolean(checkpoint?.hasSeasonPass);
  if (typeof parsed?.shadeTokens === 'number' && Number.isFinite(parsed.shadeTokens)) {
    snapshot.shadeTokens = sanitizeCurrency(parsed.shadeTokens, 0);
  } else if (typeof checkpoint?.shadeTokens === 'number' && Number.isFinite(checkpoint.shadeTokens)) {
    snapshot.shadeTokens = sanitizeCurrency(checkpoint.shadeTokens, 0);
  }
  if (typeof parsed?.teaTokens === 'number' && Number.isFinite(parsed.teaTokens)) {
    snapshot.teaTokens = sanitizeCurrency(parsed.teaTokens, 0);
  } else if (typeof checkpoint?.teaTokens === 'number' && Number.isFinite(checkpoint.teaTokens)) {
    snapshot.teaTokens = sanitizeCurrency(checkpoint.teaTokens, 0);
  }

  snapshot.unlockedSeasons = Array.from(
    new Set([
      1,
      2,
      ...(snapshot.hasFranchisePass || snapshot.hasVipPass ? ALL_SEASON_NUMBERS : []),
      ...mainUnlocked,
      ...cpUnlocked,
    ])
  );

  // Determine active feedFilter, activeSeason, lastPlayedEpisodeId & activeReelIndex
  const mainFilter = parsed?.feedFilter;
  const cpFilter = checkpoint?.feedFilter;
  const validFilters: FeedFilter[] = ['episodes', 'showdowns'];

  const rawMainSeason =
    typeof parsed?.activeSeason === 'number'
      ? normalizeLegacySeason(parsed.activeSeason)
      : null;
  const mainSeason =
    rawMainSeason !== null && ALL_SEASON_NUMBERS.includes(rawMainSeason)
      ? rawMainSeason
      : null;
  const rawCpSeason =
    typeof checkpoint?.activeSeason === 'number'
      ? normalizeLegacySeason(checkpoint.activeSeason)
      : null;
  const cpSeason =
    rawCpSeason !== null && ALL_SEASON_NUMBERS.includes(rawCpSeason)
      ? rawCpSeason
      : null;

  const mainLastPlayed =
    typeof parsed?.continuityDb?.lastPlayedEpisodeId === 'number' &&
    parsed.continuityDb.lastPlayedEpisodeId >= 1 &&
    parsed.continuityDb.lastPlayedEpisodeId <= TOTAL_FRANCHISE_EPISODES
      ? parsed.continuityDb.lastPlayedEpisodeId
      : null;
  const cpLastPlayed =
    typeof checkpoint?.lastPlayedEpisodeId === 'number' &&
    checkpoint.lastPlayedEpisodeId >= 1 &&
    checkpoint.lastPlayedEpisodeId <= TOTAL_FRANCHISE_EPISODES
      ? checkpoint.lastPlayedEpisodeId
      : null;

  const mainUpdatedAt = typeof parsed?.updatedAt === 'number' ? parsed.updatedAt : 0;
  const cpUpdatedAt = typeof checkpoint?.updatedAt === 'number' ? checkpoint.updatedAt : 0;

  // Prefer checkpoint when newer, or when main save lacks non-S1 progression while checkpoint has it
  const preferCheckpoint =
    Boolean(checkpoint) &&
    (cpUpdatedAt >= mainUpdatedAt ||
      ((mainSeason === null || mainSeason === 1) && cpSeason !== null && cpSeason > 1) ||
      !parsed);

  const restoredFilter: FeedFilter =
    preferCheckpoint && cpFilter && validFilters.includes(cpFilter)
      ? cpFilter
      : mainFilter && validFilters.includes(mainFilter)
        ? mainFilter
        : cpFilter && validFilters.includes(cpFilter)
          ? cpFilter
          : 'episodes';
  snapshot.feedFilter = restoredFilter;

  const savedSeason = preferCheckpoint
    ? (cpSeason ?? mainSeason)
    : (mainSeason ?? cpSeason);

  const savedLastPlayedId = preferCheckpoint
    ? (cpLastPlayed ?? mainLastPlayed)
    : (mainLastPlayed ?? cpLastPlayed);

  const savedReelIndex = preferCheckpoint
    ? (typeof checkpoint?.activeReelIndex === 'number'
        ? checkpoint.activeReelIndex
        : typeof parsed?.activeReelIndex === 'number'
          ? parsed.activeReelIndex
          : null)
    : (typeof parsed?.activeReelIndex === 'number'
        ? parsed.activeReelIndex
        : typeof checkpoint?.activeReelIndex === 'number'
          ? checkpoint.activeReelIndex
          : null);

  const resumeEp = getLatestNonCompletedEpisode(mergedCompleted, {
    preferredSeason: savedSeason,
    lastPlayedEpisodeId: savedLastPlayedId,
  });
  const targetSeason = resumeEp.season;
  const resumeEpId = resumeEp.id;
  const seasonEps = getEpisodesBySeason(targetSeason);
  const seasonStartId = seasonEps[0]?.id || 1;
  const doneSet = new Set(mergedCompleted);

  const maxReelsInSeason =
    restoredFilter === 'showdowns'
      ? VENUE_ORDER.length
      : seasonEps.length;

  const defaultEpReelIdx =
    restoredFilter === 'showdowns'
      ? 0
      : Math.max(0, resumeEp.episodeInSeason - 1);

  // Guard against stale reel index 0 when Episode 1 of the season is already completed and resumeEpId is further ahead
  const looksLikeStaleIndexZero =
    savedReelIndex === 0 &&
    restoredFilter !== 'showdowns' &&
    doneSet.has(seasonStartId) &&
    resumeEpId > seasonStartId;

  const resumeIdx =
    typeof savedReelIndex === 'number' &&
    savedReelIndex >= 0 &&
    savedReelIndex < maxReelsInSeason &&
    targetSeason === savedSeason &&
    !looksLikeStaleIndexZero
      ? savedReelIndex
      : defaultEpReelIdx;

  snapshot.activeSeason = targetSeason;
  snapshot.activeReelIndex = resumeIdx;

  const mainPurchased = Array.isArray(parsed?.purchasedEpisodes)
    ? parsed!.purchasedEpisodes
    : [];
  const cpPurchased = Array.isArray(checkpoint?.purchasedEpisodes)
    ? checkpoint!.purchasedEpisodes
    : [];
  snapshot.purchasedEpisodes = Array.from(
    new Set([
      ...FREE_TRIAL_EPISODE_IDS,
      ...(snapshot.hasFranchisePass || snapshot.hasVipPass ? getFreeEpisodeIds() : []),
      ...mainPurchased,
      ...cpPurchased,
    ])
  );

  // Register custom characters & Season New Girls first so relationships/roster sync cleanly
  try {
    if (Array.isArray(parsed?.customCharacters) && parsed!.customCharacters.length > 0) {
      const sanitizedProfiles = parsed!.customCharacters.map(
        (profile: CustomBadGirlProfile) => {
          if (!profile || !profile.id || !profile.name) return profile;
          const lowerId = profile.id.toLowerCase();
          const lowerName = profile.name.toLowerCase();
          const fixedRig =
            lowerId === 'roxie' || lowerId === 'roxanne' || lowerId.includes('roxie') || lowerName === 'roxanne'
              ? 'roxie'
              : lowerId.includes('roxy') || lowerName === 'roxy'
                ? 'roxy'
                : lowerId.includes('brielle') || lowerName === 'brielle'
                  ? 'brielle'
                  : profile.baseRigId;
          const cleaned: CustomBadGirlProfile = {
            ...profile,
            baseRigId: fixedRig,
            portraitUrl: sanitizeCharacterPortraitUrl(
              profile.id,
              profile.portraitUrl,
              fixedRig,
              profile.name
            ),
          };
          registerDynamicCastMember(cleaned);
          return cleaned;
        }
      );
      snapshot.customCharacters = sanitizedProfiles;
    }
  } catch {
    // ignore customCharacters migration error
  }

  try {
    const migratedLedger: Record<number, SeasonCastingRecord> = {};
    if (parsed?.seasonCastingLedger && typeof parsed.seasonCastingLedger === 'object') {
      Object.entries(parsed.seasonCastingLedger).forEach(([sKey, rec]) => {
        const sNum = normalizeLegacySeason(Number(sKey));
        if (rec && typeof rec === 'object') {
          migratedLedger[sNum] = {
            ...(rec as SeasonCastingRecord),
            seasonNumber: sNum,
          };
        }
      });
    }
    if (Array.isArray(checkpoint?.confirmedCastSeasons)) {
      checkpoint.confirmedCastSeasons.forEach((rawS) => {
        const sNum = normalizeLegacySeason(Number(rawS));
        if (!migratedLedger[sNum]) {
          const ep1Cast = getEpisodesBySeason(sNum)[0]?.activeCharacters.slice(0, 4) || [];
          migratedLedger[sNum] = {
            seasonNumber: sNum,
            selectedCastIds: [...ep1Cast],
            fanVotes: {},
            playerBallotsUsed: 0,
            castConfirmed: true,
          };
        } else {
          migratedLedger[sNum] = {
            ...migratedLedger[sNum],
            castConfirmed: true,
          };
        }
      });
    }
    snapshot.seasonCastingLedger = migratedLedger;

    if (parsed?.seasonReplacements && typeof parsed.seasonReplacements === 'object') {
      const migratedRepl: Record<number, MidSeasonReplacementRecord[]> = {};
      Object.entries(parsed.seasonReplacements).forEach(([sKey, list]) => {
        const sNum = normalizeLegacySeason(Number(sKey));
        if (Array.isArray(list)) {
          migratedRepl[sNum] = list.map((item: MidSeasonReplacementRecord) => ({
            ...item,
            seasonNumber: sNum,
          }));
        }
      });
      snapshot.seasonReplacements = migratedRepl;
    }

    const migratedNewGirls: Record<number, CharacterId> = {};
    const mergeNewGirlSource = (src: unknown) => {
      if (!src || typeof src !== 'object') return;
      Object.entries(src as Record<string, unknown>).forEach(([sNumRaw, candId]) => {
        if (typeof candId !== 'string' || !candId) return;
        const sNum = normalizeLegacySeason(Number(sNumRaw));
        const cands = getSeasonNewGirlCandidates(sNum);
        const found = cands.find((c) => c.id === candId);
        if (found) {
          registerSeasonNewGirl(found);
        }
        migratedNewGirls[sNum] = candId as CharacterId;
      });
    };
    if (preferCheckpoint) {
      mergeNewGirlSource(parsed?.seasonNewGirlChoices);
      mergeNewGirlSource(checkpoint?.seasonNewGirlChoices);
    } else {
      mergeNewGirlSource(checkpoint?.seasonNewGirlChoices);
      mergeNewGirlSource(parsed?.seasonNewGirlChoices);
    }
    snapshot.seasonNewGirlChoices = migratedNewGirls;

    const migratedLocked: Record<number, boolean> = {};
    const mergeBoolMap = (dest: Record<number, boolean>, src: unknown) => {
      if (!src || typeof src !== 'object') return;
      Object.entries(src as Record<string, unknown>).forEach(([sNumRaw, flag]) => {
        const sNum = normalizeLegacySeason(Number(sNumRaw));
        if (typeof flag === 'boolean') {
          dest[sNum] = flag;
        }
      });
    };
    if (preferCheckpoint) {
      mergeBoolMap(migratedLocked, parsed?.lockedNewGirlSeasons);
      mergeBoolMap(migratedLocked, checkpoint?.lockedNewGirlSeasons);
    } else {
      mergeBoolMap(migratedLocked, checkpoint?.lockedNewGirlSeasons);
      mergeBoolMap(migratedLocked, parsed?.lockedNewGirlSeasons);
    }
    // Any season with an existing saved New Girl choice or confirmed cast is automatically locked
    Object.keys(migratedNewGirls).forEach((sKey) => {
      const sNum = Number(sKey);
      if (migratedNewGirls[sNum]) {
        migratedLocked[sNum] = true;
      }
    });
    Object.entries(migratedLedger).forEach(([sKey, rec]) => {
      if (rec?.castConfirmed) {
        migratedLocked[Number(sKey)] = true;
      }
    });
    snapshot.lockedNewGirlSeasons = migratedLocked;

    const migratedEntrancePlayed: Record<number, boolean> = {};
    if (preferCheckpoint) {
      mergeBoolMap(migratedEntrancePlayed, parsed?.seasonNewGirlEntrancePlayed);
      mergeBoolMap(migratedEntrancePlayed, checkpoint?.seasonNewGirlEntrancePlayed);
    } else {
      mergeBoolMap(migratedEntrancePlayed, checkpoint?.seasonNewGirlEntrancePlayed);
      mergeBoolMap(migratedEntrancePlayed, parsed?.seasonNewGirlEntrancePlayed);
    }
    // If Episode 1 of a season is already completed, never replay its premiere entrance on reload
    ALL_SEASON_NUMBERS.forEach((sNum) => {
      const ep1 = getEpisodesBySeason(sNum)[0];
      if (ep1 && doneSet.has(ep1.id)) {
        migratedEntrancePlayed[sNum] = true;
      }
    });
    snapshot.seasonNewGirlEntrancePlayed = migratedEntrancePlayed;
  } catch {
    // ignore casting ledger error
  }

  try {
    Object.values(CAST_ROSTER).forEach((member) => {
      const lowerId = (member.id || '').toLowerCase();
      const lowerName = (member.name || '').toLowerCase();
      if (lowerId === 'roxie' || lowerId === 'roxanne' || lowerId.includes('roxie') || lowerName === 'roxanne') {
        member.baseRigId = 'roxie';
      } else if (lowerId.includes('roxy') || lowerName === 'roxy') {
        member.baseRigId = 'roxy';
      } else if (lowerId.includes('brielle') || lowerName === 'brielle') {
        member.baseRigId = 'brielle';
      }
      member.portraitUrl = sanitizeCharacterPortraitUrl(
        member.id,
        member.portraitUrl,
        member.baseRigId,
        member.name
      );
    });
  } catch {
    // ignore portrait sanitize error
  }

  const normalizedSeasonReturns: Record<number, CharacterId[]> = {};
  try {
    if (parsed?.continuityDb?.seasonReturns) {
      Object.entries(parsed.continuityDb.seasonReturns).forEach(([sKey, arr]) => {
        if (!Array.isArray(arr)) return;
        const sNum = normalizeLegacySeason(Number(sKey));
        normalizedSeasonReturns[sNum] = Array.from(
          new Set(
            arr
              .map((c) => normalizeCharIdForLoad(String(c)))
              .filter((c) => Boolean(CAST_ROSTER[c]))
          )
        );
      });
    }
  } catch {
    // ignore
  }

  const wasReturnedBySeason = (cid: CharacterId, sNum: number): boolean => {
    if (CANONICAL_RETURN_SEASONS[cid]?.includes(sNum)) return true;
    return Object.entries(normalizedSeasonReturns).some(
      ([k, arr]) => Number(k) <= sNum && arr.includes(cid)
    );
  };

  try {
    const rawSavedRels: Record<string, Partial<CharacterRelationshipState>> =
      parsed?.relationships && typeof parsed.relationships === 'object'
        ? { ...parsed.relationships }
        : {};
    if (rawSavedRels.nylah && !rawSavedRels.amara) {
      rawSavedRels.amara = rawSavedRels.nylah;
    }
    if (rawSavedRels.shea && !rawSavedRels.monique) {
      rawSavedRels.monique = rawSavedRels.shea;
    }
    if (rawSavedRels.tyshea && !rawSavedRels.monique) {
      rawSavedRels.monique = rawSavedRels.tyshea;
    }

    const freshBase = buildInitialRelationships();
    CAST_IDS.forEach((cid) => {
      const savedRel = rawSavedRels[cid];
      const seasonFitId = getSeasonOutfitId(targetSeason, cid);
      const merged = savedRel
        ? {
            ...freshBase[cid],
            ...savedRel,
            voiceProfileId: CAST_ROSTER[cid].voiceProfileId,
            personalityId: CAST_ROSTER[cid].personalityId,
          }
        : freshBase[cid];

      const prevUnlocked = Array.isArray(merged.unlockedOutfits)
        ? merged.unlockedOutfits
        : freshBase[cid].unlockedOutfits;
      const useSeasonAuto =
        !merged.activeOutfitId || isSeasonAutoOutfitId(merged.activeOutfitId);

      const canonGrad = CANONICAL_GRADUATION_SEASONS[cid];
      const isRet = wasReturnedBySeason(cid, targetSeason);
      let homeStatus: CharacterRelationshipState['homeStatus'] =
        merged.homeStatus || (merged.eliminated ? 'eliminated' : 'active');
      let eliminated = Boolean(merged.eliminated);
      let leftSeason = merged.leftSeason;
      let leftReason = merged.leftReason;
      let castState: CharacterRelationshipState['castState'] =
        merged.castState || (eliminated ? 'eliminated' : 'active');

      if (canonGrad !== undefined && targetSeason > canonGrad && !isRet) {
        homeStatus = 'went_home';
        eliminated = false;
        leftSeason = leftSeason ?? canonGrad;
        leftReason = leftReason || CANONICAL_GRADUATION_REASONS[cid];
        castState = 'went_home';
      } else if (canonGrad !== undefined && eliminated && homeStatus !== 'eliminated') {
        homeStatus = 'went_home';
        eliminated = false;
        leftSeason = leftSeason ?? canonGrad;
        leftReason = leftReason || CANONICAL_GRADUATION_REASONS[cid];
        castState = 'went_home';
      }

      const clampMeter = (val: unknown, fb: number): number => {
        const n = typeof val === 'number' ? val : Number(val);
        return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : fb;
      };

      freshBase[cid] = {
        ...merged,
        friendship: clampMeter(merged.friendship, freshBase[cid].friendship),
        rivalry: clampMeter(merged.rivalry, freshBase[cid].rivalry),
        trust: clampMeter(merged.trust, freshBase[cid].trust),
        respect: clampMeter(merged.respect, freshBase[cid].respect),
        loyalty: clampMeter(merged.loyalty, freshBase[cid].loyalty),
        jealousy: clampMeter(merged.jealousy, freshBase[cid].jealousy),
        romanticInterest: clampMeter(merged.romanticInterest, freshBase[cid].romanticInterest),
        businessPartnership: clampMeter(
          merged.businessPartnership,
          freshBase[cid].businessPartnership
        ),
        eliminated,
        homeStatus,
        leftSeason,
        leftReason,
        castState,
        unlockedOutfits: prevUnlocked.includes(seasonFitId)
          ? prevUnlocked
          : [...prevUnlocked, seasonFitId],
        activeOutfitId: useSeasonAuto ? seasonFitId : merged.activeOutfitId,
      };
    });
    snapshot.relationships = freshBase;
  } catch {
    // keep defaultRelationships
  }

  try {
    if (parsed?.playerChoices && typeof parsed.playerChoices === 'object') {
      snapshot.playerChoices = parsed.playerChoices;
    }
  } catch {
    // ignore
  }

  try {
    const baseCont = buildInitialContinuityDb();
    const migratedEvents = Array.isArray(parsed?.continuityDb?.events)
      ? parsed!.continuityDb.events.map((ev: ContinuityEventRecord) => ({
          ...ev,
          headline: ev.headline ? migrateAmaraText(ev.headline) : ev.headline,
        }))
      : baseCont.events;
    const cleanedSeasonElims: Record<number, CharacterId[]> = {};
    if (parsed?.continuityDb?.seasonEliminations) {
      Object.entries(parsed.continuityDb.seasonEliminations).forEach(([sKey, arr]) => {
        if (!Array.isArray(arr)) return;
        const sNum = normalizeLegacySeason(Number(sKey));
        const filtered = arr
          .map((c) => normalizeCharIdForLoad(String(c)))
          .filter((c) => Boolean(CAST_ROSTER[c]) && CANONICAL_GRADUATION_SEASONS[c] !== sNum);
        if (filtered.length > 0) cleanedSeasonElims[sNum] = Array.from(new Set(filtered));
      });
    }
    snapshot.continuityDb = {
      ...baseCont,
      ...(parsed?.continuityDb || {}),
      events: migratedEvents,
      seasonEliminations: cleanedSeasonElims,
      seasonReturns: normalizedSeasonReturns,
      completedEpisodeIds: mergedCompleted,
      lastPlayedEpisodeId:
        mergedCompleted.length > 0 || savedLastPlayedId !== null ? resumeEpId : 0,
      fanFavoriteScores: {
        ...baseCont.fanFavoriteScores,
        ...(parsed?.continuityDb?.fanFavoriteScores || {}),
      },
    };
  } catch {
    snapshot.continuityDb = {
      ...defaultContinuity,
      completedEpisodeIds: mergedCompleted,
      lastPlayedEpisodeId:
        mergedCompleted.length > 0 || savedLastPlayedId !== null ? resumeEpId : 0,
    };
  }

  try {
    if (Array.isArray(parsed?.memoryLog)) {
      snapshot.memoryLog = parsed!.memoryLog.map((m: string) => migrateAmaraText(m));
    }
    if (Array.isArray(parsed?.unlockedUpgrades)) {
      snapshot.unlockedUpgrades = parsed!.unlockedUpgrades;
    }
    if (Array.isArray(parsed?.missions)) snapshot.missions = parsed!.missions;
    if (Array.isArray(parsed?.achievements)) snapshot.achievements = parsed!.achievements;
    if (parsed?.dailyMissions && typeof parsed.dailyMissions === 'object') {
      snapshot.dailyMissions = normalizeDailyMissionsState(parsed.dailyMissions);
    }
  } catch {
    // ignore
  }

  try {
    if (Array.isArray(parsed?.socialPosts)) {
      const hasLegacyMedia = parsed!.socialPosts.some(
        (p: SocialPost) =>
          p.mediaUrl?.includes('/assets/aistudio/') || p.mediaUrl?.includes('file_0000')
      );
      if (!hasLegacyMedia) {
        snapshot.socialPosts = parsed!.socialPosts.map((p: SocialPost) => ({
          ...p,
          mediaUrl: p.mediaUrl
            ? p.mediaUrl
                .replace('/assets/bgm3d/char_', '/images/characters/char_')
                .replace('/assets/bgm3d/', '/images/backgrounds/')
                .replace('/assets/aistudio/', '/images/gallery/')
            : p.mediaUrl,
          authorAvatar: sanitizeCharacterPortraitUrl(
            p.authorId,
            p.authorAvatar,
            CAST_ROSTER[p.authorId]?.baseRigId,
            p.authorName
          ),
          authorName:
            p.authorId === 'amara'
              ? 'Nylah "Nyny"'
              : p.authorId === 'maya'
                ? 'Chanel'
                : p.authorId === 'raquel'
                  ? 'Racquel'
                  : p.authorId === 'devonte'
                    ? 'Devon'
                    : migrateAmaraText(p.authorName),
          authorHandle:
            p.authorId === 'amara'
              ? '@NylahNynyBigMotion'
              : p.authorId === 'maya'
                ? '@ChanelHeiress'
                : p.authorId === 'raquel'
                  ? '@RacquelMiami'
                  : p.authorId === 'devonte'
                    ? '@DevonDetroit'
                    : migrateAmaraText(p.authorHandle),
          caption: migrateAmaraText(p.caption),
          comments: Array.isArray(p.comments)
            ? p.comments.map((c) => ({
                ...c,
                authorAvatar: c.authorAvatar
                  ? sanitizeCharacterPortraitUrl(
                      c.authorId,
                      c.authorAvatar,
                      CAST_ROSTER[c.authorId]?.baseRigId,
                      c.authorName
                    )
                  : c.authorAvatar,
                authorName:
                  c.authorId === 'amara'
                    ? 'Nylah "Nyny"'
                    : c.authorId === 'maya'
                      ? 'Chanel'
                      : c.authorId === 'raquel'
                        ? 'Racquel'
                        : c.authorId === 'devonte'
                          ? 'Devon'
                          : migrateAmaraText(c.authorName),
                text: migrateAmaraText(c.text),
              }))
            : [],
        }));
      }
    }
  } catch {
    // ignore socialPosts error
  }

  try {
    if (Array.isArray(parsed?.userConfessions)) {
      snapshot.userConfessions = parsed!.userConfessions.map((uc: UserConfession) => ({
        ...uc,
        title: migrateAmaraText(uc.title),
        confessionText: migrateAmaraText(uc.confessionText),
      }));
    }
  } catch {
    // ignore userConfessions error
  }

  return snapshot;
}

export default function App() {
  // Synchronously hydrate saved franchise progress BEFORE Render #1 so defaults never overwrite Season 2+ saves
  const initialSnapshotRef = useRef<HydratedGameSnapshot | null>(null);
  if (initialSnapshotRef.current === null) {
    initialSnapshotRef.current = loadInitialGameSnapshot();
  }
  const initSnap = initialSnapshotRef.current;

  // TikTok Feed Navigation & Active Season (1..25 across 4 Generations)
  // Default to 'episodes' so Episodes 1..12 of each Season play sequentially in order from beginning to end
  const [feedFilter, setFeedFilter] = useState<FeedFilter>(() => initSnap.feedFilter);
  const [activeSeason, setActiveSeason] = useState<number>(() => initSnap.activeSeason);
  const [activeReelIndex, setActiveReelIndex] = useState<number>(() => initSnap.activeReelIndex);
  const [audioUnlocked, setAudioUnlocked] = useState<boolean>(false);

  // Core Reality-Show Economy & Clout Stats
  const [cash, setCash] = useState<number>(() => initSnap.cash);
  const [dramaMeter, setDramaMeter] = useState<number>(() => initSnap.dramaMeter);
  const [popularityMeter, setPopularityMeter] = useState<number>(() => initSnap.popularityMeter);
  const [influenceMeter, setInfluenceMeter] = useState<number>(() => initSnap.influenceMeter);

  // Freemium Access State: Season 1 Episodes 1 & 2 are 100% Free; Episode 3+ locked until unlocked
  const [purchasedEpisodes, setPurchasedEpisodes] = useState<number[]>(
    () => initSnap.purchasedEpisodes
  );
  const [unlockedSeasons, setUnlockedSeasons] = useState<number[]>(() => initSnap.unlockedSeasons);
  const [hasSeasonPass, setHasSeasonPass] = useState<boolean>(() => initSnap.hasSeasonPass);
  const [hasCastingPass, setHasCastingPass] = useState<boolean>(() => initSnap.hasCastingPass);
  const [hasFranchisePass, setHasFranchisePass] = useState<boolean>(() => initSnap.hasFranchisePass);
  const [hasVipPass, setHasVipPass] = useState<boolean>(() => initSnap.hasVipPass);
  const [adFreeUnlocked, setAdFreeUnlocked] = useState<boolean>(() => initSnap.adFreeUnlocked);
  const [shadeTokens, setShadeTokens] = useState<number>(() => initSnap.shadeTokens);
  const [teaTokens, setTeaTokens] = useState<number>(() => initSnap.teaTokens);

  // Story, Multi-Cast Relationships & 25-Season Continuity Database
  const [relationships, setRelationships] = useState<
    Record<CharacterId, CharacterRelationshipState>
  >(() => initSnap.relationships);
  const [completedEpisodes, setCompletedEpisodes] = useState<number[]>(
    () => initSnap.completedEpisodes
  );
  const [watchedShowdowns, setWatchedShowdowns] = useState<string[]>(
    () => initSnap.watchedShowdowns
  );
  const [playerChoices, setPlayerChoices] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>(
    () => initSnap.playerChoices
  );
  const [continuityDb, setContinuityDb] = useState<ContinuityDatabase>(() => initSnap.continuityDb);
  const [memoryLog, setMemoryLog] = useState<string[]>(() => initSnap.memoryLog);
  const [unlockedUpgrades, setUnlockedUpgrades] = useState<string[]>(
    () => initSnap.unlockedUpgrades
  );
  const [missions, setMissions] = useState<SecretMission[]>(() => initSnap.missions);
  const [achievements, setAchievements] = useState<Achievement[]>(() => initSnap.achievements);
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>(() => initSnap.socialPosts);
  const [userConfessions, setUserConfessions] = useState<UserConfession[]>(
    () => initSnap.userConfessions
  );

  // Pre-Season Auditions & Mid-Season Housemate Replacement Systems (Connected to Shared Roster)
  const [customCharacters, setCustomCharacters] = useState<CustomBadGirlProfile[]>(
    () => initSnap.customCharacters
  );
  const [seasonCastingLedger, setSeasonCastingLedger] = useState<
    Record<number, SeasonCastingRecord>
  >(() => initSnap.seasonCastingLedger);
  const [seasonReplacements, setSeasonReplacements] = useState<
    Record<number, MidSeasonReplacementRecord[]>
  >(() => initSnap.seasonReplacements);
  const [auditionsModalState, setAuditionsModalState] = useState<{
    seasonNumber: number;
    isPreSeasonAutoOpen: boolean;
  } | null>(null);
  const [pendingReplacement, setPendingReplacement] =
    useState<PendingReplacementTrigger | null>(null);

  // Automatic Season New Girl House Entrance System (All 25 Seasons · Unique Candidates)
  const [seasonNewGirlChoices, setSeasonNewGirlChoices] = useState<
    Record<number, CharacterId>
  >(() => initSnap.seasonNewGirlChoices);
  const [lockedNewGirlSeasons, setLockedNewGirlSeasons] = useState<
    Record<number, boolean>
  >(() => initSnap.lockedNewGirlSeasons);
  const [seasonNewGirlEntrancePlayed, setSeasonNewGirlEntrancePlayed] = useState<
    Record<number, boolean>
  >(() => initSnap.seasonNewGirlEntrancePlayed);
  const [activeNewGirlModalSeason, setActiveNewGirlModalSeason] = useState<number | null>(null);

  // Official Game Homepage & Quick Home Navigation Menu
  const [showHomeScreen, setShowHomeScreen] = useState<boolean>(true);
  const [showHomeMenu, setShowHomeMenu] = useState<boolean>(false);
  const [showPlayerChatModal, setShowPlayerChatModal] = useState<boolean>(false);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [dailyMissions, setDailyMissions] = useState<DailyMissionsSaveState>(
    () => initSnap.dailyMissions
  );
  const [showDailyMissionsModal, setShowDailyMissionsModal] = useState<boolean>(false);

  // Additive Baddies After Dark Television Programming Network
  const [afterDarkState, setAfterDarkState] = useState<BaddiesAfterDarkState>(() =>
    loadBaddiesAfterDarkState()
  );
  const [showAfterDarkHub, setShowAfterDarkHub] = useState<boolean>(false);
  const [activeAfterDarkPlayback, setActiveAfterDarkPlayback] = useState<{
    program: AfterDarkProgram;
    startBeatIndex: number;
  } | null>(null);
  const [poetsCornerState, setPoetsCornerState] = useState<{
    open: boolean;
    initialTab: PoetsCornerTab;
    episodeContext?: EpisodeData | null;
    branchContext?: EpisodeChoiceBranch | null;
    autoStartTheater?: boolean;
    onAfterComplete?: (completedPoemTitle?: string) => void;
  }>({ open: false, initialTab: 'stage' });
  const [comedyStageState, setComedyStageState] = useState<{
    open: boolean;
    initialTab: ComedyStageTab;
    episodeContext?: EpisodeData | null;
    branchContext?: EpisodeChoiceBranch | null;
    followedPoetTitle?: string;
    autoStartTheater?: boolean;
    onAfterComplete?: () => void;
  }>({ open: false, initialTab: 'stage' });

  // Persistent Eliminated Cast Registry (Never resets across episodes or seasons)
  const [eliminatedCastIds, setEliminatedCastIds] = useState<CharacterId[]>(() => {
    try {
      const saved = readProtectedStorage('bgm_eliminated_cast_ids_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((id): id is CharacterId => typeof id === 'string');
        }
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      writeProtectedStorage('bgm_eliminated_cast_ids_v1', JSON.stringify(eliminatedCastIds));
    } catch {}
  }, [eliminatedCastIds]);

  // Drawers, Visual Tutorial & Optional Full-Screen Confession Overlay
  const [showTutorial, setShowTutorial] = useState<boolean>(false);
  const [hubDrawerTab, setHubDrawerTab] = useState<HubTab | null>(null);
  const [showSocialFeed, setShowSocialFeed] = useState(false);
  const [elimConfModalTab, setElimConfModalTab] = useState<
    'elimination' | 'confessional' | null
  >(null);
  const [playingCustomConfession, setPlayingCustomConfession] = useState<{
    title: string;
    characterId: CharacterId;
    text: string;
    customImage?: string;
  } | null>(null);

  // Cinematic House Fights & Confrontation History
  const [fightHistory, setFightHistory] = useState<FightRecord[]>(() => {
    const fixFightText = (s: string) =>
      s
        .replace(/\b(?:Monique|Shea)’s\b/g, 'Tyshea’s')
        .replace(/\b(?:Monique|Shea)'s\b/g, "Tyshea's")
        .replace(/\b(?:Monique|Shea)\b/g, 'Tyshea')
        .replace(/\bMaliyah\b/g, 'Malik')
        .replace(/\bAmara’s\b/g, 'Nylah’s')
        .replace(/\bAmara's\b/g, "Nylah's")
        .replace(/\bAmara\b/g, 'Nylah "Nyny"')
        .replace(/\bMaya\s+Jr\.?/g, '__DAUGHTER_MAYA__')
        .replace(/\b(daughters?\s+)Maya\b/gi, '$1__DAUGHTER_MAYA__')
        .replace(/\bMaya(\s*&\s*Kai)/g, '__DAUGHTER_MAYA__$1')
        .replace(/\bMaya’s\b/g, 'Chanel’s')
        .replace(/\bMaya's\b/g, "Chanel's")
        .replace(/\bMaya\b/g, 'Chanel')
        .replace(/__DAUGHTER_MAYA__/g, 'Maya')
        .replace(/\bRacquel\s+Jr\.?/g, 'Racquel')
        .replace(/\bRaquel’s\b/g, 'Racquel’s')
        .replace(/\bRaquel's\b/g, "Racquel's")
        .replace(/\bRaquel\b/g, 'Racquel')
        .replace(/\bDevonte’s\b/g, 'Devon’s')
        .replace(/\bDevonte's\b/g, "Devon's")
        .replace(/\bDevonte\b/g, 'Devon')
        .replace(/\bA['’]miyah\b/g, 'Amiyah');
    try {
      const saved = readProtectedStorage('bgm_fight_history_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((rec: FightRecord) => ({
            ...rec,
            headline: fixFightText(rec.headline || ''),
            confessional1Text: fixFightText(rec.confessional1Text || ''),
            confessional2Text:
              rec.fighter1Id === 'malik'
                ? fixFightText(rec.confessional2Text || '').replace(
                    /^She stepped to me/,
                    'He stepped to me'
                  )
                : fixFightText(rec.confessional2Text || ''),
          }));
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [activeCinematicFight, setActiveCinematicFight] =
    useState<CinematicFightData | null>(null);
  const [activeHouseEntrance, setActiveHouseEntrance] =
    useState<HouseEntranceData | null>(null);
  const [newGirlAnnouncement, setNewGirlAnnouncement] = useState<{
    characterId?: CharacterId;
    name: string;
    moniker: string;
    hometown: string;
    seasonNumber: number;
    portraitUrl: string;
  } | null>(null);
  const [showAudioControls, setShowAudioControls] = useState(false);
  const [showMouthCalibrator, setShowMouthCalibrator] = useState(false);
  const [showTrailerMode, setShowTrailerMode] = useState(false);
  const [showHelpCenter, setShowHelpCenter] = useState(false);

  // Hidden developer shortcut (Ctrl + Shift + M) to toggle the Mouth Calibration Tuner
  useEffect(() => {
    const handleMouthTunerHotkey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setShowMouthCalibrator((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleMouthTunerHotkey);
    return () => window.removeEventListener('keydown', handleMouthTunerHotkey);
  }, []);
  const [showStripeStore, setShowStripeStore] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalSupportTab | null>(null);
  const [legalAcceptedAt, setLegalAcceptedAt] = useState<string | null>(() =>
    getSavedLegalAcceptanceTimestamp()
  );
  const [showLegalAgreementViewer, setShowLegalAgreementViewer] = useState(false);
  const needsLegalGate = !legalAcceptedAt;

  // Persisted Stripe VIP & Vault Entitlements (separate key so existing game saves never reset)
  const [stripeEntitlements, setStripeEntitlements] = useState<StripeEntitlementsState>(() => {
    let directFullUnlocked = false;
    let directBtsUnlocked = false;
    try {
      directFullUnlocked = localStorage.getItem('b2b_unlocked_full') === 'true';
      directBtsUnlocked = localStorage.getItem('b2b_unlocked_bts') === 'true';
    } catch {
      // ignore storage errors
    }

    try {
      const raw = readProtectedStorage('bgm_stripe_entitlements_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        const ownedIds = Array.isArray(parsed.ownedProductIds) ? [...parsed.ownedProductIds] : [];
        if (directFullUnlocked && !ownedIds.includes('b2b_full_game_no_ads')) {
          ownedIds.push('b2b_full_game_no_ads');
        }
        if (directBtsUnlocked && !ownedIds.includes('b2b_behind_the_scenes')) {
          ownedIds.push('b2b_behind_the_scenes');
        }
        return {
          isVip: Boolean(parsed.isVip || directFullUnlocked),
          hasWardrobePass: Boolean(parsed.hasWardrobePass || directFullUnlocked),
          isAdFree: Boolean(
            parsed.isAdFree || parsed.isVip || parsed.hasFullGame || directFullUnlocked || directBtsUnlocked
          ),
          hasFullGame: Boolean(parsed.hasFullGame || parsed.isVip || directFullUnlocked),
          hasBehindTheScenes: Boolean(
            parsed.hasBehindTheScenes ||
              directBtsUnlocked ||
              ownedIds.includes('b2b_behind_the_scenes')
          ),
          ownedProductIds: ownedIds,
          claimedSessionIds: Array.isArray(parsed.claimedSessionIds) ? parsed.claimedSessionIds : [],
        };
      }
    } catch {
      // ignore storage errors
    }
    const ownedProductIds: string[] = [];
    if (directFullUnlocked) ownedProductIds.push('b2b_full_game_no_ads');
    if (directBtsUnlocked) ownedProductIds.push('b2b_behind_the_scenes');
    return {
      isVip: directFullUnlocked,
      hasWardrobePass: directFullUnlocked,
      isAdFree: directFullUnlocked || directBtsUnlocked,
      hasFullGame: directFullUnlocked,
      hasBehindTheScenes: directBtsUnlocked,
      ownedProductIds,
      claimedSessionIds: [],
    };
  });

  useEffect(() => {
    try {
      writeProtectedStorage('bgm_stripe_entitlements_v1', JSON.stringify(stripeEntitlements));
    } catch {
      // ignore storage errors
    }
  }, [stripeEntitlements]);

  // Production monetization gates active:
  // First 2 Seasons (Seasons 1 & 2, Ep 1–24) Free, $9.99 Full Game Unlock (Seasons 3–25), and 25-season completion + $4.99 Behind The Scenes gate.
  const PRE_PUBLISH_FULL_ACCESS_UNLOCK = false;

  // Seasons 1 & 2 (Episodes 1–24) are 100% Free; Seasons 3–25 (starting at Season 3, Episode 1 / Ep 25) require the $9.99 Full Game Unlock
  const FREE_TRIAL_MAX_EPISODE_ID = 24;

  const hasFullGame = Boolean(
    PRE_PUBLISH_FULL_ACCESS_UNLOCK ||
      hasFranchisePass ||
      hasVipPass ||
      stripeEntitlements.hasFullGame ||
      stripeEntitlements.isVip ||
      stripeEntitlements.ownedProductIds.includes('b2b_full_game_no_ads')
  );

  const hasFullGameRef = useRef<boolean>(hasFullGame);
  hasFullGameRef.current = hasFullGame;

  const isEpisodeUnlockedForPlay = useCallback(
    (episodeId: number): boolean =>
      Boolean(episodeId <= FREE_TRIAL_MAX_EPISODE_ID || hasFullGame),
    [hasFullGame]
  );

  const checkEpisodeUnlockedLive = useCallback((episodeId: number): boolean => {
    return Boolean(episodeId <= FREE_TRIAL_MAX_EPISODE_ID || hasFullGameRef.current);
  }, []);

  const mainCompletedEpisodesCount = useMemo(() => {
    const validCompleted = new Set<number>();
    for (const id of completedEpisodes) {
      if (typeof id === 'number' && id >= 1 && id <= TOTAL_FRANCHISE_EPISODES) {
        validCompleted.add(id);
      }
    }
    return validCompleted.size;
  }, [completedEpisodes]);

  const hasCompletedAllMainEpisodes = Boolean(
    PRE_PUBLISH_FULL_ACCESS_UNLOCK || mainCompletedEpisodesCount >= TOTAL_FRANCHISE_EPISODES
  );

  const hasBehindTheScenesAccess = Boolean(
    PRE_PUBLISH_FULL_ACCESS_UNLOCK ||
      stripeEntitlements.hasBehindTheScenes ||
      stripeEntitlements.ownedProductIds.includes('b2b_behind_the_scenes')
  );

  const canEnterBehindTheScenes = hasCompletedAllMainEpisodes && hasBehindTheScenesAccess;

  // Top-level persistent Story Progression single-source-of-truth store ({ episodeId, beatIndex, cutsceneCompletedIds[] })
  const storyProgression = useStoryProgression();

  // Additive Cinematic Cutscene System state (synced with StoryProgressionContext)
  const [cutsceneProgress, setCutsceneProgress] = useState<CinematicCutsceneProgress>(() =>
    loadCinematicCutsceneProgress()
  );
  const cutsceneProgressRef = useRef<CinematicCutsceneProgress>(cutsceneProgress);
  cutsceneProgressRef.current = cutsceneProgress;

  const [activeCutsceneModal, setActiveCutsceneModal] = useState<{
    open: boolean;
    cutsceneId: CutsceneId;
  }>({
    open: false,
    cutsceneId: 'cutscene_1_introduction',
  });

  const cutsceneReturnPlanRef = useRef<{
    triggerContext: 'post_episode' | 'mid_episode' | 'pre_episode';
    reelId: string | null;
    episodeId: number;
    seasonNumber: number;
    cutsceneId: CutsceneId;
    cutsceneBeatIndex?: number;
    completedEpisode?: EpisodeData | null;
  } | null>(null);
  const handleAdvanceToNextReelRef = useRef<(completedEpisode?: EpisodeData) => void>(() => {});
  const [cutsceneExitCurtain, setCutsceneExitCurtain] = useState<'hidden' | 'solid' | 'fading'>(
    'hidden'
  );
  const cutsceneExitCurtainTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (cutsceneExitCurtainTimerRef.current !== null) {
        window.clearTimeout(cutsceneExitCurtainTimerRef.current);
        cutsceneExitCurtainTimerRef.current = null;
      }
    };
  }, []);

  // Single-source-of-truth handler invoked strictly by StoryReelSlide when a story timeline cutscene beatIndex is reached
  const handleTriggerTimelineCutscene = useCallback(
    (params: {
      reelId: string;
      episodeId: number;
      seasonNumber: number;
      cutsceneId: CutsceneId;
      beatIndex: number;
      triggerContext: 'pre_episode' | 'mid_episode' | 'post_episode';
      episode?: EpisodeData;
    }) => {
      // Enforce story-checkpoint-only playback: block any call without a valid episode story checkpoint
      if (
        !params.reelId ||
        typeof params.beatIndex !== 'number' ||
        params.beatIndex < 0 ||
        !Number.isInteger(params.episodeId) ||
        params.episodeId < 1
      ) {
        return;
      }
      cutsceneReturnPlanRef.current = {
        triggerContext: params.triggerContext,
        reelId: params.reelId,
        episodeId: params.episodeId,
        seasonNumber: params.seasonNumber,
        cutsceneId: params.cutsceneId,
        cutsceneBeatIndex: params.beatIndex,
        completedEpisode: params.episode ?? null,
      };
      audioEngine.stopSpeech();
      setActiveCutsceneModal({
        open: true,
        cutsceneId: params.cutsceneId,
      });
    },
    []
  );

  // Sync Cutscene Theater watchedIds when user explicitly clicks "Replay Episode"
  const handleEpisodeExplicitReplay = useCallback(
    (_episodeId: number, clearedCutsceneIds: CutsceneId[]) => {
      if (clearedCutsceneIds.length === 0) return;
      const clearSet = new Set<CutsceneId>(clearedCutsceneIds);
      setCutsceneProgress((prev) => {
        const nextWatched = prev.watchedIds.filter((id) => !clearSet.has(id));
        if (nextWatched.length === prev.watchedIds.length) return prev;
        const next: CinematicCutsceneProgress = {
          ...prev,
          watchedIds: nextWatched,
        };
        cutsceneProgressRef.current = next;
        saveCinematicCutsceneProgress(next);
        return next;
      });
    },
    []
  );

  const handleMarkCutsceneWatched = useCallback(
    (cutsceneId: CutsceneId) => {
      storyProgression.completeCutscene(null, cutsceneId);
      setCutsceneProgress((prev) => {
        if (prev.watchedIds.includes(cutsceneId)) {
          saveCinematicCutsceneProgress(prev);
          return prev;
        }
        const next: CinematicCutsceneProgress = {
          ...prev,
          watchedIds: [...prev.watchedIds, cutsceneId],
        };
        cutsceneProgressRef.current = next;
        saveCinematicCutsceneProgress(next);
        return next;
      });
    },
    [storyProgression]
  );

  const handleToggleCutsceneCameraMode = useCallback(() => {
    setCutsceneProgress((prev) => {
      const next: CinematicCutsceneProgress = {
        ...prev,
        cinematicCameraMode: !prev.cinematicCameraMode,
      };
      saveCinematicCutsceneProgress(next);
      return next;
    });
  }, []);

  const handleToggleSubtitles = useCallback(() => {
    setSubtitlesEnabled((s) => !s);
  }, []);

  const handleCloseCutsceneModal = useCallback(() => {
    const returnPlan = cutsceneReturnPlanRef.current;
    cutsceneReturnPlanRef.current = null;

    // Trigger smooth 420ms dissolve-from-black reveal curtain over the returning active stage
    if (cutsceneExitCurtainTimerRef.current !== null) {
      window.clearTimeout(cutsceneExitCurtainTimerRef.current);
      cutsceneExitCurtainTimerRef.current = null;
    }
    setCutsceneExitCurtain('solid');
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setCutsceneExitCurtain('fading');
        cutsceneExitCurtainTimerRef.current = window.setTimeout(() => {
          cutsceneExitCurtainTimerRef.current = null;
          setCutsceneExitCurtain('hidden');
        }, 430);
      });
    });

    // Mark cutscene ID in cutsceneCompletedIds AND strictly advance beatIndex = beatIndex + 1 (NEVER reset to 0!)
    if (returnPlan && typeof returnPlan.cutsceneBeatIndex === 'number') {
      storyProgression.completeCutscene(
        returnPlan.reelId,
        returnPlan.cutsceneId,
        returnPlan.cutsceneBeatIndex,
        returnPlan.episodeId,
        returnPlan.seasonNumber
      );
      setCutsceneProgress((prev) => {
        if (prev.watchedIds.includes(returnPlan.cutsceneId)) return prev;
        const next: CinematicCutsceneProgress = {
          ...prev,
          watchedIds: [...prev.watchedIds, returnPlan.cutsceneId],
        };
        cutsceneProgressRef.current = next;
        saveCinematicCutsceneProgress(next);
        return next;
      });
    }

    setActiveCutsceneModal((prev) => ({
      ...prev,
      open: false,
    }));

    // Pre-episode / post-episode / manual theater return -> preserve top-level beatIndex (already advanced onto summary for post-episode cutscenes) & crossfade ambience smoothly back in
    const currentReel = allReelsRef.current[activeReelIndexRef.current];
    if (currentReel && !showHomeScreen) {
      audioEngine.fadeInBeat(VENUES[currentReel.venueId]?.bpm ?? 92, 480);
    }
  }, [showHomeScreen, storyProgression]);

  const handleSelectCutscene3Choice = useCallback(
    (
      option: CutsceneChoiceOption,
      cutsceneMeta?: { id: CutsceneId; code?: string; title?: string }
    ) => {
      const impact = option.impact;
      const targetCutsceneKey: string = cutsceneMeta?.id || 'cutscene_03';
      const logLabel = (cutsceneMeta?.code || cutsceneMeta?.title || 'CUTSCENE 03').toUpperCase();
      setRelationships((prev) => {
        const next = { ...prev };
        const clamp = (v: number) => Math.max(0, Math.min(100, v));
        const applyDeltas = (
          map: Partial<Record<CharacterId, number>>,
          field: 'friendship' | 'rivalry' | 'trust' | 'respect'
        ) => {
          Object.entries(map).forEach(([cid, delta]) => {
            const existing = next[cid as CharacterId];
            if (!existing || typeof delta !== 'number') return;
            next[cid as CharacterId] = {
              ...existing,
              [field]: clamp((existing[field] ?? 50) + delta),
            };
          });
        };
        applyDeltas(impact.friendshipDeltas, 'friendship');
        applyDeltas(impact.rivalryDeltas, 'rivalry');
        applyDeltas(impact.trustDeltas, 'trust');
        applyDeltas(impact.respectDeltas, 'respect');
        return next;
      });

      setPopularityMeter((p) => Math.max(0, Math.min(100, p + impact.reputationDelta)));
      setInfluenceMeter((inf) => Math.max(0, Math.min(100, inf + impact.influenceDelta)));
      setDramaMeter((d) => Math.max(0, Math.min(100, d + impact.dramaDelta)));
      setMemoryLog((prev) => [`${logLabel}: ${impact.memorySummary}`, ...prev.slice(0, 29)]);

      setCutsceneProgress((prev) => {
        const isPrimaryCutsceneChoice =
          !cutsceneMeta?.id ||
          targetCutsceneKey.includes('03') ||
          !prev.cutscene3Choice;
        const next: CinematicCutsceneProgress = {
          ...prev,
          cutscene3Choice: isPrimaryCutsceneChoice ? option.id : prev.cutscene3Choice,
          cutsceneChoicesById: {
            ...(prev.cutsceneChoicesById || {}),
            [targetCutsceneKey]: option.id,
          },
          carmenRelationshipScore: Math.max(
            0,
            Math.min(100, prev.carmenRelationshipScore + impact.carmenRelationshipDelta)
          ),
        };
        saveCinematicCutsceneProgress(next);
        return next;
      });
    },
    []
  );

  // Max unlocked episode watermark for Baddies After Dark delivery
  const maxUnlockedEpisodeForComms = useMemo(() => {
    const highestCompleted = completedEpisodes.length > 0 ? Math.max(...completedEpisodes) : 0;
    const seasonFloor = Math.max(1, (activeSeason - 1) * 12 + 1);
    const lastPlayed = continuityDb.lastPlayedEpisodeId || 1;
    return Math.max(1, highestCompleted + 1, seasonFloor, lastPlayed);
  }, [activeSeason, completedEpisodes, continuityDb.lastPlayedEpisodeId]);

  // Baddies After Dark TV Network State & Progress Handlers
  const updateAfterDarkState = useCallback(
    (updater: (prev: BaddiesAfterDarkState) => BaddiesAfterDarkState) => {
      setAfterDarkState((prev) => {
        const next = updater(prev);
        saveBaddiesAfterDarkState(next);
        return next;
      });
    },
    []
  );

  const afterDarkNewCount = useMemo(
    () => getNewlyAvailableNotifications(afterDarkState, maxUnlockedEpisodeForComms).length,
    [afterDarkState, maxUnlockedEpisodeForComms]
  );

  const handleWatchAfterDarkProgram = useCallback(
    (program: AfterDarkProgram, startBeatIndex = 0) => {
      audioEngine.unlockAudio();
      audioEngine.stopSpeech();
      updateAfterDarkState((prev) => ({
        ...prev,
        seenProgramIds: prev.seenProgramIds.includes(program.id)
          ? prev.seenProgramIds
          : [...prev.seenProgramIds, program.id],
        recentlyWatchedIds: [
          program.id,
          ...prev.recentlyWatchedIds.filter((id) => id !== program.id),
        ].slice(0, 12),
      }));
      setActiveAfterDarkPlayback({ program, startBeatIndex });
    },
    [updateAfterDarkState]
  );

  const handleSaveAfterDarkProgress = useCallback(
    (programId: string, beatIdx: number) => {
      updateAfterDarkState((prev) => ({
        ...prev,
        resumeBeatByProgramId: {
          ...prev.resumeBeatByProgramId,
          [programId]: beatIdx,
        },
      }));
    },
    [updateAfterDarkState]
  );

  const handleCompleteAfterDarkProgram = useCallback(
    (programId: string) => {
      updateAfterDarkState((prev) => {
        const nextResume = { ...prev.resumeBeatByProgramId };
        delete nextResume[programId];
        return {
          ...prev,
          watchedProgramIds: prev.watchedProgramIds.includes(programId)
            ? prev.watchedProgramIds
            : [...prev.watchedProgramIds, programId],
          seenProgramIds: prev.seenProgramIds.includes(programId)
            ? prev.seenProgramIds
            : [...prev.seenProgramIds, programId],
          resumeBeatByProgramId: nextResume,
        };
      });
    },
    [updateAfterDarkState]
  );

  const handleRecordAfterDarkChoice = useCallback(
    (programId: string, optionId: string) => {
      updateAfterDarkState((prev) => ({
        ...prev,
        viewerChoiceByProgramId: {
          ...prev.viewerChoiceByProgramId,
          [programId]: optionId,
        },
      }));
    },
    [updateAfterDarkState]
  );

  const handleDismissAfterDarkNotifications = useCallback(
    (programIds: string[]) => {
      updateAfterDarkState((prev) => ({
        ...prev,
        seenProgramIds: Array.from(new Set([...prev.seenProgramIds, ...programIds])),
      }));
    },
    [updateAfterDarkState]
  );

  const nextAvailableAfterDarkProgram = useMemo(() => {
    if (!activeAfterDarkPlayback) return null;
    const current = activeAfterDarkPlayback.program;
    const sameCategory = BADDIES_AFTER_DARK_PROGRAMS.filter(
      (p) =>
        p.categoryId === current.categoryId &&
        p.unlockEpisodeId <= maxUnlockedEpisodeForComms
    );
    const idx = sameCategory.findIndex((p) => p.id === current.id);
    if (idx >= 0 && idx + 1 < sameCategory.length) {
      return sameCategory[idx + 1];
    }
    return (
      BADDIES_AFTER_DARK_PROGRAMS.find(
        (p) =>
          p.id !== current.id &&
          p.unlockEpisodeId <= maxUnlockedEpisodeForComms &&
          !afterDarkState.watchedProgramIds.includes(p.id)
      ) || null
    );
  }, [activeAfterDarkPlayback, maxUnlockedEpisodeForComms, afterDarkState.watchedProgramIds]);

  const applyVerifiedStripePurchase = useCallback(
    (
      sessionId: string,
      prod: {
        id: string;
        name: string;
        grantsAdFree?: boolean;
        grantsFullGame?: boolean;
        grantsVip?: boolean;
        grantsWardrobePass?: boolean;
        grantsBehindTheScenes?: boolean;
      }
    ) => {
      const unlocksAds = Boolean(prod.grantsAdFree || prod.grantsFullGame || prod.grantsVip);
      const unlocksFull = Boolean(prod.grantsFullGame || prod.grantsVip);
      const unlocksBehindTheScenes = Boolean(
        prod.grantsBehindTheScenes || prod.id === 'b2b_behind_the_scenes'
      );

      setStripeEntitlements((prev) => {
        if (prev.claimedSessionIds.includes(sessionId)) return prev;
        return {
          isVip: prev.isVip || unlocksFull,
          hasWardrobePass: prev.hasWardrobePass || Boolean(prod.grantsWardrobePass || unlocksFull),
          isAdFree: Boolean(prev.isAdFree || unlocksAds),
          hasFullGame: Boolean(prev.hasFullGame || unlocksFull),
          hasBehindTheScenes: Boolean(prev.hasBehindTheScenes || unlocksBehindTheScenes),
          ownedProductIds: prev.ownedProductIds.includes(prod.id)
            ? prev.ownedProductIds
            : [...prev.ownedProductIds, prod.id],
          claimedSessionIds: [...prev.claimedSessionIds, sessionId],
        };
      });

      if (unlocksAds) {
        setAdFreeUnlocked(true);
      }
      if (unlocksFull) {
        setHasVipPass(true);
        setHasFranchisePass(true);
      }

      audioEngine.playCashChime();
      setNetworkNotice(
        unlocksBehindTheScenes
          ? `Stripe Payment Verified! ${prod.name} unlocked — All 10 Documentary Categories, 23 Scenes & 56 Cast Dossiers are now open!`
          : unlocksFull
            ? `Stripe Payment Verified! ${prod.name} active — All 25 Seasons & 300 Episodes unlocked!`
            : `Stripe Payment Verified! ${prod.name} is now active.`
      );
    },
    []
  );

  // Keep Stripe entitlements synced across browser tabs (e.g., when checkout completes in a new tab)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'bgm_stripe_entitlements_v1' || !e.newValue) return;
      try {
        const unsealed = unsealSaveString('bgm_stripe_entitlements_v1', e.newValue);
        if (!unsealed) return;
        const parsed = JSON.parse(unsealed);
        const synced: StripeEntitlementsState = {
          isVip: Boolean(parsed.isVip),
          hasWardrobePass: Boolean(parsed.hasWardrobePass),
          isAdFree: Boolean(parsed.isAdFree || parsed.isVip || parsed.hasFullGame),
          hasFullGame: Boolean(parsed.hasFullGame || parsed.isVip),
          hasBehindTheScenes: Boolean(
            parsed.hasBehindTheScenes ||
              (Array.isArray(parsed.ownedProductIds) &&
                parsed.ownedProductIds.includes('b2b_behind_the_scenes'))
          ),
          ownedProductIds: Array.isArray(parsed.ownedProductIds) ? parsed.ownedProductIds : [],
          claimedSessionIds: Array.isArray(parsed.claimedSessionIds) ? parsed.claimedSessionIds : [],
        };
        setStripeEntitlements(synced);
        if (synced.isAdFree) setAdFreeUnlocked(true);
        if (synced.hasFullGame || synced.isVip) {
          setHasVipPass(true);
          setHasFranchisePass(true);
        }
      } catch {
        // ignore storage parse error
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Handle direct payment return unlocks (?unlocked=full or ?unlocked=bts) and legacy Stripe return params
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const unlockedParam = (params.get('unlocked') || '').trim().toLowerCase();

    if (unlockedParam === 'full') {
      try {
        localStorage.setItem('b2b_unlocked_full', 'true');
      } catch {
        // ignore storage errors
      }
      applyVerifiedStripePurchase('url_unlock_full', {
        id: 'b2b_full_game_no_ads',
        name: 'Full Game Unlock',
        grantsAdFree: true,
        grantsFullGame: true,
        grantsVip: true,
        grantsWardrobePass: true,
        grantsBehindTheScenes: false,
      });
      params.delete('unlocked');
      const remainingQuery = params.toString();
      window.history.replaceState(
        {},
        '',
        remainingQuery ? `${window.location.pathname}?${remainingQuery}` : window.location.pathname
      );
      return;
    }

    if (unlockedParam === 'bts') {
      try {
        localStorage.setItem('b2b_unlocked_bts', 'true');
      } catch {
        // ignore storage errors
      }
      applyVerifiedStripePurchase('url_unlock_bts', {
        id: 'b2b_behind_the_scenes',
        name: 'Behind The Scenes: The Untold Stories',
        grantsAdFree: true,
        grantsFullGame: false,
        grantsVip: false,
        grantsWardrobePass: false,
        grantsBehindTheScenes: true,
      });
      params.delete('unlocked');
      const remainingQuery = params.toString();
      window.history.replaceState(
        {},
        '',
        remainingQuery ? `${window.location.pathname}?${remainingQuery}` : window.location.pathname
      );
      return;
    }

    const status = params.get('stripe_status');
    const sessionId = params.get('session_id');

    if (status === 'cancelled') {
      setNetworkNotice('Stripe checkout was cancelled. Your save data is unchanged.');
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    if (status !== 'success' || !sessionId) return;
    if (stripeEntitlements.claimedSessionIds.includes(sessionId)) {
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    let active = true;
    fetch(`/api/stripe/verify-session?session_id=${encodeURIComponent(sessionId)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!active) return;
        if (res.ok && data?.verified && data.product) {
          applyVerifiedStripePurchase(sessionId, data.product);
          window.history.replaceState({}, '', window.location.pathname);
          return;
        }
        if (res.status === 400 || res.status === 404) {
          setNetworkNotice(data?.error || 'Stripe checkout session could not be found.');
          window.history.replaceState({}, '', window.location.pathname);
          return;
        }
        setNetworkNotice(
          data?.error || 'Could not verify Stripe receipt right now. Refresh to retry.'
        );
      })
      .catch(() => {
        if (active) {
          setNetworkNotice('Could not verify Stripe receipt right now. Refresh to retry.');
        }
      });

    return () => {
      active = false;
    };
  }, [applyVerifiedStripePurchase, stripeEntitlements.claimedSessionIds]);

  // Persisted Audio Preferences (Music & SFX)
  const [initialAudioPrefs] = useState(() => {
    try {
      const raw = localStorage.getItem('bgm_audio_prefs_v1');
      if (raw) {
        const p = JSON.parse(raw);
        return {
          musicSfxEnabled: typeof p.musicSfxEnabled === 'boolean' ? p.musicSfxEnabled : true,
          sfxVolumeVal:
            typeof p.sfxVolumeVal === 'number' && Number.isFinite(p.sfxVolumeVal)
              ? Math.max(0, Math.min(1, p.sfxVolumeVal))
              : 0.85,
          bgmVolumeVal:
            typeof p.bgmVolumeVal === 'number' && Number.isFinite(p.bgmVolumeVal)
              ? Math.max(0, Math.min(0.4, p.bgmVolumeVal))
              : 0.12,
        };
      }
    } catch {
      // ignore storage errors
    }
    return {
      musicSfxEnabled: true,
      sfxVolumeVal: 0.85,
      bgmVolumeVal: 0.12,
    };
  });
  const [musicSfxEnabled, setMusicSfxEnabled] = useState<boolean>(initialAudioPrefs.musicSfxEnabled);
  const [sfxVolumeVal, setSfxVolumeVal] = useState<number>(initialAudioPrefs.sfxVolumeVal);
  const [bgmVolumeVal, setBgmVolumeVal] = useState<number>(initialAudioPrefs.bgmVolumeVal);

  useEffect(() => {
    try {
      if (fightHistory.length > 0) {
        writeProtectedStorage('bgm_fight_history_v1', JSON.stringify(fightHistory));
      } else {
        localStorage.removeItem('bgm_fight_history_v1');
      }
    } catch {
      // ignore
    }
  }, [fightHistory]);

  // Official Expansion: Baddies to Boardrooms Social Network (Add-only, Storyline-Synced State)
  const [showSocialNetwork, setShowSocialNetwork] = useState<boolean>(false);

  // Mansion Tea Interactive Smartphone & Live Call Overlay (100% Local State + Web Audio SFX)
  const [mansionTeaState, setMansionTeaState] = useState<MansionTeaState>(() =>
    loadMansionTeaState()
  );
  const [showMansionTeaPhone, setShowMansionTeaPhone] = useState<boolean>(false);
  const [mansionTeaTab, setMansionTeaTab] = useState<MansionTeaTab>('feed');
  const [mansionTeaThreadId, setMansionTeaThreadId] = useState<string | null>(null);
  const [activeMansionTeaBanner, setActiveMansionTeaBanner] =
    useState<MansionTeaBanner | null>(null);
  const [activeMansionTeaCall, setActiveMansionTeaCall] =
    useState<MansionTeaCallEvent | null>(null);
  const mansionTeaCallTimerRef = useRef<number | null>(null);
  const mansionTeaBannerTimerRef = useRef<number | null>(null);
  const mansionTeaIntroNotifiedRef = useRef<boolean>(false);
  const mansionTeaStateRef = useRef<MansionTeaState>(mansionTeaState);

  useEffect(() => {
    mansionTeaStateRef.current = mansionTeaState;
    saveMansionTeaState(mansionTeaState);
  }, [mansionTeaState]);

  useEffect(() => {
    return () => {
      if (mansionTeaCallTimerRef.current !== null) {
        window.clearTimeout(mansionTeaCallTimerRef.current);
      }
      if (mansionTeaBannerTimerRef.current !== null) {
        window.clearTimeout(mansionTeaBannerTimerRef.current);
      }
    };
  }, []);

  const mansionTeaUnreadCount = useMemo(
    () => getUnreadMansionTeaCount(mansionTeaState),
    [mansionTeaState]
  );

  const handleApplyMansionTeaImpact = useCallback(
    (impact: MansionTeaImpactPayload) => {
      if (impact.characterChanges && impact.characterChanges.length > 0) {
        setRelationships((prev) => {
          const next = { ...prev };
          impact.characterChanges.forEach((change) => {
            const cid = change.characterId;
            const current = next[cid];
            if (!current) return;
            next[cid] = {
              ...current,
              friendship: Math.min(
                100,
                Math.max(0, current.friendship + (change.friendshipDelta || 0))
              ),
              rivalry: Math.min(
                100,
                Math.max(0, current.rivalry + (change.rivalryDelta || 0))
              ),
            };
          });
          return next;
        });
      }

      if (impact.cloutDelta) {
        setPopularityMeter((p) =>
          Math.min(100, Math.max(0, p + (impact.cloutDelta || 0)))
        );
      }
      if (impact.dramaDelta) {
        setDramaMeter((d) =>
          Math.min(100, Math.max(0, d + (impact.dramaDelta || 0)))
        );
      }
      if (impact.influenceDelta || impact.reputationDelta) {
        const repShift = (impact.influenceDelta || 0) + (impact.reputationDelta || 0);
        setInfluenceMeter((inf) => Math.min(100, Math.max(0, inf + repShift)));
      }
      if (impact.cashDelta) {
        setCash((c) => Math.max(0, Math.round(c + impact.cashDelta!)));
      }
      if (impact.memoryEntry) {
        setMemoryLog((prev) => [impact.memoryEntry!, ...prev.slice(0, 29)]);
      }
      if (impact.nextSceneNote) {
        setMansionTeaState((prev) => {
          const nextImpactEntry = {
            id: `nsi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            ...impact.nextSceneNote!,
          };
          return {
            ...prev,
            nextSceneImpacts: [nextImpactEntry, ...prev.nextSceneImpacts.slice(0, 14)],
          };
        });
      }
    },
    []
  );

  const showMansionTeaLiveBanner = useCallback((banner: MansionTeaBanner) => {
    setActiveMansionTeaBanner(banner);
    soundEngine.playPhoneVibrate(0.85);
    soundEngine.playTextNotification(0.9);
    if (mansionTeaBannerTimerRef.current !== null) {
      window.clearTimeout(mansionTeaBannerTimerRef.current);
    }
    mansionTeaBannerTimerRef.current = window.setTimeout(() => {
      setActiveMansionTeaBanner((curr) => (curr?.id === banner.id ? null : curr));
      mansionTeaBannerTimerRef.current = null;
    }, 9000);
  }, []);

  const triggerMansionTeaBeat = useCallback(
    (episode: EpisodeData, stageIndex: 1 | 2 | 3, branch: EpisodeChoiceBranch) => {
      const { nextState, banner, incomingCall } = triggerMansionTeaForEpisodeEvent({
        state: mansionTeaStateRef.current,
        episode,
        stageIndex,
        branch,
        relationships,
      });
      if (nextState !== mansionTeaStateRef.current) {
        mansionTeaStateRef.current = nextState;
        setMansionTeaState(nextState);
        saveMansionTeaState(nextState);
      }
      if (banner) {
        showMansionTeaLiveBanner(banner);
      }
      if (incomingCall) {
        if (mansionTeaCallTimerRef.current !== null) {
          window.clearTimeout(mansionTeaCallTimerRef.current);
        }
        const delayMs = stageIndex === 3 ? 1650 : 1150;
        mansionTeaCallTimerRef.current = window.setTimeout(() => {
          mansionTeaCallTimerRef.current = null;
          setActiveMansionTeaCall((curr) => curr || incomingCall);
        }, delayMs);
      }
    },
    [relationships, showMansionTeaLiveBanner]
  );

  // Exclusive Expansion: Behind The Scenes — The Untold Stories (Add-only, Isolated Persistent State)
  const [showBehindTheScenes, setShowBehindTheScenes] = useState<boolean>(false);
  const [btsProgress, setBtsProgress] = useState<BtsProgressState>(() => loadBtsProgress());
  const handleUpdateBtsProgress = useCallback((next: BtsProgressState) => {
    setBtsProgress(next);
    saveBtsProgress(next);
  }, []);

  // Hidden Pre-Publish Developer QA Runner (only activated via ?qa=true or triple-clicking B2B.TV logo)
  const [showQARunner, setShowQARunner] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      return new URLSearchParams(window.location.search).get('qa') === 'true';
    } catch {
      return false;
    }
  });
  const logoClickTimestampsRef = useRef<number[]>([]);
  const qaSavedViewRef = useRef<{
    showHomeScreen: boolean;
    showHomeMenu: boolean;
    feedFilter: FeedFilter;
    showSocialFeed: boolean;
    showSocialNetwork: boolean;
  } | null>(null);
  const [socialNetworkState, setSocialNetworkState] = useState<BadgirlsSocialNetworkState>(() =>
    loadAndSyncSocialNetworkState({
      activeSeason: initSnap.activeSeason,
      completedEpisodeIds: initSnap.completedEpisodes,
      lastPlayedEpisodeId: initSnap.continuityDb.lastPlayedEpisodeId,
      continuityDb: initSnap.continuityDb,
      fightHistory,
    })
  );

  const socialNetworkUnreadCount = useMemo(
    () =>
      socialNetworkState.notifications.filter((n) => !n.read).length +
      socialNetworkState.dmThreads.reduce((sum, t) => sum + t.unreadCount, 0),
    [socialNetworkState.notifications, socialNetworkState.dmThreads]
  );

  useEffect(() => {
    setSocialNetworkState(() =>
      loadAndSyncSocialNetworkState({
        activeSeason,
        completedEpisodeIds: completedEpisodes,
        lastPlayedEpisodeId: continuityDb.lastPlayedEpisodeId,
        continuityDb,
        fightHistory,
      })
    );
  }, [activeSeason, completedEpisodes, continuityDb, fightHistory]);

  const handleUpdateSocialNetworkState = useCallback((next: BadgirlsSocialNetworkState) => {
    saveSocialNetworkState(next);
    setSocialNetworkState(next);
  }, []);

  const handleApplySocialRelationshipDelta = useCallback(
    (charId: CharacterId, delta: RelationshipImpactDelta, summaryReason?: string) => {
      setRelationships((prev) => {
        const cur = prev[charId];
        if (!cur) return prev;
        const clamp = (val: number) => Math.min(100, Math.max(0, val));
        return {
          ...prev,
          [charId]: {
            ...cur,
            friendship:
              delta.friendship !== undefined
                ? clamp(cur.friendship + delta.friendship)
                : cur.friendship,
            trust:
              delta.trust !== undefined
                ? clamp((cur.trust ?? 50) + delta.trust)
                : cur.trust,
            rivalry:
              delta.rivalry !== undefined
                ? clamp(cur.rivalry + delta.rivalry)
                : cur.rivalry,
            loyalty:
              delta.loyalty !== undefined
                ? clamp((cur.loyalty ?? 50) + delta.loyalty)
                : cur.loyalty,
            jealousy:
              delta.jealousy !== undefined
                ? clamp((cur.jealousy ?? 15) + delta.jealousy)
                : cur.jealousy,
            reputationScore:
              delta.reputation !== undefined
                ? clamp((cur.reputationScore ?? 50) + delta.reputation)
                : cur.reputationScore,
            inAlliance:
              delta.inAlliance !== undefined ? delta.inAlliance : cur.inAlliance,
          },
        };
      });
      if (summaryReason) {
        setMemoryLog((prev) => [`Social Network: ${summaryReason}`, ...prev.slice(0, 29)]);
      }
    },
    []
  );

  const handleAdjustSocialShowMetrics = useCallback(
    (deltas: { drama?: number; popularity?: number; cash?: number }) => {
      if (deltas.drama) {
        setDramaMeter((d) => Math.min(100, Math.max(0, d + deltas.drama!)));
      }
      if (deltas.popularity) {
        setPopularityMeter((p) => Math.min(100, Math.max(0, p + deltas.popularity!)));
      }
      if (deltas.cash) {
        setCash((c) => Math.max(0, c + deltas.cash!));
      }
    },
    []
  );

  // Real-time Lip-Sync & Live Cast Reaction State
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState<boolean>(() => backgroundMusicEngine.isMuted());

  useEffect(() => {
    return backgroundMusicEngine.subscribeMute((nextMuted) => {
      setMusicMuted(nextMuted);
    });
  }, []);

  const handleToggleBackgroundMusic = useCallback(() => {
    const nextMuted = backgroundMusicEngine.toggleMute();
    setMusicMuted(nextMuted);
  }, []);

  // Sync Music/SFX levels with audioEngine and persist
  useEffect(() => {
    audioEngine.updateSettings({
      isMuted,
      musicVolume: musicSfxEnabled ? bgmVolumeVal : 0,
      sfxVolume: musicSfxEnabled ? sfxVolumeVal : 0,
    });
    try {
      localStorage.setItem(
        'bgm_audio_prefs_v1',
        JSON.stringify({
          musicSfxEnabled,
          bgmVolumeVal,
          sfxVolumeVal,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [isMuted, musicSfxEnabled, bgmVolumeVal, sfxVolumeVal]);

  const [mouthLevel, setMouthLevel] = useState(0);
  const [mouthViseme, setMouthViseme] = useState<MouthViseme>('rest');
  const speakingSpeakerId: CharacterId | null = null;
  const [liveReactionOverride, setLiveReactionOverride] = useState<{
    speakerId: CharacterId;
    text: string;
    contextLabel: string;
  } | null>(null);
  const [reelReplayTokens, setReelReplayTokens] = useState<Record<string, number>>({});

  // Active 5-Min Fight / 10-Min Tactical Plot Timer
  const [timedEvent, setTimedEvent] = useState<ActiveTimedEvent | null>(null);
  const [remainingEventSec, setRemainingEventSec] = useState<number>(0);

  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const episodeStripRef = useRef<HTMLDivElement | null>(null);
  const reactionClearTimerRef = useRef<number | null>(null);
  const programmaticScrollUntilRef = useRef<number>(0);
  const activeSeasonRef = useRef<number>(activeSeason);
  const activeReelIndexRef = useRef<number>(activeReelIndex);
  const feedFilterRef = useRef<FeedFilter>(feedFilter);
  const seasonCastingLedgerRef =
    useRef<Record<number, SeasonCastingRecord>>(seasonCastingLedger);
  const seasonNewGirlChoicesRef =
    useRef<Record<number, CharacterId>>(seasonNewGirlChoices);
  const lockedNewGirlSeasonsRef =
    useRef<Record<number, boolean>>(lockedNewGirlSeasons);
  const seasonNewGirlEntrancePlayedRef =
    useRef<Record<number, boolean>>(seasonNewGirlEntrancePlayed);
  const dismissedNewGirlPromptSeasonsRef = useRef<Set<number>>(new Set());
  const triggerMansionEntranceRef = useRef<
    (
      charId?: CharacterId,
      isMidSeason?: boolean,
      replacingCharId?: CharacterId,
      targetSeasonNumber?: number
    ) => void
  >(() => {});
  const completedEpisodesRef = useRef<number[]>(completedEpisodes);
  const showHomeScreenRef = useRef<boolean>(showHomeScreen);
  const isFeedObscuredRef = useRef<boolean>(false);
  const pendingEpisodeEliminationRef = useRef<PendingReplacementTrigger | null>(null);
  activeSeasonRef.current = activeSeason;
  activeReelIndexRef.current = activeReelIndex;
  feedFilterRef.current = feedFilter;
  seasonCastingLedgerRef.current = seasonCastingLedger;
  seasonNewGirlChoicesRef.current = seasonNewGirlChoices;
  lockedNewGirlSeasonsRef.current = lockedNewGirlSeasons;
  seasonNewGirlEntrancePlayedRef.current = seasonNewGirlEntrancePlayed;
  completedEpisodesRef.current = completedEpisodes;
  showHomeScreenRef.current = showHomeScreen;

  const hasLockedNewGirlForSeason = useCallback((seasonNum: number): boolean => {
    const hasLockedNewGirl =
      Boolean(lockedNewGirlSeasonsRef.current[seasonNum]) &&
      Boolean(seasonNewGirlChoicesRef.current[seasonNum]);
    const hasConfirmedCast = Boolean(
      seasonCastingLedgerRef.current[seasonNum]?.castConfirmed
    );
    return hasLockedNewGirl || hasConfirmedCast;
  }, []);

  const getSavedNewGirlForSeason = useCallback(
    (seasonNum: number): CharacterId | undefined => {
      const directChoice = seasonNewGirlChoicesRef.current[seasonNum];
      if (directChoice) return directChoice;
      const castRec = seasonCastingLedgerRef.current[seasonNum];
      if (castRec?.castConfirmed && castRec.selectedCastIds?.length > 0) {
        const ep1Default = getEpisodesBySeason(seasonNum)[0]?.activeCharacters || [];
        return (
          castRec.selectedCastIds.find(
            (id) =>
              id.startsWith('newgirl_') ||
              id.startsWith('custom_') ||
              id.startsWith('audition_') ||
              Boolean(CAST_ROSTER[id]?.isCustomCreated) ||
              Boolean(CAST_ROSTER[id]?.isAuditionChallenger)
          ) ||
          castRec.selectedCastIds.find((id) => !ep1Default.includes(id)) ||
          castRec.selectedCastIds[0]
        );
      }
      return undefined;
    },
    []
  );

  const markSeasonEntrancePlayed = useCallback((seasonNum: number) => {
    if (seasonNewGirlEntrancePlayedRef.current[seasonNum]) return;
    const nextMap = {
      ...seasonNewGirlEntrancePlayedRef.current,
      [seasonNum]: true,
    };
    seasonNewGirlEntrancePlayedRef.current = nextMap;
    setSeasonNewGirlEntrancePlayed(nextMap);
  }, []);
  const isAnyOverlayOpen = Boolean(
    showHomeScreen ||
      showHomeMenu ||
      hubDrawerTab ||
      showPlayerChatModal ||
      showSocialFeed ||
      showSocialNetwork ||
      showMansionTeaPhone ||
      Boolean(activeMansionTeaCall) ||
      elimConfModalTab ||
      playingCustomConfession ||
      auditionsModalState ||
      pendingReplacement ||
      activeCinematicFight ||
      activeHouseEntrance ||
      showTutorial ||
      showAudioControls ||
      showHelpCenter ||
      Boolean(legalModalTab) ||
      showShareModal ||
      poetsCornerState.open ||
      comedyStageState.open ||
      activeNewGirlModalSeason !== null ||
      showStripeStore ||
      showBehindTheScenes ||
      needsLegalGate ||
      showLegalAgreementViewer ||
      activeCutsceneModal.open ||
      showAfterDarkHub ||
      Boolean(activeAfterDarkPlayback)
  );
  isFeedObscuredRef.current = isAnyOverlayOpen;

  const activeSeasonMeta = useMemo(
    () =>
      SEASONS_CATALOG.find((s) => s.seasonNumber === activeSeason) || SEASONS_CATALOG[0],
    [activeSeason]
  );

  const activeSeasonEpisodes = useMemo(() => {
    const castRecord = seasonCastingLedger[activeSeason];
    const replacementsForSeason = seasonReplacements[activeSeason];
    const selectedNewGirlId = seasonNewGirlChoices[activeSeason];
    return getEpisodesBySeason(activeSeason).map((ep) =>
      adaptEpisodeForCastingAndReplacements(
        ep,
        castRecord,
        replacementsForSeason,
        selectedNewGirlId,
        eliminatedCastIds,
        continuityDb.seasonEliminations,
        continuityDb.seasonReturns,
        relationships
      )
    );
  }, [
    activeSeason,
    seasonCastingLedger,
    seasonReplacements,
    seasonNewGirlChoices,
    eliminatedCastIds,
    continuityDb.seasonEliminations,
    continuityDb.seasonReturns,
    relationships,
  ]);

  const activeSeasonWatchedCount = useMemo(
    () => activeSeasonEpisodes.filter((ep) => completedEpisodes.includes(ep.id)).length,
    [activeSeasonEpisodes, completedEpisodes]
  );

  const isActiveSeasonFullyWatched = activeSeasonWatchedCount >= 12;

  // Build Interleaved Vertical TikTok Reel Feed for the Active Season (12 Season Episodes + 13 Living World Showdowns)
  const allReels: ReelFeedItem[] = useMemo(() => {
    const seasonEpisodes = activeSeasonEpisodes;
    const interleaved: ReelFeedItem[] = [];
    const maxLen = Math.max(seasonEpisodes.length, VENUE_ORDER.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < seasonEpisodes.length) {
        const ep = seasonEpisodes[i];
        interleaved.push({
          id: `ep_${ep.id}`,
          mode: 'episode',
          venueId: ep.venueId,
          episode: ep,
        });
      }
      if (i < VENUE_ORDER.length) {
        const vid = VENUE_ORDER[i];
        const scene = VENUE_ACTION_SCENES[vid];
        if (scene) {
          interleaved.push({
            id: `showdown_${activeSeason}_${vid}`,
            mode: 'showdown',
            venueId: vid,
            venueScene: scene,
          });
        }
      }
    }

    if (feedFilter === 'episodes') {
      return interleaved.filter((r) => r.mode === 'episode');
    }
    if (feedFilter === 'showdowns') {
      return interleaved.filter((r) => r.mode === 'showdown');
    }
    return interleaved;
  }, [activeSeason, activeSeasonEpisodes, feedFilter]);

  const allReelsRef = useRef<ReelFeedItem[]>(allReels);
  allReelsRef.current = allReels;

  // Set initial navigation state to the true next uncompleted episode across all seasons (never defaulting to S01E01) and clean canonical graduations on mount
  useEffect(() => {
    const elSeasons = continuityDb.seasonEliminations || {};
    setEliminatedCastIds((prev) =>
      prev
        .map((c) => normalizeCharIdForLoad(String(c)))
        .filter((cid) => {
          if (!CAST_ROSTER[cid]) return false;
          const canonGrad = CANONICAL_GRADUATION_SEASONS[cid];
          if (canonGrad !== undefined) {
            const explicitlyElimBeforeGrad = Object.entries(elSeasons).some(
              ([sk, arr]) => Number(sk) < canonGrad && Array.isArray(arr) && arr.includes(cid)
            );
            if (!explicitlyElimBeforeGrad) return false;
          }
          return true;
        })
    );

    const hasRestoredProgress =
      initSnap.hasExistingLocalSave ||
      completedEpisodes.length > 0 ||
      continuityDb.lastPlayedEpisodeId > 0 ||
      activeSeason > 1 ||
      activeReelIndex > 0;

    if (!hasRestoredProgress) {
      return;
    }

    const nextEpisode = getLatestNonCompletedEpisode(completedEpisodes, {
      preferredSeason: activeSeason,
      lastPlayedEpisodeId: continuityDb.lastPlayedEpisodeId,
    });

    const targetSeason = nextEpisode.season;
    const expectedEpReelIdx = Math.max(0, nextEpisode.episodeInSeason - 1);

    let targetReelIdx = activeReelIndex;
    if (targetSeason !== activeSeason) {
      setActiveSeason(targetSeason);
      targetReelIdx = expectedEpReelIdx;
      setActiveReelIndex(targetReelIdx);
    } else if (
      feedFilter !== 'showdowns' &&
      activeReelIndex === 0 &&
      nextEpisode.episodeInSeason > 1
    ) {
      targetReelIdx = expectedEpReelIdx;
      setActiveReelIndex(targetReelIdx);
    }

    if (continuityDb.lastPlayedEpisodeId !== nextEpisode.id) {
      setContinuityDb((prev) => ({
        ...prev,
        lastPlayedEpisodeId: nextEpisode.id,
      }));
    }

    if (targetSeason > 1 || targetReelIdx > 0) {
      programmaticScrollUntilRef.current = Date.now() + 1000;
      const alignMount = () => {
        const root = feedContainerRef.current;
        const el = root?.querySelector<HTMLElement>(`[data-reel-index="${targetReelIdx}"]`);
        if (root && el) {
          root.style.scrollBehavior = 'auto';
          root.scrollTop = el.offsetTop;
          el.scrollIntoView({ behavior: 'auto', block: 'start' });
          root.style.scrollBehavior = '';
        }
      };
      window.requestAnimationFrame(alignMount);
      window.setTimeout(alignMount, 80);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global Season Wardrobe & Graduation Sync: automatically swap outfits & canonical homeStatus when activeSeason changes
  const prevSyncedSeasonRef = useRef<number>(initSnap.activeSeason);
  useEffect(() => {
    if (prevSyncedSeasonRef.current === activeSeason) return;
    prevSyncedSeasonRef.current = activeSeason;
    setRelationships((prev) => {
      const next = { ...prev };
      let changed = false;
      (Object.keys(next) as CharacterId[]).forEach((cid) => {
        const rel = next[cid];
        if (!rel) return;
        const seasonFitId = getSeasonOutfitId(activeSeason, cid);
        const canonGrad = CANONICAL_GRADUATION_SEASONS[cid];
        const returnedInThisSeason =
          CANONICAL_RETURN_SEASONS[cid]?.includes(activeSeason) ||
          Object.entries(continuityDb.seasonReturns || {}).some(
            ([sk, arr]) => Number(sk) <= activeSeason && Array.isArray(arr) && arr.includes(cid)
          );

        let nextHomeStatus = rel.homeStatus || (rel.eliminated ? 'eliminated' : 'active');
        let nextLeftSeason = rel.leftSeason;
        let nextLeftReason = rel.leftReason;
        let nextCastState = rel.castState;

        if (!rel.eliminated && canonGrad !== undefined) {
          if (activeSeason > canonGrad && !returnedInThisSeason) {
            nextHomeStatus = 'went_home';
            nextLeftSeason = canonGrad;
            nextLeftReason = CANONICAL_GRADUATION_REASONS[cid];
            nextCastState = 'went_home';
          } else if (activeSeason <= canonGrad || returnedInThisSeason) {
            if (rel.homeStatus === 'went_home') {
              nextHomeStatus = 'active';
              nextCastState = 'active';
            }
          }
        }

        const keepPurchasedLuxury = isPurchasedLuxuryOutfitId(rel.activeOutfitId);
        const nextActiveOutfitId = keepPurchasedLuxury ? rel.activeOutfitId : seasonFitId;

        if (
          rel.activeOutfitId !== nextActiveOutfitId ||
          !rel.unlockedOutfits.includes(seasonFitId) ||
          nextHomeStatus !== rel.homeStatus ||
          nextLeftSeason !== rel.leftSeason ||
          nextCastState !== rel.castState
        ) {
          changed = true;
          next[cid] = {
            ...rel,
            homeStatus: nextHomeStatus,
            leftSeason: nextLeftSeason,
            leftReason: nextLeftReason,
            castState: nextCastState,
            activeOutfitId: nextActiveOutfitId,
            unlockedOutfits: rel.unlockedOutfits.includes(seasonFitId)
              ? rel.unlockedOutfits
              : [...rel.unlockedOutfits, seasonFitId],
          };
        }
      });
      return changed ? next : prev;
    });
  }, [activeSeason, continuityDb.seasonReturns]);

  const relationshipsRef = useRef(relationships);
  relationshipsRef.current = relationships;

  const hasStartedProgress = useMemo(() => {
    const hasBeatProgress = Object.values(storyProgression.state.byReelId).some(
      (rec) => rec.beatIndex > 0 || rec.completedInRun || rec.cutsceneCompletedIds.length > 0
    );
    return (
      completedEpisodes.length > 0 ||
      watchedShowdowns.length > 0 ||
      Object.keys(playerChoices).length > 0 ||
      cutsceneProgress.watchedIds.length > 0 ||
      continuityDb.lastPlayedEpisodeId > 0 ||
      activeSeason > 1 ||
      activeReelIndex > 0 ||
      hasBeatProgress
    );
  }, [
    activeReelIndex,
    activeSeason,
    completedEpisodes.length,
    continuityDb.lastPlayedEpisodeId,
    cutsceneProgress.watchedIds.length,
    playerChoices,
    storyProgression.state.byReelId,
    watchedShowdowns.length,
  ]);

  const shouldPersistLocalProgress =
    initSnap.hasExistingLocalSave ||
    hasStartedProgress ||
    !showHomeScreen ||
    cash > 0 ||
    dramaMeter > 0 ||
    popularityMeter > 0 ||
    influenceMeter > 0 ||
    shadeTokens > 0 ||
    teaTokens > 0 ||
    unlockedUpgrades.length > 0 ||
    userConfessions.length > 0 ||
    customCharacters.length > 0 ||
    Object.keys(seasonCastingLedger).length > 0 ||
    Object.keys(seasonNewGirlChoices).length > 0 ||
    dailyMissions.empirePoints > 0 ||
    dailyMissions.streakDays > 0 ||
    dailyMissions.choicesMadeToday > 0 ||
    dailyMissions.episodesCompletedToday > 0 ||
    hasSeasonPass ||
    hasCastingPass ||
    hasFranchisePass ||
    hasVipPass ||
    adFreeUnlocked;

  // Immediate compact checkpoint persistence (impossible to hit storage quota, survives sudden reloads)
  useEffect(() => {
    if (!shouldPersistLocalProgress) return;
    const saveCheckpoint = () => {
      try {
        const confirmedCastSeasons = Object.entries(seasonCastingLedger)
          .filter(([, rec]) => Boolean(rec?.castConfirmed))
          .map(([sKey]) => Number(sKey))
          .filter((n) => Number.isFinite(n));
        const checkpointPayload: CompactProgressCheckpoint = {
          activeSeason,
          activeReelIndex,
          feedFilter,
          completedEpisodes,
          watchedShowdowns,
          lastPlayedEpisodeId: continuityDb.lastPlayedEpisodeId || 0,
          unlockedSeasons,
          purchasedEpisodes,
          hasSeasonPass,
          hasCastingPass,
          hasFranchisePass,
          hasVipPass,
          adFreeUnlocked,
          cash: sanitizeCurrency(cash, 0),
          shadeTokens,
          teaTokens,
          seasonNewGirlChoices,
          lockedNewGirlSeasons,
          seasonNewGirlEntrancePlayed,
          confirmedCastSeasons,
          updatedAt: Date.now(),
        };
        writeProtectedStorage(PROGRESS_CHECKPOINT_KEY, JSON.stringify(checkpointPayload));
      } catch {
        // ignore storage errors
      }
    };
    saveCheckpoint();
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') saveCheckpoint();
    };
    window.addEventListener('pagehide', saveCheckpoint);
    window.addEventListener('beforeunload', saveCheckpoint);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('pagehide', saveCheckpoint);
      window.removeEventListener('beforeunload', saveCheckpoint);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [
    shouldPersistLocalProgress,
    activeSeason,
    activeReelIndex,
    feedFilter,
    completedEpisodes,
    watchedShowdowns,
    continuityDb.lastPlayedEpisodeId,
    unlockedSeasons,
    purchasedEpisodes,
    hasSeasonPass,
    hasCastingPass,
    hasFranchisePass,
    hasVipPass,
    adFreeUnlocked,
    cash,
    shadeTokens,
    teaTokens,
    seasonCastingLedger,
    seasonNewGirlChoices,
    lockedNewGirlSeasons,
    seasonNewGirlEntrancePlayed,
  ]);

  // Fast debounced full persistence (250ms) with quota-resilient compaction fallback
  useEffect(() => {
    if (!shouldPersistLocalProgress) return;
    const savePayload = () => {
      const updatedAt = Date.now();
      const basePayload = {
        updatedAt,
        feedFilter,
        cash,
        shadeTokens,
        teaTokens,
        dramaMeter,
        popularityMeter,
        influenceMeter,
        activeSeason,
        activeReelIndex,
        purchasedEpisodes,
        unlockedSeasons,
        hasSeasonPass,
        hasCastingPass,
        hasFranchisePass,
        hasVipPass,
        adFreeUnlocked,
        relationships,
        completedEpisodes,
        watchedShowdowns,
        playerChoices,
        continuityDb,
        memoryLog,
        unlockedUpgrades,
        missions,
        achievements,
        socialPosts,
        userConfessions,
        customCharacters,
        seasonCastingLedger,
        seasonReplacements,
        seasonNewGirlChoices,
        lockedNewGirlSeasons,
        seasonNewGirlEntrancePlayed,
        dailyMissions,
      };
      try {
        writeProtectedStorage(STORAGE_KEY, JSON.stringify(basePayload));
      } catch {
        // QuotaExceededError fallback: strip oversized inline media blobs & trim logs so progression always saves
        try {
          const compactPosts = socialPosts.slice(0, 24).map((p) => ({
            ...p,
            mediaUrl: p.mediaUrl?.startsWith('data:') ? '' : p.mediaUrl,
            authorAvatar: p.authorAvatar?.startsWith('data:') ? '' : p.authorAvatar,
          }));
          const compactConfessions = userConfessions.slice(0, 12).map((uc) => ({
            ...uc,
            customImageDataUrl:
              uc.customImageDataUrl && uc.customImageDataUrl.length > 4096
                ? undefined
                : uc.customImageDataUrl,
          }));
          const compactCustomChars = customCharacters.map((c) => ({
            ...c,
            portraitUrl:
              c.portraitUrl && c.portraitUrl.length > 8192 ? '' : c.portraitUrl,
          }));
          writeProtectedStorage(
            STORAGE_KEY,
            JSON.stringify({
              ...basePayload,
              continuityDb: {
                ...continuityDb,
                events: continuityDb.events.slice(0, 40),
              },
              memoryLog: memoryLog.slice(0, 18),
              socialPosts: compactPosts,
              userConfessions: compactConfessions,
              customCharacters: compactCustomChars,
            })
          );
        } catch {
          // Compact checkpoint key still preserves season/episode progress safely
        }
      }
    };
    const saveTimer = window.setTimeout(savePayload, 250);
    window.addEventListener('pagehide', savePayload);
    window.addEventListener('beforeunload', savePayload);
    return () => {
      window.clearTimeout(saveTimer);
      window.removeEventListener('pagehide', savePayload);
      window.removeEventListener('beforeunload', savePayload);
    };
  }, [
    feedFilter,
    cash,
    dramaMeter,
    popularityMeter,
    influenceMeter,
    activeSeason,
    activeReelIndex,
    purchasedEpisodes,
    unlockedSeasons,
    hasSeasonPass,
    hasCastingPass,
    hasFranchisePass,
    hasVipPass,
    adFreeUnlocked,
    shadeTokens,
    teaTokens,
    relationships,
    completedEpisodes,
    watchedShowdowns,
    playerChoices,
    continuityDb,
    memoryLog,
    unlockedUpgrades,
    missions,
    achievements,
    socialPosts,
    userConfessions,
    customCharacters,
    seasonCastingLedger,
    seasonReplacements,
    seasonNewGirlChoices,
    lockedNewGirlSeasons,
    seasonNewGirlEntrancePlayed,
    dailyMissions,
    shouldPersistLocalProgress,
  ]);

  // Pre-warm Web Audio API SFX & Cutscene AudioContext immediately on the very first tap
  // so Beat 0 has zero cold-start lag, while keeping background music gated until legal acceptance.
  const handleUnlockAudio = useCallback(() => {
    const running = audioEngine.unlockAudio();
    cutsceneMusicEngine.unlock();
    if (needsLegalGate) return;
    backgroundMusicEngine.unlock();
    if (running) {
      setAudioUnlocked(true);
    }
  }, [needsLegalGate]);

  // Switch location-based procedural background music automatically with a 1.5s crossfade on room changes
  const activeBackgroundVenueId = showHomeScreen
    ? VenueId.GRAND_FOYER
    : allReels[activeReelIndex]?.venueId || VenueId.GRAND_FOYER;

  useEffect(() => {
    backgroundMusicEngine.setVenue(activeBackgroundVenueId);
  }, [activeBackgroundVenueId]);

  // Auto-duck background music smoothly by 60% whenever a phone call or cutscene is active
  useEffect(() => {
    backgroundMusicEngine.setSustainedDuck('phone_call', Boolean(activeMansionTeaCall));
  }, [activeMansionTeaCall]);

  useEffect(() => {
    backgroundMusicEngine.setSustainedDuck('cutscene', Boolean(activeCutsceneModal.open));
  }, [activeCutsceneModal.open]);

  const handleRequestOpenBehindTheScenes = useCallback(() => {
    handleUnlockAudio();
    audioEngine.stopSpeech();
    if (!hasCompletedAllMainEpisodes) {
      setNetworkNotice(
        `Behind The Scenes: The Untold Stories is unavailable until you complete all 25 seasons and all ${TOTAL_FRANCHISE_EPISODES} episodes of Baddies to Boardrooms (${mainCompletedEpisodesCount}/${TOTAL_FRANCHISE_EPISODES} completed).`
      );
      return;
    }
    if (!hasBehindTheScenesAccess) {
      setNetworkNotice(
        'All 25 seasons completed! Unlock Behind The Scenes: The Untold Stories ($4.99 — All 10 Documentary Categories, 23 Scenes & 56 Cast Dossiers).'
      );
      setShowStripeStore(true);
      return;
    }
    setShowBehindTheScenes(true);
  }, [
    handleUnlockAudio,
    hasBehindTheScenesAccess,
    hasCompletedAllMainEpisodes,
    mainCompletedEpisodesCount,
  ]);

  useEffect(() => {
    return audioEngine.onAudioUnlocked((running) => {
      if (running && !needsLegalGate) {
        setAudioUnlocked(true);
      }
    });
  }, [needsLegalGate]);

  useEffect(() => {
    if (audioUnlocked && !needsLegalGate) return;
    const silentUnlock = () => handleUnlockAudio();
    window.addEventListener('pointerdown', silentUnlock, { passive: true });
    window.addEventListener('touchstart', silentUnlock, { passive: true });
    window.addEventListener('keydown', silentUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', silentUnlock);
      window.removeEventListener('touchstart', silentUnlock);
      window.removeEventListener('keydown', silentUnlock);
    };
  }, [audioUnlocked, handleUnlockAudio, needsLegalGate]);

  // Observe which vertical TikTok reel is snapped in view (ignored while Home Screen or modals obscure the feed)
  useEffect(() => {
    const root = feedContainerRef.current;
    if (!root) return;

    const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-reel-index]'));
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isFeedObscuredRef.current) return;
        if (Date.now() < programmaticScrollUntilRef.current) return;
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.52) {
            const idxAttr = (entry.target as HTMLElement).dataset.reelIndex;
            const idx = idxAttr ? parseInt(idxAttr, 10) : 0;
            const item = allReels[idx];
            setActiveReelIndex((prev) => {
              if (prev === idx) return prev;
              setLiveReactionOverride(null);
              if (item) {
                audioEngine.setVenueBpm(VENUES[item.venueId]?.bpm ?? 92);
              }
              return idx;
            });
            if (item?.episode?.id) {
              const epId = item.episode.id;
              setContinuityDb((prev) =>
                prev.lastPlayedEpisodeId === epId
                  ? prev
                  : { ...prev, lastPlayedEpisodeId: epId }
              );
            }
          }
        });
      },
      {
        root,
        threshold: [0.55],
      }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [allReels]);

  // Active timed event countdown
  useEffect(() => {
    if (!timedEvent) return;
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((timedEvent.endsAt - Date.now()) / 1000));
      setRemainingEventSec(left);
      if (left <= 0) {
        setCash((c) => c + timedEvent.bonusCash);
        setTimedEvent(null);
        audioEngine.playCashChime();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timedEvent]);

  const scrollToReel = useCallback(
    (targetIdx: number) => {
      handleUnlockAudio();
      const reelsNow = allReelsRef.current;
      const clamped = Math.max(0, Math.min(reelsNow.length - 1, targetIdx));
      const root = feedContainerRef.current;
      if (!root) return;

      // Hold programmatic scroll guard across the full snap animation so IntersectionObserver never bounces backward
      programmaticScrollUntilRef.current = Date.now() + 1000;
      audioEngine.stopSpeech();
      setLiveReactionOverride(null);
      setActiveReelIndex(clamped);
      const nextItem = reelsNow[clamped];
      if (nextItem) {
        audioEngine.setVenueBpm(VENUES[nextItem.venueId]?.bpm ?? 92);
      }

      const el = root.querySelector<HTMLElement>(`[data-reel-index="${clamped}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [handleUnlockAudio]
  );

  // Automatically scroll and play the exact next sequential episode (S01E01 -> S01E02 -> ... -> S01E12 -> S02E01 -> ... -> S20E12)
  const handleAdvanceToNextReel = useCallback(
    (completedEpisode?: EpisodeData) => {
      if (reactionClearTimerRef.current !== null) {
        window.clearTimeout(reactionClearTimerRef.current);
        reactionClearTimerRef.current = null;
      }
      setLiveReactionOverride(null);

      // Strict Episode-to-Episode chronological progression (Episodes 1..300)
      if (completedEpisode) {
        if (completedEpisode.id >= TOTAL_FRANCHISE_EPISODES) {
          return;
        }
        const nextEp = getEpisodeById(completedEpisode.id + 1);

        // First 2 Seasons (Seasons 1 & 2, Episodes 1–24) are free; Seasons 3–25 require the $9.99 Full Game unlock
        if (!checkEpisodeUnlockedLive(nextEp.id)) {
          audioEngine.stopSpeech();
          setNetworkNotice(
            'First 2 Seasons (Seasons 1 & 2) are free! Unlock the Full Game ($9.99) to continue into Season 3 and all 25 seasons.'
          );
          setShowStripeStore(true);
          return;
        }

          // Rolling over from Episode 12 into Episode 1 of the next Season (and next Generation at S8 / S15 / S21)
        if (nextEp.season !== activeSeasonRef.current) {
          const queuedElim = pendingEpisodeEliminationRef.current;
          pendingEpisodeEliminationRef.current = null;
          programmaticScrollUntilRef.current = Date.now() + 1100;
          audioEngine.stopSpeech();
          if (feedFilterRef.current === 'showdowns') {
            setFeedFilter('episodes');
          }
          setActiveSeason(nextEp.season);
          setActiveReelIndex(0);
          setContinuityDb((prev) => ({
            ...prev,
            lastPlayedEpisodeId: nextEp.id,
          }));
          audioEngine.setVenueBpm(VENUES[nextEp.venueId]?.bpm ?? 92);

          if (queuedElim) {
            setPendingReplacement(queuedElim);
          }

          // Skip duplicate selection screen if a New Girl is already selected/locked for the new season!
          if (!hasLockedNewGirlForSeason(nextEp.season)) {
            dismissedNewGirlPromptSeasonsRef.current.delete(nextEp.season);
            setAuditionsModalState(null);
            setActiveNewGirlModalSeason(nextEp.season);
          } else {
            setAuditionsModalState(null);
            setActiveNewGirlModalSeason(null);
            const savedNewGirlId = getSavedNewGirlForSeason(nextEp.season);
            if (
              savedNewGirlId &&
              !seasonNewGirlEntrancePlayedRef.current[nextEp.season]
            ) {
              triggerMansionEntranceRef.current(
                savedNewGirlId,
                false,
                undefined,
                nextEp.season
              );
            }
          }

          const alignSeasonStart = () => {
            const root = feedContainerRef.current;
            if (!root) return;
            root.scrollTo({ top: 0, behavior: 'auto' });
            const firstSlide = root.querySelector<HTMLElement>('[data-reel-index="0"]');
            if (firstSlide) {
              firstSlide.scrollIntoView({ behavior: 'auto', block: 'start' });
            }
          };
          window.requestAnimationFrame(alignSeasonStart);
          window.setTimeout(alignSeasonStart, 65);
          return;
        }

        // If an elimination occurred during the episode that just finished, open the Mid-Season Housemate Replacement modal right before the next episode plays!
        if (
          pendingEpisodeEliminationRef.current &&
          pendingEpisodeEliminationRef.current.seasonNumber === nextEp.season
        ) {
          const queuedElim = pendingEpisodeEliminationRef.current;
          pendingEpisodeEliminationRef.current = null;
          setPendingReplacement(queuedElim);
        }

        // Advancing within the same Season (e.g., E01 -> E02 -> ... -> E12)
        const reelsNow = allReelsRef.current;
        const exactNextIdx = reelsNow.findIndex((r) => r.episode?.id === nextEp.id);
        if (exactNextIdx >= 0) {
          scrollToReel(exactNextIdx);
          return;
        }

        // Fallback if user was on Showdowns tab: switch to Episodes and land on exact next episode
        const fallbackIdx = Math.max(0, nextEp.episodeInSeason - 1);
        programmaticScrollUntilRef.current = Date.now() + 1000;
        audioEngine.stopSpeech();
        setFeedFilter('episodes');
        setActiveReelIndex(fallbackIdx);
        audioEngine.setVenueBpm(VENUES[nextEp.venueId]?.bpm ?? 92);
        window.setTimeout(() => {
          const el = feedContainerRef.current?.querySelector<HTMLElement>(
            `[data-reel-index="${fallbackIdx}"]`
          );
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 50);
        return;
      }

      // Non-episode showdown reel progression
      const currIdx = activeReelIndexRef.current;
      const reelsNow = allReelsRef.current;
      if (currIdx < reelsNow.length - 1) {
        scrollToReel(currIdx + 1);
        return;
      }

      const activePos = ALL_SEASON_NUMBERS.indexOf(activeSeasonRef.current);
      if (activePos >= 0 && activePos < ALL_SEASON_NUMBERS.length - 1) {
        const nextSeason = ALL_SEASON_NUMBERS[activePos + 1];
        const firstEpOfNextSeason = getEpisodesBySeason(nextSeason)[0];
        if (firstEpOfNextSeason && !checkEpisodeUnlockedLive(firstEpOfNextSeason.id)) {
          audioEngine.stopSpeech();
          setNetworkNotice(
            'First 2 Seasons (Seasons 1 & 2) are free! Unlock the Full Game ($9.99) to access Seasons 3–25.'
          );
          setShowStripeStore(true);
          return;
        }
        programmaticScrollUntilRef.current = Date.now() + 1100;
        audioEngine.stopSpeech();
        setActiveSeason(nextSeason);
        setActiveReelIndex(0);
        if (!hasLockedNewGirlForSeason(nextSeason)) {
          dismissedNewGirlPromptSeasonsRef.current.delete(nextSeason);
          setAuditionsModalState(null);
          setActiveNewGirlModalSeason(nextSeason);
        } else {
          setAuditionsModalState(null);
          setActiveNewGirlModalSeason(null);
          const savedNewGirlId = getSavedNewGirlForSeason(nextSeason);
          if (
            savedNewGirlId &&
            !seasonNewGirlEntrancePlayedRef.current[nextSeason]
          ) {
            triggerMansionEntranceRef.current(
              savedNewGirlId,
              false,
              undefined,
              nextSeason
            );
          }
        }
        window.requestAnimationFrame(() => {
          feedContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
        });
      }
    },
    [
      checkEpisodeUnlockedLive,
      getSavedNewGirlForSeason,
      hasLockedNewGirlForSeason,
      scrollToReel,
    ]
  );
  handleAdvanceToNextReelRef.current = handleAdvanceToNextReel;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      if (
        hubDrawerTab ||
        showSocialFeed ||
        elimConfModalTab ||
        playingCustomConfession ||
        auditionsModalState ||
        pendingReplacement
      ) {
        return;
      }
      if (e.code === 'ArrowDown') {
        e.preventDefault();
        scrollToReel(activeReelIndex + 1);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        scrollToReel(activeReelIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeReelIndex,
    auditionsModalState,
    elimConfModalTab,
    hubDrawerTab,
    pendingReplacement,
    playingCustomConfession,
    scrollToReel,
    showSocialFeed,
  ]);

  const unlockAchievement = useCallback((achId: string) => {
    setAchievements((prev) =>
      prev.map((a) => {
        if (a.id === achId && !a.unlocked) {
          return { ...a, unlocked: true };
        }
        return a;
      })
    );
  }, []);

  const incrementMission = useCallback((missionId: string) => {
    setMissions((prev) =>
      prev.map((m) => {
        if (m.id !== missionId || m.completed) return m;
        const nextProg = Math.min(m.targetCount, m.progress + 1);
        return {
          ...m,
          progress: nextProg,
          completed: nextProg >= m.targetCount,
        };
      })
    );
  }, []);

  // Display a single contextual reaction card for a character (text-timed, zero TTS dependency)
  const triggerCharacterSituatedVoice = useCallback(
    (charId: CharacterId, situation: ReactiveSituation, contextLabel: string) => {
      if (isFeedObscuredRef.current || showHomeScreenRef.current) return;
      handleUnlockAudio();
      const member = CAST_ROSTER[charId];
      if (!member) return;
      const rel = relationships[charId];
      const line = pickContextualCharacterLine(
        charId,
        rel?.personalityId || member.personalityId || 'the_boss',
        situation
      );

      if (reactionClearTimerRef.current !== null) {
        window.clearTimeout(reactionClearTimerRef.current);
      }

      setLiveReactionOverride({
        speakerId: charId,
        text: line,
        contextLabel,
      });

      soundEngine.playDialogueAdvance();

      const words = line.trim().split(/\s+/).filter(Boolean).length;
      const displayDurationMs = Math.max(4200, Math.min(8500, 2600 + words * 320));
      reactionClearTimerRef.current = window.setTimeout(() => {
        setLiveReactionOverride(null);
      }, displayDurationMs);
    },
    [handleUnlockAudio, relationships]
  );

  // Tap / step up to any character in the living stage scene
  const handleStepUpToCharacter = useCallback(
    (charId: CharacterId) => {
      const rel = relationships[charId];
      let situation: ReactiveSituation = 'walkUp';
      let label = 'STEPPED UP LIVE';
      if (rel?.inAlliance || (rel?.friendship ?? 50) >= 65) {
        situation = 'meetFriend';
        label = 'DAY-ONE ALLY GREETING';
      } else if ((rel?.rivalry ?? 50) >= 65) {
        situation = 'meetRival';
        label = 'CHECKING RIVAL';
      }
      triggerCharacterSituatedVoice(charId, situation, label);
    },
    [relationships, triggerCharacterSituatedVoice]
  );

  // Autonomous Back-and-Forth Cast Banter ("Cast Freestyle") — Zero-Wait Opener + Parallel AI Follow-Ups!
  const handleTriggerCastFreestyle = useCallback(
    async (castIds: CharacterId[], venueName: string) => {
      if (isFeedObscuredRef.current || showHomeScreenRef.current) return;
      handleUnlockAudio();
      const speakerA = castIds[0] || 'carmen';
      const speakerB = castIds[1] || (speakerA === 'jayda' ? 'nyx' : 'jayda');

      const freestyleOwnerKey = `cast_freestyle_${Date.now()}`;

      const buildQueuedTurn = (
        cid: CharacterId,
        text: string,
        isFinalTurn: boolean,
        fallbackBadge?: string
      ): QueuedVoiceItem => {
        const member = CAST_ROSTER[cid];
        const rel = relationships[cid];
        const vp =
          (rel?.voiceProfileId ? VOICE_PROFILES[rel.voiceProfileId] : undefined) ||
          (member?.voiceProfileId ? VOICE_PROFILES[member.voiceProfileId] : undefined) ||
          VOICE_PROFILES.voice_the_boss_f;
        const resolvedPersId = rel?.personalityId || member?.personalityId || 'firebrand';
        const persTitle =
          PERSONALITY_PROFILES[resolvedPersId]?.title || 'Bold Reality Star';

        return {
          speakerId: cid,
          text,
          voiceProfile: vp,
          voiceDirection: `Spontaneous back-and-forth urban street banter in ${venueName}`,
          ownerKey: freestyleOwnerKey,
          onStart: () => {
            if (reactionClearTimerRef.current !== null) {
              window.clearTimeout(reactionClearTimerRef.current);
            }
            setLiveReactionOverride({
              speakerId: cid,
              text,
              contextLabel: fallbackBadge
                ? `CAST FREESTYLE · ${fallbackBadge}`
                : `CAST FREESTYLE · ${persTitle.toUpperCase()}`,
            });
            reactionClearTimerRef.current = window.setTimeout(() => {
              setLiveReactionOverride(null);
            }, 13000);
          },
          onEnd: isFinalTurn
            ? () => {
                if (reactionClearTimerRef.current !== null) {
                  window.clearTimeout(reactionClearTimerRef.current);
                }
                reactionClearTimerRef.current = window.setTimeout(() => {
                  setLiveReactionOverride(null);
                }, 1800);
              }
            : undefined,
        };
      };

      const speakerAPersonalityId =
        relationships[speakerA]?.personalityId || CAST_ROSTER[speakerA]?.personalityId || 'firebrand';
      const speakerBPersonalityId =
        relationships[speakerB]?.personalityId || CAST_ROSTER[speakerB]?.personalityId || 'shade_queen';

      const instantOpenerText = pickContextualCharacterLine(
        speakerA,
        speakerAPersonalityId,
        'funnyCommentReaction'
      );

      // Start speaking Turn 1 IMMEDIATELY via Gemini studio voice
      audioEngine.enqueueConversation([
        buildQueuedTurn(speakerA, instantOpenerText, false),
      ]);

      let followUps: Array<{ speakerId: CharacterId; text: string }> = [
        {
          speakerId: speakerB,
          text: pickContextualCharacterLine(
            speakerB,
            speakerBPersonalityId,
            'meetRival'
          ),
        },
        {
          speakerId: speakerA,
          text: pickContextualCharacterLine(
            speakerA,
            speakerAPersonalityId,
            'unexpectedSurprise'
          ),
        },
      ];

      if (isFeedObscuredRef.current || showHomeScreenRef.current) {
        return;
      }

      audioEngine.appendConversationTurns(
        followUps.map((turn, idx) =>
          buildQueuedTurn(
            turn.speakerId,
            turn.text,
            idx === followUps.length - 1
          )
        ),
        freestyleOwnerKey
      );
    },
    [activeSeason, handleUnlockAudio, memoryLog, relationships]
  );

  // Helper to apply relationship & cross-season Story Continuity updates for ANY decision checkpoint (Act 1, Act 2, or Act 3)
  const applyChoiceConsequences = useCallback(
    (
      episode: EpisodeData,
      stageIndex: 1 | 2 | 3,
      branch: EpisodeChoiceBranch,
      isFinalStage: boolean
    ) => {
      // Update playerChoices record
      setPlayerChoices((prev) => ({
        ...prev,
        [`${episode.id}_cp${stageIndex}`]: branch.optionCode,
        ...(isFinalStage ? { [String(episode.id)]: branch.optionCode } : {}),
      }));
      setDailyMissions((prev) => {
        const current = normalizeDailyMissionsState(prev);
        return {
          ...current,
          choicesMadeToday: current.choicesMadeToday + 1,
        };
      });

      // Apply all 11 relationship & reputation dimensions (0..100 clamped)
      const clamp100 = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
      const gradMap = new Map(
        (episode.graduatingCharacters || []).map((g) => [g.characterId, g])
      );
      const visitMap = new Map(
        (episode.visitingCharacters || []).map((v) => [v.characterId, v])
      );

      setRelationships((prev) => {
        const updated = { ...prev };
        (Object.keys(branch.relationshipChanges) as CharacterId[]).forEach((cid) => {
          const delta = branch.relationshipChanges[cid];
          if (!delta || !updated[cid]) return;
          const cur = updated[cid];
          const gradEntry = gradMap.get(cid);
          const visitEntry = visitMap.get(cid);
          const isWentHomeGraduation = gradEntry?.status === 'went_home';
          const isOfficialReturn =
            Boolean(delta.returned) || visitEntry?.mode === 'official_return';

          const nextEliminated = isWentHomeGraduation
            ? false
            : delta.eliminated !== undefined
              ? delta.eliminated
              : isOfficialReturn
                ? false
                : cur.eliminated;

          const nextHomeStatus: CharacterRelationshipState['homeStatus'] = isOfficialReturn
            ? 'active'
            : isWentHomeGraduation
              ? 'went_home'
              : nextEliminated
                ? 'eliminated'
                : cur.homeStatus || 'active';

          updated[cid] = {
            ...cur,
            friendship: clamp100(cur.friendship + (delta.friendship || 0)),
            rivalry: clamp100(cur.rivalry + (delta.rivalry || 0)),
            trust: clamp100((cur.trust ?? 55) + (delta.trust ?? Math.round((delta.friendship || 0) * 0.6))),
            respect: clamp100((cur.respect ?? 65) + (delta.respect ?? Math.round((delta.friendship || 0) * 0.4))),
            loyalty: clamp100((cur.loyalty ?? 60) + (delta.loyalty ?? (delta.alliance ? 12 : 0))),
            jealousy: clamp100((cur.jealousy ?? 20) + (delta.jealousy ?? Math.round((delta.rivalry || 0) * 0.35))),
            romanticInterest: clamp100((cur.romanticInterest ?? 15) + (delta.romanticInterest ?? (delta.romance ? 18 : 0))),
            businessPartnership: clamp100((cur.businessPartnership ?? 65) + (delta.businessPartnership ?? 0)),
            personalResentment: clamp100((cur.personalResentment ?? 15) + (delta.personalResentment ?? (delta.betrayed ? 16 : 0))),
            familyBond: clamp100((cur.familyBond ?? 45) + (delta.familyBond ?? 0)),
            professionalReputation: clamp100((cur.professionalReputation ?? 72) + (delta.professionalReputation ?? Math.round(branch.reputationDelta * 0.5))),
            reputationScore: clamp100(
              (cur.reputationScore ?? 50) +
                (delta.reputation ??
                  (branch.reputationImpact && branch.reputationImpact[cid] !== undefined
                    ? branch.reputationImpact[cid]!
                    : Math.round(
                        (delta.friendship || 0) * 0.5 +
                          (delta.respect ? delta.respect * 0.4 : 0) -
                          (delta.rivalry ? delta.rivalry * 0.35 : 0) +
                          (branch.reputationDelta * 0.3)
                      )))
            ),
            inAlliance:
              delta.alliance !== undefined ? delta.alliance : cur.inAlliance,
            romanceSpark:
              delta.romance !== undefined ? delta.romance : cur.romanceSpark,
            betrayalCount: delta.betrayed
              ? (cur.betrayalCount || 0) + 1
              : cur.betrayalCount,
            eliminated: nextEliminated,
            homeStatus: nextHomeStatus,
            returned: isOfficialReturn ? true : cur.returned,
            castState:
              nextHomeStatus === 'went_home'
                ? 'went_home'
                : nextEliminated
                  ? 'eliminated'
                  : 'active',
            leftSeason: isWentHomeGraduation ? episode.season : cur.leftSeason,
            leftEpisode: isWentHomeGraduation ? episode.episodeInSeason : cur.leftEpisode,
            leftReason: isWentHomeGraduation ? gradEntry?.reason : cur.leftReason,
            visitReason: isOfficialReturn ? (visitEntry?.reason || 'Official Return') : cur.visitReason,
          };

          if (delta.eliminated && !isWentHomeGraduation) {
            setEliminatedCastIds((prevIds) => (prevIds.includes(cid) ? prevIds : [...prevIds, cid]));
            pendingEpisodeEliminationRef.current = {
              seasonNumber: episode.season,
              eliminatedCharacterId: cid,
              episodeInSeason: episode.episodeInSeason,
            };
          }
          if (isWentHomeGraduation || isOfficialReturn) {
            setEliminatedCastIds((prevIds) => prevIds.filter((id) => id !== cid));
          }
          if (delta.alliance) {
            incrementMission('mis_secret_ally');
            unlockAchievement('ach_alliance');
          }
        });

        // Also enforce episode-level went_home graduations & official returns on completion of the episode
        if (isFinalStage) {
          (episode.graduatingCharacters || []).forEach((grad) => {
            if (grad.status !== 'went_home' || !updated[grad.characterId]) return;
            updated[grad.characterId] = {
              ...updated[grad.characterId],
              eliminated: false,
              homeStatus: 'went_home',
              castState: 'went_home',
              leftSeason: episode.season,
              leftEpisode: episode.episodeInSeason,
              leftReason: grad.reason,
            };
            setEliminatedCastIds((prevIds) => prevIds.filter((id) => id !== grad.characterId));
          });
          (episode.visitingCharacters || []).forEach((visit) => {
            if (visit.mode !== 'official_return' || !updated[visit.characterId]) return;
            updated[visit.characterId] = {
              ...updated[visit.characterId],
              eliminated: false,
              homeStatus: 'active',
              castState: 'active',
              returned: true,
              visitReason: visit.reason,
            };
            setEliminatedCastIds((prevIds) => prevIds.filter((id) => id !== visit.characterId));
          });
        }
        return updated;
      });

      // Record in 20-Season Continuity Database
      setContinuityDb((prev) => {
        let category: ContinuityEventRecord['category'] = 'alliance';
        if (branch.intentionTag === 'betray_alliance' || branch.intentionTag === 'take_revenge') {
          category = 'betrayal';
        } else if (branch.intentionTag === 'flirt_romance') {
          category = 'romance';
        } else if (branch.intentionTag === 'expose_secret') {
          category = 'secret_exposed';
        } else if (branch.intentionTag === 'vote_eliminate' || episode.isEliminationEpisode) {
          category = 'elimination';
        } else if (episode.isReunionEpisode) {
          category = 'reunion_clash';
        } else if (branch.intentionTag === 'forgive_rival') {
          category = 'forgiveness';
        }

        const newBetrayed = new Set(prev.betrayedCharacterIds);
        const newRomanced = new Set(prev.romancedCharacterIds);
        const nextFanScores = { ...prev.fanFavoriteScores };
        const nextSeasonElims = { ...prev.seasonEliminations };
        const nextSeasonReturns = { ...prev.seasonReturns };

        (Object.keys(branch.relationshipChanges) as CharacterId[]).forEach((cid) => {
          const d = branch.relationshipChanges[cid];
          if (!d) return;
          const isWentHomeGraduation = gradMap.get(cid)?.status === 'went_home';
          if (d.betrayed || (d.rivalry && d.rivalry >= 14)) {
            newBetrayed.add(cid);
          }
          if (d.romance) {
            newRomanced.add(cid);
          }
          if (d.eliminated && !isWentHomeGraduation) {
            const cur = nextSeasonElims[episode.season] || [];
            if (!cur.includes(cid)) {
              nextSeasonElims[episode.season] = [...cur, cid];
            }
          }
          if (d.returned) {
            const curRets = nextSeasonReturns[episode.season] || [];
            if (!curRets.includes(cid)) {
              nextSeasonReturns[episode.season] = [...curRets, cid];
            }
          }
          nextFanScores[cid] = Math.max(
            10,
            Math.min(
              199,
              (nextFanScores[cid] || 70) +
                Math.round((d.friendship || 0) * 0.4 + (d.rivalry || 0) * 0.25)
            )
          );
        });

        if (isFinalStage) {
          (episode.visitingCharacters || []).forEach((v) => {
            if (v.mode !== 'official_return') return;
            const curRets = nextSeasonReturns[episode.season] || [];
            if (!curRets.includes(v.characterId)) {
              nextSeasonReturns[episode.season] = [...curRets, v.characterId];
            }
          });
        }

        const newEvent: ContinuityEventRecord = {
          id: `cont_${episode.id}_s${stageIndex}_${Date.now()}`,
          episodeId: episode.id,
          episodeCode: episode.code,
          season: episode.season,
          generation: episode.generation,
          category,
          involvedCharacters: episode.activeCharacters,
          headline: branch.memorySummary,
          timestamp: `Act ${stageIndex}`,
        };

        const nextLastPlayed = isFinalStage
          ? Math.min(TOTAL_FRANCHISE_EPISODES, episode.id + 1)
          : episode.id;

        return {
          ...prev,
          events: [newEvent, ...prev.events].slice(0, 80),
          betrayedCharacterIds: Array.from(newBetrayed),
          romancedCharacterIds: Array.from(newRomanced),
          seasonEliminations: nextSeasonElims,
          seasonReturns: nextSeasonReturns,
          fanFavoriteScores: nextFanScores,
          completedEpisodeIds:
            isFinalStage && !prev.completedEpisodeIds.includes(episode.id)
              ? [...prev.completedEpisodeIds, episode.id]
              : prev.completedEpisodeIds,
          lastPlayedEpisodeId: nextLastPlayed,
        };
      });
    },
    [incrementMission, unlockAchievement]
  );

  // Intermediate Checkpoint Handler (Choice 1 & Choice 2 inside each episode)
  const handleRecordIntermediateChoice = useCallback(
    (episode: EpisodeData, stageIndex: 1 | 2 | 3, branch: EpisodeChoiceBranch) => {
      const fractionalCash = Math.round(branch.cashReward * 0.35);
      setCash((c) => c + fractionalCash);
      setDramaMeter((d) =>
        Math.min(100, Math.max(0, d + Math.round(branch.dramaDelta * 0.5)))
      );
      setPopularityMeter((p) =>
        Math.min(100, Math.max(0, p + Math.round(branch.popularityDelta * 0.5)))
      );
      applyChoiceConsequences(episode, stageIndex, branch, false);
      triggerMansionTeaBeat(episode, stageIndex, branch);
    },
    [applyChoiceConsequences, triggerMansionTeaBeat]
  );

  // Click-lock & idempotency refs to prevent duplicate rewards, negative cash, or double-tapped purchases
  const lastCompletedEpisodeRef = useRef<{ id: number; at: number } | null>(null);
  const upgradeLockRef = useRef<number>(0);
  const claimedMissionsRef = useRef<Set<string>>(new Set());
  const [networkNotice, setNetworkNotice] = useState<string | null>(null);

  // Synchronous immediate checkpoint writer so purchases, episode completions, & major choices survive instant reloads
  const flushCriticalCheckpointNow = useCallback(
    (overrides?: Partial<CompactProgressCheckpoint> & { cashOverride?: number; unlockedUpgradesOverride?: string[] }) => {
      try {
        const confirmedCastSeasons = Object.entries(seasonCastingLedger)
          .filter(([, rec]) => Boolean(rec?.castConfirmed))
          .map(([sKey]) => Number(sKey))
          .filter((n) => Number.isFinite(n));
        const checkpointPayload: CompactProgressCheckpoint = {
          activeSeason: overrides?.activeSeason ?? activeSeason,
          activeReelIndex: overrides?.activeReelIndex ?? activeReelIndex,
          feedFilter: overrides?.feedFilter ?? feedFilter,
          completedEpisodes: overrides?.completedEpisodes ?? completedEpisodesRef.current,
          watchedShowdowns: overrides?.watchedShowdowns ?? watchedShowdowns,
          lastPlayedEpisodeId:
            overrides?.lastPlayedEpisodeId ?? (continuityDb.lastPlayedEpisodeId || 1),
          unlockedSeasons: overrides?.unlockedSeasons ?? unlockedSeasons,
          purchasedEpisodes: overrides?.purchasedEpisodes ?? purchasedEpisodes,
          hasSeasonPass: overrides?.hasSeasonPass ?? hasSeasonPass,
          hasCastingPass: overrides?.hasCastingPass ?? hasCastingPass,
          hasFranchisePass: overrides?.hasFranchisePass ?? hasFranchisePass,
          hasVipPass: overrides?.hasVipPass ?? hasVipPass,
          adFreeUnlocked: overrides?.adFreeUnlocked ?? adFreeUnlocked,
          shadeTokens: overrides?.shadeTokens ?? shadeTokens,
          teaTokens: overrides?.teaTokens ?? teaTokens,
          seasonNewGirlChoices:
            overrides?.seasonNewGirlChoices ?? seasonNewGirlChoicesRef.current,
          lockedNewGirlSeasons:
            overrides?.lockedNewGirlSeasons ?? lockedNewGirlSeasonsRef.current,
          seasonNewGirlEntrancePlayed:
            overrides?.seasonNewGirlEntrancePlayed ?? seasonNewGirlEntrancePlayedRef.current,
          confirmedCastSeasons: overrides?.confirmedCastSeasons ?? confirmedCastSeasons,
          updatedAt: Date.now(),
        };
        writeProtectedStorage(PROGRESS_CHECKPOINT_KEY, JSON.stringify(checkpointPayload));

        // Also mirror critical economy/unlock fields synchronously into main save if present
        try {
          const existingRaw = readProtectedStorage(STORAGE_KEY);
          const existing = existingRaw ? JSON.parse(existingRaw) : {};
          if (existing && typeof existing === 'object') {
            writeProtectedStorage(
              STORAGE_KEY,
              JSON.stringify({
                ...existing,
                updatedAt: checkpointPayload.updatedAt,
                activeSeason: checkpointPayload.activeSeason,
                completedEpisodes: checkpointPayload.completedEpisodes,
                unlockedSeasons: checkpointPayload.unlockedSeasons,
                purchasedEpisodes: checkpointPayload.purchasedEpisodes,
                hasSeasonPass: checkpointPayload.hasSeasonPass,
                hasCastingPass: checkpointPayload.hasCastingPass,
                hasFranchisePass: checkpointPayload.hasFranchisePass,
                hasVipPass: checkpointPayload.hasVipPass,
                adFreeUnlocked: checkpointPayload.adFreeUnlocked,
                shadeTokens: checkpointPayload.shadeTokens,
                teaTokens: checkpointPayload.teaTokens,
                seasonNewGirlChoices: checkpointPayload.seasonNewGirlChoices,
                lockedNewGirlSeasons: checkpointPayload.lockedNewGirlSeasons,
                seasonNewGirlEntrancePlayed: checkpointPayload.seasonNewGirlEntrancePlayed,
                cash: sanitizeCurrency(overrides?.cashOverride ?? cash, cash),
                unlockedUpgrades: overrides?.unlockedUpgradesOverride ?? unlockedUpgrades,
              })
            );
          }
        } catch {
          // Compact checkpoint above already guaranteed persistence even on QuotaExceededError
        }
      } catch {
        // Storage unavailable (e.g. strict private browsing) — continue without throwing
      }
    },
    [
      activeReelIndex,
      activeSeason,
      adFreeUnlocked,
      cash,
      continuityDb.lastPlayedEpisodeId,
      feedFilter,
      hasCastingPass,
      hasFranchisePass,
      hasSeasonPass,
      hasVipPass,
      purchasedEpisodes,
      seasonCastingLedger,
      shadeTokens,
      teaTokens,
      unlockedSeasons,
      unlockedUpgrades,
      watchedShowdowns,
    ]
  );

  // Final Act 3 Episode Completion Handler
  const handleCompleteEpisode = useCallback(
    (episode: EpisodeData, branch: EpisodeChoiceBranch) => {
      const now = Date.now();
      if (
        lastCompletedEpisodeRef.current &&
        lastCompletedEpisodeRef.current.id === episode.id &&
        now - lastCompletedEpisodeRef.current.at < 3000
      ) {
        return;
      }
      lastCompletedEpisodeRef.current = { id: episode.id, at: now };

      const reward = sanitizeCurrency(branch.cashReward, 0);
      const nextCash = sanitizeCurrency(cash + reward, cash);
      setCash((c) => sanitizeCurrency(c + reward, c));
      setDramaMeter((d) => Math.min(100, Math.max(0, d + branch.dramaDelta)));
      setPopularityMeter((p) => Math.min(100, Math.max(0, p + branch.popularityDelta)));
      setInfluenceMeter((inf) => Math.min(100, Math.max(0, inf + branch.influenceDelta)));

      setMemoryLog((prev) => [
        `${episode.code}: ${branch.memorySummary}`,
        ...prev.slice(0, 29),
      ]);

      let nextPurchasedEpisodes = purchasedEpisodes;
      // Only Season 1 Episode 1 & Episode 2 are completely FREE; Episode 3+ remains locked behind the Episode Access Gate
      if (episode.id === 1) {
        const nextSequentialId = 2;
        if (!purchasedEpisodes.includes(nextSequentialId)) {
          nextPurchasedEpisodes = [...purchasedEpisodes, nextSequentialId];
        }
        setPurchasedEpisodes((prev) =>
          prev.includes(nextSequentialId) ? prev : [...prev, nextSequentialId]
        );
      }

      if (episode.id === 1) {
        incrementMission('mis_complete_ep1');
      }
      unlockAchievement('ach_first_clapback');
      if (episode.isReunionEpisode || episode.episodeInSeason === 12) {
        unlockAchievement('ach_season_finale');
        // Only after a season's Reunion finishes do we prime the next season's Episode 1 entrance
        // (and if Episode 1 of the next season hasn't been played yet, keep its entrance queued).
        const nextSeasonNum = episode.season + 1;
        if (ALL_SEASON_NUMBERS.includes(nextSeasonNum)) {
          const nextSeasonEp1 = getEpisodesBySeason(nextSeasonNum)[0];
          if (
            nextSeasonEp1 &&
            !completedEpisodesRef.current.includes(nextSeasonEp1.id) &&
            seasonNewGirlEntrancePlayedRef.current[nextSeasonNum]
          ) {
            const nextPlayedMap = { ...seasonNewGirlEntrancePlayedRef.current };
            delete nextPlayedMap[nextSeasonNum];
            seasonNewGirlEntrancePlayedRef.current = nextPlayedMap;
            setSeasonNewGirlEntrancePlayed(nextPlayedMap);
          }
        }
      }

      const nextCompleted = completedEpisodesRef.current.includes(episode.id)
        ? completedEpisodesRef.current
        : [...completedEpisodesRef.current, episode.id];
      completedEpisodesRef.current = nextCompleted;

      setCompletedEpisodes((prev) => {
        const next = prev.includes(episode.id) ? prev : [...prev, episode.id];
        const hasGen1 = next.some((id) => id >= 1 && id <= 84);
        const hasGen2 = next.some((id) => id >= 85 && id <= 168);
        const hasGen3 = next.some((id) => id >= 169 && id <= 240);
        const hasGen4 = next.some((id) => id >= 241 && id <= 300);
        if (hasGen1 && hasGen2 && hasGen3 && (hasGen4 || next.length >= 24)) {
          unlockAchievement('ach_multi_gen_icon');
        }
        return next;
      });

      applyChoiceConsequences(episode, 3, branch, true);
      setDailyMissions((prev) => {
        const current = normalizeDailyMissionsState(prev);
        return {
          ...current,
          episodesCompletedToday: current.episodesCompletedToday + 1,
        };
      });

      setSocialNetworkState((prevNet) => {
        const { nextState, newPostsCount } = buildEpisodeNetworkUpdate({
          state: prevNet,
          episode,
          branch,
          relationships,
        });
        if (newPostsCount > 0) {
          saveSocialNetworkState(nextState);
          return nextState;
        }
        return prevNet;
      });

      // Immediate synchronous save after episode completion
      flushCriticalCheckpointNow({
        completedEpisodes: nextCompleted,
        purchasedEpisodes: nextPurchasedEpisodes,
        lastPlayedEpisodeId: episode.id,
        cashOverride: nextCash,
      });

      // Trigger 5-min Fight or 10-min Tactical Alliance bonus window
      const totalSeconds = branch.timerMinutes * 60;
      setTimedEvent({
        title: branch.eventModeLabel,
        mode: branch.optionCode === 'A' ? 'drama_fight' : 'tactical_alliance',
        endsAt: Date.now() + totalSeconds * 1000,
        totalSeconds,
        episodeId: episode.id,
        bonusCash: branch.optionCode === 'A' ? 12000 : 18000,
      });
      setRemainingEventSec(totalSeconds);

      audioEngine.playCashChime();
      triggerMansionTeaBeat(episode, 3, branch);
    },
    [
      applyChoiceConsequences,
      cash,
      flushCriticalCheckpointNow,
      incrementMission,
      purchasedEpisodes,
      relationships,
      triggerMansionTeaBeat,
      unlockAchievement,
    ]
  );

  // Complete a Live Venue Showdown Reel
  const handleCompleteVenueScene = useCallback(
    (scene: VenueActionScene) => {
      const showdownId = `showdown_${activeSeason}_${scene.venueId}`;
      setWatchedShowdowns((prev) =>
        prev.includes(showdownId) ? prev : [...prev, showdownId]
      );
      setCash((c) => c + scene.cashReward);
      setDramaMeter((d) => Math.min(100, d + scene.dramaBoost));
      if (scene.venueId === VenueId.VIP_LOUNGE) {
        incrementMission('mis_confront_carmen');
      }
      audioEngine.playCashChime();
    },
    [activeSeason, incrementMission]
  );

  const handleEquipOutfit = useCallback(
    (cid: CharacterId, outfitId: string) => {
      setRelationships((prev) => {
        const rel = prev[cid];
        if (!rel) return prev;
        return {
          ...prev,
          [cid]: {
            ...rel,
            activeOutfitId: outfitId,
            unlockedOutfits: rel.unlockedOutfits.includes(outfitId)
              ? rel.unlockedOutfits
              : [...rel.unlockedOutfits, outfitId],
          },
        };
      });
    },
    []
  );

  const handleBuyAndEquipOutfit = useCallback(
    (cid: CharacterId, outfit: OutfitItem) => {
      const now = Date.now();
      if (now < upgradeLockRef.current) return;
      const currentRel = relationships[cid];
      if (!currentRel) return;
      if (currentRel.unlockedOutfits.includes(outfit.id)) {
        handleEquipOutfit(cid, outfit.id);
        return;
      }
      upgradeLockRef.current = now + 450;
      setPopularityMeter((p) => Math.min(100, p + (outfit.popularityBonus || 12)));
      setRelationships((prev) => {
        const rel = prev[cid];
        if (!rel) return prev;
        return {
          ...prev,
          [cid]: {
            ...rel,
            activeOutfitId: outfit.id,
            unlockedOutfits: rel.unlockedOutfits.includes(outfit.id)
              ? rel.unlockedOutfits
              : [...rel.unlockedOutfits, outfit.id],
          },
        };
      });
      unlockAchievement('ach_vip_spender');
      flushCriticalCheckpointNow();
      audioEngine.playCashChime();
      setNetworkNotice(`${CAST_ROSTER[cid]?.name || cid} upgraded into ${outfit.name}!`);
    },
    [
      cash,
      flushCriticalCheckpointNow,
      handleEquipOutfit,
      relationships,
      stripeEntitlements.hasWardrobePass,
      unlockAchievement,
    ]
  );

  const handleClaimMission = useCallback(
    (missionId: string) => {
      if (claimedMissionsRef.current.has(missionId)) return;
      const target = missions.find((m) => m.id === missionId);
      if (!target || !target.completed || target.claimed) return;
      claimedMissionsRef.current.add(missionId);
      const reward = sanitizeCurrency(target.cashReward, 0);
      const nextCash = sanitizeCurrency(cash + reward, cash);
      setCash((c) => sanitizeCurrency(c + reward, c));
      setMissions((prev) =>
        prev.map((m) => (m.id === missionId ? { ...m, claimed: true } : m))
      );
      flushCriticalCheckpointNow({ cashOverride: nextCash });
      audioEngine.playCashChime();
      triggerCharacterSituatedVoice('amara', 'completeMission', 'MISSION COMPLETE');
    },
    [cash, flushCriticalCheckpointNow, missions, triggerCharacterSituatedVoice]
  );

  // Auto-dismiss transient user-facing notice banner after 5.5s
  useEffect(() => {
    if (!networkNotice) return;
    const t = window.setTimeout(() => setNetworkNotice(null), 5500);
    return () => window.clearTimeout(t);
  }, [networkNotice]);

  // ShadeFeed Like / Comment / Create Post
  const handleToggleLikePost = useCallback((postId: string) => {
    setSocialPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              likedByPlayer: !p.likedByPlayer,
              likes: p.likedByPlayer ? p.likes - 1 : p.likes + 1,
            }
          : p
      )
    );
  }, []);

  const handleAddComment = useCallback(
    (
      postId: string,
      authorId: CharacterId | 'player',
      authorName: string,
      authorAvatar: string,
      text: string
    ) => {
      setSocialPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    id: `c_${Date.now()}`,
                    authorId,
                    authorName,
                    authorAvatar,
                    text,
                    likes: 1,
                  },
                ],
              }
            : p
        )
      );
    },
    []
  );

  const handleCreatePlayerPost = useCallback(
    (
      caption: string,
      platformStyle: SocialPost['platformStyle'],
      venueTag: string
    ) => {
      const newPost: SocialPost = {
        id: `post_${Date.now()}`,
        platformStyle,
        authorId: 'player',
        authorName: 'House Boss (You)',
        authorHandle: '@MansionProducerVIP',
        authorAvatar: CAST_ROSTER.priya.portraitUrl,
        venueTag,
        mediaUrl: VENUES[VenueId.VIP_LOUNGE].backgroundUrl,
        caption,
        hashtags: ['#BaddiesToBoardrooms', '#BoardroomTea', '#ClockedIt'],
        likes: 420,
        likedByPlayer: true,
        timestampLabel: 'Just now',
        comments: [],
      };
      setSocialPosts((prev) => [newPost, ...prev]);
      incrementMission('mis_shade_feed');
      setPopularityMeter((p) => Math.min(100, p + 5));
    },
    [incrementMission]
  );

  // Elimination & Mid-Season Housemate Replacement Trigger (persisted in Continuity Database!)
  const handleVoteEliminate = useCallback(
    (charId: CharacterId) => {
      const currentEpInSeason =
        allReelsRef.current[activeReelIndexRef.current]?.episode?.episodeInSeason || 1;
      setRelationships((prev) => ({
        ...prev,
        [charId]: { ...prev[charId], eliminated: true, inAlliance: false },
      }));
      setDramaMeter((d) => Math.min(100, d + 12));
      setContinuityDb((prev) => {
        const cur = prev.seasonEliminations[activeSeason] || [];
        const nextElims = cur.includes(charId) ? cur : [...cur, charId];
        const newEvent: ContinuityEventRecord = {
          id: `elim_${charId}_${Date.now()}`,
          episodeId:
            getEpisodesBySeason(activeSeason)[Math.max(0, currentEpInSeason - 1)]?.id ||
            (activeSeason - 1) * 12 + currentEpInSeason,
          episodeCode: `S${String(activeSeason).padStart(2, '0')}E${String(
            currentEpInSeason
          ).padStart(2, '0')}`,
          season: activeSeason,
          generation: activeSeasonMeta.generation,
          category: 'elimination',
          involvedCharacters: [charId],
          headline: `${CAST_ROSTER[charId]?.name || charId} was voted out of Baddies to Boardrooms in Season ${activeSeason}.`,
          timestamp: 'Chopping Block',
        };
        return {
          ...prev,
          events: [newEvent, ...prev.events].slice(0, 80),
          seasonEliminations: {
            ...prev.seasonEliminations,
            [activeSeason]: nextElims,
          },
        };
      });

      // Immediately transition into the interactive Mid-Season Housemate Replacement modal after her brief exit reaction!
      setElimConfModalTab(null);
      window.setTimeout(() => {
        setPendingReplacement({
          seasonNumber: activeSeasonRef.current,
          eliminatedCharacterId: charId,
          episodeInSeason: Math.min(11, currentEpInSeason),
        });
      }, 950);
    },
    [activeSeason, activeSeasonMeta.generation]
  );

  // Create & Register a Custom Bad Girl (18+) into the Shared Character Roster
  const handleCreateCustomBadGirl = useCallback(
    (profile: CustomBadGirlProfile) => {
      const member = registerDynamicCastMember(profile);
      setCustomCharacters((prev) => {
        const filtered = prev.filter((item) => item.id !== profile.id);
        return [profile, ...filtered];
      });
      setRelationships((prev) => ({
        ...prev,
        [profile.id]: prev[profile.id] || buildRelationshipStateForMember(member),
      }));
      setContinuityDb((prev) => ({
        ...prev,
        fanFavoriteScores: {
          ...prev.fanFavoriteScores,
          [profile.id]: prev.fanFavoriteScores[profile.id] || 84,
        },
      }));
      setSocialPosts((prev) => [
        {
          id: `post_aud_${profile.id}_${Date.now()}`,
          platformStyle: 'tiktok_reel',
          authorId: profile.id,
          authorName: member.name,
          authorHandle: member.handle,
          authorAvatar: member.portraitUrl,
          venueTag: 'Audition Stage · Casting Tape',
          mediaUrl: VENUES[VenueId.AUDITION_STAGE].backgroundUrl,
          caption: `${member.auditionConfessionalText || member.catchphrases?.[0] || ''} 🔥 #BaddiesToBoardrooms #OpenAuditions #BoardroomBound`,
          hashtags: ['#BaddiesToBoardrooms', '#AuditionTape', '#CastMeNow'],
          likes: 1840,
          likedByPlayer: false,
          timestampLabel: 'Just now',
          comments: [],
        },
        ...prev,
      ]);
      setPopularityMeter((p) => Math.min(100, p + 6));
    },
    []
  );

  // Save Pre-Season Casting / Fan Favorite Votes for any Season (1..25)
  const handleUpdateSeasonCasting = useCallback(
    (seasonNum: number, record: SeasonCastingRecord) => {
      setSeasonCastingLedger((prev) => ({
        ...prev,
        [seasonNum]: record,
      }));
      if (record.fanFavoriteWinnerId) {
        const winnerId = record.fanFavoriteWinnerId;
        setContinuityDb((prev) => ({
          ...prev,
          fanFavoriteScores: {
            ...prev.fanFavoriteScores,
            [winnerId]: Math.min(
              199,
              Math.max(92, (prev.fanFavoriteScores[winnerId] || 80) + 6)
            ),
          },
        }));
      }
    },
    []
  );

  // Spontaneous House Fight & Confrontation Trigger
  const triggerSpontaneousConfrontation = useCallback(
    (customData?: Partial<CinematicFightData>) => {
      handleUnlockAudio();
      audioEngine.playSfx('crowd_gasp', 0.9);
      const curEp = activeSeasonEpisodes[0];
      const activeChars =
        curEp?.activeCharacters && curEp.activeCharacters.length >= 2
          ? curEp.activeCharacters
          : ['tashia', 'skylar', 'jayda', 'monique', 'carmen', 'malik'];

      const fighter1 = (customData?.fighter1Id || activeChars[0] || 'tashia') as CharacterId;
      const fighter2 = (customData?.fighter2Id || activeChars[1] || 'skylar') as CharacterId;
      const bystanders = activeChars
        .filter((id) => id !== fighter1 && id !== fighter2)
        .slice(0, 4) as CharacterId[];

      const venue = (customData?.venueId || curEp?.venueId || VenueId.VIP_LOUNGE) as VenueId;

      const fightObj: CinematicFightData = {
        fighter1Id: fighter1,
        fighter2Id: fighter2,
        venueId: venue,
        seasonNumber: customData?.seasonNumber ?? activeSeason,
        episodeNumber: customData?.episodeNumber ?? (curEp?.episodeInSeason || 1),
        headline:
          customData?.headline ||
          `${CAST_ROSTER[fighter1]?.name || fighter1} vs ${CAST_ROSTER[fighter2]?.name || fighter2}: Explosive Brawl in ${VENUES[venue]?.name || 'VIP Lounge'}`,
        triggerCause:
          customData?.cause ||
          'Disrespectful remarks, shifting alliances, and jealousy boiling over in the mansion',
        cause:
          customData?.cause ||
          'Disrespectful remarks, shifting alliances, and jealousy boiling over in the mansion',
        bystanderIds: bystanders.length ? bystanders : ['carmen', 'jayda'],
        initialStance: 'aggressive',
        isSlowMotionReplay: customData?.isSlowMotionReplay ?? false,
      };

      setActiveCinematicFight(fightObj);
    },
    [activeSeason, activeSeasonEpisodes, handleUnlockAudio]
  );

  // Cinematic House Entrance & Walk-In Introduction Trigger
  const triggerMansionEntrance = useCallback(
    (
      charId?: CharacterId,
      isMidSeason = false,
      replacingCharId?: CharacterId,
      targetSeasonNumber?: number
    ) => {
      handleUnlockAudio();
      audioEngine.playSfx('camera_record_beep', 0.85);
      const entranceSeason = targetSeasonNumber ?? activeSeasonRef.current;
      const targetSeasonEps = getEpisodesBySeason(entranceSeason);
      const curEp = targetSeasonEps[0] || activeSeasonEpisodes[0];
      const entrantId = (charId ||
        curEp?.activeCharacters?.[0] ||
        CAST_IDS[Math.floor(Math.random() * CAST_IDS.length)]) as CharacterId;

      const seasonCand = getSeasonNewGirlCandidates(entranceSeason).find(
        (c) => c.id === entrantId
      );
      if (seasonCand && !CAST_ROSTER[entrantId]) {
        registerSeasonNewGirl(seasonCand);
      }

      const housemates = ((curEp?.activeCharacters || [
        'carmen',
        'monique',
        'jayda',
        'nyx',
        'skylar',
        'tashia',
      ])
        .filter((id) => id !== entrantId && !relationships[id]?.eliminated)
        .slice(0, 5)) as CharacterId[];

      const entrant = CAST_ROSTER[entrantId];
      if (entrant && !isMidSeason) {
        setNewGirlAnnouncement({
          characterId: entrantId,
          name: entrant.name,
          moniker: seasonCand?.moniker || entrant.moniker || 'New Housemate',
          hometown: seasonCand?.hometown || entrant.hometown || 'Baddies to Boardrooms',
          seasonNumber: entranceSeason,
          portraitUrl: sanitizeCharacterPortraitUrl(
            entrant.id,
            seasonCand?.portraitUrl || entrant.portraitUrl,
            seasonCand?.baseRigId || entrant.baseRigId,
            entrant.name
          ),
        });
      }

      const entranceObj: HouseEntranceData = {
        characterId: entrantId,
        entrantId,
        seasonNumber: entranceSeason,
        isMidSeasonReplacement: isMidSeason,
        replacingCharacterId: replacingCharId,
        currentHousemateIds: housemates.length ? housemates : ['carmen', 'monique', 'jayda', 'nyx'],
        housemateIds: housemates.length ? housemates : ['carmen', 'monique', 'jayda', 'nyx'],
        venueId: VenueId.GRAND_FOYER,
        introLine:
          seasonCand?.entranceQuote ||
          `What's up everybody! I'm ${entrant?.name || entrantId} from ${entrant?.hometown || 'the city'}, and I just walked into Season ${entranceSeason} ready to take over!`,
        catchphrase:
          seasonCand?.catchphrase || entrant?.catchphrases?.[0] || 'I run this house now!',
      };

      setActiveHouseEntrance(entranceObj);
    },
    [activeSeasonEpisodes, handleUnlockAudio, relationships]
  );
  triggerMansionEntranceRef.current = triggerMansionEntrance;

  // Handle Season New Girl Selection (Single Lock Per Season + Automatic Episode 1 Entrance)
  const handleSelectSeasonNewGirl = useCallback(
    (candidate: SeasonNewGirlCandidate) => {
      handleUnlockAudio();
      registerSeasonNewGirl(candidate);

      const newGirlRel = buildRelationshipStateForNewGirl(candidate);
      const seasonNewGirlFit = getSeasonOutfitId(candidate.seasonNumber, candidate.id);
      const syncedNewGirlRel: CharacterRelationshipState = {
        ...newGirlRel,
        activeOutfitId: seasonNewGirlFit,
        unlockedOutfits: newGirlRel.unlockedOutfits.includes(seasonNewGirlFit)
          ? newGirlRel.unlockedOutfits
          : [...newGirlRel.unlockedOutfits, seasonNewGirlFit],
      };
      setRelationships((prev) => {
        const next: Record<CharacterId, CharacterRelationshipState> = {
          ...prev,
          [candidate.id]: syncedNewGirlRel,
        };
        const rivalId = candidate.dramaticImpact.targetRivalId;
        const allyId = candidate.dramaticImpact.targetAllyId;
        if (rivalId && next[rivalId]) {
          next[rivalId] = {
            ...next[rivalId],
            rivalry: Math.min(100, (next[rivalId].rivalry || 20) + 18),
            trust: Math.max(0, (next[rivalId].trust || 50) - 10),
          };
        }
        if (allyId && next[allyId]) {
          next[allyId] = {
            ...next[allyId],
            friendship: Math.min(100, (next[allyId].friendship || 50) + 16),
            trust: Math.min(100, (next[allyId].trust || 50) + 12),
          };
        }
        return next;
      });

      setDramaMeter((d) => Math.min(100, d + candidate.dramaticImpact.houseDramaBonus));
      setPopularityMeter((p) => Math.min(100, p + candidate.dramaticImpact.popularityBonus));
      setInfluenceMeter((inf) => Math.min(100, inf + 8));

      // Lock selection state immediately (refs + React state) so transitions & reloads never re-prompt
      const nextChoices: Record<number, CharacterId> = {
        ...seasonNewGirlChoicesRef.current,
        [candidate.seasonNumber]: candidate.id,
      };
      seasonNewGirlChoicesRef.current = nextChoices;
      setSeasonNewGirlChoices(nextChoices);

      const nextLocked: Record<number, boolean> = {
        ...lockedNewGirlSeasonsRef.current,
        [candidate.seasonNumber]: true,
      };
      lockedNewGirlSeasonsRef.current = nextLocked;
      setLockedNewGirlSeasons(nextLocked);

      // Immediately persist locked New Girl selection synchronously so reloads never re-prompt
      flushCriticalCheckpointNow({
        seasonNewGirlChoices: nextChoices,
        lockedNewGirlSeasons: nextLocked,
      });

      // Also mark this season's pre-season cast as confirmed so Auditions modal won't double-prompt on season start
      const existingCastRec = seasonCastingLedgerRef.current[candidate.seasonNumber];
      const defaultEp1Cast =
        getEpisodesBySeason(candidate.seasonNumber)[0]?.activeCharacters.slice(0, 4) || [];
      const baseCastIds = existingCastRec?.selectedCastIds?.length
        ? existingCastRec.selectedCastIds
        : defaultEp1Cast;
      const mergedCastIds = baseCastIds.includes(candidate.id)
        ? baseCastIds
        : baseCastIds.length >= 4
          ? [...baseCastIds.slice(0, 3), candidate.id]
          : [...baseCastIds, candidate.id];
      const nextLedger: Record<number, SeasonCastingRecord> = {
        ...seasonCastingLedgerRef.current,
        [candidate.seasonNumber]: {
          seasonNumber: candidate.seasonNumber,
          selectedCastIds: mergedCastIds,
          fanVotes: existingCastRec?.fanVotes || {},
          playerBallotsUsed: existingCastRec?.playerBallotsUsed || 0,
          fanFavoriteWinnerId: existingCastRec?.fanFavoriteWinnerId,
          castConfirmed: true,
          announcedAt: existingCastRec?.announcedAt || 'Season New Girl Locked',
        },
      };
      seasonCastingLedgerRef.current = nextLedger;
      setSeasonCastingLedger(nextLedger);

      const genId: GenerationId =
        candidate.seasonNumber <= 7
          ? 1
          : candidate.seasonNumber <= 14
            ? 2
            : candidate.seasonNumber <= 20
              ? 3
              : 4;

      setContinuityDb((prev) => ({
        ...prev,
        events: [
          {
            id: `newgirl_entrance_s${candidate.seasonNumber}_${Date.now()}`,
            episodeId: getEpisodesBySeason(candidate.seasonNumber)[0]?.id || 1,
            episodeCode: `S${String(candidate.seasonNumber).padStart(2, '0')}E01`,
            season: candidate.seasonNumber,
            generation: genId,
            category: 'alliance' as const,
            involvedCharacters: [
              candidate.id,
              candidate.dramaticImpact.targetRivalId,
              candidate.dramaticImpact.targetAllyId,
            ].filter(Boolean) as CharacterId[],
            headline: `🚨 NEW GIRL HOUSE ENTRANCE: ${candidate.name} ("${candidate.moniker}") enters Season ${candidate.seasonNumber}!`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
          ...prev.events,
        ].slice(0, 80),
      }));

      // Close selection modals & clear prior entrance-played flag so the chosen girl ALWAYS walks in and introduces herself immediately
      dismissedNewGirlPromptSeasonsRef.current.delete(candidate.seasonNumber);
      setActiveNewGirlModalSeason(null);
      setAuditionsModalState(null);
      setShowHomeScreen(false);
      setHubDrawerTab(null);

      const nextPlayed = { ...seasonNewGirlEntrancePlayedRef.current };
      delete nextPlayed[candidate.seasonNumber];
      seasonNewGirlEntrancePlayedRef.current = nextPlayed;
      setSeasonNewGirlEntrancePlayed(nextPlayed);

      if (activeSeasonRef.current !== candidate.seasonNumber) {
        programmaticScrollUntilRef.current = Date.now() + 1100;
        if (feedFilterRef.current === 'showdowns') {
          setFeedFilter('episodes');
        }
        activeSeasonRef.current = candidate.seasonNumber;
        setActiveSeason(candidate.seasonNumber);
        setActiveReelIndex(0);
        window.requestAnimationFrame(() => {
          feedContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
        });
      }

      // Immediately walk the chosen New Girl into the mansion so she introduces herself automatically!
      triggerMansionEntrance(candidate.id, false, undefined, candidate.seasonNumber);
    },
    [handleUnlockAudio, triggerMansionEntrance]
  );

  // Strictly silence background reel dialogue & clear reaction timers whenever Home Screen or menu/tab overlays are open
  useEffect(() => {
    if (
      showHomeScreen ||
      showHomeMenu ||
      Boolean(hubDrawerTab) ||
      showPlayerChatModal ||
      showSocialFeed ||
      showSocialNetwork ||
      showMansionTeaPhone ||
      Boolean(activeMansionTeaCall) ||
      Boolean(elimConfModalTab) ||
      showAudioControls ||
      showHelpCenter ||
      Boolean(legalModalTab) ||
      showShareModal ||
      poetsCornerState.open ||
      comedyStageState.open ||
      activeNewGirlModalSeason !== null ||
      pendingReplacement !== null ||
      auditionsModalState !== null ||
      showStripeStore ||
      showBehindTheScenes ||
      needsLegalGate ||
      showLegalAgreementViewer
    ) {
      audioEngine.stopSpeech();
      if (needsLegalGate) {
        audioEngine.stopBeat();
      }
      if (reactionClearTimerRef.current !== null) {
        window.clearTimeout(reactionClearTimerRef.current);
        reactionClearTimerRef.current = null;
      }
      setLiveReactionOverride(null);
    }
  }, [
    showHomeScreen,
    showHomeMenu,
    hubDrawerTab,
    showPlayerChatModal,
    showSocialFeed,
    showSocialNetwork,
    showMansionTeaPhone,
    activeMansionTeaCall,
    elimConfModalTab,
    showAudioControls,
    showHelpCenter,
    legalModalTab,
    showShareModal,
    poetsCornerState.open,
    comedyStageState.open,
    activeNewGirlModalSeason,
    pendingReplacement,
    auditionsModalState,
    showStripeStore,
    showBehindTheScenes,
    needsLegalGate,
    showLegalAgreementViewer,
  ]);

  // Subtle opening Mansion Tea group-chat notification banner once the player enters an active episode
  useEffect(() => {
    if (isAnyOverlayOpen || mansionTeaIntroNotifiedRef.current) return;
    const firstUnreadThread = mansionTeaStateRef.current.threads.find(
      (t) => t.unreadCount > 0
    );
    if (!firstUnreadThread) return;
    const timer = window.setTimeout(() => {
      if (isFeedObscuredRef.current || mansionTeaIntroNotifiedRef.current) return;
      mansionTeaIntroNotifiedRef.current = true;
      const latestMsg =
        firstUnreadThread.pendingIncomingQueue[0] ||
        firstUnreadThread.messages[firstUnreadThread.messages.length - 1];
      showMansionTeaLiveBanner({
        id: `mt_intro_${Date.now()}`,
        kind: 'text',
        title: `${firstUnreadThread.title} • ${firstUnreadThread.unreadCount} new messages`,
        subtitle: latestMsg?.text || 'Tap to read the mansion group chat',
        avatarCharacterId: firstUnreadThread.participantIds[0] || 'kiki',
        threadId: firstUnreadThread.id,
        createdAt: Date.now(),
      });
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [isAnyOverlayOpen, showMansionTeaLiveBanner]);

  // Automatic Episode 1 Mansion Entrance safety net:
  // If the player resumes/reloads or lands on Episode 1 of a new season with a saved locked New Girl
  // whose premiere entrance has not played yet, automatically spawn her arrival scene before Ep 1 begins.
  useEffect(() => {
    if (
      showHomeScreen ||
      showHomeMenu ||
      hubDrawerTab ||
      showPlayerChatModal ||
      showSocialFeed ||
      showSocialNetwork ||
      showMansionTeaPhone ||
      Boolean(activeMansionTeaCall) ||
      elimConfModalTab ||
      playingCustomConfession ||
      auditionsModalState ||
      pendingReplacement ||
      activeCinematicFight ||
      activeHouseEntrance ||
      showTutorial ||
      showAudioControls ||
      showHelpCenter ||
      Boolean(legalModalTab) ||
      showShareModal ||
      poetsCornerState.open ||
      comedyStageState.open ||
      activeNewGirlModalSeason !== null ||
      showBehindTheScenes
    ) {
      return;
    }

    const activeSlide = allReels[activeReelIndex];
    const ep = activeSlide?.mode === 'episode' ? activeSlide.episode : undefined;
    if (!ep || ep.episodeInSeason !== 1) return;
    if (completedEpisodesRef.current.includes(ep.id)) return;

    // If no New Girl has been picked yet for this season, present the 4-girl New Girl picker first
    if (!hasLockedNewGirlForSeason(ep.season)) {
      if (!dismissedNewGirlPromptSeasonsRef.current.has(ep.season)) {
        audioEngine.stopSpeech();
        setActiveNewGirlModalSeason(ep.season);
      }
      return;
    }

    if (seasonNewGirlEntrancePlayedRef.current[ep.season]) return;

    const savedNewGirlId = getSavedNewGirlForSeason(ep.season);
    if (!savedNewGirlId) return;

    triggerMansionEntrance(savedNewGirlId, false, undefined, ep.season);
  }, [
    activeCinematicFight,
    activeHouseEntrance,
    activeNewGirlModalSeason,
    activeReelIndex,
    activeSeason,
    allReels,
    auditionsModalState,
    comedyStageState.open,
    elimConfModalTab,
    getSavedNewGirlForSeason,
    hasLockedNewGirlForSeason,
    hubDrawerTab,
    legalModalTab,
    lockedNewGirlSeasons,
    pendingReplacement,
    playingCustomConfession,
    poetsCornerState.open,
    seasonNewGirlChoices,
    seasonNewGirlEntrancePlayed,
    showAudioControls,
    showHelpCenter,
    showHomeMenu,
    showHomeScreen,
    showPlayerChatModal,
    showShareModal,
    showSocialFeed,
    showSocialNetwork,
    showBehindTheScenes,
    showTutorial,
    triggerMansionEntrance,
  ]);

  // Confirm Pre-Season Official Cast & Launch Episode 1 of that Season!
  const handleConfirmSeasonCastAndStart = useCallback(
    (seasonNum: number, record: SeasonCastingRecord) => {
      handleUnlockAudio();
      audioEngine.stopSpeech();

      const confirmedRecord: SeasonCastingRecord = {
        ...record,
        castConfirmed: true,
      };
      const nextLedger: Record<number, SeasonCastingRecord> = {
        ...seasonCastingLedgerRef.current,
        [seasonNum]: confirmedRecord,
      };
      seasonCastingLedgerRef.current = nextLedger;
      setSeasonCastingLedger(nextLedger);

      // Identify the chosen New Girl from the confirmed season cast and lock her for this season
      const seasonEp1 = getEpisodesBySeason(seasonNum)[0];
      const ep1Default = seasonEp1?.activeCharacters || [];
      const chosenNewGirlId: CharacterId | undefined =
        seasonNewGirlChoicesRef.current[seasonNum] ||
        record.selectedCastIds.find(
          (id) =>
            id.startsWith('newgirl_') ||
            id.startsWith('custom_') ||
            id.startsWith('audition_') ||
            Boolean(CAST_ROSTER[id]?.isCustomCreated) ||
            Boolean(CAST_ROSTER[id]?.isAuditionChallenger)
        ) ||
        record.selectedCastIds.find((id) => !ep1Default.includes(id)) ||
        record.selectedCastIds[0];

      if (chosenNewGirlId) {
        const nextChoices: Record<number, CharacterId> = {
          ...seasonNewGirlChoicesRef.current,
          [seasonNum]: chosenNewGirlId,
        };
        seasonNewGirlChoicesRef.current = nextChoices;
        setSeasonNewGirlChoices(nextChoices);
      }

      const nextLocked: Record<number, boolean> = {
        ...lockedNewGirlSeasonsRef.current,
        [seasonNum]: true,
      };
      lockedNewGirlSeasonsRef.current = nextLocked;
      setLockedNewGirlSeasons(nextLocked);

      // Ensure all selected housemates are active (not eliminated) & apply Fan Favorite bonus
      setRelationships((prev) => {
        const nextRel = { ...prev };
        record.selectedCastIds.forEach((cid) => {
          if (!nextRel[cid] && CAST_ROSTER[cid]) {
            nextRel[cid] = buildRelationshipStateForMember(CAST_ROSTER[cid]);
          }
        });
        if (record.fanFavoriteWinnerId && nextRel[record.fanFavoriteWinnerId]) {
          const cur = nextRel[record.fanFavoriteWinnerId];
          nextRel[record.fanFavoriteWinnerId] = {
            ...cur,
            friendship: Math.min(100, cur.friendship + 10),
            professionalReputation: Math.min(
              100,
              (cur.professionalReputation ?? 74) + 8
            ),
          };
        }
        return nextRel;
      });

      if (seasonEp1 && seasonNum === 1) {
        setPurchasedEpisodes((prev) =>
          prev.includes(seasonEp1.id) ? prev : [...prev, seasonEp1.id]
        );
      }

      const castNames = record.selectedCastIds
        .map((cid) => CAST_ROSTER[cid]?.name)
        .filter(Boolean)
        .join(', ');
      const sMeta =
        SEASONS_CATALOG.find((s) => s.seasonNumber === seasonNum) || SEASONS_CATALOG[0];

      setMemoryLog((prev) => [
        `S${String(seasonNum).padStart(2, '0')} Official Cast: ${castNames}`,
        ...prev.slice(0, 29),
      ]);
      setContinuityDb((prev) => ({
        ...prev,
        events: [
          {
            id: `cast_s${seasonNum}_${Date.now()}`,
            episodeId: seasonEp1?.id || 1,
            episodeCode: `S${String(seasonNum).padStart(2, '0')}E01`,
            season: seasonNum,
            generation: sMeta.generation,
            category: 'alliance' as const,
            involvedCharacters: record.selectedCastIds,
            headline: `Season ${seasonNum} Official Cast Locked In: ${castNames}.`,
            timestamp: 'Pre-Season Auditions',
          },
          ...prev.events,
        ].slice(0, 80),
      }));

      setPopularityMeter((p) => Math.min(100, p + 8));
      setAuditionsModalState(null);
      setActiveNewGirlModalSeason(null);
      setHubDrawerTab(null);
      programmaticScrollUntilRef.current = Date.now() + 900;
      setFeedFilter('episodes');
      setActiveSeason(seasonNum);
      setActiveReelIndex(0);
      if (seasonEp1) {
        audioEngine.setVenueBpm(VENUES[seasonEp1.venueId]?.bpm ?? 92);
      }
      window.requestAnimationFrame(() => {
        feedContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
      });

      // Immediately spawn the saved New Girl's cinematic mansion entrance before Episode 1 begins
      if (chosenNewGirlId) {
        triggerMansionEntrance(chosenNewGirlId, false, undefined, seasonNum);
      }
    },
    [handleUnlockAudio, triggerMansionEntrance]
  );

  // Finalize Mid-Season Housemate Replacement & Apply Alliance / Rivalry / Strategic Consequences
  const handleFinalizeReplacement = useCallback(
    (
      record: MidSeasonReplacementRecord,
      stance: 'alliance' | 'rivalry' | 'strategic',
      hostHousemateId: CharacterId
    ) => {
      const repId = record.replacementCharacterId;
      const repMember = CAST_ROSTER[repId];
      const elimMember = CAST_ROSTER[record.eliminatedCharacterId];

      setSeasonReplacements((prev) => {
        const existing = prev[record.seasonNumber] || [];
        return {
          ...prev,
          [record.seasonNumber]: [...existing, record],
        };
      });

      setRelationships((prev) => {
        const nextRel = { ...prev };
        const baseRep =
          nextRel[repId] ||
          (repMember ? buildRelationshipStateForMember(repMember) : prev.carmen);

        if (stance === 'alliance') {
          nextRel[repId] = {
            ...baseRep,
            eliminated: false,
            inAlliance: true,
            friendship: Math.min(100, baseRep.friendship + 16),
            loyalty: Math.min(100, (baseRep.loyalty ?? 64) + 15),
            trust: Math.min(100, (baseRep.trust ?? 58) + 12),
          };
          if (nextRel[hostHousemateId]) {
            nextRel[hostHousemateId] = {
              ...nextRel[hostHousemateId],
              friendship: Math.min(100, nextRel[hostHousemateId].friendship + 10),
              inAlliance: true,
            };
          }
        } else if (stance === 'rivalry') {
          nextRel[repId] = {
            ...baseRep,
            eliminated: false,
            rivalry: Math.min(100, baseRep.rivalry + 18),
            respect: Math.min(100, (baseRep.respect ?? 68) + 12),
          };
          if (nextRel[hostHousemateId]) {
            nextRel[hostHousemateId] = {
              ...nextRel[hostHousemateId],
              rivalry: Math.min(100, nextRel[hostHousemateId].rivalry + 16),
            };
          }
        } else {
          nextRel[repId] = {
            ...baseRep,
            eliminated: false,
            businessPartnership: Math.min(
              100,
              (baseRep.businessPartnership ?? 70) + 16
            ),
            professionalReputation: Math.min(
              100,
              (baseRep.professionalReputation ?? 74) + 12
            ),
          };
        }
        return nextRel;
      });

      if (stance === 'strategic') {
        setCash((c) => c + 20000);
        setInfluenceMeter((inf) => Math.min(100, inf + 10));
      } else if (stance === 'rivalry') {
        setDramaMeter((d) => Math.min(100, d + 14));
      } else {
        setPopularityMeter((p) => Math.min(100, p + 10));
      }

      const headline = `${repMember?.name || repId} entered Baddies to Boardrooms (${
        record.mode === 'surprise_replacement'
          ? 'Surprise Walk-In'
          : 'Official Replacement'
      }) replacing ${elimMember?.name || record.eliminatedCharacterId} in Season ${
        record.seasonNumber
      }!`;

      setMemoryLog((prev) => [headline, ...prev.slice(0, 29)]);
      setContinuityDb((prev) => {
        const curRets = prev.seasonReturns[record.seasonNumber] || [];
        const repGen: GenerationId =
          record.seasonNumber <= 7
            ? 1
            : record.seasonNumber <= 14
              ? 2
              : record.seasonNumber <= 20
                ? 3
                : 4;
        const repSeasonEps = getEpisodesBySeason(record.seasonNumber);
        const repEp =
          repSeasonEps[Math.min(Math.max(0, repSeasonEps.length - 1), record.triggeredAfterEpisodeInSeason)];
        return {
          ...prev,
          events: [
            {
              id: record.id,
              episodeId:
                repEp?.id ||
                (record.seasonNumber - 1) * 12 +
                  Math.min(12, record.triggeredAfterEpisodeInSeason + 1),
              episodeCode: `S${String(record.seasonNumber).padStart(2, '0')}E${String(
                Math.min(12, record.triggeredAfterEpisodeInSeason + 1)
              ).padStart(2, '0')}`,
              season: record.seasonNumber,
              generation: repGen,
              category: 'surprise_return' as const,
              involvedCharacters: [repId, record.eliminatedCharacterId, hostHousemateId],
              headline,
              timestamp:
                record.mode === 'surprise_replacement'
                  ? 'Surprise Replacement'
                  : 'Housemate Replacement',
            },
            ...prev.events,
          ].slice(0, 80),
          seasonReturns: {
            ...prev.seasonReturns,
            [record.seasonNumber]: curRets.includes(repId)
              ? curRets
              : [...curRets, repId],
          },
        };
      });

      if (repMember) {
        setSocialPosts((prev) => [
          {
            id: `post_rep_${record.id}`,
            platformStyle: 'insta_snap',
            authorId: repId,
            authorName: repMember.name,
            authorHandle: repMember.handle,
            authorAvatar: repMember.portraitUrl,
            venueTag: 'Grand Foyer · Replacement Arrival',
            mediaUrl: VENUES[VenueId.GRAND_FOYER].backgroundUrl,
            caption: `Just walked through the Grand Foyer doors to take ${
              elimMember?.name || 'that'
            }’s spot in Season ${record.seasonNumber}! ${
              repMember.catchphrases?.[0] || ''
            } #NewHousemate #BaddiesToBoardrooms`,
            hashtags: ['#ReplacementBombshell', '#BaddiesToBoardrooms', '#BoardroomTea'],
            likes: 2690,
            likedByPlayer: false,
            timestampLabel: 'Just now',
            comments: [],
          },
          ...prev,
        ]);
      }

      audioEngine.playCashChime();
      setPendingReplacement(null);
      // Automatically trigger cinematic house entrance for replacement housemate
      window.setTimeout(() => {
        triggerMansionEntrance(repId, true, record.eliminatedCharacterId);
      }, 350);
    },
    [triggerMansionEntrance]
  );

  const handleAuditionReturn = useCallback(
    (charId: CharacterId) => {
      setEliminatedCastIds((prev) => prev.filter((id) => id !== charId));
      setRelationships((prev) => ({
        ...prev,
        [charId]: {
          ...prev[charId],
          eliminated: false,
          homeStatus: 'active',
          returned: true,
          castState: 'active',
          visitReason: 'Brought back by Player',
        },
      }));
      setPopularityMeter((p) => Math.min(100, p + 8));
      setContinuityDb((prev) => {
        const cur = prev.seasonReturns[activeSeason] || [];
        const nextRets = cur.includes(charId) ? cur : [...cur, charId];
        const newEvent: ContinuityEventRecord = {
          id: `ret_${charId}_${Date.now()}`,
          episodeId:
            getEpisodesBySeason(activeSeason)[10]?.id ||
            getEpisodesBySeason(activeSeason)[0]?.id ||
            (activeSeason - 1) * 12 + 11,
          episodeCode: `S${String(activeSeason).padStart(2, '0')}E11`,
          season: activeSeason,
          generation: activeSeasonMeta.generation,
          category: 'surprise_return',
          involvedCharacters: [charId],
          headline: `${CAST_ROSTER[charId]?.name || charId} stormed back into the Mansion from the Audition Stage!`,
          timestamp: 'Audition Comeback',
        };
        return {
          ...prev,
          events: [newEvent, ...prev.events].slice(0, 80),
          seasonReturns: {
            ...prev.seasonReturns,
            [activeSeason]: nextRets,
          },
        };
      });
    },
    [activeSeason, activeSeasonMeta.generation]
  );

  const handleSaveAndPlayConfession = useCallback(
    (conf: UserConfession) => {
      setUserConfessions((prev) => {
        const exists = prev.some((c) => c.id === conf.id);
        return exists ? prev : [conf, ...prev];
      });
      incrementMission('mis_confessional_upload');
      unlockAchievement('ach_confessional_star');
      setElimConfModalTab(null);
      setPlayingCustomConfession({
        title: conf.title,
        characterId: conf.characterId,
        text: conf.confessionText,
        customImage: conf.customImageDataUrl,
      });
    },
    [incrementMission, unlockAchievement]
  );

  const handleToggleMute = useCallback(() => {
    handleUnlockAudio();
    setIsMuted((prev) => {
      const next = !prev;
      audioEngine.updateSettings({ isMuted: next });
      return next;
    });
  }, [handleUnlockAudio]);

  const alignFeedToSavedReel = useCallback((targetIdx?: number) => {
    programmaticScrollUntilRef.current = Date.now() + 1000;
    const doAlign = () => {
      const root = feedContainerRef.current;
      if (!root) return;
      const rawIdx = typeof targetIdx === 'number' ? targetIdx : activeReelIndexRef.current;
      const idx = Math.max(0, Math.min(allReelsRef.current.length - 1, rawIdx));
      const el = root.querySelector<HTMLElement>(`[data-reel-index="${idx}"]`);
      if (el) {
        root.style.scrollBehavior = 'auto';
        root.scrollTop = el.offsetTop;
        el.scrollIntoView({ behavior: 'auto', block: 'start' });
        root.style.scrollBehavior = '';
      }
    };
    window.requestAnimationFrame(doAlign);
    window.setTimeout(doAlign, 75);
  }, []);

  const maybeLaunchFirstTimeTutorial = useCallback(() => {
    try {
      const done =
        localStorage.getItem('bgm_has_completed_tutorial_v1') === 'true' ||
        localStorage.getItem('bgm_visual_tutorial_seen_v1') === 'true';
      if (!done && completedEpisodesRef.current.length === 0) {
        setShowTutorial(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleResumeGame = useCallback(() => {
    handleUnlockAudio();
    const reelsNow = allReelsRef.current;
    let targetIdx = activeReelIndexRef.current;
    if (feedFilterRef.current === 'showdowns') {
      setFeedFilter('episodes');
      const lpId = continuityDb.lastPlayedEpisodeId;
      const epList = getEpisodesBySeason(activeSeasonRef.current);
      const matchEp =
        epList.find((e) => e.id === lpId) ||
        epList.find((e) => !completedEpisodesRef.current.includes(e.id)) ||
        epList[0];
      targetIdx = matchEp ? Math.max(0, matchEp.episodeInSeason - 1) : 0;
      setActiveReelIndex(targetIdx);
    } else if (targetIdx < 0 || targetIdx >= reelsNow.length) {
      targetIdx = 0;
      setActiveReelIndex(0);
    }
    const targetReel = reelsNow[targetIdx];
    if (targetReel) {
      audioEngine.setVenueBpm(VENUES[targetReel.venueId]?.bpm ?? 92);
    }
    if (continuityDb.lastPlayedEpisodeId <= 0) {
      const startEpId = targetReel?.episode?.id || 1;
      setContinuityDb((prev) => ({
        ...prev,
        lastPlayedEpisodeId: startEpId,
      }));
    }
    setShowHomeScreen(false);
    setShowHomeMenu(false);
    alignFeedToSavedReel(targetIdx);
    // StoryProgressionContext drives any uncompleted pre-episode cutscene at its unique beatIndex
    // and otherwise resumes directly at the player's saved beatIndex with zero reset.
    if (storyProgression.state.globalCutsceneCompletedIds.includes('cutscene_1_introduction')) {
      maybeLaunchFirstTimeTutorial();
    }
  }, [
    alignFeedToSavedReel,
    continuityDb.lastPlayedEpisodeId,
    handleUnlockAudio,
    maybeLaunchFirstTimeTutorial,
    storyProgression.state.globalCutsceneCompletedIds,
  ]);

  const handleStartNewGame = useCallback(() => {
    handleUnlockAudio();
    audioEngine.stopSpeech();
    programmaticScrollUntilRef.current = Date.now() + 900;
    setFeedFilter('episodes');
    setActiveSeason(1);
    setActiveReelIndex(0);
    setCompletedEpisodes([]);
    setWatchedShowdowns([]);
    setEliminatedCastIds([]);
    setFightHistory([]);
    setRelationships(buildInitialRelationships());
    setContinuityDb({
      ...buildInitialContinuityDb(),
      lastPlayedEpisodeId: 1,
    });
    setPlayerChoices({});
    setMemoryLog([]);
    setUnlockedUpgrades([]);
    setMissions(INITIAL_SECRET_MISSIONS);
    setAchievements(INITIAL_ACHIEVEMENTS);
    setSocialPosts(INITIAL_SOCIAL_POSTS);
    setUserConfessions([]);
    setDailyMissions(createDefaultDailyMissionsState());
    setUnlockedSeasons(hasFullGame ? [...ALL_SEASON_NUMBERS] : [1, 2]);
    setPurchasedEpisodes(hasFullGame ? getFreeEpisodeIds() : [...FREE_TRIAL_EPISODE_IDS]);
    seasonCastingLedgerRef.current = {};
    setSeasonCastingLedger({});
    setSeasonReplacements({});
    seasonNewGirlChoicesRef.current = {};
    setSeasonNewGirlChoices({});
    lockedNewGirlSeasonsRef.current = {};
    setLockedNewGirlSeasons({});
    seasonNewGirlEntrancePlayedRef.current = {};
    setSeasonNewGirlEntrancePlayed({});
    dismissedNewGirlPromptSeasonsRef.current.clear();
    setActiveNewGirlModalSeason(null);
    setAuditionsModalState(null);
    setActiveHouseEntrance(null);
    setNewGirlAnnouncement(null);
    claimedMissionsRef.current.clear();
    pendingEpisodeEliminationRef.current = null;
    setPendingReplacement(null);
    clearSeenCutscenes();
    setCutsceneProgress((prev) => {
      const resetProgress: CinematicCutsceneProgress = {
        ...prev,
        watchedIds: [],
        cutscene3Choice: null,
        cutsceneChoicesById: {},
        carmenRelationshipScore: 65,
      };
      cutsceneProgressRef.current = resetProgress;
      saveCinematicCutsceneProgress(resetProgress);
      return resetProgress;
    });
    storyProgression.resetAllProgression();
    clearBaddiesAfterDarkState();
    setAfterDarkState(loadBaddiesAfterDarkState());
    setShowAfterDarkHub(false);
    setActiveAfterDarkPlayback(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      localStorage.removeItem(PROGRESS_CHECKPOINT_KEY);
      localStorage.removeItem('bgm_eliminated_cast_ids_v1');
      localStorage.removeItem('bgm_fight_history_v1');
      localStorage.removeItem('b2b_episode_progress_v1');
      localStorage.removeItem('b2b_story_progression_v2');
      localStorage.removeItem('bgm_badgirls_social_network_v1');
      localStorage.removeItem('b2b_mansion_tea_phone_v1');
    } catch {}
    const freshTea = buildInitialMansionTeaState();
    mansionTeaStateRef.current = freshTea;
    setMansionTeaState(freshTea);
    setActiveMansionTeaBanner(null);
    setActiveMansionTeaCall(null);
    setShowMansionTeaPhone(false);
    setSocialNetworkState(
      loadAndSyncSocialNetworkState({
        activeSeason: 1,
        completedEpisodeIds: [],
        lastPlayedEpisodeId: 1,
        continuityDb: {
          ...buildInitialContinuityDb(),
          lastPlayedEpisodeId: 1,
        },
        fightHistory: [],
      })
    );
    setCash(0);
    setDramaMeter(0);
    setPopularityMeter(0);
    setInfluenceMeter(0);
    setShadeTokens(0);
    setTeaTokens(0);
    setShowHomeScreen(false);
    window.requestAnimationFrame(() => {
      if (feedContainerRef.current) {
        feedContainerRef.current.style.scrollBehavior = 'auto';
        feedContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
        feedContainerRef.current.style.scrollBehavior = '';
      }
    });
  }, [handleUnlockAudio, hasFullGame, storyProgression]);

  // Restore validated Save Backup Code cleanly across devices/browsers without corrupting state
  const handleRestoreSavePayload = useCallback(
    (payload: SaveBackupPayload) => {
      audioEngine.stopSpeech();
      programmaticScrollUntilRef.current = Date.now() + 1000;

      const restoredSeason = Math.max(1, Math.min(25, payload.activeSeason));
      const restoredReelIdx = Math.max(0, Math.min(11, payload.activeReelIndex));
      const restoredCash = sanitizeCurrency(payload.cash, 35000);

      activeSeasonRef.current = restoredSeason;
      activeReelIndexRef.current = restoredReelIdx;
      completedEpisodesRef.current = payload.completedEpisodes;
      seasonNewGirlChoicesRef.current = payload.seasonNewGirlChoices;
      lockedNewGirlSeasonsRef.current = payload.lockedNewGirlSeasons;
      seasonNewGirlEntrancePlayedRef.current = payload.seasonNewGirlEntrancePlayed;

      setFeedFilter('episodes');
      setActiveSeason(restoredSeason);
      setActiveReelIndex(restoredReelIdx);
      setCompletedEpisodes(payload.completedEpisodes);
      setWatchedShowdowns(payload.watchedShowdowns);
      setUnlockedSeasons(payload.unlockedSeasons);
      setPurchasedEpisodes(payload.purchasedEpisodes);
      setHasSeasonPass(payload.hasSeasonPass);
      setHasCastingPass(payload.hasCastingPass);
      setHasFranchisePass(payload.hasFranchisePass);
      setHasVipPass(Boolean(payload.hasVipPass || payload.hasFranchisePass));
      setAdFreeUnlocked(
        Boolean(payload.adFreeUnlocked || payload.hasVipPass || payload.hasFranchisePass)
      );
      if (payload.hasBehindTheScenes) {
        setStripeEntitlements((prev) => ({
          ...prev,
          hasBehindTheScenes: true,
          ownedProductIds: prev.ownedProductIds.includes('b2b_behind_the_scenes')
            ? prev.ownedProductIds
            : [...prev.ownedProductIds, 'b2b_behind_the_scenes'],
        }));
      }
      if (payload.playerChoices && typeof payload.playerChoices === 'object') {
        setPlayerChoices(payload.playerChoices);
      }
      if (payload.relationshipsSummary && typeof payload.relationshipsSummary === 'object') {
        setRelationships((prev) => {
          const next = { ...prev };
          Object.entries(payload.relationshipsSummary!).forEach(([cid, summary]) => {
            const existing = next[cid as CharacterId];
            if (!existing || !summary) return;
            next[cid as CharacterId] = {
              ...existing,
              friendship: summary.friendship,
              rivalry: summary.rivalry,
              trust: summary.trust,
              respect: summary.respect,
              inAlliance: summary.inAlliance,
              eliminated: summary.eliminated,
            };
          });
          return next;
        });
      }
      setCash(restoredCash);
      setShadeTokens(sanitizeCurrency(payload.shadeTokens, 5));
      setTeaTokens(sanitizeCurrency(payload.teaTokens, 5));
      setDramaMeter(payload.dramaMeter);
      setPopularityMeter(payload.popularityMeter);
      setInfluenceMeter(payload.influenceMeter);
      setUnlockedUpgrades(payload.unlockedUpgrades);
      setSeasonNewGirlChoices(payload.seasonNewGirlChoices);
      setLockedNewGirlSeasons(payload.lockedNewGirlSeasons);
      setSeasonNewGirlEntrancePlayed(payload.seasonNewGirlEntrancePlayed);
      setEliminatedCastIds(payload.eliminatedCastIds);
      setContinuityDb((prev) => ({
        ...prev,
        lastPlayedEpisodeId: payload.currentEpisodeId,
      }));

      flushCriticalCheckpointNow({
        activeSeason: restoredSeason,
        activeReelIndex: restoredReelIdx,
        feedFilter: 'episodes',
        completedEpisodes: payload.completedEpisodes,
        watchedShowdowns: payload.watchedShowdowns,
        lastPlayedEpisodeId: payload.currentEpisodeId,
        unlockedSeasons: payload.unlockedSeasons,
        purchasedEpisodes: payload.purchasedEpisodes,
        hasSeasonPass: payload.hasSeasonPass,
        hasCastingPass: payload.hasCastingPass,
        hasFranchisePass: payload.hasFranchisePass,
        hasVipPass: Boolean(payload.hasVipPass || payload.hasFranchisePass),
        adFreeUnlocked: Boolean(
          payload.adFreeUnlocked || payload.hasVipPass || payload.hasFranchisePass
        ),
        shadeTokens: sanitizeCurrency(payload.shadeTokens, 5),
        teaTokens: sanitizeCurrency(payload.teaTokens, 5),
        seasonNewGirlChoices: payload.seasonNewGirlChoices,
        lockedNewGirlSeasons: payload.lockedNewGirlSeasons,
        seasonNewGirlEntrancePlayed: payload.seasonNewGirlEntrancePlayed,
        cashOverride: restoredCash,
        unlockedUpgradesOverride: payload.unlockedUpgrades,
      });

      setShowHomeScreen(false);
      setShowHomeMenu(false);
      alignFeedToSavedReel(restoredReelIdx);
      setNetworkNotice(
        `Save restored: Season ${restoredSeason} · ${payload.completedEpisodes.length} episode(s) completed.`
      );
      window.setTimeout(() => setNetworkNotice(null), 5000);
    },
    [alignFeedToSavedReel, flushCriticalCheckpointNow]
  );

  // Switch season and jump directly to a specific Episode Reel in the vertical feed
  const handleSelectActiveSeason = useCallback(
    (seasonNum: number) => {
      const seasonEps = getEpisodesBySeason(seasonNum);
      if (seasonEps[0] && !checkEpisodeUnlockedLive(seasonEps[0].id)) {
        audioEngine.stopSpeech();
        setNetworkNotice(
          'First 2 Seasons (Seasons 1 & 2) are free! Unlock the Full Game ($9.99) to access Seasons 3–25.'
        );
        setShowStripeStore(true);
        return;
      }

      handleUnlockAudio();
      programmaticScrollUntilRef.current = Date.now() + 850;
      audioEngine.stopSpeech();
      if (reactionClearTimerRef.current !== null) {
        window.clearTimeout(reactionClearTimerRef.current);
        reactionClearTimerRef.current = null;
      }
      setLiveReactionOverride(null);

      const nextFilter = feedFilterRef.current === 'showdowns' ? 'episodes' : feedFilterRef.current;
      if (nextFilter !== feedFilterRef.current) {
        setFeedFilter(nextFilter);
      }

      const firstUnwatched =
        seasonEps.find((e) => !completedEpisodesRef.current.includes(e.id)) ||
        seasonEps[0];
      const epOffset = firstUnwatched ? Math.max(0, firstUnwatched.episodeInSeason - 1) : 0;
      const targetReelIdx = epOffset;

      if (
        !showHomeScreen &&
        seasonNum !== activeSeasonRef.current &&
        seasonEps[0] &&
        !completedEpisodesRef.current.includes(seasonEps[0].id)
      ) {
        if (!hasLockedNewGirlForSeason(seasonNum)) {
          dismissedNewGirlPromptSeasonsRef.current.delete(seasonNum);
          setAuditionsModalState(null);
          setActiveNewGirlModalSeason(seasonNum);
        } else {
          setAuditionsModalState(null);
          setActiveNewGirlModalSeason(null);
          const savedNewGirlId = getSavedNewGirlForSeason(seasonNum);
          if (
            savedNewGirlId &&
            !seasonNewGirlEntrancePlayedRef.current[seasonNum]
          ) {
            triggerMansionEntranceRef.current(
              savedNewGirlId,
              false,
              undefined,
              seasonNum
            );
          }
        }
      }

      setActiveSeason(seasonNum);
      setActiveReelIndex(targetReelIdx);
      if (firstUnwatched) {
        setContinuityDb((prev) => ({
          ...prev,
          lastPlayedEpisodeId: firstUnwatched.id,
        }));
      }
      alignFeedToSavedReel(targetReelIdx);
    },
    [
      alignFeedToSavedReel,
      checkEpisodeUnlockedLive,
      getSavedNewGirlForSeason,
      handleUnlockAudio,
      hasLockedNewGirlForSeason,
      showHomeScreen,
    ]
  );

  const handleJumpToEpisodeReel = useCallback(
    (ep: EpisodeData) => {
      handleUnlockAudio();
      if (!checkEpisodeUnlockedLive(ep.id)) {
        audioEngine.stopSpeech();
        setNetworkNotice(
          'First 2 Seasons (Seasons 1 & 2) are free! Unlock the Full Game ($9.99) to play Seasons 3–25.'
        );
        setShowStripeStore(true);
        return;
      }
      programmaticScrollUntilRef.current = Date.now() + 850;
      audioEngine.stopSpeech();
      if (reactionClearTimerRef.current !== null) {
        window.clearTimeout(reactionClearTimerRef.current);
        reactionClearTimerRef.current = null;
      }
      setLiveReactionOverride(null);

      // If starting Episode 1 of a brand-new season:
      // - bypass selection if New Girl is already locked & auto-spawn her mansion entrance;
      // - otherwise open Pre-Season selection once.
      if (
        ep.episodeInSeason === 1 &&
        ep.season !== activeSeasonRef.current &&
        !completedEpisodesRef.current.includes(ep.id)
      ) {
        if (!hasLockedNewGirlForSeason(ep.season)) {
          dismissedNewGirlPromptSeasonsRef.current.delete(ep.season);
          setAuditionsModalState(null);
          setActiveNewGirlModalSeason(ep.season);
        } else {
          setAuditionsModalState(null);
          setActiveNewGirlModalSeason(null);
          const savedNewGirlId = getSavedNewGirlForSeason(ep.season);
          if (
            savedNewGirlId &&
            !seasonNewGirlEntrancePlayedRef.current[ep.season]
          ) {
            triggerMansionEntranceRef.current(
              savedNewGirlId,
              false,
              undefined,
              ep.season
            );
          }
        }
      }

      const nextFilter: FeedFilter = 'episodes';
      const seasonEps = getEpisodesBySeason(ep.season);
      const epPos = Math.max(
        0,
        seasonEps.findIndex((item) => item.id === ep.id)
      );
      const targetIdx = epPos;

      setShowHomeScreen(false);
      setHubDrawerTab(null);
      setFeedFilter(nextFilter);
      setActiveSeason(ep.season);
      setActiveReelIndex(targetIdx);
      // NEVER auto-reset beatIndex to 0 when navigating to an episode!
      // Users explicitly click "Replay Episode" when they want to replay from the beginning.
      setContinuityDb((prev) => ({
        ...prev,
        lastPlayedEpisodeId: ep.id,
      }));
      audioEngine.setVenueBpm(VENUES[ep.venueId]?.bpm ?? 92);
      alignFeedToSavedReel(targetIdx);
    },
    [
      alignFeedToSavedReel,
      checkEpisodeUnlockedLive,
      getSavedNewGirlForSeason,
      handleUnlockAudio,
      hasLockedNewGirlForSeason,
    ]
  );

  const handleLaunchShowdownVenue = useCallback(
    (venueId: VenueId) => {
      handleUnlockAudio();
      programmaticScrollUntilRef.current = Date.now() + 850;
      audioEngine.stopSpeech();
      if (reactionClearTimerRef.current !== null) {
        window.clearTimeout(reactionClearTimerRef.current);
        reactionClearTimerRef.current = null;
      }
      setLiveReactionOverride(null);
      const showdownVenues = VENUE_ORDER.filter((vid) => Boolean(VENUE_ACTION_SCENES[vid]));
      const targetIdx = Math.max(0, showdownVenues.indexOf(venueId));
      setShowHomeScreen(false);
      setHubDrawerTab(null);
      setFeedFilter('showdowns');
      setActiveReelIndex(targetIdx);
      audioEngine.setVenueBpm(VENUES[venueId]?.bpm ?? 92);
      alignFeedToSavedReel(targetIdx);
    },
    [alignFeedToSavedReel, handleUnlockAudio]
  );

  const currentReel = allReels[activeReelIndex];
  const currentPlayingEpisodeId = useMemo(() => {
    if (currentReel?.episode) return currentReel.episode.id;
    // In interleaved mode on a showdown slide, associate with the preceding episode in the season
    for (let idx = activeReelIndex - 1; idx >= 0; idx--) {
      if (allReels[idx]?.episode) return allReels[idx].episode!.id;
    }
    return activeSeasonEpisodes[0]?.id;
  }, [activeReelIndex, activeSeasonEpisodes, allReels, currentReel]);

  // Keep the active episode pill visible in the horizontal Live Season & Episode Now-Playing Strip
  useEffect(() => {
    const strip = episodeStripRef.current;
    if (!strip || !currentPlayingEpisodeId) return;
    const activeChip = strip.querySelector<HTMLElement>(
      `[data-ep-chip="${currentPlayingEpisodeId}"]`
    );
    if (activeChip) {
      activeChip.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [currentPlayingEpisodeId]);

  // Story cutscenes are driven strictly by the single-source-of-truth sequential beatIndex timeline
  // inside StoryProgressionContext so they can NEVER accidentally re-trigger or reset beatIndex.

  const homeResumeEpisode = useMemo(() => {
    const activeEp = allReels[activeReelIndex]?.episode;
    if (activeEp) return activeEp;
    const lpId = continuityDb.lastPlayedEpisodeId;
    const lastPlayedInSeason = activeSeasonEpisodes.find((e) => e.id === lpId);
    if (lastPlayedInSeason) return lastPlayedInSeason;
    return (
      activeSeasonEpisodes.find((e) => !completedEpisodes.includes(e.id)) ||
      activeSeasonEpisodes[0] ||
      null
    );
  }, [
    activeReelIndex,
    activeSeasonEpisodes,
    allReels,
    completedEpisodes,
    continuityDb.lastPlayedEpisodeId,
  ]);

  return (
    <div
      onClick={handleUnlockAudio}
      onTouchStart={handleUnlockAudio}
      className="relative w-full h-[100dvh] bg-[#07050c] text-white overflow-hidden select-none lg:flex lg:justify-center"
    >
      {/* Responsive Theater-Style Stage Frame (Full-Bleed on Phone/Tablet, Centered 1200px Studio Frame on Desktop > 1024px) */}
      <div className="relative w-full h-[100dvh] lg:max-w-[1200px] bg-[#09070d] lg:border-x lg:border-white/10 lg:shadow-[0_0_90px_rgba(0,0,0,0.9)] overflow-hidden">
      {/* Clear User-Facing Notice Banner for Payment/Network/Economy Errors */}
      {networkNotice && (
        <div className="fixed top-[calc(52px+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[95] w-[calc(100%-24px)] max-w-md px-3.5 py-2.5 rounded-xl bg-[#1a0f26]/95 border border-amber-400/60 shadow-2xl flex items-center justify-between gap-2 text-xs font-semibold text-amber-100 backdrop-blur-md">
          <span>{networkNotice}</span>
          <button
            type="button"
            onClick={() => setNetworkNotice(null)}
            className="min-w-[44px] min-h-[44px] p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white shrink-0 flex items-center justify-center"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top TikTok-Style Compact Navigation & Economy Header (Safe-Area Aware; hides cleanly during movie cutscenes) */}
      <header
        className={`absolute top-0 inset-x-0 z-40 pt-[env(safe-area-inset-top)] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] sm:px-4 bg-gradient-to-b from-[#07050a]/95 via-[#07050a]/88 to-[#07050a]/65 border-b border-white/10 transition-opacity duration-300 ${
          activeCutsceneModal.open ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
        }`}
      >
        <div className="min-h-[46px] sm:min-h-[48px] flex items-center justify-between gap-1 sm:gap-3">
        {/* Left: Pinned Brand, Home & Menu (never clip off left edge) + Season Switcher & Feed Tabs */}
        <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-1 overflow-hidden">
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const now = Date.now();
                const recent = logoClickTimestampsRef.current.filter((ts) => now - ts < 750);
                recent.push(now);
                logoClickTimestampsRef.current = recent;
                if (recent.length >= 3) {
                  logoClickTimestampsRef.current = [];
                  setShowQARunner(true);
                  return;
                }
                handleUnlockAudio();
                audioEngine.stopSpeech();
                if (showHomeScreen) {
                  handleResumeGame();
                } else {
                  setShowHomeScreen(true);
                  setShowHomeMenu(false);
                }
              }}
              title="Baddies to Boardrooms Home"
              className="hidden sm:inline-flex items-center min-h-[36px] font-display font-black text-xs sm:text-sm tracking-tight text-white shrink-0 hover:text-[#f472b6] transition-colors whitespace-nowrap"
            >
              <span>
                B2B<span className="text-[#ec4899]">.TV</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleUnlockAudio();
                audioEngine.stopSpeech();
                if (showHomeScreen) {
                  handleResumeGame();
                } else {
                  setShowHomeScreen(true);
                  setShowHomeMenu(false);
                }
              }}
              title={showHomeScreen ? 'Resume Episode Feed' : 'Go to Game Homepage'}
              aria-label={showHomeScreen ? 'Resume Episode Feed' : 'Go to Game Homepage'}
              className={`min-h-[38px] min-w-[38px] sm:min-h-[36px] sm:min-w-0 px-2 sm:px-2.5 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 transition-all shrink-0 whitespace-nowrap ${
                showHomeScreen
                  ? 'bg-gradient-to-r from-[#ec4899] to-[#db2777] text-white ring-1 ring-white/30'
                  : 'bg-[#1a1128]/90 hover:bg-[#27193d] border border-white/20 text-slate-200 hover:text-white'
              }`}
            >
              <Home className="w-3.5 h-3.5 text-pink-300 shrink-0" />
              <span className="hidden min-[480px]:inline">{showHomeScreen ? 'Show' : 'Home'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleUnlockAudio();
                audioEngine.stopSpeech();
                setShowHomeMenu((prev) => !prev);
              }}
              title="Open Home Navigation Menu"
              aria-label="Open Home Navigation Menu"
              className={`min-h-[38px] min-w-[38px] sm:min-h-[36px] sm:min-w-0 px-2 sm:px-2.5 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 transition-all shrink-0 whitespace-nowrap ${
                showHomeMenu
                  ? 'bg-purple-600 text-white'
                  : 'bg-[#1a1128]/90 hover:bg-[#27193d] border border-white/20 text-slate-200 hover:text-white'
              }`}
            >
              <Menu className="w-3.5 h-3.5 text-purple-300 shrink-0" />
              <span className="hidden md:inline">Menu</span>
            </button>

            <button
              type="button"
              onClick={() => setHubDrawerTab('episodes')}
              title="Browse All 4 Generations · 25 Seasons · 300 Episodes"
              className="min-h-[38px] sm:min-h-[36px] px-2 rounded-lg bg-[#1a1128]/90 hover:bg-[#27193d] border border-[#ec4899]/45 text-[10.5px] sm:text-[11px] font-mono-num font-extrabold text-[#f472b6] flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>
                S{String(activeSeason).padStart(2, '0')}·G{activeSeasonMeta.generation}
              </span>
            </button>
          </div>

          <nav className="hidden md:flex items-center gap-1 lg:gap-2 text-[11px] lg:text-xs font-bold min-w-0 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'episodes', label: 'Episodes' },
                { id: 'showdowns', label: 'Showdowns' },
              ] as const
            ).map((tabItem) => {
              const isTabActive = !showHomeScreen && feedFilter === tabItem.id;
              return (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={() => {
                    handleUnlockAudio();
                    programmaticScrollUntilRef.current = Date.now() + 750;
                    audioEngine.stopSpeech();
                    if (reactionClearTimerRef.current !== null) {
                      window.clearTimeout(reactionClearTimerRef.current);
                      reactionClearTimerRef.current = null;
                    }
                    setLiveReactionOverride(null);
                    setShowHomeScreen(false);
                    setShowHomeMenu(false);
                    setFeedFilter(tabItem.id);

                    const currentEpId = currentPlayingEpisodeId;
                    let nextIdx = 0;
                    if (tabItem.id === 'episodes' && currentEpId) {
                      const epIdx = activeSeasonEpisodes.findIndex((e) => e.id === currentEpId);
                      nextIdx = epIdx >= 0 ? epIdx : 0;
                    }
                    setActiveReelIndex(nextIdx);
                    alignFeedToSavedReel(nextIdx);
                  }}
                  className={`h-[28px] sm:h-[30px] px-1.5 transition-colors relative whitespace-nowrap shrink-0 cursor-pointer ${
                    isTabActive
                      ? 'text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tabItem.label}
                  {isTabActive && (
                    <span className="absolute bottom-0 inset-x-1 h-0.5 bg-[#ec4899] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Compact Tabular Economy + Responsive Essential Quick Actions (Zero Overlap Guaranteed at Every Width) */}
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          <div
            title="Drama Tokens (Shade & Tea)"
            className="hidden xl:flex h-[34px] px-2 rounded-lg bg-[#161024]/90 border border-white/15 items-center text-[10px] font-mono-num font-bold text-[#f472b6] whitespace-nowrap shrink-0"
          >
            {shadeTokens}S·{teaTokens}T
          </div>

          <button
            type="button"
            onClick={() => {
              handleUnlockAudio();
              audioEngine.stopSpeech();
              setAuditionsModalState({
                seasonNumber: activeSeason,
                isPreSeasonAutoOpen: false,
              });
            }}
            title="Open Season Auditions, Create Custom Bad Girls & Cast Upcoming Seasons"
            className="hidden lg:flex h-[34px] px-2.5 rounded-lg bg-[#ec4899] hover:bg-[#db2777] text-[11px] font-extrabold text-white items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Video className="w-3 h-3 shrink-0" />
            <span>Auditions</span>
          </button>

          <button
            type="button"
            onClick={() => setHubDrawerTab('roster')}
            title="Meet All Baddies to Boardrooms Icons & Custom Cast"
            className="hidden xl:flex h-[34px] px-2.5 rounded-lg bg-[#161022]/90 hover:bg-[#231936] border border-white/15 text-[11px] font-bold text-white items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Users className="w-3 h-3 text-[#f472b6] shrink-0" />
            <span>Cast</span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleUnlockAudio();
              setShowSocialNetwork(true);
            }}
            title="Baddies to Boardrooms Social Network — Boardroom Tea, Profiles, DMs & Rumors"
            className="hidden xl:flex relative h-[34px] px-2.5 rounded-lg bg-[#161022]/90 hover:bg-[#231936] border border-[#f472b6]/40 text-[11px] font-bold text-[#f472b6] items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Globe className="w-3 h-3 text-[#f472b6] shrink-0" />
            <span>Feed</span>
            {socialNetworkUnreadCount > 0 && (
              <span className="px-1 rounded-full bg-[#ec4899] text-white text-[9px] font-black font-mono-num">
                {socialNetworkUnreadCount > 9 ? '9+' : socialNetworkUnreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              handleUnlockAudio();
              soundEngine.playDialogueAdvance();
              setMansionTeaTab('feed');
              setMansionTeaThreadId(null);
              setActiveMansionTeaBanner(null);
              setShowMansionTeaPhone(true);
            }}
            title="Mansion Tea — Smartphone Feed, Live Texts, Player Calls & Split-Screen Dual Calls"
            aria-label="Open Mansion Tea Smartphone"
            className="flex relative min-h-[38px] sm:min-h-[36px] px-2 sm:px-2.5 rounded-lg bg-gradient-to-r from-[#28103a] via-[#1c0c2b] to-[#2e0f35] hover:from-[#36164e] hover:to-[#3f1448] border border-rose-400/55 text-[11px] font-extrabold text-rose-200 items-center gap-1.5 whitespace-nowrap shrink-0 shadow-[0_0_12px_rgba(244,63,94,0.22)] transition-all"
          >
            <Smartphone className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span className="hidden sm:inline">Mansion Tea</span>
            <span className="sm:hidden">Tea</span>
            {mansionTeaUnreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[9.5px] font-black font-mono-num flex items-center justify-center ring-2 ring-[#0b0712] shadow-md">
                {mansionTeaUnreadCount > 9 ? '9+' : mansionTeaUnreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              handleUnlockAudio();
              audioEngine.stopSpeech();
              setShowAfterDarkHub(true);
            }}
            title="Baddies After Dark — Exclusive Reality-TV Streaming Network"
            aria-label="Open Baddies After Dark TV Network"
            className="flex relative min-h-[38px] sm:min-h-[36px] px-2 sm:px-2.5 rounded-lg bg-[#1c0c2b]/95 hover:bg-[#2a1240] border border-[#f472b6]/50 text-[11px] font-bold text-[#f472b6] items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Tv className="w-3.5 h-3.5 text-[#f472b6] shrink-0" />
            <span className="hidden xl:inline">After Dark</span>
            {afterDarkNewCount > 0 && (
              <span className="px-1 rounded-full bg-amber-400 text-[#0a0711] text-[9px] font-black font-mono-num">
                {afterDarkNewCount > 9 ? '9+' : afterDarkNewCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleToggleMute();
            }}
            aria-label={isMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
            title={isMuted ? 'SFX Muted — Click to Unmute' : 'SFX On — Click to Mute'}
            className={`min-h-[38px] min-w-[38px] sm:min-h-[36px] sm:min-w-0 px-2 rounded-lg inline-flex items-center justify-center gap-1 border text-[11px] font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isMuted
                ? 'bg-rose-500/20 border-rose-400/60 text-rose-300 hover:text-white'
                : 'bg-[#161022]/90 hover:bg-[#231936] border-emerald-400/45 text-emerald-300 hover:text-white'
            }`}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
            ) : (
              <Volume2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
            )}
            <span className="hidden lg:inline">{isMuted ? 'Muted' : 'SFX'}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleToggleBackgroundMusic();
            }}
            aria-label={musicMuted ? 'Unmute Background Music' : 'Mute Background Music'}
            title={
              musicMuted
                ? 'Background Music Muted — Click to Unmute'
                : `Background Music On (${backgroundMusicEngine.getZoneDisplayLabel()}) — Click to Mute`
            }
            className={`relative min-h-[38px] min-w-[38px] sm:min-h-[36px] sm:min-w-[36px] px-2 rounded-lg inline-flex items-center justify-center border text-[11px] font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              musicMuted
                ? 'bg-rose-500/20 border-rose-400/60 text-rose-300 hover:text-white'
                : 'bg-[#161022]/90 hover:bg-[#231936] border-[#f472b6]/50 text-[#f472b6] hover:text-white'
            }`}
          >
            <Music className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
            {musicMuted && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute w-5 h-[2px] bg-rose-400 rotate-45 rounded-full"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowAudioControls((s) => !s)}
            aria-label="Open Settings, Audio Controls, Save Backup & Support"
            title="Settings, Audio Controls, Save Backup, Tutorial & Support"
            className={`min-h-[38px] min-w-[38px] sm:min-h-[36px] sm:min-w-[36px] px-2 rounded-lg inline-flex items-center justify-center border text-[11px] font-extrabold transition-all whitespace-nowrap shrink-0 ${
              showAudioControls
                ? 'bg-[#ec4899] border-[#ec4899] text-white shadow-[0_0_12px_rgba(236,72,153,0.45)]'
                : 'bg-[#161022]/90 hover:bg-[#231936] border-white/20 text-sky-300 hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.stopSpeech();
              setShowHelpCenter(true);
            }}
            aria-label="Open Help Center & FAQ"
            title="Help Center & FAQ"
            className={`min-h-[38px] min-w-[38px] sm:min-h-[36px] sm:min-w-[36px] px-2 rounded-lg inline-flex items-center justify-center border text-[11px] font-extrabold transition-all whitespace-nowrap shrink-0 ${
              showHelpCenter
                ? 'bg-[#ec4899] border-[#ec4899] text-white shadow-[0_0_12px_rgba(236,72,153,0.45)]'
                : 'bg-[#161022]/90 hover:bg-[#231936] border-[#ec4899]/40 text-[#f472b6] hover:text-white'
            }`}
          >
            <HelpCircle className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
          </button>

          {/* Desktop Quick Prev / Next Reel Scroll Buttons */}
          <div className="hidden lg:flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={activeReelIndex <= 0}
              onClick={() => scrollToReel(activeReelIndex - 1)}
              title="Previous Story Reel (Up Arrow)"
              className="w-7 h-7 rounded-lg bg-[#161022]/90 border border-white/15 flex items-center justify-center text-white disabled:opacity-35 hover:border-[#ec4899]"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={activeReelIndex >= allReels.length - 1}
              onClick={() => scrollToReel(activeReelIndex + 1)}
              title="Next Story Reel (Down Arrow)"
              className="w-7 h-7 rounded-lg bg-[#161022]/90 border border-white/15 flex items-center justify-center text-white disabled:opacity-35 hover:border-[#ec4899]"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        </div>
      </header>

      {/* Reality-TV New Girl Arrival Broadcast Chiron / Banner */}
      {newGirlAnnouncement && (
        <div className="fixed top-[calc(58px+env(safe-area-inset-top))] inset-x-2 sm:inset-x-6 z-50 max-w-2xl mx-auto bg-gradient-to-r from-[#170e28] via-[#24133b] to-[#170e28] border-2 border-amber-400 rounded-2xl p-3 shadow-2xl flex items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-3">
            {newGirlAnnouncement.characterId ? (
              <CastPortraitImg
                characterId={newGirlAnnouncement.characterId}
                alt={newGirlAnnouncement.name}
                seasonNumber={newGirlAnnouncement.seasonNumber}
                equippedOutfitId={relationships[newGirlAnnouncement.characterId]?.activeOutfitId}
                fallbackSrc={newGirlAnnouncement.portraitUrl}
                className="w-12 h-12 rounded-xl object-cover object-top border-2 border-amber-400 shrink-0"
              />
            ) : (
              <img
                src={newGirlAnnouncement.portraitUrl}
                alt={newGirlAnnouncement.name}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.opacity = '0';
                }}
                className="w-12 h-12 rounded-xl object-cover border-2 border-amber-400 shrink-0 bg-[#1a1128]"
              />
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-black font-black text-[10px] uppercase tracking-wider">
                  🚨 NEW GIRL ENTERING HOUSE
                </span>
                <span className="text-[11px] font-mono text-amber-200">
                  Season {newGirlAnnouncement.seasonNumber}
                </span>
              </div>
              <div className="text-sm font-black text-white">
                {newGirlAnnouncement.name} <span className="text-[#f472b6]">("{newGirlAnnouncement.moniker}")</span>
              </div>
              <div className="text-[11px] text-slate-300">
                {newGirlAnnouncement.hometown} · Walking in and introducing herself before Episode 1!
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNewGirlAnnouncement(null)}
            className="min-w-[44px] min-h-[44px] p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white shrink-0 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Smooth Horizontal Touch-Scrollable Season & Episode Selector Strip (E01–E12 · 44px Tap Targets) */}
      <div
        className={`absolute top-[calc(47px+env(safe-area-inset-top))] sm:top-[calc(49px+env(safe-area-inset-top))] inset-x-0 z-30 pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] sm:px-4 bg-[#09070d]/88 backdrop-blur-md border-b border-white/10 transition-opacity duration-300 ${
          activeCutsceneModal.open ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
        }`}
      >
        <div className="flex items-center gap-1.5 sm:gap-2 min-h-[44px]">
          <button
            type="button"
            onClick={() => setHubDrawerTab('episodes')}
            className="hidden sm:flex shrink-0 min-h-[44px] sm:min-h-[34px] items-center gap-1 px-2 py-1 rounded-md bg-[#171124] hover:bg-[#231936] border border-[#ec4899]/40 text-[10px] sm:text-[11px] font-mono-num font-extrabold whitespace-nowrap"
          >
            <span className="text-[#f472b6]">
              S{String(activeSeason).padStart(2, '0')}·G{activeSeasonMeta.generation}
            </span>
            <span className="hidden lg:inline text-white truncate max-w-[130px]">
              {activeSeasonMeta.title}
            </span>
            <span className="text-white/30">·</span>
            <span
              className={
                isActiveSeasonFullyWatched ? 'text-emerald-400' : 'text-emerald-300'
              }
            >
              {isActiveSeasonFullyWatched
                ? '✓ ALL'
                : `${activeSeasonWatchedCount}/12`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const firstEp = activeSeasonEpisodes[0];
              if (firstEp && !checkEpisodeUnlockedLive(firstEp.id)) {
                audioEngine.stopSpeech();
                setShowStripeStore(true);
                return;
              }
              setActiveNewGirlModalSeason(activeSeason);
            }}
            className="shrink-0 min-h-[44px] sm:min-h-[34px] flex items-center gap-1 px-2 py-1 rounded-md bg-gradient-to-r from-fuchsia-600 via-pink-600 to-rose-600 hover:from-fuchsia-500 hover:to-rose-500 text-white border border-pink-300/40 text-[10px] sm:text-[11px] font-extrabold transition-all whitespace-nowrap"
            title="Choose or View Season New Girl"
          >
            <DoorOpen className="w-3.5 h-3.5 text-pink-200 shrink-0" />
            <span className="hidden sm:inline">
              {seasonNewGirlChoices[activeSeason]
                ? `New Girl: ${CAST_ROSTER[seasonNewGirlChoices[activeSeason]]?.name || 'Selected'}`
                : `S${activeSeason} New Girl`}
            </span>
            <span className="sm:hidden">New Girl</span>
          </button>

          {/* Smooth Horizontal Touch-Scrollable Episode Pills (Phone, Tablet & Desktop) */}
          <div
            ref={episodeStripRef}
            className="flex flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar touch-scroll-x"
          >
            {activeSeasonEpisodes.map((ep) => {
              const isPlaying =
                feedFilter !== 'showdowns' && currentPlayingEpisodeId === ep.id;
              const isWatched = completedEpisodes.includes(ep.id);
              const isUnlocked = isEpisodeUnlockedForPlay(ep.id);

              return (
                <button
                  key={ep.id}
                  type="button"
                  data-ep-chip={ep.id}
                  onClick={() => handleJumpToEpisodeReel(ep)}
                  title={`${ep.code}: ${ep.title}${
                    isWatched
                      ? ' (Watched)'
                      : !isUnlocked
                        ? ' (Full Game · $9.99)'
                        : ''
                  }`}
                  className="shrink-0 min-h-[44px] flex items-center group"
                >
                  <span
                    className={`px-2.5 py-1.5 sm:px-2 sm:py-1 rounded-md text-[11px] sm:text-[10.5px] font-mono-num font-bold border transition-all flex items-center gap-1 whitespace-nowrap ${
                      isPlaying
                        ? 'bg-[#ec4899] border-[#ec4899] text-white shadow'
                        : isWatched
                          ? 'bg-emerald-950/85 border-emerald-400/50 text-emerald-300 group-hover:border-emerald-300'
                          : !isUnlocked
                            ? 'bg-[#140e20]/90 border-amber-400/35 text-amber-200/90 group-hover:border-amber-300 group-hover:text-white'
                            : 'bg-[#140e20]/90 border-white/15 text-slate-200 group-hover:border-white/35 group-hover:text-white'
                    }`}
                  >
                    {!isUnlocked && !isPlaying && (
                      <Lock className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                    )}
                    <span>E{String(ep.episodeInSeason).padStart(2, '0')}</span>
                    <span className="hidden xl:inline font-sans font-semibold max-w-[88px] truncate">
                      {ep.title}
                    </span>
                    {isPlaying && (
                      <span className="text-[8.5px] font-extrabold uppercase bg-black/25 px-1 rounded">
                        LIVE
                      </span>
                    )}
                    {isWatched && !isPlaying && (
                      <span className="text-[9px] font-extrabold text-emerald-400">✓</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full-Screen Vertical Snap-Scrollable TikTok Story Feed */}
      <main
        ref={feedContainerRef}
        className="w-full h-[100dvh] overflow-y-scroll snap-y snap-mandatory no-scrollbar scroll-smooth"
      >
        {allReels.map((reel, idx) => {
          return (
            <StoryReelSlide
              key={reel.id}
              reelId={reel.id}
              reelIndex={idx}
              totalReels={allReels.length}
              isActiveSlide={activeReelIndex === idx && !isAnyOverlayOpen}
              isCurrentReelSelected={activeReelIndex === idx}
              isPausedForCutscene={activeCutsceneModal.open}
              onTriggerTimelineCutscene={handleTriggerTimelineCutscene}
              onEpisodeExplicitReplay={handleEpisodeExplicitReplay}
              isNearViewport={Math.abs(idx - activeReelIndex) <= 2}
              audioUnlocked={audioUnlocked}
              mode={reel.mode}
              episode={reel.episode}
              venueScene={reel.venueScene}
              isPaidUnlocked={reel.episode ? isEpisodeUnlockedForPlay(reel.episode.id) : true}
              isNextEpisodeLocked={Boolean(
                reel.episode &&
                  reel.episode.id < TOTAL_FRANCHISE_EPISODES &&
                  !isEpisodeUnlockedForPlay(reel.episode.id + 1)
              )}
              onOpenVipStore={() => {
                handleUnlockAudio();
                audioEngine.stopSpeech();
                setShowStripeStore(true);
              }}
              isCompleted={
                reel.episode
                  ? completedEpisodes.includes(reel.episode.id)
                  : watchedShowdowns.includes(reel.id)
              }
              previousChoice={
                reel.episode ? playerChoices[String(reel.episode.id)] : undefined
              }
              playerChoices={playerChoices}
              continuityDb={continuityDb}
              relationships={relationships}
              unlockedUpgrades={[]}
              mouthLevel={mouthLevel}
              mouthViseme={mouthViseme}
              speakingSpeakerId={speakingSpeakerId}
              subtitlesEnabled={subtitlesEnabled}
              isMuted={isMuted}
              liveReactionOverride={
                activeReelIndex === idx ? liveReactionOverride : null
              }
              onUnlockAudio={handleUnlockAudio}
              onAdvanceToNextReel={handleAdvanceToNextReel}
              onStepUpToCharacter={handleStepUpToCharacter}
              onTriggerCastFreestyle={handleTriggerCastFreestyle}
              onRecordIntermediateChoice={handleRecordIntermediateChoice}
              onCompleteEpisode={handleCompleteEpisode}
              onCompleteVenueScene={handleCompleteVenueScene}
              onOpenShadeFeed={() => setShowSocialFeed(true)}
              shadeTokens={shadeTokens}
              teaTokens={teaTokens}
              onOpenSocialNetwork={() => {
                handleUnlockAudio();
                setShowSocialNetwork(true);
              }}
              socialNetworkUnreadCount={socialNetworkUnreadCount}
              onOpenHubTab={(tab) => setHubDrawerTab(tab)}
              onOpenEliminationOrConfessional={(tab) => setElimConfModalTab(tab)}
              onToggleMute={handleToggleMute}
              onToggleSubtitles={() => setSubtitlesEnabled((s) => !s)}
              replayTrigger={reelReplayTokens[reel.id] || 0}
              activeSeason={activeSeason}
              onOpenShareModal={() => {
                handleUnlockAudio();
                setShowShareModal(true);
              }}
              onOpenPoetsCorner={({ episode: ep, branch, autoStartTheater = true, onAfterComplete }) => {
                handleUnlockAudio();
                const isReunion = Boolean(
                  ep &&
                    (ep.isReunionEpisode ||
                      ep.episodeInSeason === 12 ||
                      ep.structureType === 'reunion_finale')
                );
                setPoetsCornerState({
                  open: true,
                  initialTab: 'stage',
                  episodeContext: ep,
                  branchContext: branch,
                  autoStartTheater: autoStartTheater ?? true,
                  onAfterComplete: isReunion
                    ? (completedPoemTitle?: string) => {
                        handleUnlockAudio();
                        setComedyStageState({
                          open: true,
                          initialTab: 'stage',
                          episodeContext: ep,
                          branchContext: branch,
                          followedPoetTitle: completedPoemTitle,
                          autoStartTheater: true,
                          onAfterComplete,
                        });
                      }
                    : onAfterComplete,
                });
              }}
              onOpenComedyStage={({ episode: ep, branch, autoStartTheater = true, onAfterComplete }) => {
                handleUnlockAudio();
                setComedyStageState({
                  open: true,
                  initialTab: 'stage',
                  episodeContext: ep,
                  branchContext: branch,
                  autoStartTheater: autoStartTheater ?? true,
                  onAfterComplete,
                });
              }}
              onTriggerCinematicFight={(fight) => setActiveCinematicFight(fight)}
            />
          );
        })}
      </main>
      </div>

      {/* Official Game Homepage Screen */}
      {showHomeScreen && (
        <div
          className={`fixed inset-0 z-30 ${needsLegalGate ? 'pointer-events-none select-none' : ''}`}
          aria-hidden={needsLegalGate || undefined}
        >
          <GameHomeScreen
            activeSeason={activeSeason}
            activeSeasonMeta={activeSeasonMeta}
            activeEpisode={homeResumeEpisode}
            cash={cash}
            completedEpisodes={completedEpisodes}
            hasStartedProgress={hasStartedProgress}
            relationships={relationships}
            isMuted={isMuted}
            subtitlesEnabled={subtitlesEnabled}
            onPlayShow={handleResumeGame}
            onStartNewGame={handleStartNewGame}
            onOpenChat={() => {
              handleUnlockAudio();
              setShowPlayerChatModal(true);
            }}
            onOpenEpisodes={() => {
              handleUnlockAudio();
              setHubDrawerTab('episodes');
            }}
            onOpenAuditions={() => {
              handleUnlockAudio();
              setAuditionsModalState({
                seasonNumber: activeSeason,
                isPreSeasonAutoOpen: false,
              });
            }}
            onOpenRoster={() => {
              handleUnlockAudio();
              setHubDrawerTab('roster');
            }}
            onOpenFamilies={() => {
              handleUnlockAudio();
              setHubDrawerTab('families');
            }}
            onOpenPoetsCorner={() => {
              handleUnlockAudio();
              setPoetsCornerState({
                open: true,
                initialTab: 'stage',
                autoStartTheater: true,
              });
            }}
            onOpenComedyStage={() => {
              handleUnlockAudio();
              setComedyStageState({
                open: true,
                initialTab: 'stage',
                autoStartTheater: true,
              });
            }}
            onOpenMissions={() => {
              handleUnlockAudio();
              setHubDrawerTab('missions');
            }}
            onOpenSocialFeed={() => {
              handleUnlockAudio();
              setShowSocialFeed(true);
            }}
            onOpenSocialNetwork={() => {
              handleUnlockAudio();
              setShowSocialNetwork(true);
            }}
            socialNetworkUnreadCount={socialNetworkUnreadCount}
            onOpenTutorial={() => {
              handleUnlockAudio();
              setShowTutorial(true);
            }}
            onOpenHelpCenter={() => {
              audioEngine.stopSpeech();
              setShowHelpCenter(true);
            }}
            onTriggerFight={() => {
              handleUnlockAudio();
              triggerSpontaneousConfrontation();
            }}
            onTriggerEntrance={() => {
              handleUnlockAudio();
              triggerMansionEntrance();
            }}
            onToggleMute={handleToggleMute}
            onToggleSubtitles={() => setSubtitlesEnabled((s) => !s)}
            onSelectSeason={(seasonNum) => {
              handleUnlockAudio();
              handleSelectActiveSeason(seasonNum);
            }}
            onOpenAudioSettings={() => setShowAudioControls(true)}
            onOpenShare={() => {
              handleUnlockAudio();
              setShowShareModal(true);
            }}
            onOpenVipStore={() => {
              handleUnlockAudio();
              setShowStripeStore(true);
            }}
            isVip={hasFullGame}
            onOpenLegalAgreement={() => {
              audioEngine.stopSpeech();
              setShowLegalAgreementViewer(true);
            }}
            onOpenBaddiesAfterDark={() => {
              handleUnlockAudio();
              audioEngine.stopSpeech();
              setShowAfterDarkHub(true);
            }}
            afterDarkNewCount={afterDarkNewCount}
            onOpenBehindTheScenes={handleRequestOpenBehindTheScenes}
            btsWatchedCount={btsProgress.watchedSceneIds.length}
            btsTotalCount={BTS_SCENES.length}
            hasCompletedAllMainEpisodes={hasCompletedAllMainEpisodes}
            hasBehindTheScenesAccess={hasBehindTheScenesAccess}
            mainCompletedCount={mainCompletedEpisodesCount}
            totalMainEpisodes={TOTAL_FRANCHISE_EPISODES}
            onOpenDailyMissions={() => {
              handleUnlockAudio();
              setDailyMissions((prev) => normalizeDailyMissionsState(prev));
              setShowDailyMissionsModal(true);
            }}
            dailyMissionsClaimableCount={countClaimableDailyMissions(dailyMissions)}
            dailyStreakDays={normalizeDailyMissionsState(dailyMissions).streakDays}
            empirePoints={dailyMissions.empirePoints}
          />
        </div>
      )}

      {showDailyMissionsModal && (
        <DailyMissionsModal
          state={dailyMissions}
          isVip={hasFullGame}
          onClaimMission={(taskId: DailyMissionTaskId) => {
            const nowMs = Date.now();
            const current = normalizeDailyMissionsState(dailyMissions, nowMs);
            if (current.claimed[taskId]) return;
            if (taskId === 'episodeBinge' && current.episodesCompletedToday < 1) return;
            if (taskId === 'powerMove' && current.choicesMadeToday < 3) return;
            if (
              taskId === 'vipStreakBonus' &&
              !(current.claimed.checkIn && current.claimed.episodeBinge && current.claimed.powerMove)
            ) {
              return;
            }
            const reward = getDailyMissionReward(taskId, current.streakDays);
            const nextStreak = taskId === 'checkIn' ? current.streakDays + 1 : current.streakDays;
            setDailyMissions({
              ...current,
              streakDays: nextStreak,
              bestStreak: Math.max(current.bestStreak, nextStreak),
              lastCheckInMs: taskId === 'checkIn' ? nowMs : current.lastCheckInMs,
              empirePoints: current.empirePoints + reward.empirePoints,
              claimed: {
                ...current.claimed,
                [taskId]: true,
              },
            });
            setCash((prev) => sanitizeCurrency(prev + reward.cashBonus, prev));
            audioEngine.playCashChime();
          }}
          onPlayEpisode={() => {
            setShowDailyMissionsModal(false);
            handleResumeGame();
          }}
          onClose={() => setShowDailyMissionsModal(false)}
        />
      )}

      {/* Quick Navigation Home Menu Modal */}
      <GameHomeMenuModal
        isOpen={showHomeMenu}
        activeSeason={activeSeason}
        activeSeasonMeta={activeSeasonMeta}
        isMuted={isMuted}
        subtitlesEnabled={subtitlesEnabled}
        onClose={() => setShowHomeMenu(false)}
        onGoToHome={() => {
          handleUnlockAudio();
          audioEngine.stopSpeech();
          setShowHomeScreen(true);
          setShowHomeMenu(false);
        }}
        onResumeGame={handleResumeGame}
        onOpenEpisodes={() => {
          handleUnlockAudio();
          setHubDrawerTab('episodes');
        }}
        onOpenAuditions={() => {
          handleUnlockAudio();
          setAuditionsModalState({
            seasonNumber: activeSeason,
            isPreSeasonAutoOpen: false,
          });
        }}
        onOpenRoster={() => {
          handleUnlockAudio();
          setHubDrawerTab('roster');
        }}
        onOpenFamilies={() => {
          handleUnlockAudio();
          setHubDrawerTab('families');
        }}
        onOpenPoetsCorner={() => {
          handleUnlockAudio();
          setPoetsCornerState({
            open: true,
            initialTab: 'stage',
            autoStartTheater: true,
          });
        }}
        onOpenComedyStage={() => {
          handleUnlockAudio();
          setComedyStageState({
            open: true,
            initialTab: 'stage',
            autoStartTheater: true,
          });
        }}
        onOpenMissions={() => {
          handleUnlockAudio();
          setHubDrawerTab('missions');
        }}
        onOpenSocialFeed={() => {
          handleUnlockAudio();
          setShowSocialFeed(true);
        }}
        onOpenSocialNetwork={() => {
          handleUnlockAudio();
          setShowSocialNetwork(true);
        }}
        socialNetworkUnreadCount={socialNetworkUnreadCount}
        onOpenBaddiesAfterDark={() => {
          handleUnlockAudio();
          audioEngine.stopSpeech();
          setShowAfterDarkHub(true);
        }}
        afterDarkNewCount={afterDarkNewCount}
        onOpenBehindTheScenes={handleRequestOpenBehindTheScenes}
        btsWatchedCount={btsProgress.watchedSceneIds.length}
        btsTotalCount={BTS_SCENES.length}
        hasCompletedAllMainEpisodes={hasCompletedAllMainEpisodes}
        hasBehindTheScenesAccess={hasBehindTheScenesAccess}
        mainCompletedCount={mainCompletedEpisodesCount}
        totalMainEpisodes={TOTAL_FRANCHISE_EPISODES}
        onOpenTutorial={() => {
          handleUnlockAudio();
          setShowTutorial(true);
        }}
        onOpenHelpCenter={() => {
          audioEngine.stopSpeech();
          setShowHelpCenter(true);
        }}
        onOpenVipStore={() => {
          handleUnlockAudio();
          setShowStripeStore(true);
        }}
        isVip={hasFullGame}
        onTriggerFight={() => {
          handleUnlockAudio();
          triggerSpontaneousConfrontation();
        }}
        onTriggerEntrance={() => {
          handleUnlockAudio();
          triggerMansionEntrance();
        }}
        onOpenAudioSettings={() => setShowAudioControls(true)}
        onToggleMute={handleToggleMute}
        onToggleSubtitles={() => setSubtitlesEnabled((s) => !s)}
        onOpenShare={() => {
          handleUnlockAudio();
          setShowShareModal(true);
        }}
        onOpenLegalAgreement={() => {
          audioEngine.stopSpeech();
          setShowLegalAgreementViewer(true);
        }}
      />

      {/* First-Time 30-Second Onboarding Tutorial Modal (paused until mandatory Legal Agreement is accepted) */}
      {showTutorial && !needsLegalGate && (
        <MiniVisualTutorialModal
          onUnlockAudio={handleUnlockAudio}
          onFinish={() => {
            try {
              localStorage.setItem('bgm_has_completed_tutorial_v1', 'true');
              localStorage.setItem('bgm_visual_tutorial_seen_v1', 'true');
            } catch {
              // ignore storage errors
            }
            setShowTutorial(false);
          }}
        />
      )}

      {/* Mansion ShadeFeed Overlay */}
      {showSocialFeed && (
        <SocialShadeFeed
          posts={socialPosts}
          relationships={relationships}
          fightHistory={fightHistory}
          activeSeason={activeSeason}
          onToggleLike={handleToggleLikePost}
          onAddComment={handleAddComment}
          onCreatePlayerPost={handleCreatePlayerPost}
          onReplayFight={(record, slowMo) => {
            setActiveCinematicFight({
              id: record.id,
              fighter1Id: record.fighter1Id,
              fighter2Id: record.fighter2Id,
              venueId: record.venueId,
              seasonNumber: record.seasonNumber,
              episodeNumber: record.episodeNumber,
              headline: record.headline,
              cause: record.cause,
              triggerCause: record.cause,
              confessional1Quote: record.confessional1Text,
              confessional2Quote: record.confessional2Text,
              bystanderIds: ['carmen', 'monique'],
              isSlowMotionReplay: slowMo,
            });
            setShowSocialFeed(false);
          }}
          onClose={() => setShowSocialFeed(false)}
        />
      )}

      {/* 4-Gen / 25-Season / 300-Ep Hub · Full Cast Bios · Continuity Vault · Audio Settings */}
      {hubDrawerTab && (
        <RosterAndStoreDrawer
          initialTab={hubDrawerTab}
          cash={cash}
          activeSeason={activeSeason}
          activeEpisodeId={currentPlayingEpisodeId}
          completedEpisodes={completedEpisodes}
          playerChoices={playerChoices}
          continuityDb={continuityDb}
          memoryLog={memoryLog}
          relationships={relationships}
          missions={missions}
          achievements={achievements}
          subtitlesEnabled={subtitlesEnabled}
          onSelectActiveSeason={handleSelectActiveSeason}
          onStartEpisode={handleJumpToEpisodeReel}
          onOpenSeasonAuditions={(seasonNum) => {
            setHubDrawerTab(null);
            setAuditionsModalState({
              seasonNumber: seasonNum,
              isPreSeasonAutoOpen: false,
            });
          }}
          onOpenSeasonNewGirlModal={(seasonNum) => {
            setHubDrawerTab(null);
            setActiveNewGirlModalSeason(seasonNum);
          }}
          seasonNewGirlChoices={seasonNewGirlChoices}
          onReinstateCharacter={handleAuditionReturn}
          onClaimMission={handleClaimMission}
          onBuyAndEquipOutfit={handleBuyAndEquipOutfit}
          onEquipOutfit={handleEquipOutfit}
          onToggleSubtitles={() => setSubtitlesEnabled((s) => !s)}
          hasFullGame={hasFullGame}
          onOpenVipStore={() => {
            setHubDrawerTab(null);
            setShowStripeStore(true);
          }}
          onClose={() => setHubDrawerTab(null)}
        />
      )}

      {/* Elimination Ceremony & Custom Confessional Studio Modal */}
      {elimConfModalTab && (
        <EliminationAndConfessionalModal
          initialTab={elimConfModalTab}
          activeSeason={activeSeason}
          activeSeasonCastIds={
            currentReel?.episode?.activeCharacters ||
            activeSeasonEpisodes[0]?.activeCharacters ||
            []
          }
          relationships={relationships}
          userConfessions={userConfessions}
          onEliminateCharacter={handleVoteEliminate}
          onReinstateCharacter={handleAuditionReturn}
          onOpenReplacementForEliminated={(elimId) => {
            const epInSeason = currentReel?.episode?.episodeInSeason || 1;
            setElimConfModalTab(null);
            setPendingReplacement({
              seasonNumber: activeSeason,
              eliminatedCharacterId: elimId,
              episodeInSeason: Math.min(11, epInSeason),
            });
          }}
          onSaveAndPlayConfession={handleSaveAndPlayConfession}
          onClose={() => setElimConfModalTab(null)}
        />
      )}

      {/* Dedicated Pre-Season Auditions, Custom Bad Girl Creator, Fan Favorite Vote & Official Cast Reveal */}
      {auditionsModalState && (
        <AuditionsCastingModal
          initialSeasonNumber={auditionsModalState.seasonNumber}
          isPreSeasonAutoOpen={auditionsModalState.isPreSeasonAutoOpen}
          speakingSpeakerId={speakingSpeakerId}
          relationships={relationships}
          unlockedUpgrades={[]}
          customCharacters={customCharacters}
          seasonCastingLedger={seasonCastingLedger}
          onCreateCustomBadGirl={handleCreateCustomBadGirl}
          onUpdateSeasonCasting={handleUpdateSeasonCasting}
          onConfirmSeasonCastAndStart={handleConfirmSeasonCastAndStart}
          onClose={() => setAuditionsModalState(null)}
        />
      )}

      {/* Automatic Season New Girl Entrance Selection Modal (All 25 Seasons · 4 Girls Per Season) */}
      {activeNewGirlModalSeason !== null && (
        <SeasonNewGirlEntranceModal
          seasonNumber={activeNewGirlModalSeason}
          selectedGirlId={seasonNewGirlChoices[activeNewGirlModalSeason]}
          onSelectGirl={handleSelectSeasonNewGirl}
          onClose={() => {
            dismissedNewGirlPromptSeasonsRef.current.add(activeNewGirlModalSeason);
            setActiveNewGirlModalSeason(null);
          }}
        />
      )}

      {/* Mid-Season Housemate Replacement & Surprise Replacement Entrance System */}
      {pendingReplacement && (
        <HousemateReplacementModal
          trigger={pendingReplacement}
          speakingSpeakerId={speakingSpeakerId}
          relationships={relationships}
          unlockedUpgrades={[]}
          customCharacters={customCharacters}
          onCreateCustomBadGirl={handleCreateCustomBadGirl}
          onFinalizeReplacement={handleFinalizeReplacement}
          onClose={() => setPendingReplacement(null)}
        />
      )}

      {/* Custom User-Uploaded Confessional Playback Modal */}
      {playingCustomConfession && (
        <EpisodePlayerModal
          customConfessionScene={playingCustomConfession}
          activeSeason={activeSeason}
          unlockedUpgrades={[]}
          playerChoices={playerChoices}
          continuityDb={continuityDb}
          relationships={relationships}
          mouthLevel={mouthLevel}
          mouthViseme={mouthViseme}
          speakingSpeakerId={speakingSpeakerId}
          subtitlesEnabled={subtitlesEnabled}
          isMuted={isMuted}
          onToggleSubtitles={() => setSubtitlesEnabled((s) => !s)}
          onToggleMute={handleToggleMute}
          onTriggerShake={() => {}}
          onTriggerCinematicFight={(fight) => setActiveCinematicFight(fight)}
          onRecordIntermediateChoice={handleRecordIntermediateChoice}
          onCompleteEpisode={handleCompleteEpisode}
          onCompleteVenueScene={handleCompleteVenueScene}
          onOpenPoetsCorner={({ episode: ep, branch, autoStartTheater = true, onAfterComplete }) => {
            handleUnlockAudio();
            const isReunion = Boolean(
              ep &&
                (ep.isReunionEpisode ||
                  ep.episodeInSeason === 12 ||
                  ep.structureType === 'reunion_finale')
            );
            setPoetsCornerState({
              open: true,
              initialTab: 'stage',
              episodeContext: ep,
              branchContext: branch,
              autoStartTheater: autoStartTheater ?? true,
              onAfterComplete: isReunion
                ? (completedPoemTitle?: string) => {
                    handleUnlockAudio();
                    setComedyStageState({
                      open: true,
                      initialTab: 'stage',
                      episodeContext: ep,
                      branchContext: branch,
                      followedPoetTitle: completedPoemTitle,
                      autoStartTheater: true,
                      onAfterComplete,
                    });
                  }
                : onAfterComplete,
            });
          }}
          onOpenComedyStage={({ episode: ep, branch, autoStartTheater = true, onAfterComplete }) => {
            handleUnlockAudio();
            setComedyStageState({
              open: true,
              initialTab: 'stage',
              episodeContext: ep,
              branchContext: branch,
              autoStartTheater: autoStartTheater ?? true,
              onAfterComplete,
            });
          }}
          onClose={() => setPlayingCustomConfession(null)}
        />
      )}

      {/* Interactive Cinematic House Fights & Altercations System */}
      {activeCinematicFight && (
        <CinematicFightModal
          fightData={activeCinematicFight}
          relationships={relationships}
          onFightLogged={(rec) => {
            setFightHistory((prev) => [rec, ...prev.filter((f) => f.id !== rec.id)]);
          }}
          onClose={() => setActiveCinematicFight(null)}
        />
      )}

      {/* Cinematic House Entrance & Walk-In Introduction Scene */}
      {activeHouseEntrance && (
        <CinematicHouseEntranceModal
          entranceData={activeHouseEntrance}
          relationships={relationships}
          autoContinue={false}
          onEnterHouse={() => {
            if (!activeHouseEntrance.isMidSeasonReplacement) {
              markSeasonEntrancePlayed(activeHouseEntrance.seasonNumber);
            }
            setActiveHouseEntrance(null);
            setNewGirlAnnouncement(null);
          }}
          onClose={() => {
            if (!activeHouseEntrance.isMidSeasonReplacement) {
              markSeasonEntrancePlayed(activeHouseEntrance.seasonNumber);
            }
            setActiveHouseEntrance(null);
            setNewGirlAnnouncement(null);
          }}
        />
      )}

      {/* Real Player Community Chat Lounge Modal */}
      {showPlayerChatModal && (
        <PlayerCommunityChatModal onClose={() => setShowPlayerChatModal(false)} />
      )}

      {/* Share Game Modal (All Social Media, Friends & Family) */}
      <ShareGameModal
        isOpen={showShareModal}
        activeSeason={activeSeason}
        activeSeasonMeta={activeSeasonMeta}
        activeEpisode={
          allReels[activeReelIndex]?.episode ||
          activeSeasonEpisodes[0] ||
          null
        }
        onClose={() => setShowShareModal(false)}
      />

      {/* Searchable In-Game Help Center & FAQ Modal */}
      <HelpCenterModal
        isOpen={showHelpCenter}
        onClose={() => setShowHelpCenter(false)}
      />

      {/* Complete Settings, Audio Controls, Save Backup & Help Modal */}
      {showAudioControls && (() => {
        const activeSlide = allReels[activeReelIndex];
        const activeEp = activeSlide?.mode === 'episode' ? activeSlide.episode : undefined;
        const currentEpId = activeEp?.id ?? continuityDb.lastPlayedEpisodeId ?? 1;
        const currentEpCode = activeEp
          ? `S${String(activeEp.season).padStart(2, '0')}E${String(activeEp.episodeInSeason).padStart(2, '0')}`
          : `S${String(activeSeason).padStart(2, '0')}E${String(Math.min(12, activeReelIndex + 1)).padStart(2, '0')}`;
        const activeNewGirlId = seasonNewGirlChoices[activeSeason];
        const activeNewGirlName = activeNewGirlId ? CAST_ROSTER[activeNewGirlId]?.name || activeNewGirlId : null;

        return (
          <SettingsAndHelpModal
            isMasterMuted={isMuted}
            musicSfxEnabled={musicSfxEnabled}
            bgmVolume={bgmVolumeVal}
            sfxVolume={sfxVolumeVal}
            subtitlesEnabled={subtitlesEnabled}
            onToggleMasterMute={handleToggleMute}
            onToggleMusicSfxEnabled={() => {
              handleUnlockAudio();
              setMusicSfxEnabled((prev) => !prev);
            }}
            onChangeBgmVolume={(val) => {
              handleUnlockAudio();
              setBgmVolumeVal(val);
              if (val > 0 && !musicSfxEnabled) setMusicSfxEnabled(true);
            }}
            onChangeSfxVolume={(val) => {
              handleUnlockAudio();
              setSfxVolumeVal(val);
              if (val > 0 && !musicSfxEnabled) setMusicSfxEnabled(true);
            }}
            onToggleSubtitles={() => setSubtitlesEnabled((s) => !s)}
            saveSnapshot={{
              activeSeason,
              currentEpisodeId: currentEpId,
              activeReelIndex,
              completedEpisodes,
              watchedShowdowns,
              unlockedSeasons,
              purchasedEpisodes,
              hasSeasonPass,
              hasCastingPass,
              hasFranchisePass,
              hasVipPass,
              adFreeUnlocked,
              hasBehindTheScenes: stripeEntitlements.hasBehindTheScenes,
              cash,
              shadeTokens,
              teaTokens,
              dramaMeter,
              popularityMeter,
              influenceMeter,
              unlockedUpgrades,
              seasonNewGirlChoices,
              lockedNewGirlSeasons,
              seasonNewGirlEntrancePlayed,
              eliminatedCastIds,
              playerChoices,
              relationshipsSummary: Object.fromEntries(
                Object.entries(relationships).map(([cid, rel]) => [
                  cid,
                  {
                    friendship: rel.friendship,
                    rivalry: rel.rivalry,
                    trust: rel.trust,
                    respect: rel.respect,
                    inAlliance: rel.inAlliance,
                    eliminated: Boolean(rel.eliminated),
                  },
                ])
              ),
            }}
            currentEpisodeCode={currentEpCode}
            selectedNewGirlName={activeNewGirlName}
            onRestoreSavePayload={handleRestoreSavePayload}
            onReplayTutorial={() => {
              setShowAudioControls(false);
              setShowTutorial(true);
            }}
            onOpenHelpCenter={() => {
              setShowAudioControls(false);
              audioEngine.stopSpeech();
              setShowHelpCenter(true);
            }}
            onOpenLegalTab={(tab) => {
              setShowAudioControls(false);
              setLegalModalTab(tab);
            }}
            onOpenLegalAgreement={() => {
              setShowAudioControls(false);
              audioEngine.stopSpeech();
              setShowLegalAgreementViewer(true);
            }}
            onOpenMouthCalibrator={() => {
              setShowAudioControls(false);
              setShowMouthCalibrator(true);
            }}
            onStartTrailerMode={() => {
              setShowAudioControls(false);
              audioEngine.stopSpeech();
              setShowTrailerMode(true);
            }}
            onClose={() => setShowAudioControls(false)}
          />
        );
      })()}

      {showMouthCalibrator && (
        <MouthCalibrationModal onClose={() => setShowMouthCalibrator(false)} />
      )}

      {showTrailerMode && (
        <TrailerModeOverlay
          isMuted={isMuted}
          bgmVolume={bgmVolumeVal}
          sfxVolume={sfxVolumeVal}
          onFinish={() => setShowTrailerMode(false)}
        />
      )}

      {/* Legal & Customer Support Modal */}
      {legalModalTab && (() => {
        const activeSlide = allReels[activeReelIndex];
        const activeEp = activeSlide?.mode === 'episode' ? activeSlide.episode : undefined;
        const currentEpCode = activeEp
          ? `S${String(activeEp.season).padStart(2, '0')}E${String(activeEp.episodeInSeason).padStart(2, '0')}`
          : `S${String(activeSeason).padStart(2, '0')}E${String(Math.min(12, activeReelIndex + 1)).padStart(2, '0')}`;
        const currentEpTitle = activeEp?.title || `Season ${activeSeason} Feed`;
        return (
          <LegalAndSupportModal
            initialTab={legalModalTab}
            activeSeason={activeSeason}
            currentEpisodeCode={currentEpCode}
            currentEpisodeTitle={currentEpTitle}
            completedEpisodesCount={completedEpisodes.length}
            unlockedSeasonsCount={hasFullGame ? ALL_SEASON_NUMBERS.length : unlockedSeasons.length}
            onClose={() => setLegalModalTab(null)}
          />
        );
      })()}
      {/* Official Feature Expansion: The Poet's Corner (Ty & Mary) */}
      <PoetsCornerModal
        isOpen={poetsCornerState.open}
        initialTab={poetsCornerState.initialTab}
        activeSeason={activeSeason}
        completedEpisodeIds={completedEpisodes}
        relationships={relationships}
        episodeContext={poetsCornerState.episodeContext}
        branchContext={poetsCornerState.branchContext}
        autoStartTheater={poetsCornerState.autoStartTheater}
        isMuted={isMuted}
        mouthLevel={mouthLevel}
        mouthViseme={mouthViseme}
        speakingSpeakerId={speakingSpeakerId}
        onToggleMute={handleToggleMute}
        onAfterComplete={
          poetsCornerState.onAfterComplete
            ? (completedPoemTitle?: string) => {
                const cb = poetsCornerState.onAfterComplete;
                setPoetsCornerState({ open: false, initialTab: 'stage' });
                if (cb) cb(completedPoemTitle);
              }
            : undefined
        }
        onClose={() => setPoetsCornerState({ open: false, initialTab: 'stage' })}
      />

      {/* Official Feature Expansion: Reunion Comedy Stage (Dezi & Letta — Runs Strictly After Poetry) */}
      <ComedyStageModal
        isOpen={comedyStageState.open}
        initialTab={comedyStageState.initialTab}
        activeSeason={activeSeason}
        relationships={relationships}
        continuityDb={continuityDb}
        fightHistory={fightHistory}
        episodeContext={comedyStageState.episodeContext}
        branchContext={comedyStageState.branchContext}
        followedPoetTitle={comedyStageState.followedPoetTitle}
        autoStartTheater={comedyStageState.autoStartTheater}
        isMuted={isMuted}
        mouthLevel={mouthLevel}
        mouthViseme={mouthViseme}
        speakingSpeakerId={speakingSpeakerId}
        onToggleMute={handleToggleMute}
        onAfterComplete={
          comedyStageState.onAfterComplete
            ? () => {
                const cb = comedyStageState.onAfterComplete;
                setComedyStageState({ open: false, initialTab: 'stage' });
                if (cb) cb();
              }
            : undefined
        }
        onClose={() => setComedyStageState({ open: false, initialTab: 'stage' })}
      />

      {/* Official Feature Expansion: Baddies to Boardrooms Social Network */}
      <BadgirlsSocialNetworkModal
        isOpen={showSocialNetwork}
        networkState={socialNetworkState}
        onUpdateNetworkState={handleUpdateSocialNetworkState}
        relationships={relationships}
        onApplyRelationshipDelta={handleApplySocialRelationshipDelta}
        onAdjustShowMetrics={handleAdjustSocialShowMetrics}
        activeSeason={activeSeason}
        completedEpisodes={completedEpisodes}
        lastPlayedEpisodeId={continuityDb.lastPlayedEpisodeId}
        fightHistory={fightHistory}
        onReplayFight={(record, slowMo) => {
          setActiveCinematicFight({
            id: record.id,
            fighter1Id: record.fighter1Id,
            fighter2Id: record.fighter2Id,
            venueId: record.venueId,
            seasonNumber: record.seasonNumber,
            episodeNumber: record.episodeNumber,
            headline: record.headline,
            cause: record.cause,
            triggerCause: record.cause,
            confessional1Quote: record.confessional1Text,
            confessional2Quote: record.confessional2Text,
            bystanderIds: ['carmen', 'monique'],
            isSlowMotionReplay: slowMo,
          });
          setShowSocialNetwork(false);
        }}
        onClose={() => setShowSocialNetwork(false)}
      />

      {/* Official Store ($9.99 Full Game + $4.99 Behind The Scenes Expansion via Stripe Checkout) */}
      <StripeStoreModal
        isOpen={showStripeStore}
        entitlements={stripeEntitlements}
        isFullGameActive={hasFullGame}
        hasCompletedAllMainEpisodes={hasCompletedAllMainEpisodes}
        mainCompletedCount={mainCompletedEpisodesCount}
        totalMainEpisodes={TOTAL_FRANCHISE_EPISODES}
        onPaymentVerified={({ sessionId, product }) => {
          applyVerifiedStripePurchase(sessionId, product);
        }}
        onClose={() => setShowStripeStore(false)}
      />

      {/* Mandatory Non-Dismissible Launch Legal Gate (First-Time Players · z-index: 9999) */}
      <LegalAgreementModal
        isOpen={needsLegalGate}
        mode="gate"
        onAccept={(timestamp) => {
          setLegalAcceptedAt(timestamp);
          const running = audioEngine.unlockAudio();
          cutsceneMusicEngine.unlock();
          const currentVenue = allReels[activeReelIndex]?.venueId || VenueId.VIP_LOUNGE;
          audioEngine.startBeat(VENUES[currentVenue]?.bpm ?? 92);
          if (running) {
            setAudioUnlocked(true);
          }
        }}
      />

      {/* Persistent Readable Legal, Terms of Service & Privacy Policy Viewer (Footer & Settings) */}
      <LegalAgreementModal
        isOpen={showLegalAgreementViewer && !needsLegalGate}
        mode="viewer"
        acceptedAt={legalAcceptedAt}
        onClose={() => setShowLegalAgreementViewer(false)}
      />

      {/* Story-Triggered Cinematic Cutscene Playback (Strictly Enforced at Episode Checkpoints) */}
      {activeCutsceneModal.open && cutsceneReturnPlanRef.current !== null && (
        <CinematicCutscenePlayerModal
          isOpen={activeCutsceneModal.open}
          initialCutsceneId={activeCutsceneModal.cutsceneId}
          cinematicCameraMode={cutsceneProgress.cinematicCameraMode}
          subtitlesEnabled={subtitlesEnabled}
          isMuted={isMuted}
          onToggleCinematicCamera={handleToggleCutsceneCameraMode}
          onToggleSubtitles={handleToggleSubtitles}
          onToggleMute={handleToggleMute}
          onMarkCutsceneWatched={handleMarkCutsceneWatched}
          onSelectCutscene3Choice={handleSelectCutscene3Choice}
          onClose={handleCloseCutsceneModal}
        />
      )}

      {/* Smooth Cinematic Dissolve Curtain Returning From Cutscene To Active Episode Stage */}
      {cutsceneExitCurtain !== 'hidden' && (
        <div
          aria-hidden="true"
          className={`fixed inset-0 z-[74] bg-black pointer-events-none transition-opacity duration-[420ms] ease-out ${
            cutsceneExitCurtain === 'solid' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Additive Baddies After Dark Exclusive Reality-TV Streaming Network */}
      <BaddiesAfterDarkModal
        isOpen={showAfterDarkHub}
        maxUnlockedEpisode={maxUnlockedEpisodeForComms}
        afterDarkState={afterDarkState}
        onWatchProgram={handleWatchAfterDarkProgram}
        onDismissNotifications={handleDismissAfterDarkNotifications}
        onClose={() => {
          audioEngine.stopSpeech();
          setShowAfterDarkHub(false);
        }}
      />

      <BaddiesAfterDarkPlayerModal
        isOpen={Boolean(activeAfterDarkPlayback)}
        program={activeAfterDarkPlayback?.program || null}
        initialBeatIndex={activeAfterDarkPlayback?.startBeatIndex ?? 0}
        savedCutscene3Choice={cutsceneProgress.cutscene3Choice}
        nextProgram={nextAvailableAfterDarkProgram}
        subtitlesEnabled={subtitlesEnabled}
        isMuted={isMuted}
        onToggleSubtitles={handleToggleSubtitles}
        onToggleMute={handleToggleMute}
        onSaveProgress={handleSaveAfterDarkProgress}
        onRecordViewerChoice={handleRecordAfterDarkChoice}
        onComplete={handleCompleteAfterDarkProgram}
        onPlayNextProgram={(nextProg) => handleWatchAfterDarkProgram(nextProg, 0)}
        onClose={() => {
          audioEngine.stopSpeech();
          setActiveAfterDarkPlayback(null);
        }}
      />

      {/* Exclusive Expansion: Behind The Scenes — Unavailable until all 25 seasons (300 ep) complete + $4.99 unlock */}
      <BehindTheScenesHub
        isOpen={showBehindTheScenes && canEnterBehindTheScenes}
        activeSeason={activeSeason}
        completedEpisodes={completedEpisodes}
        progress={btsProgress}
        isMuted={isMuted}
        subtitlesEnabled={subtitlesEnabled}
        onUpdateProgress={handleUpdateBtsProgress}
        onToggleMute={handleToggleMute}
        onToggleSubtitles={handleToggleSubtitles}
        onClose={() => {
          audioEngine.stopSpeech();
          setShowBehindTheScenes(false);
        }}
      />

      {/* Hidden Pre-Publish Developer QA Test Runner (only mounted when ?qa=true or triple-clicked) */}
      {showQARunner && (
        <PrePublishQARunnerModal
          isOpen={showQARunner}
          onClose={() => setShowQARunner(false)}
          getLiveSnapshot={() => ({
            cash,
            shadeTokens,
            teaTokens,
            dramaMeter,
            popularityMeter,
            influenceMeter,
            relationships,
            legalAcceptedAt,
          })}
          onCaptureOriginalView={() => {
            qaSavedViewRef.current = {
              showHomeScreen,
              showHomeMenu,
              feedFilter,
              showSocialFeed,
              showSocialNetwork,
            };
          }}
          onNavigateTab={(tab: QATabTarget) => {
            audioEngine.stopSpeech();
            setShowHomeScreen(false);
            setShowHomeMenu(false);
            setShowSocialFeed(false);
            setShowSocialNetwork(false);
            switch (tab) {
              case 'home':
                setShowHomeScreen(true);
                break;
              case 'menu':
                setShowHomeMenu(true);
                break;
              case 'episodes':
                setFeedFilter('episodes');
                break;
              case 'showdowns':
                setFeedFilter('showdowns');
                break;
              case 'shade':
                setShowSocialFeed(true);
                break;
              case 'network':
                setShowSocialNetwork(true);
                break;
              case 'tea':
                setShowSocialNetwork(true);
                break;
              default:
                break;
            }
          }}
          onRestoreOriginalView={() => {
            const saved = qaSavedViewRef.current;
            if (!saved) return;
            setShowHomeScreen(saved.showHomeScreen);
            setShowHomeMenu(saved.showHomeMenu);
            setFeedFilter(saved.feedFilter);
            setShowSocialFeed(saved.showSocialFeed);
            setShowSocialNetwork(saved.showSocialNetwork);
          }}
        />
      )}

      {/* Mansion Tea Interactive Smartphone, Live Text Banners, Player Calls & Dual Calls */}
      <MansionTeaPhoneOverlay
        isOpen={showMansionTeaPhone}
        initialTab={mansionTeaTab}
        initialThreadId={mansionTeaThreadId}
        state={mansionTeaState}
        setState={setMansionTeaState}
        activeBanner={showHomeScreen || needsLegalGate ? null : activeMansionTeaBanner}
        onDismissBanner={() => setActiveMansionTeaBanner(null)}
        onOpenFromBanner={(tab, threadId) => {
          handleUnlockAudio();
          setMansionTeaTab(tab);
          setMansionTeaThreadId(threadId || null);
          setActiveMansionTeaBanner(null);
          setShowMansionTeaPhone(true);
        }}
        activeCall={showHomeScreen || needsLegalGate ? null : activeMansionTeaCall}
        onUpdateActiveCall={(nextCall) => setActiveMansionTeaCall(nextCall)}
        onStartCall={(call) => {
          handleUnlockAudio();
          setShowMansionTeaPhone(false);
          setActiveMansionTeaCall(call);
        }}
        onClose={() => setShowMansionTeaPhone(false)}
        onApplyImpact={handleApplyMansionTeaImpact}
        relationships={relationships}
        activeSeason={activeSeason}
        currentEpisode={
          (allReels[activeReelIndex]?.mode === 'episode'
            ? allReels[activeReelIndex].episode
            : activeSeasonEpisodes[0]) || null
        }
      />

      {/* Non-Intrusive Offline Connectivity Indicator */}
      <OfflineIndicator />
    </div>
  );
}
