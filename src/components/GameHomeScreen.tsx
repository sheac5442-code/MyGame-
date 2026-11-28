import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CalendarCheck,
  ChevronRight,
  Clapperboard,
  Copyright,
  CreditCard,
  Crown,
  DoorOpen,
  Feather,
  FileText,
  Film,
  Flame,
  Globe,
  Heart,
  HelpCircle,
  Home,
  Laugh,
  Layers,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Shield,
  ShieldAlert,
  Sliders,
  Sparkles,
  Swords,
  Tv,
  Users,
  Video,
  Volume2,
  VolumeX,
  MessageSquare,
  X,
} from 'lucide-react';
import { CAST_ROSTER } from '../data/charactersAndVoices';
import { CINEMATIC_CUTSCENES } from '../data/cinematicCutscenesData';
import { getEpisodesBySeason } from '../data/episodes';
import { GENERATIONS_CATALOG, SEASONS_CATALOG } from '../data/franchiseCatalog';
import { audioEngine } from '../services/audioAndVoice';
import { CastPortraitImg } from './CastPortraitImg';
import { PWAInstallButton } from './PWAInstallButton';
import imgGrandFoyerB2B from '../assets/images/grand_foyer_b2b_1795614892389.webp';
import {
  CharacterId,
  CharacterRelationshipState,
  EpisodeData,
  SeasonMeta,
} from '../types/game';

interface GameHomeScreenProps {
  activeSeason: number;
  activeSeasonMeta: SeasonMeta;
  activeEpisode?: EpisodeData | null;
  cash: number;
  completedEpisodes: number[];
  hasStartedProgress?: boolean;
  relationships: Record<CharacterId, CharacterRelationshipState>;
  autoPlayEnabled: boolean;
  isMuted: boolean;
  subtitlesEnabled: boolean;
  onPlayShow: () => void;
  onStartNewGame: () => void;
  onOpenChat: () => void;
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
  onToggleAutoPlay: () => void;
  onToggleMute: () => void;
  onToggleSubtitles: () => void;
  onSelectSeason: (seasonNumber: number) => void;
  onOpenAudioSettings: () => void;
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
  onOpenDailyMissions?: () => void;
  dailyMissionsClaimableCount?: number;
  dailyStreakDays?: number;
  empirePoints?: number;
}

