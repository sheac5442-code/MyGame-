export enum VenueId {
  GRAND_FOYER = 'grand_foyer',
  VIP_LOUNGE = 'vip_lounge',
  EXECUTIVE_KITCHEN = 'executive_kitchen',
  GLAM_SUITE = 'glam_suite',
  BEACH_CLUB = 'beach_club',
  AUDITION_STAGE = 'audition_stage',
  CONFESSIONAL_ROOM = 'confessional_room',
  NEIGHBORHOOD_STREET = 'neighborhood_street',
  CITY_NIGHTCLUB = 'city_nightclub',
  PENTHOUSE_APARTMENT = 'penthouse_apartment',
  ROOFTOP_RESTAURANT = 'rooftop_restaurant',
  INTERNATIONAL_YACHT = 'international_yacht',
  REUNION_STAGE = 'reunion_stage',
  MANSION_DRIVEWAY = 'mansion_driveway',
  LUXURY_BOUTIQUE = 'luxury_boutique',
  BOARDROOM_COURT = 'boardroom_court',
  SOUNDSTAGE_STUDIO = 'soundstage_studio',
  POETS_CORNER = 'poets_corner',
  GEN1_ESTATE_TERRACE = 'gen1_estate_terrace',
  GEN1_HERITAGE_STUDY = 'gen1_heritage_study',
  GEN2_MODERN_LOFT = 'gen2_modern_loft',
  GEN2_FASHION_DISTRICT = 'gen2_fashion_district',
  GEN3_CREATOR_LOFT = 'gen3_creator_loft',
  GEN3_COURTSIDE_PARK = 'gen3_courtside_park',
}

export type GenerationId = 1 | 2 | 3 | 4;

export type BuiltInCharacterId =
  | 'carmen'
  | 'jayda'
  | 'saige'
  | 'nyx'
  | 'priya'
  | 'zena'
  | 'amara'
  | 'monique'
  | 'keisha'
  | 'valentina'
  | 'diamond'
  | 'lexi'
  | 'tiana'
  | 'zuri'
  | 'chanel'
  | 'roxie'
  | 'roxy'
  | 'brielle'
  | 'camille'
  | 'kory'
  | 'monae'
  | 'zora'
  | 'taliyah'
  | 'celeste'
  | 'devon'
  | 'nia'
  | 'jordan'
  | 'cayla'
  | 'miles'
  | 'simone'
  | 'phoenix';

export type CharacterId = BuiltInCharacterId | (string & {});

export type EmotionState =
  | 'confident'
  | 'angry'
  | 'amused'
  | 'shocked'
  | 'suspicious'
  | 'scheming'
  | 'laughing';

export type GestureState =
  | 'idle'
  | 'hands_on_hips'
  | 'pointing'
  | 'shrugging'
  | 'hair_flip'
  | 'leaning_in'
  | 'clapping_back';

export type PersonalityArchetypeId =
  | 'the_boss'
  | 'the_sassy_girl'
  | 'the_hood_comedian'
  | 'the_hustler'
  | 'the_chill_character'
  | 'the_drama_queen'
  | 'the_tough_character'
  | 'the_neighborhood_og'
  | 'the_flirty_charmer'
  | 'the_fashionista'
  | 'the_gamer'
  | 'the_sneaky_character';

export type ReactiveSituation =
  | 'walkUp'
  | 'meetFriend'
  | 'meetRival'
  | 'upgradePurchased'
  | 'earnMoneyLevelUp'
  | 'winChallenge'
  | 'loseChallenge'
  | 'funnyCommentReaction'
  | 'unexpectedSurprise'
  | 'enterLocation'
  | 'completeMission'
  | 'eliminationReaction';

