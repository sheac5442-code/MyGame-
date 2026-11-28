import {
  CAST_IDS,
  CAST_ROSTER,
  GENERATION_CAST_MAP,
  PERSONALITY_PROFILES,
  VOICE_PROFILES,
} from './charactersAndVoices';
import {
  getSeasonNewGirlCandidates,
  registerSeasonNewGirl,
  resolveCanonicalNewGirlId,
} from './seasonNewGirlsData';
import { registerCharacterRigAlias } from '../services/characterRigEngine';
import { sanitizeCharacterPortraitUrl } from '../services/customPortraitStorage';
import { ILLUSTRATED_2D_SPRITES } from './illustratedCharacterSprites';
import {
  BuiltInCharacterId,
  CastMember,
  CharacterId,
  CharacterRelationshipState,
  CustomBadGirlProfile,
  DialogueBeat,
  EpisodeChoiceBranch,
  EpisodeData,
  EpisodeDecisionCheckpoint,
  GenerationId,
  MidSeasonReplacementRecord,
  PersonalityArchetypeId,
  SeasonCastingRecord,
  VenueId,
} from '../types/game';

export const BUILT_IN_CAST_IDS: BuiltInCharacterId[] = [
  'carmen',
  'jayda',
  'saige',
  'nyx',
  'amara',
  'monique',
  'keisha',
  'lexi',
  'tiana',
  'valentina',
  'diamond',
  'zuri',
  'chanel',
  'priya',
  'zena',
  'roxie',
  'roxy',
  'brielle',
  'camille',
  'kory',
  'monae',
  'zora',
  'taliyah',
  'celeste',
];

export interface AppearanceRigPreset {
  id: string;
  baseRigId: BuiltInCharacterId;
  appearanceLabel: string;
  hairstyleLabel: string;
  skinTone: string;
  bodyType: string;
  portraitUrl: string;
}

export const APPEARANCE_RIG_PRESETS: AppearanceRigPreset[] = [
  {
    id: 'look_sleek_atl_boss',
    baseRigId: 'carmen',
    appearanceLabel: 'Glam Contoured Hourglass',
    hairstyleLabel: 'Bone-Straight Jet-Black Waist Bussdown',
    skinTone: 'Warm rich caramel',
    bodyType: 'Curvy glam hourglass',
    portraitUrl: ILLUSTRATED_2D_SPRITES.carmen,
  },
  {
    id: 'look_bronx_curls',
    baseRigId: 'jayda',
    appearanceLabel: 'Bronx Street-Glam Stunner',
    hairstyleLabel: 'High Voluminous Curly Ponytail & Baby Hairs',
    skinTone: 'Golden honey bronze',
    bodyType: 'Athletic curvy build',
    portraitUrl: ILLUSTRATED_2D_SPRITES.jayda,
  },
  {
    id: 'look_lavender_bombshell',
    baseRigId: 'diamond',
    appearanceLabel: 'VIP Club Bombshell',
    hairstyleLabel: 'Platinum-Blonde Layered Body Waves',
    skinTone: 'Deep radiant espresso',
    bodyType: 'Voluptuous bombshell silhouette',
    portraitUrl: ILLUSTRATED_2D_SPRITES.diamond,
  },
  {
    id: 'look_miami_siren',
    baseRigId: 'valentina',
    appearanceLabel: 'Sun-Kissed Resort Siren',
    hairstyleLabel: 'Glossy Espresso Beach Waves',
    skinTone: 'Warm olive-caramel',
    bodyType: 'Sculpted dancer build',
    portraitUrl: ILLUSTRATED_2D_SPRITES.valentina,
  },
  {
    id: 'look_detroit_mogul',
    baseRigId: 'amara',
    appearanceLabel: 'Streetwear CEO Glow',
    hairstyleLabel: 'Sleek Copper-Tipped Middle-Part Press',
    skinTone: 'Rich mahogany',
    bodyType: 'Tall statuesque build',
    portraitUrl: ILLUSTRATED_2D_SPRITES.amara,
  },
  {
    id: 'look_brooklyn_viral',
    baseRigId: 'lexi',
    appearanceLabel: 'Trendsetter Editorial Face',
    hairstyleLabel: 'Two-Tone Lilac & Jet Sleek Ponytail',
    skinTone: 'Warm golden tan',
    bodyType: 'Petite fierce frame',
    portraitUrl: ILLUSTRATED_2D_SPRITES.lexi,
  },
  {
    id: 'look_inglewood_luxe',
    baseRigId: 'tiana',
    appearanceLabel: 'Red-Carpet Mogul Poise',
    hairstyleLabel: 'Honey-Highlighted Hollywood Silk Waves',
    skinTone: 'Deep golden brown',
    bodyType: 'Runway-toned curves',
    portraitUrl: ILLUSTRATED_2D_SPRITES.tiana,
  },
  {
    id: 'look_zone6_crown',
    baseRigId: 'zuri',
    appearanceLabel: 'Electric Next-Gen Star',
    hairstyleLabel: 'Knotless Waist-Length Goddess Braids',
    skinTone: 'Rich cocoa',
    bodyType: 'Athletic streetwear frame',
    portraitUrl: ILLUSTRATED_2D_SPRITES.zuri,
  },
  {
    id: 'look_philly_enforcer',
    baseRigId: 'keisha',
    appearanceLabel: 'Bold Block Powerhouse',
    hairstyleLabel: 'Slicked-Back Crown Bun & Gold Hoops',
    skinTone: 'Deep warm umber',
    bodyType: 'Strong athletic powerhouse',
    portraitUrl: ILLUSTRATED_2D_SPRITES.keisha,
  },
  {
    id: 'look_harlem_runway',
    baseRigId: 'priya',
    appearanceLabel: 'Harlem Couture Muse',
    hairstyleLabel: 'Glossy Waist-Length Dark Waves',
    skinTone: 'Golden bronze',
    bodyType: 'Tall runway silhouette',
    portraitUrl: ILLUSTRATED_2D_SPRITES.priya,
  },
  {
    id: 'look_chicago_alt',
    baseRigId: 'nyx',
    appearanceLabel: 'Edgy Alt-Street Rebel',
    hairstyleLabel: 'Textured Crimped Half-Up Riot Curls',
    skinTone: 'Warm amber',
    bodyType: 'Lean expressive build',
    portraitUrl: ILLUSTRATED_2D_SPRITES.nyx,
  },
  {
    id: 'look_exec_frames',
    baseRigId: 'chanel',
    appearanceLabel: 'Sharp Media Architect',
    hairstyleLabel: 'Sleek Chin-Length Blunt Bob & Gold Frames',
    skinTone: 'Warm chestnut',
    bodyType: 'Tailored executive poise',
    portraitUrl: ILLUSTRATED_2D_SPRITES.chanel,
  },
  {
    id: 'look_philly_spitfire',
    baseRigId: 'roxie',
    appearanceLabel: 'North Philly Street-Fighter Glam',
    hairstyleLabel: 'Waist-Length Copper-Chestnut Box Braids',
    skinTone: 'Warm chestnut',
    bodyType: 'Athletic fighter build',
    portraitUrl: ILLUSTRATED_2D_SPRITES.roxie,
  },
  {
    id: 'look_nola_hurricane',
    baseRigId: 'roxy',
    appearanceLabel: 'Glam Bourbon Street Siren',
    hairstyleLabel: 'Waist-Length Knotless Box Braids with Honey Highlights',
    skinTone: 'Warm rich bronze',
    bodyType: 'Sculpted glam frame',
    portraitUrl: ILLUSTRATED_2D_SPRITES.roxy,
  },
  {
    id: 'look_brickell_broker',
    baseRigId: 'brielle',
    appearanceLabel: 'Brickell Streetwear Mogul',
    hairstyleLabel: 'Double Puff Crown Buns with Gold Cuffs',
    skinTone: 'Warm golden caramel',
    bodyType: 'Tailored hourglass build',
    portraitUrl: ILLUSTRATED_2D_SPRITES.brielle,
  },
  {
    id: 'look_french_quarter_flame',
    baseRigId: 'camille',
    appearanceLabel: 'French Quarter Velvet Glam',
    hairstyleLabel: 'High Curly Honey-Brown Afro Puff',
    skinTone: 'Warm rich caramel',
    bodyType: 'Athletic hourglass build',
    portraitUrl: ILLUSTRATED_2D_SPRITES.camille,
  },
  {
    id: 'look_bluff_city_boss',
    baseRigId: 'kory',
    appearanceLabel: 'Memphis Executive Chic',
    hairstyleLabel: 'Honey-Blonde Sleek Middle-Part Bob',
    skinTone: 'Deep radiant espresso',
    bodyType: 'Tailored executive frame',
    portraitUrl: ILLUSTRATED_2D_SPRITES.kory,
  },
  {
    id: 'look_queens_varsity_comic',
    baseRigId: 'monae',
    appearanceLabel: 'Queens Varsity Star',
    hairstyleLabel: 'Sculpted Jet-Black Finger-Wave Pixie',
    skinTone: 'Warm deep mahogany',
    bodyType: 'Athletic energetic build',
    portraitUrl: ILLUSTRATED_2D_SPRITES.monae,
  },
  {
    id: 'look_oakland_heavyweight',
    baseRigId: 'zora',
    appearanceLabel: 'Oakland Street Protector',
    hairstyleLabel: 'Burgundy Chest-Length Twists with Silver Cuffs',
    skinTone: 'Warm chestnut bronze',
    bodyType: 'Strong athletic build',
    portraitUrl: ILLUSTRATED_2D_SPRITES.zora,
  },
  {
    id: 'look_vegas_sequin_vip',
    baseRigId: 'taliyah',
    appearanceLabel: 'Las Vegas Strip Spotlight',
    hairstyleLabel: 'Waist-Length Sleek Copper-Auburn Silk Press',
    skinTone: 'Warm golden honey bronze',
    bodyType: 'Runway glam hourglass',
    portraitUrl: ILLUSTRATED_2D_SPRITES.taliyah,
  },
  {
    id: 'look_queen_city_strategist',
    baseRigId: 'celeste',
    appearanceLabel: 'Charlotte Executive Strategist',
    hairstyleLabel: 'Sculpted Silver-Platinum Wavy Pixie & Gold Glasses',
    skinTone: 'Warm rich cocoa',
    bodyType: 'Tailored executive poise',
    portraitUrl: ILLUSTRATED_2D_SPRITES.celeste,
  },
];

