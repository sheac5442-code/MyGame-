import {
  ALL_REBOOT_EPISODES,
  ALL_SEASON_NUMBERS,
  EXPECTED_EPISODES_PER_SEASON,
  EXPECTED_TOTAL_EPISODES,
  EXPECTED_TOTAL_SEASONS,
  getRebootEpisodeById,
  getRebootEpisodesBySeason,
} from './rebootEpisodes';
import { EpisodeData } from '../types/game';

/**
 * Authoritative Entry Point for Baddies to Boardrooms: From the Mansion to the C-Suite
 * 25 Seasons (Seasons 1–20 + The Next Chapter Seasons 21–25) × 12 Episodes = 300 Complete Episodes
 *
 * ZERO fallback to legacy storylines or procedural episode builders.
 */
export { ALL_SEASON_NUMBERS };
export const TOTAL_FRANCHISE_EPISODES = EXPECTED_TOTAL_EPISODES;
export const TOTAL_FRANCHISE_SEASONS = EXPECTED_TOTAL_SEASONS;
export const EPISODES_PER_SEASON = EXPECTED_EPISODES_PER_SEASON;

/**
 * Free-to-Play Episode Access Rules:
 * - All 25 Seasons and all 300 Episodes are 100% FREE and open with zero paywalls.
 */
export const FREE_EPISODE_IDS: readonly number[] = ALL_REBOOT_EPISODES.map((ep) => ep.id);
export const FREE_SEASON_NUMBERS: readonly number[] = ALL_SEASON_NUMBERS;

export function isFreeSeason(_seasonNumber: number): boolean {
  return true;
}

export function isFreeEpisode(_ep: Pick<EpisodeData, 'season' | 'episodeInSeason'>): boolean {
  return true;
}

export function getFreeEpisodeIds(): number[] {
  return [...FREE_EPISODE_IDS];
}

export function getDefaultPaidSeason(seasonNumber?: number): number {
  if (typeof seasonNumber === 'number' && ALL_SEASON_NUMBERS.includes(seasonNumber)) {
    return seasonNumber;
  }
  return 1;
}

export function getEpisodeById(episodeId: number): EpisodeData {
  return getRebootEpisodeById(episodeId);
}

export function getEpisodesBySeason(seasonNumber: number): EpisodeData[] {
  return getRebootEpisodesBySeason(seasonNumber);
}

export function getAllFranchiseEpisodes(): EpisodeData[] {
  return ALL_REBOOT_EPISODES;
}

/**
 * Calculates the true next non-completed episode across all 25 seasons (S01–S25).
 * Evaluates completed episodes chronologically so players resume at their exact frontier
 * (e.g., S08E11 when S08E10 was just completed) instead of defaulting back to S01E01.
 */
export function getLatestNonCompletedEpisode(
  completedEpisodeIds: number[],
  options?: {
    preferredSeason?: number | null;
    lastPlayedEpisodeId?: number | null;
  }
): EpisodeData {
  const validCompleted = completedEpisodeIds.filter(
    (id) => Number.isInteger(id) && id >= 1 && id <= TOTAL_FRANCHISE_EPISODES
  );
  const completedSet = new Set<number>(validCompleted);

  const validLastPlayed =
    typeof options?.lastPlayedEpisodeId === 'number' &&
    options.lastPlayedEpisodeId >= 1 &&
    options.lastPlayedEpisodeId <= TOTAL_FRANCHISE_EPISODES
      ? getEpisodeById(options.lastPlayedEpisodeId)
      : null;

  const validPreferredSeason =
    typeof options?.preferredSeason === 'number' &&
    ALL_SEASON_NUMBERS.includes(options.preferredSeason)
      ? options.preferredSeason
      : null;

  if (validCompleted.length > 0) {
    const highestCompletedId = Math.max(...validCompleted);
    const highestCompletedSeason = getEpisodeById(highestCompletedId).season;

    const nextAfterFrontier =
      ALL_REBOOT_EPISODES.find(
        (ep) => ep.id > highestCompletedId && !completedSet.has(ep.id)
      ) || null;

    if (
      validLastPlayed &&
      !completedSet.has(validLastPlayed.id) &&
      (validLastPlayed.id >= highestCompletedId ||
        (validPreferredSeason !== null &&
          validPreferredSeason > 1 &&
          validLastPlayed.season === validPreferredSeason))
    ) {
      return validLastPlayed;
    }

    if (
      validPreferredSeason !== null &&
      validPreferredSeason > 1 &&
      validPreferredSeason !== highestCompletedSeason
    ) {
      const unwatchedInPreferred = getEpisodesBySeason(validPreferredSeason).find(
        (ep) => !completedSet.has(ep.id)
      );
      if (unwatchedInPreferred) {
        return unwatchedInPreferred;
      }
    }

    if (nextAfterFrontier) {
      return nextAfterFrontier;
    }

    const firstRemainingUncompleted = ALL_REBOOT_EPISODES.find(
      (ep) => !completedSet.has(ep.id)
    );
    if (firstRemainingUncompleted) {
      return firstRemainingUncompleted;
    }

    return ALL_REBOOT_EPISODES[ALL_REBOOT_EPISODES.length - 1];
  }

  if (validLastPlayed) {
    return validLastPlayed;
  }

  if (validPreferredSeason !== null) {
    return getEpisodesBySeason(validPreferredSeason)[0];
  }

  return ALL_REBOOT_EPISODES[0];
}
