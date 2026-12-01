import { GenerationId, VenueId } from '../types/game';

/**
 * BADDIES TO BOARDROOMS — GENERATION-SPECIFIC LOCATION LIBRARIES
 *
 * Strictly additive library of NEW photorealistic 3D backgrounds & environments
 * organized by generation, alongside read-only references to existing shared and
 * special-event environments (none of which are altered or replaced).
 */

export type EnvironmentLibraryCollectionId =
  | 'generation_1'
  | 'generation_2'
  | 'generation_3'
  | 'shared_locations'
  | 'special_events';

export interface GenerationEnvironmentEntry {
  venueId: VenueId;
  collection: EnvironmentLibraryCollectionId;
  generationScope: GenerationId[] | 'shared' | 'special_event';
  isNewAsset: boolean;
  name: string;
  shortName: string;
  backgroundUrl: string;
  visualIdentity: string;
  architectureStyle: string;
  lightingAndPalette: string;
  idealSceneTypes: string[];
}

/**
 * ============================================================================
 * GENERATION 1 ENVIRONMENTS — ORIGINAL GENERATION (Seasons 1–7 & Founders Era)
 * Visual Identity: Sophisticated, established, mature, warm gold & heritage luxury.
 * ============================================================================
 */
export const GENERATION_1_ENVIRONMENTS: GenerationEnvironmentEntry[] = [
  {
    venueId: VenueId.GEN1_ESTATE_TERRACE,
    collection: 'generation_1',
    generationScope: [1, 4],
    isNewAsset: true,
    name: "Founders' Estate Garden Patio",
    shortName: 'Estate Patio',
    backgroundUrl: '/images/backgrounds/gen1_estate_terrace.webp',
    visualIdentity: 'Sophisticated, established, mature luxury Buckhead estate terrace',
    architectureStyle:
      'Classical ivy-draped limestone arches, travertine stone terrace, manicured boxwood & Italian cypress gardens, courtyard pool, marble formal dining table',
    lightingAndPalette: 'Warm golden-hour champagne sunset, glowing brass lanterns, soft ivory & forest green',
    idealSceneTypes: [
      'Formal estate dinners',
      'Founders family gatherings',
      'Mature poolside & garden confrontations',
      'Founders couples celebrations',
    ],
  },
  {
    venueId: VenueId.GEN1_HERITAGE_STUDY,
    collection: 'generation_1',
    generationScope: [1, 4],
    isNewAsset: true,
    name: "Founders' Heritage Residence & Study",
    shortName: 'Heritage Study',
    backgroundUrl: '/images/backgrounds/gen1_heritage_study.webp',
    visualIdentity: 'Regal, established luxury private home great room & executive study',
    architectureStyle:
      'Herringbone walnut floors, Calacatta marble fireplace, floor-to-ceiling dark walnut bookcases, emerald velvet & ivory bouclé lounge, French garden doors',
    lightingAndPalette: 'Early-twilight amber chandelier warmth, brass library sconces, mahogany & emerald accents',
    idealSceneTypes: [
      'Private residence living-room talks',
      'Founders deed, charter & contract reviews',
      'Estate family summits & executive counsel',
    ],
  },
];

/**
 * ============================================================================
 * GENERATION 2 ENVIRONMENTS — NEXT GENERATION (Seasons 8–14)
 * Visual Identity: Modern, fashionable, energetic, ambitious cosmopolitan chic.
 * ============================================================================
 */
