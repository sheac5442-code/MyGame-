import { GenerationMeta, SeasonMeta } from '../types/game';
import { GEN1_SEASONS } from './seasonStorylinesGen1';
import { GEN2_SEASONS } from './seasonStorylinesGen2';
import { GEN3_SEASONS } from './seasonStorylinesGen3';
import { GEN4_SEASONS } from './seasonStorylinesNextChapter';
const imgGrandFoyerB2B = '/images/backgrounds/grand_foyer_b2b_1795614892389.webp';
const imgAuditionStageB2B = '/images/backgrounds/audition_stage_b2b_1795614896484.webp';

/**
 * 4-Generation Franchise Structure (25 Playable Seasons · 300 Playable Episodes)
 * Baddies to Boardrooms: From the Mansion to the C-Suite + The Next Chapter (Seasons 21–25)
 */
export const GENERATIONS_CATALOG: GenerationMeta[] = [
  {
    id: 1,
    title: 'Generation One: The Women Who Built the Name',
    eraSubtitle: 'Seasons 1–7 · Original Founders & Boardroom Pioneers',
    seasonStart: 1,
    seasonEnd: 7,
    description:
      'Seven seasons following the founding women who walk in with raw reality-TV fire—then expose shady retainers, defend community deeds, build the Cast Co-Op, and walk out as boardroom founders under the 1995 Founders Covenant.',
    signatureCast: ['carmen', 'jayda', 'nyx', 'saige', 'amara', 'monique', 'keisha'],
    accentHex: '#ec4899',
    bannerUrl: imgGrandFoyerB2B,
  },
  {
    id: 2,
    title: 'Generation Two: The Women Who Inherited the Pressure',
    eraSubtitle: 'Seasons 8–14 · High-Stakes Inheritors & Power Players',
    seasonStart: 8,
    seasonEnd: 14,
    description:
      'Seven explosive seasons where rising stars and brotherhood power players turn mansion friction into equity—battling hostile buyouts, courtroom heat, and ghost receipts to step into executive ownership.',
    signatureCast: ['lexi', 'tiana', 'valentina', 'diamond', 'khalil', 'trey', 'darius'],
    accentHex: '#38bdf8',
    bannerUrl: '/images/backgrounds/env_penthouse_apt.webp',
  },
  {
    id: 3,
    title: 'Generation Three: The Women Who Decide What Comes Next',
    eraSubtitle: 'Seasons 15–20 · Future Architects & C-Suite Founders',
    seasonStart: 15,
    seasonEnd: 20,
    description:
      'Six unforgettable seasons uniting creators, filmmakers, and three generations of icons to shatter gatekeepers, launch cast-owned ventures, and open the Permanent Creator Complex as boardroom CEOs.',
    signatureCast: ['zuri', 'chanel', 'priya', 'zena', 'julian', 'nasir', 'zari'],
    accentHex: '#eab308',
    bannerUrl: '/images/backgrounds/env_reunion_stage.webp',
  },
  {
    id: 4,
    title: 'Generation Four: The Next Chapter & Family Legacy',
    eraSubtitle: 'Seasons 21–25 · Verified Canon Families, Married Life & Centennial Finale',
    seasonStart: 21,
    seasonEnd: 25,
    description:
      'Five historic expansion seasons uniting all eight verified canon families, devoted husbands, independent fellows Cayla & Miles, and four generations of self-made business owners and CEOs for the 300-episode Legacy Finale.',
    signatureCast: ['simone', 'devon', 'phoenix', 'jordan', 'nia', 'cayla', 'miles'],
    accentHex: '#10b981',
    bannerUrl: imgAuditionStageB2B,
  },
];

/**
 * 25 Full Seasons × 12 Episodes = 300 Playable Episodes (Seasons 1–25)
 */
export const SEASONS_CATALOG: SeasonMeta[] = [
  ...GEN1_SEASONS,
  ...GEN2_SEASONS,
  ...GEN3_SEASONS,
  ...GEN4_SEASONS,
];
