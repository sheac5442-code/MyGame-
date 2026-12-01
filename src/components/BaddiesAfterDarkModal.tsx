import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Film,
  Lock,
  Play,
  RotateCcw,
  Tv,
  X,
} from 'lucide-react';
import {
  AFTER_DARK_BACKDROPS,
  AFTER_DARK_CATEGORY_META,
  AFTER_DARK_WARDROBE_GUIDE,
  AFTER_DARK_WEEKLY_SCHEDULE,
  AfterDarkCategoryId,
  AfterDarkProgram,
  BADDIES_AFTER_DARK_PROGRAMS,
} from '../data/baddiesAfterDarkData';
import { CUTSCENE_CAST_META } from '../data/cinematicCutscenesData';
import {
  BaddiesAfterDarkState,
  getAvailableAfterDarkPrograms,
  getFeaturedProgramOfTheDay,
  getNewlyAvailableNotifications,
  getTodayScheduleSlot,
  getUpcomingAfterDarkPrograms,
} from '../services/baddiesAfterDarkStore';
import { soundEngine } from '../services/soundEngine';

type ChannelNavSection = 'featured' | 'schedule' | 'shows' | 'library';
type LibraryFilter = 'available' | 'unwatched' | 'in_progress' | 'watched' | 'upcoming';

interface BaddiesAfterDarkModalProps {
  isOpen: boolean;
  maxUnlockedEpisode: number;
  afterDarkState: BaddiesAfterDarkState;
  onWatchProgram: (program: AfterDarkProgram, startBeatIndex?: number) => void;
  onDismissNotifications: (programIds: string[]) => void;
  onClose: () => void;
}

const CATEGORY_ORDER: AfterDarkCategoryId[] = [
  'exclusive_episodes',
  'hot_seat',
  'secret_tapes',
  'reunion_room',
  'behind_closed_doors',
  'unseen_scenes',
  'after_the_cameras',
];

