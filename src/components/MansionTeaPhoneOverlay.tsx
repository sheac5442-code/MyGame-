import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Flame,
  Heart,
  MessageCircle,
  Mic,
  MicOff,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  Radio,
  Repeat2,
  Send,
  Shield,
  Signal,
  Smartphone,
  Sparkles,
  Users,
  Video,
  VideoOff,
  Voicemail,
  Wifi,
  X,
} from 'lucide-react';
import { CAST_ROSTER } from '../data/charactersAndVoices';
import {
  buildExposedTeaPostFromDualCall,
  buildVoicemailFromCall,
  CallStatConsequence,
  createDualCallEvent,
  createGroupVideoCallEvent,
  createPlayerCallEvent,
  DualCallInterruptChoice,
  GroupVideoCallChoice,
  MansionTeaBanner,
  MansionTeaCallEvent,
  MansionTeaImpactPayload,
  MansionTeaPost,
  MansionTeaQuickReply,
  MansionTeaState,
  MansionTeaTab,
  MansionTeaTextChoice,
  MansionTeaTextThread,
  MansionTeaVoicemail,
  PlayerCallChoice,
  saveMansionTeaState,
} from '../services/mansionTeaEngine';
import { soundEngine } from '../services/soundEngine';
import { CharacterId, CharacterRelationshipState, EmotionState, EpisodeData } from '../types/game';
import { computeNextHumanCharDelayMs, CurseStyledText } from './AnimatedDialogueText';
import { CastPortraitImg } from './CastPortraitImg';

interface MansionTeaPhoneOverlayProps {
  isOpen: boolean;
  initialTab: MansionTeaTab;
  initialThreadId?: string | null;
  state: MansionTeaState;
  setState: React.Dispatch<React.SetStateAction<MansionTeaState>>;
  activeBanner: MansionTeaBanner | null;
  onDismissBanner: () => void;
  onOpenFromBanner: (tab: MansionTeaTab, threadId?: string) => void;
  activeCall: MansionTeaCallEvent | null;
  onUpdateActiveCall: (nextCall: MansionTeaCallEvent | null) => void;
  onStartCall: (call: MansionTeaCallEvent) => void;
  onClose: () => void;
  onApplyImpact: (impact: MansionTeaImpactPayload) => void;
  relationships: Record<string, CharacterRelationshipState>;
  activeSeason: number;
  currentEpisode?: EpisodeData | null;
}