export const CUSTOM_OUTFIT_PRESETS: string[] = [
  'Rhinestone Corset & Stacked Cargo Stilettos',
  'Cropped Leather Moto Jacket & Designer Mini',
  '24K Gold-Button Executive Vest Suit',
  'Velvet Two-Piece VIP Lounge Set & Choker',
  'Oversized Streetwear Puffer & Custom High-Tops',
  'Sheer Runway Mesh Bodysuit & Wide-Leg Trousers',
  'Satin Resort Wrap Top & Crystal Heels',
  'Varsity Heavyweight Bomber & Distressed Denim',
];

export interface DripColorSwatch {
  id: string;
  label: string;
  hex: string | null;
  previewHex: string;
}

export const DRIP_COLOR_SWATCHES: DripColorSwatch[] = [
  { id: 'orig', label: 'Signature Studio Drip', hex: null, previewHex: '#f472b6' },
  { id: 'magenta', label: 'Hot Pink Couture', hex: '#ec4899', previewHex: '#ec4899' },
  { id: 'gold', label: '24K Champagne Gold', hex: '#eab308', previewHex: '#eab308' },
  { id: 'violet', label: 'Royal Amethyst', hex: '#8b5cf6', previewHex: '#8b5cf6' },
  { id: 'emerald', label: 'Emerald Money Green', hex: '#10b981', previewHex: '#10b981' },
  { id: 'crimson', label: 'Red-Bottom Siren', hex: '#ef4444', previewHex: '#ef4444' },
  { id: 'cyan', label: 'Miami Ice Blue', hex: '#06b6d4', previewHex: '#06b6d4' },
  { id: 'sunset', label: 'Sunset Hustle Orange', hex: '#f97316', previewHex: '#f97316' },
];

export const ENTRANCE_STYLE_PRESETS: string[] = [
  'Steps out of a matte-black Sprinter in oversized shades while security carries four pink trunks',
  'Kicks open the Grand Foyer double doors unannounced and claims the master suite on sight',
  'Struts in sipping sparkling rosé with a folder of receipts tucked under her arm',
  'Pulls up blasting her own bass-boosted intro anthem and roasting the room before setting her bags down',
  'Glides across the marble foyer in couture heels like she already owns 51% of the franchise',
  'Walks in laughing on livestream with 50,000 viewers watching the housemates’ faces drop',
];

/**
 * 6 Pre-Built Adult (18+) Audition Challenger Hopefuls
 * Connected to the shared character roster for Pre-Season Open Auditions, Fan Favorite Voting,
 * and Surprise Mid-Season Replacements!
 */
