import {
  CAST_IDS,
  CAST_ROSTER,
  PERSONALITY_PROFILES,
  pickContextualCharacterLine,
  POETS_ROSTER,
} from '../data/charactersAndVoices';
import { ILLUSTRATED_2D_SPRITES } from '../data/illustratedCharacterSprites';
import {
  CANON_DM_THREADS,
  CANON_NETWORK_POSTS,
  CANON_RUMORS,
  CANON_STORIES,
  CANON_TRENDING_TAGS,
  getCharacterSocialMeta,
} from '../data/badgirlsSocialNetworkData';
import { getEpisodeById } from '../data/episodes';
import { VENUES } from '../data/venuesAndStore';
import { readProtectedStorage, writeProtectedStorage } from '../utils/secureSaveStorage';
import {
  CharacterId,
  CharacterRelationshipState,
  ContinuityDatabase,
  EpisodeChoiceBranch,
  EpisodeData,
  FightRecord,
  VenueId,
} from '../types/game';
import {
  BadgirlsSocialNetworkState,
  CharacterStoryItem,
  DmThread,
  NetworkComment,
  NetworkPost,
  RumorThread,
  SocialNotification,
  TrendingHashtag,
} from '../types/socialNetwork';
import { enforceMildProfanityFilter } from '../utils/dialogueContentFilter';

const SOCIAL_NET_STORAGE_KEY = 'bgm_badgirls_social_network_v1';

export interface StorylineFrontier {
  maxUnlockedSeason: number;
  maxUnlockedEpisodeId: number;
}

export function getStorylineFrontier(
  activeSeason: number,
  completedEpisodeIds: number[],
  lastPlayedEpisodeId?: number
): StorylineFrontier {
  const normalizeSeason = (s: number) => (s >= 31 && s <= 35 ? s - 10 : s);
  const normalizedActiveSeason = normalizeSeason(activeSeason);
  const highestCompletedId =
    completedEpisodeIds.length > 0 ? Math.max(...completedEpisodeIds) : 0;
  const highestCompletedSeason =
    completedEpisodeIds.length > 0
      ? getEpisodeById(highestCompletedId).season
      : 1;

  const activeStartId = 1 + (normalizedActiveSeason - 1) * 12;

  const maxUnlockedEpisodeId = Math.max(
    1,
    highestCompletedId > 0 ? highestCompletedId + 1 : 1,
    lastPlayedEpisodeId || 1,
    activeStartId
  );

  const maxUnlockedSeason = Math.max(normalizedActiveSeason, highestCompletedSeason);

  return {
    maxUnlockedSeason,
    maxUnlockedEpisodeId,
  };
}

export function isUnlockedForFrontier(
  unlockMinSeason: number,
  unlockMinEpisodeId: number,
  frontier: StorylineFrontier
): boolean {
  const normalize = (s: number) => (s >= 31 && s <= 35 ? s - 10 : s);
  if (normalize(unlockMinSeason) > normalize(frontier.maxUnlockedSeason)) {
    return false;
  }
  return unlockMinEpisodeId <= frontier.maxUnlockedEpisodeId;
}

