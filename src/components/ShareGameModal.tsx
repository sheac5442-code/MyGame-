import React, { useMemo, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  MessageSquare,
  Send,
  Share2,
  Smartphone,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import { EpisodeData, SeasonMeta } from '../types/game';

interface ShareGameModalProps {
  isOpen: boolean;
  activeSeason: number;
  activeSeasonMeta: SeasonMeta;
  activeEpisode?: EpisodeData | null;
  onClose: () => void;
}

const CANONICAL_SHARED_URL =
  'https://ais-pre-bjdutuzluxvfn2talf2fvt-233443255008.us-east1.run.app';

function resolvePlayableShareUrl(): string {
  if (typeof window === 'undefined' || !window.location) return CANONICAL_SHARED_URL;
  try {
    const { hostname, origin, pathname } = window.location;
    if (
      !hostname ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.startsWith('ais-dev-')
    ) {
      return CANONICAL_SHARED_URL;
    }
    return `${origin}${pathname}`;
  } catch {
    return CANONICAL_SHARED_URL;
  }
}

export const ShareGameModal: React.FC<ShareGameModalProps> = ({
  isOpen,
  activeSeason,
  activeSeasonMeta,
  activeEpisode,
  onClose,
}) => {
  const shareUrl = useMemo(() => resolvePlayableShareUrl(), []);

  const epTag = activeEpisode
    ? `Season ${activeSeason} Episode ${activeEpisode.episodeInSeason} ("${activeEpisode.title}")`
    : `Season ${activeSeason} ("${activeSeasonMeta.title}")`;

  const messagePresets = useMemo(
    () => [
      {
        id: 'friends_family',
        label: 'Friends & Family',
        text: `Come play Baddies to Boardrooms: Reality TV Story Game with me! Pick your alliances, build your empire from the mansion to the C-suite, and survive 25 seasons of drama:`,
      },
      {
        id: 'current_drama',
        label: 'Current Episode Tea',
        text: `The Boardroom Tea in ${epTag} on Baddies to Boardrooms is WILD! Watch the receipts drop and make your own storyline choices here:`,
      },
      {
        id: 'challenge',
        label: 'Challenge Squad',
        text: `Think you could go from Baddies to Boardrooms without getting voted out?! Step into the foyer and test your strategy across 300 episodes:`,
      },
    ],
    [epTag]
  );

  const [selectedPresetId, setSelectedPresetId] = useState<string>('friends_family');
  const [customMessage, setCustomMessage] = useState<string>(
    messagePresets[0].text
  );
  const [copiedType, setCopiedType] = useState<'link' | 'full' | null>(null);
  const [nativeStatus, setNativeStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const fullShareText = `${customMessage.trim()} ${shareUrl}`;
  const shareTitle = 'Baddies to Boardrooms: Reality TV Story Game';

  const copyTextSafely = async (value: string, type: 'link' | 'full') => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2400);
    } catch {
      setNativeStatus('Copy blocked by browser—select and copy the link above.');
    }
  };

  const handleNativeDeviceShare = async () => {
    setNativeStatus(null);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: customMessage.trim(),
          url: shareUrl,
        });
        setNativeStatus('Shared successfully!');
        return;
      } catch (err) {
        const name = (err as Error)?.name || '';
        if (name === 'AbortError') return;
      }
    }
    await copyTextSafely(fullShareText, 'full');
    setNativeStatus(
      'Invite copied! Pick any app below or paste straight into Instagram, TikTok, Snapchat, or group chat.'
    );
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(customMessage.trim());
  const encodedFull = encodeURIComponent(fullShareText);
  const encodedTitle = encodeURIComponent(shareTitle);

  const socialChannels: Array<{
    id: string;
    name: string;
    subtitle: string;
    href: string;
    bgClass: string;
    icon: React.ReactNode;
    copyNotice?: string;
  }> = [
    {
      id: 'instagram',
      name: 'Instagram',
      subtitle: 'Story, Reel & DMs',
      href: 'https://www.instagram.com/',
      bgClass: 'from-fuchsia-600/35 via-pink-600/30 to-amber-500/30 border-pink-400/55 hover:border-pink-300 text-pink-100',
      icon: <Camera className="w-4 h-4 text-pink-300" />,
      copyNotice:
        'Caption & playable link copied! Paste straight into your Instagram Story link sticker, Reel caption, Bio, or DM.',
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      subtitle: 'Video, Bio & Chat',
      href: 'https://www.tiktok.com/',
      bgClass: 'from-cyan-500/30 via-slate-900/60 to-rose-600/30 border-cyan-400/55 hover:border-cyan-300 text-cyan-100',
      icon: <Video className="w-4 h-4 text-cyan-300" />,
      copyNotice:
        'Caption & playable link copied! Paste straight into your TikTok caption, comments, Bio, or DMs.',
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      subtitle: 'Chats & Groups',
      href: `https://wa.me/?text=${encodedFull}`,
      bgClass: 'from-emerald-600/25 to-green-700/25 border-emerald-400/40 hover:border-emerald-300 text-emerald-200',
      icon: <MessageCircle className="w-4 h-4 text-emerald-300" />,
    },
    {
      id: 'facebook',
      name: 'Facebook',
      subtitle: 'Feed & Story',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
      bgClass: 'from-blue-600/25 to-indigo-700/25 border-blue-400/40 hover:border-blue-300 text-blue-200',
      icon: <Users className="w-4 h-4 text-blue-300" />,
    },
    {
      id: 'x',
      name: 'X / Twitter',
      subtitle: 'Post the Tea',
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      bgClass: 'from-slate-700/40 to-zinc-800/40 border-white/25 hover:border-white/50 text-white',
      icon: <Send className="w-4 h-4 text-slate-200" />,
    },
    {
      id: 'threads',
      name: 'Threads',
      subtitle: 'Social Post',
      href: `https://www.threads.net/intent/post?text=${encodedFull}`,
      bgClass: 'from-fuchsia-600/25 to-purple-800/25 border-fuchsia-400/40 hover:border-fuchsia-300 text-fuchsia-200',
      icon: <Sparkles className="w-4 h-4 text-fuchsia-300" />,
    },
    {
      id: 'telegram',
      name: 'Telegram',
      subtitle: 'Channels & Friends',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      bgClass: 'from-sky-600/25 to-cyan-700/25 border-sky-400/40 hover:border-sky-300 text-sky-200',
      icon: <Send className="w-4 h-4 text-sky-300" />,
    },
    {
      id: 'reddit',
      name: 'Reddit',
      subtitle: 'Gaming & TV Subs',
      href: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`,
      bgClass: 'from-orange-600/25 to-red-700/25 border-orange-400/40 hover:border-orange-300 text-orange-200',
      icon: <MessageSquare className="w-4 h-4 text-orange-300" />,
    },
    {
      id: 'sms',
      name: 'Text / SMS',
      subtitle: 'Friends & Family',
      href: `sms:?&body=${encodedFull}`,
      bgClass: 'from-pink-600/25 to-rose-700/25 border-pink-400/40 hover:border-pink-300 text-pink-200',
      icon: <Smartphone className="w-4 h-4 text-pink-300" />,
    },
    {
      id: 'email',
      name: 'Email',
      subtitle: 'Invite Family',
      href: `mailto:?subject=${encodedTitle}&body=${encodedFull}`,
      bgClass: 'from-amber-500/25 to-yellow-700/25 border-amber-400/40 hover:border-amber-300 text-amber-200',
      icon: <Mail className="w-4 h-4 text-amber-300" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-2xl max-h-[92dvh] bg-[#120b1f] border border-[#ec4899]/45 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-[#190f2b] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#ec4899] to-[#8b5cf6] flex items-center justify-center shadow-lg">
              <Share2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-display font-black text-white">
                Share Baddies to Boardrooms
              </h2>
              <p className="text-xs text-slate-300">
                Invite friends, family & followers across every social platform
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Share Modal"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-rose-600 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
          {/* Primary Native All-Apps Share Button */}
          <button
            type="button"
            onClick={handleNativeDeviceShare}
            className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#ec4899] via-[#db2777] to-[#8b5cf6] hover:brightness-110 active:scale-[0.99] text-white font-display font-black text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-xl shadow-[#ec4899]/25 transition-all"
          >
            <Share2 className="w-5 h-5" />
            <span>Share via Device Apps (All Socials, Contacts & AirDrop)</span>
          </button>

          {nativeStatus && (
            <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs font-semibold text-emerald-200 text-center">
              {nativeStatus}
            </div>
          )}

          {/* Playable Game Link + Quick Copy */}
          <div className="bg-[#181029] border border-white/10 rounded-2xl p-4 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#f472b6]">
              Direct Playable Game Link
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-h-[42px] bg-[#0b0713] border border-white/15 rounded-xl px-3 text-xs font-mono-num text-slate-200 focus:outline-none focus:border-[#ec4899]"
              />
              <button
                type="button"
                onClick={() => copyTextSafely(shareUrl, 'link')}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
                  copiedType === 'link'
                    ? 'bg-emerald-500 text-[#07130d]'
                    : 'bg-[#ec4899] hover:bg-[#db2777] text-white'
                }`}
              >
                {copiedType === 'link' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Customizable Invite Message */}
          <div className="bg-[#181029] border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Customize Invite Message
              </span>
              <div className="flex flex-wrap gap-1.5">
                {messagePresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setSelectedPresetId(preset.id);
                      setCustomMessage(preset.text);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                      selectedPresetId === preset.id
                        ? 'bg-[#ec4899] text-white'
                        : 'bg-white/10 hover:bg-white/20 text-slate-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={2}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="w-full bg-[#0b0713] border border-white/15 rounded-xl p-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ec4899]"
            />

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">
                Copy full caption + link for Instagram Stories, TikTok, Snapchat, or Discord:
              </span>
              <button
                type="button"
                onClick={() => copyTextSafely(fullShareText, 'full')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors ${
                  copiedType === 'full'
                    ? 'bg-emerald-500 text-[#07130d]'
                    : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                }`}
              >
                {copiedType === 'full' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied Caption!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Message & Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Direct Social Media & Messaging Links */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Share Directly To Instagram, TikTok, Social Media, Text & Email
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {socialChannels.map((ch) => (
                <a
                  key={ch.id}
                  href={ch.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (ch.copyNotice) {
                      void copyTextSafely(fullShareText, 'full');
                      setNativeStatus(ch.copyNotice);
                    }
                  }}
                  className={`rounded-2xl p-3 bg-gradient-to-br border transition-all hover:scale-[1.02] flex flex-col justify-between gap-2 ${ch.bgClass}`}
                >
                  <div className="flex items-center justify-between">
                    {ch.icon}
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-white">{ch.name}</div>
                    <div className="text-[10px] opacity-80">{ch.subtitle}</div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
