import { CharacterId, EmotionState, GestureState, VenueId } from './game';
import { CutsceneMusicMood, CutsceneSfxCue } from '../services/cutsceneMusicEngine';

export type BtsMusicMood =
  | CutsceneMusicMood
  | 'luxury'
  | 'emotional'
  | 'tension'
  | 'suspense'
  | 'triumph';

export type BtsCategoryId =
  | 'untold_story'
  | 'behind_closed_doors'
  | 'before_the_fame'
  | 'the_real_tea'
  | 'confessionals'
  | 'family_matters'
  | 'the_fallout'
  | 'deleted_scenes'
  | 'the_other_side'
  | 'unseen_moments';

export type BtsCanonStatus =
  | 'Established Canon Expansion'
  | 'Supplemental Fictional Scene'
  | 'Alternate Perspective';

export type BtsTimelineRelation = 'BEFORE' | 'DURING' | 'AFTER';

export type BtsCameraPreset =
  | 'wide'
  | 'left_closeup'
  | 'right_closeup'
  | 'center_closeup'
  | 'confessional_tight'
  | 'over_shoulder';

export type BtsActorMotion =
  | 'walk_in_left'
  | 'walk_in_right'
  | 'step_forward'
  | 'turn_suspicious'
  | 'walk_away'
  | 'idle';

export interface BtsCategoryMeta {
  id: BtsCategoryId;
  order: number;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
}

export interface BtsScreenplayBeat {
  id: string;
  speakerId: CharacterId;
  speakerDisplayName: string;
  /** Spoken reality-TV dialogue line (voiced via character's canonical voice profile) */
  text: string;
  /** Screenplay camera direction for this beat */
  cameraDirection: string;
  /** Physical movement and blocking description */
  characterAction: string;
  /** Facial expression and vocal subtext cue */
  facialExpression: string;
  emotion: EmotionState;
  gesture: GestureState;
  cameraPreset: BtsCameraPreset;
  actorMotion?: BtsActorMotion;
  /** Ambient background audio cue displayed in documentary script view */
  backgroundSound?: string;
  /** Dynamic background score mood synced to cutsceneMusicEngine */
  musicCue?: BtsMusicMood;
  /** Optional sound effect cue */
  sfxCue?: CutsceneSfxCue;
  /** Optional scene transition cue (e.g. HARD CUT, SLOW FADE, CONFESSIONAL CUT) */
  sceneTransition?: string;
  /** True when the speaker addresses the documentary camera directly */
  isConfessional?: boolean;
  /** Character being addressed on stage for natural eye contact */
  targetCharacterId?: CharacterId | 'player';
  /** Characters physically standing on stage during this beat (1-3) */
  stageCastIds?: CharacterId[];
  /** Optional override for venue mid-scene (e.g., flashback or confessional cutaway) */
  venueOverride?: VenueId;
}

export interface BtsPerspectiveBranch {
  id: string;
  characterId: CharacterId;
  characterName: string;
  label: string;
  summary: string;
  beats: BtsScreenplayBeat[];
  endingRevelation: string;
}

export interface BtsSceneDefinition {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  categoryId: BtsCategoryId;
  canonStatus: BtsCanonStatus;
  /** Explicit canon note distinguishing established events from supplemental scenes */
  canonBoundaryNote: string;
  timelineRelation: BtsTimelineRelation;
  seasonNumber: number;
  episodeNumber?: number;
  episodeTitle?: string;
  generation: 1 | 2 | 3 | 4;
  /** Season threshold for spoiler warning (0 = safe from Season 1) */
  spoilerSeason: number;
  /** Features the uploaded 7-woman featured group cast (Nylah, Zena, Jayda, Nyx, Luna, Priya, Saige) */
  featuredGroupCast?: boolean;
  relationshipArcTag?: string;
  majorEventTag?: string;
  durationLabel: string;
  venueId: VenueId;
  /** Screenplay Header Fields */
  sceneLocation: string;
  timeOfDay: string;
  charactersPresent: CharacterId[];
  backgroundSound: string;
  musicScore: string;
  musicMood: BtsMusicMood;
  sceneTransitions: string;
  endingRevelation: string;
  /** Unlock requirement (Vault Key cost = 0 means immediately unlocked) */
  unlockKeyCost: number;
  unlockHint?: string;
  /** Main screenplay beats */
  beats: BtsScreenplayBeat[];
  /** Optional interactive multi-perspective branches */
  perspectiveBranches?: BtsPerspectiveBranch[];
  /** Optional unlockable Secret Ending unlocked after watching all perspective branches or completing the scene */
  secretEnding?: {
    id: string;
    title: string;
    unlockConditionLabel: string;
    beats: BtsScreenplayBeat[];
    endingRevelation: string;
  };
}

export interface BtsCharacterDossier {
  characterId: CharacterId;
  displayName: string;
  moniker: string;
  generation: 1 | 2 | 3 | 4;
  eraLabel: string;
  hometown: string;
  featuredGroupMember?: boolean;
  /** Clearly separates established main-game facts from supplemental documentary depth */
  establishedCanonFacts: string[];
  supplementalDisclaimer: string;
  /** 21-Facet Deep Character Psychology & History */
  lifeBeforeGame: string;
  upbringingAndChildhood: string;
  familyRelationships: string;
  personality: string;
  insecurities: string;
  biggestFears: string;
  ambitions: string;
  emotionalStruggles: string;
  strengths: string[];
  weaknesses: string[];
  personalBoundaries: string;
  trustIssues: string;
  friendships: string;
  rivalries: string;
  whatMakesThemAngry: string;
  whatMakesThemEmotional: string;
  whatMakesThemLaugh: string;
  whatTheyHide: string;
  whatTheyRegret: string;
  whatTheyWishPeopleUnderstood: string;
  howExperiencesShapeDecisions: string;
  howTheyChangeAcrossSeasons: string;
  /** Playable Exclusive Uncut Confessional Interview */
  confessionalTitle: string;
  confessionalSeasonRef: string;
  confessionalQuotePreview: string;
  confessionalBeats: BtsScreenplayBeat[];
  confessionalEndingRevelation: string;
}

export interface BtsProgressState {
  unlockedSceneIds: string[];
  watchedSceneIds: string[];
  watchedConfessionalIds: string[];
  unlockedSecretEndingIds: string[];
  exploredPerspectives: Record<string, string[]>;
  vaultKeys: number;
  spoilerShieldEnabled: boolean;
}