export function buildDefaultSocialNetworkState(
  frontier: StorylineFrontier
): BadgirlsSocialNetworkState {
  const initialPosts = CANON_NETWORK_POSTS.filter((p) =>
    isUnlockedForFrontier(p.unlockMinSeason, p.unlockMinEpisodeId, frontier)
  );
  const initialStories = CANON_STORIES.filter((s) =>
    isUnlockedForFrontier(s.unlockMinSeason, s.unlockMinEpisodeId, frontier)
  );
  const initialDms = CANON_DM_THREADS.filter((d) =>
    isUnlockedForFrontier(d.unlockMinSeason, d.unlockMinEpisodeId, frontier)
  );
  const initialRumors = CANON_RUMORS.filter((r) =>
    isUnlockedForFrontier(r.unlockMinSeason, r.unlockMinEpisodeId, frontier)
  );

  const starterNotifications: SocialNotification[] = [
    {
      id: 'notif_welcome_carmen',
      type: 'mention',
      actorId: 'carmen',
      actorName: 'Carmen',
      actorAvatar: ILLUSTRATED_2D_SPRITES.carmen,
      headline: 'Carmen sent a private DM',
      previewText: 'Wants to lock in a quiet alliance before elimination votes lock.',
      timestampLabel: '15m ago',
      read: false,
      targetThreadId: 'dm_carmen_alliance',
      unlockMinSeason: 1,
      unlockMinEpisodeId: 1,
    },
    {
      id: 'notif_poets_spotlight',
      type: 'mention',
      actorId: 'ty_poet',
      actorName: 'Ty',
      actorAvatar: ILLUSTRATED_2D_SPRITES.ty_poet,
      headline: 'Ty & Mary posted from backstage',
      previewText: "They look at the tailored red blazer—check The Poet's Corner thread.",
      timestampLabel: '40m ago',
      read: false,
      targetPostId: 'net_s1_poets_spotlight',
      unlockMinSeason: 1,
      unlockMinEpisodeId: 1,
    },
  ];

  return {
    followingIds: ['carmen', 'jayda', 'nyx', 'amara', 'monique', 'ty_poet', 'mary_poet'],
    castFollowersExtra: {},
    castUnfollowedEvents: [],
    posts: initialPosts,
    stories: initialStories,
    dmThreads: initialDms,
    notifications: starterNotifications,
    rumors: initialRumors,
    savedEvidencePostIds: initialPosts
      .filter((p) => Boolean(p.evidenceTag))
      .map((p) => p.id),
    playerHandle: '@MansionProducerVIP',
    playerDisplayName: 'You (House VIP)',
    playerBio:
      'In the room where every alliance, leak, and Reunion receipt gets made.',
    unlockedMilestoneIds: initialPosts.map((p) => p.id),
    lastUpdatedAt: Date.now(),
  };
}

