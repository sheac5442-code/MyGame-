import { CharacterId, EmotionState, GenerationId, GestureState } from './game';

export type ComedianId = 'dezi_comedian' | 'letta_comedian';

export type ComedianPoseId =
  | 'dezi_rust_jumpsuit'
  | 'dezi_olive_casual'
  | 'dezi_blue_dress_roast'
  | 'dezi_white_crop'
  | 'letta_gold_sequin'
  | 'letta_burgundy_point'
  | 'letta_beige_blazer'
  | 'letta_emerald_mic';

export type ComedyBackdropId = 'duo_comedy_stage' | 'solo_spotlight_stage';

export type ComedyBeatKind =
  | 'setup'
  | 'punchline'
  | 'interruption'
  | 'banter_dispute'
  | 'reenactment'
  | 'callback'
  | 'unexpected_twist';

export type AudienceReactionLevel =
  | 'smirk_ripples'
  | 'crowd_laugh'
  | 'uproar'
  | 'ohhh_roast'
  | 'standing_ovation';

export interface ComedyBeat {
  id: string;
  speakerId: ComedianId;
  coHostPoseId?: ComedianPoseId;
  poseId: ComedianPoseId;
  backdropId?: ComedyBackdropId;
  beatKind: ComedyBeatKind;
  bitTitle?: string;
  lines: string[];
  emotion: EmotionState;
  gesture: GestureState;
  voiceDirection: string;
  audienceReaction: AudienceReactionLevel;
  audienceCaption: string;
  roastedCharacterIds?: CharacterId[];
  /** Optional joke tag used by archive/callback deduplication */
  jokeTag: string;
}

export interface ComedyReactionShot {
  characterId: CharacterId;
  emotion: EmotionState;
  reactionLine: string;
  triggerAfterBeatIndex: number;
}

export interface ComedyRoutine {
  id: string;
  seasonNumber: number;
  generation: GenerationId;
  title: string;
  subtitle: string;
  backdropId: ComedyBackdropId;
  ambienceMood: 'comedy_club';
  referencedCharacterIds: CharacterId[];
  referencedEventSummaries: string[];
  callbackTags: string[];
  hostHandoffLine: string;
  duoIntroLine: string;
  beats: ComedyBeat[];
  reactionShots: ComedyReactionShot[];
  closingTagLine: string;
  continuityNote: string;
}

export interface ComedianPoseSpec {
  id: ComedianPoseId;
  comedianId: ComedianId;
  label: string;
  outfitDescription: string;
  stageEnergyTag: string;
  imageUrl: string;
  rigId: string;
}

export interface ComedianProfileSpec {
  id: ComedianId;
  name: string;
  moniker: string;
  archetypeLabel: string;
  birthday: string;
  zodiac: string;
  hometown: string;
  regionTag: string;
  voiceProfileId: string;
  comedyStyle: string;
  personalitySummary: string;
  dynamicWithPartner: string;
  fashionIdentity: string;
  signatureCatchphrases: string[];
  poses: ComedianPoseSpec[];
}

export interface ComedyArchiveEntry {
  routineId: string;
  seasonNumber: number;
  episodeInSeason?: number;
  title: string;
  performedAt: number;
  comediansLabel: string;
  jokesDelivered: string[];
  referencedCharacterIds: CharacterId[];
  referencedEvents: string[];
  callbackHistory: string[];
  followedPoetTitle?: string;
}
