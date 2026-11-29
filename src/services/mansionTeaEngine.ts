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
    (call.mode === 'group_video_call'
      ? `Hey—we just tried to pull you onto an emergency group FaceTime about "${call.topic}". Since you didn't pick up, we had to lock the next move without you. Call us back before the next scene starts!`
      : call.mode === 'dual_call'
        ? `You missed a full split-screen blowout! ${resolveCastMember(call.topCharacterId).name} and ${resolveCastMember(call.bottomCharacterId).name} went OFF on video—and somebody dropped major receipts about ${call.episodeCode}.`
        : `Hey, it's ${resolveCastMember(callerId).name}. Tried catching you live about "${call.topic}"—I had insider tea and a quick opportunity for us, so hit me back as soon as you hear this.`);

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
  const [c1, c2] = pickEpisodeCastPair(params.episode);
  const caller = resolveCastMember(params.callerId || c1);
  const rival = resolveCastMember(c2 === caller.id ? 'jayda' : c2);
  const epCode = params.episode?.code || 'LIVE';
  const epTitle = params.episode?.title || 'Mansion Showdown';
  const branchTitle = params.branch?.title || 'that last move';

  const isShady = Boolean((params.episode?.id || 1) % 3 === 0 || (params.branch?.dramaDelta || 0) >= 16);
  const cashPerk = isShady ? 4500 : 3500;

  return {
    id: `mt_pcall_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    mode: 'player_call',
    episodeCode: epCode,
    topic: params.reasonTag || `${caller.name} wants to talk about ${epTitle}`,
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
      memoryNote: `Answered ${caller.name}'s urgent call during ${epCode}`,
    },
    declineConsequence: {
      summaryLabel: `Saved face (-3 Drama, +2 Rep) · -4 Relationship with ${caller.name}`,
      dramaDelta: -3,
      reputationDelta: 2,
      characterChanges: [{ characterId: caller.id, friendshipDelta: -4, rivalryDelta: 3 }],
      missedPerkLabel: `Missed +$${cashPerk.toLocaleString()} sponsor tip & live alliance perk`,
      memoryNote: `Sent ${caller.name}'s call to voicemail during ${epCode}`,
    },
    voicemailDurationLabel: '0:31',
    voicemailTranscript: `Hey, it's ${caller.name}—I know you saw my name pop up! Look, ${rival.name} is already spinning "${branchTitle}" upstairs, AND my brand rep just offered a $${cashPerk.toLocaleString()} rush cameo spot if we moved fast. Since you sent me to voicemail I had to stall them, so check your messages before the next scene!`,
    callerId: caller.id,
    callerName: caller.name,
    callerSubtitle: `${caller.moniker} · Mobile`,
    openingLine: `Pick up! Did you see how ${rival.name} looked when you pulled "${branchTitle}"?! Plus my sponsor contact just cleared a $${cashPerk.toLocaleString()} pop-up bonus—tell me straight, are we locked in or do I need to watch my back?`,
    playerCallChoices: [
      {
        id: 'pc_ally',
        label: 'Lock in alliance + bag',
        tone: 'supportive',
        playerLine: `Relax, ${caller.name}—I’m ten toes down with you. Let ${rival.name} talk all she wants, we lock in the brand deal and run the boardroom.`,
        callerFollowUp: `Say less! Just wired your cut and locked our seats together. When we walk into the next scene, I’m backing every single play you make.`,
        friendshipDelta: 10,
        rivalryDelta: -5,
        cloutDelta: 5,
        dramaDelta: 2,
        cashDelta: 4000,
        reputationDelta: 4,
        bonusPerkLabel: 'Alliance + $4,000 Brand Cut',
        memoryNote: `Reassured ${caller.name} & locked a brand deal on a private call during ${epCode}`,
      },
      {
        id: 'pc_shady',
        label: 'Check her attitude',
        tone: 'shady',
        playerLine: `Hold up—you called MY phone panicked? Worry about your own receipts before questioning how I move.`,
        callerFollowUp: `Oh, so that’s the tone we’re taking? Fine! Keep that same energy when the cameras turn back on. *click*`,
        friendshipDelta: -7,
        rivalryDelta: 11,
        cloutDelta: 8,
        dramaDelta: 9,
        reputationDelta: -2,
        memoryNote: `Checked ${caller.name} on a heated phone call during ${epCode}`,
      },
      {
        id: 'pc_boss',
        label: 'Play chess, spill tea',
        tone: 'boss',
        playerLine: `Stay calm—${rival.name} is already slipping up in the group chat. Let her expose herself while we secure the bag.`,
        callerFollowUp: `Ooooh you’re diabolical and I LOVE it. Send me the screenshots after this—we’re about to flip the whole house.`,
        friendshipDelta: 6,
        rivalryDelta: -2,
        cloutDelta: 9,
        dramaDelta: 6,
        cashDelta: 6000,
        reputationDelta: 5,
        bonusPerkLabel: 'Insider Leverage + $6,000',
        memoryNote: `Schemed with ${caller.name} over a secret call during ${epCode}`,
      },
    ],
  };
}