export function saveSocialNetworkState(state: BadgirlsSocialNetworkState): void {
  try {
    writeProtectedStorage(SOCIAL_NET_STORAGE_KEY, JSON.stringify(state));
  } catch {
    try {
      const compact: BadgirlsSocialNetworkState = {
        ...state,
        posts: state.posts.slice(0, 40),
        notifications: state.notifications.slice(0, 35),
      };
      writeProtectedStorage(SOCIAL_NET_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // ignore storage failure in restricted sandboxes
    }
  }
}

export function loadAndSyncSocialNetworkState(params: {
  activeSeason: number;
  completedEpisodeIds: number[];
  lastPlayedEpisodeId?: number;
  continuityDb: ContinuityDatabase;
  fightHistory: FightRecord[];
}): BadgirlsSocialNetworkState {
  const frontier = getStorylineFrontier(
    params.activeSeason,
    params.completedEpisodeIds,
    params.lastPlayedEpisodeId
  );

  let state: BadgirlsSocialNetworkState | null = null;
  try {
    const raw = readProtectedStorage(SOCIAL_NET_STORAGE_KEY);
    if (raw) {
      state = JSON.parse(raw) as BadgirlsSocialNetworkState;
    }
  } catch {
    state = null;
  }

  if (
    !state ||
    typeof state !== 'object' ||
    !Array.isArray(state.posts) ||
    !Array.isArray(state.dmThreads) ||
    !Array.isArray(state.notifications)
  ) {
    state = buildDefaultSocialNetworkState(frontier);
  }

  const existingPostIds = new Set(state.posts.map((p) => p.id));
  const newlyUnlockedPosts: NetworkPost[] = CANON_NETWORK_POSTS.filter(
    (p) =>
      !existingPostIds.has(p.id) &&
      isUnlockedForFrontier(p.unlockMinSeason, p.unlockMinEpisodeId, frontier)
  );

  // Also turn logged fights from fightHistory into living social clips (deduplicated)
  const fightPosts: NetworkPost[] = [];
  (Array.isArray(params.fightHistory) ? params.fightHistory : []).forEach((fight) => {
    const postId = `net_fight_${fight.id}`;
    const fightSeason =
      (fight.seasonNumber || 1) >= 31 && (fight.seasonNumber || 1) <= 35
        ? (fight.seasonNumber || 31) - 10
        : fight.seasonNumber || 1;
    if (
      existingPostIds.has(postId) ||
      !isUnlockedForFrontier(
        fightSeason,
        1 + (fightSeason - 1) * 12 + Math.max(0, (fight.episodeNumber || 1) - 1),
        frontier
      )
    ) {
      return;
    }
    const f1 = CAST_ROSTER[fight.fighter1Id] || CAST_ROSTER.carmen;
    const f2 = CAST_ROSTER[fight.fighter2Id] || CAST_ROSTER.jayda;
    const posterId = fight.fighter1Id;
    const meta = getCharacterSocialMeta(posterId);
    const venueBg =
      VENUES[fight.venueId]?.backgroundUrl ||
      VENUES[VenueId.VIP_LOUNGE].backgroundUrl;
    fightPosts.push({
      id: postId,
      kind: 'online_argument',
      authorId: posterId,
      authorName: f1.name,
      authorHandle: meta.handle,
      authorAvatar: f1.portraitUrl,
      taggedCharacterIds: [fight.fighter2Id],
      caption: enforceMildProfanityFilter(
        `${fight.headline} — "${fight.confessional1Text || fight.cause}" Security barely pulled us apart and @${f2.handle?.replace(/^@/, '') || f2.name} still talking slick-ass shit!`
      ),
      venueId: fight.venueId,
      venueTag: `${VENUES[fight.venueId]?.shortName || 'Mansion'} · S${fight.seasonNumber}E${fight.episodeNumber}`,
      mediaUrl: venueBg,
      videoDurationLabel: 'FIGHT CAM CLIP',
      evidenceTag: `Fight Log · S${fight.seasonNumber}E${fight.episodeNumber}`,
      hashtags: ['#BaddiesToBoardrooms', '#BoardroomTea', `#Season${fight.seasonNumber}`, '#NoBackDown'],
      reactions: { love: 14200, fire: 68900, tea: 92400, laugh: 8100, gasp: 74200, shade: 41300 },
      timestampLabel: fight.timestamp || 'After Hours',
      seasonNumber: fight.seasonNumber,
      episodeNumber: fight.episodeNumber,
      unlockMinSeason: fight.seasonNumber,
      unlockMinEpisodeId: 1,
      isViral: true,
      argumentState: 'escalated',
      comments: fight.confessional2Text
        ? [
            {
              id: `fc_${fight.id}`,
              authorId: fight.fighter2Id,
              authorName: f2.name,
              authorHandle: getCharacterSocialMeta(fight.fighter2Id).handle,
              authorAvatar: f2.portraitUrl,
              text: fight.confessional2Text,
              timestampLabel: 'Just after',
              likes: 28400,
              tone: 'defense',
            },
          ]
        : [],
    });
  });

  const existingStoryIds = new Set(state.stories.map((s) => s.id));
  const newStories: CharacterStoryItem[] = CANON_STORIES.filter(
    (s) =>
      !existingStoryIds.has(s.id) &&
      isUnlockedForFrontier(s.unlockMinSeason, s.unlockMinEpisodeId, frontier)
  );

  const existingDmIds = new Set(state.dmThreads.map((d) => d.id));
  const newDms: DmThread[] = CANON_DM_THREADS.filter(
    (d) =>
      !existingDmIds.has(d.id) &&
      isUnlockedForFrontier(d.unlockMinSeason, d.unlockMinEpisodeId, frontier)
  );

  const existingRumorIds = new Set(state.rumors.map((r) => r.id));
  const newRumors: RumorThread[] = CANON_RUMORS.filter(
    (r) =>
      !existingRumorIds.has(r.id) &&
      isUnlockedForFrontier(r.unlockMinSeason, r.unlockMinEpisodeId, frontier)
  );

  const existingNotifIds = new Set(state.notifications.map((n) => n.id));
  const newNotifs: SocialNotification[] = [];
  newlyUnlockedPosts.forEach((post) => {
    const nid = `notif_unlock_${post.id}`;
    if (!existingNotifIds.has(nid)) {
      newNotifs.push({
        id: nid,
        type:
          post.kind === 'leaked_screenshot'
            ? 'leak_alert'
            : post.kind === 'deleted_receipt'
              ? 'deleted_post'
              : post.kind === 'online_argument'
                ? 'argument'
                : 'rumor',
        actorId: post.authorId,
        actorName: post.authorName,
        actorAvatar: post.authorAvatar,
        headline:
          post.kind === 'leaked_screenshot'
            ? `${post.authorName} leaked a screenshot!`
            : post.kind === 'deleted_receipt'
              ? `Deleted Post Preserved (${post.authorName})`
              : `${post.authorName} posted new tea (S${post.seasonNumber})`,
        previewText: post.caption.slice(0, 95),
        timestampLabel: post.timestampLabel,
        read: false,
        targetPostId: post.id,
        unlockMinSeason: post.unlockMinSeason,
        unlockMinEpisodeId: post.unlockMinEpisodeId,
      });
    }
  });

  const merged: BadgirlsSocialNetworkState = {
    ...state,
    posts: [...newlyUnlockedPosts, ...fightPosts, ...state.posts],
    stories: [...newStories, ...state.stories],
    dmThreads: [...newDms, ...state.dmThreads],
    rumors: [...newRumors, ...state.rumors],
    notifications: [...newNotifs, ...state.notifications].slice(0, 60),
    lastUpdatedAt: Date.now(),
  };

  saveSocialNetworkState(merged);
  return merged;
}

export function getUnlockedTrendingTags(
  frontier: StorylineFrontier,
  posts: NetworkPost[]
): TrendingHashtag[] {
  const baseTags = CANON_TRENDING_TAGS.filter((t) =>
    isUnlockedForFrontier(t.unlockMinSeason, t.unlockMinEpisodeId, frontier)
  );
  // Count any extra occurrences in live posts so tag numbers feel responsive
  return baseTags.map((tagMeta) => {
    const extraHits = posts.filter((p) =>
      p.hashtags.some((h) => h.toLowerCase() === tagMeta.tag.toLowerCase())
    ).length;
    return {
      ...tagMeta,
      postCount: tagMeta.postCount + extraHits * 1250,
    };
  });
}

export function generateInCharacterReply(params: {
  speakerId: CharacterId;
  relationships: Record<CharacterId, CharacterRelationshipState>;
  contextType: 'comment_reply' | 'tagged_callout' | 'story_reply' | 'dm_reply' | 'argument_back';
  playerText?: string;
  targetName?: string;
}): string {
  const member = CAST_ROSTER[params.speakerId] || POETS_ROSTER[params.speakerId];
  const rel = params.relationships[params.speakerId];
  const personalityId = rel?.personalityId || member?.personalityId || 'the_sassy_girl';
  const personality = PERSONALITY_PROFILES[personalityId];
  const slang = personality?.slang?.[0] || 'Keep it 100';
  const name = member?.name || String(params.speakerId);

  const lower = (params.playerText || '').toLowerCase();
  const isCompliment =
    lower.includes('queen') ||
    lower.includes('love') ||
    lower.includes('right') ||
    lower.includes('truth') ||
    lower.includes('fact') ||
    lower.includes('solid') ||
    lower.includes('got your back');
  const isConfrontation =
    lower.includes('fake') ||
    lower.includes('lie') ||
    lower.includes('lying') ||
    lower.includes('shady') ||
    lower.includes('wrong') ||
    lower.includes('guilty') ||
    lower.includes('stole');

  const buildRawReply = (): string => {
    if (params.speakerId === 'ty_poet') {
      return isConfrontation
        ? 'Say whatever you want under my post, sis—Compton raised my spine. Truth doesn’t flinch when fake clout gets loud.'
        : 'Stay observant. Aquarius energy clocks what people post at noon versus what haunts them at 3 AM.';
    }
    if (params.speakerId === 'mary_poet') {
      return isConfrontation
        ? 'Easy to judge one caption without ever driving the 55 at midnight carrying what broke you first.'
        : 'Thank you for feeling the real tide underneath the words. Not everybody listens deep enough to protect peace.';
    }

    if (params.contextType === 'dm_reply') {
      if (isConfrontation) {
        return `${slang} — don’t slide in my DMs acting brand new when you know damn well how the house was moving!`;
      }
      if (isCompliment) {
        return `Appreciate you saying that privately, VIP. Remember who had your back when Reunion cameras turn on!`;
      }
      return `Heard you loud and clear. Stay sharp—${pickContextualCharacterLine(
        params.speakerId,
        personalityId,
        'funnyCommentReaction'
      )}`;
    }

    if (isCompliment) {
      return `See?! Somebody on this timeline actually pays attention! Appreciate you 💯`;
    }
    if (isConfrontation) {
      return `${slang}! Keep talking shit in my mentions and watch me drag the screenshot receipts straight into the living room!`;
    }
    if (rel && rel.rivalry > rel.friendship + 15) {
      return `Get the hell out of ${name}’s comments if you’re only here to stir messy bullshit without receipts!`;
    }
    return pickContextualCharacterLine(
      params.speakerId,
      personalityId,
      params.contextType === 'tagged_callout' ? 'meetRival' : 'funnyCommentReaction'
    );
  };

  return enforceMildProfanityFilter(buildRawReply());
}

/**
 * Generates a fresh non-duplicate episode recap post + rumor/DM notification when an episode finishes!
 */
export function buildEpisodeNetworkUpdate(params: {
  state: BadgirlsSocialNetworkState;
  episode: EpisodeData;
  branch: EpisodeChoiceBranch;
  relationships: Record<CharacterId, CharacterRelationshipState>;
}): {
  nextState: BadgirlsSocialNetworkState;
  newPostsCount: number;
} {
  const milestoneId = `ep_net_${params.episode.id}_${params.branch.optionCode}`;
  if (params.state.unlockedMilestoneIds.includes(milestoneId)) {
    return { nextState: params.state, newPostsCount: 0 };
  }

  const activePool = (params.episode.activeCharacters || []).filter(
    (cid) => Boolean(CAST_ROSTER[cid]) && cid !== 'narrator'
  );
  const authorId = activePool[0] || 'carmen';
  const responderId = activePool[1] || activePool[0] || 'jayda';
  const authorMeta = getCharacterSocialMeta(authorId);
  const responderMeta = getCharacterSocialMeta(responderId);
  const venueUrl =
    VENUES[params.episode.venueId]?.backgroundUrl ||
    VENUES[VenueId.GRAND_FOYER].backgroundUrl;

  const isConfrontation =
    params.branch.intentionTag === 'confront_enemy' ||
    params.branch.intentionTag === 'take_revenge' ||
    params.branch.intentionTag === 'expose_secret' ||
    params.branch.dramaDelta >= 12 ||
    params.episode.isReunionEpisode;

  const newPost: NetworkPost = {
    id: `post_${milestoneId}`,
    kind: isConfrontation ? 'online_argument' : 'status',
    authorId,
    authorName: authorMeta.name,
    authorHandle: authorMeta.handle,
    authorAvatar: authorMeta.avatarUrl,
    taggedCharacterIds: responderId !== authorId ? [responderId] : [],
    caption: isConfrontation
      ? `Still heated as hell after ${params.episode.code} ("${params.episode.title}")! Everybody saw "${params.branch.title}" go down in ${params.episode.settingLabel}—don’t switch up on the timeline now!`
      : `Big shift inside ${params.episode.settingLabel} during ${params.episode.code} ("${params.episode.title}")! Respect to everyone standing on business through "${params.branch.title}".`,
    venueId: params.episode.venueId,
    venueTag: `${params.episode.code} · ${params.episode.settingLabel}`,
    mediaUrl: venueUrl,
    hashtags: [
      `#S${String(params.episode.season).padStart(2, '0')}E${String(params.episode.episodeInSeason).padStart(2, '0')}`,
      '#BaddiesToBoardrooms',
      isConfrontation ? '#MansionShowdown' : '#RealOnesOnly',
    ],
    reactions: {
      love: isConfrontation ? 18400 : 54200,
      fire: 41200,
      tea: isConfrontation ? 83900 : 24600,
      laugh: 11200,
      gasp: isConfrontation ? 49200 : 12400,
      shade: isConfrontation ? 52100 : 9400,
    },
    timestampLabel: 'Just aired',
    seasonNumber: params.episode.season,
    episodeNumber: params.episode.episodeInSeason,
    unlockMinSeason: params.episode.season,
    unlockMinEpisodeId: params.episode.id,
    isViral: isConfrontation,
    argumentState: isConfrontation ? 'active' : undefined,
    evidenceTag: params.episode.isReunionEpisode
      ? `Reunion Clip · ${params.episode.code}`
      : undefined,
    comments:
      responderId !== authorId
        ? [
            {
              id: `c_${milestoneId}_r1`,
              authorId: responderId,
              authorName: responderMeta.name,
              authorHandle: responderMeta.handle,
              authorAvatar: responderMeta.avatarUrl,
              text: generateInCharacterReply({
                speakerId: responderId,
                relationships: params.relationships,
                contextType: isConfrontation ? 'argument_back' : 'comment_reply',
                playerText: isConfrontation ? 'shady' : 'truth',
              }),
              timestampLabel: '2m ago',
              likes: 18400,
              tone: isConfrontation ? 'defense' : 'support',
            },
          ]
        : [],
  };

  const newNotif: SocialNotification = {
    id: `notif_${milestoneId}`,
    type: isConfrontation ? 'argument' : 'rumor',
    actorId: authorId,
    actorName: authorMeta.name,
    actorAvatar: authorMeta.avatarUrl,
    headline: `${authorMeta.name} posted right after ${params.episode.code}`,
    previewText: newPost.caption.slice(0, 92),
    timestampLabel: 'Just now',
    read: false,
    targetPostId: newPost.id,
    unlockMinSeason: params.episode.season,
    unlockMinEpisodeId: params.episode.id,
  };

  const nextState: BadgirlsSocialNetworkState = {
    ...params.state,
    posts: [newPost, ...params.state.posts],
    notifications: [newNotif, ...params.state.notifications].slice(0, 60),
    unlockedMilestoneIds: [...params.state.unlockedMilestoneIds, milestoneId],
    lastUpdatedAt: Date.now(),
  };

  saveSocialNetworkState(nextState);
  return { nextState, newPostsCount: 1 };
}

/**
 * Simulates an organic alive cast interaction (new shady post, deleted receipt, or comment reply)
 * unlocked strictly from the player's current season cast without duplicating events.
 */
export function triggerOrganicNetworkPulse(params: {
  state: BadgirlsSocialNetworkState;
  frontier: StorylineFrontier;
  relationships: Record<CharacterId, CharacterRelationshipState>;
}): { nextState: BadgirlsSocialNetworkState; pulseHeadline: string | null } {
  const s = params.frontier.maxUnlockedSeason;
  const activeCast = CAST_IDS.filter((cid) => {
    const m = CAST_ROSTER[cid];
    if (!m || cid === 'narrator') return false;
    const rel = params.relationships[cid];
    if (rel?.eliminated || rel?.homeStatus === 'went_home') return false;
    return m.featuredSeasons?.includes(s) || m.debutSeason <= s;
  });

  const pool = activeCast.length >= 2 ? activeCast : ['carmen', 'jayda', 'nyx', 'amara'];
  const pulseIdx = params.state.unlockedMilestoneIds.filter((id) =>
    id.startsWith(`pulse_s${s}_`)
  ).length;

  if (pulseIdx >= 8) {
    // Instead of inventing repetitive posts, bump an authentic reply onto an active post
    const targetPost = params.state.posts[0];
    if (!targetPost) return { nextState: params.state, pulseHeadline: null };
    const responder =
      pool.find((id) => id !== targetPost.authorId) || pool[0] || 'nyx';
    const meta = getCharacterSocialMeta(responder);
    const reply: NetworkComment = {
      id: `pulse_cmt_${Date.now()}`,
      authorId: responder,
      authorName: meta.name,
      authorHandle: meta.handle,
      authorAvatar: meta.avatarUrl,
      text: generateInCharacterReply({
        speakerId: responder,
        relationships: params.relationships,
        contextType: 'comment_reply',
      }),
      timestampLabel: 'Just now',
      likes: Math.floor(4000 + Math.random() * 14000),
      tone: 'shade',
    };
    const nextState: BadgirlsSocialNetworkState = {
      ...params.state,
      posts: params.state.posts.map((p) =>
        p.id === targetPost.id ? { ...p, comments: [...p.comments, reply] } : p
      ),
      lastUpdatedAt: Date.now(),
    };
    saveSocialNetworkState(nextState);
    return { nextState, pulseHeadline: `${meta.name} jumped in the comments` };
  }

  const milestoneKey = `pulse_s${s}_${pulseIdx}`;
  const speakerA = pool[pulseIdx % pool.length];
  const speakerB = pool[(pulseIdx + 1) % pool.length];
  const metaA = getCharacterSocialMeta(speakerA);
  const metaB = getCharacterSocialMeta(speakerB);

  const templates: Array<{
    kind: NetworkPost['kind'];
    caption: string;
    deletedNote?: string;
    evidenceTag?: string;
    unfollow?: boolean;
  }> = [
    {
      kind: 'shady_subliminal',
      caption: `Funny as hell how certain folks sit mute at the kitchen island and then drop paragraphs online five minutes later. @${metaB.handle.replace(/^@/, '')}, say that shit with your chest next time.`,
    },
    {
      kind: 'deleted_receipt',
      caption: `Saved this before somebody scrubbed it off their story: "Don’t tell the rest of Season ${s} who swapped the VIP seating chart tonight." Too damn late—we already screenshotted.`,
      deletedNote: `Post deleted 90 seconds after upload by @${metaB.handle.replace(/^@/, '')} — captured by house members.`,
      evidenceTag: `Deleted Receipt · S${String(s).padStart(2, '0')}`,
      unfollow: true,
    },
    {
      kind: 'status',
      caption: `Check-in from ${VENUES[CAST_ROSTER[speakerA]?.defaultVenue || VenueId.GRAND_FOYER].name}: minding my business, stacking motion, and watching these fake-ass alliances implode right on schedule.`,
    },
    {
      kind: 'online_argument',
      caption: `Whole house timeline buzzing because @${metaB.handle.replace(/^@/, '')} tried blaming security for tonight’s bullshit. Roll the damn cameras back—nobody else touched that table!`,
    },
  ];

  const chosen = templates[pulseIdx % templates.length];
  const postId = `post_${milestoneKey}`;
  const newPost: NetworkPost = {
    id: postId,
    kind: chosen.kind,
    authorId: speakerA,
    authorName: metaA.name,
    authorHandle: metaA.handle,
    authorAvatar: metaA.avatarUrl,
    taggedCharacterIds: [speakerB],
    venueId: CAST_ROSTER[speakerA]?.defaultVenue || VenueId.GRAND_FOYER,
    venueTag: `Mansion Live · S${String(s).padStart(2, '0')}`,
    caption: chosen.caption,
    isDeletedControversy: chosen.kind === 'deleted_receipt',
    deletedNote: chosen.deletedNote,
    evidenceTag: chosen.evidenceTag,
    hashtags: [`#Season${s}`, '#MansionTea', chosen.unfollow ? '#Unfollowed' : '#ClockedIt'],
    reactions: {
      love: 12400 + pulseIdx * 2100,
      fire: 28900,
      tea: 51200,
      laugh: 9400,
      gasp: 22100,
      shade: 31400,
    },
    timestampLabel: 'Just now',
    seasonNumber: s,
    unlockMinSeason: s,
    unlockMinEpisodeId: params.frontier.maxUnlockedEpisodeId,
    isViral: chosen.kind === 'deleted_receipt' || chosen.kind === 'online_argument',
    comments: [
      {
        id: `pc_${milestoneKey}`,
        authorId: speakerB,
        authorName: metaB.name,
        authorHandle: metaB.handle,
        authorAvatar: metaB.avatarUrl,
        text: generateInCharacterReply({
          speakerId: speakerB,
          relationships: params.relationships,
          contextType: 'argument_back',
          playerText: 'shady',
        }),
        timestampLabel: 'Just now',
        likes: 14200,
        tone: 'defense',
      },
    ],
  };

  const newNotif: SocialNotification = {
    id: `notif_${milestoneKey}`,
    type: chosen.kind === 'deleted_receipt' ? 'deleted_post' : 'argument',
    actorId: speakerA,
    actorName: metaA.name,
    actorAvatar: metaA.avatarUrl,
    headline: chosen.unfollow
      ? `${metaA.name} & ${metaB.name} unfollowed each other!`
      : `${metaA.name} called out ${metaB.name} live`,
    previewText: chosen.caption.slice(0, 90),
    timestampLabel: 'Just now',
    read: false,
    targetPostId: postId,
    unlockMinSeason: s,
    unlockMinEpisodeId: params.frontier.maxUnlockedEpisodeId,
  };

  const nextUnfollows = chosen.unfollow
    ? [
        {
          id: `uf_${milestoneKey}`,
          byId: speakerA,
          targetId: speakerB,
          reason: `Fell out after deleted Season ${s} story leak`,
          seasonNumber: s,
        },
        ...params.state.castUnfollowedEvents,
      ]
    : params.state.castUnfollowedEvents;

  const nextState: BadgirlsSocialNetworkState = {
    ...params.state,
    posts: [newPost, ...params.state.posts],
    notifications: [newNotif, ...params.state.notifications].slice(0, 60),
    castUnfollowedEvents: nextUnfollows.slice(0, 20),
    unlockedMilestoneIds: [...params.state.unlockedMilestoneIds, milestoneKey],
    lastUpdatedAt: Date.now(),
  };

  saveSocialNetworkState(nextState);
  return {
    nextState,
    pulseHeadline: newNotif.headline,
  };
}
