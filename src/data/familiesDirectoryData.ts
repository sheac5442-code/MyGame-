import { CharacterId } from '../types/game';
import { ILLUSTRATED_2D_SPRITES } from './illustratedCharacterSprites';

const FAMILY_PORTRAIT_CACHE_VER = 'fam2';
function familyPortraitUrl(path: string): string {
  return path.includes('?') ? path : `${path}?v=${FAMILY_PORTRAIT_CACHE_VER}`;
}

const famAmiyahImg = familyPortraitUrl('/images/characters/fam_3d_amiyah_1795135782879.webp');
const famJadaImg = familyPortraitUrl('/images/characters/fam_3d_jada_1795135806968.webp');
const famJohnImg = familyPortraitUrl('/images/characters/fam_3d_john_1795135808204.webp');
const famJoshImg = familyPortraitUrl('/images/characters/fam_3d_josh_1795135808114.webp');
const famKaiImg = familyPortraitUrl('/images/characters/fam_3d_kai_1795135783191.webp');
const famMayaDaughterImg = familyPortraitUrl('/images/characters/fam_3d_maya_daughter_1795135783115.webp');
const famNovaImg = familyPortraitUrl('/images/characters/fam_3d_nova_1795135782758.webp');
const famPeterImg = familyPortraitUrl('/images/characters/fam_3d_peter_1795135782881.webp');
const famPraiseImg = familyPortraitUrl('/images/characters/fam_3d_praise_1795135782196.webp');
const famRacquelJrImg = familyPortraitUrl('/images/characters/fam_3d_racquel_jr_1795135782639.webp');
const famSkyImg = familyPortraitUrl('/images/characters/fam_3d_sky_1795135781394.webp');
const famTylerImg = familyPortraitUrl('/images/characters/fam_3d_tyler_1795135782158.webp');
const famZaylaImg = familyPortraitUrl('/images/characters/fam_3d_zayla_1795135782036.webp');

export type FamilyRoleCategory =
  | 'Mother'
  | 'Father'
  | 'Daughter'
  | 'Son'
  | 'Next-Gen Kid'
  | 'Aunt'
  | 'Partner';

export interface FamilyMemberSlot {
  /** Unique permanent slot ID for easy asset swapping */
  slotId: string;
  name: string;
  /** Clear tag displayed under the portrait (e.g. "Mom", "Husband", "Daughter", "Son") */
  roleLabel: string;
  roleCategory: FamilyRoleCategory;
  ageOrLifeStage: string;
  /** Optional link to CAST_ROSTER / live game relationships */
  linkedCastId?: CharacterId;
  /**
   * Asset path or imported client asset URL (use null for placeholder frames awaiting solo photo upload).
   */
  portraitUrl: string | null;
  /** Exact file name/path expected when swapping in solo portrait uploads */
  swapFileName: string;
  outfitVisualHint: string;
  bio: string;
  relationshipStatus: string;
  isMinor?: boolean;
}

export interface FamilyHousehold {
  id: string;
  familyOrder: number;
  householdTitle: string;
  bannerPairLabel: string;
  eraTag: string;
  hometown: string;
  accentColor: string;
  /** Uploaded family group strip photo (or null for placeholder strip) */
  familyGroupPhotoUrl: string | null;
  familyGroupPhotoSwapHint: string;
  summary: string;
  hasSons: boolean;
  members: FamilyMemberSlot[];
}

export const FAMILY_PLACEHOLDER_ASSET_MAP: Record<string, string> = {
  kid_amiyah: famAmiyahImg,
  kid_tyler: famTylerImg,
  kid_zayla: famZaylaImg,
  kid_sky: famSkyImg,
  kid_nova: famNovaImg,
  kid_maya_daughter: famMayaDaughterImg,
  kid_kai: famKaiImg,
  kid_racquel_jr: famRacquelJrImg,
  husband_peter: famPeterImg,
  kid_praise: famPraiseImg,
  husband_john: famJohnImg,
  kid_jada: famJadaImg,
  kid_josh: famJoshImg,
};