export const AUDITION_CHALLENGER_PROFILES: CustomBadGirlProfile[] = [
  {
    id: 'camille',
    name: 'Camille',
    moniker: 'The French Quarter Flame',
    handle: '@CamilleNOLA',
    age: 24,
    hometown: 'New Orleans, LA',
    generation: 1,
    baseRigId: 'camille',
    portraitUrl: ILLUSTRATED_2D_SPRITES.camille,
    appearanceLabel: 'French Quarter Velvet Glam with high curly afro puff',
    hairstyleLabel: 'High Curly Honey-Brown Afro Puff & Gold Drops',
    outfitStyleLabel: 'Burgundy Velvet Corset & Black Tailored Flare Trousers',
    customOutfitTintHex: null,
    personalityId: 'the_sassy_girl',
    attitudeSummary: 'Fearless New Orleans firecracker with brass-band volume, quick wit, and zero tolerance for fake smiles.',
    voiceProfileId: 'voice_the_sassy_girl_f',
    backstory: 'Built the hottest late-night lounge pop-up in New Orleans from scratch and auditioned to turn Baddies to Boardrooms upside down.',
    entranceStyle: 'Kicks open the Grand Foyer double doors unannounced and claims the master suite on sight',
    catchphrase: 'Baby, down in New Orleans we season our food AND our clapbacks!',
    auditionWhyBelong: 'I’m Camille from the 504, 24 years grown, and this mansion needs somebody who says it to your face while looking ten out of ten!',
    auditionShadeLine: 'Half the girls auditioning rehearsed their personalities in the Uber over here—tell ’em keep the car running!',
    createdAt: 'Casting Tape #101',
  },
  {
    id: 'kory',
    name: 'Kory',
    moniker: 'The Bluff City Hustler',
    handle: '@Kory901Boss',
    age: 25,
    hometown: 'Memphis, TN',
    generation: 1,
    baseRigId: 'kory',
    portraitUrl: ILLUSTRATED_2D_SPRITES.kory,
    appearanceLabel: 'Memphis Executive Chic',
    hairstyleLabel: 'Honey-Blonde Sleek Chin-Length Middle-Part Bob',
    outfitStyleLabel: 'Mustard-Gold Belted Utility Jacket, Charcoal Trousers & White Booties',
    customOutfitTintHex: null,
    personalityId: 'the_hustler',
    attitudeSummary: 'Sharp Memphis entrepreneur who turns every room into a payday and clocks shady contracts in five seconds.',
    voiceProfileId: 'voice_the_hustler_f',
    backstory: 'Self-made Memphis tour promoter who negotiated her own merchandise line at 21 and came to run the mansion numbers.',
    entranceStyle: 'Glides across the marble foyer in white booties like she already owns 51% of the franchise',
    catchphrase: 'If it don’t make dollars or loyalty, count Kory all the way out!',
    auditionWhyBelong: 'Memphis raised me to hustle smarter than everybody in the building—put me in the house and watch the revenue double!',
    auditionShadeLine: 'Some of y’all arguing over ring lights while your business cards bounce—sit back and take notes!',
    createdAt: 'Casting Tape #102',
  },
  {
    id: 'monae',
    name: 'Monae',
    moniker: 'The Queens Clapback Comedian',
    handle: '@MonaeQueens',
    age: 23,
    hometown: 'Queens, NY',
    generation: 2,
    baseRigId: 'monae',
    portraitUrl: ILLUSTRATED_2D_SPRITES.monae,
    appearanceLabel: 'Queens Varsity Star',
    hairstyleLabel: 'Sculpted Jet-Black Finger-Wave Pixie Cut',
    outfitStyleLabel: 'Purple-and-White Queens Varsity Bomber & Black Pleated Skirt',
    customOutfitTintHex: null,
    personalityId: 'the_hood_comedian',
    attitudeSummary: 'Hilarious Queens stand-up roaster whose confessional one-liners leave the camera crew crying laughing.',
    voiceProfileId: 'voice_the_hood_comedian_f',
    backstory: 'Viral Queens comedy host who sold out underground Basement Mic nights before setting her sights on Baddies to Boardrooms.',
    entranceStyle: 'Pulls up blasting her own bass-boosted intro anthem and roasting the room before setting her bags down',
    catchphrase: 'Don’t get mad when the Confessional booth turns your outfit into a punchline!',
    auditionWhyBelong: 'Every legendary season needs somebody funny enough to humble a room full of divas in thirty seconds flat!',
    auditionShadeLine: 'Girl in Chair Three brought four bodyguards to an audition for a reality show—who you fighting, the boom mic?!',
    createdAt: 'Casting Tape #103',
  },
  {
    id: 'zora',
    name: 'Zora',
    moniker: 'The Town Heavyweight',
    handle: '@ZoraOakland',
    age: 26,
    hometown: 'Oakland, CA',
    generation: 2,
    baseRigId: 'zora',
    portraitUrl: ILLUSTRATED_2D_SPRITES.zora,
    appearanceLabel: 'Oakland Street Protector',
    hairstyleLabel: 'Burgundy Chest-Length Twists with Silver Cuffs',
    outfitStyleLabel: 'Emerald Cropped Puffer, Charcoal Tank, Black Cargos & Green High-Tops',
    customOutfitTintHex: null,
    personalityId: 'the_tough_character',
    attitudeSummary: 'Ten-toes Oakland protector who hates bullies, backs her allies 100%, and never folds under pressure.',
    voiceProfileId: 'voice_the_tough_f',
    backstory: 'Oakland fitness studio owner and community event organizer known for unflinching house loyalty.',
    entranceStyle: 'Steps out of a matte-black Sprinter in emerald high-tops while security carries four emerald-green trunks',
    catchphrase: 'In Oakland we stand on every word we speak—no edits required.',
    auditionWhyBelong: 'I bring real backbone, real sisterhood, and if somebody tries bullying the house, that ends the minute I unpack!',
    auditionShadeLine: 'All that loud barking in the hallway lobby got real quiet when I stepped off the elevator!',
    createdAt: 'Casting Tape #104',
  },
  {
    id: 'taliyah',
    name: 'Taliyah',
    moniker: 'The Vegas High-Roller',
    handle: '@TaliyahVegasVIP',
    age: 24,
    hometown: 'Las Vegas, NV',
    generation: 3,
    baseRigId: 'taliyah',
    portraitUrl: ILLUSTRATED_2D_SPRITES.taliyah,
    appearanceLabel: 'Las Vegas Strip Spotlight',
    hairstyleLabel: 'Waist-Length Sleek Copper-Auburn Silk Press',
    outfitStyleLabel: 'Rose-Gold Sequin Halter Flare Jumpsuit & Rhinestone Choker',
    customOutfitTintHex: null,
    personalityId: 'the_drama_queen',
    attitudeSummary: 'Glamorous Vegas VIP host who lives for penthouse entrances, high stakes, and unforgettable television.',
    voiceProfileId: 'voice_the_drama_queen_f',
    backstory: 'Ran VIP table bookings on the Las Vegas Strip and knows every secret about high-rollers, clout chasers, and spectacle.',
    entranceStyle: 'Walks in laughing on livestream with 50,000 viewers watching the housemates’ faces drop',
    catchphrase: 'Sweetheart, I’m a Vegas jackpot—everybody stares when I hit the floor!',
    auditionWhyBelong: 'Boring television is a crime! Put Taliyah under those chandeliers and your ratings break the roof Episode One!',
    auditionShadeLine: 'Some of these auditions giving Sunday book club—wake the cameras up, ladies!',
    createdAt: 'Casting Tape #105',
  },
  {
    id: 'celeste',
    name: 'Celeste',
    moniker: 'The Queen City Strategist',
    handle: '@CelesteCLT',
    age: 27,
    hometown: 'Charlotte, NC',
    generation: 3,
    baseRigId: 'celeste',
    portraitUrl: ILLUSTRATED_2D_SPRITES.celeste,
    appearanceLabel: 'Charlotte Executive Strategist',
    hairstyleLabel: 'Sculpted Silver-Platinum Wavy Pixie & Gold Rectangular Glasses',
    outfitStyleLabel: 'Turquoise Double-Breasted Gold-Button Blazer Dress',
    customOutfitTintHex: null,
    personalityId: 'the_sneaky_character',
    attitudeSummary: 'Ice-calm Charlotte brand consultant who smiles politely while flipping three votes behind closed doors.',
    voiceProfileId: 'voice_the_sneaky_mastermind_f',
    backstory: 'Former corporate crisis strategist from Charlotte who realized reality-TV alliances pay twice as much with triple the thrill.',
    entranceStyle: 'Struts in sipping sparkling rosé with a folder of receipts tucked under her arm',
    catchphrase: 'Never interrupt a rival while she’s exposing her own game plan.',
    auditionWhyBelong: 'Loud girls win arguments; smart women win seasons. Put Celeste in the mansion and watch chess beat checkers.',
    auditionShadeLine: 'I already mapped out how to eliminate half this audition room before they finished their intro slate.',
    createdAt: 'Casting Tape #106',
  },
];

