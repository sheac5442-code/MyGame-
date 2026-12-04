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
    tagline: '10 founders, 8 keycards, one hidden VIP Master Key, and a $3,000,000 C-Suite Seed Fund waiting beneath crystal chandeliers.',
    seasonStoryline:
      'Generation One moves into the B2B.TV Mansion competing for a $3,000,000 C-Suite Seed Fund and controlling equity—where 10 founders, 8 keycards, a hidden VIP Master Key, padded decor invoices, and Arthur Holloway’s 1995 Founders Covenant ignite instant mansion warfare.',
    locationTheme: 'B2B.TV Mansion · Gen 1 Founding Era (Season 1)',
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
    title: 'Too Much Pressure (Gen 1 Finale)',
    tagline: 'Five states freeze overnight—testing who folds under liens and who walks out of Gen 1 owning the boardroom.',
    seasonStoryline:
      'Atlantic Commercial Mezzanine freezes accounts across five states simultaneously, padlocking community murals and forcing the founding sisterhood onto open yachts and midnight clubs to reclaim liquidity debt-free and cement Generation One’s C-suite legacy.',
    locationTheme: 'Broad Street & Open Water · Season 6 Gen 1 Finale',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_international_yacht.webp',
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
