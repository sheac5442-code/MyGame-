import { REBOOT_EPISODES_BY_SEASON } from './rebootEpisodes';
import { EpisodeBlueprint, SeasonMeta, VenueId } from '../types/game';
const imgGrandFoyerB2B = '/images/backgrounds/grand_foyer_b2b_1795614892389.webp';
const imgVipLoungeB2B = '/images/backgrounds/vip_lounge_b2b_clean_1795614919260.webp';
const imgGlamBedroomB2B = '/images/backgrounds/glam_bedroom_b2b_1795614896901.webp';

interface SeasonHeaderSeed {
  seasonNumber: number;
  title: string;
  tagline: string;
  seasonStoryline: string;
  locationTheme: string;
  primaryVenueId: VenueId;
  coverUrl: string;
}

const GEN1_HEADERS: SeasonHeaderSeed[] = [
  {
    seasonNumber: 1,
    title: 'The House Always Wins',
    tagline: 'Eight fearless women, an unfinished ledger, and a 1995 Founders Covenant waiting beneath crystal chandeliers.',
    seasonStoryline:
      'Generation One moves into the luxury mansion with raw reality-TV energy expecting instant glamour—only to uncover padded decor invoices, unpaid stipends, blackout sabotage, and Arthur Holloway’s 1995 Founders Covenant, sparking their rise from baddies to boardroom owners.',
    locationTheme: 'Baddies to Boardrooms · Season 1 Founding Era',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: imgGrandFoyerB2B,
  },
  {
    seasonNumber: 2,
    title: 'Blood, Deeds & The Co-Op',
    tagline: 'Brickell Prime knocks at the gate, North Broad fights foreclosure, and one stolen key fob splits supper in half.',
    seasonStoryline:
      'Miami closer Brielle enters days after tearing Brickell Prime’s 20% poaching bounty in half, helping Keisha save her Philly gym and guiding the cast Co-Op—until a 2005 West End deed and missing key fob #M-09 ignite rooftop chaos.',
    locationTheme: 'Mansion Suites & Historic West End · Season 2',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_rooftop_restaurant.webp',
  },
  {
    seasonNumber: 3,
    title: 'Loyalty Ain’t Free',
    tagline: 'When seven-figure buyout offers flash across marble, sisterhood discovers its real market price.',
    seasonStoryline:
      'Cayman Venture Syndicate dangles seven-figure exclusivity checks before Carmen, Nylah NyNy, and Saige to fracture the Mansion Co-Op—unleashing burner leaks, Club Onyx walkouts, and high-wire escrow wars.',
    locationTheme: 'Velvet VIP Lounge & Yacht Harbor · Season 3',
    primaryVenueId: VenueId.VIP_LOUNGE,
    coverUrl: imgVipLoungeB2B,
  },
  {
    seasonNumber: 4,
    title: 'The Unedited Cloud',
    tagline: 'Nothing stays deleted when unedited cloud drives, glam-room metadata, and 2019 letters hit the screen.',
    seasonStoryline:
      'Roxy’s fierce return detonates stored cloud recordings and metadata trails that force every veteran to put personal motives, hidden 2019 letters, and secret retainers straight on velvet.',
    locationTheme: 'Confessional Studio & Glam Wing · Season 4',
    primaryVenueId: VenueId.CONFESSIONAL_ROOM,
    coverUrl: imgGlamBedroomB2B,
  },
  {
    seasonNumber: 5,
    title: 'Two Deeds, One Roof',
    tagline: 'Outside the Annex Lot, a 1996 satin jacket unlocks bloodlines tying Buckhead and the Bronx to the crown.',
    seasonStoryline:
      'Nyx traces a 1996 satin-jacket messenger back to Aunt Denise and Uncle Darnell, proving two founding deeds sit beneath one roof as injunction battles and Detroit warehouse audits reshape the inner circle.',
    locationTheme: 'The Annex Lot & Executive Mansion · Season 5',
    primaryVenueId: VenueId.NEIGHBORHOOD_STREET,
    coverUrl: '/images/backgrounds/env_kitchen.webp',
  },
  {
    seasonNumber: 6,
    title: 'Too Much Pressure',
    tagline: 'Five states freeze overnight—testing who folds under liens and who turns heat into neighborhood gold.',
    seasonStoryline:
      'Atlantic Commercial Mezzanine freezes accounts across five states simultaneously, padlocking community murals and forcing the cast onto open yachts and midnight clubs to reclaim liquidity debt-free.',
    locationTheme: 'Broad Street & Open Water · Season 6',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_international_yacht.webp',
  },
  {
    seasonNumber: 7,
    title: 'The Crown Tax (Gen 1 Finale)',
    tagline: 'Seven seasons converge on one $1.84M bill—proving whether the founding sisterhood breaks or walks out as boardroom CEOs.',
    seasonStoryline:
      'A surprise $1.84 Million 1995 Founding Tax Assessment drops across the foyer carpet, uniting Carmen, Jayda, Saige, Nylah NyNy, Roxy, Nyx, Keisha, and Tyshea through sisterhood and hustle to lock an ironclad ownership charter and pass the C-suite torch cleanly to Generation Two.',
    locationTheme: 'Grand Mansion & Reunion Arena · Season 7 Gen 1 Finale',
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
    generation: 1,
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

export const GEN1_SEASONS: SeasonMeta[] = GEN1_HEADERS.map(buildSeasonMetaFromReboot);