export function buildCastMemberFromCustomProfile(
  profile: CustomBadGirlProfile
): CastMember {
  const pers = PERSONALITY_PROFILES[profile.personalityId] || PERSONALITY_PROFILES.the_boss;
  const vp = VOICE_PROFILES[profile.voiceProfileId] || VOICE_PROFILES.voice_the_boss_f;
  const rigPreset =
    APPEARANCE_RIG_PRESETS.find((p) => p.baseRigId === profile.baseRigId) ||
    APPEARANCE_RIG_PRESETS[0];

  const isChallenger =
    profile.id.startsWith('audition_') ||
    AUDITION_CHALLENGER_PROFILES.some((challenger) => challenger.id === profile.id);

  return {
    id: profile.id,
    name: profile.name,
    handle: profile.handle.startsWith('@') ? profile.handle : `@${profile.handle}`,
    moniker: profile.moniker || `The ${profile.hometown.split(',')[0]} Bombshell`,
    sex: 'female',
    generation: profile.generation,
    debutSeason:
      profile.generation === 1
        ? 1
        : profile.generation === 2
          ? 8
          : profile.generation === 3
            ? 15
            : 31,
    featuredSeasons: [
      ...Array.from({ length: 20 }, (_, i) => i + 1),
      31,
      32,
      33,
      34,
      35,
    ],
    age: Math.max(18, Math.round(profile.age || 23)),
    hometown: profile.hometown || 'Atlanta, GA',
    languages: 'English',
    appearanceSummary: `${profile.appearanceLabel} · ${profile.hairstyleLabel} · ${profile.outfitStyleLabel}`,
    skinTone: rigPreset.skinTone,
    bodyType: rigPreset.bodyType,
    hairstyle: profile.hairstyleLabel,
    fashionIdentity: profile.outfitStyleLabel,
    attitudeSummary: profile.attitudeSummary || pers.attitude,
    senseOfHumor: pers.humorStyle,
    voiceIdentityLabel: vp.label,
    personalHistory: profile.backstory,
    strengths: [
      `Signature entrance: ${profile.entranceStyle}`,
      pers.attitude,
      'Unfiltered reality-TV star presence',
    ],
    weaknesses: [
      'Refuses to take a back seat in house politics',
      'Clashes fast when tested on Day One',
    ],
    secrets: [
      `Entered Baddies to Boardrooms with a bold personal agenda: "${profile.auditionWhyBelong}"`,
    ],
    romanticHistory: 'Keeps her standards sky-high and never lets romance distract from the crown.',
    catchphrases: [
      profile.catchphrase,
      profile.auditionWhyBelong,
      profile.auditionShadeLine,
    ].filter(Boolean),
    familyConnections: `Representing ${profile.hometown} with pride and day-one ambition.`,
    initialFriends: ['amara', 'nyx'],
    initialEnemies: ['carmen', 'saige'],
    portraitUrl: sanitizeCharacterPortraitUrl(
      profile.id,
      profile.portraitUrl || rigPreset.portraitUrl,
      profile.baseRigId || rigPreset.baseRigId,
      profile.name
    ),
    accentColor: profile.customOutfitTintHex || '#ec4899',
    defaultVenue: VenueId.AUDITION_STAGE,
    bio: `${profile.backstory} Known for her signature entrance (${profile.entranceStyle.toLowerCase()}), ${profile.name} brings ${pers.title.toLowerCase()} energy straight into Baddies to Boardrooms.`,
    goals: profile.auditionWhyBelong,
    likes: ['Running the mansion', 'Real alliances', profile.outfitStyleLabel],
    dislikes: ['Fake housemates', 'Backdoor votes', 'Weak apologies'],
    personalityId: profile.personalityId,
    voiceProfileId: profile.voiceProfileId,
    baseFriendship: 56,
    baseRivalry: 28,
    baseTrust: 58,
    baseRespect: 68,
    baseLoyalty: 64,
    baseBusiness: 70,
    baseReputation: 74,
    isCustomCreated: !isChallenger,
    isAuditionChallenger: isChallenger,
    baseRigId: profile.baseRigId,
    customOutfitTintHex: profile.customOutfitTintHex,
    entranceStyle: profile.entranceStyle,
    auditionConfessionalText: profile.auditionWhyBelong,
    auditionShadeText: profile.auditionShadeLine,
  };
}