export const GENERATION_2_ENVIRONMENTS: GenerationEnvironmentEntry[] = [
  {
    venueId: VenueId.GEN2_MODERN_LOFT,
    collection: 'generation_2',
    generationScope: [2, 4],
    isNewAsset: true,
    name: 'Next-Gen Skyline Duplex Loft & Kitchen',
    shortName: 'Skyline Loft',
    backgroundUrl: '/images/backgrounds/gen2_modern_loft.webp',
    visualIdentity: 'Contemporary fashionable high-rise duplex apartment & designer kitchen',
    architectureStyle:
      'Polished concrete & pale oak floors, white quartz waterfall kitchen island with chrome stools, floating glass staircase, curved cream modular lounge, double-height skyline glass',
    lightingAndPalette: 'Electric cyan blue-hour twilight, crisp architectural LED strips, cobalt & burnt-orange accents',
    idealSceneTypes: [
      'Modern apartment living & kitchen arguments',
      'Next-gen roommate summits & receipt audits',
      'Contemporary home-base strategy meetings',
    ],
  },
  {
    venueId: VenueId.GEN2_FASHION_DISTRICT,
    collection: 'generation_2',
    generationScope: [2, 4],
    isNewAsset: true,
    name: 'Midtown Fashion Promenade & Bistro',
    shortName: 'Fashion District',
    backgroundUrl: '/images/backgrounds/gen2_fashion_district.webp',
    visualIdentity: 'Trendy modern shopping avenue, upscale glass boutiques & sidewalk bistro',
    architectureStyle:
      'Illuminated luxury storefront windows, slate pedestrian promenade, blush-velvet outdoor café tables, olive tree planters, contemporary glass skyline towers',
    lightingAndPalette: 'Crisp cobalt-and-rose twilight sky, warm café string lights, brushed gold & slate reflections',
    idealSceneTypes: [
      'Trendy shopping district confrontations',
      'Fashion pop-up & flagship retail outings',
      'Sidewalk bistro & modern street showdowns',
    ],
  },
];

/**
 * ============================================================================
 * GENERATION 3 ENVIRONMENTS — YOUNGEST GENERATION (Seasons 15–20 & Next Chapter)
 * Visual Identity: Youthful, contemporary, vibrant, sunlit expressive creator energy.
 * ============================================================================
 */
export const GENERATION_3_ENVIRONMENTS: GenerationEnvironmentEntry[] = [
  {
    venueId: VenueId.GEN3_CREATOR_LOFT,
    collection: 'generation_3',
    generationScope: [3, 4],
    isNewAsset: true,
    name: 'Creator Loft Bedroom & Studio',
    shortName: 'Creator Loft',
    backgroundUrl: '/images/backgrounds/gen3_creator_loft.webp',
    visualIdentity: 'Youthful contemporary bedroom, sneaker/vinyl showcase & content-creation studio',
    architectureStyle:
      'Sunlit black-framed industrial loft windows, warm light-oak wood floors, sage-and-cream platform bed, floating sneaker & vinyl shelves, dual-monitor filming/podcast desk with ring light',
    lightingAndPalette: 'Golden afternoon sunlight, soft mint & coral LED shelf accents, warm natural wood & greenery',
    idealSceneTypes: [
      'Contemporary youth bedrooms & roommate talks',
      'Content-creation, podcast & documentary workshops',
      'Social-media, zine-sound & creator studio scenes',
    ],
  },
  {
    venueId: VenueId.GEN3_COURTSIDE_PARK,
    collection: 'generation_3',
    generationScope: [3, 4],
    isNewAsset: true,
    name: 'Elm Street Park, Court & Café Plaza',
    shortName: 'Elm Street Park',
    backgroundUrl: '/images/backgrounds/gen3_courtside_park.webp',
    visualIdentity: 'Vibrant sunlit modern neighborhood park, outdoor basketball court & coffeehouse plaza',
    architectureStyle:
      'Painted sky-blue & terracotta outdoor basketball court, bold geometric community brick mural, brick-and-glass outdoor café patio with umbrellas, oak trees, steel park benches',
    lightingAndPalette: 'Bright golden-afternoon sunbeams, crisp tree shadows, terracotta, sky blue & fresh leaf green',
    idealSceneTypes: [
      'Elm Street community gatherings & mural events',
      'Outdoor basketball court & park hangouts',
      'Neighborhood coffeehouse patio talks & youth tech drives',
    ],
  },
];

/**
 * ============================================================================
 * SHARED LOCATIONS (Existing multi-generational environments — UNTOUCHED)
 * ============================================================================
 */
export const SHARED_LOCATIONS: VenueId[] = [
  VenueId.GRAND_FOYER,
  VenueId.VIP_LOUNGE,
  VenueId.EXECUTIVE_KITCHEN,
  VenueId.GLAM_SUITE,
  VenueId.BEACH_CLUB,
  VenueId.MANSION_DRIVEWAY,
  VenueId.NEIGHBORHOOD_STREET,
  VenueId.CITY_NIGHTCLUB,
  VenueId.PENTHOUSE_APARTMENT,
  VenueId.ROOFTOP_RESTAURANT,
  VenueId.LUXURY_BOUTIQUE,
  VenueId.BOARDROOM_COURT,
];

/**
 * ============================================================================
 * SPECIAL EVENT ENVIRONMENTS (Existing broadcast & special venues — UNTOUCHED)
 * ============================================================================
 */
