import { EpisodeData } from '../../types/game';
import { REBOOT_S01_PART_A } from './s01a';
import { REBOOT_S01_PART_B } from './s01b';
import { REBOOT_S02_PART_A } from './s02a';
import { REBOOT_S02_PART_B } from './s02b';
import { REBOOT_S03_PART_A } from './s03a';
import { REBOOT_S03_PART_B } from './s03b';
import { REBOOT_S04_PART_A } from './s04a';
import { REBOOT_S04_PART_B } from './s04b';
import { REBOOT_S05_PART_A } from './s05a';
import { REBOOT_S05_PART_B } from './s05b';
import { REBOOT_S06_PART_A } from './s06a';
import { REBOOT_S06_PART_B } from './s06b';
import { REBOOT_S07_PART_A } from './s07a';
import { REBOOT_S07_PART_B } from './s07b';
import { REBOOT_S08_PART_A } from './s08a';
import { REBOOT_S08_PART_B } from './s08b';
import { REBOOT_S09_PART_A } from './s09a';
import { REBOOT_S09_PART_B } from './s09b';
import { REBOOT_S10_PART_A } from './s10a';
import { REBOOT_S10_PART_B } from './s10b';
import { REBOOT_S11_PART_A } from './s11a';
import { REBOOT_S11_PART_B } from './s11b';
import { REBOOT_S12_PART_A } from './s12a';
import { REBOOT_S12_PART_B } from './s12b';
import { REBOOT_S13_PART_A } from './s13a';
import { REBOOT_S13_PART_B } from './s13b';
import { REBOOT_S14_PART_A } from './s14a';
import { REBOOT_S14_PART_B } from './s14b';
import { REBOOT_S15_PART_A } from './s15a';
import { REBOOT_S15_PART_B } from './s15b';
import { REBOOT_S16_PART_A } from './s16a';
import { REBOOT_S16_PART_B } from './s16b';
import { REBOOT_S17_PART_A } from './s17a';
import { REBOOT_S17_PART_B } from './s17b';
import { REBOOT_S18_PART_A } from './s18a';
import { REBOOT_S18_PART_B } from './s18b';
import { REBOOT_S19_PART_A } from './s19a';
import { REBOOT_S19_PART_B } from './s19b';
import { REBOOT_S20_PART_A } from './s20a';
import { REBOOT_S20_PART_B } from './s20b';
import { REBOOT_S31_PART_A } from './s31a';
import { REBOOT_S31_PART_B } from './s31b';
import { REBOOT_S32_PART_A } from './s32a';
import { REBOOT_S32_PART_B } from './s32b';
import { REBOOT_S33_PART_A } from './s33a';
import { REBOOT_S33_PART_B } from './s33b';
import { REBOOT_S34_PART_A } from './s34a';
import { REBOOT_S34_PART_B } from './s34b';
import { REBOOT_S35_PART_A } from './s35a';
import { REBOOT_S35_PART_B } from './s35b';

export const AUTHORITATIVE_SERIES_TITLE = 'BADDIES TO BOARDROOMS: THE HOUSE ALWAYS WINS';
export const ALL_SEASON_NUMBERS: number[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
];
export const EXPECTED_TOTAL_SEASONS = ALL_SEASON_NUMBERS.length;
export const EXPECTED_EPISODES_PER_SEASON = 12;
export const EXPECTED_TOTAL_EPISODES = EXPECTED_TOTAL_SEASONS * EXPECTED_EPISODES_PER_SEASON;