export function buildRelationshipStateForMember(
  member: CastMember
): CharacterRelationshipState {
  return {
    friendship: member.baseFriendship,
    rivalry: member.baseRivalry,
    trust: member.baseTrust ?? 56,
    respect: member.baseRespect ?? 68,
    loyalty: member.baseLoyalty ?? 64,
    jealousy: Math.max(10, Math.round(member.baseRivalry * 0.6)),
    romanticInterest: 16,
    businessPartnership: member.baseBusiness ?? 70,
    personalResentment: Math.max(8, Math.round(member.baseRivalry * 0.45)),
    familyBond: 50,
    familyConnectionLabel: member.familyConnections,
    professionalReputation: member.baseReputation ?? 74,
    inAlliance: false,
    eliminated: false,
    romanceSpark: false,
    betrayalCount: 0,
    voiceProfileId: member.voiceProfileId,
    personalityId: member.personalityId,
    unlockedOutfits: [],
    activeOutfitId: '',
  };
}

export function registerDynamicCastMember(profile: CustomBadGirlProfile): CastMember {
  const lowerId = (profile.id || '').toLowerCase();
  const resolvedRig =
    lowerId === 'roxie' || lowerId === 'roxanne'
      ? 'roxie'
      : lowerId === 'roxy'
        ? 'roxy'
        : lowerId === 'brielle'
          ? 'brielle'
          : profile.baseRigId;
  const sanitizedProfile: CustomBadGirlProfile = {
    ...profile,
    baseRigId: resolvedRig as BuiltInCharacterId,
    portraitUrl: sanitizeCharacterPortraitUrl(
      profile.id,
      profile.portraitUrl,
      resolvedRig,
      profile.name
    ),
  };
  registerCharacterRigAlias(sanitizedProfile.id, resolvedRig);
  const member = buildCastMemberFromCustomProfile(sanitizedProfile);
  CAST_ROSTER[sanitizedProfile.id] = member;
  if (!CAST_IDS.includes(sanitizedProfile.id)) {
    CAST_IDS.push(sanitizedProfile.id);
  }
  const genList = GENERATION_CAST_MAP[sanitizedProfile.generation];
  if (genList && !genList.includes(sanitizedProfile.id)) {
    genList.push(sanitizedProfile.id);
  }
  return member;
}

let challengersRegistered = false;
export function ensureAuditionChallengersRegistered(): void {
  if (challengersRegistered) return;
  challengersRegistered = true;
  AUDITION_CHALLENGER_PROFILES.forEach((p) => {
    const existing = CAST_ROSTER[p.id];
    if (existing) {
      CAST_ROSTER[p.id] = {
        ...existing,
        isAuditionChallenger: true,
        entranceStyle: existing.entranceStyle || p.entranceStyle,
        auditionConfessionalText: existing.auditionConfessionalText || p.auditionWhyBelong,
        auditionShadeText: existing.auditionShadeText || p.auditionShadeLine,
      };
    } else {
      registerDynamicCastMember(p);
    }
  });
}

// Register the 6 Audition Challengers immediately at module load so they are always available!
ensureAuditionChallengersRegistered();

