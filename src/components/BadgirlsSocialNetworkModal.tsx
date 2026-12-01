import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Bookmark,
  BookmarkCheck,
  Camera,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Compass,
  Feather,
  Flame,
  Hash,
  Home,
  Lock,
  MessageCircle,
  MessageSquare,
  PlusSquare,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Swords,
  UserCheck,
  UserPlus,
  Users,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import {
  CAST_IDS,
  CAST_ROSTER,
  POETS_ROSTER,
  VOICE_PROFILES,
} from '../data/charactersAndVoices';
import { ILLUSTRATED_2D_SPRITES } from '../data/illustratedCharacterSprites';
import {
  getCharacterSocialMeta,
} from '../data/badgirlsSocialNetworkData';
import { VENUES } from '../data/venuesAndStore';
import { audioEngine } from '../services/audioAndVoice';
import { CurseStyledText } from './AnimatedDialogueText';
import { getEffectivePortrait } from '../services/customPortraitStorage';
import {
  generateInCharacterReply,
  getStorylineFrontier,
  getUnlockedTrendingTags,
  saveSocialNetworkState,
  triggerOrganicNetworkPulse,
} from '../services/socialNetworkEngine';
import { enforceMildProfanityFilter } from '../utils/dialogueContentFilter';
import {
  CharacterId,
  CharacterRelationshipState,
  FightRecord,
  VenueId,
} from '../types/game';
import {
  BadgirlsSocialNetworkState,
  CharacterStoryItem,
  DmChoiceOption,
  NetworkComment,
  NetworkPost,
  RumorThread,
  SocialNotification,
  SocialPostKind,
  SocialReactionKind,
} from '../types/socialNetwork';
import { CastPortraitImg } from './CastPortraitImg';

type NetworkTab = 'feed' | 'explore' | 'create' | 'messages' | 'notifications' | 'profiles';
type FeedSubFilter =
  | 'all'
  | 'following'
  | 'media'
  | 'shade_leaks'
  | 'evidence'
  | 'fights';

export interface RelationshipImpactDelta {
  friendship?: number;
  trust?: number;
  rivalry?: number;
  loyalty?: number;
  jealousy?: number;
  reputation?: number;
  inAlliance?: boolean;
}

interface BadgirlsSocialNetworkModalProps {
  isOpen: boolean;
  networkState: BadgirlsSocialNetworkState;
  onUpdateNetworkState: (next: BadgirlsSocialNetworkState) => void;
  relationships: Record<CharacterId, CharacterRelationshipState>;
  onApplyRelationshipDelta: (
    charId: CharacterId,
    delta: RelationshipImpactDelta,
    summaryReason?: string
  ) => void;
  onAdjustShowMetrics?: (deltas: { drama?: number; popularity?: number; cash?: number }) => void;
  activeSeason: number;
  completedEpisodes: number[];
  lastPlayedEpisodeId?: number;
  fightHistory: FightRecord[];
  onReplayFight?: (fight: FightRecord, slowMo: boolean) => void;
  onClose: () => void;
}

const REACTION_ITEMS: Array<{
  kind: SocialReactionKind;
  emoji: string;
  label: string;
}> = [
  { kind: 'love', emoji: '❤️', label: 'Love' },
  { kind: 'fire', emoji: '🔥', label: 'Fire' },
  { kind: 'tea', emoji: '☕', label: 'Tea' },
  { kind: 'laugh', emoji: '😂', label: 'Funny' },
  { kind: 'gasp', emoji: '😱', label: 'Shocked' },
  { kind: 'shade', emoji: '👀', label: 'Shade' },
];

const POST_KIND_LABELS: Record<SocialPostKind, string> = {
  status: 'Status Update',
  photo: 'Photo Post',
  video_clip: 'Video Clip',
  shady_subliminal: 'Shady Subliminal',
  leaked_screenshot: 'Leaked Screenshot',
  deleted_receipt: 'Deleted Receipt',
  public_apology: 'Public Apology',
  reunion_throwback: 'Reunion Throwback',
  birthday_shoutout: 'Birthday Shout-Out',
  alliance_announcement: 'Alliance Announcement',
  online_argument: 'Online Argument',
};

function formatCompactCount(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return String(num);
}