export function createDualCallEvent(params: {
  episode?: EpisodeData | null;
  topId?: CharacterId;
  bottomId?: CharacterId;
  branch?: EpisodeChoiceBranch | null;
}): MansionTeaCallEvent {
  const [c1, c2] = pickEpisodeCastPair(params.episode);
  const top = resolveCastMember(params.topId || c1);
  const bottom = resolveCastMember(
    params.bottomId || (c2 === top.id ? 'jayda' : c2)
  );
  const epCode = params.episode?.code || 'LIVE';
  const epTitle = params.episode?.title || 'Mansion Fallout';
  const moveText = params.branch?.title || 'what just went down';
  const venueUrl =
    (params.episode?.venueId && VENUES[params.episode.venueId]?.backgroundUrl) ||
    VENUES[VenueId.VIP_LOUNGE]?.backgroundUrl;

  return {
    id: `mt_dcall_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    mode: 'dual_call',
    episodeCode: epCode,
    topic: `${top.name} vs. ${bottom.name} — Heated Split-Screen Call`,
    status: 'ringing',
    timestampLabel: 'LIVE NOW',
    isShadyCall: true,
    answerConsequence: {
      summaryLabel: `Live receipts (+5 Clout, +5 Drama, unlock interrupt & record)`,
      cloutDelta: 5,
      dramaDelta: 5,
      cashDelta: 2500,
      memoryNote: `Joined ${top.name} & ${bottom.name}'s heated Dual Call (${epCode})`,
    },
    declineConsequence: {
      summaryLabel: `Avoided blowout (-4 Drama, +3 Rep) · -3 Rel with ${top.name}`,
      dramaDelta: -4,
      reputationDelta: 3,
      characterChanges: [{ characterId: top.id, friendshipDelta: -3 }],
      missedPerkLabel: `Missed live viral clip & +5 Clout opportunity`,
      memoryNote: `Declined ${top.name} vs. ${bottom.name}'s chaotic Dual Call (${epCode})`,
    },
    voicemailDurationLabel: '0:42',
    voicemailTranscript: `[AUTO-VOICEMAIL RECORDING] ${top.name}: "Where the hell is she?! Pick up!" ${bottom.name}: "She declined us! Tell her after '${moveText}' she can't hide from this argument—everybody downstairs already heard the voice notes!" *line disconnects*`,
    topCharacterId: top.id,
    bottomCharacterId: bottom.id,
    venueSnapshotUrl: venueUrl,
    exchanges: [
      {
        id: 'dc_ex_1',
        speaker: 'top',
        characterId: top.id,
        text: `Don’t act brand new on FaceTime, ${bottom.name}! After "${moveText}", everybody knows you were the one leaking house business!`,
      },
      {
        id: 'dc_ex_2',
        speaker: 'bottom',
        characterId: bottom.id,
        text: `Leak WHAT?! You’re just mad the new boss isn’t taking orders from you anymore! Look at the Mansion Tea feed—you’re trending for the wrong reasons!`,
      },
      {
        id: 'dc_ex_3',
        speaker: 'top',
        characterId: top.id,
        text: `Keep my name out your mouth before I pull up to your suite and show the whole mansion those voice notes from last night!`,
      },
      {
        id: 'dc_ex_4',
        speaker: 'bottom',
        characterId: bottom.id,
        text: `Pull up then!! Wait—why does it say a third line just connected to this call?! Who’s listening in right now?!`,
      },
    ],
    interruptChoices: [
      {
        id: 'dci_top',
        label: `Back ${top.name}`,
        tone: 'back_top',
        playerLine: `It’s me on the line—and ${top.name} isn’t lying, ${bottom.name}. Drop the act before the whole house sees the receipts.`,
        topReaction: `THANK YOU!! See?! Even on three-way everybody sees through your fake smile!`,
        bottomReaction: `Oh so y’all teamed up to ambush me on video?! Bet—neither one of you is safe next scene!`,
        topFriendshipDelta: 12,
        topRivalryDelta: -6,
        bottomFriendshipDelta: -9,
        bottomRivalryDelta: 13,
        cloutDelta: 8,
        dramaDelta: 10,
        cashDelta: 3500,
        reputationDelta: 2,
        memoryNote: `Jumped into ${top.name} & ${bottom.name}'s Dual Call to back ${top.name} (${epCode})`,
      },
      {
        id: 'dci_bottom',
        label: `Back ${bottom.name}`,
        tone: 'back_bottom',
        playerLine: `Hold everything—${top.name}, you’re projecting! ${bottom.name} didn’t fold, you just lost control of the narrative.`,
        topReaction: `Excuse me?! You jumped on MY call to defend her?! We are DONE talking!`,
        bottomReaction: `Period!! Appreciate you stepping in with the facts—we’re running this mansion together now!`,
        topFriendshipDelta: -9,
        topRivalryDelta: 13,
        bottomFriendshipDelta: 12,
        bottomRivalryDelta: -6,
        cloutDelta: 8,
        dramaDelta: 10,
        cashDelta: 3500,
        reputationDelta: 2,
        memoryNote: `Jumped into ${top.name} & ${bottom.name}'s Dual Call to back ${bottom.name} (${epCode})`,
      },
      {
        id: 'dci_stir',
        label: 'Expose BOTH of them',
        tone: 'stir_both',
        playerLine: `Y’all sound loud on video, but I heard BOTH of you plotting in ${epTitle}. Keep talking—the Mansion Tea feed is going to love this.`,
        topReaction: `WAIT A SECOND—are you screen-recording us right now?!`,
        bottomReaction: `You are messy as hell!! Hang up before we go viral!!`,
        topFriendshipDelta: -4,
        topRivalryDelta: 8,
        bottomFriendshipDelta: -4,
        bottomRivalryDelta: 8,
        cloutDelta: 13,
        dramaDelta: 14,
        cashDelta: 6500,
        reputationDelta: 3,
        memoryNote: `Hijacked ${top.name} & ${bottom.name}'s Dual Call and put both on blast (${epCode})`,
      },
    ],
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

  const allParticipants: GroupVideoParticipant[] = [
    {
      characterId: p1.id,
      name: p1.name,
      roomLabel: roomPool[0].label,
      roomBgUrl: VENUES[roomPool[0].venueId]?.backgroundUrl,
      initialEmotion: 'angry',
    },
    {
      characterId: p2.id,
      name: p2.name,
      roomLabel: roomPool[1].label,
      roomBgUrl: VENUES[roomPool[1].venueId]?.backgroundUrl,
      initialEmotion: 'shocked',
    },
    {
      characterId: p3.id,
      name: p3.name,
      roomLabel: roomPool[2].label,
      roomBgUrl: VENUES[roomPool[2].venueId]?.backgroundUrl,
      initialEmotion: 'scheming',
    },
    ...(layout === '2x2'
      ? [
          {
            characterId: p4.id,
            name: p4.name,
            roomLabel: roomPool[3].label,
            roomBgUrl: VENUES[roomPool[3].venueId]?.backgroundUrl,
            initialEmotion: 'confident' as EmotionState,
          },
        ]
      : []),
  ];

  const groupCallTag = isFinaleOrTwist
    ? 'EMERGENCY FINALE FACETIME'
    : ep?.structureType === 'mole_alliance'
      ? 'SECRET ALLIANCE VIDEO CALL'
      : 'EMERGENCY CAST BLOWUP CALL';

  const groupExchanges: GroupVideoExchange[] = [
    {
      id: 'gv_ex_1',
      speakerId: p1.id,
      emotion: 'angry',
      text: `Everybody turn your cameras ON right now!! After "${moveText}" in ${epTitle}, half this mansion is lying straight through their teeth!`,
    },
    {
      id: 'gv_ex_2',
      speakerId: p2.id,
      emotion: 'shocked',
      text: `Wait—why are you yelling at ME on group FaceTime, ${p1.name}?! ${p3.name} is the one who forwarded the boardroom budget screenshots ten minutes ago!`,
    },
    {
      id: 'gv_ex_3',
      speakerId: p3.id,
      emotion: 'scheming',
      text: `Correction: I forwarded the TRUTH so nobody gets blindsided before the vote! And look who finally picked up—what's your play, boss?`,
    },
    ...(layout === '2x2'
      ? [
          {
            id: 'gv_ex_4',
            speakerId: p4.id,
            emotion: 'confident' as EmotionState,
            text: `All eyes are on you now. Back one side, flip the whole alliance, or collect the $10,000 syndicate buyout—either way, the whole house changes tonight!`,
          },
        ]
      : []),
  ];

  return {
    id: `mt_gvid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    mode: 'group_video_call',
    episodeCode: epCode,
    topic: `${epTitle} · ${layout === '2x2' ? '4-Way' : '3-Way'} Group FaceTime`,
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
      memoryNote: `Joined emergency ${layout === '2x2' ? '4-way' : '3-way'} Group FaceTime during ${epCode}`,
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
    voicemailDurationLabel: '0:54',
    voicemailTranscript: `[GROUP FACETIME VOICEMAIL · ${allParticipants.map((p) => p.name).join(', ')}] ${p1.name}: "She really sent all of us straight to voicemail?!" ${p3.name}: "Listen, since you skipped the emergency call on '${epTitle}', ${p2.name} and I already started cutting our own deal before the next scene—call us back ASAP if you still want your seat at the table!"`,
    groupChoices: [
      {
        id: 'gvc_alliance',
        label: `Unite ${p1.name} & ${p3.name} (Power Alliance)`,
        tone: 'alliance',
        playerLine: `Everybody breathe—we stop fighting each other on FaceTime and lock a united vote right now. Stay loyal to me and everybody eats.`,
        reactions: [
          {
            speakerId: p1.id,
            emotion: 'confident',
            text: `NOW THAT'S LEADERSHIP!! Lock the pact—nobody in this mansion touches our circle!`,
          },
          {
            speakerId: p3.id,
            emotion: 'amused',
            text: `Smartest move all night. Sending the finalized numbers to your phone right now.`,
          },
        ],
        characterChanges: [
          { characterId: p1.id, friendshipDelta: 10, rivalryDelta: -5 },
          { characterId: p3.id, friendshipDelta: 9, rivalryDelta: -4 },
          { characterId: p2.id, friendshipDelta: -4, rivalryDelta: 6 },
        ],
        cloutDelta: 8,
        dramaDelta: 4,
        cashDelta: 7500,
        reputationDelta: 6,
        memoryNote: `Forged a powerhouse Group FaceTime alliance with ${p1.name} & ${p3.name} (${epCode})`,
      },
      {
        id: 'gvc_expose',
        label: `Expose the Secret Mole Live on Video`,
        tone: 'expose',
        playerLine: `Cute speeches—except I have the timestamp showing who ACTUALLY leaked the ledger. Pull your receipts up on screen right now!`,
        reactions: [
          {
            speakerId: p2.id,
            emotion: 'shocked',
            text: `WAIT A MINUTE—MY JAW JUST HIT THE FLOOR!! SHE BROUGHT ACTUAL RECEIPTS TO FACETIME!!`,
          },
          {
            speakerId: p3.id,
            emotion: 'angry',
            text: `YOU SET THIS WHOLE CALL UP TO AMBUSH ME?! WATCH HOW FAST THIS BLOWS UP NEXT SCENE!!`,
          },
        ],
        characterChanges: [
          { characterId: p2.id, friendshipDelta: 11, rivalryDelta: -5 },
          { characterId: p3.id, friendshipDelta: -9, rivalryDelta: 14 },
          { characterId: p1.id, friendshipDelta: 6 },
        ],
        cloutDelta: 14,
        dramaDelta: 14,
        cashDelta: 5000,
        reputationDelta: 5,
        memoryNote: `Exposed the mole live on Group FaceTime during ${epCode}`,
      },
      {
        id: 'gvc_boss_deal',
        label: `Cut the $10,000 Executive Deal & Take Over`,
        tone: 'boss_deal',
        playerLine: `Keep arguing for free if you want—I just closed the $10,000 sponsor override while you were yelling. Fall in line or get cut from the finale.`,
        reactions: [
          {
            speakerId: p1.id,
            emotion: 'shocked',
            text: `Ten grand cleared mid-call?! Okay, alright—you win the boardroom tonight!`,
          },
          {
            speakerId: p2.id,
            emotion: 'laughing',
            text: `Cold-blooded CEO behavior!! Put my name on that contract before you hang up!`,
          },
        ],
        characterChanges: [
          { characterId: p1.id, friendshipDelta: 5 },
          { characterId: p2.id, friendshipDelta: 6 },
          { characterId: p3.id, friendshipDelta: 4, rivalryDelta: 3 },
        ],
        cloutDelta: 11,
        dramaDelta: 7,
        cashDelta: 10000,
        reputationDelta: 8,
        memoryNote: `Dominated Group FaceTime and closed a $10,000 executive override (${epCode})`,
      },
    ],
  };
}