function formatCallDuration(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function computeCallPostTypeReadingPauseMs(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 3000;
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  // Mandatory 3.0s floor after typing finishes, scaled dynamically (~0.35s per word)
  return Math.max(3000, Math.round(wordCount * 350));
}

function resolveName(cid?: string): string {
  if (!cid) return 'Castmate';
  return CAST_ROSTER[cid.toLowerCase()]?.name || cid;
}

interface FloatingCallStatBadge {
  id: string;
  label: string;
  tone: 'positive' | 'negative' | 'drama' | 'cash';
}

interface CallSessionStatTotals {
  cloutDelta: number;
  cashDelta: number;
  dramaDelta: number;
  reputationDelta: number;
  relationships: Record<string, number>;
}

function createEmptyCallTotals(): CallSessionStatTotals {
  return {
    cloutDelta: 0,
    cashDelta: 0,
    dramaDelta: 0,
    reputationDelta: 0,
    relationships: {},
  };
}

function formatCashDelta(delta: number): string {
  const abs = Math.abs(Math.round(delta)).toLocaleString();
  return delta >= 0 ? `+$${abs} Cash` : `-$${abs} Cash`;
}

function buildBadgesFromDeltas(totals: {
  cloutDelta?: number;
  cashDelta?: number;
  dramaDelta?: number;
  reputationDelta?: number;
  characterChanges?: Array<{ characterId: CharacterId; friendshipDelta?: number; rivalryDelta?: number }>;
  relationships?: Record<string, number>;
  savedFace?: boolean;
}): FloatingCallStatBadge[] {
  const badges: FloatingCallStatBadge[] = [];
  const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  if (totals.cashDelta && totals.cashDelta !== 0) {
    badges.push({
      id: `cash_${stamp}`,
      label: formatCashDelta(totals.cashDelta),
      tone: totals.cashDelta > 0 ? 'cash' : 'negative',
    });
  }
  if (totals.cloutDelta && totals.cloutDelta !== 0) {
    badges.push({
      id: `clout_${stamp}`,
      label: `${totals.cloutDelta > 0 ? '+' : ''}${totals.cloutDelta} Clout`,
      tone: totals.cloutDelta > 0 ? 'positive' : 'negative',
    });
  }
  if (totals.reputationDelta && totals.reputationDelta !== 0) {
    badges.push({
      id: `rep_${stamp}`,
      label: `${totals.reputationDelta > 0 ? '+' : ''}${totals.reputationDelta} Reputation`,
      tone: totals.reputationDelta > 0 ? 'positive' : 'negative',
    });
  }
  if (totals.dramaDelta && totals.dramaDelta !== 0) {
    badges.push({
      id: `drama_${stamp}`,
      label:
        totals.dramaDelta < 0 && totals.savedFace
          ? `${totals.dramaDelta} Drama (Saved Face)`
          : `${totals.dramaDelta > 0 ? '+' : ''}${totals.dramaDelta} Drama`,
      tone: totals.dramaDelta > 0 ? 'drama' : 'positive',
    });
  }

  const relEntries: Array<[string, number]> = [];
  if (totals.relationships) {
    for (const [cid, val] of Object.entries(totals.relationships)) {
      if (val !== 0) relEntries.push([cid, val]);
    }
  } else if (totals.characterChanges) {
    for (const ch of totals.characterChanges) {
      if (ch.friendshipDelta && ch.friendshipDelta !== 0) {
        relEntries.push([ch.characterId, ch.friendshipDelta]);
      }
    }
  }

  relEntries.slice(0, 2).forEach(([cid, delta], idx) => {
    badges.push({
      id: `rel_${cid}_${idx}_${stamp}`,
      label: `${delta > 0 ? '+' : ''}${delta} Relationship with ${resolveName(cid)}`,
      tone: delta > 0 ? 'positive' : 'negative',
    });
  });

  return badges;
}

function summarizeConsequenceInline(consequence?: CallStatConsequence): string {
  if (!consequence) return '';
  const parts: string[] = [];
  if (consequence.cashDelta) parts.push(formatCashDelta(consequence.cashDelta));
  if (consequence.cloutDelta) {
    parts.push(`${consequence.cloutDelta > 0 ? '+' : ''}${consequence.cloutDelta} Clout`);
  }
  if (consequence.reputationDelta) {
    parts.push(`${consequence.reputationDelta > 0 ? '+' : ''}${consequence.reputationDelta} Rep`);
  }
  if (consequence.dramaDelta) {
    parts.push(`${consequence.dramaDelta > 0 ? '+' : ''}${consequence.dramaDelta} Drama`);
  }
  const firstRel = consequence.characterChanges?.find((c) => (c.friendshipDelta || 0) !== 0);
  if (firstRel && firstRel.friendshipDelta) {
    parts.push(
      `${firstRel.friendshipDelta > 0 ? '+' : ''}${firstRel.friendshipDelta} ${resolveName(firstRel.characterId)}`
    );
  }
  return parts.join(' · ');
}

const EMOTION_EXPRESSION_META: Record<
  EmotionState,
  { label: string; badgeClass: string; portraitMotion: string }
> = {
  confident: {
    label: 'Boss Energy',
    badgeClass: 'bg-amber-500/85 text-[#120b1c] border-amber-200/70',
    portraitMotion: 'scale-[1.05] brightness-105',
  },
  angry: {
    label: 'Heated',
    badgeClass: 'bg-rose-600/90 text-white border-rose-300/70',
    portraitMotion: 'scale-[1.1] -translate-y-1 contrast-110 saturate-125',
  },
  shocked: {
    label: 'Gagged',
    badgeClass: 'bg-fuchsia-600/90 text-white border-pink-200/70',
    portraitMotion: 'scale-[1.09] brightness-110',
  },
  scheming: {
    label: 'Plotting',
    badgeClass: 'bg-purple-600/90 text-white border-purple-200/70',
    portraitMotion: 'scale-[1.06] contrast-105',
  },
  suspicious: {
    label: 'Side-Eye',
    badgeClass: 'bg-indigo-600/90 text-white border-indigo-200/70',
    portraitMotion: 'scale-[1.04] -rotate-[1deg]',
  },
  laughing: {
    label: 'Roasting',
    badgeClass: 'bg-emerald-500/90 text-[#0c1a14] border-emerald-200/70',
    portraitMotion: 'scale-[1.07] rotate-[1deg] brightness-105',
  },
  amused: {
    label: 'Smirking',
    badgeClass: 'bg-pink-500/85 text-white border-pink-200/70',
    portraitMotion: 'scale-[1.04]',
  },
};

export const MansionTeaPhoneOverlay: React.FC<MansionTeaPhoneOverlayProps> = ({
  isOpen,
  initialTab,
  initialThreadId,
  state,
  setState,
  activeBanner,
  onDismissBanner,
  onOpenFromBanner,
  activeCall,
  onUpdateActiveCall,
  onStartCall,
  onClose,
  onApplyImpact,
  relationships,
  activeSeason,
  currentEpisode,
}) => {
  const [activeTab, setActiveTab] = useState<MansionTeaTab>(initialTab);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(initialThreadId || null);
  const [expandedPostComments, setExpandedPostComments] = useState<Record<string, boolean>>({});
  const [expandedVoicemailId, setExpandedVoicemailId] = useState<string | null>(null);
  const [typingSenderName, setTypingSenderName] = useState<string | null>(null);
  const [impactToast, setImpactToast] = useState<string | null>(null);
  const [floatingStatBadges, setFloatingStatBadges] = useState<FloatingCallStatBadge[]>([]);

  // Live Call Overlay Local States
  const [callSeconds, setCallSeconds] = useState<number>(0);
  const [dualExchangeIndex, setDualExchangeIndex] = useState<number>(0);
  const [showDualInterruptMenu, setShowDualInterruptMenu] = useState<boolean>(false);
  const [playerCallTypedChars, setPlayerCallTypedChars] = useState<number>(0);
  const [playerCallCompletedKey, setPlayerCallCompletedKey] = useState<string>('');
  const [dualTypedChars, setDualTypedChars] = useState<number>(0);
  const [dualCompletedKey, setDualCompletedKey] = useState<string>('');
  const [groupExchangeIndex, setGroupExchangeIndex] = useState<number>(0);
  const [groupTypedChars, setGroupTypedChars] = useState<number>(0);
  const [groupCompletedKey, setGroupCompletedKey] = useState<string>('');
  const [groupMicMuted, setGroupMicMuted] = useState<boolean>(false);
  const [groupCamOff, setGroupCamOff] = useState<boolean>(false);

  const toastTimerRef = useRef<number | null>(null);
  const floatingBadgeTimerRef = useRef<number | null>(null);
  const callSessionTotalsRef = useRef<CallSessionStatTotals>(createEmptyCallTotals());
  const threadScrollRef = useRef<HTMLDivElement | null>(null);
  const playerCallTypeTimerRef = useRef<number | null>(null);
  const dualTypeTimerRef = useRef<number | null>(null);
  const dualAutoAdvanceTimerRef = useRef<number | null>(null);
  const groupTypeTimerRef = useRef<number | null>(null);
  const groupAutoAdvanceTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setImpactToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setImpactToast(null);
      toastTimerRef.current = null;
    }, 3200);
  };

  const pushFloatingStatBadges = (badges: FloatingCallStatBadge[]) => {
    if (badges.length === 0) return;
    setFloatingStatBadges(badges);
    if (floatingBadgeTimerRef.current !== null) {
      window.clearTimeout(floatingBadgeTimerRef.current);
    }
    floatingBadgeTimerRef.current = window.setTimeout(() => {
      setFloatingStatBadges([]);
      floatingBadgeTimerRef.current = null;
    }, 4300);
  };

  const accumulateCallTotals = (delta: {
    cloutDelta?: number;
    cashDelta?: number;
    dramaDelta?: number;
    reputationDelta?: number;
    characterChanges?: Array<{ characterId: CharacterId; friendshipDelta?: number }>;
  }) => {
    const acc = callSessionTotalsRef.current;
    acc.cloutDelta += delta.cloutDelta || 0;
    acc.cashDelta += delta.cashDelta || 0;
    acc.dramaDelta += delta.dramaDelta || 0;
    acc.reputationDelta += delta.reputationDelta || 0;
    if (delta.characterChanges) {
      for (const ch of delta.characterChanges) {
        if (ch.friendshipDelta) {
          acc.relationships[ch.characterId] =
            (acc.relationships[ch.characterId] || 0) + ch.friendshipDelta;
        }
      }
    }
  };

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      if (initialThreadId) {
        setSelectedThreadId(initialThreadId);
      }
      // Mark feed posts as read when viewing Tea Feed
      if (initialTab === 'feed') {
        setState((prev) => {
          if (!prev.posts.some((p) => p.unread)) return prev;
          const next = {
            ...prev,
            posts: prev.posts.map((p) => (p.unread ? { ...p, unread: false } : p)),
          };
          saveMansionTeaState(next);
          return next;
        });
      }
    }
  }, [isOpen, initialTab, initialThreadId, setState]);

  // Mark feed posts read when switching to Feed tab
  useEffect(() => {
    if (!isOpen || activeTab !== 'feed') return;
    setState((prev) => {
      if (!prev.posts.some((p) => p.unread)) return prev;
      const next = {
        ...prev,
        posts: prev.posts.map((p) => (p.unread ? { ...p, unread: false } : p)),
      };
      saveMansionTeaState(next);
      return next;
    });
  }, [isOpen, activeTab, setState]);

  // Auto-dismiss floating banner after 8 seconds
  useEffect(() => {
    if (!activeBanner) return undefined;
    const t = window.setTimeout(() => {
      onDismissBanner();
    }, 8000);
    return () => window.clearTimeout(t);
  }, [activeBanner, onDismissBanner]);

  // Animate realistic "Character is typing..." bubbles before dropping queued text messages
  const selectedThread: MansionTeaTextThread | null = useMemo(
    () => state.threads.find((t) => t.id === selectedThreadId) || null,
    [state.threads, selectedThreadId]
  );

  useEffect(() => {
    if (!isOpen || activeTab !== 'texts' || !selectedThread) {
      setTypingSenderName(null);
      return undefined;
    }

    // Clear unread count for this opened thread
    if (selectedThread.unreadCount > 0) {
      setState((prev) => {
        const next = {
          ...prev,
          threads: prev.threads.map((t) =>
            t.id === selectedThread.id ? { ...t, unreadCount: 0 } : t
          ),
        };
        saveMansionTeaState(next);
        return next;
      });
    }

    if (selectedThread.pendingIncomingQueue.length === 0) {
      setTypingSenderName(null);
      return undefined;
    }

    const nextQueued = selectedThread.pendingIncomingQueue[0];
    setTypingSenderName(nextQueued.senderName);

    const dropTimer = window.setTimeout(() => {
      soundEngine.playTextNotification(0.85);
      setState((prev) => {
        const next = {
          ...prev,
          threads: prev.threads.map((t) => {
            if (t.id !== selectedThread.id || t.pendingIncomingQueue.length === 0) return t;
            const [first, ...rest] = t.pendingIncomingQueue;
            return {
              ...t,
              messages: [...t.messages, first],
              pendingIncomingQueue: rest,
              unreadCount: 0,
              updatedAt: Date.now(),
            };
          }),
        };
        saveMansionTeaState(next);
        return next;
      });
      setTypingSenderName(null);
    }, 950);

    return () => window.clearTimeout(dropTimer);
  }, [isOpen, activeTab, selectedThread, setState]);

  // Auto-scroll open text thread to bottom when new messages or typing bubble appear
  useEffect(() => {
    if (threadScrollRef.current) {
      threadScrollRef.current.scrollTop = threadScrollRef.current.scrollHeight;
    }
  }, [selectedThread?.messages.length, typingSenderName]);

  // Ringing loop SFX for incoming call
  useEffect(() => {
    if (!activeCall || activeCall.status !== 'ringing') return undefined;
    soundEngine.playIncomingCallRingtone(0.95);
    soundEngine.playPhoneVibrate(0.8);
    const ringInterval = window.setInterval(() => {
      soundEngine.playIncomingCallRingtone(0.9);
      soundEngine.playPhoneVibrate(0.65);
    }, 2600);
    return () => window.clearInterval(ringInterval);
  }, [activeCall?.id, activeCall?.status]);

  // Reset local call trackers when call changes
  useEffect(() => {
    setCallSeconds(0);
    setDualExchangeIndex(0);
    setShowDualInterruptMenu(false);
    setPlayerCallTypedChars(0);
    setPlayerCallCompletedKey('');
    setDualTypedChars(0);
    setDualCompletedKey('');
    setGroupExchangeIndex(0);
    setGroupTypedChars(0);
    setGroupCompletedKey('');
    setGroupMicMuted(false);
    setGroupCamOff(false);
    callSessionTotalsRef.current = createEmptyCallTotals();
  }, [activeCall?.id]);

  // Call duration timer while active
  useEffect(() => {
    if (!activeCall || activeCall.status !== 'active') return undefined;
    const timer = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeCall?.id, activeCall?.status]);

  // Typewriter for active Player Call dialogue (comfortable 55-65ms/char human cadence)
  const activePlayerCallText = useMemo(() => {
    if (!activeCall || activeCall.mode !== 'player_call') return '';
    if (activeCall.selectedPlayerChoiceId && activeCall.playerCallChoices) {
      const chosen = activeCall.playerCallChoices.find(
        (c) => c.id === activeCall.selectedPlayerChoiceId
      );
      if (chosen) return chosen.callerFollowUp;
    }
    return activeCall.openingLine || '';
  }, [activeCall]);

  const playerCallLineKey = `${activeCall?.id || ''}:${activePlayerCallText}`;
  const isPlayerCallLineComplete =
    !activePlayerCallText ||
    (playerCallCompletedKey === playerCallLineKey &&
      playerCallTypedChars >= activePlayerCallText.length);

  useEffect(() => {
    if (playerCallTypeTimerRef.current !== null) {
      window.clearTimeout(playerCallTypeTimerRef.current);
      playerCallTypeTimerRef.current = null;
    }
    if (!activeCall || activeCall.mode !== 'player_call' || activeCall.status !== 'active') {
      return undefined;
    }
    const full = activePlayerCallText;
    if (!full) {
      setPlayerCallTypedChars(0);
      setPlayerCallCompletedKey(playerCallLineKey);
      return undefined;
    }

    let cancelled = false;
    let typed = 1;
    setPlayerCallTypedChars(1);
    setPlayerCallCompletedKey(full.length <= 1 ? playerCallLineKey : '');

    if (full.length <= 1) {
      return undefined;
    }

    const scheduleNext = () => {
      const delayMs = computeNextHumanCharDelayMs(full, typed - 1);
      playerCallTypeTimerRef.current = window.setTimeout(() => {
        if (cancelled) return;
        typed += 1;
        setPlayerCallTypedChars(typed);
        if (typed < full.length) {
          scheduleNext();
        } else {
          playerCallTypeTimerRef.current = null;
          setPlayerCallCompletedKey(playerCallLineKey);
        }
      }, delayMs);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      if (playerCallTypeTimerRef.current !== null) {
        window.clearTimeout(playerCallTypeTimerRef.current);
        playerCallTypeTimerRef.current = null;
      }
    };
  }, [activeCall?.id, activeCall?.status, activeCall?.mode, activePlayerCallText, playerCallLineKey]);

  const handleTapPlayerCallDialogue = () => {
    if (!activePlayerCallText || isPlayerCallLineComplete) return;
    if (playerCallTypeTimerRef.current !== null) {
      window.clearTimeout(playerCallTypeTimerRef.current);
      playerCallTypeTimerRef.current = null;
    }
    setPlayerCallTypedChars(activePlayerCallText.length);
    setPlayerCallCompletedKey(playerCallLineKey);
  };

  // Typewriter & comfortable post-typing reading pace for Split-Screen Dual Call exchanges
  const currentDualExchange =
    activeCall?.mode === 'dual_call' && activeCall.exchanges
      ? activeCall.exchanges[Math.min(dualExchangeIndex, activeCall.exchanges.length - 1)]
      : null;

  const selectedDualInterrupt = useMemo(() => {
    if (!activeCall || activeCall.mode !== 'dual_call' || !activeCall.selectedInterruptId) {
      return null;
    }
    return (
      activeCall.interruptChoices?.find((c) => c.id === activeCall.selectedInterruptId) || null
    );
  }, [activeCall]);

  const dualLineText = currentDualExchange?.text || '';
  const dualLineKey = `${activeCall?.id || ''}:${dualExchangeIndex}:${dualLineText}`;
  const isDualLineComplete =
    Boolean(dualLineText) &&
    dualCompletedKey === dualLineKey &&
    dualTypedChars >= dualLineText.length;

  useEffect(() => {
    if (dualTypeTimerRef.current !== null) {
      window.clearTimeout(dualTypeTimerRef.current);
      dualTypeTimerRef.current = null;
    }
    if (
      !activeCall ||
      activeCall.mode !== 'dual_call' ||
      activeCall.status !== 'active' ||
      selectedDualInterrupt
    ) {
      return undefined;
    }
    const text = dualLineText;
    if (!text) {
      setDualTypedChars(0);
      setDualCompletedKey(dualLineKey);
      return undefined;
    }

    let cancelled = false;
    let typed = 1;
    setDualTypedChars(1);
    setDualCompletedKey(text.length <= 1 ? dualLineKey : '');

    if (text.length <= 1) {
      return undefined;
    }

    const scheduleNext = () => {
      const delayMs = computeNextHumanCharDelayMs(text, typed - 1);
      dualTypeTimerRef.current = window.setTimeout(() => {
        if (cancelled) return;
        typed += 1;
        setDualTypedChars(typed);
        if (typed < text.length) {
          scheduleNext();
        } else {
          dualTypeTimerRef.current = null;
          setDualCompletedKey(dualLineKey);
        }
      }, delayMs);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      if (dualTypeTimerRef.current !== null) {
        window.clearTimeout(dualTypeTimerRef.current);
        dualTypeTimerRef.current = null;
      }
    };
  }, [
    activeCall?.id,
    activeCall?.status,
    activeCall?.mode,
    dualLineText,
    dualLineKey,
    selectedDualInterrupt,
  ]);

  // Dual Call post-typing reading pause: ONLY arms after full line finishes typing (min 3.0s, ~0.35s/word)
  useEffect(() => {
    if (dualAutoAdvanceTimerRef.current !== null) {
      window.clearTimeout(dualAutoAdvanceTimerRef.current);
      dualAutoAdvanceTimerRef.current = null;
    }
    const exchangesLen = activeCall?.exchanges?.length || 0;
    if (
      !activeCall ||
      activeCall.mode !== 'dual_call' ||
      activeCall.status !== 'active' ||
      selectedDualInterrupt ||
      showDualInterruptMenu ||
      !isDualLineComplete ||
      dualExchangeIndex >= exchangesLen - 1
    ) {
      return undefined;
    }

    const readingPauseMs = computeCallPostTypeReadingPauseMs(dualLineText);
    dualAutoAdvanceTimerRef.current = window.setTimeout(() => {
      dualAutoAdvanceTimerRef.current = null;
      soundEngine.playDialogueAdvance();
      setDualExchangeIndex((idx) => Math.min(idx + 1, exchangesLen - 1));
    }, readingPauseMs);

    return () => {
      if (dualAutoAdvanceTimerRef.current !== null) {
        window.clearTimeout(dualAutoAdvanceTimerRef.current);
        dualAutoAdvanceTimerRef.current = null;
      }
    };
  }, [
    activeCall?.id,
    activeCall?.status,
    activeCall?.mode,
    activeCall?.exchanges?.length,
    selectedDualInterrupt,
    showDualInterruptMenu,
    isDualLineComplete,
    dualExchangeIndex,
    dualLineText,
  ]);

  const handleTapDualCallDialogue = () => {
    if (
      !activeCall ||
      activeCall.mode !== 'dual_call' ||
      activeCall.status !== 'active' ||
      selectedDualInterrupt ||
      !dualLineText
    ) {
      return;
    }
    soundEngine.unlock();
    // Tap 1 while typing: instantly complete current line without advancing
    if (!isDualLineComplete) {
      if (dualTypeTimerRef.current !== null) {
        window.clearTimeout(dualTypeTimerRef.current);
        dualTypeTimerRef.current = null;
      }
      setDualTypedChars(dualLineText.length);
      setDualCompletedKey(dualLineKey);
      return;
    }
    // Tap 2 after line is fully typed: advance to next speaker
    const exchangesLen = activeCall.exchanges?.length || 0;
    if (!showDualInterruptMenu && dualExchangeIndex < exchangesLen - 1) {
      if (dualAutoAdvanceTimerRef.current !== null) {
        window.clearTimeout(dualAutoAdvanceTimerRef.current);
        dualAutoAdvanceTimerRef.current = null;
      }
      soundEngine.playDialogueAdvance();
      setDualExchangeIndex((idx) => Math.min(idx + 1, exchangesLen - 1));
    }
  };

  // Typewriter & comfortable post-typing reading pace for Group FaceTime / Video Calls
  const currentGroupExchange =
    activeCall?.mode === 'group_video_call' && activeCall.groupExchanges
      ? activeCall.groupExchanges[
          Math.min(groupExchangeIndex, activeCall.groupExchanges.length - 1)
        ]
      : null;

  const selectedGroupChoice = useMemo(() => {
    if (!activeCall || activeCall.mode !== 'group_video_call' || !activeCall.selectedGroupChoiceId) {
      return null;
    }
    return (
      activeCall.groupChoices?.find((c) => c.id === activeCall.selectedGroupChoiceId) || null
    );
  }, [activeCall]);

  const groupLineText = currentGroupExchange?.text || '';
  const groupLineKey = `${activeCall?.id || ''}:${groupExchangeIndex}:${groupLineText}`;
  const isGroupLineComplete =
    Boolean(groupLineText) &&
    groupCompletedKey === groupLineKey &&
    groupTypedChars >= groupLineText.length;

  useEffect(() => {
    if (groupTypeTimerRef.current !== null) {
      window.clearTimeout(groupTypeTimerRef.current);
      groupTypeTimerRef.current = null;
    }
    if (
      !activeCall ||
      activeCall.mode !== 'group_video_call' ||
      activeCall.status !== 'active' ||
      selectedGroupChoice
    ) {
      return undefined;
    }
    const text = groupLineText;
    if (!text) {
      setGroupTypedChars(0);
      setGroupCompletedKey(groupLineKey);
      return undefined;
    }

    let cancelled = false;
    let typed = 1;
    setGroupTypedChars(1);
    setGroupCompletedKey(text.length <= 1 ? groupLineKey : '');

    if (text.length <= 1) {
      return undefined;
    }

    const scheduleNext = () => {
      const delayMs = computeNextHumanCharDelayMs(text, typed - 1);
      groupTypeTimerRef.current = window.setTimeout(() => {
        if (cancelled) return;
        typed += 1;
        setGroupTypedChars(typed);
        if (typed < text.length) {
          scheduleNext();
        } else {
          groupTypeTimerRef.current = null;
          setGroupCompletedKey(groupLineKey);
        }
      }, delayMs);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      if (groupTypeTimerRef.current !== null) {
        window.clearTimeout(groupTypeTimerRef.current);
        groupTypeTimerRef.current = null;
      }
    };
  }, [
    activeCall?.id,
    activeCall?.status,
    activeCall?.mode,
    groupLineText,
    groupLineKey,
    selectedGroupChoice,
  ]);

  // Group FaceTime post-typing reading pause: ONLY arms after full line finishes typing (min 3.0s, ~0.35s/word)
  useEffect(() => {
    if (groupAutoAdvanceTimerRef.current !== null) {
      window.clearTimeout(groupAutoAdvanceTimerRef.current);
      groupAutoAdvanceTimerRef.current = null;
    }
    const exchangesLen = activeCall?.groupExchanges?.length || 0;
    if (
      !activeCall ||
      activeCall.mode !== 'group_video_call' ||
      activeCall.status !== 'active' ||
      selectedGroupChoice ||
      !isGroupLineComplete ||
      groupExchangeIndex >= exchangesLen - 1
    ) {
      return undefined;
    }

    const readingPauseMs = computeCallPostTypeReadingPauseMs(groupLineText);
    groupAutoAdvanceTimerRef.current = window.setTimeout(() => {
      groupAutoAdvanceTimerRef.current = null;
      soundEngine.playDialogueAdvance();
      setGroupExchangeIndex((idx) => Math.min(idx + 1, exchangesLen - 1));
    }, readingPauseMs);

    return () => {
      if (groupAutoAdvanceTimerRef.current !== null) {
        window.clearTimeout(groupAutoAdvanceTimerRef.current);
        groupAutoAdvanceTimerRef.current = null;
      }
    };
  }, [
    activeCall?.id,
    activeCall?.status,
    activeCall?.mode,
    activeCall?.groupExchanges?.length,
    selectedGroupChoice,
    isGroupLineComplete,
    groupExchangeIndex,
    groupLineText,
  ]);

  const handleTapGroupCallDialogue = () => {
    if (
      !activeCall ||
      activeCall.mode !== 'group_video_call' ||
      activeCall.status !== 'active' ||
      selectedGroupChoice ||
      !groupLineText
    ) {
      return;
    }
    soundEngine.unlock();
    // Tap 1 while typing: instantly complete current line without advancing
    if (!isGroupLineComplete) {
      if (groupTypeTimerRef.current !== null) {
        window.clearTimeout(groupTypeTimerRef.current);
        groupTypeTimerRef.current = null;
      }
      setGroupTypedChars(groupLineText.length);
      setGroupCompletedKey(groupLineKey);
      return;
    }
    // Tap 2 after line is fully typed: advance to next speaker
    const exchangesLen = activeCall.groupExchanges?.length || 0;
    if (groupExchangeIndex < exchangesLen - 1) {
      if (groupAutoAdvanceTimerRef.current !== null) {
        window.clearTimeout(groupAutoAdvanceTimerRef.current);
        groupAutoAdvanceTimerRef.current = null;
      }
      soundEngine.playDialogueAdvance();
      setGroupExchangeIndex((idx) => Math.min(idx + 1, Math.max(0, exchangesLen - 1)));
    }
  };

  // --- Handlers: Feed ---
  const handleToggleLikePost = (postId: string) => {
    soundEngine.unlock();
    soundEngine.playDialogueAdvance();
    setState((prev) => {
      const next = {
        ...prev,
        posts: prev.posts.map((p) => {
          if (p.id !== postId) return p;
          const nextLiked = !p.likedByPlayer;
          return {
            ...p,
            likedByPlayer: nextLiked,
            likes: p.likes + (nextLiked ? 1 : -1),
          };
        }),
      };
      saveMansionTeaState(next);
      return next;
    });
  };

  const handleToggleRepost = (post: MansionTeaPost) => {
    soundEngine.unlock();
    soundEngine.playChoiceChime();
    const willRepost = !post.repostedByPlayer;
    setState((prev) => {
      const next = {
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === post.id
            ? {
                ...p,
                repostedByPlayer: willRepost,
                reposts: p.reposts + (willRepost ? 1 : -1),
              }
            : p
        ),
      };
      saveMansionTeaState(next);
      return next;
    });
    if (willRepost) {
      onApplyImpact({
        characterChanges: [{ characterId: post.authorId, friendshipDelta: 2 }],
        cloutDelta: 2,
        dramaDelta: 2,
      });
      showToast(`Reposted ${post.authorName} · +2 Clout`);
    }
  };

  const handleQuickReplyPost = (post: MansionTeaPost, qr: MansionTeaQuickReply) => {
    if (post.playerRepliedTone) return;
    soundEngine.unlock();
    soundEngine.playChoiceChime();

    const playerComment = {
      id: `mt_pc_${Date.now()}`,
      authorId: 'player' as const,
      authorName: 'You',
      text: qr.replyText,
      timestampLabel: 'Just now',
      isPlayer: true,
    };

    setExpandedPostComments((prev) => ({ ...prev, [post.id]: true }));
    setState((prev) => {
      const next = {
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === post.id
            ? {
                ...p,
                playerRepliedTone: qr.tone,
                comments: [...p.comments, playerComment],
              }
            : p
        ),
      };
      saveMansionTeaState(next);
      return next;
    });

    onApplyImpact({
      characterChanges: [
        {
          characterId: post.authorId,
          friendshipDelta: qr.friendshipDelta,
          rivalryDelta: qr.rivalryDelta,
        },
      ],
      cloutDelta: qr.cloutDelta,
      dramaDelta: qr.dramaDelta,
      memoryEntry: `Mansion Tea (${qr.label}): Replied to ${post.authorName}'s post`,
    });

    const fSign = qr.friendshipDelta >= 0 ? `+${qr.friendshipDelta}` : `${qr.friendshipDelta}`;
    showToast(`${post.authorName} ${fSign} Rel · +${qr.cloutDelta} Clout`);

    // Drop character clapback comment shortly after with crisp chime
    window.setTimeout(() => {
      soundEngine.playTextNotification(0.8);
      setState((prev) => {
        const next = {
          ...prev,
          posts: prev.posts.map((p) =>
            p.id === post.id
              ? {
                  ...p,
                  comments: [
                    ...p.comments,
                    {
                      id: `mt_rc_${Date.now()}`,
                      authorId: post.authorId,
                      authorName: post.authorName,
                      text: qr.characterReaction,
                      timestampLabel: 'Just now',
                    },
                  ],
                }
              : p
          ),
        };
        saveMansionTeaState(next);
        return next;
      });
    }, 750);
  };

  // --- Handlers: Text Threads ---
  const handleSelectTextChoice = (thread: MansionTeaTextThread, choice: MansionTeaTextChoice) => {
    if (thread.repliedChoiceId) return;
    soundEngine.unlock();
    soundEngine.playChoiceChime();

    const playerMsg = {
      id: `mt_pm_${Date.now()}`,
      senderId: 'player' as const,
      senderName: 'You',
      text: choice.text,
      timestampLabel: 'Just now',
      isPlayer: true,
    };

    const followUps = choice.followUpMessages.map((fm, idx) => ({
      id: `mt_fu_${Date.now()}_${idx}`,
      senderId: fm.senderId,
      senderName: resolveName(fm.senderId),
      text: fm.text,
      timestampLabel: 'Just now',
    }));

    setState((prev) => {
      const next: MansionTeaState = {
        ...prev,
        threads: prev.threads.map((t) =>
          t.id === thread.id
            ? {
                ...t,
                messages: [...t.messages, playerMsg],
                pendingIncomingQueue: [...t.pendingIncomingQueue, ...followUps],
                repliedChoiceId: choice.id,
                nextSceneEffectNote: choice.nextSceneImpactLabel,
                updatedAt: Date.now(),
              }
            : t
        ),
        nextSceneImpacts: [
          {
            id: `nsi_${Date.now()}`,
            characterId: choice.targetCharacterId,
            note: choice.nextSceneImpactLabel,
            episodeCode: thread.episodeCode,
          },
          ...prev.nextSceneImpacts,
        ].slice(0, 10),
      };
      saveMansionTeaState(next);
      return next;
    });

    onApplyImpact({
      characterChanges: [
        {
          characterId: choice.targetCharacterId,
          friendshipDelta: choice.friendshipDelta,
          rivalryDelta: choice.rivalryDelta,
        },
      ],
      cloutDelta: choice.cloutDelta,
      dramaDelta: choice.dramaDelta,
      memoryEntry: `Texted ${thread.title}: ${choice.nextSceneImpactLabel}`,
      nextSceneNote: {
        characterId: choice.targetCharacterId,
        note: choice.nextSceneImpactLabel,
        episodeCode: thread.episodeCode,
      },
    });

    showToast(`Next Scene Impact: ${choice.nextSceneImpactLabel}`);
  };

  // --- Handlers: Calls & Voicemails ---
  const handleAnswerCall = () => {
    if (!activeCall) return;
    soundEngine.unlock();
    soundEngine.playCallConnect(0.95);
    const updated: MansionTeaCallEvent = { ...activeCall, status: 'active' };
    onUpdateActiveCall(updated);

    if (activeCall.answerConsequence) {
      const ac = activeCall.answerConsequence;
      onApplyImpact({
        characterChanges: ac.characterChanges || [],
        cloutDelta: ac.cloutDelta,
        cashDelta: ac.cashDelta,
        dramaDelta: ac.dramaDelta,
        reputationDelta: ac.reputationDelta,
        memoryEntry: ac.memoryNote,
      });
      accumulateCallTotals(ac);
      const inline = summarizeConsequenceInline(ac);
      showToast(inline ? `Answered · ${inline}` : ac.summaryLabel);
    }

    setState((prev) => {
      const exists = prev.callHistory.some((c) => c.id === updated.id);
      const next = {
        ...prev,
        callHistory: exists
          ? prev.callHistory.map((c) => (c.id === updated.id ? updated : c))
          : [updated, ...prev.callHistory].slice(0, 18),
      };
      saveMansionTeaState(next);
      return next;
    });
  };

  const handleDeclineOrEndCall = (isDecline: boolean) => {
    if (!activeCall) return;
    soundEngine.unlock();
    soundEngine.playCallDisconnect(0.95);
    const finalStatus: MansionTeaCallEvent['status'] = isDecline ? 'missed' : 'ended';
    const finished: MansionTeaCallEvent = { ...activeCall, status: finalStatus };

    let newVoicemail: MansionTeaVoicemail | null = null;
    if (isDecline) {
      const dc = activeCall.declineConsequence;
      if (dc) {
        onApplyImpact({
          characterChanges: dc.characterChanges || [],
          cloutDelta: dc.cloutDelta,
          cashDelta: dc.cashDelta,
          dramaDelta: dc.dramaDelta,
          reputationDelta: dc.reputationDelta,
          memoryEntry: dc.memoryNote,
        });
        const declineBadges = buildBadgesFromDeltas({
          cloutDelta: dc.cloutDelta,
          cashDelta: dc.cashDelta,
          dramaDelta: dc.dramaDelta,
          reputationDelta: dc.reputationDelta,
          characterChanges: dc.characterChanges,
          savedFace: (dc.dramaDelta || 0) < 0,
        });
        pushFloatingStatBadges(declineBadges);
      }
      const statSummary = summarizeConsequenceInline(dc);
      newVoicemail = buildVoicemailFromCall(finished, statSummary || undefined);
    } else {
      const endBadges = buildBadgesFromDeltas(callSessionTotalsRef.current);
      if (endBadges.length > 0) {
        pushFloatingStatBadges(endBadges);
      }
    }

    setState((prev) => {
      const exists = prev.callHistory.some((c) => c.id === finished.id);
      const nextVoicemails = newVoicemail
        ? [newVoicemail, ...(prev.voicemails || []).filter((v) => v.callId !== finished.id)].slice(
            0,
            24
          )
        : prev.voicemails || [];
      const next: MansionTeaState = {
        ...prev,
        callHistory: exists
          ? prev.callHistory.map((c) => (c.id === finished.id ? finished : c))
          : [finished, ...prev.callHistory].slice(0, 18),
        voicemails: nextVoicemails,
      };
      saveMansionTeaState(next);
      return next;
    });
    onUpdateActiveCall(null);
  };

  const handleOpenVoicemail = (vm: MansionTeaVoicemail) => {
    soundEngine.unlock();
    const isOpening = expandedVoicemailId !== vm.id;
    setExpandedVoicemailId(isOpening ? vm.id : null);
    if (isOpening) {
      soundEngine.playVoicemailBeep(0.95);
    } else {
      soundEngine.playDialogueAdvance();
    }
    if (vm.unread) {
      setState((prev) => {
        const next: MansionTeaState = {
          ...prev,
          voicemails: (prev.voicemails || []).map((item) =>
            item.id === vm.id ? { ...item, unread: false } : item
          ),
        };
        saveMansionTeaState(next);
        return next;
      });
    }
  };

  const handleSelectPlayerCallChoice = (choice: PlayerCallChoice) => {
    if (!activeCall || activeCall.selectedPlayerChoiceId) return;
    soundEngine.unlock();
    soundEngine.playChoiceChime();
    const updated: MansionTeaCallEvent = {
      ...activeCall,
      selectedPlayerChoiceId: choice.id,
    };
    onUpdateActiveCall(updated);
    const changes = activeCall.callerId
      ? [
          {
            characterId: activeCall.callerId,
            friendshipDelta: choice.friendshipDelta,
            rivalryDelta: choice.rivalryDelta,
          },
        ]
      : [];
    onApplyImpact({
      characterChanges: changes,
      cloutDelta: choice.cloutDelta,
      dramaDelta: choice.dramaDelta,
      cashDelta: choice.cashDelta,
      reputationDelta: choice.reputationDelta,
      memoryEntry: choice.memoryNote,
    });
    accumulateCallTotals({
      cloutDelta: choice.cloutDelta,
      dramaDelta: choice.dramaDelta,
      cashDelta: choice.cashDelta,
      reputationDelta: choice.reputationDelta,
      characterChanges: changes,
    });
    const parts = [`+${choice.cloutDelta} Clout`];
    if (choice.cashDelta) parts.push(formatCashDelta(choice.cashDelta));
    if (choice.reputationDelta) parts.push(`+${choice.reputationDelta} Rep`);
    showToast(`${activeCall.callerName}: ${parts.join(' · ')}`);
  };

  const handleRecordDualCallTea = () => {
    if (!activeCall || activeCall.mode !== 'dual_call' || activeCall.teaRecorded) return;
    soundEngine.unlock();
    soundEngine.playTextNotification(0.9);
    const topName = resolveName(activeCall.topCharacterId);
    const bottomName = resolveName(activeCall.bottomCharacterId);
    const updated: MansionTeaCallEvent = { ...activeCall, teaRecorded: true };
    onUpdateActiveCall(updated);

    setState((prev) => {
      const next: MansionTeaState = {
        ...prev,
        callHistory: prev.callHistory.map((c) => (c.id === updated.id ? updated : c)),
        recordedReceipts: [
          {
            id: `rec_${updated.id}`,
            title: `${topName} vs. ${bottomName} (${updated.episodeCode})`,
            summary: `Recorded split-screen argument between ${topName} & ${bottomName}`,
            topCharacterId: updated.topCharacterId || 'carmen',
            bottomCharacterId: updated.bottomCharacterId || 'jayda',
            episodeCode: updated.episodeCode,
            exposed: false,
          },
          ...prev.recordedReceipts.filter((r) => r.id !== `rec_${updated.id}`),
        ].slice(0, 18),
      };
      saveMansionTeaState(next);
      return next;
    });
    showToast('REC ● Tea recorded! Expose it on Mansion Tea Feed anytime.');
  };

  const handleExposeDualCallTea = (callToExpose: MansionTeaCallEvent) => {
    soundEngine.unlock();
    soundEngine.playTensionSting(0.9);
    const exposedPost = buildExposedTeaPostFromDualCall(callToExpose);
    const updated: MansionTeaCallEvent = {
      ...callToExpose,
      teaRecorded: true,
      teaExposed: true,
    };
    if (activeCall && activeCall.id === callToExpose.id) {
      onUpdateActiveCall(updated);
    }

    setState((prev) => {
      const next: MansionTeaState = {
        ...prev,
        posts: [exposedPost, ...prev.posts].slice(0, 35),
        callHistory: prev.callHistory.map((c) => (c.id === updated.id ? updated : c)),
        recordedReceipts: prev.recordedReceipts.map((r) =>
          r.id === `rec_${updated.id}` ? { ...r, exposed: true } : r
        ),
      };
      saveMansionTeaState(next);
      return next;
    });

    onApplyImpact({
      characterChanges: [
        ...(callToExpose.topCharacterId
          ? [{ characterId: callToExpose.topCharacterId, friendshipDelta: -4, rivalryDelta: 7 }]
          : []),
        ...(callToExpose.bottomCharacterId
          ? [{ characterId: callToExpose.bottomCharacterId, friendshipDelta: -4, rivalryDelta: 7 }]
          : []),
      ],
      cloutDelta: 14,
      dramaDelta: 15,
      memoryEntry: `Exposed leaked Dual Call between ${resolveName(callToExpose.topCharacterId)} & ${resolveName(callToExpose.bottomCharacterId)} on Mansion Tea!`,
    });

    showToast('EXPOSED ON MANSION TEA! +14 Clout · +15 Drama');
  };

  const handleSelectDualInterrupt = (choice: DualCallInterruptChoice) => {
    if (!activeCall || activeCall.mode !== 'dual_call' || activeCall.selectedInterruptId) return;
    soundEngine.unlock();
    soundEngine.playTensionSting(0.9);
    const updated: MansionTeaCallEvent = {
      ...activeCall,
      selectedInterruptId: choice.id,
    };
    onUpdateActiveCall(updated);
    setShowDualInterruptMenu(false);

    const changes: MansionTeaImpactPayload['characterChanges'] = [];
    if (activeCall.topCharacterId) {
      changes.push({
        characterId: activeCall.topCharacterId,
        friendshipDelta: choice.topFriendshipDelta,
        rivalryDelta: choice.topRivalryDelta,
      });
    }
    if (activeCall.bottomCharacterId) {
      changes.push({
        characterId: activeCall.bottomCharacterId,
        friendshipDelta: choice.bottomFriendshipDelta,
        rivalryDelta: choice.bottomRivalryDelta,
      });
    }

    onApplyImpact({
      characterChanges: changes,
      cloutDelta: choice.cloutDelta,
      dramaDelta: choice.dramaDelta,
      cashDelta: choice.cashDelta,
      reputationDelta: choice.reputationDelta,
      memoryEntry: choice.memoryNote,
    });
    accumulateCallTotals({
      cloutDelta: choice.cloutDelta,
      dramaDelta: choice.dramaDelta,
      cashDelta: choice.cashDelta,
      reputationDelta: choice.reputationDelta,
      characterChanges: changes,
    });
    const parts = [`+${choice.cloutDelta} Clout`];
    if (choice.cashDelta) parts.push(formatCashDelta(choice.cashDelta));
    showToast(`Alliances shifted! ${parts.join(' · ')}`);
  };

  const handleSelectGroupVideoChoice = (choice: GroupVideoCallChoice) => {
    if (!activeCall || activeCall.mode !== 'group_video_call' || activeCall.selectedGroupChoiceId) {
      return;
    }
    soundEngine.unlock();
    if (choice.tone === 'expose') {
      soundEngine.playTensionSting(0.92);
    } else {
      soundEngine.playChoiceChime();
    }

    const updated: MansionTeaCallEvent = {
      ...activeCall,
      selectedGroupChoiceId: choice.id,
    };
    onUpdateActiveCall(updated);

    onApplyImpact({
      characterChanges: choice.characterChanges,
      cloutDelta: choice.cloutDelta,
      dramaDelta: choice.dramaDelta,
      cashDelta: choice.cashDelta,
      reputationDelta: choice.reputationDelta,
      memoryEntry: choice.memoryNote,
    });
    accumulateCallTotals({
      cloutDelta: choice.cloutDelta,
      dramaDelta: choice.dramaDelta,
      cashDelta: choice.cashDelta,
      reputationDelta: choice.reputationDelta,
      characterChanges: choice.characterChanges,
    });

    const parts = [`+${choice.cloutDelta} Clout`];
    if (choice.cashDelta) parts.push(formatCashDelta(choice.cashDelta));
    if (choice.reputationDelta) parts.push(`+${choice.reputationDelta} Rep`);
    showToast(`Group FaceTime Shakeup · ${parts.join(' · ')}`);
  };

  const unreadFeedCount = state.posts.filter((p) => p.unread).length;
  const unreadTextsCount = state.threads.reduce((s, t) => s + (t.unreadCount || 0), 0);
  const voicemailsList = state.voicemails || [];
  const unreadVoicemailsCount = voicemailsList.filter((v) => v.unread).length;
  const voicemailCallIds = new Set(voicemailsList.map((v) => v.callId));
  const legacyMissedCallsCount = state.callHistory.filter(
    (c) => c.status === 'missed' && !voicemailCallIds.has(c.id)
  ).length;
  const callsTabBadgeCount = unreadVoicemailsCount + legacyMissedCallsCount;

  return (
    <>
      {/* 1. LIVE INCOMING TEXT / TEA BANNER (Floating Top Notification During Episodes) */}
      {activeBanner && !isOpen && !activeCall && (
        <div className="fixed top-[calc(54px+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[88] w-[calc(100%-20px)] max-w-md pointer-events-auto">
          <div
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playDialogueAdvance();
              onOpenFromBanner(
                activeBanner.kind === 'text' ? 'texts' : 'feed',
                activeBanner.threadId
              );
            }}
            className="cursor-pointer rounded-2xl bg-[#120b1f]/95 hover:bg-[#1a102c] border border-[#ec4899]/70 shadow-[0_12px_36px_rgba(236,72,153,0.35)] backdrop-blur-xl px-3 py-2.5 flex items-center gap-3 transition-all active:scale-[0.98]"
          >
            <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-[#ec4899] shrink-0 bg-[#1a1128]">
              <CastPortraitImg
                characterId={activeBanner.avatarCharacterId}
                alt={resolveName(activeBanner.avatarCharacterId)}
                seasonNumber={activeSeason}
                equippedOutfitId={relationships[activeBanner.avatarCharacterId]?.activeOutfitId}
                headshot
                className="w-full h-full object-cover object-top"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-rose-500 border border-[#120b1f] flex items-center justify-center">
                <MessageCircle className="w-2 h-2 text-white" />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#f472b6]">
                  MANSION TEA
                </span>
                <span className="text-[10px] text-slate-400">· now</span>
              </div>
              <p className="text-xs font-extrabold text-white truncate">{activeBanner.title}</p>
              <p className="text-[11px] text-slate-300 truncate">{activeBanner.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismissBanner();
              }}
              aria-label="Dismiss notification"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 2. REALISTIC VERTICAL SMARTPHONE OVERLAY ("MANSION TEA") */}
      {isOpen && !activeCall && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[398px] h-[min(88dvh,770px)] rounded-[36px] bg-gradient-to-b from-[#171026] via-[#0e0918] to-[#090611] border-[3px] border-white/20 shadow-[0_24px_80px_rgba(0,0,0,0.9),0_0_40px_rgba(236,72,153,0.28)] flex flex-col overflow-hidden"
          >
            {/* Smartphone Top Bezel & Status Bar */}
            <div className="shrink-0 px-5 pt-2.5 pb-2 bg-[#0b0713]/95 border-b border-white/10">
              <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-300 mb-1.5">
                <span className="font-bold">9:41</span>
                <div className="w-24 h-4 rounded-full bg-black border border-white/10 flex items-center justify-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[8px] font-bold tracking-widest text-slate-400 uppercase">
                    B2B 5G
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Signal className="w-3 h-3 text-white" />
                  <Wifi className="w-3 h-3 text-white" />
                  <span className="text-[9px] font-bold text-emerald-400">98%</span>
                </div>
              </div>

              {/* App Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {activeTab === 'texts' && selectedThread && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playDialogueAdvance();
                        setSelectedThreadId(null);
                      }}
                      className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0"
                      aria-label="Back to threads"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-sm font-black tracking-tight text-white flex items-center gap-1.5 truncate">
                      <Smartphone className="w-4 h-4 text-[#ec4899] shrink-0" />
                      <span className="truncate">
                        {activeTab === 'texts' && selectedThread
                          ? selectedThread.title
                          : 'Mansion Tea'}
                      </span>
                    </h2>
                    <p className="text-[10px] text-pink-300/80 font-semibold truncate">
                      {activeTab === 'feed'
                        ? 'Live Cast Shade, Viral Clips & Rumors'
                        : activeTab === 'texts'
                          ? selectedThread
                            ? `${selectedThread.episodeCode} · Encrypted Mansion Chat`
                            : 'Group Chats & Secret DMs'
                          : 'Voicemails, Missed Calls & Group FaceTime'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playDialogueAdvance();
                    onClose();
                  }}
                  aria-label="Close Mansion Tea phone"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 hover:text-white shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Inline Relationship / Clout Impact Toast */}
            {impactToast && (
              <div className="mx-3 mt-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#ec4899]/25 via-purple-600/25 to-amber-500/20 border border-[#ec4899]/60 text-[11px] font-extrabold text-amber-100 flex items-center gap-1.5 shadow-lg">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="truncate">{impactToast}</span>
              </div>
            )}

            {/* PHONE BODY CONTENT */}
            <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 space-y-3">
              {/* TAB 1: TEA FEED */}
              {activeTab === 'feed' && (
                <>
                  {state.posts.map((post) => {
                    const showComments = Boolean(expandedPostComments[post.id]);
                    const badgeStyle =
                      post.category === 'exposed_tea'
                        ? 'bg-rose-500/25 text-rose-200 border-rose-400/60'
                        : post.category === 'viral_clip'
                          ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                          : post.category === 'rumor'
                            ? 'bg-purple-500/25 text-purple-200 border-purple-400/50'
                            : 'bg-pink-500/20 text-pink-200 border-pink-400/50';
                    const badgeLabel =
                      post.category === 'exposed_tea'
                        ? 'EXPOSED TEA'
                        : post.category === 'viral_clip'
                          ? 'VIRAL CLIP'
                          : post.category === 'rumor'
                            ? 'RUMOR'
                            : post.category === 'reaction'
                              ? 'REACTION'
                              : 'SHADE';

                    return (
                      <article
                        key={post.id}
                        className="rounded-2xl bg-[#160f24]/95 border border-white/12 p-3 space-y-2.5 shadow-lg"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-full overflow-hidden border border-[#ec4899]/70 bg-[#221636] shrink-0">
                              <CastPortraitImg
                                characterId={post.authorId}
                                alt={post.authorName}
                                seasonNumber={activeSeason}
                                equippedOutfitId={relationships[post.authorId]?.activeOutfitId}
                                headshot
                                className="w-full h-full object-cover object-top"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-extrabold text-white truncate">
                                  {post.authorName}
                                </span>
                                <span className="text-[10px] text-slate-400 truncate">
                                  {post.authorHandle}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                <span>{post.timestampLabel}</span>
                                <span>·</span>
                                <span className="text-[#f472b6] font-mono-num font-bold">
                                  {post.episodeCode}
                                </span>
                              </div>
                            </div>
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[9px] font-black tracking-wider shrink-0 ${badgeStyle}`}
                          >
                            {badgeLabel}
                          </span>
                        </div>

                        <p className="text-xs text-slate-100 leading-relaxed font-medium">
                          <CurseStyledText text={post.text} />
                        </p>

                        {post.snapshotUrl && (
                          <div className="relative rounded-xl overflow-hidden border border-white/10 h-28 bg-[#0b0713]">
                            <img
                              src={post.snapshotUrl}
                              alt={post.snapshotCaption || 'Scene snapshot'}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover opacity-85"
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-2.5 py-1.5 flex items-center justify-between">
                              <span className="text-[9.5px] font-black tracking-wider text-amber-200 uppercase truncate">
                                {post.snapshotCaption || 'MANSION CAM SNAPSHOT'}
                              </span>
                              <Flame className="w-3 h-3 text-[#ec4899] shrink-0" />
                            </div>
                          </div>
                        )}

                        {/* Live Like, Comment & Repost Bar */}
                        <div className="flex items-center justify-between pt-1 border-t border-white/10 text-[11px] font-bold text-slate-300">
                          <button
                            type="button"
                            onClick={() => handleToggleLikePost(post.id)}
                            className={`flex items-center gap-1 px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                              post.likedByPlayer
                                ? 'text-rose-400 bg-rose-500/15'
                                : 'hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <Heart
                              className={`w-3.5 h-3.5 ${
                                post.likedByPlayer ? 'fill-rose-400 text-rose-400' : ''
                              }`}
                            />
                            <span className="font-mono-num">{post.likes.toLocaleString()}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playDialogueAdvance();
                              setExpandedPostComments((prev) => ({
                                ...prev,
                                [post.id]: !prev[post.id],
                              }));
                            }}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-sky-300" />
                            <span className="font-mono-num">{post.comments.length}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleRepost(post)}
                            className={`flex items-center gap-1 px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                              post.repostedByPlayer
                                ? 'text-emerald-300 bg-emerald-500/15'
                                : 'hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <Repeat2 className="w-3.5 h-3.5" />
                            <span className="font-mono-num">{post.reposts.toLocaleString()}</span>
                          </button>
                        </div>

                        {/* Quick-Reply Comment Buttons (Supportive / Shady / Stir the Pot) */}
                        {!post.playerRepliedTone ? (
                          <div className="space-y-1.5 pt-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Drop a Quick Reply:
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {post.quickReplies.map((qr) => (
                                <button
                                  key={qr.id}
                                  type="button"
                                  onClick={() => handleQuickReplyPost(post, qr)}
                                  className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-extrabold transition-all active:scale-95 cursor-pointer ${
                                    qr.tone === 'supportive'
                                      ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/45 text-emerald-200'
                                      : qr.tone === 'shady'
                                        ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-400/45 text-rose-200'
                                        : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/45 text-amber-200'
                                  }`}
                                >
                                  {qr.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="text-[10px] font-bold text-emerald-300/90 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" />
                            <span>You replied ({post.playerRepliedTone.replace('_', ' ')})</span>
                          </div>
                        )}

                        {/* Comments Thread */}
                        {(showComments || Boolean(post.playerRepliedTone)) &&
                          post.comments.length > 0 && (
                            <div className="space-y-1.5 pt-1.5 border-t border-white/10">
                              {post.comments.map((c) => (
                                <div
                                  key={c.id}
                                  className={`rounded-xl px-2.5 py-1.5 text-[11px] ${
                                    c.isPlayer
                                      ? 'bg-[#ec4899]/20 border border-[#ec4899]/40 text-white'
                                      : 'bg-black/35 border border-white/10 text-slate-200'
                                  }`}
                                >
                                  <span className="font-extrabold text-[#f472b6] mr-1.5">
                                    {c.authorName}
                                  </span>
                                  <span><CurseStyledText text={c.text} /></span>
                                </div>
                              ))}
                            </div>
                          )}
                      </article>
                    );
                  })}
                </>
              )}

              {/* TAB 2: DMs / TEXTS */}
              {activeTab === 'texts' && !selectedThread && (
                <div className="space-y-2">
                  {state.threads.map((thread) => {
                    const lastMsg = thread.messages[thread.messages.length - 1];
                    const avatarId = thread.participantIds[0] || 'carmen';
                    return (
                      <button
                        key={thread.id}
                        type="button"
                        onClick={() => {
                          soundEngine.unlock();
                          soundEngine.playDialogueAdvance();
                          setSelectedThreadId(thread.id);
                        }}
                        className="w-full text-left rounded-2xl bg-[#160f24]/95 hover:bg-[#1f1533] border border-white/12 p-3 flex items-center gap-3 transition-all cursor-pointer"
                      >
                        <div className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-[#ec4899]/70 bg-[#23173a] shrink-0">
                          <CastPortraitImg
                            characterId={avatarId}
                            alt={thread.title}
                            seasonNumber={activeSeason}
                            equippedOutfitId={relationships[avatarId]?.activeOutfitId}
                            headshot
                            className="w-full h-full object-cover object-top"
                          />
                          {thread.isGroup && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-purple-600 border border-[#160f24] flex items-center justify-center">
                              <Users className="w-2.5 h-2.5 text-white" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-white truncate">
                              {thread.title}
                            </span>
                            <span className="text-[10px] font-mono-num text-[#f472b6] shrink-0">
                              {thread.episodeCode}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 truncate mt-0.5">
                            {thread.pendingIncomingQueue.length > 0
                              ? `${thread.pendingIncomingQueue.length} incoming message${
                                  thread.pendingIncomingQueue.length > 1 ? 's' : ''
                                }…`
                              : lastMsg
                                ? `${lastMsg.senderName}: ${lastMsg.text}`
                                : 'Tap to open conversation'}
                          </p>
                          {thread.nextSceneEffectNote && (
                            <span className="inline-block mt-1 text-[9.5px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/35 px-1.5 py-0.5 rounded">
                              Next Scene: {thread.nextSceneEffectNote}
                            </span>
                          )}
                        </div>
                        {thread.unreadCount > 0 && (
                          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                            {thread.unreadCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* OPEN TEXT CONVERSATION VIEW */}
              {activeTab === 'texts' && selectedThread && (
                <div className="flex flex-col h-full">
                  <div ref={threadScrollRef} className="flex-1 space-y-2.5 pb-3">
                    {selectedThread.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex items-end gap-2 ${
                          msg.isPlayer ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {!msg.isPlayer && msg.senderId !== 'player' && (
                          <div className="w-7 h-7 rounded-full overflow-hidden border border-pink-400/60 shrink-0 bg-[#221638]">
                            <CastPortraitImg
                              characterId={msg.senderId}
                              alt={msg.senderName}
                              seasonNumber={activeSeason}
                              equippedOutfitId={relationships[msg.senderId]?.activeOutfitId}
                              headshot
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                        )}
                        <div
                          className={`max-w-[78%] rounded-2xl px-3 py-2 text-xs leading-snug ${
                            msg.isPlayer
                              ? 'bg-gradient-to-br from-[#ec4899] to-[#db2777] text-white rounded-br-sm shadow-md'
                              : 'bg-[#1e1532] border border-white/12 text-slate-100 rounded-bl-sm'
                          }`}
                        >
                          {!msg.isPlayer && (
                            <div className="text-[10px] font-extrabold text-[#f472b6] mb-0.5">
                              {msg.senderName}
                            </div>
                          )}
                          <p><CurseStyledText text={msg.text} /></p>
                        </div>
                      </div>
                    ))}

                    {/* Realistic Animated "Character is typing..." Bubble */}
                    {typingSenderName && (
                      <div className="flex items-center gap-2">
                        <div className="px-3 py-2 rounded-2xl rounded-bl-sm bg-[#1e1532] border border-[#ec4899]/40 flex items-center gap-2">
                          <span className="text-[10.5px] font-bold text-pink-200">
                            {typingSenderName} is typing
                          </span>
                          <span className="flex items-center gap-1" aria-hidden="true">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#f472b6] animate-bounce" />
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#f472b6] animate-bounce"
                              style={{ animationDelay: '140ms' }}
                            />
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#f472b6] animate-bounce"
                              style={{ animationDelay: '280ms' }}
                            />
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Interactive Branching Reply Choices */}
                  <div className="shrink-0 pt-2 border-t border-white/12 space-y-1.5">
                    {!selectedThread.repliedChoiceId &&
                    selectedThread.pendingIncomingQueue.length === 0 ? (
                      <>
                        <div className="text-[10px] font-black uppercase tracking-wider text-pink-300 flex items-center gap-1">
                          <Send className="w-3 h-3" />
                          <span>Choose Your Text Reply (Affects Next Scene)</span>
                        </div>
                        {selectedThread.replyChoices.map((choice) => (
                          <button
                            key={choice.id}
                            type="button"
                            onClick={() => handleSelectTextChoice(selectedThread, choice)}
                            className="w-full text-left rounded-xl bg-[#1a112b] hover:bg-[#271842] border border-[#ec4899]/45 hover:border-[#ec4899] px-3 py-2 transition-all active:scale-[0.99] cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10.5px] font-black uppercase text-[#f472b6]">
                                {choice.label}
                              </span>
                              <span className="text-[9.5px] font-bold text-amber-300">
                                +{choice.cloutDelta} Clout
                              </span>
                            </div>
                            <p className="text-[11px] text-white/95 leading-snug mt-0.5">
                              “<CurseStyledText text={choice.text} />”
                            </p>
                          </button>
                        ))}
                      </>
                    ) : selectedThread.nextSceneEffectNote ? (
                      <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/45 px-3 py-2 text-[11px] font-bold text-emerald-200 flex items-center gap-2">
                        <Shield className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>Next Scene Impact Locked: {selectedThread.nextSceneEffectNote}</span>
                      </div>
                    ) : (
                      <div className="text-[11px] text-center text-slate-400 py-1">
                        Incoming messages dropping in…
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: VOICEMAILS & RECENTS (Plus Live 1-on-1, Dual & Group FaceTime Launchers) */}
              {activeTab === 'calls' && (
                <div className="space-y-3">
                  {/* Live Action Launchers (1-on-1, Dual Call, Group FaceTime) */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.unlock();
                        const call = createPlayerCallEvent({ episode: currentEpisode });
                        onStartCall(call);
                      }}
                      className="rounded-2xl bg-gradient-to-br from-emerald-600/30 to-teal-900/40 hover:from-emerald-600/40 border border-emerald-400/50 p-2.5 text-left space-y-1 transition-all active:scale-95 cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-full bg-emerald-500/25 flex items-center justify-center text-emerald-300">
                        <PhoneCall className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-[11px] font-extrabold text-white leading-tight">
                        Cast Call
                      </div>
                      <p className="text-[9.5px] text-emerald-100/75 leading-tight">
                        1-on-1 tea &amp; deals
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.unlock();
                        const dual = createDualCallEvent({ episode: currentEpisode });
                        onStartCall(dual);
                      }}
                      className="rounded-2xl bg-gradient-to-br from-[#ec4899]/30 to-purple-900/45 hover:from-[#ec4899]/40 border border-[#ec4899]/60 p-2.5 text-left space-y-1 transition-all active:scale-95 cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-full bg-[#ec4899]/25 flex items-center justify-center text-pink-200">
                        <Video className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-[11px] font-extrabold text-white leading-tight">
                        Dual Call
                      </div>
                      <p className="text-[9.5px] text-pink-100/75 leading-tight">
                        Split-screen feud
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.unlock();
                        const groupCall = createGroupVideoCallEvent({
                          episode: currentEpisode,
                          layout: '2x2',
                        });
                        onStartCall(groupCall);
                      }}
                      className="rounded-2xl bg-gradient-to-br from-amber-500/30 via-[#ec4899]/25 to-purple-950/60 hover:from-amber-500/40 border border-amber-400/60 p-2.5 text-left space-y-1 transition-all active:scale-95 cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-full bg-amber-400/25 flex items-center justify-center text-amber-200">
                        <Users className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-[11px] font-extrabold text-white leading-tight">
                        Group Video
                      </div>
                      <p className="text-[9.5px] text-amber-100/80 leading-tight">
                        FaceTime drama
                      </p>
                    </button>
                  </div>

                  {/* VOICEMAIL INBOX (Zero-Bloat Text Transcripts + Web Audio Beep) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[10px] font-black uppercase tracking-wider text-pink-300 flex items-center gap-1.5">
                        <Voicemail className="w-3.5 h-3.5 text-[#f472b6]" />
                        <span>Voicemail Inbox</span>
                      </h3>
                      {unreadVoicemailsCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black">
                          {unreadVoicemailsCount} New
                        </span>
                      )}
                    </div>

                    {voicemailsList.length === 0 ? (
                      <div className="rounded-xl bg-[#150e23] border border-white/10 p-3 text-center text-[11px] text-slate-400">
                        No voicemails yet. Any incoming call you decline automatically drops a
                        timestamped missed-call log &amp; full transcript here.
                      </div>
                    ) : (
                      voicemailsList.map((vm) => {
                        const isExpanded = expandedVoicemailId === vm.id;
                        return (
                          <div
                            key={vm.id}
                            className={`rounded-2xl border transition-all overflow-hidden ${
                              vm.unread
                                ? 'bg-[#1f1231] border-[#ec4899]/65 shadow-[0_0_18px_rgba(236,72,153,0.18)]'
                                : 'bg-[#160f24] border-white/12'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleOpenVoicemail(vm)}
                              className="w-full p-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer hover:bg-white/5 transition-colors"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="relative w-9 h-9 rounded-full overflow-hidden border border-[#ec4899]/60 shrink-0 bg-[#221638]">
                                  <CastPortraitImg
                                    characterId={vm.callerId}
                                    alt={vm.callerName}
                                    seasonNumber={activeSeason}
                                    equippedOutfitId={relationships[vm.callerId]?.activeOutfitId}
                                    headshot
                                    className="w-full h-full object-cover object-top"
                                  />
                                  {vm.unread && (
                                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 border border-[#1f1231] animate-pulse" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-extrabold text-white truncate">
                                      {vm.callerName}
                                    </span>
                                    <span className="text-[9px] font-mono-num text-[#f472b6] shrink-0">
                                      {vm.episodeCode}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-slate-300 truncate">
                                    {vm.topic}
                                  </div>
                                  <div className="text-[9.5px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                                    <span className="text-rose-300 font-bold">
                                      {vm.callMode === 'group_video_call'
                                        ? 'Missed Group Video'
                                        : vm.callMode === 'dual_call'
                                          ? 'Missed Dual Call'
                                          : 'Voicemail'}
                                    </span>
                                    <span>·</span>
                                    <span>{vm.timestampLabel}</span>
                                    <span>·</span>
                                    <span className="font-mono-num">{vm.durationLabel}</span>
                                  </div>
                                </div>
                              </div>
                              <span className="px-2 py-1 rounded-lg bg-[#ec4899]/20 border border-[#ec4899]/45 text-[9.5px] font-black text-pink-200 shrink-0">
                                {isExpanded ? 'Hide' : 'Play'}
                              </span>
                            </button>

                            {isExpanded && (
                              <div className="px-3 pb-3 pt-1.5 border-t border-white/10 space-y-2 bg-black/25">
                                <div className="flex items-center justify-between">
                                  <span className="text-[9.5px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                                    <Voicemail className="w-3 h-3" />
                                    <span>Voicemail Transcript</span>
                                  </span>
                                </div>
                                <p className="text-[11.5px] text-slate-100 leading-relaxed bg-[#120a1f] border border-white/10 rounded-xl p-2.5 italic">
                                  “<CurseStyledText text={vm.transcript} />”
                                </p>
                                {vm.missedPerkSummary && (
                                  <div className="text-[10px] font-bold text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-lg px-2.5 py-1.5">
                                    Missed Perk: {vm.missedPerkSummary}
                                  </div>
                                )}
                                {vm.statImpactSummary && (
                                  <div className="text-[10px] font-bold text-amber-200">
                                    Decline Impact: {vm.statImpactSummary}
                                  </div>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.unlock();
                                    const matchingCall = state.callHistory.find(
                                      (c) => c.id === vm.callId
                                    );
                                    if (matchingCall) {
                                      onStartCall({
                                        ...matchingCall,
                                        id: `${matchingCall.id}_vmcb_${Date.now()}`,
                                        status: 'ringing',
                                        selectedPlayerChoiceId: undefined,
                                        selectedInterruptId: undefined,
                                        selectedGroupChoiceId: undefined,
                                      });
                                    } else {
                                      onStartCall(
                                        createPlayerCallEvent({
                                          episode: currentEpisode,
                                          callerId: vm.callerId,
                                        })
                                      );
                                    }
                                  }}
                                  className="w-full py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-[10.5px] font-black cursor-pointer"
                                >
                                  Call Back Now
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Recorded Tea Vault */}
                  {state.recordedReceipts.length > 0 && (
                    <div className="space-y-1.5">
                      <h3 className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                        <Radio className="w-3 h-3 text-rose-400" />
                        <span>Recorded Call Tea Receipts</span>
                      </h3>
                      {state.recordedReceipts.map((rec) => (
                        <div
                          key={rec.id}
                          className="rounded-xl bg-[#1a112a] border border-amber-400/40 p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-white truncate">
                              {rec.title}
                            </div>
                            <div className="text-[10px] text-slate-300 truncate">{rec.summary}</div>
                          </div>
                          {rec.exposed ? (
                            <span className="px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-extrabold text-emerald-300 shrink-0">
                              Exposed
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                const matchingCall = state.callHistory.find(
                                  (c) => `rec_${c.id}` === rec.id
                                ) || {
                                  id: rec.id.replace(/^rec_/, ''),
                                  mode: 'dual_call' as const,
                                  episodeCode: rec.episodeCode,
                                  topic: rec.title,
                                  status: 'ended' as const,
                                  timestampLabel: 'Now',
                                  topCharacterId: rec.topCharacterId,
                                  bottomCharacterId: rec.bottomCharacterId,
                                };
                                handleExposeDualCallTea(matchingCall);
                                setActiveTab('feed');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#ec4899] hover:bg-[#db2777] text-white text-[10px] font-black shrink-0 cursor-pointer"
                            >
                              Expose Tea
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Missed & Recent Calls Log */}
                  <div className="space-y-1.5">
                    <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Missed &amp; Recent Calls
                    </h3>
                    {state.callHistory.length === 0 ? (
                      <div className="rounded-xl bg-[#150e23] border border-white/10 p-4 text-center text-xs text-slate-400">
                        No calls yet. Castmates will call you during dramatic scenes—or launch a
                        Cast Call, Dual Call, or Group FaceTime above!
                      </div>
                    ) : (
                      state.callHistory.map((call) => {
                        const mainId =
                          call.mode === 'group_video_call'
                            ? call.groupParticipants?.[0]?.characterId || 'carmen'
                            : call.mode === 'dual_call'
                              ? call.topCharacterId || 'carmen'
                              : call.callerId || 'carmen';
                        const callTitle =
                          call.mode === 'group_video_call'
                            ? (call.groupParticipants || []).map((p) => p.name).join(', ') ||
                              'Group FaceTime'
                            : call.mode === 'dual_call'
                              ? `${resolveName(call.topCharacterId)} vs. ${resolveName(
                                  call.bottomCharacterId
                                )}`
                              : call.callerName || resolveName(call.callerId);
                        const modeLabel =
                          call.mode === 'group_video_call'
                            ? 'Group Video'
                            : call.mode === 'dual_call'
                              ? 'Dual Call'
                              : 'Voice Call';
                        return (
                          <div
                            key={call.id}
                            className="rounded-xl bg-[#160f24] border border-white/10 p-2.5 flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-full overflow-hidden border border-white/20 shrink-0 bg-[#221638]">
                                <CastPortraitImg
                                  characterId={mainId}
                                  alt={call.topic}
                                  seasonNumber={activeSeason}
                                  equippedOutfitId={relationships[mainId]?.activeOutfitId}
                                  headshot
                                  className="w-full h-full object-cover object-top"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold text-white truncate">
                                  {callTitle}
                                </div>
                                <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                                  <span
                                    className={
                                      call.status === 'missed'
                                        ? 'text-rose-400 font-bold'
                                        : 'text-emerald-300 font-bold'
                                    }
                                  >
                                    {modeLabel} ·{' '}
                                    {call.status === 'missed' ? 'Missed · Voicemail' : call.status}
                                  </span>
                                  <span>·</span>
                                  <span>{call.episodeCode}</span>
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.unlock();
                                onStartCall({
                                  ...call,
                                  id: `${call.id}_cb_${Date.now()}`,
                                  status: 'ringing',
                                  selectedPlayerChoiceId: undefined,
                                  selectedInterruptId: undefined,
                                  selectedGroupChoiceId: undefined,
                                });
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-extrabold text-white shrink-0 cursor-pointer"
                            >
                              Call Back
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* SMARTPHONE BOTTOM 3-TAB NAVIGATION BAR */}
            <div className="shrink-0 px-3 py-2 bg-[#0b0713]/95 border-t border-white/12 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playDialogueAdvance();
                  setActiveTab('feed');
                }}
                className={`relative py-2 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold transition-all cursor-pointer ${
                  activeTab === 'feed'
                    ? 'bg-[#ec4899]/20 text-[#f472b6] border border-[#ec4899]/50'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Flame className="w-4 h-4" />
                <span>Tea Feed</span>
                {unreadFeedCount > 0 && (
                  <span className="absolute top-1 right-4 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                    {unreadFeedCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playDialogueAdvance();
                  setActiveTab('texts');
                }}
                className={`relative py-2 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold transition-all cursor-pointer ${
                  activeTab === 'texts'
                    ? 'bg-[#ec4899]/20 text-[#f472b6] border border-[#ec4899]/50'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                <span>DMs / Texts</span>
                {unreadTextsCount > 0 && (
                  <span className="absolute top-1 right-4 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                    {unreadTextsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playDialogueAdvance();
                  setActiveTab('calls');
                }}
                className={`relative py-2 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold transition-all cursor-pointer ${
                  activeTab === 'calls'
                    ? 'bg-[#ec4899]/20 text-[#f472b6] border border-[#ec4899]/50'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Voicemail className="w-4 h-4" />
                <span className="leading-none text-[9px] tracking-tight">Voicemails &amp; Recents</span>
                {callsTabBadgeCount > 0 && (
                  <span className="absolute top-1 right-3 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                    {callsTabBadgeCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2.5 FLOATING CALL STAT BADGES (Visible Over Episode Stage After Ending or Declining a Call) */}
      {floatingStatBadges.length > 0 && (
        <div
          className="fixed top-[calc(64px+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[98] pointer-events-none flex flex-col items-center gap-1.5 w-[calc(100%-24px)] max-w-sm"
          aria-live="polite"
        >
          {floatingStatBadges.map((badge, idx) => (
            <div
              key={badge.id}
              style={{ animationDelay: `${idx * 90}ms` }}
              className={`b2b-call-stat-badge px-3.5 py-1.5 rounded-full border backdrop-blur-xl text-xs font-black tracking-wide shadow-[0_10px_28px_rgba(0,0,0,0.55)] flex items-center gap-1.5 ${
                badge.tone === 'cash'
                  ? 'bg-emerald-950/90 border-emerald-400/80 text-emerald-200'
                  : badge.tone === 'drama'
                    ? 'bg-fuchsia-950/90 border-[#ec4899]/80 text-pink-200'
                    : badge.tone === 'negative'
                      ? 'bg-rose-950/90 border-rose-400/80 text-rose-200'
                      : 'bg-amber-950/90 border-amber-400/80 text-amber-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{badge.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* 3. FULL-SCREEN INCOMING CALL, SPLIT-SCREEN DUAL CALL & GROUP FACETIME OVERLAY */}
      {activeCall && (
        <div className="fixed inset-0 z-[95] bg-[#07040d]/95 backdrop-blur-xl flex items-center justify-center p-2 sm:p-4">
          {/* A. RINGING SCREEN (Player Call, Split-Screen Dual Call, OR Group FaceTime) */}
          {activeCall.status === 'ringing' && (
            <div className="w-full max-w-[400px] rounded-[36px] bg-gradient-to-b from-[#1f1030] via-[#12091e] to-[#08050f] border-2 border-[#ec4899]/55 shadow-[0_0_70px_rgba(236,72,153,0.38)] p-5 sm:p-6 flex flex-col items-center text-center gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ec4899]/20 border border-[#ec4899]/60 text-[10px] font-black tracking-widest uppercase text-[#f472b6] animate-pulse">
                  {activeCall.mode === 'group_video_call' ? (
                    <Video className="w-3.5 h-3.5 text-amber-300" />
                  ) : (
                    <PhoneIncoming className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {activeCall.mode === 'group_video_call'
                      ? activeCall.groupCallTag || 'INCOMING GROUP FACETIME'
                      : activeCall.mode === 'dual_call'
                        ? 'LIVE SPLIT-SCREEN DUAL CALL'
                        : 'INCOMING CALL'}
                  </span>
                </div>
                <p className="text-[11px] font-mono-num text-slate-400">{activeCall.episodeCode}</p>
              </div>

              {activeCall.mode === 'group_video_call' ? (
                <div className="flex items-center justify-center -space-x-3 py-1">
                  {(activeCall.groupParticipants || []).map((p, idx) => (
                    <div
                      key={p.characterId}
                      style={{ zIndex: 10 - idx }}
                      className={`relative w-18 h-18 sm:w-20 sm:h-20 rounded-full overflow-hidden border-[3px] shadow-[0_0_24px_rgba(236,72,153,0.45)] animate-pulse ${
                        idx % 2 === 0 ? 'border-amber-400' : 'border-[#ec4899]'
                      }`}
                    >
                      <CastPortraitImg
                        characterId={p.characterId}
                        alt={p.name}
                        seasonNumber={activeSeason}
                        equippedOutfitId={relationships[p.characterId]?.activeOutfitId}
                        headshot
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  ))}
                </div>
              ) : activeCall.mode === 'dual_call' ? (
                <div className="flex items-center justify-center gap-3">
                  <div className="relative w-22 h-22 sm:w-24 sm:h-24 rounded-full overflow-hidden border-[3px] border-[#ec4899] shadow-[0_0_30px_rgba(236,72,153,0.5)] animate-pulse">
                    <CastPortraitImg
                      characterId={activeCall.topCharacterId || 'carmen'}
                      alt={resolveName(activeCall.topCharacterId)}
                      seasonNumber={activeSeason}
                      equippedOutfitId={
                        relationships[activeCall.topCharacterId || 'carmen']?.activeOutfitId
                      }
                      headshot
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <span className="text-xs font-black text-amber-300 uppercase">VS</span>
                  <div className="relative w-22 h-22 sm:w-24 sm:h-24 rounded-full overflow-hidden border-[3px] border-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.45)] animate-pulse">
                    <CastPortraitImg
                      characterId={activeCall.bottomCharacterId || 'jayda'}
                      alt={resolveName(activeCall.bottomCharacterId)}
                      seasonNumber={activeSeason}
                      equippedOutfitId={
                        relationships[activeCall.bottomCharacterId || 'jayda']?.activeOutfitId
                      }
                      headshot
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <div className="absolute -inset-3 rounded-full border-2 border-[#ec4899]/50 animate-ping" />
                  <div className="relative w-26 h-26 sm:w-28 sm:h-28 rounded-full overflow-hidden border-[3px] border-[#ec4899] shadow-[0_0_36px_rgba(236,72,153,0.55)]">
                    <CastPortraitImg
                      characterId={activeCall.callerId || 'carmen'}
                      alt={activeCall.callerName || 'Caller'}
                      seasonNumber={activeSeason}
                      equippedOutfitId={
                        relationships[activeCall.callerId || 'carmen']?.activeOutfitId
                      }
                      headshot
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-black text-white leading-tight">
                  {activeCall.mode === 'group_video_call'
                    ? (activeCall.groupParticipants || []).map((p) => p.name).join(' · ')
                    : activeCall.mode === 'dual_call'
                      ? `${resolveName(activeCall.topCharacterId)} & ${resolveName(
                          activeCall.bottomCharacterId
                        )}`
                      : activeCall.callerName || resolveName(activeCall.callerId)}
                </h2>
                <p className="text-xs text-pink-200/85 font-medium">{activeCall.topic}</p>
              </div>

              {/* Answer vs. Decline Gameplay Stakes Preview */}
              {(activeCall.answerConsequence || activeCall.declineConsequence) && (
                <div className="w-full rounded-2xl bg-black/45 border border-white/12 p-2.5 text-left space-y-1.5">
                  {activeCall.answerConsequence && (
                    <div className="flex items-start justify-between gap-2 text-[10.5px]">
                      <span className="font-black text-emerald-300 uppercase shrink-0">
                        Answer:
                      </span>
                      <span className="text-slate-200 text-right leading-tight">
                        {activeCall.answerConsequence.summaryLabel}
                      </span>
                    </div>
                  )}
                  {activeCall.declineConsequence && (
                    <div className="flex items-start justify-between gap-2 text-[10.5px] border-t border-white/10 pt-1.5">
                      <span className="font-black text-rose-300 uppercase shrink-0">
                        Decline:
                      </span>
                      <span className="text-slate-300 text-right leading-tight">
                        {activeCall.declineConsequence.summaryLabel} · Saves Voicemail
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="w-full flex items-center justify-around pt-1">
                <button
                  type="button"
                  onClick={() => handleDeclineOrEndCall(true)}
                  className="flex flex-col items-center gap-1.5 group cursor-pointer"
                >
                  <span className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-500 active:scale-95 flex items-center justify-center text-white shadow-[0_0_24px_rgba(225,29,72,0.55)] transition-all">
                    <PhoneOff className="w-7 h-7" />
                  </span>
                  <span className="text-[11px] font-bold text-rose-200">
                    Decline / Voicemail
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleAnswerCall}
                  className="flex flex-col items-center gap-1.5 group cursor-pointer"
                >
                  <span className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 active:scale-95 flex items-center justify-center text-white shadow-[0_0_28px_rgba(16,185,129,0.65)] transition-all animate-bounce">
                    {activeCall.mode === 'group_video_call' || activeCall.mode === 'dual_call' ? (
                      <Video className="w-7 h-7" />
                    ) : (
                      <Phone className="w-7 h-7" />
                    )}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-200">
                    {activeCall.mode === 'group_video_call'
                      ? 'Join Video'
                      : activeCall.mode === 'dual_call'
                        ? 'Join / Watch'
                        : 'Answer'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* B. ACTIVE PLAYER CALL (1-on-1 Voice-Style Call Screen) */}
          {activeCall.status === 'active' && activeCall.mode === 'player_call' && (
            <div className="w-full max-w-[400px] max-h-[90dvh] overflow-y-auto rounded-[36px] bg-gradient-to-b from-[#1a0f2c] via-[#10091c] to-[#08050f] border-2 border-[#ec4899]/55 shadow-[0_0_70px_rgba(236,72,153,0.32)] p-5 flex flex-col items-center gap-4">
              <div className="w-full flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-black text-[10px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  CONNECTED
                </span>
                <span className="font-mono-num font-bold text-slate-300">
                  {formatCallDuration(callSeconds)}
                </span>
              </div>

              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-24 h-24 rounded-full overflow-hidden border-[3px] border-[#ec4899] shadow-[0_0_32px_rgba(236,72,153,0.5)]">
                  <CastPortraitImg
                    characterId={activeCall.callerId || 'carmen'}
                    alt={activeCall.callerName || 'Caller'}
                    seasonNumber={activeSeason}
                    equippedOutfitId={
                      relationships[activeCall.callerId || 'carmen']?.activeOutfitId
                    }
                    headshot
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <h2 className="text-lg font-black text-white">{activeCall.callerName}</h2>
              </div>

              {/* Caller Live Speech Bubble (Tap once to finish typing immediately) */}
              <div
                onClick={handleTapPlayerCallDialogue}
                className="w-full rounded-2xl bg-[#19102b]/95 border border-white/15 p-3.5 text-xs sm:text-[13px] text-slate-100 leading-relaxed shadow-inner cursor-pointer"
              >
                <div className="text-[10px] font-black uppercase tracking-wider text-[#f472b6] mb-1">
                  {activeCall.callerName}
                </div>
                <p>
                  “<CurseStyledText text={activePlayerCallText} visibleChars={playerCallTypedChars} />”
                </p>
              </div>

              {impactToast && (
                <div className="w-full px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-[11px] font-extrabold text-amber-100 text-center">
                  {impactToast}
                </div>
              )}

              {/* Interactive Dialogue Choices OR End Call */}
              {!activeCall.selectedPlayerChoiceId && activeCall.playerCallChoices ? (
                <div className="w-full space-y-2">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 text-center">
                    Respond on the Call:
                  </div>
                  {activeCall.playerCallChoices.map((choice) => (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => handleSelectPlayerCallChoice(choice)}
                      className="w-full text-left rounded-xl bg-[#1e1333] hover:bg-[#2c1a49] border border-[#ec4899]/45 hover:border-[#ec4899] px-3.5 py-2.5 transition-all active:scale-[0.99] cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-black uppercase text-[#f472b6]">
                          {choice.label}
                        </span>
                        <span className="text-[10px] font-bold text-amber-300">
                          +{choice.cloutDelta} Clout
                          {choice.cashDelta ? ` · ${formatCashDelta(choice.cashDelta)}` : ''}
                        </span>
                      </div>
                      <p className="text-xs text-white/95 mt-0.5 leading-snug">
                        “<CurseStyledText text={choice.playerLine} />”
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleDeclineOrEndCall(false)}
                  className="w-full py-3 rounded-2xl bg-[#ec4899] hover:bg-[#db2777] text-white font-black text-xs uppercase tracking-wider cursor-pointer"
                >
                  Hang Up &amp; Return to Episode
                </button>
              )}

              <button
                type="button"
                onClick={() => handleDeclineOrEndCall(false)}
                aria-label="End call"
                className="w-13 h-13 p-3 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_20px_rgba(225,29,72,0.55)] cursor-pointer"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
            </div>
          )}

          {/* C. ACTIVE SPLIT-SCREEN DUAL CALL (Character-vs-Character FaceTime Style) */}
          {activeCall.status === 'active' && activeCall.mode === 'dual_call' && (
            <div className="w-full max-w-[430px] h-[min(90dvh,790px)] rounded-[32px] bg-[#090611] border-2 border-[#ec4899]/60 shadow-[0_0_80px_rgba(236,72,153,0.35)] overflow-hidden flex flex-col">
              {/* Top Dual-Call Bar */}
              <div className="shrink-0 px-4 py-2.5 bg-[#0d0818] border-b border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[9.5px] font-black tracking-wider uppercase animate-pulse">
                    DUAL CALL
                  </span>
                  {activeCall.teaRecorded && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-200 text-[9.5px] font-black uppercase">
                      ● REC
                    </span>
                  )}
                  <span className="text-[11px] font-mono-num text-slate-300">
                    {formatCallDuration(callSeconds)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeclineOrEndCall(false)}
                  className="px-2.5 py-1 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[10.5px] font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  <PhoneOff className="w-3 h-3" />
                  <span>Leave</span>
                </button>
              </div>

              {/* SPLIT-SCREEN TOP & BOTTOM CHARACTER FRAMES */}
              <div className="flex-1 min-h-0 grid grid-rows-2 gap-1.5 p-2 bg-black">
                {(['top', 'bottom'] as const).map((slot) => {
                  const charId: CharacterId =
                    slot === 'top'
                      ? activeCall.topCharacterId || 'carmen'
                      : activeCall.bottomCharacterId || 'jayda';
                  const charName = resolveName(charId);
                  const isActiveSpeaker = selectedDualInterrupt
                    ? true
                    : currentDualExchange?.speaker === slot;

                  const fullSpokenText = selectedDualInterrupt
                    ? slot === 'top'
                      ? selectedDualInterrupt.topReaction
                      : selectedDualInterrupt.bottomReaction
                    : isActiveSpeaker && currentDualExchange
                      ? currentDualExchange.text
                      : null;
                  const spokenVisibleChars = selectedDualInterrupt ? undefined : dualTypedChars;

                  return (
                    <div
                      key={slot}
                      className={`relative rounded-2xl overflow-hidden border-2 transition-all duration-300 flex items-end bg-gradient-to-b from-[#1e1233] via-[#120a21] to-[#07040e] ${
                        isActiveSpeaker
                          ? slot === 'top'
                            ? 'border-[#ec4899] shadow-[0_0_28px_rgba(236,72,153,0.45)]'
                            : 'border-amber-400 shadow-[0_0_28px_rgba(245,158,11,0.4)]'
                          : 'border-white/15 opacity-85'
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_22%,rgba(168,85,247,0.2),transparent_68%)] pointer-events-none"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-transparent to-black/35 pointer-events-none" />

                      {/* Transparent PNG Character Cutout Over Cohesive Dark Studio Backdrop */}
                      <div className="absolute inset-0 flex items-end justify-center pt-5 pointer-events-none">
                        <CastPortraitImg
                          characterId={charId}
                          alt={charName}
                          seasonNumber={activeSeason}
                          equippedOutfitId={relationships[charId]?.activeOutfitId}
                          transparentCutout
                          cutoutCropMode="bust"
                          className={`h-full w-auto max-w-full object-contain object-bottom transition-transform duration-300 ${
                            isActiveSpeaker ? 'scale-[1.03]' : 'scale-100'
                          }`}
                        />
                      </div>

                      {/* Top Corner Name Badge */}
                      <div className="absolute top-2 inset-x-2.5 flex items-center justify-between z-10">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10.5px] font-black uppercase tracking-wide border ${
                            slot === 'top'
                              ? 'bg-[#ec4899]/85 border-pink-300/60 text-white'
                              : 'bg-amber-500/85 border-amber-200/60 text-[#120b1c]'
                          }`}
                        >
                          {charName}
                        </span>
                      </div>

                      {/* Active Subtitle Caption Inside Frame (Tap once to finish typing, tap again to advance) */}
                      {fullSpokenText && (
                        <div
                          onClick={handleTapDualCallDialogue}
                          className="relative z-10 w-full m-2 px-3 py-2 rounded-xl bg-black/80 backdrop-blur-md border border-white/15 text-xs text-white leading-snug cursor-pointer"
                        >
                          “<CurseStyledText text={fullSpokenText} visibleChars={spokenVisibleChars} />”
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Dual Call Interactive Action Deck */}
              <div className="shrink-0 p-3 bg-[#0f091b] border-t border-white/12 space-y-2">
                {impactToast && (
                  <div className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-[10.5px] font-extrabold text-amber-100 text-center">
                    {impactToast}
                  </div>
                )}

                {selectedDualInterrupt ? (
                  <div className="space-y-2">
                    <div className="rounded-xl bg-[#ec4899]/20 border border-[#ec4899]/50 px-3 py-1.5 text-[11px] text-white">
                      <span className="font-black text-[#f472b6] mr-1">You Jumped In:</span>“
                      <CurseStyledText text={selectedDualInterrupt.playerLine} />”
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {!activeCall.teaExposed && (
                        <button
                          type="button"
                          onClick={() => {
                            handleExposeDualCallTea(activeCall);
                            handleDeclineOrEndCall(false);
                            onOpenFromBanner('feed');
                          }}
                          className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#120b1c] font-black text-xs cursor-pointer"
                        >
                          Expose on Tea Feed
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeclineOrEndCall(false)}
                        className={`py-2.5 px-3 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-black text-xs cursor-pointer ${
                          activeCall.teaExposed ? 'col-span-2' : ''
                        }`}
                      >
                        End Call &amp; Continue
                      </button>
                    </div>
                  </div>
                ) : showDualInterruptMenu && activeCall.interruptChoices ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#f472b6]">
                        Jump In &amp; Interrupt Call:
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowDualInterruptMenu(false)}
                        className="text-[10px] font-bold text-slate-400 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                    {activeCall.interruptChoices.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => handleSelectDualInterrupt(ch)}
                        className="w-full text-left rounded-xl bg-[#1c1230] hover:bg-[#2b1a4a] border border-[#ec4899]/45 px-3 py-2 cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10.5px] font-black uppercase text-amber-300">
                            {ch.label}
                          </span>
                          <span className="text-[9.5px] font-bold text-pink-200">
                            +{ch.cloutDelta} Clout
                          </span>
                        </div>
                        <p className="text-[11px] text-white/95 mt-0.5 leading-snug">
                          “<CurseStyledText text={ch.playerLine} />”
                        </p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      {!activeCall.teaRecorded ? (
                        <button
                          type="button"
                          onClick={handleRecordDualCallTea}
                          className="py-2.5 px-3 rounded-xl bg-[#1d1330] hover:bg-[#2a1a45] border border-amber-400/55 text-amber-200 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Radio className="w-3.5 h-3.5 text-rose-400" />
                          <span>Listen In / Record Tea</span>
                        </button>
                      ) : !activeCall.teaExposed ? (
                        <button
                          type="button"
                          onClick={() => handleExposeDualCallTea(activeCall)}
                          className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#120b1c] font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>Expose on Tea Feed</span>
                        </button>
                      ) : (
                        <div className="py-2.5 px-3 rounded-xl bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 font-extrabold text-xs flex items-center justify-center">
                          Exposed on Feed ✓
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.unlock();
                          soundEngine.playDialogueAdvance();
                          setShowDualInterruptMenu(true);
                        }}
                        className="py-2.5 px-3 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>Jump In &amp; Speak</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* D. ACTIVE GROUP FACETIME / VIDEO CALL (Multi-Pane 2x2 or 3-Way Grid With Live Expression Swaps) */}
          {activeCall.status === 'active' && activeCall.mode === 'group_video_call' && (
            <div className="w-full max-w-[470px] h-[min(92dvh,820px)] rounded-[32px] bg-[#080510] border-2 border-amber-400/60 shadow-[0_0_85px_rgba(236,72,153,0.38)] overflow-hidden flex flex-col">
              {/* Top Group FaceTime Control Bar */}
              <div className="shrink-0 px-3.5 py-2.5 bg-[#0e081a] border-b border-white/12 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded bg-gradient-to-r from-[#ec4899] to-amber-500 text-white text-[9.5px] font-black tracking-wider uppercase animate-pulse shrink-0">
                    GROUP VIDEO
                  </span>
                  <span className="text-[10.5px] font-extrabold text-amber-200 truncate">
                    {activeCall.groupCallTag || 'LIVE FACETIME'}
                  </span>
                  <span className="text-[10.5px] font-mono-num text-slate-300 shrink-0">
                    {formatCallDuration(callSeconds)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playDialogueAdvance();
                      setGroupMicMuted((m) => !m);
                    }}
                    aria-label={groupMicMuted ? 'Unmute mic' : 'Mute mic'}
                    className={`w-7 h-7 rounded-full flex items-center justify-center border cursor-pointer ${
                      groupMicMuted
                        ? 'bg-rose-500/25 border-rose-400/60 text-rose-200'
                        : 'bg-white/10 border-white/15 text-white'
                    }`}
                  >
                    {groupMicMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playDialogueAdvance();
                      setGroupCamOff((c) => !c);
                    }}
                    aria-label={groupCamOff ? 'Turn camera on' : 'Turn camera off'}
                    className={`w-7 h-7 rounded-full flex items-center justify-center border cursor-pointer ${
                      groupCamOff
                        ? 'bg-rose-500/25 border-rose-400/60 text-rose-200'
                        : 'bg-white/10 border-white/15 text-white'
                    }`}
                  >
                    {groupCamOff ? (
                      <VideoOff className="w-3.5 h-3.5" />
                    ) : (
                      <Video className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeclineOrEndCall(false)}
                    className="px-2.5 py-1 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[10.5px] font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <PhoneOff className="w-3 h-3" />
                    <span>Leave</span>
                  </button>
                </div>
              </div>

              {/* MULTI-PANE VIDEO CAMERA GRID (2x2 or 3-Way Split-Screen) */}
              {(() => {
                const participants = activeCall.groupParticipants || [];
                const isThreeWay = activeCall.groupLayout === '3way' || participants.length === 3;
                const exchangesLen = activeCall.groupExchanges?.length || 0;
                const isFinalExchange = groupExchangeIndex >= Math.max(0, exchangesLen - 1);

                return (
                  <>
                    <div
                      className={`flex-1 min-h-0 grid grid-cols-2 ${
                        isThreeWay ? 'grid-rows-2' : 'grid-rows-2'
                      } gap-2 p-2 bg-black`}
                    >
                      {participants.map((p, idx) => {
                        const reactionForP = selectedGroupChoice?.reactions.find(
                          (r) => r.speakerId === p.characterId
                        );
                        const isActiveSpeaker = selectedGroupChoice
                          ? Boolean(reactionForP)
                          : currentGroupExchange?.speakerId === p.characterId;

                        const activeEmotion: EmotionState = reactionForP
                          ? reactionForP.emotion
                          : isActiveSpeaker && currentGroupExchange
                            ? currentGroupExchange.emotion
                            : p.initialEmotion;

                        const exprMeta =
                          EMOTION_EXPRESSION_META[activeEmotion] ||
                          EMOTION_EXPRESSION_META.confident;

                        const fullCaptionText = reactionForP
                          ? reactionForP.text
                          : isActiveSpeaker && currentGroupExchange
                            ? currentGroupExchange.text
                            : null;
                        const captionVisibleChars = reactionForP ? undefined : groupTypedChars;

                        const spanClass = isThreeWay && idx === 2 ? 'col-span-2' : '';

                        return (
                          <div
                            key={p.characterId}
                            className={`relative rounded-2xl overflow-hidden border-2 transition-all duration-300 flex items-end bg-gradient-to-b from-[#1e1233] via-[#130b22] to-[#080510] ${spanClass} ${
                              isActiveSpeaker
                                ? 'b2b-video-speaker-glow border-amber-400 z-10'
                                : 'border-white/15 opacity-85'
                            }`}
                          >
                            {/* Cohesive Dark Studio Gradient Backdrop (Zero Solid White/Gray Boxes) */}
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_22%,rgba(168,85,247,0.18),transparent_68%)] pointer-events-none"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/35 pointer-events-none" />

                            {/* Transparent PNG Character Sprite Over Dark Studio Backdrop */}
                            <div className="absolute inset-0 flex items-end justify-center pt-5 pointer-events-none">
                              <CastPortraitImg
                                characterId={p.characterId}
                                alt={p.name}
                                seasonNumber={activeSeason}
                                equippedOutfitId={relationships[p.characterId]?.activeOutfitId}
                                isFightScene={activeEmotion === 'angry'}
                                transparentCutout
                                cutoutCropMode="bust"
                                className={`h-full w-auto max-w-full object-contain object-bottom transition-all duration-300 ${
                                  isActiveSpeaker ? exprMeta.portraitMotion : 'scale-100'
                                }`}
                              />
                            </div>

                            {/* Top Corner Name + Live Expression Swap Pill */}
                            <div className="absolute top-1.5 inset-x-2 flex items-center justify-between gap-1 z-10">
                              <span className="px-1.5 py-0.5 rounded-md bg-black/75 border border-white/20 text-[10px] font-black text-white truncate max-w-[54%]">
                                {p.name}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wide shrink-0 ${exprMeta.badgeClass}`}
                              >
                                {exprMeta.label}
                              </span>
                            </div>

                            {/* Room Label */}
                            {!fullCaptionText && (
                              <div className="relative z-10 w-full px-2 pb-1.5 flex items-center justify-between">
                                <span className="px-1.5 py-0.5 rounded bg-black/65 text-[9px] font-bold text-slate-300 truncate">
                                  {p.roomLabel}
                                </span>
                              </div>
                            )}

                            {/* Active Speaker Real-Time Caption Inside Camera Frame (Tap once to finish typing, tap again to advance) */}
                            {fullCaptionText && (
                              <div
                                onClick={handleTapGroupCallDialogue}
                                className="relative z-10 w-full m-1.5 px-2.5 py-1.5 rounded-xl bg-black/82 backdrop-blur-md border border-amber-400/50 text-[11px] text-white leading-snug shadow-lg cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-2 mb-0.5">
                                  <span className="text-[9px] font-black uppercase tracking-wider text-amber-300">
                                    {p.roomLabel}
                                  </span>
                                </div>
                                <p>
                                  “<CurseStyledText text={fullCaptionText} visibleChars={captionVisibleChars} />”
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Group FaceTime Interactive Bottom Deck */}
                    <div className="shrink-0 p-3 bg-[#0f091b] border-t border-white/12 space-y-2 max-h-[40%] overflow-y-auto">
                      {impactToast && (
                        <div className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-[10.5px] font-extrabold text-amber-100 text-center">
                          {impactToast}
                        </div>
                      )}

                      {selectedGroupChoice ? (
                        <div className="space-y-2">
                          <div className="rounded-xl bg-[#ec4899]/20 border border-[#ec4899]/50 px-3 py-1.5 text-[11px] text-white">
                            <span className="font-black text-amber-300 mr-1">You Said:</span>“
                            <CurseStyledText text={selectedGroupChoice.playerLine} />”
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeclineOrEndCall(false)}
                            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#ec4899] to-amber-500 hover:brightness-110 text-white font-black text-xs uppercase tracking-wider cursor-pointer"
                          >
                            End Group FaceTime &amp; Return to Episode
                          </button>
                        </div>
                      ) : !isFinalExchange ? (
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-[10.5px] font-bold text-slate-300">
                            Live Cast Beat {groupExchangeIndex + 1} of {exchangesLen}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleTapGroupCallDialogue}
                              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-extrabold cursor-pointer"
                            >
                              Next Speaker →
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.unlock();
                                soundEngine.playDialogueAdvance();
                                setGroupExchangeIndex(Math.max(0, exchangesLen - 1));
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white text-[11px] font-black cursor-pointer"
                            >
                              Speak Now
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 text-center">
                            Take Over the Group FaceTime:
                          </div>
                          {(activeCall.groupChoices || []).map((choice) => (
                            <button
                              key={choice.id}
                              type="button"
                              onClick={() => handleSelectGroupVideoChoice(choice)}
                              className="w-full text-left rounded-xl bg-[#1d1232] hover:bg-[#2b1a4b] border border-amber-400/45 hover:border-amber-300 px-3 py-2 transition-all active:scale-[0.99] cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10.5px] font-black uppercase text-[#f472b6]">
                                  {choice.label}
                                </span>
                                <span className="text-[9.5px] font-bold text-amber-300 shrink-0">
                                  +{choice.cloutDelta} Clout
                                  {choice.cashDelta ? ` · ${formatCashDelta(choice.cashDelta)}` : ''}
                                </span>
                              </div>
                              <p className="text-[11px] text-white/95 mt-0.5 leading-snug">
                                “<CurseStyledText text={choice.playerLine} />”
                              </p>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}
    </>
  );
};
