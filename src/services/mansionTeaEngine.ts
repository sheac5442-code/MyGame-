import { CAST_ROSTER } from '../data/charactersAndVoices';
import { VENUES } from '../data/venuesAndStore';
import {
  CharacterId,
  CharacterRelationshipState,
  EmotionState,
  EpisodeChoiceBranch,
  EpisodeData,
  VenueId,
} from '../types/game';
import {
  DUAL_CALL_SCENARIOS,
  GROUP_VIDEO_SCENARIOS,
  PLAYER_CALL_SCENARIOS,
} from '../data/phoneCallScenarios';
import {
  FEED_POST_SCENARIOS,
  GROUP_CHAT_SCENARIOS,
  PRIVATE_DM_SCENARIOS,
} from '../data/textAndFeedScenarios';
import { dialogueUniquenessDb } from './dialogueUniquenessDb';
import { storyContinuityEngine } from './storyContinuityEngine';

function ensureUniqueLine(params: {
  slotKey: string;
  speakerId: CharacterId;
  text: string;
  episodeCode: string;
  communicationType:
    | 'phone_call'
    | 'dual_call'
    | 'group_call'
    | 'voicemail'
    | 'group_chat'
    | 'private_dm'
    | 'social_post';
  sceneLabel: string;
  situation: string;
  targetName?: string;
  topic?: string;
  emotion?: EmotionState;
}): string {
  return storyContinuityEngine.ensureUniqueDialogueLine(params).text;
}

function pickUniqueScenario<T extends { id: string }>(
  pool: T[],
  seed: number,
  namespace: string
): T {
  if (pool.length === 0) {
    throw new Error(`Empty scenario pool: ${namespace}`);
  }
  const start = Math.abs(seed) % pool.length;
  for (let offset = 0; offset < pool.length; offset++) {
    const candidate = pool[(start + offset) % pool.length];
    const key = `${namespace}:${candidate.id}`;
    if (!dialogueUniquenessDb.isScenarioUsed(key)) {
      dialogueUniquenessDb.markScenarioUsed(key);
      return candidate;
    }
  }
  // Rotate cleanly past exhausted pool; every individual line is still strictly deduplicated via usedDialogueRegistry
  return pool[(start + Math.floor(Date.now() / 1000)) % pool.length];
}

export type MansionTeaTab = 'feed' | 'texts' | 'calls';

export type MansionTeaReplyTone = 'supportive' | 'shady' | 'stir_pot';

export interface MansionTeaQuickReply {
  id: string;
  tone: MansionTeaReplyTone;
  label: string;
  replyText: string;
  characterReaction: string;
  friendshipDelta: number;
  rivalryDelta: number;
  cloutDelta: number;
  dramaDelta: number;
}

export interface MansionTeaComment {
  id: string;
  authorId: CharacterId | 'player';
  authorName: string;
  text: string;
  timestampLabel: string;
  isPlayer?: boolean;
}

export interface MansionTeaPost {
  id: string;
  authorId: CharacterId;
  authorName: string;
  authorHandle: string;
  timestampLabel: string;
  episodeCode: string;
  category: 'shade' | 'viral_clip' | 'rumor' | 'reaction' | 'exposed_tea';
  text: string;
  snapshotUrl?: string;
  snapshotCaption?: string;
  likes: number;
  likedByPlayer: boolean;
  reposts: number;
  repostedByPlayer: boolean;
  comments: MansionTeaComment[];
  quickReplies: MansionTeaQuickReply[];
  playerRepliedTone?: MansionTeaReplyTone;
  unread: boolean;
}

export interface MansionTeaTextMessage {
  id: string;
  senderId: CharacterId | 'player';
  senderName: string;
  text: string;
  timestampLabel: string;
  isPlayer?: boolean;
}

export interface MansionTeaTextChoice {
  id: string;
  label: string;
  tone: 'loyal' | 'shady' | 'boss';
  text: string;
  nextSceneImpactLabel: string;
  followUpMessages: Array<{
    senderId: CharacterId;
    text: string;
  }>;
  targetCharacterId: CharacterId;
  friendshipDelta: number;
  rivalryDelta: number;
  cloutDelta: number;
  dramaDelta: number;
}

export interface MansionTeaTextThread {
  id: string;
  title: string;
  isGroup: boolean;
  participantIds: CharacterId[];
  episodeCode: string;
  messages: MansionTeaTextMessage[];
  pendingIncomingQueue: MansionTeaTextMessage[];
  replyChoices: MansionTeaTextChoice[];
  repliedChoiceId?: string;
  nextSceneEffectNote?: string;
  unreadCount: number;
  updatedAt: number;
}

export interface PlayerCallChoice {
  id: string;
  label: string;
  tone: 'supportive' | 'shady' | 'boss';
  playerLine: string;
  callerFollowUp: string;
  friendshipDelta: number;
  rivalryDelta: number;
  cloutDelta: number;
  dramaDelta: number;
  cashDelta?: number;
  reputationDelta?: number;
  bonusPerkLabel?: string;
  memoryNote: string;
}

export interface DualCallExchange {
  id: string;
  speaker: 'top' | 'bottom';
  characterId: CharacterId;
  text: string;
}

export interface DualCallInterruptChoice {
  id: string;
  label: string;
  tone: 'back_top' | 'back_bottom' | 'stir_both';
  playerLine: string;
  topReaction: string;
  bottomReaction: string;
  topFriendshipDelta: number;
  topRivalryDelta: number;
  bottomFriendshipDelta: number;
  bottomRivalryDelta: number;
  cloutDelta: number;
  dramaDelta: number;
  cashDelta?: number;
  reputationDelta?: number;
  memoryNote: string;
}

export interface CallStatConsequence {
  summaryLabel: string;
  cloutDelta?: number;
  cashDelta?: number;
  dramaDelta?: number;
  reputationDelta?: number;
  characterChanges?: Array<{
    characterId: CharacterId;
    friendshipDelta?: number;
    rivalryDelta?: number;
  }>;
  missedPerkLabel?: string;
  memoryNote?: string;
}

export interface GroupVideoParticipant {
  characterId: CharacterId;
  name: string;
  roomLabel: string;
  roomBgUrl?: string;
  initialEmotion: EmotionState;
}

export interface GroupVideoExchange {
  id: string;
  speakerId: CharacterId;
  emotion: EmotionState;
  text: string;
}

export interface GroupVideoCallChoice {
  id: string;
  label: string;
  tone: 'alliance' | 'expose' | 'boss_deal';
  playerLine: string;
  reactions: Array<{
    speakerId: CharacterId;
    emotion: EmotionState;
    text: string;
  }>;
  characterChanges: Array<{
    characterId: CharacterId;
    friendshipDelta?: number;
    rivalryDelta?: number;
  }>;
  cloutDelta: number;
  dramaDelta: number;
  cashDelta?: number;
  reputationDelta?: number;
  memoryNote: string;
}

export interface MansionTeaVoicemail {
  id: string;
  callId: string;
  callMode: 'player_call' | 'dual_call' | 'group_video_call';
  callerId: CharacterId;
  callerName: string;
  participantIds: CharacterId[];
  episodeCode: string;
  topic: string;
  timestampLabel: string;
  durationLabel: string;
  transcript: string;
  missedPerkSummary?: string;
  statImpactSummary?: string;
  unread: boolean;
  savedAt: number;
}

export interface MansionTeaCallEvent {
  id: string;
  mode: 'player_call' | 'dual_call' | 'group_video_call';
  episodeCode: string;
  topic: string;
  status: 'ringing' | 'active' | 'missed' | 'ended';
  timestampLabel: string;
  /** Stat stakes for answering vs. declining */
  isShadyCall?: boolean;
  answerConsequence?: CallStatConsequence;
  declineConsequence?: CallStatConsequence;
  voicemailTranscript?: string;
  voicemailDurationLabel?: string;
  /** Player Call fields */
  callerId?: CharacterId;
  callerName?: string;
  callerSubtitle?: string;
  openingLine?: string;
  playerCallChoices?: PlayerCallChoice[];
  selectedPlayerChoiceId?: string;
  /** Dual Call fields */
  topCharacterId?: CharacterId;
  bottomCharacterId?: CharacterId;
  venueSnapshotUrl?: string;
  exchanges?: DualCallExchange[];
  interruptChoices?: DualCallInterruptChoice[];
  selectedInterruptId?: string;
  teaRecorded?: boolean;
  teaExposed?: boolean;
  /** Group FaceTime / Video Call fields */
  groupLayout?: '3way' | '2x2';
  groupCallTag?: string;
  groupParticipants?: GroupVideoParticipant[];
  groupExchanges?: GroupVideoExchange[];
  groupChoices?: GroupVideoCallChoice[];
  selectedGroupChoiceId?: string;
}