export type ChoiceIntentionTag =
  | 'defend_friend'
  | 'confront_enemy'
  | 'expose_secret'
  | 'stay_quiet'
  | 'join_alliance'
  | 'betray_alliance'
  | 'flirt_romance'
  | 'reject_romance'
  | 'vote_eliminate'
  | 'forgive_rival'
  | 'take_revenge'
  | 'claim_crown'
  | 'accept_deal'
  | 'reject_deal'
  | 'support_leader'
  | 'challenge_leader'
  | 'take_responsibility'
  | 'shift_blame'
  | 'invest_project'
  | 'spend_house'
  | 'help_rival'
  | 'protect_privacy';

export type EpisodeConflictFocus =
  | 'contracts_money'
  | 'house_leadership'
  | 'event_crisis'
  | 'creative_performance'
  | 'family_personal'
  | 'accountability_growth'
  | 'renovation_design'
  | 'community_city'
  | 'competition_game'
  | 'investigation_papertrail'
  | 'legal_council'
  | 'legacy_summit';

export interface EpisodeBlueprint {
  ep: number;
  title: string;
  premise: string;
  focus: EpisodeConflictFocus;
  dramaticTurn?: string;
  endingHook?: string;
}

export interface VoiceProfile {
  id: string;
  label: string;
  archetypeTag: string;
  sex: 'female' | 'male';
  geminiVoiceName: string;
  stylePrompt: string;
  pitch: number;
  rate: number;
  cadenceDescription: string;
  characterId?: string;
  voiceId?: string;
  age?: number;
  heritageAndLanguage?: string;
  vocalTexture?: string;
  accentAndCadence?: string;
  emotionalBaseline?: string;
  pitchOffset?: number;
  speakingRate?: number;
  fallbackVoiceSlot?: number;
  fallbackLocaleHints?: string[];
}

export interface CharacterVoiceProfileCard {
  characterId: string;
  voiceId: string;
  displayName: string;
  geminiVoiceName: string;
  sex: 'female' | 'male';
  age: number;
  heritageAndLanguage: string;
  vocalTexture: string;
  accentAndCadence: string;
  emotionalBaseline: string;
  pitchOffset: number;
  speakingRate: number;
  fallbackVoiceSlot: number;
  fallbackLocaleHints?: string[];
  archetypeTag: string;
  stylePrompt: string;
}

export interface PersonalityProfile {
  id: PersonalityArchetypeId;
  title: string;
  attitude: string;
  humorStyle: string;
  slang: string[];
  reactions: Record<ReactiveSituation, string[]>;
}

export interface CastMember {
  id: CharacterId;
  name: string;
  handle: string;
  moniker: string;
  sex: 'female' | 'male';
  role?: 'creator' | 'contestant' | 'alumni' | 'husband' | 'youth' | string;
  generation: GenerationId;
  debutSeason: number;
  featuredSeasons: number[];
  age: number;
  hometown: string;
  languages?: string;
  appearanceSummary: string;
  skinTone: string;
  bodyType: string;
  hairstyle: string;
  fashionIdentity: string;
  attitudeSummary: string;
  senseOfHumor: string;
  voiceIdentityLabel: string;
  personalHistory: string;
  strengths: string[];
  weaknesses: string[];
  secrets: string[];
  romanticHistory: string;
  catchphrases?: string[];
  familyConnections?: string;
  familyId?: string;
  familyPhotoUrl?: string;
  familyTitle?: string;
  familyMembersSummary?: string;
  husbandId?: CharacterId;
  spouseCharacterId?: CharacterId;
  initialFriends: CharacterId[];
  initialEnemies: CharacterId[];
  portraitUrl: string;
  accentColor: string;
  defaultVenue: VenueId;
  bio: string;
  goals: string;
  likes: string[];
  dislikes: string[];
  personalityId: PersonalityArchetypeId;
  voiceProfileId: string;
  baseFriendship: number;
  baseRivalry: number;
  baseTrust?: number;
  baseRespect?: number;
  baseLoyalty?: number;
  baseBusiness?: number;
  baseReputation?: number;
  isCustomCreated?: boolean;
  isAuditionChallenger?: boolean;
  baseRigId?: BuiltInCharacterId | (string & {});
  customOutfitTintHex?: string | null;
  entranceStyle?: string;
  auditionConfessionalText?: string;
  auditionShadeText?: string;
}

