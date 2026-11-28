import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crown,
  Flame,
  MessageSquare,
  Send,
  Shield,
  Smile,
  Sparkles,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { CAST_ROSTER } from '../data/charactersAndVoices';
import { ILLUSTRATED_2D_SPRITES } from '../data/illustratedCharacterSprites';
import { audioEngine } from '../services/audioAndVoice';
import { sanitizeCharacterPortraitUrl } from '../services/customPortraitStorage';
import { enforceMildProfanityFilter } from '../utils/dialogueContentFilter';
import { fetchWithTimeout } from '../utils/qaFailsafes';

interface ChatMessage {
  id: string;
  channel: string;
  userId: string;
  username: string;
  userAvatar: string;
  userBadge: string;
  text: string;
  createdAt: number;
  reactions: Record<string, number>;
}

interface ChatChannel {
  id: string;
  name: string;
  description: string;
  icon: string;
}

const BADGES = [
  '👑 Executive Producer VIP',
  '💅 Bad Girl Veteran',
  '🔥 Chaos Coordinator',
  '💣 Strategy Master',
  '💎 Mogul Insider',
  '🍿 Live Shade Commentator',
];

const AVATARS = [
  { label: 'Carmen', url: ILLUSTRATED_2D_SPRITES.carmen },
  { label: 'Tyshea (EP)', url: ILLUSTRATED_2D_SPRITES.monique },
  { label: 'Saige', url: ILLUSTRATED_2D_SPRITES.saige },
  { label: 'Keisha', url: ILLUSTRATED_2D_SPRITES.keisha },
  { label: 'Raven', url: ILLUSTRATED_2D_SPRITES.raven },
  { label: 'Tatiana', url: ILLUSTRATED_2D_SPRITES.tatiana },
];

interface PlayerCommunityChatModalProps {
  onClose: () => void;
}

