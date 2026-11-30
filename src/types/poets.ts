import { CharacterId, EmotionState, GenerationId, GestureState } from './game';

export type PoetId = 'ty_poet' | 'mary_poet';

export type PoetPoseId =
  | 'ty_red_blazer'
  | 'ty_stage_mic'
  | 'ty_white_blazer'
  | 'ty_maroon_corset'
  | 'mary_emerald_gown'
  | 'mary_gold_robe'
  | 'mary_knit_journal'
  | 'mary_black_leather';

export type PoetBackdropAngle =
  | 'center_stage'
  | 'warm_lounge'
  | 'blue_spotlight'
  | 'purple_confrontation'
  | 'backstage_entrance'
  | 'daytime_soundcheck'
  | 'mic_audience_pov';

export type PoetPerformanceFormat =
  | 'ty_solo'
  | 'mary_solo'
  | 'ty_mary_duet'
  | 'two_perspectives'
  | 'final_word';

export const POETRY_CATEGORIES = [
  'The Untold Story',
  'Behind the Beauty',
  'The Real Me',
  'Broken Trust',
  'Fake Friends',
  'Family Secrets',
  'Motherhood',
  'Fatherhood',
  'Childhood Wounds',
  'Love and Betrayal',
  'Survival',
  'Street Life',
  'Faith and Redemption',
  'Jealousy and Envy',
  'The Villain',
  'The Misunderstood',
  'The Comeback',
  'The Truth',
  'Revenge',
  'Forgiveness',
  'Strength',
  'Loyalty',
  'Sisterhood',
  'Brotherhood',
  'The Unspoken',
  'Lessons Learned',
  'Growth and Transformation',
  'Hidden Pain',
  'Self-Worth',
  'Accountability',
  'Second Chances',
  'Sacrifice',
  'Lost Love',
  'Family Loyalty',
  'Emotional Conflict',
] as const;

export type PoetryCategory = (typeof POETRY_CATEGORIES)[number];

export type PoetStoryTriggerType =
  | 'reunion_finale'
  | 'betrayal'
  | 'friendship_broken'
  | 'family_revelation'
  | 'elimination_tribute'
  | 'comeback_redemption'
  | 'cast_portrait'
  | 'signature_showcase';

export type PoetryStyleTag =
  | 'raw_slam_spoken_word'
  | 'sharp_street_conscious'
  | 'boardroom_ambition'
  | 'unfiltered_accountability'
  | 'soulful_melodic'
  | 'heartbreak_healing'
  | 'coastal_confessional'
  | 'emotional_conflict_grace';

export interface PoetLineTurn {
  id: string;
  poetId: PoetId;
  poseId: PoetPoseId;
  styleTag?: PoetryStyleTag;
  stanzaLabel?: string;
  lines: string[];
  emotion: EmotionState;
  gesture: GestureState;
  voiceDirection: string;
  /** Subtle live underground poetry-slam room reaction between/under stanzas (e.g., finger snaps, "Mmm!", "Speak, sis!") */
  crowdCue?: string;
}

export interface CastReactionShot {
  characterId: CharacterId;
  emotion: EmotionState;
  reactionLine: string;
  triggerAfterTurnIndex: number;
}

export interface PoemAdditionalSection {
  id: string;
  title: string;
  themeContext: string;
  lines: string[];
  text: string;
}

export interface PoemPiece {
  id: string;
  title: string;
  /** True only for the creator's exact personal signature poems */
  isCreatorSignature?: boolean;
  /** True if verbatim creator stanzas are still awaiting paste/restore */
  creatorVerbatimPending?: boolean;
  /** Keep organizational title separate from body (especially for Mary's Conflict Within) */
  hideTitleInsidePerformanceBody?: boolean;
  poetId: PoetId | 'both';
  performanceFormat: PoetPerformanceFormat;
  /** Strict poetry style tag enforcing poet-to-poem voice & theme alignment */
  styleTag: PoetryStyleTag;
  secondaryStyleTag?: PoetryStyleTag;
  category: PoetryCategory;
  secondaryCategories?: PoetryCategory[];
  backdropAngle: PoetBackdropAngle;
  ambienceMood: 'ty_unfiltered' | 'mary_emotional' | 'duet_legacy';
  /** Canon metadata used by verifyPoemContinuity */
  subjectCharacterId?: CharacterId;
  addressedCharacterId?: CharacterId;
  relatedCharacterIds: CharacterId[];
  generationFocus?: GenerationId;
  minSeason?: number;
  maxSeason?: number;
  spoilerSafeAfterEpisode?: number;
  triggerType: PoetStoryTriggerType;
  /** Additional story triggers where this poem naturally fits */
  secondaryTriggerTypes?: PoetStoryTriggerType[];
  /** Emotional and storyline keywords for contextual scene matching */
  themeKeywords?: string[];
  /** Verbatim original poem text preserved for archive display */
  originalPoemText?: string;
  /** Preserved companion/additional poem sections belonging to the same poem entry */
  additionalSections?: PoemAdditionalSection[];
  /** Emotional context summary for archive tracking */
  emotionalContext?: string;
  hostAnnouncement: string;
  poetIntroLine: string;
  turns: PoetLineTurn[];
  reactionShots: CastReactionShot[];
  closingLine: string;
  continuityNote: string;
}

export interface PoetPoseSpec {
  id: PoetPoseId;
  poetId: PoetId;
  label: string;
  outfitDescription: string;
  moodTag: string;
  imageUrl: string;
  rigId: string;
}

export interface PoetProfileSpec {
  id: PoetId;
  name: string;
  gender: 'Female';
  pronouns: 'She / Her';
  zodiac: string;
  hometown: string;
  moniker: string;
  archetypeLabel: string;
  styleLabel: string;
  styleTags: PoetryStyleTag[];
  voiceProfileId: string;
  signatureSummary: string;
  styleDescription: string;
  performanceStyle: string;
  fashionIdentity: string;
  defaultPoseId: PoetPoseId;
  poses: PoetPoseSpec[];
  signaturePoemId: string;
}

export interface PoetryArchiveEntry {
  poemId: string;
  title: string;
  poetName?: string;
  poetLabel: string;
  category: PoetryCategory;
  themes?: string[];
  emotionalContext?: string;
  originalPoemText?: string;
  additionalSections?: Array<{
    id: string;
    title: string;
    themeContext: string;
    text: string;
  }>;
  performanceFormat: PoetPerformanceFormat;
  seasonNumber: number;
  episodeInSeason?: number;
  storylineEvent?: string;
  performedAt: number;
  triggerType: PoetStoryTriggerType;
  subjectName?: string;
}
