/**
 * Legacy Storyline Database — PERMANENTLY DELETED & DISCONNECTED.
 *
 * All previous scripts have been purged from active gameplay.
 * The exclusive playable narrative is `BADDIES TO BOARDROOMS: FROM THE MANSION TO THE C-SUITE`
 * in `/src/data/rebootEpisodes/` (20 Seasons × 12 Episodes = 240 Complete Original Episodes).
 */

export function getMasterScenario(): never {
  throw new Error(
    '[Development Error — Narrative Lock] Legacy globalStorylineDatabase is permanently deleted. All episodes must load exclusively from /src/data/rebootEpisodes/.'
  );
}

export function registerAndValidateChoiceTitle(): never {
  throw new Error(
    '[Development Error — Narrative Lock] Legacy choice template registry is permanently deleted.'
  );
}