export interface MansionTeaBanner {
  id: string;
  kind: 'text' | 'post';
  title: string;
  subtitle: string;
  avatarCharacterId: CharacterId;
  threadId?: string;
  createdAt: number;
}

export interface MansionTeaState {
  posts: MansionTeaPost[];
  threads: MansionTeaTextThread[];
  callHistory: MansionTeaCallEvent[];
  voicemails: MansionTeaVoicemail[];
  recordedReceipts: Array<{
    id: string;
    title: string;
    summary: string;
    topCharacterId: CharacterId;
    bottomCharacterId: CharacterId;
    episodeCode: string;
    exposed: boolean;
  }>;
  nextSceneImpacts: Array<{
    id: string;
    characterId: CharacterId;
    note: string;
    episodeCode: string;
  }>;
  triggeredEventKeys: string[];
}

export interface MansionTeaImpactPayload {
  characterChanges: Array<{
    characterId: CharacterId;
    friendshipDelta?: number;
    rivalryDelta?: number;
  }>;
  cloutDelta?: number;
  dramaDelta?: number;
  influenceDelta?: number;
  reputationDelta?: number;
  cashDelta?: number;
  memoryEntry?: string;
  nextSceneNote?: {
    characterId: CharacterId;
    note: string;
    episodeCode: string;
  };
}

const STORAGE_KEY = 'b2b_mansion_tea_phone_v1';

function resolveCastMember(id?: string): {
  id: CharacterId;
  name: string;
  handle: string;
  moniker: string;
} {
  const key = (id || 'carmen').toLowerCase();
  const member = CAST_ROSTER[key] || CAST_ROSTER.carmen;
  return {
    id: member.id,
    name: member.name,
    handle: member.handle || `@${member.name.toLowerCase().replace(/\s+/g, '')}`,
    moniker: member.moniker || 'Mansion Icon',
  };
}

function pickEpisodeCastPair(
  episode?: EpisodeData | null
): [CharacterId, CharacterId, CharacterId] {
  const raw = (episode?.activeCharacters || []).filter(
    (cid: CharacterId) => cid && cid !== 'narrator' && Boolean(CAST_ROSTER[cid.toLowerCase()])
  );
  const unique: CharacterId[] = [];
  for (const cid of raw) {
    const norm = cid.toLowerCase() as CharacterId;
    if (!unique.includes(norm)) unique.push(norm);
  }
  const fallbackPool: CharacterId[] = ['carmen', 'jayda', 'saige', 'nyx', 'priya', 'zena'];
  for (const fb of fallbackPool) {
    if (unique.length >= 3) break;
    if (!unique.includes(fb)) unique.push(fb);
  }
  return [unique[0] || 'carmen', unique[1] || 'jayda', unique[2] || 'saige'];
}

function pickEpisodeCastQuad(
  episode?: EpisodeData | null
): [CharacterId, CharacterId, CharacterId, CharacterId] {
  const raw = (episode?.activeCharacters || []).filter(
    (cid: CharacterId) => cid && cid !== 'narrator' && Boolean(CAST_ROSTER[cid.toLowerCase()])
  );
  const unique: CharacterId[] = [];
  for (const cid of raw) {
    const norm = cid.toLowerCase() as CharacterId;
    if (!unique.includes(norm)) unique.push(norm);
  }
  const fallbackPool: CharacterId[] = ['carmen', 'jayda', 'saige', 'nyx', 'priya', 'zena'];
  for (const fb of fallbackPool) {
    if (unique.length >= 4) break;
    if (!unique.includes(fb)) unique.push(fb);
  }
  return [
    unique[0] || 'carmen',
    unique[1] || 'jayda',
    unique[2] || 'saige',
    unique[3] || 'nyx',
  ];
}

export function getUnreadMansionTeaCount(state: MansionTeaState): number {
  const unreadPosts = state.posts.filter((p) => p.unread).length;
  const unreadTexts = state.threads.reduce((sum, t) => sum + (t.unreadCount || 0), 0);
  const unreadVoicemails = (state.voicemails || []).filter((v) => v.unread).length;
  const voicemailCallIds = new Set((state.voicemails || []).map((v) => v.callId));
  const legacyMissedCalls = state.callHistory.filter(
    (c) => c.status === 'missed' && !voicemailCallIds.has(c.id)
  ).length;
  return unreadPosts + unreadTexts + unreadVoicemails + legacyMissedCalls;
}

