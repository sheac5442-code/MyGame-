import { CharacterId, VenueId } from './game';

export type SocialReactionKind = 'love' | 'fire' | 'tea' | 'laugh' | 'gasp' | 'shade';

export type SocialPostKind =
  | 'status'
  | 'photo'
  | 'video_clip'
  | 'shady_subliminal'
  | 'leaked_screenshot'
  | 'deleted_receipt'
  | 'public_apology'
  | 'reunion_throwback'
  | 'birthday_shoutout'
  | 'alliance_announcement'
  | 'online_argument';

export interface NetworkComment {
  id: string;
  authorId: CharacterId | 'player';
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  text: string;
  timestampLabel: string;
  likes: number;
  likedByPlayer?: boolean;
  replyToCommentId?: string;
  replyToName?: string;
  tone?: 'support' | 'shade' | 'defense' | 'funny' | 'receipt';
}

export interface LeakedScreenshotPayload {
  chatContextLabel: string;
  senderId: CharacterId | 'player';
  senderName: string;
  recipientId: CharacterId | 'player';
  recipientName: string;
  leakedById: CharacterId | 'player';
  leakedByName: string;
  messages: Array<{
    senderId: CharacterId | 'player';
    senderName: string;
    text: string;
    time: string;
  }>;
  verifiedEvidence: boolean;
}

export interface NetworkPost {
  id: string;
  kind: SocialPostKind;
  authorId: CharacterId | 'player';
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  caption: string;
  subliminalTargetId?: CharacterId;
  taggedCharacterIds?: CharacterId[];
  venueId?: VenueId;
  venueTag: string;
  mediaUrl?: string;
  mediaCaption?: string;
  videoDurationLabel?: string;
  leakedScreenshot?: LeakedScreenshotPayload;
  isDeletedControversy?: boolean;
  deletedNote?: string;
  evidenceTag?: string;
  savedAsEvidence?: boolean;
  hashtags: string[];
  reactions: Record<SocialReactionKind, number>;
  playerReaction?: SocialReactionKind | null;
  timestampLabel: string;
  seasonNumber: number;
  episodeNumber?: number;
  unlockMinSeason: number;
  unlockMinEpisodeId: number;
  comments: NetworkComment[];
  rumorTopicId?: string;
  isViral?: boolean;
  argumentState?: 'active' | 'resolved' | 'escalated';
}

export interface CharacterStoryItem {
  id: string;
  characterId: CharacterId;
  characterName: string;
  characterHandle: string;
  avatarUrl: string;
  caption: string;
  backdropUrl: string;
  moodLabel: string;
  timestampLabel: string;
  seasonNumber: number;
  unlockMinSeason: number;
  unlockMinEpisodeId: number;
  viewedByPlayer?: boolean;
  replyPrompt?: string;
}

export interface DmChoiceOption {
  id: string;
  label: string;
  replyText: string;
  tone: 'loyal' | 'shady' | 'neutral' | 'alliance';
  responseText: string;
  relationshipDelta?: {
    friendship?: number;
    trust?: number;
    rivalry?: number;
    loyalty?: number;
    jealousy?: number;
    inAlliance?: boolean;
  };
}

export interface DmMessage {
  id: string;
  senderId: CharacterId | 'player';
  senderName: string;
  text: string;
  timestampLabel: string;
  isLeakedToFeed?: boolean;
  choiceReplyOptions?: DmChoiceOption[];
  selectedChoiceId?: string;
}

export interface DmThread {
  id: string;
  isGroupChat: boolean;
  title: string;
  subtitle: string;
  participantIds: CharacterId[];
  unlockMinSeason: number;
  unlockMinEpisodeId: number;
  unreadCount: number;
  lastMessageTime: string;
  isSecretAllianceChat?: boolean;
  messages: DmMessage[];
}

export type SocialNotificationType =
  | 'mention'
  | 'comment'
  | 'reply'
  | 'dm'
  | 'leak_alert'
  | 'rumor'
  | 'deleted_post'
  | 'follower'
  | 'argument';

export interface SocialNotification {
  id: string;
  type: SocialNotificationType;
  actorId: CharacterId | 'player';
  actorName: string;
  actorAvatar: string;
  headline: string;
  previewText: string;
  timestampLabel: string;
  read: boolean;
  targetPostId?: string;
  targetThreadId?: string;
  targetProfileId?: CharacterId;
  unlockMinSeason: number;
  unlockMinEpisodeId: number;
}

export interface TrendingHashtag {
  tag: string;
  topicLabel: string;
  postCount: number;
  heatLevel: 'Trending' | 'Exploding' | 'Reunion Evidence';
  summary: string;
  unlockMinSeason: number;
  unlockMinEpisodeId: number;
}

export interface RumorThread {
  id: string;
  title: string;
  summary: string;
  targetCharacterIds: CharacterId[];
  sourceCharacterId: CharacterId;
  credibilityScore: number;
  spreadCount: number;
  status: 'circulating' | 'verified_receipt' | 'debunked';
  unlockMinSeason: number;
  unlockMinEpisodeId: number;
  linkedPostId?: string;
  playerStance?: 'boosted' | 'debunked' | null;
}

export interface CharacterSocialMeta {
  characterId: CharacterId;
  name: string;
  moniker: string;
  handle: string;
  avatarUrl: string;
  generation: 1 | 2 | 3 | 4;
  postingStyle: string;
  socialBio: string;
  followerBase: number;
  followingBase: number;
  verified: boolean;
  accentColor: string;
}

export interface BadgirlsSocialNetworkState {
  followingIds: CharacterId[];
  castFollowersExtra: Record<string, number>;
  castUnfollowedEvents: Array<{
    id: string;
    byId: CharacterId;
    targetId: CharacterId;
    reason: string;
    seasonNumber: number;
  }>;
  posts: NetworkPost[];
  stories: CharacterStoryItem[];
  dmThreads: DmThread[];
  notifications: SocialNotification[];
  rumors: RumorThread[];
  savedEvidencePostIds: string[];
  playerHandle: string;
  playerDisplayName: string;
  playerBio: string;
  unlockedMilestoneIds: string[];
  lastUpdatedAt: number;
}