export function getAuditionConfessionalScript(cid: CharacterId): {
  introLine: string;
  shadeLine: string;
  entranceDescription: string;
} {
  const member = CAST_ROSTER[cid] || CAST_ROSTER.carmen;
  const entranceDescription =
    member.entranceStyle ||
    `Struts onto the Audition Stage in ${member.fashionIdentity.split('—')[0].trim()} owning every camera lens`;

  const introLine =
    member.auditionConfessionalText ||
    `What’s good, Baddies to Boardrooms! It’s ${member.name}—${member.moniker} straight out of ${member.hometown}! ${
      member.catchphrases?.[0] || member.goals
    } Give me my mansion key right now because nobody brings realer storylines than me!`;

  const shadeLine =
    member.auditionShadeText ||
    `<laugh> Half my competition backstage is practicing fake Tough-Girl faces in their phone cameras! Sweetheart, once those foyer doors lock, volume without strategy gets packed up fast!`;

  return { introLine, shadeLine, entranceDescription };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function swapDialogueNames(
  text: string,
  swapPairs: Array<{ fromName: string; toName: string }>
): string {
  let result = text;
  swapPairs.forEach(({ fromName, toName }) => {
    if (!fromName || !toName || fromName === toName) return;
    const upperPattern = new RegExp(`\\b${escapeRegExp(fromName.toUpperCase())}\\b`, 'g');
    result = result.replace(upperPattern, toName.toUpperCase());
    const normalPattern = new RegExp(`\\b${escapeRegExp(fromName)}\\b`, 'g');
    result = result.replace(normalPattern, toName);
  });
  return result;
}

function canonicalCharacterKey(cid: CharacterId): string {
  const stripped = String(cid || '').replace(/^audition_/, '') as CharacterId;
  const effectiveId = CAST_ROSTER[stripped] ? stripped : cid;
  if (effectiveId === 'nylah') return 'amara';
  if (effectiveId === 'shea' || effectiveId === 'tyshea') return 'monique';
  if (effectiveId === 'roxanne') return 'roxie';
  const member = CAST_ROSTER[effectiveId];
  if (member?.name) {
    return `name:${member.name.trim().toLowerCase()}`;
  }
  return String(effectiveId || '').toLowerCase();
}

function isSameIdentity(idA: CharacterId, idB: CharacterId): boolean {
  if (idA === idB) return true;
  return canonicalCharacterKey(idA) === canonicalCharacterKey(idB);
}

export const CANONICAL_GRADUATION_SEASONS: Partial<Record<CharacterId, number>> = {
  roxy: 2,
  nyx: 3,
  brielle: 4,
  amara: 5,
  keisha: 6,
  carmen: 7,
  jayda: 7,
  saige: 7,
  tatiana: 7,
  lexi: 10,
  tiana: 11,
  diamond: 12,
  valentina: 13,
  darius: 14,
  khalil: 14,
  trey: 14,
  malik: 14,
  priya: 15,
  gisele: 16,
  sasha: 17,
  zari: 18,
  kenya: 19,
};

export const CANONICAL_RETURN_SEASONS: Partial<Record<CharacterId, number[]>> = {
  roxy: [4, 5, 6, 7],
  nyx: [5, 6, 7],
  amara: [7],
  diamond: [11, 12],
  lexi: [13, 14],
  carmen: [19],
  priya: [18, 19, 20],
};

export const CANONICAL_GRADUATION_REASONS: Partial<Record<CharacterId, string>> = {
  roxy: 'Went Home (S2 · Not Eliminated) — Expanded Bourbon Street entertainment empire',
  nyx: 'Went Home (S3 · Not Eliminated) — Headlined National Comedy Showcase Tour in Chicago',
  brielle: 'Went Home (S4 · Not Eliminated) — Returned to Miami to lead Brickell Prime Real Estate',
  amara: 'Went Home (S5 · Not Eliminated) — Crowned Detroit Co-Op Logistics Mogul across 400 stores',
  keisha: 'Went Home (S6 · Not Eliminated) — Graduated to launch five North Philly Youth Boxing Gyms',
  carmen: 'Went Home (S7 · Not Eliminated) — Founding Crown Graduation into Franchise Governance',
  jayda: 'Went Home (S7 · Not Eliminated) — Founding Crown Graduation into Bronx Broadcast Media',
  saige: 'Went Home (S7 · Not Eliminated) — Founding Legal Architect & Outside Charter Counsel',
  tatiana: 'Went Home (S7 · Not Eliminated) — Returned to South Beach hospitality ventures',
  lexi: 'Went Home (S10 · Not Eliminated) — Awarded National Media Law Fellowship',
  tiana: 'Went Home (S11 · Not Eliminated) — Flew out for Tokyo-Milan Executive Expansion',
  diamond: 'Went Home (S12 · Not Eliminated) — Departed for London-Dubai Global Entertainment Guild',
  valentina: 'Went Home (S13 · Not Eliminated) — Appointed Global Latin Arena Syndication Chair',
  darius: 'Went Home (S14 · Not Eliminated) — Gen 2 Estate & Brooklyn Streetwear Empire',
  khalil: 'Went Home (S14 · Not Eliminated) — Gen 2 Harlem Global Fashion Syndicate',
  trey: 'Went Home (S14 · Not Eliminated) — Gen 2 Compton Studio & Catalog Expansion',
  malik: 'Went Home (S14 · Not Eliminated) — Gen 2 Chicago Athletic Foundation',
  priya: 'Went Home (S15 · Not Eliminated) — Runway to Paris Luxury Creative Expansion',
  gisele: 'Went Home (S16 · Not Eliminated) — Salvador Sunset Global Art & Dance Showcase',
  sasha: 'Went Home (S17 · Not Eliminated) — St. Louis Crown Hospitality & Recording Deal',
  zari: 'Went Home (S18 · Not Eliminated) — Dallas Media Empire Expansion',
  kenya: 'Went Home (S19 · Not Eliminated) — Charlotte Legacy Syndicate Expansion',
};

function getStoryCriticalCharacterIds(ep: EpisodeData): Set<CharacterId> {
  const critical = new Set<CharacterId>(['monique']);
  const checkBranch = (branch?: EpisodeChoiceBranch) => {
    if (!branch?.relationshipChanges) return;
    (Object.keys(branch.relationshipChanges) as CharacterId[]).forEach((cid) => {
      const d = branch.relationshipChanges[cid];
      if (d?.eliminated || d?.returned) {
        critical.add(cid);
      }
    });
  };
  ep.decisionCheckpoints?.forEach((cp) => cp.options.forEach(checkBranch));
  checkBranch(ep.choiceA);
  checkBranch(ep.choiceB);
  checkBranch(ep.choiceC);

  const summaryText = `${ep.title} ${ep.settingLabel} ${ep.synopsis}`.toLowerCase();
  ep.activeCharacters.forEach((cid) => {
    const member = CAST_ROSTER[cid];
    if (!member) return;
    const fullName = member.name.trim().toLowerCase();
    const firstWord = fullName.split(/\s+/)[0];
    if (
      (fullName && summaryText.includes(fullName)) ||
      (firstWord && firstWord.length >= 3 && new RegExp(`\\b${escapeRegExp(firstWord)}\\b`, 'i').test(summaryText))
    ) {
      critical.add(cid);
    }
  });

  return critical;
}

/**
 * Non-destructively connects Pre-Season Cast Selections & Mid-Season Eliminated Replacements
 * directly to active Season Episodes so every newly cast or replacement girl speaks, animates cleanly,
 * argues, forms alliances, and participates in episode choices without overwriting canonical episodes!
 */
export function adaptEpisodeForCastingAndReplacements(
  baseEpisode: EpisodeData,
  seasonCastRecord?: SeasonCastingRecord,
  seasonReplacements?: MidSeasonReplacementRecord[],
  selectedNewGirlId?: CharacterId,
  eliminatedCastIds?: CharacterId[],
  seasonEliminations?: Record<number, CharacterId[]>,
  seasonReturns?: Record<number, CharacterId[]>,
  relationships?: Record<CharacterId, CharacterRelationshipState>
): EpisodeData {
  const substitutionMap = new Map<CharacterId, CharacterId>();
  let debutReplacementId: CharacterId | null = null;
  const storyCriticalIds = getStoryCriticalCharacterIds(baseEpisode);
  const titleAndSynopsis = `${baseEpisode.title} ${baseEpisode.synopsis}`.toLowerCase();

  // 1a. Automatic Season New Girl Selection: ensure the chosen new girl is actively present across her season,
  // without ever overwriting Reunion leads, departing/returning storyline leads, or duplicating an existing character.
  const resolvedSelectedNewGirlId = resolveCanonicalNewGirlId(selectedNewGirlId);
  if (resolvedSelectedNewGirlId && !baseEpisode.isReunionEpisode) {
    if (!CAST_ROSTER[resolvedSelectedNewGirlId]) {
      const cand = getSeasonNewGirlCandidates(baseEpisode.season).find(
        (c) => c.id === resolvedSelectedNewGirlId
      );
      if (cand) {
        registerSeasonNewGirl(cand);
      }
    }
    const alreadyInEpisode = baseEpisode.activeCharacters.some((cid) =>
      isSameIdentity(cid, resolvedSelectedNewGirlId)
    );
    if (CAST_ROSTER[resolvedSelectedNewGirlId] && !alreadyInEpisode) {
      const candidateIndices = [3, 2, 1].filter((idx) => {
        const cid = baseEpisode.activeCharacters[idx];
        return Boolean(cid) && !storyCriticalIds.has(cid);
      });
      const preferredIdx =
        candidateIndices.find((idx) => {
          const cid = baseEpisode.activeCharacters[idx];
          const cname = (CAST_ROSTER[cid]?.name || cid).toLowerCase();
          return !titleAndSynopsis.includes(cname);
        }) ?? candidateIndices[0];
      const origId = preferredIdx !== undefined ? baseEpisode.activeCharacters[preferredIdx] : undefined;
      if (origId && !isSameIdentity(origId, resolvedSelectedNewGirlId)) {
        substitutionMap.set(origId, resolvedSelectedNewGirlId);
      }
    }
  }

  // 1b. Pre-Season Cast Selection: If the player confirmed custom/auditioned housemates for this season,
  // map any selected housemates not already in baseEpisode.activeCharacters into available slots!
  if (seasonCastRecord?.castConfirmed && seasonCastRecord.selectedCastIds.length > 0 && !baseEpisode.isReunionEpisode) {
    const chosen = seasonCastRecord.selectedCastIds.filter((id) => Boolean(CAST_ROSTER[id]));
    const effectiveActive = baseEpisode.activeCharacters.map(
      (cid) => substitutionMap.get(cid) || cid
    );
    const incomingToPlace = chosen.filter(
      (id) => !effectiveActive.some((existing) => isSameIdentity(existing, id))
    );

    if (incomingToPlace.length > 0) {
      // Replace from trailing slots first so primary season rivalries stay grounded while integrating user's cast
      const replaceableIndices = [3, 2, 1, 0].filter(
        (idx) =>
          baseEpisode.activeCharacters[idx] &&
          !storyCriticalIds.has(baseEpisode.activeCharacters[idx]) &&
          !substitutionMap.has(baseEpisode.activeCharacters[idx]) &&
          !chosen.some((c) => isSameIdentity(c, baseEpisode.activeCharacters[idx]))
      );
      incomingToPlace.forEach((newId, i) => {
        const slotIdx = replaceableIndices[i];
        if (slotIdx !== undefined) {
          const origId = baseEpisode.activeCharacters[slotIdx];
          if (origId && !isSameIdentity(origId, newId)) {
            substitutionMap.set(origId, newId);
          }
        }
      });
    }
  }

  // 2. Mid-Season Replacement System: ONLY applies AFTER an elimination occurred!
  // Never removes or replaces a housemate unless she was eliminated.
  if (seasonReplacements && seasonReplacements.length > 0) {
    seasonReplacements.forEach((rep) => {
      if (
        rep.seasonNumber === baseEpisode.season &&
        baseEpisode.episodeInSeason > rep.triggeredAfterEpisodeInSeason &&
        CAST_ROSTER[rep.replacementCharacterId]
      ) {
        // Check if the eliminated girl is directly in this episode (or mapped into it)
        const currentEffectiveCast = baseEpisode.activeCharacters.map(
          (cid) => substitutionMap.get(cid) || cid
        );
        const alreadyPresent = currentEffectiveCast.some((cid) =>
          isSameIdentity(cid, rep.replacementCharacterId)
        );
        if (!alreadyPresent) {
          if (baseEpisode.activeCharacters.includes(rep.eliminatedCharacterId)) {
            substitutionMap.set(rep.eliminatedCharacterId, rep.replacementCharacterId);
          } else {
            // Ensure the new replacement housemate actively appears in the house episodes after her arrival!
            const fallbackOrig = baseEpisode.activeCharacters[3] || baseEpisode.activeCharacters[2];
            if (fallbackOrig) {
              substitutionMap.set(fallbackOrig, rep.replacementCharacterId);
            }
          }
          if (baseEpisode.episodeInSeason === rep.triggeredAfterEpisodeInSeason + 1) {
            debutReplacementId = rep.replacementCharacterId;
          }
        }
      }
    });
  }

  // 2b. Explicit Player Comeback ("Second Chance"):
  // If the player explicitly reinstated a cast member for this season (and didn't already place her via Auditions/Replacements),
  // swap her into a non-critical active slot for this season's non-Reunion episodes so she actually returns to the house.
  const currentSeasonReturns = seasonReturns?.[baseEpisode.season];
  if (currentSeasonReturns && currentSeasonReturns.length > 0 && !baseEpisode.isReunionEpisode) {
    currentSeasonReturns.forEach((retId) => {
      if (!CAST_ROSTER[retId]) return;
      const effectiveActive = baseEpisode.activeCharacters.map(
        (cid) => substitutionMap.get(cid) || cid
      );
      const alreadyPresent = effectiveActive.some((existing) => isSameIdentity(existing, retId));
      if (!alreadyPresent) {
        const replaceableIdx = [3, 2, 1].find((idx) => {
          const origId = baseEpisode.activeCharacters[idx];
          return (
            Boolean(origId) &&
            !storyCriticalIds.has(origId) &&
            !substitutionMap.has(origId) &&
            !currentSeasonReturns.some((r) => isSameIdentity(r, origId))
          );
        });
        if (replaceableIdx !== undefined) {
          const origId = baseEpisode.activeCharacters[replaceableIdx];
          if (origId && !isSameIdentity(origId, retId)) {
            substitutionMap.set(origId, retId);
          }
        }
      }
    });
  }

  // 3. Franchise Elimination & Went-Home Enforcement:
  // Any character eliminated OR honorably "went_home" in an earlier season must stay out of later seasons
  // UNLESS she is explicitly listed in `baseEpisode.visitingCharacters` (Guest Visit with reason)
  // or brought back via `seasonReturns` / canonical comeback arcs. Brielle strictly stays out S5+ unless returned!
  const visitingIds = new Set(
    (baseEpisode.visitingCharacters || []).map((v) => v.characterId)
  );
  const returnedByCurrentSeason = new Set<CharacterId>();
  if (seasonReturns) {
    Object.entries(seasonReturns).forEach(([sKey, chars]) => {
      if (Number(sKey) <= baseEpisode.season && Array.isArray(chars)) {
        chars.forEach((c) => returnedByCurrentSeason.add(c));
      }
    });
  }

  const isUnavailableInSeason = (cid: CharacterId): boolean => {
    if (storyCriticalIds.has(cid) || visitingIds.has(cid)) return false;
    if (returnedByCurrentSeason.has(cid)) return false;
    if (CANONICAL_RETURN_SEASONS[cid]?.includes(baseEpisode.season)) return false;

    const rel = relationships?.[cid];
    if (rel?.homeStatus === 'went_home' && (rel.leftSeason ?? 0) < baseEpisode.season) {
      return true;
    }

    const canonGradSeason = CANONICAL_GRADUATION_SEASONS[cid];
    if (canonGradSeason !== undefined && baseEpisode.season > canonGradSeason) {
      return true;
    }

    if (Array.isArray(eliminatedCastIds) && eliminatedCastIds.includes(cid)) {
      if (canonGradSeason !== undefined && baseEpisode.season <= canonGradSeason) return false;
      if (seasonEliminations) {
        const elimSeasons: number[] = [];
        Object.entries(seasonEliminations).forEach(([sKey, chars]) => {
          if (Array.isArray(chars) && chars.includes(cid)) {
            elimSeasons.push(Number(sKey));
          }
        });
        if (elimSeasons.length > 0 && Math.min(...elimSeasons) >= baseEpisode.season) {
          return false;
        }
      }
      return true;
    }
    return false;
  };

  if (!baseEpisode.isReunionEpisode) {
    const gen = (
      baseEpisode.season <= 7
        ? 1
        : baseEpisode.season <= 14
          ? 2
          : baseEpisode.season <= 20
            ? 3
            : 4
    ) as GenerationId;
    const genPool = GENERATION_CAST_MAP[gen] || GENERATION_CAST_MAP[1];

    baseEpisode.activeCharacters.forEach((origId) => {
      const effectiveId = substitutionMap.get(origId) || origId;
      if (!isUnavailableInSeason(effectiveId)) return;

      const currentEffectiveList = baseEpisode.activeCharacters.map(
        (c) => substitutionMap.get(c) || c
      );
      const replacement = genPool.find(
        (candId) =>
          !isUnavailableInSeason(candId) &&
          !currentEffectiveList.some((existing) => isSameIdentity(existing, candId)) &&
          candId !== 'monique' &&
          CAST_ROSTER[candId]?.role !== 'husband' &&
          (gen === 4 || CAST_ROSTER[candId]?.role !== 'youth') &&
          Boolean(CAST_ROSTER[candId])
      );
      if (replacement) {
        substitutionMap.set(origId, replacement);
      }
    });
  }

  if (substitutionMap.size === 0) {
    return baseEpisode;
  }

  const resolveChar = (cid: CharacterId): CharacterId => substitutionMap.get(cid) || cid;

  const swapPairs: Array<{ fromName: string; toName: string }> = [];
  substitutionMap.forEach((toId, fromId) => {
    const fromM = CAST_ROSTER[fromId];
    const toM = CAST_ROSTER[toId];
    if (fromM && toM) {
      swapPairs.push({ fromName: fromM.name, toName: toM.name });
    }
  });

  const adaptBeat = (beat: DialogueBeat, isFirstOpeningBeat = false): DialogueBeat => {
    const nextSpeakerId = resolveChar(beat.speakerId);
    const nextTargetId = beat.targetCharacterId ? resolveChar(beat.targetCharacterId) : undefined;
    const speakerMember = CAST_ROSTER[nextSpeakerId];
    const wasSwapped = nextSpeakerId !== beat.speakerId;

    let adaptedText = swapDialogueNames(beat.text, swapPairs);
    if (
      wasSwapped &&
      debutReplacementId === nextSpeakerId &&
      isFirstOpeningBeat &&
      speakerMember?.catchphrases?.[0]
    ) {
      adaptedText = `${speakerMember.catchphrases[0]} ${adaptedText}`;
    }

    return {
      ...beat,
      speakerId: nextSpeakerId,
      targetCharacterId: nextTargetId,
      voiceDirection:
        wasSwapped && speakerMember
          ? `${speakerMember.voiceIdentityLabel} — ${speakerMember.attitudeSummary}`
          : beat.voiceDirection,
      text: adaptedText,
      continuityHook: beat.continuityHook
        ? {
            ...beat.continuityHook,
            targetCharacterId: resolveChar(beat.continuityHook.targetCharacterId),
            overrideText: swapDialogueNames(beat.continuityHook.overrideText, swapPairs),
          }
        : undefined,
      memoryCondition: beat.memoryCondition
        ? {
            ...beat.memoryCondition,
            overrideText: swapDialogueNames(beat.memoryCondition.overrideText, swapPairs),
          }
        : undefined,
    };
  };

  const adaptBranch = (branch: EpisodeChoiceBranch): EpisodeChoiceBranch => {
    const nextRelChanges: EpisodeChoiceBranch['relationshipChanges'] = {};
    (Object.keys(branch.relationshipChanges) as CharacterId[]).forEach((origKey) => {
      const mappedKey = resolveChar(origKey);
      nextRelChanges[mappedKey] = {
        ...(nextRelChanges[mappedKey] || {}),
        ...(branch.relationshipChanges[origKey] || {}),
      };
    });

    return {
      ...branch,
      title: swapDialogueNames(branch.title, swapPairs),
      actionText: swapDialogueNames(branch.actionText, swapPairs),
      memorySummary: swapDialogueNames(branch.memorySummary, swapPairs),
      relationshipChanges: nextRelChanges,
      resolutionBeats: branch.resolutionBeats.map((b) => adaptBeat(b, false)),
    };
  };

  const adaptCheckpoint = (cp: EpisodeDecisionCheckpoint): EpisodeDecisionCheckpoint => ({
    ...cp,
    promptBanner: swapDialogueNames(cp.promptBanner, swapPairs),
    leadBeats: cp.leadBeats.map((b) => adaptBeat(b, false)),
    options: cp.options.map(adaptBranch),
  });

  const nextActiveCharacters = Array.from(
    new Set(baseEpisode.activeCharacters.map(resolveChar))
  );
  // Pad back to 4 unique cast members if any collision occurred
  if (nextActiveCharacters.length < 4) {
    for (const cid of baseEpisode.activeCharacters) {
      if (!nextActiveCharacters.includes(cid)) {
        nextActiveCharacters.push(cid);
      }
      if (nextActiveCharacters.length >= 4) break;
    }
  }

  return {
    ...baseEpisode,
    activeCharacters: nextActiveCharacters,
    synopsis: swapDialogueNames(baseEpisode.synopsis, swapPairs),
    openingBeats: baseEpisode.openingBeats.map((b, idx) => adaptBeat(b, idx === 0)),
    decisionCheckpoints: baseEpisode.decisionCheckpoints?.map(adaptCheckpoint),
    choiceA: adaptBranch(baseEpisode.choiceA),
    choiceB: adaptBranch(baseEpisode.choiceB),
    choiceC: baseEpisode.choiceC ? adaptBranch(baseEpisode.choiceC) : undefined,
  };
}