export function buildInitialMansionTeaState(): MansionTeaState {
  const carmen = resolveCastMember('carmen');
  const jayda = resolveCastMember('jayda');
  const saige = resolveCastMember('saige');
  const nyx = resolveCastMember('nyx');
  const foyerImg = VENUES[VenueId.GRAND_FOYER]?.backgroundUrl;
  const loungeImg = VENUES[VenueId.VIP_LOUNGE]?.backgroundUrl;

  const initialPosts: MansionTeaPost[] = [
    {
      id: 'mt_post_init_1',
      authorId: jayda.id,
      authorName: jayda.name,
      authorHandle: jayda.handle,
      timestampLabel: '2m ago',
      episodeCode: 'S1·E1',
      category: 'shade',
      text: 'Bags barely touched the marble floor and somebody already acting like she owns the penthouse suite. Keep that same energy when the cameras stop rolling. 👀💅',
      snapshotUrl: foyerImg,
      snapshotCaption: 'LIVE FROM GRAND FOYER · CHECK-IN DRAMA',
      likes: 1842,
      likedByPlayer: false,
      reposts: 319,
      repostedByPlayer: false,
      comments: [
        {
          id: 'mt_c_init_1',
          authorId: saige.id,
          authorName: saige.name,
          text: 'Drop the @ or keep it in the confessional boo 😂',
          timestampLabel: '1m ago',
        },
      ],
      quickReplies: [
        {
          id: 'qr_init1_sup',
          tone: 'supportive',
          label: 'Supportive',
          replyText: 'Say it louder! Some people forgot who really runs the room.',
          characterReaction: 'Real recognize real! Appreciate you keeping it 100 with me.',
          friendshipDelta: 8,
          rivalryDelta: -4,
          cloutDelta: 3,
          dramaDelta: 2,
        },
        {
          id: 'qr_init1_shady',
          tone: 'shady',
          label: 'Shady',
          replyText: 'Subtweeting from upstairs instead of saying it downstairs is crazy work.',
          characterReaction: 'Oh so you got jokes on the app? Wait till I see you in the lounge.',
          friendshipDelta: -5,
          rivalryDelta: 9,
          cloutDelta: 5,
          dramaDelta: 7,
        },
        {
          id: 'qr_init1_stir',
          tone: 'stir_pot',
          label: 'Stir the Pot',
          replyText: 'Wait… Carmen literally JUST said the same thing about you in the kitchen 👀☕',
          characterReaction: 'EXCUSE ME?! Oh I am pulling receipts RIGHT NOW.',
          friendshipDelta: 2,
          rivalryDelta: 6,
          cloutDelta: 8,
          dramaDelta: 10,
        },
      ],
      unread: true,
    },
    {
      id: 'mt_post_init_2',
      authorId: carmen.id,
      authorName: carmen.name,
      authorHandle: carmen.handle,
      timestampLabel: '6m ago',
      episodeCode: 'S1·E1',
      category: 'viral_clip',
      text: 'Rule #1 of Baddies to Boardrooms: we build empires in heels and collect receipts in real time. Who is standing on business tonight? 👑💼',
      snapshotUrl: loungeImg,
      snapshotCaption: 'VIRAL CLIP · 24.8K VIEWS IN 5 MINS',
      likes: 4210,
      likedByPlayer: false,
      reposts: 892,
      repostedByPlayer: false,
      comments: [
        {
          id: 'mt_c_init_2',
          authorId: nyx.id,
          authorName: nyx.name,
          text: 'Already got my contracts signed and my popcorn ready.',
          timestampLabel: '4m ago',
        },
      ],
      quickReplies: [
        {
          id: 'qr_init2_sup',
          tone: 'supportive',
          label: 'Supportive',
          replyText: 'Boardroom energy only! Let’s run this whole season.',
          characterReaction: 'That’s the mindset I need in my inner circle. Stay locked in.',
          friendshipDelta: 9,
          rivalryDelta: -5,
          cloutDelta: 4,
          dramaDelta: 1,
        },
        {
          id: 'qr_init2_shady',
          tone: 'shady',
          label: 'Shady',
          replyText: 'Let’s see who actually has the numbers when the audit drops.',
          characterReaction: 'Cute shade. Make sure your own ledger is clean before talking.',
          friendshipDelta: -4,
          rivalryDelta: 7,
          cloutDelta: 6,
          dramaDelta: 6,
        },
        {
          id: 'qr_init2_stir',
          tone: 'stir_pot',
          label: 'Stir the Pot',
          replyText: 'Half the house is already plotting an alliance against the top floor 🔥',
          characterReaction: 'Let them plot. Send me names in DMs and watch how fast the board flips.',
          friendshipDelta: 4,
          rivalryDelta: 3,
          cloutDelta: 7,
          dramaDelta: 9,
        },
      ],
      unread: true,
    },
  ];

  const initialThreads: MansionTeaTextThread[] = [
    {
      id: 'mt_thread_group_mansion',
      title: 'Mansion Group Chat 🔥',
      isGroup: true,
      participantIds: [carmen.id, jayda.id, saige.id],
      episodeCode: 'S1·E1',
      messages: [
        {
          id: 'mt_m_init_1',
          senderId: saige.id,
          senderName: saige.name,
          text: 'Y’all hear that door slam upstairs or was that just me??',
          timestampLabel: 'Just now',
        },
      ],
      pendingIncomingQueue: [
        {
          id: 'mt_m_init_2',
          senderId: jayda.id,
          senderName: jayda.name,
          text: 'Nobody slammed anything, somebody just needs to stop speaking on my name before dinner.',
          timestampLabel: 'Just now',
        },
        {
          id: 'mt_m_init_3',
          senderId: carmen.id,
          senderName: carmen.name,
          text: 'Everyone downstairs in 5. And bring that exact same energy face-to-face.',
          timestampLabel: 'Just now',
        },
      ],
      replyChoices: [
        {
          id: 'tc_init_loyal',
          label: 'Back Carmen up',
          tone: 'loyal',
          text: 'Carmen is right—let’s settle it downstairs like bosses, not in a group text.',
          nextSceneImpactLabel: 'Carmen respects your loyalty in the next scene',
          followUpMessages: [
            {
              senderId: carmen.id,
              text: 'Thank you. At least somebody in this house has executive poise.',
            },
            {
              senderId: jayda.id,
              text: 'Oh okay, we picking sides on Day 1? Noted. 📝',
            },
          ],
          targetCharacterId: carmen.id,
          friendshipDelta: 10,
          rivalryDelta: -5,
          cloutDelta: 4,
          dramaDelta: 4,
        },
        {
          id: 'tc_init_shady',
          label: 'Stir the group chat',
          tone: 'shady',
          text: 'Not Jayda typing a whole paragraph from the glam room 😂 drop the screenshots!',
          nextSceneImpactLabel: 'Jayda comes in hot during your next scene',
          followUpMessages: [
            {
              senderId: saige.id,
              text: 'SCREAMING 😭😭😭 screenshots or it didn’t happen!!',
            },
            {
              senderId: jayda.id,
              text: 'Keep laughing! Watch what happens when I walk down those stairs.',
            },
          ],
          targetCharacterId: jayda.id,
          friendshipDelta: -6,
          rivalryDelta: 11,
          cloutDelta: 8,
          dramaDelta: 9,
        },
        {
          id: 'tc_init_boss',
          label: 'Stay neutral & watch',
          tone: 'boss',
          text: 'Y’all argue over rooms while I lock in the brand deal. See you at dinner.',
          nextSceneImpactLabel: 'Cast views you as an unbothered strategist',
          followUpMessages: [
            {
              senderId: carmen.id,
              text: 'Smart move. Don’t let cheap drama distract from the bag.',
            },
          ],
          targetCharacterId: saige.id,
          friendshipDelta: 5,
          rivalryDelta: -2,
          cloutDelta: 7,
          dramaDelta: 1,
        },
      ],
      unreadCount: 2,
      updatedAt: Date.now(),
    },
    {
      id: `mt_thread_dm_${carmen.id}`,
      title: `${carmen.name} (Private DM)`,
      isGroup: false,
      participantIds: [carmen.id],
      episodeCode: 'S1·E1',
      messages: [
        {
          id: 'mt_dm_init_1',
          senderId: carmen.id,
          senderName: carmen.name,
          text: 'Keep your eyes open tonight. Two girls in this mansion already made a side deal behind everyone’s back.',
          timestampLabel: '4m ago',
        },
      ],
      pendingIncomingQueue: [
        {
          id: 'mt_dm_init_2',
          senderId: carmen.id,
          senderName: carmen.name,
          text: 'If you ride with me this episode, I’ll make sure your name stays safe at the table.',
          timestampLabel: 'Just now',
        },
      ],
      replyChoices: [
        {
          id: 'tc_dm_init_1',
          label: 'Lock in alliance',
          tone: 'loyal',
          text: 'I got your back, Carmen. Tell me who’s moving sneaky and we shut it down.',
          nextSceneImpactLabel: 'Carmen treats you as her #1 ally next scene',
          followUpMessages: [
            {
              senderId: carmen.id,
              text: 'Locked in. Watch my signal when the cameras zoom in.',
            },
          ],
          targetCharacterId: carmen.id,
          friendshipDelta: 12,
          rivalryDelta: -6,
          cloutDelta: 5,
          dramaDelta: 3,
        },
        {
          id: 'tc_dm_init_2',
          label: 'Keep options open',
          tone: 'boss',
          text: 'I hear you, but I move on my own terms. Show me receipts first.',
          nextSceneImpactLabel: 'Carmen stays cautious but respects your hustle',
          followUpMessages: [
            {
              senderId: carmen.id,
              text: 'Fair enough. Don’t say I didn’t warn you when the tea spills.',
            },
          ],
          targetCharacterId: carmen.id,
          friendshipDelta: 3,
          rivalryDelta: 2,
          cloutDelta: 6,
          dramaDelta: 3,
        },
      ],
      unreadCount: 1,
      updatedAt: Date.now() - 60_000,
    },
  ];

  return {
    posts: initialPosts,
    threads: initialThreads,
    callHistory: [],
    voicemails: [],
    recordedReceipts: [],
    nextSceneImpacts: [],
    triggeredEventKeys: [],
  };
}

export function loadMansionTeaState(): MansionTeaState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<MansionTeaState>;
        if (Array.isArray(parsed.posts) && Array.isArray(parsed.threads)) {
          return {
            posts: parsed.posts.slice(0, 40),
            threads: parsed.threads.slice(0, 20),
            callHistory: Array.isArray(parsed.callHistory) ? parsed.callHistory.slice(0, 20) : [],
            voicemails: Array.isArray(parsed.voicemails) ? parsed.voicemails.slice(0, 24) : [],
            recordedReceipts: Array.isArray(parsed.recordedReceipts)
              ? parsed.recordedReceipts.slice(0, 20)
              : [],
            nextSceneImpacts: Array.isArray(parsed.nextSceneImpacts)
              ? parsed.nextSceneImpacts.slice(0, 12)
              : [],
            triggeredEventKeys: Array.isArray(parsed.triggeredEventKeys)
              ? parsed.triggeredEventKeys.slice(-120)
              : [],
          };
        }
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return buildInitialMansionTeaState();
}

export function saveMansionTeaState(state: MansionTeaState): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          posts: state.posts.slice(0, 35),
          threads: state.threads.slice(0, 18),
          callHistory: state.callHistory.slice(0, 18),
          voicemails: (state.voicemails || []).slice(0, 24),
          recordedReceipts: state.recordedReceipts.slice(0, 18),
          nextSceneImpacts: state.nextSceneImpacts.slice(0, 10),
          triggeredEventKeys: state.triggeredEventKeys.slice(-120),
        })
      );
    }
  } catch {
    // ignore storage quota errors
  }
}

