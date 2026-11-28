import React from 'react';
import {
  Award,
  ChevronRight,
  Clapperboard,
  CreditCard,
  Crown,
  DoorOpen,
  Feather,
  Film,
  Globe,
  Heart,
  HelpCircle,
  Home,
  Laugh,
  Layers,
  Lock,
  Pause,
  Play,
  Share2,
  Sliders,
  Sparkles,
  Swords,
  Tv,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CINEMATIC_CUTSCENES } from '../data/cinematicCutscenesData';
import { SeasonMeta } from '../types/game';

interface GameHomeMenuModalProps {
  isOpen: boolean;
  activeSeason: number;
  activeSeasonMeta: SeasonMeta;
  autoPlayEnabled: boolean;
  isMuted: boolean;
  subtitlesEnabled: boolean;
  onClose: () => void;
  onGoToHome: () => void;
  onResumeGame: () => void;
  onOpenEpisodes: () => void;
  onOpenAuditions: () => void;
  onOpenRoster: () => void;
  onOpenFamilies: () => void;
  onOpenPoetsCorner: () => void;
  onOpenComedyStage?: () => void;
  onOpenMissions: () => void;
  onOpenSocialFeed: () => void;
  onOpenSocialNetwork?: () => void;
  socialNetworkUnreadCount?: number;
  onOpenTutorial: () => void;
  onOpenHelpCenter?: () => void;
  onTriggerFight: () => void;
  onTriggerEntrance: () => void;
  onOpenAudioSettings: () => void;
  onToggleAutoPlay: () => void;
  onToggleMute: () => void;
  onToggleSubtitles: () => void;
  onOpenShare: () => void;
  onOpenVipStore?: () => void;
  isVip?: boolean;
  onOpenLegalAgreement?: () => void;
  onOpenCinematicCutscenes?: () => void;
  watchedCutscenesCount?: number;
  onOpenBaddiesAfterDark?: () => void;
  afterDarkNewCount?: number;
  onOpenBehindTheScenes?: () => void;
  btsWatchedCount?: number;
  btsTotalCount?: number;
  hasCompletedAllMainEpisodes?: boolean;
  hasBehindTheScenesAccess?: boolean;
  mainCompletedCount?: number;
  totalMainEpisodes?: number;
}