export function buildExposedTeaPostFromDualCall(call: MansionTeaCallEvent): MansionTeaPost {
  const top = resolveCastMember(call.topCharacterId);
  const bottom = resolveCastMember(call.bottomCharacterId);

  return {
    id: `mt_exposed_${Date.now()}`,
    authorId: top.id,
    authorName: 'Mansion Tea Alerts ☕',
    authorHandle: '@MansionTeaOfficial',
    timestampLabel: 'JUST DROPPED',
    episodeCode: call.episodeCode,
    category: 'exposed_tea',
    text: `🚨 LEAKED DUAL CALL AUDIO: ${top.name} & ${bottom.name} just went ALL THE WAY OFF on split-screen FaceTime—and somebody recorded every second! “Pull up to your suite!” 😱🔥 #BaddiesToBoardrooms #Receipts`,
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
        text: 'WHO LEAKED THIS?! Take it down RIGHT NOW!! 🤬',
        timestampLabel: 'Just now',
      },
      {
        id: `mt_exp_c2_${Date.now()}`,
        authorId: bottom.id,
        authorName: bottom.name,
        text: 'Oh somebody in this mansion is playing dirty… I’m finding out who recorded that call!',
        timestampLabel: 'Just now',
      },
    ],
    quickReplies: [
      {
        id: `qr_exp_sup_${Date.now()}`,
        tone: 'supportive',
        label: 'Play Innocent',
        replyText: 'OMG who would record a private call?! Couldn’t be me 😇☕',
        characterReaction: 'Girl please, you were literally smiling when our phones rang!',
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
        characterReaction: 'THE AUDACITY!! You just started a full-blown mansion war!',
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
        characterReaction: 'THERE’S A PART TWO?! Everybody get to the foyer NOW!',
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

  const postText =
    stageIndex === 1
      ? `Did y’all just witness "${branch.title}" in ${episode.title}?! Some people came to make friends, others came to shake the whole table. 👀🔥`
      : stageIndex === 2
        ? `RUMOR ALERT: Word around the mansion is "${branch.memorySummary}" — and ${reactor.name} is NOT letting that slide tonight. 🍿☕`
        : `EPISODE WRAP TEA (${episode.code}): "${branch.title}" just shifted every alliance in the house! Drop your honest take before the next episode starts. 👑💬`;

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
        text:
          stageIndex === 2
            ? `Say my name louder next time! I’m right down the hall.`
            : `The cameras caught EVERY angle of that move 😭🔥`,
        timestampLabel: 'Just now',
      },
    ],
    quickReplies: [
      {
        id: `qr_${eventKey}_sup`,
        tone: 'supportive',
        label: 'Supportive',
        replyText: `Standing 100% behind that energy, ${postAuthor.name}! Real bosses move bold.`,
        characterReaction: `Period! Glad somebody in this mansion actually gets it.`,
        friendshipDelta: 8,
        rivalryDelta: -4,
        cloutDelta: 4,
        dramaDelta: 2,
      },
      {
        id: `qr_${eventKey}_shady`,
        tone: 'shady',
        label: 'Shady',
        replyText: `Posting essays on Mansion Tea won’t change who won that scene, ${postAuthor.name} 💅`,
        characterReaction: `Oh you feeling brave in the comments?! Keep that energy in person!`,
        friendshipDelta: -6,
        rivalryDelta: 9,
        cloutDelta: 6,
        dramaDelta: 8,
      },
      {
        id: `qr_${eventKey}_stir`,
        tone: 'stir_pot',
        label: 'Stir the Pot',
        replyText: `Funny how ${reactor.name} was literally just telling everybody the opposite story ☕👀`,
        characterReaction: `HOLD ON—${reactor.name} said WHAT?! I’m calling a house meeting right now!`,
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

  // Stage 1: Trigger live Mansion Group Chat incoming text thread + top-screen banner!
  if (stageIndex === 1) {
    const groupThreadId = `mt_group_${episode.id}`;
    const newGroupThread: MansionTeaTextThread = {
      id: groupThreadId,
      title: `Mansion Group Chat · ${episode.code}`,
      isGroup: true,
      participantIds: [lead.id, rival.id, third.id],
      episodeCode: episode.code,
      messages: [
        {
          id: `mt_g_${eventKey}_1`,
          senderId: third.id,
          senderName: third.name,
          text: `WAIT A MINUTE!! Did everybody just see "${branch.title}" go down?!`,
          timestampLabel: 'Just now',
        },
      ],
      pendingIncomingQueue: [
        {
          id: `mt_g_${eventKey}_2`,
          senderId: rival.id,
          senderName: rival.name,
          text: `I’m not even surprised. Somebody’s trying way too hard to run ${episode.title}.`,
          timestampLabel: 'Just now',
        },
        {
          id: `mt_g_${eventKey}_3`,
          senderId: lead.id,
          senderName: lead.name,
          text: `Check the scoreboard before talking, ${rival.name}. Everybody knows who really had the room shook.`,
          timestampLabel: 'Just now',
        },
      ],
      replyChoices: [
        {
          id: `tc_${eventKey}_a`,
          label: `Defend ${lead.name}`,
          tone: 'loyal',
          text: `${lead.name} is speaking facts—stop hating on boss moves.`,
          nextSceneImpactLabel: `${lead.name} backs you up in the next scene`,
          followUpMessages: [
            {
              senderId: lead.id,
              text: `See? That’s why you stay in the VIP circle. Let’s finish this strong.`,
            },
            {
              senderId: rival.id,
              text: `Keep co-signing her. You’re both about to learn the hard way.`,
            },
          ],
          targetCharacterId: lead.id,
          friendshipDelta: 10,
          rivalryDelta: -5,
          cloutDelta: 5,
          dramaDelta: 5,
        },
        {
          id: `tc_${eventKey}_b`,
          label: `Roast ${rival.name}`,
          tone: 'shady',
          text: `${rival.name}, you’ve been pressed since scene one 😂 worry about your own crown!`,
          nextSceneImpactLabel: `${rival.name} comes gunning for you next scene`,
          followUpMessages: [
            {
              senderId: third.id,
              text: `NOT THE CROWN CHECK 💀🔥 screenshotted!!`,
            },
            {
              senderId: rival.id,
              text: `Keep typing! I’m walking straight over to you next scene!`,
            },
          ],
          targetCharacterId: rival.id,
          friendshipDelta: -7,
          rivalryDelta: 12,
          cloutDelta: 9,
          dramaDelta: 10,
        },
        {
          id: `tc_${eventKey}_c`,
          label: 'Play it cool',
          tone: 'boss',
          text: 'Keep the noise in the chat—I let my next move do the talking.',
          nextSceneImpactLabel: 'House respects your unbothered executive aura',
          followUpMessages: [
            {
              senderId: third.id,
              text: 'Cold!! Okay CEO energy, I see you 👑',
            },
          ],
          targetCharacterId: third.id,
          friendshipDelta: 6,
          rivalryDelta: -2,
          cloutDelta: 7,
          dramaDelta: 2,
        },
      ],
      unreadCount: 3,
      updatedAt: now,
    };

    nextThreads = [newGroupThread, ...nextThreads.filter((t) => t.id !== groupThreadId)];
    banner = {
      id: `mt_banner_${eventKey}_${now}`,
      kind: 'text',
      title: 'Mansion Group Chat • 3 new messages',
      subtitle: `${third.name}: WAIT A MINUTE!! Did everybody just see "${branch.title}"?!`,
      avatarCharacterId: third.id,
      threadId: groupThreadId,
      createdAt: now,
    };
  }

  // Stage 2: Trigger 1-on-1 DM thread + live Incoming Call (Player Call on odd episodes, Split-Screen Dual Call on even episodes!)
  if (stageIndex === 2) {
    const dmThreadId = `mt_dm_${rival.id}_${episode.id}`;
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
          text: `Hey—don’t show this to ${lead.name}, okay?`,
          timestampLabel: 'Just now',
        },
      ],
      pendingIncomingQueue: [
        {
          id: `mt_dm_${eventKey}_2`,
          senderId: rival.id,
          senderName: rival.name,
          text: `After "${branch.title}", I know you’re smarter than everyone else here. Flip the final vote with me and we split the spotlight.`,
          timestampLabel: 'Just now',
        },
      ],
      replyChoices: [
        {
          id: `tc_dm_${eventKey}_deal`,
          label: 'Take secret deal',
          tone: 'boss',
          text: 'You’ve got my attention. Keep it quiet and let’s blindside the room.',
          nextSceneImpactLabel: `${rival.name} secretly aligns with you next scene`,
          followUpMessages: [
            {
              senderId: rival.id,
              text: 'Deal sealed. Delete this thread before anyone peeks at your screen 🤫',
            },
          ],
          targetCharacterId: rival.id,
          friendshipDelta: 11,
          rivalryDelta: -6,
          cloutDelta: 7,
          dramaDelta: 8,
        },
        {
          id: `tc_dm_${eventKey}_expose`,
          label: 'Threaten to expose DM',
          tone: 'shady',
          text: 'Bold of you to put a secret plot in writing. Imagine if I forward this to Mansion Tea…',
          nextSceneImpactLabel: `${rival.name} panics and watches every word around you`,
          followUpMessages: [
            {
              senderId: rival.id,
              text: 'Don’t you DARE screenshot that!! You play way too ruthless!',
            },
          ],
          targetCharacterId: rival.id,
          friendshipDelta: -6,
          rivalryDelta: 10,
          cloutDelta: 10,
          dramaDelta: 10,
        },
      ],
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
