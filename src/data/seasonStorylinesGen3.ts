import { REBOOT_EPISODES_BY_SEASON } from './rebootEpisodes';
import { EpisodeBlueprint, SeasonMeta, VenueId } from '../types/game';
const imgAuditionStageB2B = '/images/backgrounds/audition_stage_b2b_1795614896484.webp';
const imgVipLoungeB2B = '/images/backgrounds/vip_lounge_b2b_clean_1795614919260.webp';

interface SeasonHeaderSeed {
  seasonNumber: number;
  title: string;
  tagline: string;
  seasonStoryline: string;
  locationTheme: string;
  primaryVenueId: VenueId;
  coverUrl: string;
}

const GEN3_HEADERS: SeasonHeaderSeed[] = [
  {
    seasonNumber: 15,
    title: 'The Fame Game',
    tagline: 'New crown, zero free passes—raw documentary footage exposes every diamond filter on concrete.',
    seasonStoryline:
      'Generation Three storms in behind Zuri Monroe, Chanel, Priya, Zena, and Julian—transforming raw audition-stage fire into real creative equity from the Mansion to Paris runway boardrooms.',
    locationTheme: 'Media Mansion & Audition Stage · Season 15',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: imgAuditionStageB2B,
  },
  {
    seasonNumber: 16,
    title: 'Everybody Has a Price',
    tagline: 'When Parcel 404 bidders flash seven-figure bluffs, Salvador sunset meets unbought sisterhood.',
    seasonStoryline:
      'Following Priya’s Paris departure, South Beach stylist Julian welcomes Zari and Kenya into high-stakes buyout warfare as Hollis Sterling tries buying Parcel 404 out from under the house.',
    locationTheme: 'Salvador Yacht & Penthouse Boardroom · Season 16',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_international_yacht.webp',
  },
  {
    seasonNumber: 17,
    title: 'The Past Is Still Here',
    tagline: 'Unsealed Jersey-Port manifests and Crate #AB-SEC2 haul cartel receipts into open daylight.',
    seasonStoryline:
      'Newark logistics powerhouse Nasir storms in with unsealed NJ-14B manifests—dragging Veronica Sterling’s cartel paperwork across Elm Street and Stage Four until birthrights are restored.',
    locationTheme: 'Unsealed Vaults & Elm Block · Season 17',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: imgVipLoungeB2B,
  },
  {
    seasonNumber: 18,
    title: 'No More Playing Nice',
    tagline: 'Velvet gloves burn cleanly as Paris regulatory receipts shred maritime traps and cutaway lies.',
    seasonStoryline:
      'Priya sweeps back from Paris armed with international regulatory receipts—uniting eight cast leaders to torch island extortion plots, expose shady cutaways, and sweep the Reunion unopposed.',
    locationTheme: 'City Nightclub & Beach Shores · Season 18',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_beach_pool.webp',
  },
  {
    seasonNumber: 19,
    title: 'The Final Receipts',
    tagline: 'Three generations lock doors together under one chandelier—drafting the permanent Mansion Constitution.',
    seasonStoryline:
      'Gen 1 heavyweight Carmen, Gen 2 Counsel Lexi Cross, and Gen 3 architect Zuri converge on twin mahogany doors to settle two decades of receipts and ratify an unbreakable Constitution.',
    locationTheme: 'Three-Era Summit Mansion · Season 19',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_penthouse_apt.webp',
  },
  {
    seasonNumber: 20,
    title: 'From Baddies to Boardrooms (Series Finale)',
    tagline: 'Own the whole empire: 20 seasons, 240 episodes, three eras united—from the mansion floor straight to the C-suite.',
    seasonStoryline:
      'Founder Tyshea joins legends across all three generations to smash carriage blackouts, open the Permanent Creator Complex, seal an eternal cast-owned endowment, and take the final bow as business owners, founders, and boardroom CEOs on Stage 240.',
    locationTheme: 'Permanent Creator Complex & Finale Arena · Season 20',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_reunion_stage.webp',
  },
];

function buildSeasonMetaFromReboot(seed: SeasonHeaderSeed): SeasonMeta {
  const episodes = REBOOT_EPISODES_BY_SEASON.get(seed.seasonNumber) || [];
  const castSet = new Set<string>();
  episodes.forEach((ep) => ep.activeCharacters.forEach((cid) => castSet.add(cid)));

  const episodeBlueprints: EpisodeBlueprint[] = episodes.map((ep) => ({
    ep: ep.episodeInSeason,
    title: ep.title,
    premise: ep.synopsis,
    focus: ep.conflictFocus || 'house_leadership',
    dramaticTurn: ep.visualDirection,
    endingHook: ep.seasonCliffhangerText || '',
  }));

  return {
    seasonNumber: seed.seasonNumber,
    title: seed.title,
    generation: 3,
    tagline: seed.tagline,
    seasonStoryline: seed.seasonStoryline,
    locationTheme: seed.locationTheme,
    primaryVenueId: seed.primaryVenueId,
    coverUrl: seed.coverUrl,
    featuredCast: Array.from(castSet),
    episodeTitles: episodes.map((ep) => ep.title),
    episodeBlueprints,
  };
}

export const GEN3_SEASONS: SeasonMeta[] = GEN3_HEADERS.map(buildSeasonMetaFromReboot);
