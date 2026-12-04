import { REBOOT_EPISODES_BY_SEASON } from './rebootEpisodes';
import { EpisodeBlueprint, SeasonMeta, VenueId } from '../types/game';
const imgBoardroomCourt = '/images/backgrounds/executive_boardroom_court_1794613794516.webp';
const imgGrandFoyerB2B = '/images/backgrounds/grand_foyer_b2b_1795614892389.webp';
const imgAuditionStageB2B = '/images/backgrounds/audition_stage_b2b_1795614896484.webp';

interface SeasonHeaderSeed {
  seasonNumber: number;
  title: string;
  tagline: string;
  seasonStoryline: string;
  locationTheme: string;
  primaryVenueId: VenueId;
  coverUrl: string;
}

const GEN4_HEADERS: SeasonHeaderSeed[] = [
  {
    seasonNumber: 20,
    title: 'From Baddies to Boardrooms (Dynasty War Premiere)',
    tagline: 'Returning C-Suite legends collide with ruthless new-blood disruptors to open the Dynasty War era.',
    seasonStoryline:
      'Founder Tyshea joins returning C-Suite legends across every era to smash carriage blackouts, open the Permanent Creator Complex, and ignite the six-season Dynasty War for controlling equity.',
    locationTheme: 'Permanent Creator Complex & Finale Arena · Season 20',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: '/images/backgrounds/env_reunion_stage.webp',
  },
  {
    seasonNumber: 21,
    title: 'The Next Chapter',
    tagline: 'The past never stays buried—verified families, loyal husbands, and independent disruptors step into the C-Suite spotlight.',
    seasonStoryline:
      'Following Season 20’s Creator Complex opening, the next-generation cohort unites Founding Families alongside independent fellows Cayla and Miles—while devoted husbands forge authentic brotherhoods.',
    locationTheme: 'Parcel 404 & Youth Creator Labs · Season 21',
    primaryVenueId: VenueId.GRAND_FOYER,
    coverUrl: imgGrandFoyerB2B,
  },
  {
    seasonNumber: 22,
    title: 'Bloodlines and Betrayals',
    tagline: 'Ghost invoice G2-S12 leaks shake bloodlines—until four new powerhouses & fierce families trace receipts clean.',
    seasonStoryline:
      'Adults Camille, Kory, Monae, Zora, Taliyah, and Celeste team alongside Founding Families and youth prodigies to trace mysterious G2-S12 leak ledgers, safeguard independent music & couture credits, and launch the $150K Autonomous Youth Grant.',
    locationTheme: 'Boardroom Audits & Soundstage · Season 22',
    primaryVenueId: VenueId.BOARDROOM_COURT,
    coverUrl: imgBoardroomCourt,
  },
  {
    seasonNumber: 23,
    title: 'The Legacy',
    tagline: 'Five-for-five gold showcases, elected Co-Chairs Cayla & Jordan, and the Brass Time Capsule locked for Centennial.',
    seasonStoryline:
      'Operating autonomously under the $150K grant, Generation 4 wins Nationals Debate, executes Detroit’s 200-Laptop Rain Clinic, debuts Harlem Zero-Waste Couture, stages Zine-Sound Fest, and passes Co-Chair keys equitably to Cayla & Jordan.',
    locationTheme: 'Audition Stage & Grand Foyer Vault · Season 23',
    primaryVenueId: VenueId.AUDITION_STAGE,
    coverUrl: imgAuditionStageB2B,
  },
  {
    seasonNumber: 24,
    title: 'After the Mansion: Married Life',
    tagline: 'Eight iconic household marriages & founding legacy couples tested cleanly through ambition, domestic comedy, brotherhood, & renewed vows.',
    seasonStoryline:
      'Strictly focusing on the adult couples of Families 1–8 alongside Founders Carmen & Marcus while youth thrive on campus, Season 24 navigates business balance, the 50/50 Melrose–Harlem Flagship, the Superyacht brotherhood, a hilarious husbands’ tribute song, and Stage Vow Renewals.',
    locationTheme: 'Penthouse, Boutique & Harbor Yacht · Season 24',
    primaryVenueId: VenueId.ROOFTOP_RESTAURANT,
    coverUrl: '/images/backgrounds/env_rooftop_restaurant.webp',
  },
  {
    seasonNumber: 25,
    title: 'The Family Legacy (Centennial Finale)',
    tagline: 'Four eras, one eternal C-suite crown: 25 Seasons, 300 Episodes — from raw mansion beginnings to generational boardroom legacy.',
    seasonStoryline:
      'All four generations, all eight verified families (Families 1–8), all eight husbands plus Founding Couple Carmen & Marcus, and independent torchbearers Cayla & Miles converge through sisterhood, brotherhood, and hustle to ratify the permanent 50/50 Legacy Charter, celebrate cast-owned businesses, and take Stage 300’s unforgettable final bow.',
    locationTheme: 'Centennial Stage 300 & Parcel 404 · Season 25',
    primaryVenueId: VenueId.REUNION_STAGE,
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
    focus: ep.conflictFocus || 'legacy_summit',
    dramaticTurn: ep.visualDirection,
    endingHook: ep.seasonCliffhangerText || '',
  }));

  return {
    seasonNumber: seed.seasonNumber,
    title: seed.title,
    generation: 4,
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

export const GEN4_SEASONS: SeasonMeta[] = GEN4_HEADERS.map(buildSeasonMetaFromReboot);