export const FAMILY_HOUSEHOLDS: FamilyHousehold[] = [
  // =========================================================================
  // FAMILY 1 (THE TRENDSETTERS): NYLAH ("NYNY") HOUSEHOLD — Bright Orange
  // =========================================================================
  {
    id: 'household_family_1_nylah',
    familyOrder: 1,
    householdTitle: 'Nylah "Nyny" Household',
    bannerPairLabel: 'FAMILY 1 · THE TRENDSETTERS · NYLAH "NYNY" & DEVON',
    eraTag: 'Family 1 · Detroit Orange Palette',
    hometown: 'Seven Mile, Detroit, MI',
    accentColor: '#f97316',
    familyGroupPhotoUrl: '/images/gallery/image_b3857163_3_1a32d71f.webp',
    familyGroupPhotoSwapHint: 'public/images/gallery/image_b3857163_3_1a32d71f.webp',
    summary:
      'The Trendsetters — headlined by Generation 1 icon Nylah "Nyny" in her signature orange blazer puffer, alongside laid-back husband Devon, daughter Amiyah, and son Tyler representing Detroit pride.',
    hasSons: true,
    members: [
      {
        slotId: 'fam1_nylah',
        name: 'Nylah "Nyny"',
        roleLabel: 'Mom',
        roleCategory: 'Mother',
        ageOrLifeStage: 'Age 36 · Mom · Generation 1 Legend',
        linkedCastId: 'amara',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.amara),
        swapFileName: 'public/images/characters/char_2d_amara_1795021542528.webp',
        outfitVisualHint:
          'Sleek dark bob, bright orange cropped puffer blazer, black top, distressed jeans & orange high-tops.',
        bio: 'Confident, stylish, and fiercely protective matriarch of Family 1. Nylah "Nyny" runs Detroit logistics and fashion ventures while putting Amiyah, Tyler, and husband Devon first.',
        relationshipStatus:
          'Married to Devon · Mom to Amiyah & Tyler · Day-one ally to Carmen & Tyshea.',
      },
      {
        slotId: 'fam1_devon_husband',
        name: 'Devon',
        roleLabel: 'Husband',
        roleCategory: 'Father',
        ageOrLifeStage: 'Age 37 · Husband · Household Partner',
        linkedCastId: 'devonte',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.devonte),
        swapFileName: 'public/images/characters/char_devonte_1795024546148.webp',
        outfitVisualHint:
          'Curly taper fade, matching bright orange puffer jacket, black tee, ripped black denim & orange high-tops.',
        bio: 'Laid-back, supportive, and grounded Detroit fleet co-founder and devoted husband to Nylah "Nyny". Keeps Family 1 anchored with steady leadership.',
        relationshipStatus:
          'Husband to Nylah "Nyny" · Father to Amiyah & Tyler · Close friends with Marcus.',
      },
      {
        slotId: 'kid_amiyah',
        name: 'Amiyah',
        roleLabel: 'Daughter',
        roleCategory: 'Daughter',
        ageOrLifeStage: 'Age 9 · Daughter · Next-Gen Kid',
        portraitUrl: famAmiyahImg,
        swapFileName: 'public/images/characters/fam_amiyah.webp',
        outfitVisualHint:
          'High curly ponytail, miniature bright orange puffer jacket, chain-strapped black cargos & orange kicks.',
        bio: 'Bold, expressive, and social — Amiyah takes straight after her mom Nylah "Nyny"’s unmistakable Detroit fashion sense.',
        relationshipStatus:
          'Daughter of Nylah "Nyny" & Devon · Sister to Tyler · Friends with Zayla, Nova & Sky.',
        isMinor: true,
      },
      {
        slotId: 'kid_tyler',
        name: 'Tyler',
        roleLabel: 'Son',
        roleCategory: 'Son',
        ageOrLifeStage: 'Age 9 · Son · Next-Gen Kid',
        portraitUrl: famTylerImg,
        swapFileName: 'public/images/characters/fam_tyler.webp',
        outfitVisualHint:
          'Short curly taper fade, glossy bright orange puffer jacket, black crewneck, distressed black jeans & orange-and-white high-tops.',
        bio: 'Energetic, curious, and fiercely protective of his sister Amiyah while rocking Detroit signature orange and black head-to-toe.',
        relationshipStatus:
          'Son of Nylah "Nyny" & Devon · Brother to Amiyah · Friends with Nova & Josh.',
        isMinor: true,
      },
    ],
  },

  // =========================================================================
  // FAMILY 2 (THE CREATIVE SPIRITS): ZENA HOUSEHOLD — Olive Couture
  // =========================================================================
  {
    id: 'household_family_2_zena',
    familyOrder: 2,
    householdTitle: 'Zena Household',
    bannerPairLabel: 'FAMILY 2 · THE CREATIVE SPIRITS · ZENA & MATEO',
    eraTag: 'Family 2 · Olive Couture Palette',
    hometown: 'Harlem & Leimert Park',
    accentColor: '#65a30d',
    familyGroupPhotoUrl: '/images/gallery/image_b3857163_7_8c734daa.webp',
    familyGroupPhotoSwapHint: 'public/images/gallery/image_b3857163_7_8c734daa.webp',
    summary:
      'The Creative Spirits — signature olive cargo couture paired with effortless artistic warmth. Zena leads Family 2 alongside Mateo and daughter Zayla.',
    hasSons: false,
    members: [
      {
        slotId: 'fam2_zena',
        name: 'Zena',
        roleLabel: 'Mom',
        roleCategory: 'Mother',
        ageOrLifeStage: 'Age 32 · Mom · Filmmaker & Creative',
        linkedCastId: 'zena',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.priya),
        swapFileName: 'public/images/characters/char_2d_priya_1795021551395.webp',
        outfitVisualHint:
          'Flowing dark waves, black sheer-mesh cutout bodysuit, olive chain-cargos & crisp white sneakers.',
        bio: 'Warm, artistic, and thoughtful creative soul of Family 2. Balances high-fashion visual direction with heartfelt care for Mateo and Zayla.',
        relationshipStatus:
          'Married to Mateo · Mom to Zayla · Trusted friend of Priya & Chanel.',
      },
      {
        slotId: 'fam2_mateo',
        name: 'Mateo',
        roleLabel: 'Husband',
        roleCategory: 'Father',
        ageOrLifeStage: 'Age 34 · Husband · Showroom Director',
        linkedCastId: 'mateo',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.mateo),
        swapFileName: 'public/images/characters/char_mateo_1795024548946.webp',
        outfitVisualHint:
          'Tapered curls with beard, black fitted tee, olive utility cargo pants & crisp white low-tops.',
        bio: 'Charming, steady, and family-first showroom director carrying the olive-and-black household palette alongside Zena.',
        relationshipStatus: 'Husband to Zena · Father to Zayla.',
      },
      {
        slotId: 'kid_zayla',
        name: 'Zayla',
        roleLabel: 'Daughter',
        roleCategory: 'Daughter',
        ageOrLifeStage: 'Age 9 · Daughter · Next-Gen Kid',
        portraitUrl: famZaylaImg,
        swapFileName: 'public/images/characters/fam_zayla.webp',
        outfitVisualHint:
          'Flowing dark waves, black crop top, olive chain-cargo pants & crisp white sneakers.',
        bio: 'Independent, imaginative, and observant — Zayla sketches constantly and pairs Zena’s creative warmth with olive utility style.',
        relationshipStatus:
          'Daughter of Zena & Mateo · Friends with Amiyah, Nova, Sky & Praise.',
        isMinor: true,
      },
    ],
  },

  // =========================================================================
  // FAMILY 3 (THE FREE-SPIRITED REBELS): SAIGE HOUSEHOLD — D.C. Varsity
  // =========================================================================
  {
    id: 'household_family_3_saige',
    familyOrder: 3,
    householdTitle: 'Saige Household',
    bannerPairLabel: 'FAMILY 3 · THE FREE-SPIRITED REBELS · SAIGE & JADEN',
    eraTag: 'Family 3 · D.C. "U" Varsity Palette',
    hometown: 'U Street Corridor, Washington, D.C.',
    accentColor: '#a855f7',
    familyGroupPhotoUrl: '/images/gallery/image_b3857163_5_b611111e.webp',
    familyGroupPhotoSwapHint: 'public/images/gallery/image_b3857163_5_b611111e.webp',
    summary:
      'The Free-Spirited Rebels — loyal, outspoken, and unapologetically original. Saige anchors Family 3 alongside husband Jaden and clever, fearless daughter Nova.',
    hasSons: false,
    members: [
      {
        slotId: 'fam3_saige',
        name: 'Saige',
        roleLabel: 'Mom',
        roleCategory: 'Mother',
        ageOrLifeStage: 'Age 34 · Mom · Generation 1 Blueprint',
        linkedCastId: 'saige',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.saige),
        swapFileName: 'public/images/characters/char_2d_saige_1795021539256.webp',
        outfitVisualHint:
          'Double space-buns, black "U" varsity hoodie dress, micro cat-eye shades & thigh-high boots.',
        bio: 'Edgy, outspoken, and fiercely loyal D.C. strategist of Generation 1. Saige champions independent creativity while raising Nova alongside husband Jaden.',
        relationshipStatus:
          'Married to Jaden · Mom to Nova · Close mentor to Jordan & Chanel.',
      },
      {
        slotId: 'fam3_jaden',
        name: 'Jaden',
        roleLabel: 'Husband',
        roleCategory: 'Father',
        ageOrLifeStage: 'Age 36 · Husband · D.C. Legal Partner',
        linkedCastId: 'jaden',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.jaden),
        swapFileName: 'public/images/characters/char_jaden_1795024547495.webp',
        outfitVisualHint:
          'Double space-buns, matching black "U" varsity hoodie, black cargo pants & purple-white court sneakers.',
        bio: 'Cool-headed, adventurous, and easygoing husband to Saige who balances D.C. contract work with family adventures.',
        relationshipStatus:
          'Husband to Saige · Father to Nova · Close associates with Devon & Mateo.',
      },
      {
        slotId: 'kid_nova',
        name: 'Nova',
        roleLabel: 'Daughter',
        roleCategory: 'Daughter',
        ageOrLifeStage: 'Age 9 · Daughter · Next-Gen Kid',
        portraitUrl: famNovaImg,
        swapFileName: 'public/images/characters/fam_nova.webp',
        outfitVisualHint:
          'Twin curly puffs, distressed blue denim vest over vintage graphic rock tee, layered chains, ripped jeans & dark combat boots.',
        bio: 'Clever, witty, and fearless daughter of Saige and Jaden who marches to her own rhythm with bold style, twin curly puffs, and endless D.C. curiosity.',
        relationshipStatus:
          'Daughter of Saige & Jaden · Besties with Amiyah, Zayla & Tyler.',
        isMinor: true,
      },
    ],
  },

  // =========================================================================
  // FAMILY 4 (THE POWERHOUSE FAMILY): NYX HOUSEHOLD — Chicago Powerhouse
  // =========================================================================
  {
    id: 'household_family_4_nyx',
    familyOrder: 4,
    householdTitle: 'Nyx Household',
    bannerPairLabel: 'FAMILY 4 · THE POWERHOUSE FAMILY · NYX & AXEL',
    eraTag: 'Family 4 · Chicago Punk Palette',
    hometown: 'Southside Chicago, IL',
    accentColor: '#fb7185',
    familyGroupPhotoUrl: '/images/gallery/image_b3857163_4_8c59509f.webp',
    familyGroupPhotoSwapHint: 'public/images/gallery/image_b3857163_4_8c59509f.webp',
    summary:
      'The Powerhouse Family — sharp comedy instincts, studio grit, and fierce loyalty. Nyx and Axel raise daughters Phoenix and fearless Sky in Southside Chicago.',
    hasSons: false,
    members: [
      {
        slotId: 'fam4_nyx',
        name: 'Nyx',
        roleLabel: 'Mom',
        roleCategory: 'Mother',
        ageOrLifeStage: 'Age 34 · Mom · Generation 1 Comedian',
        linkedCastId: 'nyx',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.nyx),
        swapFileName: 'public/images/characters/char_2d_nyx_1795021540682.webp',
        outfitVisualHint:
          'Pastel-pink punk crop, tattooed sleeves, black "BANGERS" crop tee, leather mini skirt, fishnets & combat boots.',
        bio: 'Sharp, ambitious, and charismatic stand-up powerhouse of Generation 1. Nyx headlines national comedy stages while raising Phoenix and Sky with Axel.',
        relationshipStatus:
          'Married to Axel · Mom to Phoenix & Sky · Lifelong besties with Jayda & Keisha.',
      },
      {
        slotId: 'fam4_axel',
        name: 'Axel',
        roleLabel: 'Husband',
        roleCategory: 'Father',
        ageOrLifeStage: 'Age 36 · Husband · Chicago Producer',
        linkedCastId: 'axel',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.axel),
        swapFileName: 'public/images/characters/char_axel_1795024548078.webp',
        outfitVisualHint:
          'Pastel-pink punk hair, sleeve tattoos, black "BANGERS" tee & ripped blue denim.',
        bio: 'Stoic, dependable, and fiercely loyal Chicago sound producer and devoted husband to Nyx.',
        relationshipStatus:
          'Husband to Nyx · Father to Phoenix & Sky.',
      },
      {
        slotId: 'fam4_phoenix',
        name: 'Phoenix',
        roleLabel: 'Daughter',
        roleCategory: 'Daughter',
        ageOrLifeStage: 'Age 17 · Daughter · Punk Prodigy',
        linkedCastId: 'phoenix',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.phoenix),
        swapFileName: 'public/images/characters/char_2d_phoenix.webp',
        outfitVisualHint:
          'Pastel-pink punk crop, black "BANGERS" graphic tee, ripped blue jeans & skate sneakers.',
        bio: 'Fierce, driven, and confident zine illustrator, indie guitarist, and protective big sister in Family 4.',
        relationshipStatus:
          'Daughter of Nyx & Axel · Older sister to Sky.',
      },
      {
        slotId: 'kid_sky',
        name: 'Sky',
        roleLabel: 'Daughter',
        roleCategory: 'Daughter',
        ageOrLifeStage: 'Age 9 · Daughter · Next-Gen Kid',
        portraitUrl: famSkyImg,
        swapFileName: 'public/images/characters/fam_sky.webp',
        outfitVisualHint:
          'Pastel-pink punk crop, black graphic crop tee, distressed denim shorts, fishnets & tall black combat boots.',
        bio: 'Spunky, creative, and fearless daughter of Nyx and Axel who inherited her mom’s sharp comedic timing, her dad’s studio grit, and big sister Phoenix’s Chicago punk style.',
        relationshipStatus:
          'Daughter of Nyx & Axel · Younger sister to Phoenix · Besties with Amiyah & Zayla.',
        isMinor: true,
      },
    ],
  },

  // =========================================================================
  // FAMILY 5 (THE GLAM & LEGACY FAMILY): CHANEL HOUSEHOLD — White Fur Luxury
  // =========================================================================
  {
    id: 'household_family_5_chanel',
    familyOrder: 5,
    householdTitle: 'Chanel Household',
    bannerPairLabel: 'FAMILY 5 · THE GLAM & LEGACY FAMILY · CHANEL & RAVEN',
    eraTag: 'Family 5 · White Fur Luxury Palette',
    hometown: 'Beverly Hills, CA & Houston, TX',
    accentColor: '#38bdf8',
    familyGroupPhotoUrl: '/images/gallery/image_b3857163_6_a003063a.webp',
    familyGroupPhotoSwapHint: 'public/images/gallery/image_b3857163_6_a003063a.webp',
    summary:
      'The Glam & Legacy Family — white faux-fur couture, diamonds, and Generation 1 dynasty roots. Chanel headlines Family 5 alongside husband Raven and daughters Maya and Kai.',
    hasSons: false,
    members: [
      {
        slotId: 'fam5_chanel',
        name: 'Chanel',
        roleLabel: 'Mom',
        roleCategory: 'Mother',
        ageOrLifeStage: 'Age 31 · Mom · Glam & Legacy Heiress',
        linkedCastId: 'maya',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.maya),
        swapFileName: 'public/images/characters/char_maya_1795024537196.webp',
        outfitVisualHint:
          'Platinum-blonde waves, white cat-eye shades, full-length white faux-fur coat, tailored white mini & layered pearls.',
        bio: 'Poised, glamorous, and perceptive matriarch carrying strong Generation 1 legacy ties. Chanel leads Family 5 in timeless white fur alongside Raven, Maya, and Kai.',
        relationshipStatus:
          'Married to Raven · Mom to Maya & Kai · Close allies with Racquel & Lexi.',
      },
      {
        slotId: 'fam5_raven',
        name: 'Raven',
        roleLabel: 'Husband',
        roleCategory: 'Father',
        ageOrLifeStage: 'Age 35 · Husband · Houston Oil Heir',
        linkedCastId: 'raven',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.raven),
        swapFileName: 'public/images/characters/char_raven_1795024544422.webp',
        outfitVisualHint:
          'Precision low fade, luxury sunglasses, white fur-collar statement coat & tailored all-white suit.',
        bio: 'Smooth, observant, and devoted Houston heir matching Chanel’s iconic winter-white luxury across every family milestone.',
        relationshipStatus:
          'Husband to Chanel · Father to Maya & Kai · Allies with Carmen & Romeo.',
      },
      {
        slotId: 'kid_maya_daughter',
        name: 'Maya',
        roleLabel: 'Daughter',
        roleCategory: 'Daughter',
        ageOrLifeStage: 'Age 9 · Daughter · Next-Gen Kid',
        portraitUrl: famMayaDaughterImg,
        swapFileName: 'public/images/characters/fam_maya_daughter.webp',
        outfitVisualHint:
          'Platinum-blonde wavy twin high pigtails, white sunglasses resting on crown, layered pearls, white faux-fur jacket over sparkling white dress, white sneakers & matching mini doll.',
        bio: 'Sweet, observant, and polished 9-year-old daughter of Chanel and Raven who mirrors her mom’s glamorous white-and-blonde aesthetic right down to her matching mini doll.',
        relationshipStatus:
          'Daughter of Chanel & Raven (Age 9) · Older sister to Kai (Age 7) · Besties with Racquel (Family 6, Age 7).',
        isMinor: true,
      },
      {
        slotId: 'kid_kai',
        name: 'Kai',
        roleLabel: 'Daughter',
        roleCategory: 'Daughter',
        ageOrLifeStage: 'Age 7 · Daughter · Next-Gen Kid',
        portraitUrl: famKaiImg,
        swapFileName: 'public/images/characters/fam_kai.webp',
        outfitVisualHint:
          'Double space-puffs, plush white faux-fur coat over silver sequined dress & icy white sparkle boots.',
        bio: 'Bright, expressive, and sparkling daughter of Chanel and Raven stepping out in matching white faux-fur beside big sister Maya.',
        relationshipStatus:
          'Daughter of Chanel & Raven · Younger sister to Maya · Friends with Racquel (Family 6).',
        isMinor: true,
      },
    ],
  },

  // =========================================================================
  // FAMILY 6 (THE ROMANTIC & CHARISMATIC FAMILY): RACQUEL HOUSEHOLD — Miami Pink
  // =========================================================================
  {
    id: 'household_family_6_racquel',
    familyOrder: 6,
    householdTitle: 'Racquel Household',
    bannerPairLabel: 'FAMILY 6 · THE ROMANTIC & CHARISMATIC FAMILY · RACQUEL & ROMEO',
    eraTag: 'Family 6 · Miami Pink Monogram Palette',
    hometown: 'Brickell, Miami, FL',
    accentColor: '#ec4899',
    familyGroupPhotoUrl: '/images/gallery/image_b3857163_8_b7f5516e.webp',
    familyGroupPhotoSwapHint: 'public/images/gallery/image_b3857163_8_b7f5516e.webp',
    summary:
      'The Romantic & Charismatic Family — graceful Miami glamour led by mom Racquel, affectionate husband Romeo, and bubbly daughter Racquel.',
    hasSons: false,
    members: [
      {
        slotId: 'fam6_racquel',
        name: 'Racquel',
        roleLabel: 'Mom',
        roleCategory: 'Mother',
        ageOrLifeStage: 'Age 34 · Mom · Miami Showstopper',
        linkedCastId: 'raquel',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.raquel),
        swapFileName: 'public/images/characters/char_raquel_1795024539352.webp',
        outfitVisualHint:
          'Waist-length pastel-pink sleek waves, full pink monogram bodysuit & pastel-pink stiletto pumps.',
        bio: 'Graceful, warm, and family-oriented South Beach icon turning every Brickell sidewalk into a pastel-pink runway alongside Romeo and daughter Racquel.',
        relationshipStatus:
          'Married to Romeo · Mom to daughter Racquel · Besties with Chanel & Khalil.',
      },
      {
        slotId: 'fam6_romeo',
        name: 'Romeo',
        roleLabel: 'Husband',
        roleCategory: 'Father',
        ageOrLifeStage: 'Age 35 · Husband · Miami Mogul',
        linkedCastId: 'romeo',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.romeo),
        swapFileName: 'public/images/characters/char_romeo_1795024550436.webp',
        outfitVisualHint:
          'Precision pastel-pink buzzcut, matching pink monogram zip tracksuit & pink court sneakers.',
        bio: 'Affectionate, protective, and charismatic Miami mogul matching mom Racquel and daughter Racquel in custom pink monogram head-to-toe.',
        relationshipStatus:
          'Husband to Racquel · Father to daughter Racquel.',
      },
      {
        slotId: 'kid_racquel_jr',
        name: 'Racquel',
        roleLabel: 'Daughter',
        roleCategory: 'Daughter',
        ageOrLifeStage: 'Age 7 · Daughter · Next-Gen Kid',
        portraitUrl: famRacquelJrImg,
        swapFileName: 'public/images/characters/fam_racquel_jr.webp',
        outfitVisualHint:
          'Long pastel-pink twin high pigtails, matching pink monogram zip tracksuit, pink-and-white sneakers & plush pink star handbag.',
        bio: 'Bubbly, playful, and expressive 7-year-old daughter of Racquel and Romeo who mirrors her mom’s signature pink monogram style with her favorite plush star bag.',
        relationshipStatus:
          'Daughter of Racquel & Romeo (Age 7) · Besties with Maya (Age 9) & Kai (Age 7).',
        isMinor: true,
      },
    ],
  },

  // =========================================================================
  // FAMILY 7 (THE ATHLETIC & DRIVEN FAMILY): PRIYA HOUSEHOLD — Purple Varsity
  // =========================================================================
  {
    id: 'household_family_7_priya',
    familyOrder: 7,
    householdTitle: 'Priya Household',
    bannerPairLabel: 'FAMILY 7 · THE ATHLETIC & DRIVEN FAMILY · PRIYA & PETER',
    eraTag: 'Family 7 · Purple Varsity Palette',
    hometown: 'Harlem, New York, NY',
    accentColor: '#9333ea',
    familyGroupPhotoUrl: null,
    familyGroupPhotoSwapHint: 'public/assets/families/family_7_priya.jpg',
    summary:
      'The Athletic & Driven Family — disciplined teamwork, purple varsity jerseys, and tireless encouragement. Priya anchors Family 7 alongside husband Peter and daughter Praise.',
    hasSons: false,
    members: [
      {
        slotId: 'fam7_priya',
        name: 'Priya',
        roleLabel: 'Mom',
        roleCategory: 'Mother',
        ageOrLifeStage: 'Age 34 · Mom · Global Creative Director',
        linkedCastId: 'priya',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.zena),
        swapFileName: 'public/images/characters/char_2d_zena_1795021553947.webp',
        outfitVisualHint:
          'Waist-length twin braids, glossy purple #99 varsity jersey, black shorts & purple high-tops.',
        bio: 'Focused, encouraging, and resilient leader of Family 7 matching purple varsity energy alongside husband Peter and daughter Praise.',
        relationshipStatus:
          'Married to Peter · Mom to Praise · Close allies with Zena & Chanel.',
      },
      {
        slotId: 'husband_peter',
        name: 'Peter',
        roleLabel: 'Husband',
        roleCategory: 'Father',
        ageOrLifeStage: 'Age 35 · Husband · Athletic & Creative Partner',
        portraitUrl: famPeterImg,
        swapFileName: 'public/images/characters/fam_peter_1795024555486.webp',
        outfitVisualHint:
          'Crisp low taper & beard, charcoal & purple #44 varsity jacket holding basketball, slate joggers & purple sneakers.',
        bio: 'Dependable, upbeat, and supportive husband to Priya and court-side dad always cheering Praise on in Family 7.',
        relationshipStatus: 'Husband to Priya · Father to Praise.',
      },
      {
        slotId: 'kid_praise',
        name: 'Praise',
        roleLabel: 'Daughter',
        roleCategory: 'Daughter',
        ageOrLifeStage: 'Age 9 · Daughter · Next-Gen Kid',
        portraitUrl: famPraiseImg,
        swapFileName: 'public/images/characters/fam_praise.webp',
        outfitVisualHint:
          'Long double braids, gold hoops, purple #99 varsity jersey, dark athletic shorts & purple court sneakers.',
        bio: 'Energetic, competitive, and kind-hearted young athlete — daughter of Priya and Peter standing proud in matching purple #99 varsity pride.',
        relationshipStatus:
          'Daughter of Priya & Peter · Friends with Zayla & Jada.',
        isMinor: true,
      },
    ],
  },

  // =========================================================================
  // FAMILY 8 (THE CLASSIC TIGHT-KNIT CREW): JAYDA HOUSEHOLD — Bronx Denim
  // =========================================================================
  {
    id: 'household_family_8_jayda',
    familyOrder: 8,
    householdTitle: 'Jayda Household',
    bannerPairLabel: 'FAMILY 8 · THE CLASSIC TIGHT-KNIT CREW · JAYDA & JOHN',
    eraTag: 'Family 8 · Bronx Denim Palette',
    hometown: 'Fordham Road, The Bronx, NY',
    accentColor: '#3b82f6',
    familyGroupPhotoUrl: null,
    familyGroupPhotoSwapHint: 'public/assets/families/family_8_jayda.jpg',
    summary:
      'The Classic Tight-Knit Crew — practical love, quick wit, and distressed Bronx denim. Generation 1 original Jayda anchors Family 8 alongside husband John, daughter Jada, and son Josh.',
    hasSons: true,
    members: [
      {
        slotId: 'fam8_jayda',
        name: 'Jayda',
        roleLabel: 'Mom',
        roleCategory: 'Mother',
        ageOrLifeStage: 'Age 34 · Mom · Generation 1 Original',
        linkedCastId: 'jayda',
        portraitUrl: familyPortraitUrl(ILLUSTRATED_2D_SPRITES.jayda),
        swapFileName: 'public/images/characters/char_2d_jayda_1795021537989.webp',
        outfitVisualHint:
          'High curly puff bun, oversized gold hoops, distressed blue denim vest over vintage graphic tee, ripped denim & combat boots.',
        bio: 'Practical, caring, and sharp-witted Generation 1 original from the Bronx. Keeps every dinner table honest while raising Jada and Josh with husband John.',
        relationshipStatus:
          'Married to John · Mom to Jada & Josh · Lifelong besties with Nyx & Keisha.',
      },
      {
        slotId: 'husband_john',
        name: 'John',
        roleLabel: 'Husband',
        roleCategory: 'Father',
        ageOrLifeStage: 'Age 36 · Husband · Bronx Partner',
        portraitUrl: famJohnImg,
        swapFileName: 'public/images/characters/fam_3d_john_1795135808204.webp',
        outfitVisualHint:
          'Curly fade & crisp beard, distressed denim jacket over black graphic tee, gold chains, ripped dark jeans & black combat boots.',
        bio: 'Reliable, calm, and good-humored Bronx husband to Jayda who keeps Family 8 grounded and smiling.',
        relationshipStatus: 'Husband to Jayda · Father to Jada & Josh.',
      },
      {
        slotId: 'kid_jada',
        name: 'Jada',
        roleLabel: 'Daughter',
        roleCategory: 'Daughter',
        ageOrLifeStage: 'Age 10 · Daughter · Next-Gen Kid',
        portraitUrl: famJadaImg,
        swapFileName: 'public/images/characters/fam_3d_jada_1795135806968.webp',
        outfitVisualHint:
          'High curly crown bun, gold hoops, distressed denim vest over rock tee, ripped dark jeans & black combat boots.',
        bio: 'Smart, sociable, and grounded daughter of Jayda and John rocking mini Bronx denim and sharp intuition.',
        relationshipStatus:
          'Daughter of Jayda & John · Sister to Josh · Friends with Praise & Amiyah.',
        isMinor: true,
      },
      {
        slotId: 'kid_josh',
        name: 'Josh',
        roleLabel: 'Son',
        roleCategory: 'Son',
        ageOrLifeStage: 'Age 8 · Son · Next-Gen Kid',
        portraitUrl: famJoshImg,
        swapFileName: 'public/images/characters/fam_3d_josh_1795135808114.webp',
        outfitVisualHint:
          'Curly taper fade, distressed denim jacket over guitar graphic tee, gold chains, ripped dark jeans & black combat boots.',
        bio: 'Playful, loyal, and easygoing youngest son of Jayda and John who brings warmth and humor to Family 8.',
        relationshipStatus:
          'Son of Jayda & John · Brother to Jada · Friends with Tyler & Nova.',
        isMinor: true,
      },
    ],
  },
];