export const GameHomeMenuModal: React.FC<GameHomeMenuModalProps> = ({
  isOpen,
  activeSeason,
  activeSeasonMeta,
  autoPlayEnabled,
  isMuted,
  subtitlesEnabled,
  onClose,
  onGoToHome,
  onResumeGame,
  onOpenEpisodes,
  onOpenAuditions,
  onOpenRoster,
  onOpenFamilies,
  onOpenPoetsCorner,
  onOpenComedyStage,
  onOpenMissions,
  onOpenSocialFeed,
  onOpenSocialNetwork,
  socialNetworkUnreadCount = 0,
  onOpenTutorial,
  onOpenHelpCenter,
  onTriggerFight,
  onTriggerEntrance,
  onOpenAudioSettings,
  onToggleAutoPlay,
  onToggleMute,
  onToggleSubtitles,
  onOpenShare,
  onOpenVipStore,
  isVip = false,
  onOpenLegalAgreement,
  onOpenCinematicCutscenes,
  watchedCutscenesCount = 0,
  onOpenBaddiesAfterDark,
  afterDarkNewCount = 0,
  onOpenBehindTheScenes,
  btsWatchedCount = 0,
  btsTotalCount = 23,
  hasCompletedAllMainEpisodes = false,
  hasBehindTheScenesAccess = false,
  mainCompletedCount = 0,
  totalMainEpisodes = 300,
}) => {
  if (!isOpen) return null;

  const menuItems = [
    {
      id: 'home',
      label: 'Home Page',
      sublabel: 'Main Dashboard & Season Hub',
      icon: <Home className="w-4 h-4 text-[#ec4899]" />,
      action: () => {
        onGoToHome();
        onClose();
      },
    },
    {
      id: 'play',
      label: 'Resume Show / Episode Reel',
      sublabel: `Continue Season ${activeSeason}: ${activeSeasonMeta.title}`,
      icon: <Play className="w-4 h-4 text-emerald-400 fill-emerald-400" />,
      action: () => {
        onResumeGame();
        onClose();
      },
      highlight: true,
    },
    ...(onOpenCinematicCutscenes
      ? [
          {
            id: 'cinematic_cutscenes',
            label: `Cinematic Story Cutscenes (${watchedCutscenesCount}/${CINEMATIC_CUTSCENES.length})`,
            sublabel: `Watch or replay all ${CINEMATIC_CUTSCENES.length} animated 3D story sequences across 25 seasons`,
            icon: <Clapperboard className="w-4 h-4 text-amber-300" />,
            action: () => {
              onOpenCinematicCutscenes();
              onClose();
            },
          },
        ]
      : []),
    ...(onOpenBaddiesAfterDark
      ? [
          {
            id: 'baddies_after_dark',
            label:
              afterDarkNewCount > 0
                ? `Baddies After Dark TV (${afterDarkNewCount} New)`
                : 'Baddies After Dark TV',
            sublabel: 'Exclusive Episodes, The Hot Seat, Secret Tapes & The Reunion Room',
            icon: <Tv className="w-4 h-4 text-[#f472b6]" />,
            action: () => {
              onOpenBaddiesAfterDark();
              onClose();
            },
          },
        ]
      : []),
    ...(onOpenBehindTheScenes
      ? [
          {
            id: 'behind_the_scenes',
            label: !hasCompletedAllMainEpisodes
              ? 'Behind The Scenes — Unavailable'
              : hasBehindTheScenesAccess
                ? `Behind The Scenes: Untold Stories (${btsWatchedCount}/${btsTotalCount})`
                : 'Behind The Scenes — Unlock ($4.99)',
            sublabel: !hasCompletedAllMainEpisodes
              ? `Complete all 25 seasons (${mainCompletedCount}/${totalMainEpisodes} ep) first · $4.99 expansion`
              : hasBehindTheScenesAccess
                ? 'Exclusive documentary vault, 10 categories, backstories & uncut confessionals'
                : 'All 25 seasons done! $4.99 unlocks all 10 categories, 23 scenes & 56 dossiers',
            icon: !hasCompletedAllMainEpisodes ? (
              <Lock className="w-4 h-4 text-slate-400" />
            ) : (
              <Film className="w-4 h-4 text-[#f472b6]" />
            ),
            action: () => {
              onOpenBehindTheScenes();
              onClose();
            },
          },
        ]
      : []),
    {
      id: 'episodes',
      label: '25-Season Episode Vault',
      sublabel: 'All 300 episodes across Gen 1, 2, 3 & 4',
      icon: <Layers className="w-4 h-4 text-pink-400" />,
      action: () => {
        onOpenEpisodes();
        onClose();
      },
    },
    {
      id: 'roster',
      label: 'Cast Roster & Relationships',
      sublabel: 'Friendships, alliances, rivalries & romance',
      icon: <Users className="w-4 h-4 text-[#f472b6]" />,
      action: () => {
        onOpenRoster();
        onClose();
      },
    },
    {
      id: 'families',
      label: 'Families Directory & Family Tree',
      sublabel: 'Households, mothers, fathers & next-gen kids',
      icon: <Heart className="w-4 h-4 text-amber-300" />,
      action: () => {
        onOpenFamilies();
        onClose();
      },
    },
    {
      id: 'poets_corner',
      label: "The Poet's Corner — Ty & Mary",
      sublabel: 'Spoken-word stage, 35-theme library & reunion archive',
      icon: <Feather className="w-4 h-4 text-amber-300" />,
      action: () => {
        onOpenPoetsCorner();
        onClose();
      },
    },
    ...(onOpenComedyStage
      ? [
          {
            id: 'comedy_stage',
            label: 'Reunion Comedy Stage — Dezi & Letta',
            sublabel: '25-Season Reunion roasts (follows Poetry) & comedy archive',
            icon: <Laugh className="w-4 h-4 text-orange-300" />,
            action: () => {
              onOpenComedyStage();
              onClose();
            },
          },
        ]
      : []),
    {
      id: 'auditions',
      label: 'Pre-Season Auditions & Creator',
      sublabel: 'Create custom 18+ Bad Girls & cast seasons',
      icon: <Video className="w-4 h-4 text-purple-400" />,
      action: () => {
        onOpenAuditions();
        onClose();
      },
    },
    {
      id: 'fight',
      label: 'Fight Cam & House Security',
      sublabel: 'Instant spontaneous mansion showdowns',
      icon: <Swords className="w-4 h-4 text-rose-400" />,
      action: () => {
        onTriggerFight();
        onClose();
      },
    },
    {
      id: 'entrance',
      label: 'Mansion Entrance Cutscene',
      sublabel: 'Watch cinematic red-carpet arrival',
      icon: <DoorOpen className="w-4 h-4 text-amber-300" />,
      action: () => {
        onTriggerEntrance();
        onClose();
      },
    },
    {
      id: 'missions',
      label: 'Continuity Vault & Missions',
      sublabel: 'Permanent decisions, timeline memory & trophies',
      icon: <Award className="w-4 h-4 text-emerald-400" />,
      action: () => {
        onOpenMissions();
        onClose();
      },
    },
    {
      id: 'shade',
      label: 'Social Shade Feed',
      sublabel: 'Fictional viral tweets, comments & shade',
      icon: <Sparkles className="w-4 h-4 text-sky-400" />,
      action: () => {
        onOpenSocialFeed();
        onClose();
      },
    },
    ...(onOpenSocialNetwork
      ? [
          {
            id: 'social_network',
            label: 'Baddies to Boardrooms Social',
            sublabel:
              socialNetworkUnreadCount > 0
                ? `${socialNetworkUnreadCount} unread alerts · DMs, stories, leaks & profiles`
                : 'Cast profiles, DMs, group chats, leaks & rumor mill',
            icon: <Globe className="w-4 h-4 text-[#f472b6]" />,
            action: () => {
              onOpenSocialNetwork();
              onClose();
            },
          },
        ]
      : []),
    ...(onOpenVipStore
      ? [
          {
            id: 'vip_store',
            label: isVip ? 'Full Game Unlocked' : 'Unlock Full Game ($9.99)',
            sublabel: 'Season 1 (Ep 1–12) Free · Unlock All 25 Seasons & 300 Episodes via Stripe',
            icon: <CreditCard className="w-4 h-4 text-amber-300" />,
            action: () => {
              onOpenVipStore();
              onClose();
            },
          },
        ]
      : []),
    {
      id: 'settings',
      label: 'Audio & Voice Studio Settings',
      sublabel: 'Configure speech, sound effects & music volumes',
      icon: <Sliders className="w-4 h-4 text-[#ec4899]" />,
      action: () => {
        onOpenAudioSettings();
        onClose();
      },
    },
    ...(onOpenHelpCenter
      ? [
          {
            id: 'help_center',
            label: 'Help Center & FAQ',
            sublabel: 'Audio fixes, saves, clout, outfits & gameplay help',
            icon: <HelpCircle className="w-4 h-4 text-[#f472b6]" />,
            action: () => {
              onOpenHelpCenter();
              onClose();
            },
          },
        ]
      : []),
    {
      id: 'guide',
      label: 'How to Play (Visual Tutorial)',
      sublabel: '4-step walkthrough of choices & continuity',
      icon: <HelpCircle className="w-4 h-4 text-amber-400" />,
      action: () => {
        onOpenTutorial();
        onClose();
      },
    },
    {
      id: 'share',
      label: 'Share Game (Social, Friends & Family)',
      sublabel: 'Invite anyone via WhatsApp, Facebook, X, Text & more',
      icon: <Share2 className="w-4 h-4 text-[#f472b6]" />,
      action: () => {
        onOpenShare();
        onClose();
      },
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-start animate-in fade-in duration-200">
      {/* Background click-away */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Slide-out Menu Panel */}
      <div className="relative w-full max-w-sm sm:max-w-md h-full bg-[#120a20] border-r border-[#ec4899]/40 flex flex-col shadow-2xl z-10 overflow-hidden text-white">
        {/* Menu Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3 bg-white/5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#ec4899] to-[#8b5cf6] flex items-center justify-center shadow-md">
              <Crown className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="font-display font-black text-sm tracking-tight text-white leading-tight">
                BADDIES TO BOARDROOMS
              </div>
              <div className="text-[10px] font-bold text-[#f472b6] uppercase tracking-wider">
                From the Mansion to the C-Suite
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Current Season Badge */}
        <div className="px-4 py-2.5 bg-[#1b102e] border-b border-white/10 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold text-white">
              S{activeSeason}: {activeSeasonMeta.title}
            </span>
          </div>
          <span className="text-[10px] font-bold text-[#f472b6] bg-[#ec4899]/20 px-2 py-0.5 rounded-full border border-[#ec4899]/40">
            Gen {activeSeasonMeta.generation}
          </span>
        </div>

        {/* Quick Toggles Bar */}
        <div className="px-4 py-2 bg-black/40 border-b border-white/10 grid grid-cols-3 gap-2 text-center text-[11px]">
          <button
            type="button"
            onClick={onToggleAutoPlay}
            className={`p-1.5 rounded-lg font-bold border transition-colors flex items-center justify-center gap-1 ${
              autoPlayEnabled
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                : 'bg-white/5 border-white/10 text-slate-400'
            }`}
          >
            {autoPlayEnabled ? <Play className="w-3 h-3 fill-emerald-400" /> : <Pause className="w-3 h-3" />}
            <span>{autoPlayEnabled ? 'Auto ON' : 'Auto OFF'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`p-1.5 rounded-lg font-bold border transition-colors flex items-center justify-center gap-1 ${
              isMuted
                ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
            }`}
          >
            {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
            <span>{isMuted ? 'Muted' : 'Voice ON'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSubtitles}
            className={`p-1.5 rounded-lg font-bold border transition-colors ${
              subtitlesEnabled
                ? 'bg-[#ec4899]/20 border-[#ec4899]/50 text-[#f472b6]'
                : 'bg-white/5 border-white/10 text-slate-400'
            }`}
          >
            <span>Subs {subtitlesEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Navigation Items List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.action}
              className={`w-full text-left p-2.5 sm:p-3 rounded-xl transition-all flex items-center justify-between gap-3 ${
                item.highlight
                  ? 'bg-gradient-to-r from-[#ec4899] to-[#db2777] text-white font-extrabold shadow-md'
                  : 'bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white border border-white/5 hover:border-white/15'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    item.highlight ? 'bg-white/20' : 'bg-white/10'
                  }`}
                >
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold truncate">{item.label}</div>
                  <div
                    className={`text-[10px] truncate ${
                      item.highlight ? 'text-white/80' : 'text-slate-400'
                    }`}
                  >
                    {item.sublabel}
                  </div>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 shrink-0 ${
                  item.highlight ? 'text-white' : 'text-slate-500'
                }`}
              />
            </button>
          ))}
        </div>

        {/* Menu Footer */}
        <div className="p-3 border-t border-white/10 bg-black/60 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onGoToHome();
                onClose();
              }}
              className="flex-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5"
            >
              <Home className="w-3.5 h-3.5 text-[#ec4899]" />
              <span>Go to Homepage</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onResumeGame();
                onClose();
              }}
              className="flex-1 py-2 px-3 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-xs font-extrabold text-white flex items-center justify-center gap-1.5 shadow"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Resume Game</span>
            </button>
          </div>

          {onOpenLegalAgreement && (
            <div className="text-center pt-0.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLegalAgreement();
                }}
                className="text-[11px] font-bold text-slate-400 hover:text-amber-200 underline underline-offset-4 transition-colors cursor-pointer"
              >
                18+ Legal Notice, Disclaimers &amp; © 2026 Baddies to Boardrooms (B2B.TV)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