export function buildVoicemailFromCall(
  call: MansionTeaCallEvent,
  statImpactSummary?: string
): MansionTeaVoicemail {
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const callerId: CharacterId =
    call.mode === 'group_video_call'
      ? call.groupParticipants?.[0]?.characterId || 'carmen'
      : call.mode === 'dual_call'
        ? call.topCharacterId || 'carmen'
        : call.callerId || 'carmen';
  const callerName =
    call.mode === 'group_video_call'
      ? `${call.groupParticipants?.map((p) => p.name).slice(0, 3).join(', ') || 'Cast Group'} (Group Video)`
      : call.mode === 'dual_call'
        ? `${resolveCastMember(call.topCharacterId).name} & ${resolveCastMember(call.bottomCharacterId).name}`
        : call.callerName || resolveCastMember(callerId).name;
  const participantIds: CharacterId[] =
    call.mode === 'group_video_call'
      ? (call.groupParticipants || []).map((p) => p.characterId)
      : call.mode === 'dual_call'
        ? [call.topCharacterId || 'carmen', call.bottomCharacterId || 'jayda']
        : [callerId];

  const fallbackTranscript =
    call.voicemailTranscript ||
    ensureUniqueLine({
      slotKey: `vm_fallback_${call.id}_${callerId}`,
      speakerId: callerId,
      text:
        call.mode === 'group_video_call'
          ? `Hey—we just tried to pull you onto an emergency group FaceTime about "${call.topic}". Since you didn't pick up, we had to lock the next move without you. Call us back before the next scene starts!`
          : call.mode === 'dual_call'
            ? `You missed a full split-screen blowout! ${resolveCastMember(call.topCharacterId).name} and ${resolveCastMember(call.bottomCharacterId).name} went OFF on video—and somebody dropped major receipts about ${call.episodeCode}.`
            : `Hey, it's ${resolveCastMember(callerId).name}. Tried catching you live about "${call.topic}"—I had insider tea and a quick opportunity for us, so hit me back as soon as you hear this.`,
      episodeCode: call.episodeCode,
      communicationType: 'voicemail',
      sceneLabel: call.id,
      situation: call.topic,
      targetName: callerName,
      topic: call.topic,
    });

  return {
    id: `mt_vm_${call.id}_${Date.now()}`,
    callId: call.id,
    callMode: call.mode,
    callerId,
    callerName,
    participantIds,
    episodeCode: call.episodeCode,
    topic: call.topic,
    timestampLabel: `${timeStr} · ${call.episodeCode}`,
    durationLabel: call.voicemailDurationLabel || '0:34',
    transcript: fallbackTranscript,
    missedPerkSummary: call.declineConsequence?.missedPerkLabel,
    statImpactSummary,
    unread: true,
    savedAt: Date.now(),
  };
}

export function createPlayerCallEvent(params: {
  episode?: EpisodeData | null;
  callerId?: CharacterId;
  branch?: EpisodeChoiceBranch | null;
  reasonTag?: string;
}): MansionTeaCallEvent {
  const [c1, c2, c3] = pickEpisodeCastPair(params.episode);
  const caller = resolveCastMember(params.callerId || c1);
  const rival = resolveCastMember(c2 === caller.id ? 'jayda' : c2);
  const third = resolveCastMember(c3 === caller.id || c3 === rival.id ? 'saige' : c3);
  const epCode = params.episode?.code || 'LIVE';
  const epTitle = params.episode?.title || 'Mansion Showdown';
  const branchTitle = params.branch?.title || 'that last move';

  const seed = (params.episode?.id || 1) * 7 + caller.id.length * 3;
  const tpl = pickUniqueScenario(PLAYER_CALL_SCENARIOS, seed, 'player_call');
  const isShady = tpl.isShady || (params.branch?.dramaDelta || 0) >= 18;
  const cashPerk = isShady ? 4500 : 3500;
  const built = tpl.build({
    callerName: caller.name,
    rivalName: rival.name,
    thirdName: third.name,
    fourthName: third.name,
    epCode,
    epTitle,
    branchTitle,
    cashPerk,
  });

  const callId = `mt_pcall_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const uniqueOpeningLine = ensureUniqueLine({
    slotKey: `${callId}_open`,
    speakerId: caller.id,
    text: built.openingLine,
    episodeCode: epCode,
    communicationType: 'phone_call',
    sceneLabel: tpl.id,
    situation: tpl.situation,
    targetName: rival.name,
    topic: params.reasonTag || built.topic,
  });
  const uniqueVoicemail = ensureUniqueLine({
    slotKey: `${callId}_vm`,
    speakerId: caller.id,
    text: built.voicemailTranscript,
    episodeCode: epCode,
    communicationType: 'voicemail',
    sceneLabel: tpl.id,
    situation: tpl.situation,
    targetName: rival.name,
    topic: params.reasonTag || built.topic,
  });
  const uniqueChoices = built.choices.map((ch, idx) => ({
    ...ch,
    callerFollowUp: ensureUniqueLine({
      slotKey: `${callId}_fu_${idx}`,
      speakerId: caller.id,
      text: ch.callerFollowUp,
      episodeCode: epCode,
      communicationType: 'phone_call',
      sceneLabel: `${tpl.id}_${ch.id}`,
      situation: tpl.situation,
      targetName: rival.name,
      topic: params.reasonTag || built.topic,
    }),
  }));

  return {
    id: callId,
    mode: 'player_call',
    episodeCode: epCode,
    topic: params.reasonTag || built.topic,
    status: 'ringing',
    timestampLabel: 'Just now',
    isShadyCall: isShady,
    answerConsequence: {
      summaryLabel: isShady
        ? `Insider tea (+4 Clout, +$${cashPerk.toLocaleString()} Cash, +4 Drama in room)`
        : `Alliance & business perk (+4 Clout, +$${cashPerk.toLocaleString()} Cash, +3 Rel)`,
      cloutDelta: 4,
      cashDelta: cashPerk,
      dramaDelta: isShady ? 4 : 1,
      reputationDelta: 2,
      characterChanges: [{ characterId: caller.id, friendshipDelta: 3 }],
      memoryNote: `Answered ${caller.name}'s call (${tpl.situation}) during ${epCode}`,
    },
    declineConsequence: {
      summaryLabel: `Saved face (-3 Drama, +2 Rep) · -4 Relationship with ${caller.name}`,
      dramaDelta: -3,
      reputationDelta: 2,
      characterChanges: [{ characterId: caller.id, friendshipDelta: -4, rivalryDelta: 3 }],
      missedPerkLabel: `Missed +$${cashPerk.toLocaleString()} sponsor tip & live alliance perk`,
      memoryNote: `Sent ${caller.name}'s call to voicemail during ${epCode}`,
    },
    voicemailDurationLabel: tpl.voicemailDuration,
    voicemailTranscript: uniqueVoicemail,
    callerId: caller.id,
    callerName: caller.name,
    callerSubtitle: `${caller.moniker} · ${tpl.subtitleTag}`,
    openingLine: uniqueOpeningLine,
    playerCallChoices: uniqueChoices,
  };
}