export const BadgirlsSocialNetworkModal: React.FC<BadgirlsSocialNetworkModalProps> = ({
  isOpen,
  networkState,
  onUpdateNetworkState,
  relationships,
  onApplyRelationshipDelta,
  onAdjustShowMetrics,
  activeSeason,
  completedEpisodes,
  lastPlayedEpisodeId,
  fightHistory,
  onReplayFight,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<NetworkTab>('feed');
  const [feedFilter, setFeedFilter] = useState<FeedSubFilter>('all');
  const [activeHashtagFilter, setActiveHashtagFilter] = useState<string | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<CharacterId>('carmen');
  const [profileDirectoryGen, setProfileDirectoryGen] = useState<'all' | 1 | 2 | 3 | 4 | 'poets'>('all');
  const [activeThreadId, setActiveThreadId] = useState<string>(
    networkState.dmThreads[0]?.id || 'dm_group_house_tea'
  );
  const [mobileDmListOpen, setMobileDmListOpen] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [storyReplyText, setStoryReplyText] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Comment & reply drafts
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [replyingToByPost, setReplyingToByPost] = useState<
    Record<string, { commentId: string; authorName: string } | null>
  >({});
  const [dmDraft, setDmDraft] = useState<string>('');
  const [playingVideoPostId, setPlayingVideoPostId] = useState<string | null>(null);

  // Create Post form state
  const [createKind, setCreateKind] = useState<SocialPostKind>('status');
  const [createCaption, setCreateCaption] = useState<string>('');
  const [createVenueId, setCreateVenueId] = useState<VenueId>(VenueId.VIP_LOUNGE);
  const [createTagCharId, setCreateTagCharId] = useState<CharacterId | ''>('carmen');
  const [createHashtagsInput, setCreateHashtagsInput] = useState<string>(
    '#BaddiesToBoardrooms #BoardroomTea'
  );
  const [includeVenuePhoto, setIncludeVenuePhoto] = useState<boolean>(true);

  const frontier = useMemo(
    () => getStorylineFrontier(activeSeason, completedEpisodes, lastPlayedEpisodeId),
    [activeSeason, completedEpisodes, lastPlayedEpisodeId]
  );

  const trendingTags = useMemo(
    () => getUnlockedTrendingTags(frontier, networkState.posts),
    [frontier, networkState.posts]
  );

  const unreadNotificationsCount = useMemo(
    () => networkState.notifications.filter((n) => !n.read).length,
    [networkState.notifications]
  );

  const unreadDmCount = useMemo(
    () => networkState.dmThreads.reduce((sum, t) => sum + (t.unreadCount || 0), 0),
    [networkState.dmThreads]
  );

  const allRosterIds: CharacterId[] = useMemo(() => {
    const base = CAST_IDS.filter((cid) => cid !== 'narrator' && Boolean(CAST_ROSTER[cid]));
    return [...base, 'ty_poet', 'mary_poet'];
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 3200);
  };

  useEffect(() => {
    if (!isOpen) {
      audioEngine.stopSpeechIfOwner('badgirls_social_network');
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      audioEngine.stopSpeechIfOwner('badgirls_social_network');
    };
  }, []);

  // Filtered Feed Posts (declared unconditionally before early return)
  const filteredPosts = useMemo(() => {
    return networkState.posts.filter((p) => {
      if (activeHashtagFilter) {
        const matchTag = p.hashtags.some(
          (h) => h.toLowerCase() === activeHashtagFilter.toLowerCase()
        );
        if (!matchTag) return false;
      }
      if (feedFilter === 'following') {
        return p.authorId === 'player' || networkState.followingIds.includes(p.authorId);
      }
      if (feedFilter === 'media') {
        return Boolean(p.mediaUrl) || p.kind === 'photo' || p.kind === 'video_clip';
      }
      if (feedFilter === 'shade_leaks') {
        return (
          p.kind === 'shady_subliminal' ||
          p.kind === 'leaked_screenshot' ||
          p.kind === 'deleted_receipt' ||
          p.kind === 'online_argument'
        );
      }
      if (feedFilter === 'evidence') {
        return (
          Boolean(p.evidenceTag) ||
          networkState.savedEvidencePostIds.includes(p.id) ||
          p.kind === 'leaked_screenshot' ||
          p.kind === 'deleted_receipt'
        );
      }
      return true;
    });
  }, [
    networkState.posts,
    networkState.followingIds,
    networkState.savedEvidencePostIds,
    feedFilter,
    activeHashtagFilter,
  ]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        profiles: allRosterIds.slice(0, 8),
        posts: networkState.posts.slice(0, 5),
      };
    }
    const profiles = allRosterIds.filter((cid) => {
      const m = getCharacterSocialMeta(cid);
      return (
        m.name.toLowerCase().includes(q) ||
        m.handle.toLowerCase().includes(q) ||
        m.moniker.toLowerCase().includes(q) ||
        m.postingStyle.toLowerCase().includes(q)
      );
    });
    const posts = networkState.posts.filter(
      (p) =>
        p.caption.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.authorHandle.toLowerCase().includes(q) ||
        p.hashtags.some((h) => h.toLowerCase().includes(q)) ||
        (p.evidenceTag && p.evidenceTag.toLowerCase().includes(q))
    );
    return { profiles, posts };
  }, [searchQuery, allRosterIds, networkState.posts]);

  if (!isOpen) return null;

  const commitState = (next: BadgirlsSocialNetworkState) => {
    saveSocialNetworkState(next);
    onUpdateNetworkState(next);
  };

  const speakCharacterVoice = (speakerId: CharacterId, line: string, moodHint?: string) => {
    const member = CAST_ROSTER[speakerId] || POETS_ROSTER[speakerId];
    const rel = relationships[speakerId];
    const vp =
      (rel?.voiceProfileId && VOICE_PROFILES[rel.voiceProfileId]) ||
      (member?.voiceProfileId && VOICE_PROFILES[member.voiceProfileId]) ||
      VOICE_PROFILES.voice_the_boss_f;
    audioEngine.speakCharacterLine({
      speakerId,
      text: line,
      voiceProfile: vp,
      voiceDirection: moodHint || 'Speaking live on the Baddies to Boardrooms Social Network',
      ownerKey: 'badgirls_social_network',
    });
  };

  const handleToggleFollow = (charId: CharacterId) => {
    const isFollowing = networkState.followingIds.includes(charId);
    const meta = getCharacterSocialMeta(charId);
    const nextFollowing = isFollowing
      ? networkState.followingIds.filter((id) => id !== charId)
      : [...networkState.followingIds, charId];
    const extraCur = networkState.castFollowersExtra[charId] || 0;
    const nextExtra = {
      ...networkState.castFollowersExtra,
      [charId]: isFollowing ? Math.max(0, extraCur - 1) : extraCur + 1,
    };

    commitState({
      ...networkState,
      followingIds: nextFollowing,
      castFollowersExtra: nextExtra,
      lastUpdatedAt: Date.now(),
    });

    if (CAST_ROSTER[charId]) {
      onApplyRelationshipDelta(
        charId,
        { friendship: isFollowing ? -2 : 3 },
        isFollowing ? `Unfollowed ${meta.name} online` : `Followed ${meta.name}`
      );
    }
    showToast(isFollowing ? `Unfollowed ${meta.handle}` : `Following ${meta.handle}`);
  };

  const handleReactToPost = (postId: string, kind: SocialReactionKind) => {
    const post = networkState.posts.find((p) => p.id === postId);
    if (!post) return;
    const prevKind = post.playerReaction || null;
    const nextReactions = { ...post.reactions };
    if (prevKind) {
      nextReactions[prevKind] = Math.max(0, (nextReactions[prevKind] || 1) - 1);
    }
    const togglingOff = prevKind === kind;
    if (!togglingOff) {
      nextReactions[kind] = (nextReactions[kind] || 0) + 1;
    }

    const nextPosts = networkState.posts.map((p) =>
      p.id === postId
        ? {
            ...p,
            reactions: nextReactions,
            playerReaction: togglingOff ? null : kind,
          }
        : p
    );

    commitState({
      ...networkState,
      posts: nextPosts,
      lastUpdatedAt: Date.now(),
    });

    if (!togglingOff && post.authorId !== 'player' && CAST_ROSTER[post.authorId]) {
      if (kind === 'love' || kind === 'fire') {
        onApplyRelationshipDelta(post.authorId, { friendship: 2, trust: 1 });
      } else if (kind === 'shade' && post.kind === 'online_argument') {
        onApplyRelationshipDelta(post.authorId, { rivalry: 2, jealousy: 2 });
      }
    }
  };

  const handleToggleEvidenceBookmark = (post: NetworkPost) => {
    const exists = networkState.savedEvidencePostIds.includes(post.id);
    const nextEvidence = exists
      ? networkState.savedEvidencePostIds.filter((id) => id !== post.id)
      : [...networkState.savedEvidencePostIds, post.id];
    const nextPosts = networkState.posts.map((p) =>
      p.id === post.id ? { ...p, savedAsEvidence: !exists } : p
    );
    commitState({
      ...networkState,
      posts: nextPosts,
      savedEvidencePostIds: nextEvidence,
      lastUpdatedAt: Date.now(),
    });
    showToast(
      exists
        ? 'Removed from Reunion Evidence Vault'
        : `Saved ${post.authorName}’s receipt to Reunion Evidence`
    );
  };

  const handleDeletePlayerPost = (post: NetworkPost) => {
    if (post.authorId !== 'player') return;
    const nextPosts = networkState.posts.filter((p) => p.id !== post.id);
    const nextSaved = networkState.savedEvidencePostIds.filter((id) => id !== post.id);
    commitState({
      ...networkState,
      posts: nextPosts,
      savedEvidencePostIds: nextSaved,
      lastUpdatedAt: Date.now(),
    });
    showToast('Post deleted from timeline');
  };

  const handleSubmitComment = (post: NetworkPost) => {
    const raw = enforceMildProfanityFilter((commentDrafts[post.id] || '').trim());
    if (!raw) return;
    const replyMeta = replyingToByPost[post.id] || null;
    const playerComment: NetworkComment = {
      id: `cmt_p_${Date.now()}`,
      authorId: 'player',
      authorName: networkState.playerDisplayName,
      authorHandle: networkState.playerHandle,
      authorAvatar: CAST_ROSTER.priya?.portraitUrl || ILLUSTRATED_2D_SPRITES.priya,
      text: raw,
      timestampLabel: 'Just now',
      likes: 1,
      likedByPlayer: true,
      replyToCommentId: replyMeta?.commentId,
      replyToName: replyMeta?.authorName,
    };

    const updatedComments: NetworkComment[] = [...post.comments, playerComment];
    let autoReplyNotif: SocialNotification | null = null;

    // Trigger authentic in-character reply from post author or tagged cast member
    const responderId: CharacterId =
      post.authorId !== 'player' && (CAST_ROSTER[post.authorId] || POETS_ROSTER[post.authorId])
        ? post.authorId
        : post.taggedCharacterIds?.[0] || 'carmen';
    const respMeta = getCharacterSocialMeta(responderId);
    const replyLine = generateInCharacterReply({
      speakerId: responderId,
      relationships,
      contextType: 'comment_reply',
      playerText: raw,
      targetName: post.authorName,
    });

    const castReply: NetworkComment = {
      id: `cmt_c_${Date.now() + 1}`,
      authorId: responderId,
      authorName: respMeta.name,
      authorHandle: respMeta.handle,
      authorAvatar: respMeta.avatarUrl,
      text: `@${networkState.playerHandle.replace(/^@/, '')} ${replyLine}`,
      timestampLabel: 'Just now',
      likes: 320,
      replyToCommentId: playerComment.id,
      replyToName: networkState.playerDisplayName,
      tone: 'defense',
    };
    updatedComments.push(castReply);

    autoReplyNotif = {
      id: `notif_reply_${Date.now()}`,
      type: 'reply',
      actorId: responderId,
      actorName: respMeta.name,
      actorAvatar: respMeta.avatarUrl,
      headline: `${respMeta.name} replied to your comment`,
      previewText: replyLine.slice(0, 90),
      timestampLabel: 'Just now',
      read: false,
      targetPostId: post.id,
      unlockMinSeason: activeSeason,
      unlockMinEpisodeId: frontier.maxUnlockedEpisodeId,
    };

    if (CAST_ROSTER[responderId]) {
      const lower = raw.toLowerCase();
      const isHostile =
        lower.includes('fake') ||
        lower.includes('lie') ||
        lower.includes('guilty') ||
        lower.includes('shady');
      onApplyRelationshipDelta(
        responderId,
        isHostile
          ? { rivalry: 5, trust: -4, friendship: -3 }
          : { friendship: 4, trust: 3 },
        `Commented on ${respMeta.name}’s post`
      );
      if (isHostile) {
        onAdjustShowMetrics?.({ drama: 3, popularity: 2 });
      } else {
        onAdjustShowMetrics?.({ popularity: 2 });
      }
    }

    speakCharacterVoice(responderId, replyLine, 'Replying in comments on the Baddies to Boardrooms Social Network');

    commitState({
      ...networkState,
      posts: networkState.posts.map((p) =>
        p.id === post.id ? { ...p, comments: updatedComments } : p
      ),
      notifications: autoReplyNotif
        ? [autoReplyNotif, ...networkState.notifications].slice(0, 60)
        : networkState.notifications,
      lastUpdatedAt: Date.now(),
    });

    setCommentDrafts((d) => ({ ...d, [post.id]: '' }));
    setReplyingToByPost((r) => ({ ...r, [post.id]: null }));
  };

  const handleTriggerCastClapback = (post: NetworkPost) => {
    const candidates = allRosterIds.filter(
      (cid) =>
        cid !== post.authorId &&
        cid !== 'ty_poet' &&
        cid !== 'mary_poet' &&
        !relationships[cid]?.eliminated &&
        (CAST_ROSTER[cid]?.debutSeason || 1) <= frontier.maxUnlockedSeason
    );
    const rivalId =
      post.taggedCharacterIds?.find((id) => id !== post.authorId) ||
      candidates[Math.floor(Math.random() * candidates.length)] ||
      'jayda';
    const meta = getCharacterSocialMeta(rivalId);
    const line = generateInCharacterReply({
      speakerId: rivalId,
      relationships,
      contextType: 'argument_back',
      playerText: 'shady',
    });

    const newCmt: NetworkComment = {
      id: `cmt_stir_${Date.now()}`,
      authorId: rivalId,
      authorName: meta.name,
      authorHandle: meta.handle,
      authorAvatar: meta.avatarUrl,
      text: line,
      timestampLabel: 'Just now',
      likes: 1840,
      tone: 'shade',
    };

    const nextPosts = networkState.posts.map((p) =>
      p.id === post.id
        ? {
            ...p,
            argumentState: 'escalated' as const,
            comments: [...p.comments, newCmt],
          }
        : p
    );

    commitState({
      ...networkState,
      posts: nextPosts,
      lastUpdatedAt: Date.now(),
    });
    speakCharacterVoice(rivalId, line, 'Dropping a clapback under a viral social post');
    onAdjustShowMetrics?.({ drama: 3 });
  };

  const handleOrganicPulse = () => {
    const { nextState, pulseHeadline } = triggerOrganicNetworkPulse({
      state: networkState,
      frontier,
      relationships,
    });
    onUpdateNetworkState(nextState);
    if (pulseHeadline) {
      showToast(pulseHeadline);
    } else {
      showToast('Timeline refreshed with latest cast activity');
    }
  };

  const handleCreatePlayerPost = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = enforceMildProfanityFilter(createCaption.trim());
    if (!trimmed) return;

    const hashtags = createHashtagsInput
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    const taggedList: CharacterId[] = createTagCharId ? [createTagCharId] : [];
    const newPostId = `post_player_${Date.now()}`;
    const venueMeta = VENUES[createVenueId] || VENUES[VenueId.VIP_LOUNGE];

    const initialComments: NetworkComment[] = [];
    const notificationsToAdd: SocialNotification[] = [];

    if (createTagCharId) {
      const taggedMeta = getCharacterSocialMeta(createTagCharId);
      const isCallout =
        createKind === 'shady_subliminal' || createKind === 'online_argument';
      const replyLine = generateInCharacterReply({
        speakerId: createTagCharId,
        relationships,
        contextType: 'tagged_callout',
        playerText: isCallout ? 'shady' : trimmed,
      });
      initialComments.push({
        id: `cmt_tag_${Date.now()}`,
        authorId: createTagCharId,
        authorName: taggedMeta.name,
        authorHandle: taggedMeta.handle,
        authorAvatar: taggedMeta.avatarUrl,
        text: replyLine,
        timestampLabel: 'Just now',
        likes: 940,
        tone: isCallout ? 'defense' : 'support',
      });
      notificationsToAdd.push({
        id: `notif_tag_${Date.now()}`,
        type: 'mention',
        actorId: createTagCharId,
        actorName: taggedMeta.name,
        actorAvatar: taggedMeta.avatarUrl,
        headline: `${taggedMeta.name} reacted to your ${POST_KIND_LABELS[createKind]}`,
        previewText: replyLine.slice(0, 90),
        timestampLabel: 'Just now',
        read: false,
        targetPostId: newPostId,
        unlockMinSeason: activeSeason,
        unlockMinEpisodeId: frontier.maxUnlockedEpisodeId,
      });
      if (CAST_ROSTER[createTagCharId]) {
        onApplyRelationshipDelta(
          createTagCharId,
          isCallout
            ? { rivalry: 7, jealousy: 5, trust: -5 }
            : createKind === 'alliance_announcement'
              ? { friendship: 8, loyalty: 7, trust: 6, inAlliance: true }
              : createKind === 'public_apology'
                ? { friendship: 6, trust: 7, rivalry: -5 }
                : { friendship: 4, trust: 2 },
          `Tagged ${taggedMeta.name} in ${POST_KIND_LABELS[createKind]}`
        );
      }
      speakCharacterVoice(createTagCharId, replyLine, 'Reacting live to being tagged online');
    }

    const newPost: NetworkPost = {
      id: newPostId,
      kind: createKind,
      authorId: 'player',
      authorName: networkState.playerDisplayName,
      authorHandle: networkState.playerHandle,
      authorAvatar: CAST_ROSTER.priya?.portraitUrl || ILLUSTRATED_2D_SPRITES.priya,
      caption: trimmed,
      taggedCharacterIds: taggedList,
      venueId: createVenueId,
      venueTag: `${venueMeta.shortName} · S${String(activeSeason).padStart(2, '0')}`,
      mediaUrl:
        includeVenuePhoto || createKind === 'photo' || createKind === 'video_clip'
          ? venueMeta.backgroundUrl
          : undefined,
      videoDurationLabel: createKind === 'video_clip' ? '0:32 CLIP' : undefined,
      hashtags: hashtags.length > 0 ? hashtags : ['#BaddiesToBoardrooms'],
      reactions: { love: 120, fire: 85, tea: 64, laugh: 18, gasp: 22, shade: 14 },
      playerReaction: 'fire',
      timestampLabel: 'Just now',
      seasonNumber: activeSeason,
      unlockMinSeason: activeSeason,
      unlockMinEpisodeId: frontier.maxUnlockedEpisodeId,
      comments: initialComments,
    };

    onAdjustShowMetrics?.({
      popularity: 4,
      drama: createKind === 'shady_subliminal' || createKind === 'online_argument' ? 6 : 2,
      cash: 5000,
    });

    commitState({
      ...networkState,
      posts: [newPost, ...networkState.posts],
      notifications: [...notificationsToAdd, ...networkState.notifications].slice(0, 60),
      lastUpdatedAt: Date.now(),
    });

    setCreateCaption('');
    setActiveTab('feed');
    setFeedFilter('all');
    showToast('Posted to Baddies to Boardrooms Social (+$5,000 Viral Bonus)');
  };

  const handleSelectDmChoice = (threadId: string, messageId: string, opt: DmChoiceOption) => {
    const thread = networkState.dmThreads.find((t) => t.id === threadId);
    if (!thread) return;

    const responderId = thread.participantIds[0] || 'carmen';
    const responderMeta = getCharacterSocialMeta(responderId);

    const playerMsg = {
      id: `dmm_p_${Date.now()}`,
      senderId: 'player' as const,
      senderName: networkState.playerDisplayName,
      text: opt.replyText,
      timestampLabel: 'Just now',
    };
    const castReply = {
      id: `dmm_r_${Date.now() + 1}`,
      senderId: responderId,
      senderName: responderMeta.name,
      text: opt.responseText.replace(/^[^:]+:\s*"?|"?$/g, ''),
      timestampLabel: 'Just now',
    };

    const nextThreads = networkState.dmThreads.map((t) =>
      t.id === threadId
        ? {
            ...t,
            unreadCount: 0,
            lastMessageTime: 'Just now',
            messages: [
              ...t.messages.map((m) =>
                m.id === messageId ? { ...m, selectedChoiceId: opt.id } : m
              ),
              playerMsg,
              castReply,
            ],
          }
        : t
    );

    if (opt.relationshipDelta) {
      thread.participantIds.slice(0, 2).forEach((pid) => {
        if (CAST_ROSTER[pid]) {
          onApplyRelationshipDelta(pid, opt.relationshipDelta!, `DM decision: ${opt.label}`);
        }
      });
    }

    speakCharacterVoice(responderId, castReply.text, 'Sending a private direct message');
    commitState({
      ...networkState,
      dmThreads: nextThreads,
      lastUpdatedAt: Date.now(),
    });
    showToast(
      opt.tone === 'alliance' ? `Secret pact updated with ${responderMeta.name}` : 'DM sent'
    );
  };

  const handleSendCustomDm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = enforceMildProfanityFilter(dmDraft.trim());
    const thread = networkState.dmThreads.find((t) => t.id === activeThreadId);
    if (!trimmed || !thread) return;

    const responderId = thread.participantIds[0] || 'carmen';
    const responderMeta = getCharacterSocialMeta(responderId);
    const replyLine = generateInCharacterReply({
      speakerId: responderId,
      relationships,
      contextType: 'dm_reply',
      playerText: trimmed,
    });

    const nextThreads = networkState.dmThreads.map((t) =>
      t.id === thread.id
        ? {
            ...t,
            unreadCount: 0,
            lastMessageTime: 'Just now',
            messages: [
              ...t.messages,
              {
                id: `dmm_u_${Date.now()}`,
                senderId: 'player' as const,
                senderName: networkState.playerDisplayName,
                text: trimmed,
                timestampLabel: 'Just now',
              },
              {
                id: `dmm_ai_${Date.now() + 1}`,
                senderId: responderId,
                senderName: responderMeta.name,
                text: replyLine,
                timestampLabel: 'Just now',
              },
            ],
          }
        : t
    );

    setDmDraft('');
    speakCharacterVoice(responderId, replyLine, 'Replying in private DMs');
    commitState({
      ...networkState,
      dmThreads: nextThreads,
      lastUpdatedAt: Date.now(),
    });
  };

  const handleLeakThreadToFeed = (thread: (typeof networkState.dmThreads)[number]) => {
    const primaryTargetId = thread.participantIds[0] || 'carmen';
    const targetMeta = getCharacterSocialMeta(primaryTargetId);
    const recentMsgs = thread.messages.slice(-3);
    const leakPostId = `post_leak_${thread.id}_${Date.now()}`;

    const leakPost: NetworkPost = {
      id: leakPostId,
      kind: 'leaked_screenshot',
      authorId: 'player',
      authorName: networkState.playerDisplayName,
      authorHandle: networkState.playerHandle,
      authorAvatar: CAST_ROSTER.priya?.portraitUrl || ILLUSTRATED_2D_SPRITES.priya,
      caption: `Since folks want to whisper differently off camera, here are the exact screenshots from "${thread.title}"! Keep that same energy on the Reunion stage.`,
      taggedCharacterIds: thread.participantIds.slice(0, 3),
      venueId: VenueId.REUNION_STAGE,
      venueTag: `Leaked Receipts · S${String(activeSeason).padStart(2, '0')}`,
      leakedScreenshot: {
        chatContextLabel: `${thread.title} · Captured by You`,
        senderId: primaryTargetId,
        senderName: targetMeta.name,
        recipientId: 'player',
        recipientName: 'You',
        leakedById: 'player',
        leakedByName: networkState.playerDisplayName,
        verifiedEvidence: true,
        messages: recentMsgs.map((m) => ({
          senderId: m.senderId,
          senderName: m.senderName,
          text: m.text,
          time: m.timestampLabel,
        })),
      },
      evidenceTag: `Leaked DM · ${targetMeta.name}`,
      hashtags: ['#LeakedReceipts', '#NoMoreSecrets', `#Season${activeSeason}`],
      reactions: { love: 1200, fire: 4200, tea: 19400, laugh: 1800, gasp: 14200, shade: 9800 },
      playerReaction: 'tea',
      timestampLabel: 'Just leaked',
      seasonNumber: activeSeason,
      unlockMinSeason: activeSeason,
      unlockMinEpisodeId: frontier.maxUnlockedEpisodeId,
      isViral: true,
      comments: [
        {
          id: `lc_${Date.now()}`,
          authorId: primaryTargetId,
          authorName: targetMeta.name,
          authorHandle: targetMeta.handle,
          authorAvatar: targetMeta.avatarUrl,
          text: 'YOU REALLY SCREENSHOTTED A PRIVATE CHAT?! Oh, don’t duck me when cameras turn on!',
          timestampLabel: 'Just now',
          likes: 8400,
          tone: 'defense',
        },
      ],
    };

    const leakNotif: SocialNotification = {
      id: `notif_leak_${Date.now()}`,
      type: 'leak_alert',
      actorId: primaryTargetId,
      actorName: targetMeta.name,
      actorAvatar: targetMeta.avatarUrl,
      headline: `${targetMeta.name} is FURIOUS over your leaked screenshot!`,
      previewText: 'Trust dropped sharply—expect fallout at the next confrontation.',
      timestampLabel: 'Just now',
      read: false,
      targetPostId: leakPostId,
      unlockMinSeason: activeSeason,
      unlockMinEpisodeId: frontier.maxUnlockedEpisodeId,
    };

    thread.participantIds.slice(0, 2).forEach((pid) => {
      if (CAST_ROSTER[pid]) {
        onApplyRelationshipDelta(
          pid,
          { trust: -15, loyalty: -12, rivalry: 14, friendship: -10, inAlliance: false },
          `Leaked private DM screenshot involving ${targetMeta.name}`
        );
      }
    });
    onAdjustShowMetrics?.({ drama: 12, popularity: 6 });
    speakCharacterVoice(
      primaryTargetId,
      'You really screenshotted a private conversation and put it on the feed?! Say less—see me in the foyer!',
      'Furious reaction to a leaked DM screenshot'
    );

    commitState({
      ...networkState,
      posts: [leakPost, ...networkState.posts],
      savedEvidencePostIds: [...networkState.savedEvidencePostIds, leakPostId],
      notifications: [leakNotif, ...networkState.notifications].slice(0, 60),
      lastUpdatedAt: Date.now(),
    });
    setActiveTab('feed');
    showToast(`Screenshot leaked! ${targetMeta.name}’s trust dropped.`);
  };

  const handleOpenOrCreateDm = (charId: CharacterId) => {
    const existing = networkState.dmThreads.find(
      (t) => !t.isGroupChat && t.participantIds.includes(charId)
    );
    if (existing) {
      setActiveThreadId(existing.id);
      setActiveTab('messages');
      setMobileDmListOpen(false);
      commitState({
        ...networkState,
        dmThreads: networkState.dmThreads.map((t) =>
          t.id === existing.id ? { ...t, unreadCount: 0 } : t
        ),
      });
      return;
    }

    const meta = getCharacterSocialMeta(charId);
    const opener = generateInCharacterReply({
      speakerId: charId,
      relationships,
      contextType: 'dm_reply',
    });
    const newThreadId = `dm_direct_${charId}`;
    const newThread = {
      id: newThreadId,
      isGroupChat: false,
      title: `${meta.name} · Private DM`,
      subtitle: `${meta.handle} · ${meta.moniker}`,
      participantIds: [charId],
      unlockMinSeason: activeSeason,
      unlockMinEpisodeId: frontier.maxUnlockedEpisodeId,
      unreadCount: 0,
      lastMessageTime: 'Just now',
      messages: [
        {
          id: `dmm_open_${Date.now()}`,
          senderId: charId,
          senderName: meta.name,
          text: opener,
          timestampLabel: 'Just now',
        },
      ],
    };

    commitState({
      ...networkState,
      dmThreads: [newThread, ...networkState.dmThreads],
      lastUpdatedAt: Date.now(),
    });
    setActiveThreadId(newThreadId);
    setActiveTab('messages');
    setMobileDmListOpen(false);
  };

  const handleRumorStance = (rumor: RumorThread, stance: 'boosted' | 'debunked') => {
    if (rumor.playerStance === stance) return;
    const nextRumors = networkState.rumors.map((r) =>
      r.id === rumor.id
        ? {
            ...r,
            playerStance: stance,
            spreadCount: stance === 'boosted' ? r.spreadCount + 4500 : r.spreadCount,
            credibilityScore:
              stance === 'boosted'
                ? Math.min(99, r.credibilityScore + 6)
                : Math.max(15, r.credibilityScore - 12),
            status:
              stance === 'debunked'
                ? ('debunked' as const)
                : r.credibilityScore >= 82
                  ? ('verified_receipt' as const)
                  : ('circulating' as const),
          }
        : r
    );

    rumor.targetCharacterIds.forEach((cid) => {
      if (CAST_ROSTER[cid]) {
        onApplyRelationshipDelta(
          cid,
          stance === 'boosted'
            ? { rivalry: 6, trust: -5, jealousy: 5 }
            : { friendship: 5, trust: 6, loyalty: 4 },
          stance === 'boosted'
            ? `Amplified rumor "${rumor.title}"`
            : `Defended against rumor "${rumor.title}"`
        );
      }
    });
    onAdjustShowMetrics?.({ drama: stance === 'boosted' ? 5 : -2, popularity: 2 });

    commitState({
      ...networkState,
      rumors: nextRumors,
      lastUpdatedAt: Date.now(),
    });
    showToast(
      stance === 'boosted'
        ? `Rumor amplified across the timeline`
        : `Publicly pushed back on rumor`
    );
  };

  const openCharacterProfile = (charId: CharacterId | 'player') => {
    if (charId === 'player') return;
    setSelectedProfileId(charId);
    setActiveTab('profiles');
  };

  const handleOpenStory = (idx: number) => {
    const st = networkState.stories[idx];
    if (!st) return;
    setActiveStoryIndex(idx);
    commitState({
      ...networkState,
      stories: networkState.stories.map((item, i) =>
        i === idx ? { ...item, viewedByPlayer: true } : item
      ),
    });
  };

  const handleSendStoryReply = (story: CharacterStoryItem) => {
    const trimmed = enforceMildProfanityFilter(storyReplyText.trim());
    if (!trimmed) return;
    setStoryReplyText('');
    setActiveStoryIndex(null);
    const meta = getCharacterSocialMeta(story.characterId);
    const replyLine = generateInCharacterReply({
      speakerId: story.characterId,
      relationships,
      contextType: 'story_reply',
      playerText: trimmed,
    });
    const existing = networkState.dmThreads.find(
      (t) => !t.isGroupChat && t.participantIds.includes(story.characterId)
    );
    const threadId = existing?.id || `dm_direct_${story.characterId}`;
    const newMsgs = [
      {
        id: `dmm_st_p_${Date.now()}`,
        senderId: 'player' as const,
        senderName: networkState.playerDisplayName,
        text: `[Story Reply: "${story.caption.slice(0, 40)}..."] ${trimmed}`,
        timestampLabel: 'Just now',
      },
      {
        id: `dmm_st_r_${Date.now() + 1}`,
        senderId: story.characterId,
        senderName: meta.name,
        text: replyLine,
        timestampLabel: 'Just now',
      },
    ];

    const nextThreads = existing
      ? networkState.dmThreads.map((t) =>
          t.id === existing.id
            ? { ...t, messages: [...t.messages, ...newMsgs], lastMessageTime: 'Just now' }
            : t
        )
      : [
          {
            id: threadId,
            isGroupChat: false,
            title: `${meta.name} · Private DM`,
            subtitle: `${meta.handle} · Story Reply`,
            participantIds: [story.characterId],
            unlockMinSeason: activeSeason,
            unlockMinEpisodeId: frontier.maxUnlockedEpisodeId,
            unreadCount: 0,
            lastMessageTime: 'Just now',
            messages: newMsgs,
          },
          ...networkState.dmThreads,
        ];

    commitState({ ...networkState, dmThreads: nextThreads });
    speakCharacterVoice(story.characterId, replyLine, 'Replying to a story DM');
    setActiveThreadId(threadId);
    setActiveTab('messages');
    setMobileDmListOpen(false);
  };

  const selectedProfileMeta = getCharacterSocialMeta(selectedProfileId);
  const selectedProfileRel = relationships[selectedProfileId];
  const selectedProfileMember =
    CAST_ROSTER[selectedProfileId] || POETS_ROSTER[selectedProfileId];
  const selectedProfilePosts = networkState.posts.filter(
    (p) => p.authorId === selectedProfileId
  );
  const isFollowingSelected = networkState.followingIds.includes(selectedProfileId);

  const activeThread =
    networkState.dmThreads.find((t) => t.id === activeThreadId) ||
    networkState.dmThreads[0] ||
    null;

  const renderAvatar = (
    authorId: CharacterId | 'player',
    authorName: string,
    fallbackSrc: string,
    sizeClass = 'w-11 h-11'
  ) => {
    if (authorId !== 'player' && (CAST_ROSTER[authorId] || POETS_ROSTER[authorId])) {
      return (
        <CastPortraitImg
          characterId={authorId}
          alt={authorName}
          seasonNumber={activeSeason}
          equippedOutfitId={relationships[authorId]?.activeOutfitId}
          fallbackSrc={getEffectivePortrait(authorId, fallbackSrc)}
          className={`${sizeClass} rounded-full object-cover object-top border border-[#ec4899]/50 shrink-0`}
        />
      );
    }
    return (
      <img
        src={getEffectivePortrait(authorId, fallbackSrc)}
        alt={authorName}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-full object-cover object-top border border-[#ec4899]/50 shrink-0`}
      />
    );
  };

  const renderPostCard = (post: NetworkPost) => {
    const isSavedEvidence = networkState.savedEvidencePostIds.includes(post.id);
    const isFollowingAuthor =
      post.authorId !== 'player' && networkState.followingIds.includes(post.authorId);

    return (
      <article
        key={post.id}
        className="bg-[#140e1f] border border-white/10 rounded-2xl overflow-hidden shadow-lg"
      >
        {/* Deleted Post Warning Strip */}
        {post.isDeletedControversy && (
          <div className="px-4 py-2 bg-rose-950/70 border-b border-rose-500/30 flex items-center justify-between gap-2 text-xs text-rose-200">
            <span className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>{post.deletedNote || 'Recovered before deletion'}</span>
            </span>
            <span className="text-[11px] font-bold text-amber-300 whitespace-nowrap shrink-0">
              Reunion Evidence
            </span>
          </div>
        )}

        {/* Author Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <button
            type="button"
            onClick={() => openCharacterProfile(post.authorId)}
            className="flex items-center gap-3 min-w-0 text-left group"
          >
            {renderAvatar(post.authorId, post.authorName, post.authorAvatar)}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-bold text-white truncate group-hover:text-[#f472b6] transition-colors">
                <span>{post.authorName}</span>
                <span className="text-xs font-normal text-slate-400 truncate">
                  {post.authorHandle}
                </span>
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5 truncate">
                <span>{POST_KIND_LABELS[post.kind]}</span>
                <span aria-hidden="true">·</span>
                <span>{post.venueTag}</span>
                <span aria-hidden="true">·</span>
                <span>{post.timestampLabel}</span>
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {post.authorId === 'player' && (
              <button
                type="button"
                onClick={() => handleDeletePlayerPost(post)}
                className="min-h-[38px] px-3 py-1 rounded-lg text-xs font-semibold border border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25 transition-colors whitespace-nowrap shrink-0"
              >
                Delete
              </button>
            )}
            {post.authorId !== 'player' && (
              <button
                type="button"
                onClick={() => handleToggleFollow(post.authorId as CharacterId)}
                className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  isFollowingAuthor
                    ? 'bg-white/5 border-white/15 text-slate-300 hover:text-white'
                    : 'bg-[#ec4899]/15 border-[#ec4899]/50 text-[#f472b6] hover:bg-[#ec4899] hover:text-white'
                }`}
              >
                {isFollowingAuthor ? 'Following' : 'Follow'}
              </button>
            )}
          </div>
        </div>

        {/* Caption & Evidence Tag */}
        <div className="px-4 pb-3 space-y-2.5">
          <p className="text-sm sm:text-[15px] text-slate-100 leading-relaxed">
            <CurseStyledText text={post.caption} />
          </p>

          {(post.evidenceTag || post.isViral) && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300 font-medium">
              {post.evidenceTag && <span>{post.evidenceTag}</span>}
              {post.evidenceTag && post.isViral && <span aria-hidden="true">·</span>}
              {post.isViral && <span className="text-[#f472b6]">Trending Across Mansion</span>}
            </div>
          )}

          {/* Hashtags as interactive filter links */}
          {post.hashtags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {post.hashtags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setActiveHashtagFilter(tag);
                    setActiveTab('feed');
                  }}
                  className="text-xs font-medium text-sky-300 hover:text-sky-200 hover:underline"
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Leaked DM Screenshot Card */}
        {post.leakedScreenshot && (
          <div className="mx-4 mb-3 rounded-xl bg-[#0c0814] border border-amber-400/35 overflow-hidden">
            <div className="px-3.5 py-2 bg-amber-500/10 border-b border-amber-400/20 flex items-center justify-between text-xs">
              <span className="font-bold text-amber-200">
                Screenshot · {post.leakedScreenshot.chatContextLabel}
              </span>
              <span className="text-slate-400">
                Leaked by {post.leakedScreenshot.leakedByName}
              </span>
            </div>
            <div className="p-3.5 space-y-2">
              {post.leakedScreenshot.messages.map((m, idx) => (
                <div
                  key={idx}
                  className="rounded-lg bg-white/5 px-3 py-2 text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="font-bold text-white">{m.senderName}</span>
                    <span className="tabular-nums">{m.time}</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">
                    <CurseStyledText text={m.text} />
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Photo / Video Clip Frame */}
        {post.mediaUrl && (
          <div className="relative aspect-[16/10] w-full bg-[#09060e] border-y border-white/10 overflow-hidden">
            <img
              src={post.mediaUrl}
              alt={post.venueTag}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-700 ${
                playingVideoPostId === post.id ? 'scale-105' : 'scale-100'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09070d]/85 via-black/20 to-transparent" />
            {(post.videoDurationLabel || post.kind === 'video_clip') && (
              <button
                type="button"
                onClick={() => {
                  setPlayingVideoPostId((cur) => (cur === post.id ? null : post.id));
                  if (post.authorId !== 'player') {
                    speakCharacterVoice(post.authorId, post.caption);
                  }
                }}
                className="absolute top-3 right-3 min-h-[38px] px-3 py-1 rounded-lg bg-black/75 border border-white/20 text-xs font-bold text-white flex items-center gap-1.5 hover:bg-[#ec4899] transition-colors"
              >
                <Video className="w-3.5 h-3.5" />
                <span>
                  {playingVideoPostId === post.id
                    ? 'Playing Voice'
                    : post.videoDurationLabel || 'Play Clip'}
                </span>
              </button>
            )}
            {post.mediaCaption && (
              <div className="absolute bottom-3 left-4 right-4 text-xs text-slate-100 font-medium">
                {post.mediaCaption}
              </div>
            )}
          </div>
        )}

        {/* Reactions & Action Bar */}
        <div className="p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {REACTION_ITEMS.map((item) => {
              const active = post.playerReaction === item.kind;
              const count = post.reactions[item.kind] || 0;
              return (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => handleReactToPost(post.id, item.kind)}
                  title={item.label}
                  className={`min-h-[38px] px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 transition-colors tabular-nums ${
                    active
                      ? 'bg-[#ec4899]/20 border-[#ec4899]/60 text-[#f472b6]'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span>{item.emoji}</span>
                  <span>{formatCompactCount(count)}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
            <div className="flex items-center gap-2">
              {post.authorId !== 'player' && (
                <button
                  type="button"
                  onClick={() => speakCharacterVoice(post.authorId as CharacterId, post.caption)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#f472b6]" />
                  <span>Listen</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleToggleEvidenceBookmark(post)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  isSavedEvidence
                    ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                {isSavedEvidence ? (
                  <BookmarkCheck className="w-3.5 h-3.5" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5" />
                )}
                <span>{isSavedEvidence ? 'Saved Evidence' : 'Save Receipt'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleTriggerCastClapback(post)}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Trigger Cast Reply</span>
            </button>
          </div>

          {/* Comments & Replies */}
          <div className="space-y-2 pt-1">
            {post.comments.map((c) => (
              <div
                key={c.id}
                className={`flex items-start gap-2.5 rounded-xl p-2.5 border border-white/5 ${
                  c.replyToCommentId ? 'ml-5 bg-[#0f0a18]' : 'bg-[#0e0916]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => openCharacterProfile(c.authorId)}
                  className="shrink-0"
                >
                  {renderAvatar(c.authorId, c.authorName, c.authorAvatar, 'w-8 h-8')}
                </button>
                <div className="min-w-0 flex-1 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openCharacterProfile(c.authorId)}
                      className="font-bold text-white hover:text-[#f472b6] text-left"
                    >
                      {c.authorName}{' '}
                      <span className="font-normal text-slate-400">{c.authorHandle}</span>
                    </button>
                    <span className="text-slate-500 tabular-nums">{c.timestampLabel}</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">
                    {c.replyToName && (
                      <span className="text-[#f472b6] font-medium mr-1">
                        @{c.replyToName.replace(/\s+/g, '')}
                      </span>
                    )}
                    <CurseStyledText text={c.text} />
                  </p>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-0.5">
                    <span className="tabular-nums">{formatCompactCount(c.likes)} likes</span>
                    <button
                      type="button"
                      onClick={() =>
                        setReplyingToByPost((r) => ({
                          ...r,
                          [post.id]: { commentId: c.id, authorName: c.authorName },
                        }))
                      }
                      className="font-semibold text-slate-300 hover:text-[#f472b6]"
                    >
                      Reply
                    </button>
                    {c.authorId !== 'player' && (
                      <button
                        type="button"
                        onClick={() => speakCharacterVoice(c.authorId as CharacterId, c.text)}
                        className="font-semibold text-slate-400 hover:text-white"
                      >
                        Listen
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Comment Composer */}
          {replyingToByPost[post.id] && (
            <div className="flex items-center justify-between text-xs text-[#f472b6] bg-[#ec4899]/10 px-3 py-1.5 rounded-lg">
              <span>Replying to {replyingToByPost[post.id]?.authorName}</span>
              <button
                type="button"
                onClick={() => setReplyingToByPost((r) => ({ ...r, [post.id]: null }))}
                className="font-bold text-slate-300 hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={commentDrafts[post.id] || ''}
              onChange={(e) =>
                setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmitComment(post);
                }
              }}
              placeholder="Write a comment or clapback..."
              className="flex-1 min-h-[42px] bg-[#0b0712] border border-white/15 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ec4899]"
            />
            <button
              type="button"
              onClick={() => handleSubmitComment(post)}
              className="min-h-[42px] px-4 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-xs font-bold text-white flex items-center gap-1.5 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Reply</span>
            </button>
          </div>
        </div>
      </article>
    );
  };

  const activeStory =
    activeStoryIndex !== null ? networkState.stories[activeStoryIndex] || null : null;

  return (
    <div className="fixed inset-0 z-50 bg-[#08060c]/95 backdrop-blur-sm flex items-center justify-center sm:p-3">
      <div className="w-full max-w-7xl h-[100dvh] sm:h-[94dvh] bg-[#0c0914] sm:border sm:border-white/15 sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl text-white">
        {/* Top Bar (Compact <= 56px) */}
        <header className="h-14 shrink-0 px-4 sm:px-6 bg-[#110c1c] border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#ec4899] to-amber-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-display font-black tracking-tight text-white truncate">
                BADDIES TO BOARDROOMS SOCIAL
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-xs font-bold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PlusSquare className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Create Post</span>
              <span className="sm:hidden">Post</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                onClose();
              }}
              aria-label="Close Social Network"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-rose-600 border border-white/10 text-slate-300 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Simulated In-Game Notice + Storyline Frontier Bar */}
        <div className="px-4 sm:px-6 py-1.5 bg-[#090610] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 shrink-0">
          <span className="truncate">
            Simulated In-Game Cast Platform · Synced to Season {frontier.maxUnlockedSeason} Timeline (No Spoilers)
          </span>
          <span className="text-slate-500 hidden md:inline">
            Fictional cast accounts & automated character interactions only
          </span>
        </div>

        {/* Toast Feedback */}
        {toastMessage && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-xl bg-[#ec4899] text-white text-xs font-bold shadow-xl">
            {toastMessage}
          </div>
        )}

        {/* Main 3-Column Desktop / Single-Column Mobile Workspace */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Desktop Left Nav Rail */}
          <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between p-4 border-r border-white/10 bg-[#0e0a17] overflow-y-auto">
            <nav className="space-y-1.5">
              {(
                [
                  { id: 'feed', label: 'Home Feed', icon: Home, badge: 0 },
                  { id: 'explore', label: 'Explore & Rumors', icon: Compass, badge: 0 },
                  { id: 'messages', label: 'Messages & Chats', icon: MessageSquare, badge: unreadDmCount },
                  {
                    id: 'notifications',
                    label: 'Notifications',
                    icon: Bell,
                    badge: unreadNotificationsCount,
                  },
                  { id: 'profiles', label: 'Cast Profiles', icon: Users, badge: 0 },
                  { id: 'create', label: 'Create Post', icon: PlusSquare, badge: 0 },
                ] as const
              ).map((nav) => {
                const Icon = nav.icon;
                const active = activeTab === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setActiveTab(nav.id)}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between transition-colors ${
                      active
                        ? 'bg-[#ec4899]/20 text-[#f472b6] border border-[#ec4899]/40'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="whitespace-nowrap">{nav.label}</span>
                    </span>
                    {nav.badge > 0 && (
                      <span className="text-xs font-bold text-[#f472b6] tabular-nums">
                        {nav.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Player Quick Social Card */}
            <div className="mt-6 p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={CAST_ROSTER.priya?.portraitUrl || ILLUSTRATED_2D_SPRITES.priya}
                  alt="You"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover object-top border border-[#ec4899]"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {networkState.playerDisplayName}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {networkState.playerHandle}
                  </div>
                </div>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1 border-t border-white/10 tabular-nums">
                <span>Following {networkState.followingIds.length}</span>
                <span>{networkState.savedEvidencePostIds.length} Receipts</span>
              </div>
            </div>
          </aside>

          {/* Center Scrollable Content */}
          <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 pb-20 lg:pb-6 space-y-5 custom-scrollbar">
            {/* ==================== FEED TAB ==================== */}
            {activeTab === 'feed' && (
              <div className="max-w-2xl mx-auto space-y-5">
                {/* Temporary Cast Stories Strip */}
                {networkState.stories.length > 0 && (
                  <section aria-label="Cast Stories" className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-bold text-white">House Stories</span>
                      <span>Tap a story to watch & react</span>
                    </div>
                    <div className="flex items-center gap-3 overflow-x-auto pb-2 no-scrollbar">
                      {networkState.stories.map((story, idx) => (
                        <button
                          key={story.id}
                          type="button"
                          onClick={() => handleOpenStory(idx)}
                          className="flex flex-col items-center gap-1.5 shrink-0 w-16 group"
                        >
                          <div
                            className={`p-0.5 rounded-full ${
                              story.viewedByPlayer
                                ? 'bg-white/20'
                                : 'bg-gradient-to-tr from-[#ec4899] via-amber-400 to-purple-500'
                            }`}
                          >
                            <div className="p-0.5 rounded-full bg-[#0c0914]">
                              {renderAvatar(
                                story.characterId,
                                story.characterName,
                                story.avatarUrl,
                                'w-12 h-12'
                              )}
                            </div>
                          </div>
                          <span className="text-[11px] font-medium text-slate-300 group-hover:text-white truncate w-full text-center">
                            {story.characterName}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Interactive Filter Tabs + Organic Pulse */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {(
                      [
                        { id: 'all', label: 'All Feed' },
                        { id: 'following', label: 'Following' },
                        { id: 'media', label: 'Photos & Clips' },
                        { id: 'shade_leaks', label: 'Shade & Leaks' },
                        { id: 'evidence', label: 'Evidence Vault' },
                        { id: 'fights', label: 'Fight Cam' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setFeedFilter(tab.id);
                          setActiveHashtagFilter(null);
                        }}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          feedFilter === tab.id && !activeHashtagFilter
                            ? 'bg-[#ec4899] text-white'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleOrganicPulse}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Refresh Live Tea</span>
                  </button>
                </div>

                {/* Active Hashtag Filter Indicator */}
                {activeHashtagFilter && (
                  <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-sky-500/10 border border-sky-400/30 text-xs">
                    <span className="font-semibold text-sky-200">
                      Filtering timeline by {activeHashtagFilter}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveHashtagFilter(null)}
                      className="font-bold text-white hover:underline"
                    >
                      Clear Filter
                    </button>
                  </div>
                )}

                {/* Fight History View Inside Social Network */}
                {feedFilter === 'fights' ? (
                  <div className="space-y-4">
                    {fightHistory.length === 0 ? (
                      <div className="p-8 rounded-2xl bg-[#140e1f] border border-white/10 text-center space-y-2">
                        <Swords className="w-8 h-8 text-slate-500 mx-auto" />
                        <div className="text-sm font-bold text-white">No Fight Clips Logged Yet</div>
                        <p className="text-xs text-slate-400">
                          When mansion confrontations erupt during episodes, viral clips automatically appear here.
                        </p>
                      </div>
                    ) : (
                      fightHistory.map((fight) => {
                        const f1 = CAST_ROSTER[fight.fighter1Id] || CAST_ROSTER.carmen;
                        const f2 = CAST_ROSTER[fight.fighter2Id] || CAST_ROSTER.jayda;
                        return (
                          <div
                            key={fight.id}
                            className="bg-[#140e1f] border border-white/10 rounded-2xl p-4 space-y-3"
                          >
                            <div className="flex items-center justify-between text-xs text-slate-400">
                              <span className="font-bold text-rose-300">
                                {f1.name} vs {f2.name}
                              </span>
                              <span>
                                S{fight.seasonNumber} E{fight.episodeNumber} · {fight.timestamp}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-white">{fight.headline}</h3>
                            <p className="text-xs text-slate-300">{fight.outcome}</p>
                            {onReplayFight && (
                              <div className="flex gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => onReplayFight(fight, false)}
                                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white"
                                >
                                  Replay Clip
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onReplayFight(fight, true)}
                                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white"
                                >
                                  Slow-Mo Replay
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                ) : filteredPosts.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-[#140e1f] border border-white/10 text-center space-y-2">
                    <MessageCircle className="w-7 h-7 text-slate-500 mx-auto" />
                    <div className="text-sm font-bold text-white">No matching posts yet</div>
                    <p className="text-xs text-slate-400">
                      Follow more cast members, switch filters, or publish the first post yourself.
                    </p>
                  </div>
                ) : (
                  filteredPosts.map((post) => renderPostCard(post))
                )}
              </div>
            )}

            {/* ==================== EXPLORE, SEARCH, TRENDING & RUMORS ==================== */}
            {activeTab === 'explore' && (
              <div className="max-w-3xl mx-auto space-y-6">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search cast names, @handles, #hashtags, or Reunion evidence..."
                    className="w-full min-h-[46px] bg-[#140e1f] border border-white/15 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ec4899]"
                  />
                </div>

                {/* Trending Topics */}
                <section className="space-y-3">
                  <h3 className="text-base font-display font-bold text-white flex items-center gap-2">
                    <Hash className="w-4 h-4 text-[#ec4899]" />
                    <span>Trending Across Season {frontier.maxUnlockedSeason}</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {trendingTags.map((t) => (
                      <button
                        key={t.tag}
                        type="button"
                        onClick={() => {
                          setActiveHashtagFilter(t.tag);
                          setActiveTab('feed');
                        }}
                        className="text-left p-4 rounded-2xl bg-[#140e1f] hover:bg-[#1b132b] border border-white/10 transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-sky-300">{t.tag}</span>
                          <span className="text-amber-300 font-semibold">{t.heatLevel}</span>
                        </div>
                        <div className="text-sm font-bold text-white">{t.topicLabel}</div>
                        <p className="text-xs text-slate-400 line-clamp-2">{t.summary}</p>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {formatCompactCount(t.postCount)} posts
                        </div>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Active Rumor Mill */}
                <section className="space-y-3">
                  <h3 className="text-base font-display font-bold text-white flex items-center gap-2">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <span>Mansion Rumor Mill & Consequences</span>
                  </h3>
                  <div className="space-y-3">
                    {networkState.rumors.map((rumor) => (
                      <div
                        key={rumor.id}
                        className="p-4 rounded-2xl bg-[#140e1f] border border-white/10 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-white">{rumor.title}</h4>
                          <span className="text-xs font-semibold text-amber-300 tabular-nums">
                            {rumor.credibilityScore}% Credible · {formatCompactCount(rumor.spreadCount)} shares
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {rumor.summary}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                          <span className="text-xs text-slate-400">
                            Status:{' '}
                            <strong className="text-white">
                              {rumor.status === 'verified_receipt'
                                ? 'Verified Receipt'
                                : rumor.status === 'debunked'
                                  ? 'Pushed Back'
                                  : 'Circulating'}
                            </strong>
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleRumorStance(rumor, 'boosted')}
                              disabled={rumor.playerStance === 'boosted'}
                              className="min-h-[38px] px-3 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-xs font-bold text-rose-200 disabled:opacity-50"
                            >
                              {rumor.playerStance === 'boosted' ? 'Boosted' : 'Amplify Rumor'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRumorStance(rumor, 'debunked')}
                              disabled={rumor.playerStance === 'debunked'}
                              className="min-h-[38px] px-3 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-xs font-bold text-emerald-200 disabled:opacity-50"
                            >
                              {rumor.playerStance === 'debunked' ? 'Defended' : 'Debunk Rumor'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Matching Cast Search Results */}
                <section className="space-y-3">
                  <h3 className="text-base font-display font-bold text-white">
                    {searchQuery ? 'Matching Cast Profiles' : 'Suggested Cast Accounts'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {searchResults.profiles.map((cid) => {
                      const meta = getCharacterSocialMeta(cid);
                      const following = networkState.followingIds.includes(cid);
                      return (
                        <div
                          key={cid}
                          className="p-3.5 rounded-2xl bg-[#140e1f] border border-white/10 flex items-center justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => openCharacterProfile(cid)}
                            className="flex items-center gap-3 min-w-0 text-left"
                          >
                            {renderAvatar(cid, meta.name, meta.avatarUrl)}
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white truncate">
                                {meta.name}
                              </div>
                              <div className="text-xs text-slate-400 truncate">{meta.handle}</div>
                              <div className="text-[11px] text-[#f472b6] truncate">
                                {meta.postingStyle}
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleFollow(cid)}
                            className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-semibold border shrink-0 ${
                              following
                                ? 'bg-white/5 border-white/15 text-slate-300'
                                : 'bg-[#ec4899] border-[#ec4899] text-white'
                            }`}
                          >
                            {following ? 'Following' : 'Follow'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {/* ==================== CREATE POST SCREEN ==================== */}
            {activeTab === 'create' && (
              <form
                onSubmit={handleCreatePlayerPost}
                className="max-w-2xl mx-auto bg-[#140e1f] border border-white/15 rounded-2xl p-5 sm:p-6 space-y-5"
              >
                <div>
                  <h3 className="text-lg font-display font-bold text-white">
                    Create a Post on Baddies to Boardrooms Social
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Call out a rival, leak receipts, celebrate an alliance, or post a public apology. Tagged cast members react in real time.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-300 block">Post Format</label>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        'status',
                        'photo',
                        'video_clip',
                        'shady_subliminal',
                        'online_argument',
                        'alliance_announcement',
                        'public_apology',
                      ] as const
                    ).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => setCreateKind(kind)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          createKind === kind
                            ? 'bg-[#ec4899] border-[#ec4899] text-white'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {POST_KIND_LABELS[kind]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1.5">
                      Tag / @Mention Cast Member
                    </label>
                    <select
                      value={createTagCharId}
                      onChange={(e) => setCreateTagCharId(e.target.value as CharacterId | '')}
                      className="w-full min-h-[42px] bg-[#0b0712] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      <option value="">No specific tag (Public broadcast)</option>
                      {allRosterIds.map((cid) => {
                        const m = getCharacterSocialMeta(cid);
                        return (
                          <option key={cid} value={cid}>
                            {m.name} ({m.handle})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1.5">
                      Location / Venue Backdrop
                    </label>
                    <select
                      value={createVenueId}
                      onChange={(e) => setCreateVenueId(e.target.value as VenueId)}
                      className="w-full min-h-[42px] bg-[#0b0712] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      {Object.values(VENUES).map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1.5">
                    Caption / Status Message
                  </label>
                  <textarea
                    rows={4}
                    value={createCaption}
                    onChange={(e) => setCreateCaption(e.target.value)}
                    placeholder="Spill what happened in VIP, address rumors, or call out shady receipts..."
                    className="w-full bg-[#0b0712] border border-white/15 rounded-xl p-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ec4899]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1.5">
                      Hashtags
                    </label>
                    <input
                      type="text"
                      value={createHashtagsInput}
                      onChange={(e) => setCreateHashtagsInput(e.target.value)}
                      className="w-full min-h-[42px] bg-[#0b0712] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-slate-300 pt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeVenuePhoto}
                      onChange={(e) => setIncludeVenuePhoto(e.target.checked)}
                      className="w-4 h-4 accent-[#ec4899]"
                    />
                    <span>Attach {VENUES[createVenueId]?.shortName || 'Venue'} snapshot</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setActiveTab('feed')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-6 py-2 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-xs font-extrabold text-white flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>Publish to Network</span>
                  </button>
                </div>
              </form>
            )}

            {/* ==================== PRIVATE MESSAGES & GROUP CHATS ==================== */}
            {activeTab === 'messages' && (
              <div className="max-w-4xl mx-auto h-full flex flex-col lg:flex-row bg-[#140e1f] border border-white/10 rounded-2xl overflow-hidden min-h-[480px]">
                {/* Threads List */}
                <div
                  className={`${
                    mobileDmListOpen ? 'flex' : 'hidden lg:flex'
                  } w-full lg:w-80 shrink-0 flex-col border-b lg:border-b-0 lg:border-r border-white/10 bg-[#100b19]`}
                >
                  <div className="px-4 py-3 border-b border-white/10 text-sm font-bold text-white flex items-center justify-between">
                    <span>Inbox & Group Chats</span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {networkState.dmThreads.length} threads
                    </span>
                  </div>
                  <div className="flex-1 overflow-y-auto divide-y divide-white/5">
                    {networkState.dmThreads.map((thread) => {
                      const leadId = thread.participantIds[0] || 'carmen';
                      const leadMeta = getCharacterSocialMeta(leadId);
                      const active = activeThread?.id === thread.id;
                      const lastMsg = thread.messages[thread.messages.length - 1];
                      return (
                        <button
                          key={thread.id}
                          type="button"
                          onClick={() => {
                            setActiveThreadId(thread.id);
                            setMobileDmListOpen(false);
                            if (thread.unreadCount > 0) {
                              commitState({
                                ...networkState,
                                dmThreads: networkState.dmThreads.map((t) =>
                                  t.id === thread.id ? { ...t, unreadCount: 0 } : t
                                ),
                              });
                            }
                          }}
                          className={`w-full p-3.5 text-left flex items-start gap-3 transition-colors ${
                            active ? 'bg-[#ec4899]/15' : 'hover:bg-white/5'
                          }`}
                        >
                          {renderAvatar(leadId, leadMeta.name, leadMeta.avatarUrl, 'w-10 h-10')}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white truncate">
                                {thread.title}
                              </span>
                              <span className="text-[11px] text-slate-500 shrink-0">
                                {thread.lastMessageTime}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                              {lastMsg ? `${lastMsg.senderName}: ${lastMsg.text}` : thread.subtitle}
                            </div>
                          </div>
                          {thread.unreadCount > 0 && (
                            <span className="w-5 h-5 rounded-full bg-[#ec4899] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                              {thread.unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Active Thread Conversation */}
                <div
                  className={`${
                    mobileDmListOpen ? 'hidden lg:flex' : 'flex'
                  } flex-1 flex-col min-w-0 min-h-0`}
                >
                  {activeThread ? (
                    <>
                      <div className="px-4 py-3 border-b border-white/10 bg-[#120d1c] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => setMobileDmListOpen(true)}
                            className="lg:hidden min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-white/5 text-slate-200"
                          >
                            <ArrowLeft className="w-4 h-4" />
                          </button>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-white truncate">
                              {activeThread.title}
                            </div>
                            <div className="text-xs text-slate-400 truncate">
                              {activeThread.subtitle}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleLeakThreadToFeed(activeThread)}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Screenshot & Leak</span>
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto p-4 space-y-3">
                        {activeThread.messages.map((msg) => {
                          const isPlayer = msg.senderId === 'player';
                          return (
                            <div
                              key={msg.id}
                              className={`flex flex-col ${
                                isPlayer ? 'items-end' : 'items-start'
                              } space-y-1.5`}
                            >
                              <div
                                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm space-y-1 ${
                                  isPlayer
                                    ? 'bg-[#ec4899] text-white'
                                    : 'bg-white/10 text-slate-100'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-4 text-[11px] opacity-80">
                                  <span className="font-bold">{msg.senderName}</span>
                                  <span>{msg.timestampLabel}</span>
                                </div>
                                <p className="leading-relaxed">
                                  <CurseStyledText text={msg.text} />
                                </p>
                              </div>

                              {/* Interactive Strategic Choice Options */}
                              {msg.choiceReplyOptions && !msg.selectedChoiceId && (
                                <div className="flex flex-wrap gap-2 pt-1 max-w-[90%]">
                                  {msg.choiceReplyOptions.map((opt) => (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() =>
                                        handleSelectDmChoice(activeThread.id, msg.id, opt)
                                      }
                                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#ec4899]/20 hover:bg-[#ec4899] border border-[#ec4899]/50 text-xs font-bold text-white transition-colors text-left"
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <form
                        onSubmit={handleSendCustomDm}
                        className="p-3 border-t border-white/10 bg-[#0d0915] flex gap-2"
                      >
                        <input
                          type="text"
                          value={dmDraft}
                          onChange={(e) => setDmDraft(e.target.value)}
                          placeholder={`Message ${activeThread.title}...`}
                          className="flex-1 min-h-[42px] bg-[#161022] border border-white/15 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ec4899]"
                        />
                        <button
                          type="submit"
                          className="min-h-[42px] px-4 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-xs font-bold text-white flex items-center gap-1.5 shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send</span>
                        </button>
                      </form>
                    </>
                  ) : (
                    <div className="p-8 text-center text-xs text-slate-400">
                      Select a conversation to view messages.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== NOTIFICATIONS TAB ==================== */}
            {activeTab === 'notifications' && (
              <div className="max-w-2xl mx-auto space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-display font-bold text-white">
                    Notifications & Tea Alerts
                  </h3>
                  {unreadNotificationsCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        commitState({
                          ...networkState,
                          notifications: networkState.notifications.map((n) => ({
                            ...n,
                            read: true,
                          })),
                        })
                      }
                      className="min-h-[38px] px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
                    >
                      <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Mark All Read</span>
                    </button>
                  )}
                </div>

                {networkState.notifications.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-[#140e1f] border border-white/10 text-center text-xs text-slate-400">
                    No notifications yet. Interact on the feed or advance episodes for live alerts.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {networkState.notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          commitState({
                            ...networkState,
                            notifications: networkState.notifications.map((item) =>
                              item.id === n.id ? { ...item, read: true } : item
                            ),
                          });
                          if (n.targetThreadId) {
                            setActiveThreadId(n.targetThreadId);
                            setActiveTab('messages');
                            setMobileDmListOpen(false);
                          } else if (n.targetPostId) {
                            setActiveTab('feed');
                            setFeedFilter('all');
                          } else if (n.targetProfileId) {
                            openCharacterProfile(n.targetProfileId);
                          }
                        }}
                        className={`w-full text-left p-4 rounded-2xl border transition-colors flex items-start gap-3 ${
                          n.read
                            ? 'bg-[#140e1f] border-white/10'
                            : 'bg-[#ec4899]/10 border-[#ec4899]/40'
                        }`}
                      >
                        {renderAvatar(n.actorId, n.actorName, n.actorAvatar, 'w-10 h-10')}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-white truncate">{n.headline}</span>
                            <span className="text-slate-400 shrink-0">{n.timestampLabel}</span>
                          </div>
                          <p className="text-xs text-slate-300 line-clamp-2">{n.previewText}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ==================== CHARACTER PROFILES VIEW ==================== */}
            {activeTab === 'profiles' && (
              <div className="max-w-3xl mx-auto space-y-6">
                {/* Selected Profile Showcase Card */}
                <section className="bg-[#140e1f] border border-white/15 rounded-2xl overflow-hidden">
                  <div className="h-28 bg-gradient-to-r from-[#231438] via-[#190f2b] to-[#120b1f] relative">
                    <div
                      className="absolute inset-0 opacity-35 bg-cover bg-center"
                      style={{
                        backgroundImage: `url('${
                          VENUES[selectedProfileMember?.defaultVenue || VenueId.GRAND_FOYER]
                            .backgroundUrl
                        }')`,
                      }}
                    />
                  </div>
                  <div className="px-5 pb-5 -mt-10 relative space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div className="flex items-end gap-3.5">
                        {renderAvatar(
                          selectedProfileId,
                          selectedProfileMeta.name,
                          selectedProfileMeta.avatarUrl,
                          'w-20 h-20 border-4 border-[#140e1f]'
                        )}
                        <div className="pb-1">
                          <h3 className="text-lg font-display font-black text-white">
                            {selectedProfileMeta.name}
                          </h3>
                          <div className="text-xs text-slate-400">
                            {selectedProfileMeta.handle} · {selectedProfileMeta.moniker}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleFollow(selectedProfileId)}
                          className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                            isFollowingSelected
                              ? 'bg-white/10 border-white/20 text-white'
                              : 'bg-[#ec4899] border-[#ec4899] text-white'
                          }`}
                        >
                          {isFollowingSelected ? (
                            <UserCheck className="w-3.5 h-3.5" />
                          ) : (
                            <UserPlus className="w-3.5 h-3.5" />
                          )}
                          <span>{isFollowingSelected ? 'Following' : 'Follow'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenOrCreateDm(selectedProfileId)}
                          className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Message</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-200 leading-relaxed">
                      {selectedProfileMeta.socialBio}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 tabular-nums border-t border-white/10 pt-3">
                      <span>
                        <strong className="text-white">
                          {formatCompactCount(
                            selectedProfileMeta.followerBase +
                              (networkState.castFollowersExtra[selectedProfileId] || 0)
                          )}
                        </strong>{' '}
                        Followers
                      </span>
                      <span>
                        <strong className="text-white">{selectedProfileMeta.followingBase}</strong>{' '}
                        Following
                      </span>
                      <span>
                        Style: <strong className="text-[#f472b6]">{selectedProfileMeta.postingStyle}</strong>
                      </span>
                      {selectedProfileRel && (
                        <span>
                          Trust {selectedProfileRel.trust} · Rivalry {selectedProfileRel.rivalry} · Friendship{' '}
                          {selectedProfileRel.friendship}
                        </span>
                      )}
                    </div>
                  </div>
                </section>

                {/* Posts by Selected Cast Member */}
                <section className="space-y-3">
                  <h4 className="text-sm font-bold text-white">
                    Posts by {selectedProfileMeta.name} ({selectedProfilePosts.length})
                  </h4>
                  {selectedProfilePosts.length === 0 ? (
                    <div className="p-6 rounded-2xl bg-[#140e1f] border border-white/10 text-xs text-slate-400">
                      No public posts archived yet for {selectedProfileMeta.name} at this point in your timeline—send a DM or tag them to spark a response!
                    </div>
                  ) : (
                    selectedProfilePosts.map((p) => renderPostCard(p))
                  )}
                </section>

                {/* Full Cast Directory Browser */}
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-white">Browse All Cast Profiles</h4>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      {(
                        [
                          { id: 'all', label: 'All Cast' },
                          { id: 1, label: 'Gen 1' },
                          { id: 2, label: 'Gen 2' },
                          { id: 3, label: 'Gen 3' },
                          { id: 4, label: 'Gen 4' },
                          { id: 'poets', label: 'Poets' },
                        ] as const
                      ).map((g) => (
                        <button
                          key={String(g.id)}
                          type="button"
                          onClick={() => setProfileDirectoryGen(g.id)}
                          className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                            profileDirectoryGen === g.id
                              ? 'bg-[#ec4899] text-white'
                              : 'bg-white/5 text-slate-300 hover:text-white'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {allRosterIds
                      .filter((cid) => {
                        if (profileDirectoryGen === 'poets') {
                          return cid === 'ty_poet' || cid === 'mary_poet';
                        }
                        if (profileDirectoryGen === 'all') return true;
                        const m = CAST_ROSTER[cid] || POETS_ROSTER[cid];
                        return m?.generation === profileDirectoryGen;
                      })
                      .map((cid) => {
                        const m = getCharacterSocialMeta(cid);
                        return (
                          <button
                            key={cid}
                            type="button"
                            onClick={() => setSelectedProfileId(cid)}
                            className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                              selectedProfileId === cid
                                ? 'bg-[#ec4899]/15 border-[#ec4899]'
                                : 'bg-[#140e1f] border-white/10 hover:bg-white/5'
                            }`}
                          >
                            {renderAvatar(cid, m.name, m.avatarUrl, 'w-10 h-10')}
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-white truncate">{m.name}</div>
                              <div className="text-[11px] text-slate-400 truncate">{m.handle}</div>
                              <div className="text-[11px] text-[#f472b6] truncate">
                                {m.postingStyle}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </section>
              </div>
            )}
          </main>

          {/* Desktop Right Sidebar: Trending & Unfollow Fallout */}
          <aside className="hidden xl:flex w-80 shrink-0 flex-col p-4 border-l border-white/10 bg-[#0e0a17] overflow-y-auto space-y-5">
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Trending Now
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('explore')}
                  className="text-xs font-semibold text-[#f472b6] hover:underline"
                >
                  See All
                </button>
              </div>
              <div className="space-y-2">
                {trendingTags.slice(0, 5).map((t) => (
                  <button
                    key={t.tag}
                    type="button"
                    onClick={() => {
                      setActiveHashtagFilter(t.tag);
                      setActiveTab('feed');
                    }}
                    className="w-full text-left p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 space-y-0.5 transition-colors"
                  >
                    <div className="text-xs font-bold text-sky-300">{t.tag}</div>
                    <div className="text-xs font-semibold text-white truncate">
                      {t.topicLabel}
                    </div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {formatCompactCount(t.postCount)} posts · {t.heatLevel}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Recent Cast Unfollows / Fallout */}
            {networkState.castUnfollowedEvents.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-xs font-bold text-rose-300 uppercase tracking-wider">
                  Online Fallout Alerts
                </h3>
                <div className="space-y-2">
                  {networkState.castUnfollowedEvents.slice(0, 3).map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 rounded-xl bg-rose-950/35 border border-rose-500/25 text-xs space-y-1"
                    >
                      <div className="font-bold text-white">
                        {getCharacterSocialMeta(ev.byId).name} unfollowed{' '}
                        {getCharacterSocialMeta(ev.targetId).name}
                      </div>
                      <p className="text-slate-300">{ev.reason}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Quick Spotlight Accounts */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Active Cast Accounts
              </h3>
              <div className="space-y-2">
                {(['carmen', 'jayda', 'ty_poet', 'mary_poet'] as CharacterId[]).map((cid) => {
                  const meta = getCharacterSocialMeta(cid);
                  const following = networkState.followingIds.includes(cid);
                  return (
                    <div
                      key={cid}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/5"
                    >
                      <button
                        type="button"
                        onClick={() => openCharacterProfile(cid)}
                        className="flex items-center gap-2.5 min-w-0 text-left"
                      >
                        {renderAvatar(cid, meta.name, meta.avatarUrl, 'w-9 h-9')}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{meta.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">{meta.handle}</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleFollow(cid)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#ec4899]/20 text-[#f472b6] hover:bg-[#ec4899] hover:text-white shrink-0"
                      >
                        {following ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </aside>
        </div>

        {/* Mobile Bottom Tab Bar (Thumb-Zone Friendly, Compact) */}
        <nav className="lg:hidden shrink-0 h-14 px-2 bg-[#110c1c] border-t border-white/10 grid grid-cols-5 items-center">
          {(
            [
              { id: 'feed', label: 'Feed', icon: Home, badge: 0 },
              { id: 'explore', label: 'Explore', icon: Compass, badge: 0 },
              { id: 'messages', label: 'DMs', icon: MessageSquare, badge: unreadDmCount },
              { id: 'notifications', label: 'Alerts', icon: Bell, badge: unreadNotificationsCount },
              { id: 'profiles', label: 'Profiles', icon: Users, badge: 0 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center relative ${
                  active ? 'text-[#f472b6]' : 'text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold mt-0.5">{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="absolute top-1 right-4 w-4 h-4 rounded-full bg-[#ec4899] text-white text-[9px] font-bold flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Full-Screen Story Viewer Overlay */}
        {activeStory && activeStoryIndex !== null && (
          <div className="fixed inset-0 z-[70] bg-black/95 flex items-center justify-center p-4">
            <div className="w-full max-w-md h-[82dvh] rounded-3xl overflow-hidden relative bg-[#120d1d] border border-white/20 flex flex-col justify-between shadow-2xl">
              <img
                src={activeStory.backdropUrl}
                alt={activeStory.characterName}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/25 to-black/90" />

              {/* Story Header */}
              <div className="relative z-10 p-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setActiveStoryIndex(null);
                    openCharacterProfile(activeStory.characterId);
                  }}
                  className="flex items-center gap-2.5 text-left"
                >
                  {renderAvatar(
                    activeStory.characterId,
                    activeStory.characterName,
                    activeStory.avatarUrl,
                    'w-10 h-10'
                  )}
                  <div>
                    <div className="text-sm font-bold text-white">
                      {activeStory.characterName}
                    </div>
                    <div className="text-xs text-slate-300">
                      {activeStory.moodLabel} · {activeStory.timestampLabel}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStoryIndex(null)}
                  className="min-h-[40px] min-w-[40px] rounded-full bg-black/50 text-white flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Left / Right Story Controls */}
              <div className="relative z-10 flex items-center justify-between px-3">
                <button
                  type="button"
                  disabled={activeStoryIndex <= 0}
                  onClick={() => handleOpenStory(activeStoryIndex - 1)}
                  className="min-h-[44px] min-w-[44px] rounded-full bg-black/45 text-white flex items-center justify-center disabled:opacity-30"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  disabled={activeStoryIndex >= networkState.stories.length - 1}
                  onClick={() => handleOpenStory(activeStoryIndex + 1)}
                  className="min-h-[44px] min-w-[44px] rounded-full bg-black/45 text-white flex items-center justify-center disabled:opacity-30"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {/* Story Caption & Quick DM Reply */}
              <div className="relative z-10 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-base font-medium text-white leading-relaxed">
                    {activeStory.caption}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      speakCharacterVoice(
                        activeStory.characterId,
                        activeStory.caption,
                        'Speaking in temporary house story'
                      )
                    }
                    title="Listen to Story"
                    className="min-h-[38px] min-w-[38px] rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center shrink-0 hover:bg-[#ec4899]"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={storyReplyText}
                    onChange={(e) => setStoryReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSendStoryReply(activeStory);
                      }
                    }}
                    placeholder={`Reply privately to ${activeStory.characterName}...`}
                    className="flex-1 min-h-[42px] bg-black/65 border border-white/25 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => handleSendStoryReply(activeStory)}
                    className="min-h-[42px] px-4 rounded-xl bg-[#ec4899] text-xs font-bold text-white"
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
