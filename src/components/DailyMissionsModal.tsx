import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clapperboard,
  Clock,
  Crown,
  Flame,
  Gift,
  Play,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';

export type DailyMissionTaskId = 'checkIn' | 'episodeBinge' | 'powerMove' | 'vipStreakBonus';

export interface DailyMissionsSaveState {
  dayKey: string;
  cycleStartMs: number;
  streakDays: number;
  bestStreak: number;
  lastCheckInMs: number | null;
  empirePoints: number;
  episodesCompletedToday: number;
  choicesMadeToday: number;
  claimed: {
    checkIn: boolean;
    episodeBinge: boolean;
    powerMove: boolean;
    vipStreakBonus: boolean;
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const STREAK_GRACE_MS = 48 * 60 * 60 * 1000;

function formatLocalDayKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultDailyMissionsState(nowMs = Date.now()): DailyMissionsSaveState {
  return {
    dayKey: formatLocalDayKey(nowMs),
    cycleStartMs: nowMs,
    streakDays: 0,
    bestStreak: 0,
    lastCheckInMs: null,
    empirePoints: 0,
    episodesCompletedToday: 0,
    choicesMadeToday: 0,
    claimed: {
      checkIn: false,
      episodeBinge: false,
      powerMove: false,
      vipStreakBonus: false,
    },
  };
}

/**
 * Sanitizes persisted Daily Missions data and automatically resets the 3 daily tasks
 * every 24 hours while preserving Empire Points and continuous VIP streak progress.
 */
export function normalizeDailyMissionsState(
  raw: unknown,
  nowMs = Date.now()
): DailyMissionsSaveState {
  const base = createDefaultDailyMissionsState(nowMs);
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<DailyMissionsSaveState>;

  const cycleStartMs =
    typeof obj.cycleStartMs === 'number' && Number.isFinite(obj.cycleStartMs) && obj.cycleStartMs > 0
      ? obj.cycleStartMs
      : nowMs;

  const lastCheckInMs =
    typeof obj.lastCheckInMs === 'number' && Number.isFinite(obj.lastCheckInMs) && obj.lastCheckInMs > 0
      ? obj.lastCheckInMs
      : null;

  const rawStreak =
    typeof obj.streakDays === 'number' && Number.isFinite(obj.streakDays)
      ? Math.max(0, Math.min(3650, Math.floor(obj.streakDays)))
      : 0;
  const bestStreak =
    typeof obj.bestStreak === 'number' && Number.isFinite(obj.bestStreak)
      ? Math.max(rawStreak, Math.min(3650, Math.floor(obj.bestStreak)))
      : rawStreak;
  const empirePoints =
    typeof obj.empirePoints === 'number' && Number.isFinite(obj.empirePoints)
      ? Math.max(0, Math.min(999_999_999, Math.floor(obj.empirePoints)))
      : 0;

  // If streak grace window (48h since last check-in) expired, reset active streak cleanly
  const streakExpired = lastCheckInMs !== null && nowMs - lastCheckInMs > STREAK_GRACE_MS;
  const activeStreak = streakExpired ? 0 : rawStreak;

  // Auto-reset daily task counters & claims every 24 hours
  const cycleElapsed = nowMs - cycleStartMs >= DAY_MS;
  if (cycleElapsed) {
    return {
      dayKey: formatLocalDayKey(nowMs),
      cycleStartMs: nowMs,
      streakDays: activeStreak,
      bestStreak,
      lastCheckInMs,
      empirePoints,
      episodesCompletedToday: 0,
      choicesMadeToday: 0,
      claimed: {
        checkIn: false,
        episodeBinge: false,
        powerMove: false,
        vipStreakBonus: false,
      },
    };
  }

  return {
    dayKey: typeof obj.dayKey === 'string' && obj.dayKey ? obj.dayKey : formatLocalDayKey(cycleStartMs),
    cycleStartMs,
    streakDays: activeStreak,
    bestStreak,
    lastCheckInMs,
    empirePoints,
    episodesCompletedToday:
      typeof obj.episodesCompletedToday === 'number' && Number.isFinite(obj.episodesCompletedToday)
        ? Math.max(0, Math.min(999, Math.floor(obj.episodesCompletedToday)))
        : 0,
    choicesMadeToday:
      typeof obj.choicesMadeToday === 'number' && Number.isFinite(obj.choicesMadeToday)
        ? Math.max(0, Math.min(999, Math.floor(obj.choicesMadeToday)))
        : 0,
    claimed: {
      checkIn: Boolean(obj.claimed?.checkIn),
      episodeBinge: Boolean(obj.claimed?.episodeBinge),
      powerMove: Boolean(obj.claimed?.powerMove),
      vipStreakBonus: Boolean(obj.claimed?.vipStreakBonus),
    },
  };
}

export function countClaimableDailyMissions(state: DailyMissionsSaveState): number {
  const normalized = normalizeDailyMissionsState(state);
  let count = 0;
  if (!normalized.claimed.checkIn) count += 1;
  if (normalized.episodesCompletedToday >= 1 && !normalized.claimed.episodeBinge) count += 1;
  if (normalized.choicesMadeToday >= 3 && !normalized.claimed.powerMove) count += 1;
  const allThreeClaimed =
    normalized.claimed.checkIn &&
    normalized.claimed.episodeBinge &&
    normalized.claimed.powerMove;
  if (allThreeClaimed && !normalized.claimed.vipStreakBonus) count += 1;
  return count;
}

export function getDailyMissionReward(
  taskId: DailyMissionTaskId,
  currentStreak: number
): { empirePoints: number; cashBonus: number; label: string } {
  const nextStreak = taskId === 'checkIn' ? currentStreak + 1 : Math.max(1, currentStreak);
  const streakBonusPts = Math.min(250, Math.max(0, (nextStreak - 1) * 25));

  switch (taskId) {
    case 'checkIn':
      return {
        empirePoints: 100 + streakBonusPts,
        cashBonus: 5000,
        label: 'Daily Check-In',
      };
    case 'episodeBinge':
      return {
        empirePoints: 150,
        cashBonus: 10000,
        label: 'Episode Binge',
      };
    case 'powerMove':
      return {
        empirePoints: 125,
        cashBonus: 7500,
        label: 'Power Move',
      };
    case 'vipStreakBonus':
      return {
        empirePoints: 200 + Math.min(300, currentStreak * 25),
        cashBonus: 15000,
        label: 'VIP Daily Sweep Bonus',
      };
  }
}

function formatResetCountdown(cycleStartMs: number, nowMs: number): string {
  const remainingMs = Math.max(0, cycleStartMs + DAY_MS - nowMs);
  const totalSec = Math.floor(remainingMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

interface DailyMissionsModalProps {
  state: DailyMissionsSaveState;
  isVip?: boolean;
  onClaimMission: (taskId: DailyMissionTaskId) => void;
  onPlayEpisode: () => void;
  onClose: () => void;
}

export const DailyMissionsModal: React.FC<DailyMissionsModalProps> = ({
  state,
  isVip = false,
  onClaimMission,
  onPlayEpisode,
  onClose,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [recentClaimBanner, setRecentClaimBanner] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const current = useMemo(() => normalizeDailyMissionsState(state, nowMs), [state, nowMs]);
  const countdownText = useMemo(
    () => formatResetCountdown(current.cycleStartMs, nowMs),
    [current.cycleStartMs, nowMs]
  );

  const checkInReward = getDailyMissionReward('checkIn', current.streakDays);
  const episodeReward = getDailyMissionReward('episodeBinge', current.streakDays);
  const powerMoveReward = getDailyMissionReward('powerMove', current.streakDays);
  const sweepReward = getDailyMissionReward('vipStreakBonus', current.streakDays);

  const completedCoreCount =
    (current.claimed.checkIn ? 1 : 0) +
    (current.claimed.episodeBinge ? 1 : 0) +
    (current.claimed.powerMove ? 1 : 0);

  const allThreeClaimed = completedCoreCount === 3;
  const streakCycleDay = current.streakDays > 0 ? ((current.streakDays - 1) % 7) + 1 : 0;

  const triggerClaim = (taskId: DailyMissionTaskId) => {
    const reward = getDailyMissionReward(taskId, current.streakDays);
    onClaimMission(taskId);
    setRecentClaimBanner(
      `${reward.label} claimed! +${reward.empirePoints} Empire Points · +$${reward.cashBonus.toLocaleString()}`
    );
  };

  const missionsList = [
    {
      id: 'checkIn' as const,
      title: 'Daily Check-In',
      subtitle: 'Claim your daily login streak reward',
      progress: 1,
      target: 1,
      ready: !current.claimed.checkIn,
      claimed: current.claimed.checkIn,
      empirePoints: checkInReward.empirePoints,
      cashBonus: checkInReward.cashBonus,
      icon: CalendarCheck,
      accent: 'from-amber-400 to-yellow-500',
    },
    {
      id: 'episodeBinge' as const,
      title: 'Episode Binge',
      subtitle: 'Complete 1 episode today',
      progress: Math.min(1, current.episodesCompletedToday),
      target: 1,
      ready: current.episodesCompletedToday >= 1 && !current.claimed.episodeBinge,
      claimed: current.claimed.episodeBinge,
      empirePoints: episodeReward.empirePoints,
      cashBonus: episodeReward.cashBonus,
      icon: Clapperboard,
      accent: 'from-[#ec4899] to-amber-400',
    },
    {
      id: 'powerMove' as const,
      title: 'Power Move',
      subtitle: 'Make 3 story choices today',
      progress: Math.min(3, current.choicesMadeToday),
      target: 3,
      ready: current.choicesMadeToday >= 3 && !current.claimed.powerMove,
      claimed: current.claimed.powerMove,
      empirePoints: powerMoveReward.empirePoints,
      cashBonus: powerMoveReward.cashBonus,
      icon: Target,
      accent: 'from-purple-400 to-amber-400',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[85] bg-[#06040b]/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="b2b-daily-missions-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92dvh] rounded-2xl bg-gradient-to-b from-[#180f29] via-[#110a1f] to-[#0a0613] border border-amber-400/50 shadow-[0_0_50px_rgba(245,158,11,0.18),0_25px_70px_rgba(0,0,0,0.92)] overflow-hidden flex flex-col text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Gold-to-Rose Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-300 via-[#ec4899] to-amber-400 shrink-0" />

        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-amber-400/20 bg-white/[0.02] flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/45 text-amber-300 text-[10px] font-black uppercase tracking-widest">
                <Crown className="w-3 h-3" />
                <span>B2B.TV Daily Boardroom Brief</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono-num text-slate-300">
                <Clock className="w-3 h-3 text-amber-300" />
                <span>Resets in {countdownText}</span>
              </span>
            </div>
            <h2
              id="b2b-daily-missions-title"
              className="font-display font-black text-xl sm:text-2xl tracking-tight text-white flex items-center gap-2"
            >
              <span>Daily Missions</span>
              <span className="text-xs font-mono-num font-bold text-amber-300/90">
                ({completedCoreCount}/3)
              </span>
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Missions"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {/* Empire Points & VIP Streak Overview */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-gradient-to-br from-amber-500/15 via-[#1a102b] to-[#120b20] border border-amber-400/35 p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200/80">
                  Empire Points
                </div>
                <div className="font-mono-num font-black text-lg sm:text-xl text-amber-300 leading-tight truncate">
                  {current.empirePoints.toLocaleString()} EP
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-gradient-to-br from-[#ec4899]/15 via-[#1a102b] to-[#120b20] border border-[#f472b6]/35 p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#ec4899]/20 border border-[#f472b6]/40 flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-pink-200/80">
                  {isVip ? 'VIP Login Streak' : 'Daily Streak'}
                </div>
                <div className="font-mono-num font-black text-lg sm:text-xl text-white leading-tight truncate">
                  {current.streakDays} {current.streakDays === 1 ? 'Day' : 'Days'}
                  {current.bestStreak > current.streakDays && (
                    <span className="ml-1.5 text-[10px] font-semibold text-slate-400">
                      (Best {current.bestStreak})
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 7-Day VIP Streak Tracker Bar */}
          <div className="rounded-xl bg-[#130c22] border border-white/10 px-3.5 py-3 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-amber-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>7-Day VIP Streak Bonus (+25 EP / day)</span>
              </span>
              <span className="font-mono-num text-slate-400">
                Day {streakCycleDay}/7
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
                const isDone = streakCycleDay >= dayNum;
                const isNext = streakCycleDay + 1 === dayNum && !current.claimed.checkIn;
                return (
                  <div
                    key={dayNum}
                    className={`rounded-lg py-1.5 px-1 text-center border transition-all ${
                      isDone
                        ? 'bg-gradient-to-b from-amber-400/30 to-amber-500/15 border-amber-300/60 text-amber-200'
                        : isNext
                          ? 'bg-[#ec4899]/20 border-[#ec4899]/60 text-pink-200'
                          : 'bg-white/[0.03] border-white/10 text-slate-500'
                    }`}
                  >
                    <div className="text-[9px] font-mono-num font-bold">D{dayNum}</div>
                    <div className="mt-0.5 flex justify-center">
                      {isDone ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
                      ) : dayNum === 7 ? (
                        <Crown className="w-3.5 h-3.5 text-amber-400/70" />
                      ) : (
                        <Flame className="w-3 h-3 opacity-50" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Instant Claim Feedback Toast */}
          {recentClaimBanner && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/50 px-3.5 py-2.5 text-xs font-bold text-emerald-200 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>{recentClaimBanner}</span>
              </span>
              <button
                type="button"
                onClick={() => setRecentClaimBanner(null)}
                className="text-emerald-200/70 hover:text-white text-[11px] font-bold shrink-0"
              >
                OK
              </button>
            </div>
          )}

          {/* The 3 Daily Missions */}
          <div className="space-y-2.5">
            {missionsList.map((mission) => {
              const Icon = mission.icon;
              const pct = Math.min(100, Math.round((mission.progress / mission.target) * 100));
              return (
                <div
                  key={mission.id}
                  className={`rounded-2xl border p-3.5 sm:p-4 transition-all ${
                    mission.claimed
                      ? 'bg-[#120d1f]/75 border-emerald-400/30'
                      : mission.ready
                        ? 'bg-gradient-to-r from-[#1e1233] via-[#1a102b] to-[#24132f] border-amber-400/60 shadow-lg shadow-amber-500/10'
                        : 'bg-[#140d23] border-white/10'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                          mission.claimed
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                            : mission.ready
                              ? 'bg-amber-400/20 border-amber-300/60 text-amber-300'
                              : 'bg-white/5 border-white/15 text-slate-300'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display font-extrabold text-sm sm:text-base text-white leading-tight">
                            {mission.title}
                          </h3>
                          <span className="px-2 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[10px] font-mono-num font-extrabold">
                            +{mission.empirePoints} EP
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-mono-num font-bold">
                            +${mission.cashBonus.toLocaleString()}
                          </span>
                        </div>

                        <p className="text-xs text-slate-300">{mission.subtitle}</p>

                        {/* Progress Bar */}
                        <div className="space-y-1 pt-0.5">
                          <div className="flex items-center justify-between text-[10px] font-mono-num">
                            <span className="text-slate-400">Progress</span>
                            <span
                              className={
                                mission.claimed || mission.ready
                                  ? 'text-amber-300 font-bold'
                                  : 'text-slate-300 font-semibold'
                              }
                            >
                              {mission.progress}/{mission.target}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${
                                mission.claimed ? 'from-emerald-400 to-teal-400' : mission.accent
                              } transition-all duration-300`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="shrink-0 flex sm:flex-col items-stretch sm:items-end justify-end">
                      {mission.claimed ? (
                        <div className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Claimed</span>
                        </div>
                      ) : mission.ready ? (
                        <button
                          type="button"
                          onClick={() => triggerClaim(mission.id)}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-110 active:scale-95 text-[#12091d] font-display font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/25 transition-all whitespace-nowrap cursor-pointer"
                        >
                          <Gift className="w-4 h-4" />
                          <span>Claim Reward</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onPlayEpisode();
                          }}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Play Now</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* All-3 Completion VIP Daily Sweep Bonus */}
          <div
            className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              current.claimed.vipStreakBonus
                ? 'bg-emerald-950/35 border-emerald-400/35'
                : allThreeClaimed
                  ? 'bg-gradient-to-r from-amber-500/20 via-[#ec4899]/20 to-purple-700/25 border-amber-300/70 shadow-lg'
                  : 'bg-[#120b1f] border-amber-400/20'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400/25 to-[#ec4899]/25 border border-amber-300/50 flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-black text-sm text-amber-200">
                    VIP Daily Sweep Bonus
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-mono-num font-black">
                    +{sweepReward.empirePoints} EP · +${sweepReward.cashBonus.toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Claim all 3 daily missions today to unlock your Boardroom VIP bonus chest.
                </p>
              </div>
            </div>

            {current.claimed.vipStreakBonus ? (
              <div className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                <span>Bonus Claimed</span>
              </div>
            ) : allThreeClaimed ? (
              <button
                type="button"
                onClick={() => triggerClaim('vipStreakBonus')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-[#ec4899] to-amber-400 hover:brightness-110 active:scale-95 text-white font-display font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg transition-all shrink-0 cursor-pointer"
              >
                <Crown className="w-4 h-4" />
                <span>Claim VIP Bonus</span>
              </button>
            ) : (
              <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px] font-mono-num font-bold text-slate-400 text-center shrink-0">
                {completedCoreCount}/3 Claimed
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