export function createDualCallEvent(params: {
  episode?: EpisodeData | null;
  topId?: CharacterId;
  bottomId?: CharacterId;
  branch?: EpisodeChoiceBranch | null;
}): MansionTeaCallEvent {
  const [c1, c2, c3] = pickEpisodeCastPair(params.episode);
  const top = resolveCastMember(params.topId || c1);
  const bottom = resolveCastMember(
    params.bottomId || (c2 === top.id ? 'jayda' : c2)
  );
  const third = resolveCastMember(c3 === top.id || c3 === bottom.id ? 'saige' : c3);
  const epCode = params.episode?.code || 'LIVE';
  const epTitle = params.episode?.title || 'Mansion Fallout';
  const moveText = params.branch?.title || 'what just went down';
  const venueUrl =
    (params.episode?.venueId && VENUES[params.episode.venueId]?.backgroundUrl) ||
    VENUES[VenueId.VIP_LOUNGE]?.backgroundUrl;

  const seed = (params.episode?.id || 2) * 11 + top.id.length;
  const tpl = pickUniqueScenario(DUAL_CALL_SCENARIOS, seed, 'dual_call');
  const built = tpl.build({
    callerName: top.name,
    rivalName: bottom.name,
    thirdName: third.name,
    fourthName: third.name,
    epCode,
    epTitle,
    branchTitle: moveText,
    cashPerk: 4000,
  });

  const callId = `mt_dcall_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const uniqueDualExchanges: DualCallExchange[] = [
    {
      id: 'dc_ex_1',
      speaker: 'top',
      characterId: top.id,
      text: ensureUniqueLine({
        slotKey: `${callId}_ex1`,
        speakerId: top.id,
        text: built.exchanges[0],
        episodeCode: epCode,
        communicationType: 'dual_call',
        sceneLabel: `${tpl.id}_ex1`,
        situation: tpl.situation,
        targetName: bottom.name,
        topic: built.topic,
      }),
    },
    {
      id: 'dc_ex_2',
      speaker: 'bottom',
      characterId: bottom.id,
      text: ensureUniqueLine({
        slotKey: `${callId}_ex2`,
        speakerId: bottom.id,
        text: built.exchanges[1],
        episodeCode: epCode,
        communicationType: 'dual_call',
        sceneLabel: `${tpl.id}_ex2`,
        situation: tpl.situation,
        targetName: top.name,
        topic: built.topic,
      }),
    },
    {
      id: 'dc_ex_3',
      speaker: 'top',
      characterId: top.id,
      text: ensureUniqueLine({
        slotKey: `${callId}_ex3`,
        speakerId: top.id,
        text: built.exchanges[2],
        episodeCode: epCode,
        communicationType: 'dual_call',
        sceneLabel: `${tpl.id}_ex3`,
        situation: tpl.situation,
        targetName: bottom.name,
        topic: built.topic,
      }),
    },
    {
      id: 'dc_ex_4',
      speaker: 'bottom',
      characterId: bottom.id,
      text: ensureUniqueLine({
        slotKey: `${callId}_ex4`,
        speakerId: bottom.id,
        text: built.exchanges[3],
        episodeCode: epCode,
        communicationType: 'dual_call',
        sceneLabel: `${tpl.id}_ex4`,
        situation: tpl.situation,
        targetName: top.name,
        topic: built.topic,
      }),
    },
  ];
  const uniqueDualVoicemail = ensureUniqueLine({
    slotKey: `${callId}_vm`,
    speakerId: top.id,
    text: built.voicemailTranscript,
    episodeCode: epCode,
    communicationType: 'voicemail',
    sceneLabel: tpl.id,
    situation: tpl.situation,
    targetName: bottom.name,
    topic: built.topic,
  });
  const uniqueDualChoices = built.choices.map((ch, idx) => ({
    ...ch,
    topReaction: ensureUniqueLine({
      slotKey: `${callId}_top_r_${idx}`,
      speakerId: top.id,
      text: ch.topReaction,
      episodeCode: epCode,
      communicationType: 'dual_call',
      sceneLabel: `${tpl.id}_top_${ch.id}`,
      situation: tpl.situation,
      targetName: bottom.name,
      topic: built.topic,
    }),
    bottomReaction: ensureUniqueLine({
      slotKey: `${callId}_bot_r_${idx}`,
      speakerId: bottom.id,
      text: ch.bottomReaction,
      episodeCode: epCode,
      communicationType: 'dual_call',
      sceneLabel: `${tpl.id}_bot_${ch.id}`,
      situation: tpl.situation,
      targetName: top.name,
      topic: built.topic,
    }),
  }));

  return {
    id: callId,
    mode: 'dual_call',
    episodeCode: epCode,
    topic: built.topic,
    status: 'ringing',
    timestampLabel: 'LIVE NOW',
    isShadyCall: true,
    answerConsequence: {
      summaryLabel: `Live receipts (+5 Clout, +5 Drama, unlock interrupt & record)`,
      cloutDelta: 5,
      dramaDelta: 5,
      cashDelta: 2500,
      memoryNote: `Joined ${top.name} & ${bottom.name}'s Dual Call (${tpl.situation}) (${epCode})`,
    },
    declineConsequence: {
      summaryLabel: `Avoided blowout (-4 Drama, +3 Rep) · -3 Rel with ${top.name}`,
      dramaDelta: -4,
      reputationDelta: 3,
      characterChanges: [{ characterId: top.id, friendshipDelta: -3 }],
      missedPerkLabel: `Missed live viral clip & +5 Clout opportunity`,
      memoryNote: `Declined ${top.name} vs. ${bottom.name}'s Dual Call (${epCode})`,
    },
    voicemailDurationLabel: tpl.voicemailDuration,
    voicemailTranscript: uniqueDualVoicemail,
    topCharacterId: top.id,
    bottomCharacterId: bottom.id,
    venueSnapshotUrl: venueUrl,
    exchanges: uniqueDualExchanges,
    interruptChoices: uniqueDualChoices,
  };
}

/**
 * Generates an incoming Group FaceTime / Video Call (3-way or 2x2 grid) for high-stakes episodes:
 * cast blowups, emergency alliance meetings, eliminations, plot twists, and season finales.
 * Uses 100% existing character sprites, facial expressions, and venue backgrounds (zero heavy video files).
 */