export interface DialogueBeat {
  id: string;
  speakerId: CharacterId;
  targetCharacterId?: CharacterId;
  venueOverride?: VenueId;
  voiceDirection: string;
  text: string;
  emotion: EmotionState;
  gesture: GestureState;
  isConfessional?: boolean;
  cameraEffect?: 'zoom_speaker' | 'shake_impact' | 'wide_group' | 'split_confessional';
  memoryCondition?: {
    choiceKey: string;
    expectedOption: 'A' | 'B' | 'C' | 'D';
    overrideText: string;
  };
  continuityHook?: {
    type: 'betrayal' | 'alliance' | 'romance' | 'elimination' | 'return';
    targetCharacterId: CharacterId;
    overrideText: string;
  };
}

export interface EpisodeChoiceBranch {
  optionCode: 'A' | 'B' | 'C' | 'D';
  intentionTag?: ChoiceIntentionTag;
  title: string;
  actionText: string;
  timerMinutes: number;
  eventModeLabel: string;
  dramaDelta: number;
  popularityDelta: number;
  reputationDelta: number;
  influenceDelta: number;
  cashReward: number;
  relationshipChanges: Partial<
    Record<
      CharacterId,
      {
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
        alliance?: boolean;
        romance?: boolean;
        betrayed?: boolean;
        eliminated?: boolean;
        returned?: boolean;
      }
    >
  >;
  requiredReputation?: {
    characterId: CharacterId;
    minScore: number;
    tierLabel: string;
  };
  reputationImpact?: Partial<Record<CharacterId, number>>;
  memorySummary: string;
  continuityTag?: string;
  resolutionBeats: DialogueBeat[];
}

export interface EpisodeDecisionCheckpoint {
  stageIndex: 1 | 2 | 3;
  checkpointId: string;
  promptBanner: string;
  leadBeats: DialogueBeat[];
  options: EpisodeChoiceBranch[];
}

export type EpisodeStructureType =
  | 'premiere_arrival'
  | 'feud_expose'
  | 'party_turnup'
  | 'bombshell_twist'
  | 'outside_world_trip'
  | 'mole_alliance'
  | 'elimination_night'
  | 'reunion_finale';

export interface EpisodeData {
  id: number;
  code: string;
  title: string;
  season: number;
  episodeInSeason: number;
  generation: GenerationId;
  structureType: EpisodeStructureType;
  conflictFocus?: EpisodeConflictFocus;
  venueId: VenueId;
  settingLabel: string;
  activeCharacters: CharacterId[];
  visualDirection: string;
  audioTrackDescription: string;
  synopsis: string;
  thumbnailUrl: string;
  isBonus?: boolean;
  isEliminationEpisode?: boolean;
  isReunionEpisode?: boolean;
  gemUnlockCost?: number;
  graduatingCharacters?: Array<{
    characterId: CharacterId;
    status: 'went_home' | 'eliminated';
    reason: string;
  }>;
  visitingCharacters?: Array<{
    characterId: CharacterId;
    mode: 'guest_visit' | 'official_return';
    reason: string;
  }>;
  openingBeats: DialogueBeat[];
  decisionCheckpoints?: EpisodeDecisionCheckpoint[];
  choiceA: EpisodeChoiceBranch;
  choiceB: EpisodeChoiceBranch;
  choiceC?: EpisodeChoiceBranch;
  seasonCliffhangerText?: string;
}

export interface GenerationMeta {
  id: GenerationId;
  title: string;
  eraSubtitle: string;
  seasonStart: number;
  seasonEnd: number;
  description: string;
  signatureCast: CharacterId[];
  accentHex: string;
  bannerUrl: string;
}