export const SPECIAL_EVENT_ENVIRONMENTS: VenueId[] = [
  VenueId.REUNION_STAGE,
  VenueId.AUDITION_STAGE,
  VenueId.CONFESSIONAL_ROOM,
  VenueId.SOUNDSTAGE_STUDIO,
  VenueId.INTERNATIONAL_YACHT,
  VenueId.POETS_CORNER,
];

export const ALL_NEW_GENERATION_ENVIRONMENTS: GenerationEnvironmentEntry[] = [
  ...GENERATION_1_ENVIRONMENTS,
  ...GENERATION_2_ENVIRONMENTS,
  ...GENERATION_3_ENVIRONMENTS,
];

/**
 * Canon-verified mapping assigning our 6 brand-new generation-specific 3D environments
 * to the exact storyline episodes across all 4 generations where the scene's generation,
 * setting, and dramatic activity match the new environment.
 *
 * Existing episodes that canonically take place in the Mansion Foyer, Club Onyx,
 * Superyacht, Reunion Stage, Audition Stage, Confessional, Soundstage, Boardroom Court,
 * etc. continue using their untouched original backgrounds.
 */
export const EPISODE_GENERATION_ENVIRONMENT_MAP: Record<string, VenueId> = {
  // ── GENERATION 1 · Founders' Estate Garden Patio (Formal Dinners, Garden & Estate Gatherings)
  S01E08: VenueId.GEN1_ESTATE_TERRACE, // Evening Retainer Reckoning — Tatiana's Retainer on the Marble
  S02E07: VenueId.GEN1_ESTATE_TERRACE, // Evening Cast Confrontation — Voice Memo Over Salmon
  S03E09: VenueId.GEN1_ESTATE_TERRACE, // Tour Contract Confrontation — Small Print at Twilight
  S04E08: VenueId.GEN1_ESTATE_TERRACE, // Tatiana vs Carmen Summit — Miami Meets Buckhead
  S05E05: VenueId.GEN1_ESTATE_TERRACE, // Estate Cousins & Merge Summit — Kinship Supper
  S05E11: VenueId.GEN1_ESTATE_TERRACE, // Nylah's Farewell Honor — Detroit Toast Under Pressure
  S07E07: VenueId.GEN1_ESTATE_TERRACE, // Founding Charter Order of Honor — Signature Order & Ego Dinner
  S07E08: VenueId.GEN1_ESTATE_TERRACE, // Sunset Roast & Unburied Truths
  S24E01: VenueId.GEN1_ESTATE_TERRACE, // Married Life Premiere — Atlanta & Detroit Couples Table
  S24E06: VenueId.GEN1_ESTATE_TERRACE, // Adults-Only Wives Estate Garden Summit
  S25E05: VenueId.GEN1_ESTATE_TERRACE, // Centennial Fathers & Husbands Friendship Toast (Adults Only)
  S25E06: VenueId.GEN1_ESTATE_TERRACE, // Mid-Season Adults-Only Mothers & Alumni Sunshine Reunion

  // ── GENERATION 1 · Founders' Heritage Residence & Study (Private Home Talks, Deeds & Charter Reviews)
  S01E09: VenueId.GEN1_HERITAGE_STUDY, // Morning Financial Summit — The Girl With the Business Plan
  S02E05: VenueId.GEN1_HERITAGE_STUDY, // Morning Charter Vote — The Co-Op Charter Vote
  S03E06: VenueId.GEN1_HERITAGE_STUDY, // Mid-Season Binder Audit — Redline the Escrow
  S03E10: VenueId.GEN1_HERITAGE_STUDY, // Monday Morning Auction & Briefcase Reveal
  S04E06: VenueId.GEN1_HERITAGE_STUDY, // Mid-Season Forged Collateral Audit
  S04E11: VenueId.GEN1_HERITAGE_STUDY, // Pre-Reunion Supper & Brielle's Decision
  S05E04: VenueId.GEN1_HERITAGE_STUDY, // Winter 2022 Relief Wire Showdown
  S05E10: VenueId.GEN1_HERITAGE_STUDY, // Founding Charter Signing & Detroit Exit Terms
  S06E09: VenueId.GEN1_HERITAGE_STUDY, // Five-State Retraction Party & Tax Shadow
  S06E11: VenueId.GEN1_HERITAGE_STUDY, // Keisha's Farewell & Nylah's Tax Storm Warning
  S07E10: VenueId.GEN1_HERITAGE_STUDY, // Constitutional Charter & Velvet's Pivot
  S21E10: VenueId.GEN1_HERITAGE_STUDY, // Four-Husband Independent Business & Solidarity Summit
  S25E11: VenueId.GEN1_HERITAGE_STUDY, // Penultimate Chapter — Eternal Sovereign Endowment (Founders Summit)

  // ── GENERATION 2 · Next-Gen Skyline Duplex Loft & Kitchen (Modern Apartments, Contemporary Kitchen & Summits)
  S08E02: VenueId.GEN2_MODERN_LOFT, // Cuban Espresso, Countertop Receipts & Smear War
  S08E06: VenueId.GEN2_MODERN_LOFT, // Mid-Season Mole Hunt & Harlem Guest Tease
  S09E02: VenueId.GEN2_MODERN_LOFT, // Forged Miami Paperwork & Oat-Milk Wars
  S09E06: VenueId.GEN2_MODERN_LOFT, // Crushing Obsidian Velvet & The 12-Arena News
  S10E04: VenueId.GEN2_MODERN_LOFT, // 2 AM Sub-Bass & Perimeter Lockdown
  S10E09: VenueId.GEN2_MODERN_LOFT, // Commercial Annex Equity Clash
  S11E04: VenueId.GEN2_MODERN_LOFT, // Midnight Burnout Reckoning & Global Invite — Running on Empty Coffee
  S11E09: VenueId.GEN2_MODERN_LOFT, // Tiana's Live CFO Succession Gauntlet
  S12E02: VenueId.GEN2_MODERN_LOFT, // Family Deeds & Buckhead Lease Shock
  S12E05: VenueId.GEN2_MODERN_LOFT, // Midnight Hearts Unarmed
  S13E02: VenueId.GEN2_MODERN_LOFT, // Neon Vans & The 42-Page Youth Trap
  S13E07: VenueId.GEN2_MODERN_LOFT, // Sunday Ambush Over Annex Board Seats
  S14E02: VenueId.GEN2_MODERN_LOFT, // Carmen & Saige Unmask Evelyn Pierce
  S14E07: VenueId.GEN2_MODERN_LOFT, // Evelyn Pierce Caught Between Two Eras
  S24E02: VenueId.GEN2_MODERN_LOFT, // Three-House Boutique Summit (Family 5 · Family 7 · Family 2)
  S24E07: VenueId.GEN2_MODERN_LOFT, // Fashion Neighbors vs. Chicago Rockers Cook-Off

  // ── GENERATION 2 · Midtown Fashion Promenade & Bistro (Shopping Districts, Sidewalk Cafés & Fashion Outings)
  S08E08: VenueId.GEN2_FASHION_DISTRICT, // Harlem Editorial vs. Buckhead Block Party
  S08E09: VenueId.GEN2_FASHION_DISTRICT, // West Coast Exile & Buckhead Grandmother Truths
  S09E05: VenueId.GEN2_FASHION_DISTRICT, // Block Showcase, Style Clash & Tour Crossroads
  S09E09: VenueId.GEN2_FASHION_DISTRICT, // Confronting the Chicago Enforcer Whisper
  S10E05: VenueId.GEN2_FASHION_DISTRICT, // Dawn Curb Showdown Outside Parcel 404
  S10E06: VenueId.GEN2_FASHION_DISTRICT, // Mid-Season Skyline Reckoning — The Fellowship Letter
  S11E03: VenueId.GEN2_FASHION_DISTRICT, // East Street Freight Depot Standoff
  S11E05: VenueId.GEN2_FASHION_DISTRICT, // Skyline Sting on Redline & Harborline Trust
  S11E08: VenueId.GEN2_FASHION_DISTRICT, // East Harbor Pop-Up Counterfeit Bust — Bootleg Mall Takedown
  S12E03: VenueId.GEN2_FASHION_DISTRICT, // Showtime Dismantles Crestline Live
  S12E04: VenueId.GEN2_FASHION_DISTRICT, // East Harbor Flagship Sidewalk Reckoning
  S13E06: VenueId.GEN2_FASHION_DISTRICT, // Community Ownership Clinic vs. Neon Vans
  S14E06: VenueId.GEN2_FASHION_DISTRICT, // Defeating Hometown Squeezes in Broad Daylight
  S22E07: VenueId.GEN2_FASHION_DISTRICT, // Independent Husbands Brotherhood Dinner — Brothers Across Cities

  // ── GENERATION 3 · Creator Loft Bedroom & Studio (Contemporary Youth Bedrooms, Media & Content Studios)
  S15E03: VenueId.GEN3_CREATOR_LOFT, // Creator Pilot Clash & Doctored Audio Ambush
  S15E07: VenueId.GEN3_CREATOR_LOFT, // Silver Screen's Drive B Ambush
  S16E03: VenueId.GEN3_CREATOR_LOFT, // Framed Closet Contracts & Bahia Family Truth
  S17E04: VenueId.GEN3_CREATOR_LOFT, // Fake Cartel Demo Smear & Glam Unity
  S18E04: VenueId.GEN3_CREATOR_LOFT, // Zena's Unedited Multi-Cam Beats PR Framing
  S19E04: VenueId.GEN3_CREATOR_LOFT, // Healing Season 3–4 Wounds Between Carmen & Saige
  S19E10: VenueId.GEN3_CREATOR_LOFT, // Three-Generation Ratification of the Creator Constitution
  S20E02: VenueId.GEN3_CREATOR_LOFT, // Armchair-Directing Release #001 Over Morning Pancakes
  S20E04: VenueId.GEN3_CREATOR_LOFT, // Keisha, Diamond, Zuri & Zena Share Soul Behind Mirrors
  S21E07: VenueId.GEN3_CREATOR_LOFT, // First Joint Next Chapter Youth Leadership Roundtable
  S22E02: VenueId.GEN3_CREATOR_LOFT, // Youth Story Workshop & Rumor Detox
  S22E11: VenueId.GEN3_CREATOR_LOFT, // Pre-Finale Youth Healing & Season 23 Handoff Circle
  S23E02: VenueId.GEN3_CREATOR_LOFT, // Zine-Sound & Documentary Creative Jam
  S23E09: VenueId.GEN3_CREATOR_LOFT, // Adults-Only Trustees Screening & S24 Preview
  S23E10: VenueId.GEN3_CREATOR_LOFT, // Historic Legacy + Independent Co-Chair Election
  S25E02: VenueId.GEN3_CREATOR_LOFT, // Cross-Generation Centennial Civic Showcase Planning Brunch

  // ── GENERATION 3 · Elm Street Park, Court & Café Plaza (Youth Outdoor Hangouts, Basketball Court & Community)
  S15E06: VenueId.GEN3_COURTSIDE_PARK, // Gen 3 Wins Elm Block & Crushes Clout Trolls
  S16E02: VenueId.GEN3_COURTSIDE_PARK, // Zari Storms In & Julian's Lease — Sweet Tea & Cowboy Boots
  S17E08: VenueId.GEN3_COURTSIDE_PARK, // Clearing Sasha's Name With Elm Elders — Hot Sauce Down Elm Street
  S18E08: VenueId.GEN3_COURTSIDE_PARK, // Rescuing Elm Leases & Zari's National Spotlight
  S19E08: VenueId.GEN3_COURTSIDE_PARK, // Saige, Diamond, Kenya & Zena Deliver Restitution Grants
  S20E08: VenueId.GEN3_COURTSIDE_PARK, // Ribbon Cutting on the Debt-Free Youth Media & Retail Complex
  S21E02: VenueId.GEN3_COURTSIDE_PARK, // Permanent Creator Complex Youth Lab Rollout — Orange Puffer on Elm
  S22E05: VenueId.GEN3_COURTSIDE_PARK, // Youth Tech Mural & Community Block Guard on Elm Street
  S23E04: VenueId.GEN3_COURTSIDE_PARK, // Pillar 2 Community Tech Drive & Storm Rescue — Detroit–Elm Tech Drive
  S25E07: VenueId.GEN3_COURTSIDE_PARK, // Elm Block Permanent Youth Community Wall — Centennial Mural
};

/**
 * Resolves the effective VenueId for a compiled episode, applying the
 * generation-specific new environment where canonically assigned while leaving
 * all other episodes on their original untouched venues.
 */
export function resolveGenerationEpisodeVenue(
  episodeCode: string,
  fallbackVenueId: VenueId
): VenueId {
  return EPISODE_GENERATION_ENVIRONMENT_MAP[episodeCode] ?? fallbackVenueId;
}