export function createGroupVideoCallEvent(params: {
  episode?: EpisodeData | null;
  branch?: EpisodeChoiceBranch | null;
  layout?: '3way' | '2x2';
}): MansionTeaCallEvent {
  const [c1, c2, c3, c4] = pickEpisodeCastQuad(params.episode);
  const p1 = resolveCastMember(c1);
  const p2 = resolveCastMember(c2);
  const p3 = resolveCastMember(c3);
  const p4 = resolveCastMember(c4);

  const ep = params.episode;
  const epCode = ep?.code || 'LIVE';
  const epTitle = ep?.title || 'Emergency House Summit';
  const moveText = params.branch?.title || 'what just exploded in the house';
  const isFinaleOrTwist = Boolean(
    ep?.isReunionEpisode ||
      ep?.isEliminationEpisode ||
      ep?.structureType === 'reunion_finale' ||
      ep?.structureType === 'bombshell_twist' ||
      ep?.structureType === 'elimination_night'
  );
  const layout: '3way' | '2x2' = params.layout || (isFinaleOrTwist || (ep?.id || 2) % 2 === 0 ? '2x2' : '3way');

  const roomPool: Array<{ label: string; venueId: VenueId }> = [
    { label: 'Glam Suite', venueId: VenueId.GLAM_SUITE },
    { label: 'VIP Lounge', venueId: VenueId.VIP_LOUNGE },
    { label: 'Boardroom', venueId: VenueId.BOARDROOM_COURT },
    { label: 'Penthouse', venueId: VenueId.PENTHOUSE_APARTMENT },
  ];

  const seed = (ep?.id || 3) * 13 + p1.id.length;
  const tpl = pickUniqueScenario(GROUP_VIDEO_SCENARIOS, seed, 'group_video');
  const built = tpl.build({
    callerName: p1.name,
    rivalName: p2.name,
    thirdName: p3.name,
    fourthName: p4.name,
    epCode,
    epTitle,
    branchTitle: moveText,
    cashPerk: 5000,
  });

  const allParticipants: GroupVideoParticipant[] = [
    {
      characterId: p1.id,
      name: p1.name,
      roomLabel: roomPool[0].label,
      roomBgUrl: VENUES[roomPool[0].venueId]?.backgroundUrl,
      initialEmotion: built.emotions[0],
    },
    {
      characterId: p2.id,
      name: p2.name,
      roomLabel: roomPool[1].label,
      roomBgUrl: VENUES[roomPool[1].venueId]?.backgroundUrl,
      initialEmotion: built.emotions[1],
    },
    {
      characterId: p3.id,
      name: p3.name,
      roomLabel: roomPool[2].label,
      roomBgUrl: VENUES[roomPool[2].venueId]?.backgroundUrl,
      initialEmotion: built.emotions[2],
    },
    ...(layout === '2x2'
      ? [
          {
            characterId: p4.id,
            name: p4.name,
            roomLabel: roomPool[3].label,
            roomBgUrl: VENUES[roomPool[3].venueId]?.backgroundUrl,
            initialEmotion: built.emotions[3],
          },
        ]
      : []),
  ];

  const groupCallTag = tpl.tag;
  const slotToId = [p1.id, p2.id, p3.id, p4.id] as const;

  const callId = `mt_gvid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const slotNames = [p1.name, p2.name, p3.name, p4.name] as const;

  const groupExchanges: GroupVideoExchange[] = [
    {
      id: 'gv_ex_1',
      speakerId: p1.id,
      emotion: built.emotions[0],
      text: ensureUniqueLine({
        slotKey: `${callId}_ex1`,
        speakerId: p1.id,
        text: built.exchanges[0],
        episodeCode: epCode,
        communicationType: 'group_call',
        sceneLabel: `${tpl.id}_ex1`,
        situation: tpl.situation,
        targetName: p2.name,
        topic: built.topic,
        emotion: built.emotions[0],
      }),
    },
    {
      id: 'gv_ex_2',
      speakerId: p2.id,
      emotion: built.emotions[1],
      text: ensureUniqueLine({
        slotKey: `${callId}_ex2`,
        speakerId: p2.id,
        text: built.exchanges[1],
        episodeCode: epCode,
        communicationType: 'group_call',
        sceneLabel: `${tpl.id}_ex2`,
        situation: tpl.situation,
        targetName: p1.name,
        topic: built.topic,
        emotion: built.emotions[1],
      }),
    },
    {
      id: 'gv_ex_3',
      speakerId: p3.id,
      emotion: built.emotions[2],
      text: ensureUniqueLine({
        slotKey: `${callId}_ex3`,
        speakerId: p3.id,
        text: built.exchanges[2],
        episodeCode: epCode,
        communicationType: 'group_call',
        sceneLabel: `${tpl.id}_ex3`,
        situation: tpl.situation,
        targetName: p2.name,
        topic: built.topic,
        emotion: built.emotions[2],
      }),
    },
    ...(layout === '2x2'
      ? [
          {
            id: 'gv_ex_4',
            speakerId: p4.id,
            emotion: built.emotions[3],
            text: ensureUniqueLine({
              slotKey: `${callId}_ex4`,
              speakerId: p4.id,
              text: built.exchanges[3],
              episodeCode: epCode,
              communicationType: 'group_call',
              sceneLabel: `${tpl.id}_ex4`,
              situation: tpl.situation,
              targetName: p1.name,
              topic: built.topic,
              emotion: built.emotions[3],
            }),
          },
        ]
      : []),
  ];

  const uniqueGroupVoicemail = ensureUniqueLine({
    slotKey: `${callId}_vm`,
    speakerId: p1.id,
    text: built.voicemailTranscript,
    episodeCode: epCode,
    communicationType: 'voicemail',
    sceneLabel: tpl.id,
    situation: tpl.situation,
    targetName: p2.name,
    topic: built.topic,
  });

  return {
    id: callId,
    mode: 'group_video_call',
    episodeCode: epCode,
    topic: built.topic,
    status: 'ringing',
    timestampLabel: 'LIVE VIDEO',
    isShadyCall: true,
    groupLayout: layout,
    groupCallTag,
    groupParticipants: allParticipants,
    groupExchanges,
    answerConsequence: {
      summaryLabel: `Join live video (+6 Clout, +$5,000 Cash, +6 Drama)`,
      cloutDelta: 6,
      cashDelta: 5000,
      dramaDelta: 6,
      reputationDelta: 3,
      characterChanges: [{ characterId: p1.id, friendshipDelta: 3 }],
      memoryNote: `Joined ${layout === '2x2' ? '4-way' : '3-way'} Group FaceTime (${tpl.situation}) during ${epCode}`,
    },
    declineConsequence: {
      summaryLabel: `Avoided video ambush (-5 Drama, +4 Rep) · -4 Rel with ${p1.name} & ${p3.name}`,
      dramaDelta: -5,
      reputationDelta: 4,
      characterChanges: [
        { characterId: p1.id, friendshipDelta: -4, rivalryDelta: 4 },
        { characterId: p3.id, friendshipDelta: -3 },
      ],
      missedPerkLabel: `Missed $10,000 Group Deal & emergency alliance control`,
      memoryNote: `Sent emergency Group FaceTime to voicemail during ${epCode}`,
    },
    voicemailDurationLabel: tpl.voicemailDuration,
    voicemailTranscript: uniqueGroupVoicemail,
    groupChoices: built.choices.map((ch, chIdx) => ({
      id: ch.id,
      label: ch.label,
      tone: ch.tone,
      playerLine: ch.playerLine,
      reactions: ch.reactions
        .filter((r) => layout === '2x2' || r.slot < 3)
        .slice(0, 2)
        .map((r, rIdx) => {
          const spkId = slotToId[r.slot];
          const otherTarget = slotNames[(r.slot + 1) % (layout === '2x2' ? 4 : 3)];
          return {
            speakerId: spkId,
            emotion: r.emotion,
            text: ensureUniqueLine({
              slotKey: `${callId}_ch${chIdx}_r${rIdx}_${spkId}`,
              speakerId: spkId,
              text: r.text,
              episodeCode: epCode,
              communicationType: 'group_call',
              sceneLabel: `${tpl.id}_${ch.id}_r${rIdx}`,
              situation: tpl.situation,
              targetName: otherTarget,
              topic: built.topic,
              emotion: r.emotion,
            }),
          };
        }),
      characterChanges:
        ch.tone === 'alliance'
          ? [
              { characterId: p1.id, friendshipDelta: 10, rivalryDelta: -5 },
              { characterId: p3.id, friendshipDelta: 9, rivalryDelta: -4 },
              { characterId: p2.id, friendshipDelta: -3, rivalryDelta: 4 },
            ]
          : ch.tone === 'expose'
            ? [
                { characterId: p2.id, friendshipDelta: 10, rivalryDelta: -5 },
                { characterId: p3.id, friendshipDelta: -8, rivalryDelta: 12 },
                { characterId: p1.id, friendshipDelta: 6 },
              ]
            : [
                { characterId: p1.id, friendshipDelta: 5 },
                { characterId: p2.id, friendshipDelta: 6 },
                { characterId: p3.id, friendshipDelta: 4, rivalryDelta: 3 },
              ],
      cloutDelta: ch.cloutDelta,
      dramaDelta: ch.dramaDelta,
      cashDelta: ch.cashDelta,
      reputationDelta: ch.reputationDelta,
      memoryNote: ch.memoryNote,
    })),
  };
}

export function buildExposedTeaPostFromDualCall(call: MansionTeaCallEvent): MansionTeaPost {
  const top = resolveCastMember(call.topCharacterId);
  const bottom = resolveCastMember(call.bottomCharacterId);

  const exposedId = `mt_exposed_${Date.now()}`;
  return {
    id: exposedId,
    authorId: top.id,
    authorName: 'Mansion Tea Alerts ☕',
    authorHandle: '@MansionTeaOfficial',
    timestampLabel: 'JUST DROPPED',
    episodeCode: call.episodeCode,
    category: 'exposed_tea',
    text: ensureUniqueLine({
      slotKey: `${exposedId}_body`,
      speakerId: top.id,
      text: `🚨 LEAKED DUAL CALL AUDIO: ${top.name} & ${bottom.name} just went ALL THE WAY OFF on split-screen FaceTime—and somebody recorded every second! “Pull up to your suite!” 😱🔥 #BaddiesToBoardrooms #Receipts`,
      episodeCode: call.episodeCode,
      communicationType: 'social_post',
      sceneLabel: 'exposed_dual_call',
      situation: call.topic,
      targetName: bottom.name,
      topic: call.topic,
    }),
    snapshotUrl: call.venueSnapshotUrl,
    snapshotCaption: `EXPOSED DUAL CALL CLIP · ${top.name.toUpperCase()} VS ${bottom.name.toUpperCase()}`,
    likes: 9420,
    likedByPlayer: true,
    reposts: 2810,
    repostedByPlayer: true,
    comments: [
      {
        id: `mt_exp_c1_${Date.now()}`,
        authorId: top.id,
        authorName: top.name,
        text: ensureUniqueLine({
          slotKey: `${exposedId}_c1`,
          speakerId: top.id,
          text: 'WHO LEAKED THIS?! Take it down RIGHT NOW!! 🤬',
          episodeCode: call.episodeCode,
          communicationType: 'social_post',
          sceneLabel: 'exposed_dual_c1',
          situation: call.topic,
          targetName: bottom.name,
          topic: call.topic,
        }),
        timestampLabel: 'Just now',
      },
      {
        id: `mt_exp_c2_${Date.now()}`,
        authorId: bottom.id,
        authorName: bottom.name,
        text: ensureUniqueLine({
          slotKey: `${exposedId}_c2`,
          speakerId: bottom.id,
          text: 'Oh somebody in this mansion is playing dirty… I’m finding out who recorded that call!',
          episodeCode: call.episodeCode,
          communicationType: 'social_post',
          sceneLabel: 'exposed_dual_c2',
          situation: call.topic,
          targetName: top.name,
          topic: call.topic,
        }),
        timestampLabel: 'Just now',
      },
    ],
    quickReplies: [
      {
        id: `qr_exp_sup_${Date.now()}`,
        tone: 'supportive',
        label: 'Play Innocent',
        replyText: 'OMG who would record a private call?! Couldn’t be me 😇☕',
        characterReaction: ensureUniqueLine({
          slotKey: `${exposedId}_qr_sup`,
          speakerId: top.id,
          text: 'Girl please, you were literally smiling when our phones rang!',
          episodeCode: call.episodeCode,
          communicationType: 'social_post',
          sceneLabel: 'exposed_qr_sup',
          situation: call.topic,
          targetName: bottom.name,
          topic: call.topic,
        }),
        friendshipDelta: 2,
        rivalryDelta: 4,
        cloutDelta: 8,
        dramaDelta: 8,
      },
      {
        id: `qr_exp_shady_${Date.now()}`,
        tone: 'shady',
        label: 'Own It',
        replyText: 'Don’t say it on FaceTime if you don’t want it on the feed. You’re welcome for the ratings 💅',
        characterReaction: ensureUniqueLine({
          slotKey: `${exposedId}_qr_shady`,
          speakerId: top.id,
          text: 'THE AUDACITY!! You just started a full-blown mansion war!',
          episodeCode: call.episodeCode,
          communicationType: 'social_post',
          sceneLabel: 'exposed_qr_shady',
          situation: call.topic,
          targetName: bottom.name,
          topic: call.topic,
        }),
        friendshipDelta: -5,
        rivalryDelta: 10,
        cloutDelta: 14,
        dramaDelta: 12,
      },
      {
        id: `qr_exp_stir_${Date.now()}`,
        tone: 'stir_pot',
        label: 'Tease Part 2',
        replyText: 'Wait till y’all hear the second half of the recording 👀🔥',
        characterReaction: ensureUniqueLine({
          slotKey: `${exposedId}_qr_stir`,
          speakerId: bottom.id,
          text: 'THERE’S A PART TWO?! Everybody get to the foyer NOW!',
          episodeCode: call.episodeCode,
          communicationType: 'social_post',
          sceneLabel: 'exposed_qr_stir',
          situation: call.topic,
          targetName: top.name,
          topic: call.topic,
        }),
        friendshipDelta: -2,
        rivalryDelta: 7,
        cloutDelta: 12,
        dramaDelta: 14,
      },
    ],
    unread: false,
  };
}