export interface SeasonMeta {
  seasonNumber: number;
  title: string;
  generation: GenerationId;
  tagline: string;
  seasonStoryline: string;
  locationTheme: string;
  primaryVenueId: VenueId;
  coverUrl: string;
  featuredCast: CharacterId[];
  episodeTitles: string[];
  episodeBlueprints: EpisodeBlueprint[];
}

export interface ContinuityEventRecord {
  id: string;
  episodeId: number;
  episodeCode: string;
  season: number;
  generation: GenerationId;
  category:
    | 'betrayal'
    | 'alliance'
    | 'romance'
    | 'secret_exposed'
    | 'elimination'
    | 'surprise_return'
    | 'reunion_clash'
    | 'forgiveness';
  involvedCharacters: CharacterId[];
  headline: string;
  timestamp: string;
}

export interface ContinuityDatabase {
  events: ContinuityEventRecord[];
  betrayedCharacterIds: CharacterId[];
  romancedCharacterIds: CharacterId[];
  exposedSecretIds: string[];
  seasonEliminations: Record<number, CharacterId[]>;
  seasonReturns: Record<number, CharacterId[]>;
  unresolvedConflicts: string[];
  fanFavoriteScores: Record<CharacterId, number>;
  completedEpisodeIds: number[];
  unlockedAlternateSceneIds: number[];
  lastPlayedEpisodeId: number;
}

export interface VenueActionScene {
  venueId: VenueId;
  buttonLabel: string;
  actionTitle: string;
  subtitle: string;
  cashReward: number;
  dramaBoost: number;
  castInvolved: CharacterId[];
  beats: DialogueBeat[];
}

export interface SocialComment {
  id: string;
  authorId: CharacterId | 'player';
  authorName: string;
  authorAvatar: string;
  text: string;
  likes: number;
}

export interface SocialPost {
  id: string;
  platformStyle: 'tiktok_reel' | 'insta_snap' | 'fb_status';
  authorId: CharacterId | 'player';
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  venueTag: string;
  mediaUrl?: string;
  caption: string;
  hashtags: string[];
  likes: number;
  likedByPlayer: boolean;
  timestampLabel: string;
  comments: SocialComment[];
}

export interface MansionUpgrade {
  id: string;
  name: string;
  venueId: VenueId;
  description: string;
  cashCost: number;
  popularityBonus: number;
  influenceBonus: number;
}

export interface OutfitItem {
  id: string;
  name: string;
  characterId: CharacterId;
  styleTag: string;
  cashCost?: number;
  popularityBonus: number;
}

