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
    title: 'Bloodlines on Trial',
    tagline: 'When estranged uncles and opportunistic cousins crash breakfast, family name means nothing without receipts.',
    seasonStoryline:
      'With Tiana off to Tokyo, outside relatives crash marble doors with shady buyout mirages and probate claims—until 305 returns to bury the scheme in coastal surf.',
    locationTheme: 'Executive Suites & Rooftop Skyline · Season 12',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_rooftop_restaurant.webp',
  },
  {
    seasonNumber: 13,
    title: 'The Next Generation',
    tagline: 'Counselor Lexi walks back in wearing Prada and court credentials—putting clout chasers under federal heat.',
    seasonStoryline:
      'Fresh off fellowship honors, Lexi Cross confronts ring-light clout, leaked scout lists, and investor penthouse traps, forcing rivals to prove substance over hype before a federal gavel drops.',
    locationTheme: 'Glam Wing, Stage Four & Beach Club · Season 13',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: imgGlamBedroomB2B,
  },
  {
    seasonNumber: 14,
    title: 'Blood Isn’t Always Loyalty (Gen 2 Finale)',
    tagline: 'Poison envelopes expose eight years of ghost receipts as Generation Two graduates into founders and hands the boardroom keys forward.',
    seasonStoryline:
      'Matte-black dossiers hit Darius, Malik, and Khalil—bringing Gen 1 icons Carmen and Saige face-to-face with Gen 2 leaders through sisterhood and brotherhood to seal Clause 15-C, cement their business empires, and pass the keys cleanly to Generation Three.',
    locationTheme: 'Red-Handed VIP & Reunion Arena · Season 14 Gen 2 Finale',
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