export const BaddiesAfterDarkModal: React.FC<BaddiesAfterDarkModalProps> = ({
  isOpen,
  maxUnlockedEpisode,
  afterDarkState,
  onWatchProgram,
  onDismissNotifications,
  onClose,
}) => {
  const [navSection, setNavSection] = useState<ChannelNavSection>('featured');
  const [selectedCategory, setSelectedCategory] = useState<AfterDarkCategoryId | 'all'>('all');
  const [selectedScheduleDay, setSelectedScheduleDay] = useState<string>(
    () => getTodayScheduleSlot().dayKey
  );
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>('available');
  const [previewProgram, setPreviewProgram] = useState<AfterDarkProgram | null>(null);
  const [showChannelIntro, setShowChannelIntro] = useState(true);
  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState(false);

  // Brief opening channel logo ident animation when entering Baddies After Dark
  useEffect(() => {
    if (!isOpen) return undefined;
    soundEngine.playTvPower('on', 0.8);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setShowChannelIntro(false);
      return undefined;
    }
    setShowChannelIntro(true);
    const t = window.setTimeout(() => setShowChannelIntro(false), 1450);
    return () => window.clearTimeout(t);
  }, [isOpen]);

  const availablePrograms = useMemo(
    () => getAvailableAfterDarkPrograms(maxUnlockedEpisode),
    [maxUnlockedEpisode]
  );
  const upcomingPrograms = useMemo(
    () => getUpcomingAfterDarkPrograms(maxUnlockedEpisode),
    [maxUnlockedEpisode]
  );
  const newNotifications = useMemo(
    () => getNewlyAvailableNotifications(afterDarkState, maxUnlockedEpisode),
    [afterDarkState, maxUnlockedEpisode]
  );
  const featured = useMemo(
    () => getFeaturedProgramOfTheDay(afterDarkState, maxUnlockedEpisode),
    [afterDarkState, maxUnlockedEpisode]
  );
  const todaySlot = useMemo(() => getTodayScheduleSlot(), []);

  const recentlyWatchedPrograms = useMemo(() => {
    return afterDarkState.recentlyWatchedIds
      .map((id) => BADDIES_AFTER_DARK_PROGRAMS.find((p) => p.id === id))
      .filter((p): p is AfterDarkProgram => Boolean(p));
  }, [afterDarkState.recentlyWatchedIds]);

  const activeScheduleSlot =
    AFTER_DARK_WEEKLY_SCHEDULE.find((s) => s.dayKey === selectedScheduleDay) || todaySlot;

  const schedulePrograms = useMemo(
    () =>
      BADDIES_AFTER_DARK_PROGRAMS.filter((p) => p.categoryId === activeScheduleSlot.categoryId),
    [activeScheduleSlot.categoryId]
  );

  const filteredLibraryPrograms = useMemo(() => {
    switch (libraryFilter) {
      case 'unwatched':
        return availablePrograms.filter((p) => !afterDarkState.watchedProgramIds.includes(p.id));
      case 'in_progress':
        return availablePrograms.filter((p) => {
          const savedBeat = afterDarkState.resumeBeatByProgramId[p.id];
          return typeof savedBeat === 'number' && savedBeat > 0 && !afterDarkState.watchedProgramIds.includes(p.id);
        });
      case 'watched':
        return availablePrograms.filter((p) => afterDarkState.watchedProgramIds.includes(p.id));
      case 'upcoming':
        return upcomingPrograms;
      case 'available':
      default:
        return availablePrograms;
    }
  }, [libraryFilter, availablePrograms, upcomingPrograms, afterDarkState]);

  if (!isOpen) return null;

  const getProgramStatus = (program: AfterDarkProgram) => {
    const isLocked = program.unlockEpisodeId > maxUnlockedEpisode;
    const isWatched = afterDarkState.watchedProgramIds.includes(program.id);
    const savedBeat = afterDarkState.resumeBeatByProgramId[program.id] ?? 0;
    const isInProgress = !isLocked && !isWatched && savedBeat > 0;
    const isNew = !isLocked && !isWatched && !afterDarkState.seenProgramIds.includes(program.id);
    return { isLocked, isWatched, savedBeat, isInProgress, isNew };
  };

  const renderProgramCard = (program: AfterDarkProgram) => {
    const { isLocked, isWatched, savedBeat, isInProgress, isNew } = getProgramStatus(program);
    const categoryMeta = AFTER_DARK_CATEGORY_META[program.categoryId];

    return (
      <article
        key={program.id}
        className={`group rounded-2xl overflow-hidden bg-[#100a1b] border transition-all flex flex-col ${
          isLocked
            ? 'border-white/10 opacity-75'
            : 'border-white/12 hover:border-[#f472b6]/55'
        }`}
      >
        {/* Thumbnail Frame with Existing Cast Artwork */}
        <div className="relative aspect-[16/10] overflow-hidden bg-[#090512]">
          <img
            src={program.backdropUrl}
            alt={program.title}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-transform duration-500 ${
              isLocked ? 'grayscale opacity-50' : 'group-hover:scale-105 opacity-85'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090512] via-[#090512]/35 to-transparent" />

          {/* Existing Game Cast Portraits Over Thumbnail */}
          <div className="absolute bottom-3 left-3 flex items-center -space-x-2">
            {program.featuredCast.slice(0, 4).map((key) => {
              const cast = CUTSCENE_CAST_META[key];
              if (!cast?.spriteUrl) return null;
              return (
                <img
                  key={key}
                  src={cast.spriteUrl}
                  alt={cast.displayName}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover object-top border-2 border-[#090512] shadow-md"
                />
              );
            })}
          </div>

          <div className="absolute bottom-3 right-3 text-[11px] font-mono tabular-nums text-slate-200 bg-black/70 px-2 py-0.5 rounded">
            {program.durationLabel}
          </div>

          {isLocked && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 bg-black/80 px-3 py-1.5 rounded-lg border border-white/15">
                <Lock className="w-3.5 h-3.5 text-amber-300" />
                <span>Unlocks After Ep {program.unlockEpisodeId}</span>
              </div>
            </div>
          )}

          {isInProgress && (
            <div className="absolute bottom-0 inset-x-0 h-1 bg-white/15">
              <div
                className="h-full bg-[#ec4899]"
                style={{
                  width: `${Math.min(100, Math.round((savedBeat / Math.max(1, program.beats.length)) * 100))}%`,
                }}
              />
            </div>
          )}
        </div>

        {/* Clean Unboxed Card Body (Zero Pill Sandwiches) */}
        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] text-slate-400 flex-wrap">
              <span className="font-mono text-amber-300">{program.code}</span>
              <span aria-hidden="true">·</span>
              <span>{categoryMeta.shortLabel}</span>
              {isNew && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#f472b6] font-semibold">New</span>
                </>
              )}
              {isWatched && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-300 font-semibold">Watched</span>
                </>
              )}
              {program.isInteractive && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-200">Interactive</span>
                </>
              )}
            </div>

            <h3 className="text-base font-display font-bold text-white leading-snug">
              {program.title}
            </h3>

            <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
              {program.description}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              disabled={isLocked}
              onClick={() => {
                soundEngine.playTvChannelChange(0.85);
                onWatchProgram(program, isInProgress ? savedBeat : 0);
              }}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                isLocked
                  ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                  : 'bg-[#ec4899] hover:bg-[#db2777] text-white'
              }`}
            >
              {isWatched ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay</span>
                </>
              ) : isInProgress ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Resume ({savedBeat + 1}/{program.beats.length})</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Watch</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setPreviewProgram(program)}
              className="min-h-[38px] px-3 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Details
            </button>
          </div>
        </div>
      </article>
    );
  };

  const featuredStatus = getProgramStatus(featured.program);

  return (
    <div
      className="fixed inset-0 z-[88] bg-[#07040d] text-white flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Baddies After Dark Television Network"
    >
      {/* Opening Network Logo Ident Animation */}
      {showChannelIntro && (
        <div
          onClick={() => setShowChannelIntro(false)}
          className="fixed inset-0 z-[95] bg-[#05020a] flex flex-col items-center justify-center p-6 cursor-pointer"
        >
          <div className="text-center space-y-4 animate-fadeIn">
            <div className="text-xs font-mono tracking-[0.35em] text-amber-300 uppercase">
              B2B.TV EXCLUSIVE LATE-NIGHT NETWORK
            </div>
            <h1 className="text-4xl sm:text-6xl font-display font-black tracking-tight text-white">
              BADDIES{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ec4899] via-[#f472b6] to-amber-300">
                AFTER DARK
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 tracking-wide">
              The Stories You Didn&apos;t See. The Secrets They Didn&apos;t Tell.
            </p>
            <p className="text-[11px] text-slate-500 pt-2">Tap anywhere to enter</p>
          </div>
        </div>
      )}

      {/* Clean 3-Zone Network Top Bar */}
      <header className="h-16 px-4 sm:px-8 border-b border-white/10 bg-[#0b0614]/95 flex items-center justify-between gap-6 shrink-0">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => setNavSection('featured')}
          className="font-display font-black text-base sm:text-lg tracking-tight text-white whitespace-nowrap shrink-0"
        >
          BADDIES <span className="text-[#ec4899]">AFTER DARK</span>
        </button>

        {/* Zone 2: Concise Single-Line Network Navigation Links */}
        <nav className="flex items-center gap-4 sm:gap-7 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'featured', label: 'Featured' },
              { id: 'schedule', label: 'Schedule' },
              { id: 'shows', label: 'All Shows' },
              { id: 'library', label: 'My Library' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (navSection !== item.id) {
                  soundEngine.playTvChannelChange(0.82);
                }
                setNavSection(item.id);
              }}
              className={`min-h-[40px] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                navSection === item.id
                  ? 'text-white border-[#ec4899]'
                  : 'text-slate-400 border-transparent hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single Primary Utility Cluster (Notifications + Close) */}
        <div className="flex items-center gap-2 shrink-0">
          {newNotifications.length > 0 && (
            <button
              type="button"
              onClick={() => setShowNotificationsDrawer((v) => !v)}
              title="View Newly Unlocked Episodes"
              className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5 text-[#f472b6]" />
              <span className="tabular-nums">{newNotifications.length} New</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.playTvPower('off', 0.8);
              onClose();
            }}
            className="min-h-[38px] px-3.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </header>

      {/* New Episode Notifications Popover */}
      {showNotificationsDrawer && newNotifications.length > 0 && (
        <div className="bg-[#120b21] border-b border-amber-400/30 px-4 sm:px-8 py-4 shrink-0">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-amber-300">
                New Episodes Unlocked for Your Story Progress ({newNotifications.length})
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-200">
                {newNotifications.slice(0, 4).map((prog) => (
                  <button
                    key={prog.id}
                    type="button"
                    onClick={() => {
                      setShowNotificationsDrawer(false);
                      onWatchProgram(prog, 0);
                    }}
                    className="hover:text-[#f472b6] underline underline-offset-4 text-left"
                  >
                    {prog.code}: {prog.title}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onDismissNotifications(newNotifications.map((p) => p.id));
                setShowNotificationsDrawer(false);
              }}
              className="text-xs font-semibold text-slate-400 hover:text-white whitespace-nowrap self-start sm:self-center"
            >
              Mark All Seen
            </button>
          </div>
        </div>
      )}

      {/* Main Scrollable Streaming Channel Canvas */}
      <main className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-10 pb-16">
          {/* =============================================================== */}
          {/* VIEW 1: FEATURED NETWORK FRONT PAGE                             */}
          {/* =============================================================== */}
          {navSection === 'featured' && (
            <>
              {/* Hero: Featured Program of the Day */}
              <section className="relative rounded-3xl overflow-hidden border border-white/12 bg-[#0d0718]">
                <div className="relative min-h-[380px] sm:min-h-[430px] flex items-end">
                  <img
                    src={featured.program.backdropUrl || AFTER_DARK_BACKDROPS.heroBanner}
                    alt={featured.program.title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#07040d] via-[#07040d]/85 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07040d] via-transparent to-[#07040d]/40" />

                  <div className="relative z-10 p-6 sm:p-10 max-w-2xl space-y-4">
                    <div className="flex items-center gap-2 text-xs text-amber-300 font-semibold flex-wrap">
                      <span>
                        {featured.slot.isFlagshipPremiereNight
                          ? 'Friday Premiere Night · Featured Special'
                          : `Featured Tonight · ${featured.slot.dayLabel} — ${featured.slot.showTitle}`}
                      </span>
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-slate-300">{featured.program.code}</span>
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-slate-300">{featured.program.durationLabel}</span>
                    </div>

                    <h2 className="text-3xl sm:text-5xl font-display font-black text-white leading-tight [text-wrap:balance]">
                      {featured.program.title}
                    </h2>

                    <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                      {featured.program.description}
                    </p>

                    <p className="text-xs sm:text-sm italic text-amber-200/90">
                      {featured.program.previewQuote}
                    </p>

                    {/* Existing Cast Avatars */}
                    <div className="flex items-center gap-3 pt-1">
                      <div className="flex items-center -space-x-2">
                        {featured.program.featuredCast.slice(0, 5).map((key) => {
                          const cast = CUTSCENE_CAST_META[key];
                          if (!cast?.spriteUrl) return null;
                          return (
                            <img
                              key={key}
                              src={cast.spriteUrl}
                              alt={cast.displayName}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-full object-cover object-top border-2 border-[#07040d]"
                            />
                          );
                        })}
                      </div>
                      <span className="text-xs text-slate-300">
                        Featuring{' '}
                        {featured.program.featuredCast
                          .map((k) => CUTSCENE_CAST_META[k]?.displayName || k)
                          .join(', ')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          onWatchProgram(
                            featured.program,
                            featuredStatus.isInProgress ? featuredStatus.savedBeat : 0
                          )
                        }
                        className="min-h-[44px] px-6 py-3 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-lg shadow-[#ec4899]/25"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        <span>
                          {featuredStatus.isInProgress
                            ? `Resume Episode (${featuredStatus.savedBeat + 1}/${featured.program.beats.length})`
                            : featuredStatus.isWatched
                              ? 'Watch Again'
                              : 'Watch Now'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPreviewProgram(featured.program)}
                        className="min-h-[44px] px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition-colors"
                      >
                        Episode Preview
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Channel Library Metrics Strip (Clean Tabular Figures) */}
              <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-white/10 py-5">
                <div>
                  <div className="text-xs text-slate-400">Available Now</div>
                  <div className="text-2xl font-display font-black tabular-nums text-white mt-0.5">
                    {availablePrograms.length}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Watched Specials</div>
                  <div className="text-2xl font-display font-black tabular-nums text-emerald-300 mt-0.5">
                    {afterDarkState.watchedProgramIds.length}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Upcoming (Story-Gated)</div>
                  <div className="text-2xl font-display font-black tabular-nums text-amber-300 mt-0.5">
                    {upcomingPrograms.length}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Flagship Premiere Night</div>
                  <div className="text-base sm:text-lg font-display font-bold text-[#f472b6] mt-1">
                    Fridays · 11 PM
                  </div>
                </div>
              </section>

              {/* Recently Watched / Continue Watching */}
              {recentlyWatchedPrograms.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-display font-bold text-white">
                        Continue Watching &amp; Recently Watched
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Pick up right where you paused or rewatch your favorite specials
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setLibraryFilter('watched');
                        setNavSection('library');
                      }}
                      className="text-xs font-semibold text-[#f472b6] hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>View Library</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {recentlyWatchedPrograms.slice(0, 3).map(renderProgramCard)}
                  </div>
                </section>
              )}

              {/* Weekly Broadcast Schedule Quick Strip */}
              <section className="space-y-4">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-display font-bold text-white">
                      Weekly Broadcast Lineup
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Seven nights of exclusive programming — Friday is Premiere Night
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNavSection('schedule')}
                    className="text-xs font-semibold text-[#f472b6] hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>Full Schedule</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  {AFTER_DARK_WEEKLY_SCHEDULE.map((slot) => {
                    const isToday = slot.dayKey === todaySlot.dayKey;
                    const countAvailable = availablePrograms.filter(
                      (p) => p.categoryId === slot.categoryId
                    ).length;
                    return (
                      <button
                        key={slot.dayKey}
                        type="button"
                        onClick={() => {
                          setSelectedScheduleDay(slot.dayKey);
                          setNavSection('schedule');
                        }}
                        className={`text-left p-3.5 rounded-xl border transition-all ${
                          slot.isFlagshipPremiereNight
                            ? 'bg-[#ec4899]/15 border-[#ec4899]/55 hover:bg-[#ec4899]/25'
                            : isToday
                              ? 'bg-white/10 border-amber-300/55'
                              : 'bg-[#100a1b] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="text-[11px] font-mono text-amber-300 flex items-center justify-between">
                          <span>{slot.dayLabel}</span>
                          {isToday && <span className="text-emerald-300">Tonight</span>}
                        </div>
                        <div className="text-sm font-display font-bold text-white mt-1.5 leading-snug">
                          {slot.showTitle}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                          {countAvailable} ready to watch
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Flagship Friday Premiere Night Rail */}
              <section className="space-y-4">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-display font-bold text-white">
                      Friday Premiere Night — Baddies After Dark Exclusives
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Off-camera confrontations, between-episode secrets, and cliffhanger aftermaths
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('exclusive_episodes');
                      setNavSection('shows');
                    }}
                    className="text-xs font-semibold text-[#f472b6] hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>All Exclusives</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {BADDIES_AFTER_DARK_PROGRAMS.filter(
                    (p) => p.categoryId === 'exclusive_episodes'
                  ).map(renderProgramCard)}
                </div>
              </section>

              {/* The Hot Seat Spotlight Rail */}
              <section className="space-y-4">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-display font-bold text-white">
                      The Hot Seat — Unfiltered Cast Interviews
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Every major cast member sits down solo under the spotlight
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('hot_seat');
                      setNavSection('shows');
                    }}
                    className="text-xs font-semibold text-[#f472b6] hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>All 10 Interviews</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {BADDIES_AFTER_DARK_PROGRAMS.filter((p) => p.categoryId === 'hot_seat')
                    .slice(0, 6)
                    .map(renderProgramCard)}
                </div>
              </section>

              {/* The Reunion Room Spotlight Rail */}
              <section className="space-y-4">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-display font-bold text-white">
                      The Reunion Room — Interactive Cast Specials
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Velvet couches, receipts rolled live, and audience questions you control
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  {BADDIES_AFTER_DARK_PROGRAMS.filter((p) => p.categoryId === 'reunion_room').map(
                    renderProgramCard
                  )}
                </div>
              </section>
            </>
          )}

          {/* =============================================================== */}
          {/* VIEW 2: 7-DAY TELEVISION PROGRAMMING SCHEDULE                   */}
          {/* =============================================================== */}
          {navSection === 'schedule' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-display font-black text-white">
                  Weekly Television Programming Schedule
                </h2>
                <p className="text-sm text-slate-300 mt-1">
                  Every listed program is fully produced and accessible as you reach its story milestone — zero fake dates or unbuilt placeholders.
                </p>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
                {AFTER_DARK_WEEKLY_SCHEDULE.map((slot) => (
                  <button
                    key={slot.dayKey}
                    type="button"
                    onClick={() => {
                      if (selectedScheduleDay !== slot.dayKey) {
                        soundEngine.playTvChannelChange(0.8);
                      }
                      setSelectedScheduleDay(slot.dayKey);
                    }}
                    className={`min-h-[40px] px-4 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                      selectedScheduleDay === slot.dayKey
                        ? 'bg-[#ec4899] text-white'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300'
                    }`}
                  >
                    {slot.dayLabel} · {slot.showTitle}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl bg-[#110a1f] border border-white/12 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-amber-300 font-semibold">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{activeScheduleSlot.dayLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeScheduleSlot.airSlotLabel}</span>
                    {activeScheduleSlot.isFlagshipPremiereNight && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#f472b6]">Flagship Premiere Night</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-2xl font-display font-black text-white">
                    {activeScheduleSlot.showTitle}
                  </h3>
                  <p className="text-sm text-slate-300">{activeScheduleSlot.tagline}</p>
                </div>
                <div className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                  {schedulePrograms.filter((p) => p.unlockEpisodeId <= maxUnlockedEpisode).length} of{' '}
                  {schedulePrograms.length} specials unlocked
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {schedulePrograms.map(renderProgramCard)}
              </div>
            </section>
          )}

          {/* =============================================================== */}
          {/* VIEW 3: ALL SHOWS ORGANIZED BY CATEGORY                         */}
          {/* =============================================================== */}
          {navSection === 'shows' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-display font-black text-white">
                  All Original Programming
                </h2>
                <p className="text-sm text-slate-300 mt-1">
                  Browse all 7 exclusive Baddies After Dark television series ({BADDIES_AFTER_DARK_PROGRAMS.length} full voiced programs).
                </p>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedCategory !== 'all') {
                      soundEngine.playTvChannelChange(0.8);
                    }
                    setSelectedCategory('all');
                  }}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-[#ec4899] text-white'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                >
                  All Series ({BADDIES_AFTER_DARK_PROGRAMS.length})
                </button>
                {CATEGORY_ORDER.map((catId) => {
                  const meta = AFTER_DARK_CATEGORY_META[catId];
                  const count = BADDIES_AFTER_DARK_PROGRAMS.filter(
                    (p) => p.categoryId === catId
                  ).length;
                  return (
                    <button
                      key={catId}
                      type="button"
                      onClick={() => {
                        if (selectedCategory !== catId) {
                          soundEngine.playTvChannelChange(0.8);
                        }
                        setSelectedCategory(catId);
                      }}
                      className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                        selectedCategory === catId
                          ? 'bg-[#ec4899] text-white'
                          : 'bg-white/5 hover:bg-white/10 text-slate-300'
                      }`}
                    >
                      {meta.shortLabel} ({count})
                    </button>
                  );
                })}
              </div>

              {(selectedCategory === 'all' ? CATEGORY_ORDER : [selectedCategory]).map((catId) => {
                const meta = AFTER_DARK_CATEGORY_META[catId];
                const items = BADDIES_AFTER_DARK_PROGRAMS.filter((p) => p.categoryId === catId);
                return (
                  <div key={catId} className="space-y-4 pt-2">
                    <div className="border-b border-white/10 pb-2">
                      <div className="text-xs font-mono text-amber-300">
                        {meta.broadcastDayLabel}
                      </div>
                      <h3 className="text-xl font-display font-bold text-white mt-0.5">
                        {meta.title}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">{meta.subtitle}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {items.map(renderProgramCard)}
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* =============================================================== */}
          {/* VIEW 4: MY LIBRARY (TRACKING, RESUME, WATCHED & UPCOMING)       */}
          {/* =============================================================== */}
          {navSection === 'library' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-display font-black text-white">
                  My Network Library
                </h2>
                <p className="text-sm text-slate-300 mt-1">
                  Track watched specials, resume paused episodes, and see upcoming episodes unlocked by your story progress (currently Episode {maxUnlockedEpisode}).
                </p>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
                {(
                  [
                    { id: 'available', label: `Available (${availablePrograms.length})` },
                    {
                      id: 'unwatched',
                      label: `Unwatched (${availablePrograms.filter((p) => !afterDarkState.watchedProgramIds.includes(p.id)).length})`,
                    },
                    {
                      id: 'in_progress',
                      label: `In Progress (${availablePrograms.filter((p) => (afterDarkState.resumeBeatByProgramId[p.id] ?? 0) > 0 && !afterDarkState.watchedProgramIds.includes(p.id)).length})`,
                    },
                    {
                      id: 'watched',
                      label: `Watched & Rewatchable (${afterDarkState.watchedProgramIds.length})`,
                    },
                    { id: 'upcoming', label: `Upcoming (${upcomingPrograms.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLibraryFilter(tab.id)}
                    className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                      libraryFilter === tab.id
                        ? 'bg-[#ec4899] text-white'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredLibraryPrograms.length === 0 ? (
                <div className="rounded-2xl bg-[#100a1b] border border-white/10 p-10 text-center space-y-2">
                  <Film className="w-8 h-8 text-slate-500 mx-auto" />
                  <p className="text-sm font-semibold text-white">
                    No specials in this filter yet
                  </p>
                  <p className="text-xs text-slate-400">
                    Start watching any available episode or advance further in the main seasons to unlock upcoming specials.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredLibraryPrograms.map(renderProgramCard)}
                </div>
              )}
            </section>
          )}
        </div>
      </main>

      {/* Episode Preview & After Dark Style Details Lightbox */}
      {previewProgram && (
        <div
          className="fixed inset-0 z-[94] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewProgram(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl overflow-hidden bg-[#100a1c] border border-white/15 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-56">
              <img
                src={previewProgram.backdropUrl}
                alt={previewProgram.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#100a1c] via-[#100a1c]/40 to-transparent" />
              <button
                type="button"
                onClick={() => setPreviewProgram(null)}
                aria-label="Close preview"
                className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-black/75 hover:bg-black text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-4 left-6 right-6">
                <div className="text-xs font-mono text-amber-300">
                  {previewProgram.code} · {previewProgram.seasonContextLabel} ·{' '}
                  {previewProgram.durationLabel}
                </div>
                <h3 className="text-2xl font-display font-black text-white mt-0.5">
                  {previewProgram.title}
                </h3>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-200 leading-relaxed">
                {previewProgram.description}
              </p>
              <p className="text-sm italic text-amber-200">{previewProgram.previewQuote}</p>

              {/* Featured Cast & Optional After Dark Wardrobe Look Notes */}
              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <div className="text-xs font-semibold text-slate-400">
                  Featured Cast &amp; After Dark Styling
                </div>
                <div className="flex flex-wrap gap-3">
                  {previewProgram.featuredCast.map((key) => {
                    const cast = CUTSCENE_CAST_META[key];
                    const look = AFTER_DARK_WARDROBE_GUIDE[key];
                    if (!cast) return null;
                    return (
                      <div key={key} className="flex items-center gap-2.5">
                        {cast.spriteUrl && (
                          <img
                            src={cast.spriteUrl}
                            alt={cast.displayName}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-full object-cover object-top border border-white/20"
                          />
                        )}
                        <div className="text-xs">
                          <div className="font-bold text-white">{cast.displayName}</div>
                          <div className="text-slate-400">
                            {look ? look.signatureKeep : cast.roleTag}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {previewProgram.styleNote && (
                  <p className="text-xs text-slate-300 pt-1">
                    After Dark Look: {previewProgram.styleNote}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                {previewProgram.unlockEpisodeId > maxUnlockedEpisode ? (
                  <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                    <Lock className="w-4 h-4" />
                    <span>
                      Reach Episode {previewProgram.unlockEpisodeId} in the main story to unlock without spoilers
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const st = getProgramStatus(previewProgram);
                      const prog = previewProgram;
                      setPreviewProgram(null);
                      onWatchProgram(prog, st.isInProgress ? st.savedBeat : 0);
                    }}
                    className="min-h-[42px] px-5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>
                      {getProgramStatus(previewProgram).isInProgress
                        ? 'Resume Episode'
                        : getProgramStatus(previewProgram).isWatched
                          ? 'Replay Episode'
                          : 'Watch Episode'}
                    </span>
                  </button>
                )}

                <div className="text-xs text-slate-400 flex items-center gap-1.5">
                  {afterDarkState.watchedProgramIds.includes(previewProgram.id) ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Watched</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-3.5 h-3.5" />
                      <span>{previewProgram.beats.length} scenes</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