export interface SecretMission {
  id: string;
  title: string;
  description: string;
  targetCount: number;
  progress: number;
  completed: boolean;
  claimed: boolean;
  cashReward: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface UserConfession {
  id: string;
  characterId: CharacterId;
  title: string;
  confessionText: string;
  customImageDataUrl?: string;
  createdAt: string;
}

export interface CharacterRelationshipState {
  friendship: number;
  rivalry: number;
  trust: number;
  respect: number;
  loyalty: number;
  jealousy: number;
  romanticInterest: number;
  businessPartnership: number;
  personalResentment: number;
  familyBond: number;
  familyConnectionLabel?: string;
  professionalReputation: number;
  inAlliance: boolean;
  eliminated: boolean;
  homeStatus?: 'active' | 'went_home' | 'eliminated';
  leftSeason?: number;
  leftEpisode?: number;
  leftReason?: string;
  visitReason?: string;
  returned?: boolean;
  castState?: 'active' | 'eliminated' | 'returning' | 'went_home';
  eliminationSeason?: number;
  eliminationEpisode?: number;
  isReturningGuest?: boolean;
  returnEventLabel?: string;
  romanceSpark?: boolean;
  betrayalCount?: number;
  voiceProfileId: string;
  personalityId: PersonalityArchetypeId;
  reputationScore?: number;
  unlockedOutfits: string[];
  activeOutfitId: string;
}

export interface ActiveTimedEvent {
  title: string;
  mode: 'drama_fight' | 'tactical_alliance';
  endsAt: number;
  totalSeconds: number;
  episodeId: number;
  bonusCash: number;
}

export interface QueuedSpeechTurn {
  speakerId: CharacterId;
  text: string;
  emotion?: EmotionState;
  gesture?: GestureState;
  voiceDirection?: string;
}

export type BillingSku =
  | 'single_episode'
  | 'vip_all_access_monthly'
  | 'season_binge_bundle'
  | 'currency_starter_099'
  | 'currency_drama_299'
  | 'currency_vault_499'
  | 'single_season_pass'
  | 'generation_era_pass'
  | 'franchise_mogul_pass';

export interface CheckoutTarget {
  sku: BillingSku;
  episodeId?: number;
  episodeCode?: string;
  episodeTitle?: string;
  seasonNumber?: number;
  generationId?: GenerationId;
  modalMode?: 'episode_unlock' | 'store';
  initialStoreTab?: 'vip' | 'currency';
  sourceTrigger?: 'locked_episode' | 'header_cash' | 'upgrade' | 'shade' | 'tea' | 'header_vip';
}

export interface CustomBadGirlProfile {
  id: CharacterId;
  name: string;
  moniker: string;
  handle: string;
  age: number;
  hometown: string;
  generation: GenerationId;
  baseRigId: BuiltInCharacterId;
  appearanceLabel: string;
  hairstyleLabel: string;
  outfitStyleLabel: string;
  customOutfitTintHex: string | null;
  personalityId: PersonalityArchetypeId;
  attitudeSummary: string;
  voiceProfileId: string;
  backstory: string;
  entranceStyle: string;
  catchphrase: string;
  auditionWhyBelong: string;
  auditionShadeLine: string;
  portraitUrl?: string;
  createdAt: string;
}

export interface SeasonCastingRecord {
  seasonNumber: number;
  selectedCastIds: CharacterId[];
  fanFavoriteWinnerId?: CharacterId;
  fanVotes: Record<string, number>;
  playerBallotsUsed: number;
  castConfirmed: boolean;
  announcedAt?: string;
}

export type ReplacementSourceMode =
  | 'existing_roster'
  | 'custom_created'
  | 'new_created'
  | 'surprise_replacement';

export interface MidSeasonReplacementRecord {
  id: string;
  seasonNumber: number;
  triggeredAfterEpisodeInSeason: number;
  eliminatedCharacterId: CharacterId;
  replacementCharacterId: CharacterId;
  mode: ReplacementSourceMode;
  entranceStance: 'alliance' | 'rivalry' | 'strategic';
  createdAt: string;
}

export interface PendingReplacementTrigger {
  seasonNumber: number;
  eliminatedCharacterId: CharacterId;
  episodeInSeason: number;
}

export interface FightRecord {
  id: string;
  seasonNumber: number;
  episodeNumber: number;
  fighter1Id: CharacterId;
  fighter2Id: CharacterId;
  venueId: VenueId;
  headline: string;
  cause: string;
  intensity: 'heated_argument' | 'shoving_match' | 'full_brawl';
  userIntervention: 'broke_it_up' | 'picked_side' | 'filmed_drama' | 'let_it_play';
  winnerId?: CharacterId;
  winnerName?: string;
  victoryMethod?: string;
  outcome: string;
  timestamp: string;
  confessional1Text: string;
  confessional2Text: string;
}

export interface CinematicFightData {
  id?: string;
  fighter1Id: CharacterId;
  fighter2Id: CharacterId;
  venueId: VenueId;
  seasonNumber: number;
  episodeNumber: number;
  headline: string;
  triggerCause?: string;
  cause?: string;
  fighter1Taunt?: string;
  fighter2Taunt?: string;
  bystanderIds: CharacterId[];
  confessional1Quote?: string;
  confessional2Quote?: string;
  initialStance?: 'aggressive' | 'defensive' | 'taunting';
  isSlowMotionReplay?: boolean;
  predeterminedWinnerId?: CharacterId;
}

export interface HouseEntranceData {
  id?: string;
  characterId?: CharacterId;
  entrantId?: CharacterId;
  seasonNumber: number;
  isMidSeasonReplacement?: boolean;
  replacingCharacterId?: CharacterId;
  introLine?: string;
  catchphrase?: string;
  hometown?: string;
  moniker?: string;
  currentHousemateIds?: CharacterId[];
  housemateIds?: CharacterId[];
  venueId?: VenueId;
}

export interface SeasonFinaleEliminationData {
  seasonNumber: number;
  seasonTitle: string;
  eliminatedCharacterId: CharacterId;
  remainingHousemateIds: CharacterId[];
  hostAnnouncement: string;
  eliminationReason: string;
  exitSpeech: string;
  housemateReactionQuote: string;
  cliffhangerNextSeasonText: string;
  nextSeasonTheme: string;
}

export type SceneWardrobeMode =
  | 'seasonal_default'
  | 'pool_yacht_swim'
  | 'club_nightlife'
  | 'bedroom_sleepwear'
  | 'foyer_feud_fight'
  | 'reunion_gala'
  | 'vip_store_custom';

export type WardrobeFootwearMode =
  | 'heels'
  | 'stilettos'
  | 'platform_boots'
  | 'sneakers_slides'
  | 'resort_sandals';

export type WardrobeHeadwearMode =
  | 'none'
  | 'silk_bonnet'
  | 'silk_headscarf'
  | 'fur_headband'
  | 'crystal_tiara';

export type WardrobeEyewearMode =
  | 'none'
  | 'resort_shades'
  | 'cyber_visor'
  | 'boss_frames';

export type WardrobeJewelryMode =
  | 'default_hoops'
  | 'none_fight'
  | 'diamond_choker'
  | 'y2k_rhinestone'
  | 'gold_layered'
  | 'pearl_glam';

export type WardrobeGarmentCut =
  | 'street_couture'
  | 'swimwear'
  | 'y2k_velour'
  | 'club_mini'
  | 'sleepwear_satin'
  | 'executive_blazer'
  | 'reunion_gown'
  | 'winter_chalet'
  | 'festival_baddie';

export interface WardrobeVisualSpec {
  cacheKey: string;
  topHex: string;
  bottomHex: string;
  accentHex: string;
  trimHex: string;
  themeAccentHex: string;
  garmentCut: WardrobeGarmentCut;
  footwearMode: WardrobeFootwearMode;
  headwearMode: WardrobeHeadwearMode;
  eyewearMode: WardrobeEyewearMode;
  jewelryMode: WardrobeJewelryMode;
  removeDanglingEarrings: boolean;
  sheerCoverUp: boolean;
  satinSheen: boolean;
  rhinestoneSparkle: boolean;
  fauxFurCollar: boolean;
  /** Blend strength 0..1 for transforming top & bottom pixels cleanly while preserving 2D illustrated shading */
  recolorStrength: number;
}

export interface SeasonFashionTheme {
  seasonNumber: number;
  themeName: string;
  shortTag: string;
  fashionSummary: string;
  defaultCut: WardrobeGarmentCut;
  primaryPalette: [string, string, string];
  defaultFootwear: WardrobeFootwearMode;
  defaultHeadwear: WardrobeHeadwearMode;
  defaultEyewear: WardrobeEyewearMode;
  defaultJewelry: WardrobeJewelryMode;
  satinSheen?: boolean;
  rhinestoneSparkle?: boolean;
  fauxFurCollar?: boolean;
  sheerCoverUp?: boolean;
}

export interface ResolvedWardrobeLook {
  outfitId: string;
  outfitName: string;
  seasonNumber: number;
  seasonThemeName: string;
  sceneMode: SceneWardrobeMode;
  isSceneOverride: boolean;
  overrideLabel: string;
  styleSummary: string;
  visualSpec: WardrobeVisualSpec;
}


