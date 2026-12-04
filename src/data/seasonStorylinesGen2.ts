import { REBOOT_EPISODES_BY_SEASON } from './rebootEpisodes';
import { EpisodeBlueprint, SeasonMeta, VenueId } from '../types/game';
const imgGrandFoyerB2B = '/images/backgrounds/grand_foyer_b2b_1795614892389.webp';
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

const GEN2_HEADERS: SeasonHeaderSeed[] = [
  {
    seasonNumber: 7,
    title: 'The Crown Tax (Gen 2 Premiere)',
    tagline: 'A $1.84M founding tax bill collides with incoming heirs and protégés ready to trigger hostile takeovers.',
    seasonStoryline:
      'A surprise $1.84 Million 1995 Founding Tax Assessment drops across the foyer carpet, colliding Gen 1 veterans with ambitious Generation Two heirs and protégés fighting over inherited empires and blood grudges.',
    locationTheme: 'Grand Mansion & Reunion Arena · Season 7 Gen 2 Premiere',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_reunion_stage.webp',
  },
  {
    seasonNumber: 8,
    title: 'Everybody Wants the Crown',
    tagline: 'New blood steps over old marble—and it takes four minutes for unsigned leases and velvet audits to explode.',
    seasonStoryline:
      'Generation Two (Lexi, Tiana, Valentina, Diamond, Khalil) inherits the mansion with raw street-smart hustle and executive ambitions—turning double-booked suites, VIP leaks, and Harlem-to-Inglewood rivalries into real ownership.',
    locationTheme: 'Inherited Mansion & Nightlife Strip · Season 8',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: imgGrandFoyerB2B,
  },
  {
    seasonNumber: 9,
    title: 'No More Secrets',
    tagline: 'Twelve tailored trunks, missing logins, forged signatures—and a Brickell note nobody wants to claim.',
    seasonStoryline:
      'Harlem stylist Khalil sparks a forensic reckoning when missing logins and forged Brickell documents surface mid-tour—pulling Trey and veterans into deep-water yacht confrontations before Twelve Arenas.',
    locationTheme: 'Penthouse, Yacht & Compton Stage · Season 9',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_international_yacht.webp',
  },
  {
    seasonNumber: 10,
    title: 'Beat Trunks & Boxing Gloves',
    tagline: 'New sounds, new rules—until zoning boards, wiretaps, and injunctions force the cast to fight in daylight.',
    seasonStoryline:
      'Compton hitmaker Trey and Brooklyn prodigy Malik collide inside studio suites while zoning ambushes and velvet wiretaps divide housemates over loyalty versus equity.',
    locationTheme: 'VIP Lounge & Audition Studio · Season 10',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_city_nightclub.webp',
  },
  {
    seasonNumber: 11,
    title: 'Bed-Stuy to Crenshaw',
    tagline: 'Freight trunks, warehouse lockouts, and factoring traps test whether street hustlers survive coastal stakes.',
    seasonStoryline:
      'Bed-Stuy wholesale operator Darius wheels freight trunks straight into luxury glam suites—sparking warehouse raids, bootleg mall takedowns, and a global graduation showdown before Tokyo.',
    locationTheme: 'Neighborhood Streets & Penthouse · Season 11',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_penthouse_apt.webp',
  },
  {
    seasonNumber: 12,
    title: 'Bloodlines on Trial (Gen 2 Finale)',
    tagline: 'When estranged uncles and opportunistic rivals crash breakfast, inherited name means nothing without receipts.',
    seasonStoryline:
      'With Tiana off to Tokyo, outside relatives and hostile buyout brokers crash marble doors with probate traps—forcing Generation Two to prove who truly owns the boardroom before the Global Syndicate era begins.',
    locationTheme: 'Executive Suites & Rooftop Skyline · Season 12 Gen 2 Finale',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_rooftop_restaurant.webp',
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
    generation: 2,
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

export const GEN2_SEASONS: SeasonMeta[] = GEN2_HEADERS.map(buildSeasonMetaFromReboot);
