import {
  AFTER_DARK_WEEKLY_SCHEDULE,
  AfterDarkProgram,
  AfterDarkScheduleSlot,
  BADDIES_AFTER_DARK_PROGRAMS,
} from '../data/baddiesAfterDarkData';
import { readProtectedStorage, writeProtectedStorage } from '../utils/secureSaveStorage';

export const BADDIES_AFTER_DARK_STORAGE_KEY = 'b2b_baddies_after_dark_v1';

export interface BaddiesAfterDarkState {
  watchedProgramIds: string[];
  /** Exact saved beat index per in-progress program so players can Pause & Resume where they stopped */
  resumeBeatByProgramId: Record<string, number>;
  /** Most-recently-watched / started program IDs (newest first) */
  recentlyWatchedIds: string[];
  /** Program IDs whose "New Episode" notification banner/dot has been acknowledged */
  seenProgramIds: string[];
  /** Interactive Reunion / viewer poll choices saved cleanly without altering main game relationships */
  viewerChoiceByProgramId: Record<string, string>;
}

const DEFAULT_STATE: BaddiesAfterDarkState = {
  watchedProgramIds: [],
  resumeBeatByProgramId: {},
  recentlyWatchedIds: [],
  seenProgramIds: [],
  viewerChoiceByProgramId: {},
};

export function loadBaddiesAfterDarkState(): BaddiesAfterDarkState {
  try {
    const raw = readProtectedStorage(BADDIES_AFTER_DARK_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<BaddiesAfterDarkState>;
    return {
      watchedProgramIds: Array.isArray(parsed.watchedProgramIds)
        ? parsed.watchedProgramIds
        : [],
      resumeBeatByProgramId:
        parsed.resumeBeatByProgramId && typeof parsed.resumeBeatByProgramId === 'object'
          ? parsed.resumeBeatByProgramId
          : {},
      recentlyWatchedIds: Array.isArray(parsed.recentlyWatchedIds)
        ? parsed.recentlyWatchedIds
        : [],
      seenProgramIds: Array.isArray(parsed.seenProgramIds) ? parsed.seenProgramIds : [],
      viewerChoiceByProgramId:
        parsed.viewerChoiceByProgramId && typeof parsed.viewerChoiceByProgramId === 'object'
          ? parsed.viewerChoiceByProgramId
          : {},
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveBaddiesAfterDarkState(state: BaddiesAfterDarkState): void {
  try {
    writeProtectedStorage(BADDIES_AFTER_DARK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function clearBaddiesAfterDarkState(): BaddiesAfterDarkState {
  try {
    localStorage.removeItem(BADDIES_AFTER_DARK_STORAGE_KEY);
  } catch {
    // ignore
  }
  return { ...DEFAULT_STATE };
}

export function getAvailableAfterDarkPrograms(maxUnlockedEpisode: number): AfterDarkProgram[] {
  return BADDIES_AFTER_DARK_PROGRAMS.filter((p) => p.unlockEpisodeId <= maxUnlockedEpisode);
}

export function getUpcomingAfterDarkPrograms(maxUnlockedEpisode: number): AfterDarkProgram[] {
  return BADDIES_AFTER_DARK_PROGRAMS.filter((p) => p.unlockEpisodeId > maxUnlockedEpisode).sort(
    (a, b) => a.unlockEpisodeId - b.unlockEpisodeId
  );
}

export function getNewlyAvailableNotifications(
  state: BaddiesAfterDarkState,
  maxUnlockedEpisode: number
): AfterDarkProgram[] {
  return getAvailableAfterDarkPrograms(maxUnlockedEpisode).filter(
    (p) => !state.seenProgramIds.includes(p.id) && !state.watchedProgramIds.includes(p.id)
  );
}

export function getTodayScheduleSlot(): AfterDarkScheduleSlot {
  const todayIdx = new Date().getDay();
  return (
    AFTER_DARK_WEEKLY_SCHEDULE.find((s) => s.dayIndex === todayIdx) ||
    AFTER_DARK_WEEKLY_SCHEDULE[4] // Friday Premiere fallback
  );
}

/**
 * Selects today's Featured Program of the Day from genuinely available programs,
 * prioritizing Friday Premiere Night on Fridays and unwatched specials matching today's slot.
 */
export function getFeaturedProgramOfTheDay(
  state: BaddiesAfterDarkState,
  maxUnlockedEpisode: number
): { program: AfterDarkProgram; slot: AfterDarkScheduleSlot } {
  const slot = getTodayScheduleSlot();
  const available = getAvailableAfterDarkPrograms(maxUnlockedEpisode);
  const matchingToday = available.filter((p) => p.categoryId === slot.categoryId);
  const unwatchedToday = matchingToday.find((p) => !state.watchedProgramIds.includes(p.id));
  if (unwatchedToday) return { program: unwatchedToday, slot };
  if (matchingToday[0]) return { program: matchingToday[0], slot };

  const fridayPremiere = available.find(
    (p) => p.isFlagshipPremiere && !state.watchedProgramIds.includes(p.id)
  );
  if (fridayPremiere) return { program: fridayPremiere, slot };

  return {
    program: available[0] || BADDIES_AFTER_DARK_PROGRAMS[0],
    slot,
  };
}