export const GameHomeScreen: React.FC<GameHomeScreenProps> = ({
  activeSeason,
  activeSeasonMeta,
  activeEpisode,
  cash,
  completedEpisodes,
  hasStartedProgress = true,
  relationships,
  autoPlayEnabled,
  isMuted,
  subtitlesEnabled,
  onPlayShow,
  onStartNewGame,
  onOpenChat,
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
  onToggleAutoPlay,
  onToggleMute,
  onToggleSubtitles,
  onSelectSeason,
  onOpenAudioSettings,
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
  onOpenDailyMissions,
  dailyMissionsClaimableCount = 0,
  dailyStreakDays = 0,
  empirePoints = 0,
}) => {
  const [showAgePolicyModal, setShowAgePolicyModal] = useState(false);

  const currentGen =
    GENERATIONS_CATALOG.find((g) => g.id === activeSeasonMeta.generation) ||
    GENERATIONS_CATALOG[0];

  const activeCastMembers = (activeSeasonMeta.featuredCast || [
    'carmen',
    'jayda',
    'nyx',
    'saige',
  ] as CharacterId[])
    .map((cid: CharacterId) => CAST_ROSTER[cid])
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .slice(0, 4);

  const completedInSeason = getEpisodesBySeason(activeSeason).filter((ep) =>
    completedEpisodes.includes(ep.id)
  ).length;

  return (
    <div className="relative w-full h-[100dvh] overflow-y-auto overflow-x-hidden bg-[#0a0711] text-white custom-scrollbar">
      {/* Background Ambience with Mansion Visual */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30 scale-105 transition-transform duration-1000"
          style={{ backgroundImage: `url(${imgGrandFoyerB2B})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0711]/90 via-[#0a0711]/85 to-[#0a0711]" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-[#ec4899]/15 blur-[120px] rounded-full" />
      </div>

      {/* Main Content Area */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-[calc(4.5rem+env(safe-area-inset-top))] sm:pt-[calc(5.25rem+env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] space-y-8">
        {/* Hero Billboard */}
        <section className="relative rounded-3xl overflow-hidden border border-[#ec4899]/30 bg-gradient-to-r from-[#170e28]/90 via-[#1e1136]/80 to-[#120a20]/90 p-6 sm:p-10 shadow-2xl backdrop-blur-md">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-4 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ec4899]/20 border border-[#ec4899]/40 text-[#f472b6] text-xs font-black uppercase tracking-wider">
                <Crown className="w-3.5 h-3.5 text-amber-300" />
                <span>The #1 Reality TV Story Game · 25 Seasons · 300 Episodes</span>
              </div>

              <div className="space-y-2">
                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-display font-black tracking-tight text-white leading-tight">
                  BADDIES TO <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ec4899] via-[#f472b6] to-amber-300">
                    BOARDROOMS
                  </span>
                </h1>
                <p className="text-xs sm:text-sm font-black uppercase tracking-[0.2em] text-amber-300/90">
                  From the Mansion to the C-Suite · Reality TV Story Game
                </p>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Real reality TV movie-quality drama with a boss arc. Enter with raw reality-TV energy, make strategic choices, build unbreakable sisterhood and brotherhood, survive confrontations, and rise as business owners, founders, and boardroom CEOs across 25 seasons &amp; 4 generations.
                </p>
              </div>

              {/* Current Status Pill */}
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 font-bold text-white flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#ec4899]" />
                  Season {activeSeason}: {activeSeasonMeta.title}
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-[#ec4899]/20 border border-[#ec4899]/40 font-bold text-[#f472b6]">
                  Gen {activeSeasonMeta.generation} · {currentGen.eraSubtitle.split('·')[1]?.trim() || 'Era'}
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 font-bold text-emerald-300">
                  {!hasStartedProgress && activeSeason === 1 && completedInSeason === 0
                    ? 'S1 E1 · Not Started (0/12 Episodes)'
                    : `${completedInSeason}/12 Episodes Completed`}
                </span>
              </div>

              {/* Primary Call to Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {/* 1. Resume Saved Game (only shown once player has started and saved progress) */}
                {hasStartedProgress && (
                  <button
                    type="button"
                    onClick={onPlayShow}
                    className="px-6 sm:px-8 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-[#ec4899] to-[#db2777] hover:from-[#f472b6] hover:to-[#ec4899] text-white font-display font-black text-sm sm:text-base tracking-wide flex items-center gap-2.5 shadow-xl shadow-[#ec4899]/30 hover:scale-[1.02] active:scale-95 transition-all"
                  >
                    <Play className="w-5 h-5 fill-white" />
                    <span>
                      {activeEpisode
                        ? `RESUME S${String(activeSeason).padStart(2, '0')} E${String(activeEpisode.episodeInSeason).padStart(2, '0')} · ${activeEpisode.title}`
                        : `RESUME SEASON ${activeSeason}`}
                    </span>
                  </button>
                )}

                {/* 2. Start New Game (Primary highlighted pink button for new users; secondary reset button once progress exists) */}
                <button
                  type="button"
                  onClick={onStartNewGame}
                  className={
                    hasStartedProgress
                      ? 'px-5 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500/20 to-rose-600/20 hover:from-amber-500/30 hover:to-rose-600/30 border border-amber-400/50 text-amber-200 font-display font-black text-sm tracking-wide flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-lg'
                      : 'px-6 sm:px-8 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-[#ec4899] to-[#db2777] hover:from-[#f472b6] hover:to-[#ec4899] text-white font-display font-black text-sm sm:text-base tracking-wide flex items-center gap-2.5 shadow-xl shadow-[#ec4899]/30 hover:scale-[1.02] active:scale-95 transition-all'
                  }
                  title="Start a brand-new game from Season 1 Episode 1: Keycards & Chandeliers"
                >
                  {hasStartedProgress ? (
                    <RotateCcw className="w-4 h-4 text-amber-300" />
                  ) : (
                    <Play className="w-5 h-5 fill-white" />
                  )}
                  <span>START NEW GAME (S1 E1)</span>
                </button>

                {/* 2B. Daily Missions (3 Auto-Resetting Daily Tasks · Empire Points & VIP Streak) */}
                {onOpenDailyMissions && (
                  <button
                    type="button"
                    onClick={onOpenDailyMissions}
                    className="relative min-h-[44px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#1f1331] via-[#2b1838] to-amber-500/25 hover:from-[#291940] hover:via-[#381f49] hover:to-amber-500/40 border border-amber-400/65 text-amber-100 font-display font-black text-sm tracking-wide flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-amber-500/15"
                    title={`Daily Missions · ${empirePoints.toLocaleString()} Empire Points · ${dailyStreakDays}-Day Streak`}
                  >
                    <CalendarCheck className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>DAILY MISSIONS</span>
                    {dailyMissionsClaimableCount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#0a0711] text-[10.5px] font-black font-mono-num shadow">
                        {dailyMissionsClaimableCount} READY
                      </span>
                    ) : dailyStreakDays > 0 ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/45 text-amber-200 text-[10.5px] font-black font-mono-num">
                        {dailyStreakDays}D
                      </span>
                    ) : null}
                  </button>
                )}

                {/* 2A. Cinematic Story Cutscenes (All 86 Animated Sequences across 25 Seasons) */}
                {onOpenCinematicCutscenes && (
                  <button
                    type="button"
                    onClick={onOpenCinematicCutscenes}
                    className="min-h-[44px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600/35 via-[#ec4899]/25 to-amber-500/25 hover:from-indigo-500/45 hover:via-[#ec4899]/40 hover:to-amber-500/40 border border-indigo-400/55 text-white font-display font-black text-sm tracking-wide flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-lg"
                    title={`Watch or replay all ${CINEMATIC_CUTSCENES.length} animated 3D Cinematic Story Cutscenes across 25 seasons`}
                  >
                    <Clapperboard className="w-4 h-4 text-amber-300" />
                    <span>
                      CINEMATIC CUTSCENES ({watchedCutscenesCount}/{CINEMATIC_CUTSCENES.length})
                    </span>
                  </button>
                )}

                {/* 2A-1B. Exclusive Reality-TV Streaming Network: BADDIES AFTER DARK */}
                {onOpenBaddiesAfterDark && (
                  <button
                    type="button"
                    onClick={onOpenBaddiesAfterDark}
                    className="min-h-[44px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#240b36]/90 via-[#ec4899]/30 to-amber-500/25 hover:from-[#32104b] hover:via-[#ec4899]/45 hover:to-amber-500/40 border border-[#f472b6]/60 text-white font-display font-black text-sm tracking-wide flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-lg"
                    title="Watch Baddies After Dark — Exclusive Episodes, The Hot Seat Interviews, Secret Tapes & The Reunion Room"
                  >
                    <Tv className="w-4 h-4 text-[#f472b6]" />
                    <span>BADDIES AFTER DARK</span>
                    {afterDarkNewCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#0a0711] text-[11px] font-black font-mono-num shadow">
                        {afterDarkNewCount > 99 ? '99+' : `${afterDarkNewCount} NEW`}
                      </span>
                    )}
                  </button>
                )}

                {/* 2A-2. Exclusive Expansion: Behind The Scenes — Unavailable until all 25 seasons (300 ep) complete, then $4.99 */}
                {onOpenBehindTheScenes && (
                  <button
                    type="button"
                    onClick={onOpenBehindTheScenes}
                    className={`min-h-[44px] px-5 py-3.5 rounded-2xl border font-display font-black text-sm tracking-wide flex items-center gap-2 transition-all shadow-lg ${
                      !hasCompletedAllMainEpisodes
                        ? 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-400 cursor-not-allowed'
                        : hasBehindTheScenesAccess
                          ? 'bg-gradient-to-r from-[#22122d] via-[#ec4899]/25 to-amber-500/20 hover:from-[#2d173d] hover:via-[#ec4899]/40 hover:to-amber-500/35 border-amber-300/60 text-white hover:scale-[1.02] active:scale-95'
                          : 'bg-gradient-to-r from-amber-500/25 via-[#ec4899]/25 to-purple-700/30 hover:from-amber-500/40 hover:via-[#ec4899]/35 hover:to-purple-600/40 border-amber-400/60 text-amber-100 hover:scale-[1.02] active:scale-95'
                    }`}
                    title={
                      !hasCompletedAllMainEpisodes
                        ? `Unavailable until all 25 seasons (${totalMainEpisodes} episodes) of Baddies to Boardrooms are completed (${mainCompletedCount}/${totalMainEpisodes})`
                        : hasBehindTheScenesAccess
                          ? 'Behind The Scenes: The Untold Stories — Exclusive Documentary Vault, Backstories & Confessionals'
                          : 'Unlock Behind The Scenes: The Untold Stories ($4.99 — All 10 Categories, 23 Scenes & 56 Cast Dossiers)'
                    }
                  >
                    {!hasCompletedAllMainEpisodes ? (
                      <Lock className="w-4 h-4 text-slate-400" />
                    ) : (
                      <Film className="w-4 h-4 text-amber-300" />
                    )}
                    <span>
                      {!hasCompletedAllMainEpisodes
                        ? `BEHIND THE SCENES · LOCKED (${mainCompletedCount}/${totalMainEpisodes} EP)`
                        : hasBehindTheScenesAccess
                          ? `BEHIND THE SCENES (${btsWatchedCount}/${btsTotalCount})`
                          : 'UNLOCK BEHIND THE SCENES ($4.99)'}
                    </span>
                  </button>
                )}

                {/* 3. Real Player Community Chat */}
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="px-5 py-3.5 rounded-2xl bg-[#25153f]/90 hover:bg-[#341d57] border border-[#f472b6]/40 text-[#f472b6] font-bold text-sm flex items-center gap-2 hover:scale-[1.01] transition-all shadow-md"
                >
                  <MessageSquare className="w-4 h-4 text-[#f472b6]" />
                  <span>Community Lounge</span>
                </button>

                {/* 4. Browse All 25 Seasons */}
                <button
                  type="button"
                  onClick={onOpenEpisodes}
                  className="px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm flex items-center gap-2 hover:scale-[1.01] transition-all"
                >
                  <Layers className="w-4 h-4 text-[#ec4899]" />
                  <span>Browse 25 Seasons</span>
                </button>

                {/* 5. Pre-Season Auditions */}
                <button
                  type="button"
                  onClick={onOpenAuditions}
                  className="px-5 py-3.5 rounded-2xl bg-purple-900/40 hover:bg-purple-900/60 border border-purple-500/40 text-purple-200 font-bold text-sm flex items-center gap-2 hover:scale-[1.01] transition-all"
                >
                  <Video className="w-4 h-4 text-purple-300" />
                  <span>Pre-Season Auditions</span>
                </button>

                {/* 5B. Families Directory */}
                <button
                  type="button"
                  onClick={onOpenFamilies}
                  className="px-5 py-3.5 rounded-2xl bg-rose-950/50 hover:bg-rose-900/60 border border-pink-400/50 text-pink-200 font-bold text-sm flex items-center gap-2 hover:scale-[1.01] transition-all shadow-md"
                >
                  <Home className="w-4 h-4 text-[#f472b6]" />
                  <span>Families</span>
                </button>

                {/* 5C. The Poet's Corner (Ty & Mary) */}
                <button
                  type="button"
                  onClick={onOpenPoetsCorner}
                  className="px-5 py-3.5 rounded-2xl bg-amber-950/50 hover:bg-amber-900/60 border border-amber-400/50 text-amber-200 font-bold text-sm flex items-center gap-2 hover:scale-[1.01] transition-all shadow-md"
                >
                  <Feather className="w-4 h-4 text-amber-300" />
                  <span>The Poet&apos;s Corner</span>
                </button>

                {/* 5C-2. Dezi & Letta Reunion Comedy Stage */}
                {onOpenComedyStage && (
                  <button
                    type="button"
                    onClick={onOpenComedyStage}
                    className="px-5 py-3.5 rounded-2xl bg-orange-950/50 hover:bg-orange-900/60 border border-orange-400/50 text-orange-200 font-bold text-sm flex items-center gap-2 hover:scale-[1.01] transition-all shadow-md"
                  >
                    <Laugh className="w-4 h-4 text-orange-300" />
                    <span>Comedy Stage · Dezi &amp; Letta</span>
                  </button>
                )}

                {/* 5D. The Baddies to Boardrooms Social Network */}
                {onOpenSocialNetwork && (
                  <button
                    type="button"
                    onClick={onOpenSocialNetwork}
                    className="relative px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#ec4899]/25 to-purple-900/50 hover:from-[#ec4899]/40 hover:to-purple-800/60 border border-[#f472b6]/60 text-white font-bold text-sm flex items-center gap-2 hover:scale-[1.01] transition-all shadow-md"
                  >
                    <Globe className="w-4 h-4 text-[#f472b6]" />
                    <span>Boardroom Social Network</span>
                    {socialNetworkUnreadCount > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 rounded-full bg-[#ec4899] text-white text-[10px] font-black font-mono-num">
                        {socialNetworkUnreadCount}
                      </span>
                    )}
                  </button>
                )}

                {/* 6. Share to Social Media, Friends & Family */}
                <button
                  type="button"
                  onClick={onOpenShare}
                  className="px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#ec4899]/25 to-[#8b5cf6]/25 hover:from-[#ec4899]/40 hover:to-[#8b5cf6]/40 border border-[#ec4899]/60 text-white font-extrabold text-sm flex items-center gap-2 hover:scale-[1.02] transition-all shadow-lg"
                >
                  <Share2 className="w-4 h-4 text-[#f472b6]" />
                  <span>Share Game</span>
                </button>

                {/* 7. Full Game Unlock Store (Stripe) */}
                {onOpenVipStore && (
                  <button
                    type="button"
                    onClick={onOpenVipStore}
                    className="px-5 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500/25 via-[#ec4899]/25 to-purple-600/25 hover:from-amber-500/40 hover:via-[#ec4899]/40 hover:to-purple-600/40 border border-amber-400/65 text-amber-100 font-extrabold text-sm flex items-center gap-2 hover:scale-[1.02] transition-all shadow-lg"
                  >
                    <CreditCard className="w-4 h-4 text-amber-300" />
                    <span>{isVip ? 'Full Game Unlocked' : 'Unlock Full Game ($9.99)'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Show Controls Card */}
            <div className="w-full lg:w-80 rounded-2xl bg-black/50 border border-white/15 p-5 space-y-4 shrink-0 shadow-lg">
              <div className="text-xs font-mono-num font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>{isVip ? 'Full Access Active' : 'Show Controls'}</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 text-amber-300" />{' '}
                  {isVip ? 'Full Game Active' : 'Season 1 (Ep 1–12) Free'}
                </span>
              </div>

              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Auto Play:</span>
                  <button
                    type="button"
                    onClick={onToggleAutoPlay}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold border transition-colors ${
                      autoPlayEnabled
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                        : 'bg-white/10 border-white/15 text-slate-300'
                    }`}
                  >
                    {autoPlayEnabled ? 'ENABLED (Auto Pace)' : 'DISABLED (Manual)'}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Dialogue Audio:</span>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold border transition-colors ${
                      isMuted
                        ? 'bg-rose-500/20 border-rose-400/60 text-rose-300'
                        : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                    }`}
                  >
                    {isMuted ? 'MUTED' : 'UNMUTED (Voice On)'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Portals Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl sm:text-2xl font-display font-black text-white">
                Game Portals & Hubs
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Direct access to every system in Baddies to Boardrooms
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Card 1: Episode Vault */}
            <div
              onClick={onOpenEpisodes}
              className="group rounded-2xl p-5 bg-[#150f24]/90 hover:bg-[#201538] border border-white/10 hover:border-[#ec4899] cursor-pointer transition-all duration-200 shadow-md flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-[#ec4899]/20 border border-[#ec4899]/40 flex items-center justify-center text-[#ec4899]">
                  <Layers className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white group-hover:text-[#f472b6] transition-colors flex items-center justify-between">
                  <span>25-Season Episode Vault</span>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-[#f472b6] transition-transform group-hover:translate-x-1" />
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Browse Gen 1 (S1–7), Gen 2 (S8–14), Gen 3 (S15–20), and Gen 4 Next Chapter (S21–25). Play any episode with full continuity memory.
                </p>
              </div>
              <div className="text-[11px] font-bold text-[#f472b6]">
                Explore 300 Episodes →
              </div>
            </div>

            {/* Card 2: Bad Girls Roster */}
            <div
              onClick={onOpenRoster}
              className="group rounded-2xl p-5 bg-[#150f24]/90 hover:bg-[#201538] border border-white/10 hover:border-[#ec4899] cursor-pointer transition-all duration-200 shadow-md flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-300">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white group-hover:text-[#f472b6] transition-colors flex items-center justify-between">
                  <span>Cast Roster & Relationships</span>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-[#f472b6] transition-transform group-hover:translate-x-1" />
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Track respect, loyalty, romance, and fierce rivalries between Jayda, Carmen, Nyx, Diamond, and custom bad girls.
                </p>
              </div>
              <div className="text-[11px] font-bold text-pink-300">
                Check Cast Intel →
              </div>
            </div>

            {/* Card 2B: Families Directory & Family Tree */}
            <div
              onClick={onOpenFamilies}
              className="group rounded-2xl p-5 bg-[#150f24]/90 hover:bg-[#201538] border border-white/10 hover:border-[#f472b6] cursor-pointer transition-all duration-200 shadow-md flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
                  <Home className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white group-hover:text-[#f472b6] transition-colors flex items-center justify-between">
                  <span>Families Directory &amp; Tree</span>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-[#f472b6] transition-transform group-hover:translate-x-1" />
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Explore all 8 standardized households, husbands, and Next-Gen kids including Nylah &ldquo;Nyny&rdquo;, Devon, A&rsquo;miyah &amp; Tyler, Chanel, Zena, Racquel, Priya, and Jayda.
                </p>
              </div>
              <div className="text-[11px] font-bold text-amber-300">
                Open Families Directory →
              </div>
            </div>

            {/* Card 3: Pre-Season Auditions & Creator */}
            <div
              onClick={onOpenAuditions}
              className="group rounded-2xl p-5 bg-[#150f24]/90 hover:bg-[#201538] border border-white/10 hover:border-purple-500 cursor-pointer transition-all duration-200 shadow-md flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300">
                  <Video className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors flex items-center justify-between">
                  <span>Auditions & Custom Bad Girl</span>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-purple-300 transition-transform group-hover:translate-x-1" />
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Create custom 18+ Bad Girls with custom outfits, drip, hometowns, and archetypes. Cast your favorite contenders into the house.
                </p>
              </div>
              <div className="text-[11px] font-bold text-purple-300">
                Audition Studio →
              </div>
            </div>

            {/* Card 4: Fight Cam & House Security */}
            <div
              onClick={onTriggerFight}
              className="group rounded-2xl p-5 bg-[#150f24]/90 hover:bg-[#201538] border border-white/10 hover:border-rose-500 cursor-pointer transition-all duration-200 shadow-md flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
                  <Swords className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white group-hover:text-rose-300 transition-colors flex items-center justify-between">
                  <span>Fight Cam & Security</span>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-rose-300 transition-transform group-hover:translate-x-1" />
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Trigger spontaneous mansion showdowns. Call security, pick sides, break it up, or film viral drama for social points.
                </p>
              </div>
              <div className="text-[11px] font-bold text-rose-400">
                Trigger Fight Cam →
              </div>
            </div>

            {/* Card 5: Continuity Vault & Missions */}
            <div
              onClick={onOpenMissions}
              className="group rounded-2xl p-5 bg-[#150f24]/90 hover:bg-[#201538] border border-white/10 hover:border-emerald-500 cursor-pointer transition-all duration-200 shadow-md flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <Award className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors flex items-center justify-between">
                  <span>Continuity Vault & Missions</span>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-300 transition-transform group-hover:translate-x-1" />
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Review every permanent choice you made. Track completed episode milestones and unlock high-tier trophies.
                </p>
              </div>
              <div className="text-[11px] font-bold text-emerald-400">
                View Continuity Vault →
              </div>
            </div>

            {/* Card 6: Social Shade Feed */}
            <div
              onClick={onOpenSocialFeed}
              className="group rounded-2xl p-5 bg-[#150f24]/90 hover:bg-[#201538] border border-white/10 hover:border-sky-500 cursor-pointer transition-all duration-200 shadow-md flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white group-hover:text-sky-300 transition-colors flex items-center justify-between">
                  <span>Social Shade Feed</span>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-sky-300 transition-transform group-hover:translate-x-1" />
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Fictional mock social network with cast tweets, paparazzi leaks, spicy comments, and viral mansion drama.
                </p>
              </div>
              <div className="text-[11px] font-bold text-sky-400">
                Check Shade Feed →
              </div>
            </div>

            {/* Card 7: Baddies to Boardrooms Social Network */}
            {onOpenSocialNetwork && (
              <div
                onClick={onOpenSocialNetwork}
                className="group rounded-2xl p-5 bg-gradient-to-br from-[#1b0f2e]/95 to-[#150f24]/95 hover:from-[#261442] hover:to-[#201538] border border-[#ec4899]/35 hover:border-[#ec4899] cursor-pointer transition-all duration-200 shadow-md flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-[#ec4899]/20 border border-[#ec4899]/40 flex items-center justify-center text-[#f472b6]">
                      <Globe className="w-5 h-5" />
                    </div>
                    {socialNetworkUnreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#ec4899] text-white text-[10px] font-black font-mono-num">
                        {socialNetworkUnreadCount} NEW
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-white group-hover:text-[#f472b6] transition-colors flex items-center justify-between">
                    <span>Baddies to Boardrooms Social</span>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-[#f472b6] transition-transform group-hover:translate-x-1" />
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Full fictional cast social platform: character profiles, stories, DMs, group chats, leaked screenshots, Boardroom Tea &amp; rumor mill synced to your storyline.
                  </p>
                </div>
                <div className="text-[11px] font-bold text-[#f472b6]">
                  Open Social Network →
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Active Cast Showcase */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl sm:text-2xl font-display font-black text-white">
                Season {activeSeason} Cast Lineup
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                The active housemates building empires in Baddies to Boardrooms — "{activeSeasonMeta.title}"
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenRoster}
              className="text-xs font-bold text-[#f472b6] hover:underline"
            >
              View Full Cast Dossiers →
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {activeCastMembers.map((member) => (
              <div
                key={member.id}
                onClick={onOpenRoster}
                className="group rounded-2xl p-3 sm:p-4 bg-black/40 border border-white/10 hover:border-[#ec4899] cursor-pointer transition-all duration-200 flex flex-col items-center text-center space-y-2"
              >
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-white/20 group-hover:border-[#ec4899] transition-colors shadow-md">
                  <CastPortraitImg
                    characterId={member.id}
                    alt={member.name}
                    seasonNumber={activeSeason}
                    equippedOutfitId={relationships[member.id]?.activeOutfitId}
                    fallbackSrc={member.portraitUrl}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="min-w-0 w-full">
                  <h4 className="font-extrabold text-sm sm:text-base text-white truncate group-hover:text-[#f472b6] transition-colors">
                    {member.name}
                  </h4>
                  <p className="text-[11px] text-[#f472b6] font-semibold truncate">
                    {member.moniker}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {member.hometown}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Quick Season Navigation (Gen 1, Gen 2, Gen 3, Gen 4) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl sm:text-2xl font-display font-black text-white">
                Jump to Any Season (S1–25)
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Switch seasons instantly to explore different eras and cast generations
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3">
            {SEASONS_CATALOG.map((s) => {
              const isSelected = s.seasonNumber === activeSeason;
              return (
                <button
                  key={s.seasonNumber}
                  type="button"
                  onClick={() => {
                    onSelectSeason(s.seasonNumber);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-1.5 ${
                    isSelected
                      ? 'bg-[#ec4899]/20 border-[#ec4899] shadow-[0_0_15px_rgba(236,72,153,0.3)]'
                      : 'bg-white/5 hover:bg-white/10 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono-num font-bold">
                    <span className={isSelected ? 'text-[#f472b6]' : 'text-slate-400'}>
                      S{String(s.seasonNumber).padStart(2, '0')}
                    </span>
                    <span className="text-[10px] text-slate-500">Gen {s.generation}</span>
                  </div>
                  <div className="text-xs font-bold text-white truncate">{s.title}</div>
                </button>
              );
            })}
          </div>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={onOpenEpisodes}
              className="text-xs font-bold text-[#f472b6] hover:underline"
            >
              See all 25 seasons in the Episode Vault →
            </button>
          </div>
        </section>

        {/* Settings, Tutorial & Audio Controls */}
        <section className="rounded-2xl p-5 bg-[#120c1f] border border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onOpenAudioSettings}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200 flex items-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5 text-[#f472b6]" />
              <span>Audio & Voice Settings</span>
            </button>

            {onOpenHelpCenter && (
              <button
                type="button"
                onClick={onOpenHelpCenter}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#ec4899]/20 hover:bg-[#ec4899]/35 border border-[#ec4899]/45 text-xs font-bold text-[#f9a8d4] hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#f472b6]" />
                <span>Help Center & FAQ</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenTutorial}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200 flex items-center gap-1.5"
            >
              <HelpCircle className="w-3.5 h-3.5 text-amber-300" />
              <span>How to Play (Visual Guide)</span>
            </button>

            <PWAInstallButton />
          </div>

          <button
            type="button"
            onClick={onPlayShow}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white text-xs font-extrabold flex items-center gap-2 shadow-md"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>Enter Baddies to Boardrooms</span>
          </button>
        </section>

        {/* Dedicated Legal & Compliance Sections */}
        <div className="space-y-3 pt-2">
          {/* 1. Dedicated "Age Restriction Notice" Compact Section */}
          <section
            aria-label="Age Restriction Notice"
            className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-[#1a0d22]/95 via-[#140b20]/95 to-[#170c1e]/95 border border-rose-500/35 shadow-[0_0_24px_rgba(244,63,94,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
          >
            <div className="space-y-2 min-w-0">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-rose-600/30 via-amber-500/25 to-rose-500/25 border border-amber-400/50 text-[10px] sm:text-[11px] font-black tracking-[0.12em] uppercase text-amber-200 shadow-sm">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                <span>18+ MATURE AUDIENCES ONLY</span>
              </div>
              <p className="text-xs sm:text-[13px] text-slate-200/95 leading-relaxed">
                This interactive reality TV story game is intended strictly for players aged 18 and
                older (or the age of majority in your jurisdiction). Contains mature themes, strong
                drama, and simulated high-stakes confrontations.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAgePolicyModal(true)}
              className="self-start sm:self-center shrink-0 min-h-[38px] px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-amber-400/35 hover:border-amber-300/60 text-xs font-bold text-amber-200 hover:text-white flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-300 shrink-0" />
              <span>View Age Policy</span>
            </button>
          </section>

          {/* 2. Dedicated "Copyright & Intellectual Property" Section */}
          <section
            aria-label="Copyright and Intellectual Property"
            className="rounded-2xl p-4 sm:p-5 bg-gradient-to-b from-[#130c22]/95 to-[#0c0716]/95 border border-amber-400/30 shadow-[0_0_24px_rgba(245,158,11,0.07)] space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/10 border border-amber-400/35 text-[10px] font-black tracking-[0.14em] uppercase text-amber-300">
                  <Copyright className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>COPYRIGHT &amp; INTELLECTUAL PROPERTY</span>
                </div>
                <p className="text-xs sm:text-sm font-extrabold text-white tracking-tight">
                  © 2026 Baddies to Boardrooms (B2B.TV). Created &amp; Developed by Tyshea C. All
                  Rights Reserved.
                </p>
              </div>

              {onOpenLegalAgreement && (
                <button
                  type="button"
                  onClick={onOpenLegalAgreement}
                  className="self-start sm:self-center shrink-0 min-h-[38px] px-3.5 py-2 rounded-xl bg-[#ec4899]/15 hover:bg-[#ec4899]/30 border border-[#ec4899]/45 hover:border-[#f472b6] text-xs font-bold text-[#f9a8d4] hover:text-white flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#f472b6] shrink-0" />
                  <span>Full Legal &amp; Disclaimers</span>
                </button>
              )}
            </div>

            <p className="text-[11px] sm:text-xs text-slate-300/90 leading-relaxed border-t border-white/10 pt-2.5">
              All original concepts, characters, cast designs, storylines, 25-season scripts,
              dialogue, branding, UI, and game systems are the exclusive intellectual property of
              Creator &amp; Developer Tyshea C. Unauthorized copying, remixing, recreation,
              redistribution, or commercial use is strictly prohibited. All characters, businesses,
              and events are works of fiction and not affiliated with or endorsed by any television
              network.
            </p>
          </section>
        </div>

        {/* Persistent Low-Profile Legal & Copyright Footer */}
        <footer className="pt-4 pb-4 border-t border-amber-400/15 text-center space-y-1">
          <button
            type="button"
            onClick={onOpenLegalAgreement}
            className="inline-flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 px-4 py-2 rounded-xl text-[11px] sm:text-xs font-medium text-slate-400 hover:text-amber-200 hover:bg-white/[0.04] transition-colors cursor-pointer underline-offset-4 hover:underline"
          >
            <span>
              18+ Mature Audiences Only · Work of Fiction Disclaimer · © 2026 Baddies to Boardrooms
              (B2B.TV). All Rights Reserved.
            </span>
          </button>
          <p className="text-[10px] sm:text-[11px] text-slate-400/90 px-4">
            © 2026 Tyshea Carter. All Rights Reserved. Unauthorized copying, asset extraction, or
            redistribution is prohibited.
          </p>
        </footer>
      </div>

      {/* Dedicated 18+ Age Policy Modal */}
      {showAgePolicyModal && (
        <div
          className="fixed inset-0 z-[9998] bg-[#040208]/92 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="b2b-age-policy-title"
          onClick={() => setShowAgePolicyModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-gradient-to-b from-[#1a0f2e] via-[#120a21] to-[#090512] border border-amber-400/55 shadow-[0_0_45px_rgba(245,158,11,0.2),0_0_80px_rgba(0,0,0,0.92)] overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-rose-500 via-amber-400 to-[#ec4899]" />

            <div className="px-5 py-4 border-b border-white/10 flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-amber-400/45 text-[10px] font-black tracking-[0.12em] uppercase text-amber-200">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
                  <span>18+ MATURE AUDIENCES ONLY</span>
                </div>
                <h3
                  id="b2b-age-policy-title"
                  className="font-display font-black text-lg text-white leading-tight"
                >
                  Age Restriction &amp; Mature Content Policy
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setShowAgePolicyModal(false)}
                aria-label="Close Age Policy"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-rose-600 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-3 text-xs sm:text-[13px] text-slate-200 leading-relaxed">
              <p>
                <strong className="text-white">Minimum Age Requirement:</strong> Baddies to
                Boardrooms (B2B.TV) is an interactive reality TV story game intended strictly for
                mature audiences aged <strong className="text-amber-200">18 and older</strong> (or
                the legal age of majority in your jurisdiction, whichever is higher).
              </p>
              <p>
                <strong className="text-white">Mature Content Advisory:</strong> Episodes,
                cutscenes, Showdowns, Poet&apos;s Corner, Comedy Stage, and Behind The Scenes
                contain mature themes, intense interpersonal rivalries, strong reality-TV language,
                corporate intrigue, and simulated high-stakes confrontations.
              </p>
              <p>
                <strong className="text-white">Parental &amp; Audience Guidance:</strong> Players
                under 18 are not permitted to access or play this game. All scenes and characters
                are 100% fictional entertainment created by Tyshea C.
              </p>
            </div>

            <div className="px-5 py-3.5 border-t border-white/10 bg-[#0b0615] flex flex-wrap items-center justify-between gap-2.5">
              {onOpenLegalAgreement && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAgePolicyModal(false);
                    onOpenLegalAgreement();
                  }}
                  className="text-xs font-bold text-amber-300 hover:text-[#f472b6] underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Open Full Legal &amp; Disclaimers
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowAgePolicyModal(false)}
                className="ml-auto min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#ec4899] to-[#db2777] hover:brightness-110 text-white font-display font-extrabold text-xs transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