const RAW_EPISODE_PARTS: EpisodeData[][] = [
  REBOOT_S01_PART_A,
  REBOOT_S01_PART_B,
  REBOOT_S02_PART_A,
  REBOOT_S02_PART_B,
  REBOOT_S03_PART_A,
  REBOOT_S03_PART_B,
  REBOOT_S04_PART_A,
  REBOOT_S04_PART_B,
  REBOOT_S05_PART_A,
  REBOOT_S05_PART_B,
  REBOOT_S06_PART_A,
  REBOOT_S06_PART_B,
  REBOOT_S07_PART_A,
  REBOOT_S07_PART_B,
  REBOOT_S08_PART_A,
  REBOOT_S08_PART_B,
  REBOOT_S09_PART_A,
  REBOOT_S09_PART_B,
  REBOOT_S10_PART_A,
  REBOOT_S10_PART_B,
  REBOOT_S11_PART_A,
  REBOOT_S11_PART_B,
  REBOOT_S12_PART_A,
  REBOOT_S12_PART_B,
  REBOOT_S13_PART_A,
  REBOOT_S13_PART_B,
  REBOOT_S14_PART_A,
  REBOOT_S14_PART_B,
  REBOOT_S15_PART_A,
  REBOOT_S15_PART_B,
  REBOOT_S16_PART_A,
  REBOOT_S16_PART_B,
  REBOOT_S17_PART_A,
  REBOOT_S17_PART_B,
  REBOOT_S18_PART_A,
  REBOOT_S18_PART_B,
  REBOOT_S19_PART_A,
  REBOOT_S19_PART_B,
  REBOOT_S20_PART_A,
  REBOOT_S20_PART_B,
  REBOOT_S31_PART_A,
  REBOOT_S31_PART_B,
  REBOOT_S32_PART_A,
  REBOOT_S32_PART_B,
  REBOOT_S33_PART_A,
  REBOOT_S33_PART_B,
  REBOOT_S34_PART_A,
  REBOOT_S34_PART_B,
  REBOOT_S35_PART_A,
  REBOOT_S35_PART_B,
];

const mergedEpisodes = RAW_EPISODE_PARTS.flat().sort((a, b) => a.id - b.id);

export const REBOOT_EPISODES_BY_ID = new Map<number, EpisodeData>();
export const REBOOT_EPISODES_BY_SEASON = new Map<number, EpisodeData[]>();

for (const ep of mergedEpisodes) {
  if (REBOOT_EPISODES_BY_ID.has(ep.id)) {
    throw new Error(
      `[Development Error — Storyline Reboot Integrity] Duplicate episode ID detected: #${ep.id} (${ep.code} "${ep.title}").`
    );
  }
  REBOOT_EPISODES_BY_ID.set(ep.id, ep);

  const list = REBOOT_EPISODES_BY_SEASON.get(ep.season) || [];
  list.push(ep);
  REBOOT_EPISODES_BY_SEASON.set(ep.season, list);
}

for (let id = 1; id <= EXPECTED_TOTAL_EPISODES; id++) {
  if (!REBOOT_EPISODES_BY_ID.has(id)) {
    const missingSeason = Math.floor((id - 1) / EXPECTED_EPISODES_PER_SEASON) + 1;
    const missingEp = ((id - 1) % EXPECTED_EPISODES_PER_SEASON) + 1;
    throw new Error(
      `[Development Error — Missing Reboot Episode] Episode S${String(missingSeason).padStart(
        2,
        '0'
      )}E${String(missingEp).padStart(
        2,
        '0'
      )} (global ID #${id}) is missing from ${AUTHORITATIVE_SERIES_TITLE}. Refusing legacy fallback.`
    );
  }
}

export const ALL_REBOOT_EPISODES: EpisodeData[] = Array.from(
  { length: EXPECTED_TOTAL_EPISODES },
  (_, idx) => REBOOT_EPISODES_BY_ID.get(idx + 1)!
);

export function getRebootEpisodeById(episodeId: number): EpisodeData {
  const numericId = Math.round(Number(episodeId));
  const found = REBOOT_EPISODES_BY_ID.get(numericId);
  if (!found) {
    throw new Error(
      `[Development Error — Missing Reboot Episode] Requested episode ID #${episodeId} does not exist in ${AUTHORITATIVE_SERIES_TITLE} (valid range: 1..${EXPECTED_TOTAL_EPISODES}). Refusing legacy fallback.`
    );
  }
  return found;
}

export function getRebootEpisodesBySeason(seasonNumber: number): EpisodeData[] {
  const numericSeason = Math.round(Number(seasonNumber));
  const list = REBOOT_EPISODES_BY_SEASON.get(numericSeason);
  if (!list || list.length !== EXPECTED_EPISODES_PER_SEASON) {
    throw new Error(
      `[Development Error — Missing Reboot Season] Season ${seasonNumber} is missing or incomplete (${
        list?.length || 0
      }/${EXPECTED_EPISODES_PER_SEASON} episodes) in ${AUTHORITATIVE_SERIES_TITLE}. Refusing legacy fallback.`
    );
  }
  return list;
}