/**
 * Automatically generates context-aware Mansion Tea drama posts, animated group/1-on-1 text threads,
 * live top-screen banners, and Player/Dual Call triggers for ANY episode across all 25 seasons!
 */
export function triggerMansionTeaForEpisodeEvent(params: {
  state: MansionTeaState;
  episode: EpisodeData;
  stageIndex: 1 | 2 | 3;
  branch: EpisodeChoiceBranch;
  relationships: Record<string, CharacterRelationshipState>;
}): {
  nextState: MansionTeaState;
  banner: MansionTeaBanner | null;
  incomingCall: MansionTeaCallEvent | null;
} {
  const { state, episode, stageIndex, branch } = params;
  const eventKey = `ep${episode.id}_s${stageIndex}_${branch.optionCode}`;
  if (state.triggeredEventKeys.includes(eventKey)) {
    return { nextState: state, banner: null, incomingCall: null };
  }

  const [c1, c2, c3] = pickEpisodeCastPair(episode);
  const lead = resolveCastMember(c1);
  const rival = resolveCastMember(c2);
  const third = resolveCastMember(c3);
  const venueUrl = VENUES[episode.venueId]?.backgroundUrl;
  const now = Date.now();

  const categoryPool: MansionTeaPost['category'][] =
    stageIndex === 1
      ? ['shade', 'reaction']
      : stageIndex === 2
        ? ['viral_clip', 'rumor']
        : ['rumor', 'viral_clip'];
  const postCategory = categoryPool[(episode.id + stageIndex) % categoryPool.length];
  const postAuthor = stageIndex === 2 ? rival : lead;
  const reactor = stageIndex === 2 ? lead : third;

  const textCtx = {
    leadId: lead.id,
    leadName: lead.name,
    rivalId: rival.id,
    rivalName: rival.name,
    thirdId: third.id,
    thirdName: third.name,
    epCode: episode.code,
    epTitle: episode.title,
    branchTitle: branch.title,
    memorySummary: branch.memorySummary,
  };

  const stagePosts = FEED_POST_SCENARIOS.filter((f) => f.stage === stageIndex);
  const feedTpl = pickUniqueScenario(
    stagePosts.length > 0 ? stagePosts : FEED_POST_SCENARIOS,
    episode.id * 5 + stageIndex,
    `feed_s${stageIndex}`
  );
  const builtFeed = feedTpl.build(textCtx);
  const postText = ensureUniqueLine({
    slotKey: `feed_post_${eventKey}_${postAuthor.id}`,
    speakerId: postAuthor.id,
    text: builtFeed.text,
    episodeCode: episode.code,
    communicationType: 'social_post',
    sceneLabel: feedTpl.id,
    situation: episode.title,
    targetName: reactor.name,
    topic: episode.title,
  });
  const firstCommentText = ensureUniqueLine({
    slotKey: `feed_comment_${eventKey}_${reactor.id}`,
    speakerId: reactor.id,
    text: builtFeed.firstComment,
    episodeCode: episode.code,
    communicationType: 'social_post',
    sceneLabel: `${feedTpl.id}_c1`,
    situation: episode.title,
    targetName: postAuthor.name,
    topic: episode.title,
  });

  const newPost: MansionTeaPost = {
    id: `mt_post_${eventKey}_${now}`,
    authorId: postAuthor.id,
    authorName: postAuthor.name,
    authorHandle: postAuthor.handle,
    timestampLabel: 'Just now',
    episodeCode: episode.code,
    category: postCategory,
    text: postText,
    snapshotUrl: venueUrl,
    snapshotCaption: `${episode.code} · ${episode.title.toUpperCase()}`,
    likes: 1400 + ((episode.id * 317 + stageIndex * 421) % 5200),
    likedByPlayer: false,
    reposts: 210 + ((episode.id * 89 + stageIndex * 113) % 980),
    repostedByPlayer: false,
    comments: [
      {
        id: `mt_c_${eventKey}_1`,
        authorId: reactor.id,
        authorName: reactor.name,
        text: firstCommentText,
        timestampLabel: 'Just now',
      },
    ],
    quickReplies: [
      {
        id: `qr_${eventKey}_sup`,
        tone: 'supportive',
        label: 'Supportive',
        replyText: builtFeed.replies.supportive.replyText,
        characterReaction: ensureUniqueLine({
          slotKey: `feed_qr_sup_${eventKey}_${postAuthor.id}`,
          speakerId: postAuthor.id,
          text: builtFeed.replies.supportive.reaction,
          episodeCode: episode.code,
          communicationType: 'social_post',
          sceneLabel: `${feedTpl.id}_qr_sup`,
          situation: episode.title,
          targetName: reactor.name,
          topic: episode.title,
        }),
        friendshipDelta: 8,
        rivalryDelta: -4,
        cloutDelta: 4,
        dramaDelta: 2,
      },
      {
        id: `qr_${eventKey}_shady`,
        tone: 'shady',
        label: 'Shady',
        replyText: builtFeed.replies.shady.replyText,
        characterReaction: ensureUniqueLine({
          slotKey: `feed_qr_shady_${eventKey}_${postAuthor.id}`,
          speakerId: postAuthor.id,
          text: builtFeed.replies.shady.reaction,
          episodeCode: episode.code,
          communicationType: 'social_post',
          sceneLabel: `${feedTpl.id}_qr_shady`,
          situation: episode.title,
          targetName: reactor.name,
          topic: episode.title,
        }),
        friendshipDelta: -6,
        rivalryDelta: 9,
        cloutDelta: 6,
        dramaDelta: 8,
      },
      {
        id: `qr_${eventKey}_stir`,
        tone: 'stir_pot',
        label: 'Stir the Pot',
        replyText: builtFeed.replies.stir.replyText,
        characterReaction: ensureUniqueLine({
          slotKey: `feed_qr_stir_${eventKey}_${postAuthor.id}`,
          speakerId: postAuthor.id,
          text: builtFeed.replies.stir.reaction,
          episodeCode: episode.code,
          communicationType: 'social_post',
          sceneLabel: `${feedTpl.id}_qr_stir`,
          situation: episode.title,
          targetName: reactor.name,
          topic: episode.title,
        }),
        friendshipDelta: 1,
        rivalryDelta: 6,
        cloutDelta: 9,
        dramaDelta: 11,
      },
    ],
    unread: true,
  };

  let nextThreads = [...state.threads];
  let banner: MansionTeaBanner | null = null;
  let incomingCall: MansionTeaCallEvent | null = null;

  const resolveRole = (role: 'lead' | 'rival' | 'third') =>
    role === 'lead' ? lead : role === 'rival' ? rival : third;

  // Stage 1: Trigger live Mansion Group Chat incoming text thread + top-screen banner!
  if (stageIndex === 1) {
    const groupThreadId = `mt_group_${episode.id}`;
    const gcTpl = pickUniqueScenario(GROUP_CHAT_SCENARIOS, episode.id * 7 + 1, 'group_chat');
    const builtGc = gcTpl.build(textCtx);
    const opener = resolveRole(builtGc.openingSender);

    const uniqueGcOpening = ensureUniqueLine({
      slotKey: `gc_${eventKey}_open_${opener.id}`,
      speakerId: opener.id,
      text: builtGc.openingText,
      episodeCode: episode.code,
      communicationType: 'group_chat',
      sceneLabel: gcTpl.id,
      situation: gcTpl.situation,
      targetName: rival.name,
      topic: episode.title,
    });

    const newGroupThread: MansionTeaTextThread = {
      id: groupThreadId,
      title: builtGc.chatTitle,
      isGroup: true,
      participantIds: [lead.id, rival.id, third.id],
      episodeCode: episode.code,
      messages: [
        {
          id: `mt_g_${eventKey}_1`,
          senderId: opener.id,
          senderName: opener.name,
          text: uniqueGcOpening,
          timestampLabel: 'Just now',
        },
      ],
      pendingIncomingQueue: builtGc.incomingQueue.map((m, idx) => {
        const sender = resolveRole(m.sender);
        return {
          id: `mt_g_${eventKey}_${idx + 2}`,
          senderId: sender.id,
          senderName: sender.name,
          text: ensureUniqueLine({
            slotKey: `gc_${eventKey}_q${idx}_${sender.id}`,
            speakerId: sender.id,
            text: m.text,
            episodeCode: episode.code,
            communicationType: 'group_chat',
            sceneLabel: `${gcTpl.id}_q${idx}`,
            situation: gcTpl.situation,
            targetName: opener.name,
            topic: episode.title,
          }),
          timestampLabel: 'Just now',
        };
      }),
      replyChoices: builtGc.replyChoices.map((rc) => ({
        id: `tc_${eventKey}_${rc.id}`,
        label: rc.label,
        tone: rc.tone,
        text: rc.text,
        nextSceneImpactLabel: rc.nextSceneImpactLabel,
        followUpMessages: rc.followUpMessages.map((fm, fIdx) => {
          const fmSender = resolveRole(fm.sender);
          return {
            senderId: fmSender.id,
            text: ensureUniqueLine({
              slotKey: `gc_${eventKey}_${rc.id}_f${fIdx}_${fmSender.id}`,
              speakerId: fmSender.id,
              text: fm.text,
              episodeCode: episode.code,
              communicationType: 'group_chat',
              sceneLabel: `${gcTpl.id}_${rc.id}_f${fIdx}`,
              situation: gcTpl.situation,
              targetName: lead.name,
              topic: episode.title,
            }),
          };
        }),
        targetCharacterId: resolveRole(rc.target).id,
        friendshipDelta: rc.friendshipDelta,
        rivalryDelta: rc.rivalryDelta,
        cloutDelta: rc.cloutDelta,
        dramaDelta: rc.dramaDelta,
      })),
      unreadCount: 1 + builtGc.incomingQueue.length,
      updatedAt: now,
    };

    nextThreads = [newGroupThread, ...nextThreads.filter((t) => t.id !== groupThreadId)];
    banner = {
      id: `mt_banner_${eventKey}_${now}`,
      kind: 'text',
      title: `${builtGc.chatTitle} • ${1 + builtGc.incomingQueue.length} new messages`,
      subtitle: builtGc.bannerPreview,
      avatarCharacterId: opener.id,
      threadId: groupThreadId,
      createdAt: now,
    };
  }

  // Stage 2: Trigger 1-on-1 DM thread + live Incoming Call (Player Call, Split-Screen Dual Call, or Group Video!)
  if (stageIndex === 2) {
    const dmThreadId = `mt_dm_${rival.id}_${episode.id}`;
    const dmTpl = pickUniqueScenario(PRIVATE_DM_SCENARIOS, episode.id * 9 + 2, 'private_dm');
    const builtDm = dmTpl.build(textCtx);

    const uniqueDmOpen = ensureUniqueLine({
      slotKey: `dm_${eventKey}_open_${rival.id}`,
      speakerId: rival.id,
      text: builtDm.openingText,
      episodeCode: episode.code,
      communicationType: 'private_dm',
      sceneLabel: `${dmTpl.id}_open`,
      situation: dmTpl.situation,
      targetName: lead.name,
      topic: episode.title,
    });
    const uniqueDmFollowUp = ensureUniqueLine({
      slotKey: `dm_${eventKey}_inc_${rival.id}`,
      speakerId: rival.id,
      text: builtDm.followUpIncoming,
      episodeCode: episode.code,
      communicationType: 'private_dm',
      sceneLabel: `${dmTpl.id}_inc`,
      situation: dmTpl.situation,
      targetName: lead.name,
      topic: episode.title,
    });

    const newDmThread: MansionTeaTextThread = {
      id: dmThreadId,
      title: `${rival.name} (1-on-1 DM)`,
      isGroup: false,
      participantIds: [rival.id],
      episodeCode: episode.code,
      messages: [
        {
          id: `mt_dm_${eventKey}_1`,
          senderId: rival.id,
          senderName: rival.name,
          text: uniqueDmOpen,
          timestampLabel: 'Just now',
        },
      ],
      pendingIncomingQueue: [
        {
          id: `mt_dm_${eventKey}_2`,
          senderId: rival.id,
          senderName: rival.name,
          text: uniqueDmFollowUp,
          timestampLabel: 'Just now',
        },
      ],
      replyChoices: builtDm.replyChoices.map((rc) => ({
        id: `tc_dm_${eventKey}_${rc.id}`,
        label: rc.label,
        tone: rc.tone,
        text: rc.text,
        nextSceneImpactLabel: rc.nextSceneImpactLabel,
        followUpMessages: [
          {
            senderId: rival.id,
            text: ensureUniqueLine({
              slotKey: `dm_${eventKey}_${rc.id}_fu_${rival.id}`,
              speakerId: rival.id,
              text: rc.followUpReply,
              episodeCode: episode.code,
              communicationType: 'private_dm',
              sceneLabel: `${dmTpl.id}_${rc.id}`,
              situation: dmTpl.situation,
              targetName: lead.name,
              topic: episode.title,
            }),
          },
        ],
        targetCharacterId: rival.id,
        friendshipDelta: rc.friendshipDelta,
        rivalryDelta: rc.rivalryDelta,
        cloutDelta: rc.cloutDelta,
        dramaDelta: rc.dramaDelta,
      })),
      unreadCount: 2,
      updatedAt: now,
    };
    nextThreads = [newDmThread, ...nextThreads.filter((t) => t.id !== dmThreadId)];

    const isHighStakesEpisode = Boolean(
      episode.isEliminationEpisode ||
        episode.isReunionEpisode ||
        episode.structureType === 'feud_expose' ||
        episode.structureType === 'bombshell_twist' ||
        episode.structureType === 'mole_alliance' ||
        episode.structureType === 'elimination_night' ||
        episode.structureType === 'reunion_finale' ||
        (branch.dramaDelta || 0) >= 20 ||
        episode.episodeInSeason === 6 ||
        episode.episodeInSeason === 10 ||
        episode.episodeInSeason === 12
    );

    incomingCall = isHighStakesEpisode
      ? createGroupVideoCallEvent({
          episode,
          branch,
          layout:
            episode.isReunionEpisode || episode.episodeInSeason === 12 || episode.id % 2 === 0
              ? '2x2'
              : '3way',
        })
      : episode.id % 2 === 0
        ? createDualCallEvent({ episode, topId: lead.id, bottomId: rival.id, branch })
        : createPlayerCallEvent({ episode, callerId: lead.id, branch });
  }

  // Stage 3: Episode Fallout — drop Mansion Tea notification banner AND high-stakes Group Video / Dual Call on milestone & finale beats
  if (stageIndex === 3) {
    banner = {
      id: `mt_banner_${eventKey}_${now}`,
      kind: 'post',
      title: `Mansion Tea • ${postAuthor.name} posted`,
      subtitle: postText.slice(0, 78) + (postText.length > 78 ? '…' : ''),
      avatarCharacterId: postAuthor.id,
      createdAt: now,
    };

    const isFinaleOrBlowup = Boolean(
      episode.isReunionEpisode ||
        episode.isEliminationEpisode ||
        episode.episodeInSeason === 12 ||
        episode.structureType === 'reunion_finale' ||
        episode.structureType === 'bombshell_twist'
    );

    if (isFinaleOrBlowup) {
      incomingCall = createGroupVideoCallEvent({ episode, branch, layout: '2x2' });
    } else if (episode.id % 2 === 1) {
      incomingCall = createDualCallEvent({ episode, topId: lead.id, bottomId: rival.id, branch });
    }
  }

  const nextState: MansionTeaState = {
    ...state,
    posts: [newPost, ...state.posts].slice(0, 35),
    threads: nextThreads.slice(0, 18),
    callHistory: incomingCall
      ? [incomingCall, ...state.callHistory].slice(0, 18)
      : state.callHistory,
    triggeredEventKeys: [...state.triggeredEventKeys, eventKey].slice(-120),
  };

  saveMansionTeaState(nextState);
  return { nextState, banner, incomingCall };
}
