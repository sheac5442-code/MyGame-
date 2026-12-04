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
    title: 'Generation One: Original Founders & Boardroom Pioneers',
    eraSubtitle: 'Seasons 1–6 · Episodes 1–72 · Original Founders & Boardroom Pioneers',
    seasonStart: 1,
    seasonEnd: 6,
    description:
      'Six explosive founding seasons launching with "The House Always Wins" and "Keycards & Chandeliers"—10 founders, 8 keycards, one hidden VIP Master Key, and a $3,000,000 C-Suite Seed Fund sparking immediate mansion warfare.',
    signatureCast: ['carmen', 'jayda', 'nyx', 'saige', 'amara', 'monique', 'keisha'],
    accentHex: '#ec4899',
    bannerUrl: imgGrandFoyerB2B,
  },
  {
    id: 2,
    title: 'Generation Two: Heirs, Protégés & Hostile Takeovers',
    eraSubtitle: 'Seasons 7–12 · Episodes 73–144 · Heirs, Protégés & Hostile Takeovers',
    seasonStart: 7,
    seasonEnd: 12,
    description:
      'Six high-voltage seasons where the next generation enters with inherited empires and blood grudges tied directly to Generation One decisions—battling hostile buyouts, courtroom heat, and ruthless succession wars.',
    signatureCast: ['lexi', 'tiana', 'valentina', 'diamond', 'khalil', 'trey', 'darius'],
    accentHex: '#38bdf8',
    bannerUrl: '/images/backgrounds/env_penthouse_apt.webp',
  },
  {
    id: 3,
    title: 'Generation Three: Global Syndicate & Mergers',
    eraSubtitle: 'Seasons 13–19 · Episodes 145–228 · Global Syndicate & Mergers',
    seasonStart: 13,
    seasonEnd: 19,
    description:
      'Seven ruthless seasons of cross-house corporate espionage, leaked ledgers, international mergers, and live brand liquidations across global boardrooms and private venues.',
    signatureCast: ['zuri', 'chanel', 'priya', 'zena', 'julian', 'nasir', 'zari'],
    accentHex: '#eab308',
    bannerUrl: '/images/backgrounds/env_reunion_stage.webp',
  },
  {
    id: 4,
    title: 'Generation Four: The Dynasty War',
    eraSubtitle: 'Seasons 20–25 · Episodes 229–300 · The Dynasty War',
    seasonStart: 20,
    seasonEnd: 25,
    description:
      'Six historic dynasty seasons where returning C-Suite legends collide with ruthless new-blood disruptors across all four generations for permanent controlling equity on Stage 300.',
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
