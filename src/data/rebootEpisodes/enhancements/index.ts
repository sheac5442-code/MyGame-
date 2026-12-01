import type { EpisodeEnhancementMap } from './types';
import { SEASONS_01_TO_05_ENHANCEMENTS } from './seasons01to05';
import { SEASONS_06_TO_10_ENHANCEMENTS } from './seasons06to10';
import { SEASONS_11_TO_15_ENHANCEMENTS } from './seasons11to15';
import { SEASONS_16_TO_20_ENHANCEMENTS } from './seasons16to20';
import { SEASONS_21_TO_25_ENHANCEMENTS } from './seasons21to25';

export type { EpisodeEnhancementEntry, EpisodeEnhancementMap } from './types';

/**
 * Master Game-Wide Storyline Enhancement Map covering ALL 25 Seasons / ALL 300 Episodes
 * (S01E01 through S25E12 · 600 brand-new canon-faithful dialogue beats).
 */
export const ALL_EPISODE_ENHANCEMENTS: EpisodeEnhancementMap = {
  ...SEASONS_01_TO_05_ENHANCEMENTS,
  ...SEASONS_06_TO_10_ENHANCEMENTS,
  ...SEASONS_11_TO_15_ENHANCEMENTS,
  ...SEASONS_16_TO_20_ENHANCEMENTS,
  ...SEASONS_21_TO_25_ENHANCEMENTS,
};