export const PlayerCommunityChatModal: React.FC<PlayerCommunityChatModalProps> = ({
  onClose,
}) => {
  const [channels, setChannels] = useState<ChatChannel[]>([
    {
      id: 'general-mansion',
      name: '#general-mansion',
      description: 'Live mansion chatter & Executive Producer discussions',
      icon: '👑',
    },
    {
      id: 'episode-reactions',
      name: '#episode-reactions',
      description: 'Real-time reactions to choices & confrontations',
      icon: '📺',
    },
    {
      id: 'alliances-beef',
      name: '#alliances-beef',
      description: 'Secret alliance whispers & fight breakdowns',
      icon: '🔥',
    },
    {
      id: 'elimination-watch',
      name: '#elimination-watch',
      description: 'Episode 12 chopping block forecasts & entrance watch',
      icon: '💣',
    },
  ]);
  const [activeChannel, setActiveChannel] = useState<string>('general-mansion');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [onlineCount, setOnlineCount] = useState<number>(64);
  const [inputText, setInputText] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const sendLockRef = useRef<boolean>(false);

  // User Profile
  const [userId, setUserId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('bgm_chat_user_id');
      if (saved) return saved;
    } catch {}
    const newId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      localStorage.setItem('bgm_chat_user_id', newId);
    } catch {}
    return newId;
  });

  const [username, setUsername] = useState<string>(() => {
    try {
      return localStorage.getItem('bgm_chat_username') || 'ExecutiveProducer';
    } catch {
      return 'ExecutiveProducer';
    }
  });

  const [userBadge, setUserBadge] = useState<string>(() => {
    try {
      return localStorage.getItem('bgm_chat_badge') || BADGES[0];
    } catch {
      return BADGES[0];
    }
  });

  const [userAvatar, setUserAvatar] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('bgm_chat_avatar');
      return saved ? sanitizeCharacterPortraitUrl('', saved) : AVATARS[0].url;
    } catch {
      return AVATARS[0].url;
    }
  });

  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch channels & online stats
  useEffect(() => {
    const fetchChannels = async () => {
      try {
        const res = await fetch('/api/chat/channels');
        if (res.ok) {
          const data = await res.json();
          if (data.channels) setChannels(data.channels);
          if (data.onlineCount) setOnlineCount(data.onlineCount);
        }
      } catch {
        // ignore
      }
    };
    fetchChannels();
  }, []);

  // Sync profile to backend
  useEffect(() => {
    const syncProfile = async () => {
      try {
        await fetch('/api/chat/account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, username, userAvatar, userBadge }),
        });
        localStorage.setItem('bgm_chat_username', username);
        localStorage.setItem('bgm_chat_badge', userBadge);
        localStorage.setItem('bgm_chat_avatar', userAvatar);
      } catch {}
    };
    syncProfile();
  }, [userId, username, userAvatar, userBadge]);

  // Fetch messages for active channel
  const loadMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/chat/messages?channel=${encodeURIComponent(activeChannel)}&limit=60`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      }
    } catch {}
  }, [activeChannel]);

  useEffect(() => {
    loadMessages();
    const interval = window.setInterval(loadMessages, 3500);
    return () => window.clearInterval(interval);
  }, [loadMessages]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = enforceMildProfanityFilter(inputText.trim());
    if (!trimmed || isSending || sendLockRef.current) return;

    sendLockRef.current = true;
    setIsSending(true);
    setChatError(null);
    setInputText('');
    try {
      audioEngine.playCashChime();
      const res = await fetchWithTimeout(
        '/api/chat/send',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channel: activeChannel,
            userId,
            username,
            userAvatar,
            userBadge,
            text: trimmed,
          }),
        },
        10000
      );
      if (res.ok) {
        const data = await res.json();
        if (data.message) {
          setMessages((prev) => [...prev, data.message]);
        }
      } else {
        setInputText(trimmed);
        setChatError('Message could not be sent right now. Please try again.');
      }
    } catch {
      setInputText(trimmed);
      setChatError('Connection timed out while sending message. Please check your internet and retry.');
    } finally {
      setIsSending(false);
      sendLockRef.current = false;
    }
  };

  const handleReact = async (messageId: string, emoji: string) => {
    try {
      audioEngine.playCashChime();
      const res = await fetch('/api/chat/react', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageId, reaction: emoji }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, reactions: data.reactions } : m
          )
        );
      }
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-4xl h-[92dvh] max-h-[820px] rounded-3xl bg-gradient-to-b from-[#191128] via-[#120a1f] to-[#0d0717] border border-[#ec4899]/30 flex flex-col overflow-hidden shadow-2xl">
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#ec4899] to-amber-400 p-0.5 flex items-center justify-center shadow-lg">
              <div className="w-full h-full rounded-[14px] bg-[#120a1f] flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-[#f472b6]" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-display font-black text-white">
                  Baddies to Boardrooms Player Lounge
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-bold text-emerald-300 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {onlineCount} Online
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Live backend messaging with real reality-TV community players
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditingProfile((p) => !p)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 transition-colors"
            >
              <img
                src={userAvatar}
                alt={username}
                referrerPolicy="no-referrer"
                className="w-4 h-4 rounded-full object-cover"
              />
              <span className="hidden sm:inline">{username}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Profile Customizer Modal / Drawer */}
        {isEditingProfile && (
          <div className="p-4 bg-[#211636] border-b border-white/10 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-200">
              <span>Customize Your Player Identity & Badge</span>
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="text-[#f472b6] hover:underline"
              >
                Done
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  Player Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.slice(0, 24))}
                  className="w-full px-3 py-1.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white focus:outline-none focus:border-[#ec4899]"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  Community Badge
                </label>
                <select
                  value={userBadge}
                  onChange={(e) => setUserBadge(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white focus:outline-none focus:border-[#ec4899]"
                >
                  {BADGES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  Player Avatar
                </label>
                <div className="flex items-center gap-2">
                  {AVATARS.map((av) => (
                    <button
                      key={av.label}
                      type="button"
                      onClick={() => setUserAvatar(av.url)}
                      className={`w-7 h-7 rounded-full overflow-hidden border-2 transition-all ${
                        userAvatar === av.url
                          ? 'border-[#ec4899] scale-110'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                      title={av.label}
                    >
                      <img
                        src={av.url}
                        alt={av.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Channel Navigation Pills */}
        <div className="px-4 py-2.5 bg-black/20 border-b border-white/10 flex items-center gap-2 overflow-x-auto scrollbar-none">
          {channels.map((ch) => {
            const isActive = activeChannel === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  audioEngine.playCashChime();
                  setActiveChannel(ch.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#ec4899] text-white shadow-md'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                <span>{ch.icon}</span>
                <span>{ch.name}</span>
              </button>
            );
          })}
        </div>

        {/* Message Feed */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3.5 scrollbar-thin">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 p-8 space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-500 opacity-50" />
              <p className="text-sm font-bold">No messages in this channel yet.</p>
              <p className="text-xs text-slate-500">
                Be the first player to start the discussion!
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.userId === userId;
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 text-xs ${
                    isMine ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <img
                    src={sanitizeCharacterPortraitUrl('', msg.userAvatar || ILLUSTRATED_2D_SPRITES.carmen)}
                    alt={msg.username}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0 self-start"
                  />
                  <div
                    className={`max-w-[78%] rounded-2xl p-3 space-y-1.5 ${
                      isMine
                        ? 'bg-gradient-to-br from-[#db2777]/80 to-[#ec4899]/70 text-white border border-[#ec4899]/50'
                        : 'bg-white/10 text-slate-200 border border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2 flex-wrap text-[11px]">
                      <span className="font-extrabold text-white">
                        {msg.username}
                      </span>
                      {msg.userBadge && (
                        <span className="px-1.5 py-0.2 rounded bg-black/30 border border-white/10 text-[9px] text-amber-300 font-bold">
                          {msg.userBadge}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 ml-auto">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <p className="text-sm font-medium leading-relaxed break-words">
                      {msg.text}
                    </p>

                    {/* Reactions Bar */}
                    <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                      {['🔥', '👑', '💀', '💅', '💣'].map((emoji) => {
                        const count = msg.reactions?.[emoji] || 0;
                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => handleReact(msg.id, emoji)}
                            className={`px-1.5 py-0.5 rounded-lg text-[11px] font-bold border transition-transform hover:scale-110 ${
                              count > 0
                                ? 'bg-black/40 border-amber-400/40 text-amber-300'
                                : 'bg-black/20 border-white/10 text-slate-400 hover:text-white'
                            }`}
                          >
                            <span>{emoji}</span>
                            {count > 0 && <span className="ml-1 text-[10px]">{count}</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {chatError && (
          <div className="px-4 py-2 bg-rose-950/75 border-t border-rose-500/40 text-xs font-semibold text-rose-200 flex items-center justify-between gap-2">
            <span>{chatError}</span>
            <button
              type="button"
              onClick={() => setChatError(null)}
              className="text-rose-300 hover:text-white text-[11px] font-bold shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Message Input Bar */}
        <form
          onSubmit={handleSendMessage}
          className="p-3 bg-black/40 border-t border-white/10 flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Message ${activeChannel}...`}
            className="flex-1 px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#ec4899]"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isSending}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#ec4899] to-[#db2777] hover:from-[#f472b6] hover:to-[#ec4899] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm flex items-center gap-1.5 shadow-lg transition-all"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
