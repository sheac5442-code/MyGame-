import { BuiltInCharacterId, CharacterId, WardrobeVisualSpec } from '../types/game';
import {
  getMouthCalibration,
  normalizeMouthCalibrationKey,
} from './mouthCalibrationStore';
import { normalizeLocalImagePath } from './localAssetLoader';

/**
 * Pipeline version stamp appended to all character rig & portrait cache keys so updates to
 * transparent cutout matting, floor-shadow stripping, and shoe-sole defringing automatically
 * regenerate cached sprites across Generation 1, Generation 2, Generation 3, and Generation 4.
 */
export const CHARACTER_RIG_PIPELINE_VERSION = 'v12_clean_alpha_defringe';
const SPRITE_CACHE_VERSION_STORAGE_KEY = 'b2b_sprite_cache_version';

/**
 * Canonical prompt specification for generating character sprites across all generations (G1–G4).
 * Enforces a flat, shadowless studio backdrop and crisp footwear contours for zero-halo alpha matting.
 */
export const CHARACTER_SPRITE_GENERATION_PROMPT_RULES =
  'Full-body standing character portrait facing forward, centered with full headroom and complete shoes visible. ' +
  'Render on a completely flat, solid, uniform studio background with ZERO cast floor shadows, ZERO drop shadows, ' +
  'ZERO ambient occlusion puddles, ZERO floor horizon lines, ZERO concrete textures, and ZERO ground reflections. ' +
  'Keep crisp, clean, high-contrast edges around shoe soles, heels, ankles, laces, and hair for transparent PNG cutout matting.';

const dynamicRigAliases = new Map<string, string>();

// Canonical rig aliases for legacy IDs, replacement variants, and non-cast speakers
const DEFAULT_REALITY_CAST_ALIASES: [string, string][] = [
  ['roxie', 'roxie'],
  ['roxanne', 'roxie'],
  ['roxy', 'roxy'],
  ['shea', 'monique'],
  ['tyshea', 'monique'],
  ['narrator', 'narrator'],
  ['nylah', 'amara'],
  ['india', 'tiana'],
  ['sienna', 'diamond'],
  ['brielle', 'brielle'],
];
DEFAULT_REALITY_CAST_ALIASES.forEach(([cid, rig]) => dynamicRigAliases.set(cid, rig));

export function registerCharacterRigAlias(
  customId: CharacterId,
  baseRigId: string
): void {
  const lower = String(customId || '').toLowerCase();
  if (lower === 'roxie' || lower === 'roxanne' || lower.includes('roxie') || lower.includes('roxanne')) {
    dynamicRigAliases.set(customId, 'roxie');
    return;
  }
  if (lower.includes('roxy')) {
    dynamicRigAliases.set(customId, 'roxy');
    return;
  }
  if (lower.includes('brielle')) {
    dynamicRigAliases.set(customId, 'brielle');
    return;
  }
  dynamicRigAliases.set(customId, baseRigId);
}

export interface RiggedCharacterAsset {
  characterId: CharacterId;
  outfitTintHex: string | null;
  width: number;
  height: number;
  /** Full extracted character canvas (used for shadow silhouette & fallback) */
  fullCanvas: HTMLCanvasElement;
  /** Articulated head, hair & neck-feathered layer */
  headCanvas: HTMLCanvasElement;
  /** Unified seamless torso, arms, props, hips, legs & grounded shoes layer */
  bodyCoreCanvas: HTMLCanvasElement;
  /** Soft-feathered 3D/2D lower-lip & chin texture patch for seamless jaw-drop lip-sync */
  lowerJawCanvas: HTMLCanvasElement;
  /** Soft-feathered upper-lip texture patch for subtle 3D rounding/pucker & vowel lift */
  upperLipCanvas: HTMLCanvasElement;
  /** Soft-feathered 2D cel-shaded closed eyelids layer covering 100% of open sclera during natural blinks */
  closedEyesCanvas: HTMLCanvasElement;
  closedEyesBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  jawPatchBox: {
    x: number;
    y: number;
    width: number;
    height: number;
    maxDropPx: number;
  };
  upperLipPatchBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  /** Pivots & facial rig coordinates in cropped canvas pixel space */
  joints: {
    neckX: number;
    neckY: number;
    leftShoulderX: number;
    leftShoulderY: number;
    rightShoulderX: number;
    rightShoulderY: number;
    hipY: number;
    kneeY: number;
    ankleY: number;
    leftFootX: number;
    rightFootX: number;
    footCenterX: number;
    footSpreadWidth: number;
  };
  face: {
    centerX: number;
    leftEyeX: number;
    rightEyeX: number;
    eyeY: number;
    eyeWidth: number;
    eyeHeight: number;
    browY: number;
    mouthX: number;
    mouthY: number;
    mouthWidth: number;
    mouthHeight: number;
    chinY: number;
    skinCss: string;
    skinShadowCss: string;
    lipCss: string;
    lipHighlightCss: string;
    cavityDarkCss: string;
    cavityMidCss: string;
    hasSunglasses?: boolean;
    hasGlasses?: boolean;
    /** Only true when the loaded sprite matches a pixel-verified facial coordinate map (2D blinks + mouth) */
    facialAnimationEnabled: boolean;
    /** True when subtle lip-sync mouth articulation is enabled (includes pixel-verified unified 3D sprites) */
    mouthAnimationEnabled: boolean;
    /** True for unified 3D studio character renders so lip-sync uses photorealistic soft blending */
    isUnified3D: boolean;
    /** True when the resting 3D sprite already exposes upper smiling teeth */
    hasVisibleTeeth: boolean;
  };
}

interface CharacterCalibrationPrior {
  /** Normalized priors in original 2D character sprite (0..1) */
  origFaceCenterX: number;
  origEyeY: number;
  origLeftEyeY?: number;
  origRightEyeY?: number;
  origEyeHalfSpanX: number;
  origMouthX?: number;
  origMouthY: number;
  origMouthWidth: number;
  origChinY: number;
  origNeckY: number;
  /** Shoulder & core width priors in cropped sprite space (0..1) */
  cropCoreLeftU: number;
  cropCoreRightU: number;
  cropArmTopV: number;
  cropArmBottomV: number;
  fallbackSkinRgb: [number, number, number];
  fallbackLipRgb: [number, number, number];
  /** Protect interior regions (white sneaker soles, jersey numerals, graphic prints) from studio-gap matting */
  protectedOrigBoxes?: Array<[number, number, number, number]>;
  maxInteriorHoleY?: number;
  hasSunglasses?: boolean;
  hasGlasses?: boolean;
  disableFaceOverlays?: boolean;
}

/**
 * Pixel-verified normalized mouth parting coordinates (in 768x1376 source image space)
 * for all 56 unified 3D cast sprites so lip-sync stays locked dead-center on every character's lips.
 */
const UNIFIED_3D_MOUTH_MAP: Record<string, { x: number; y: number; w: number }> = {
  amara: { x: 0.4987, y: 0.1570, w: 0.0520 },
  axel: { x: 0.5195, y: 0.1751, w: 0.0410 },
  brielle: { x: 0.5026, y: 0.1672, w: 0.0516 },
  camille: { x: 0.4974, y: 0.2100, w: 0.0516 },
  carmen: { x: 0.5208, y: 0.1650, w: 0.0516 },
  cayla: { x: 0.5020, y: 0.1760, w: 0.0540 },
  celeste: { x: 0.5000, y: 0.1751, w: 0.0520 },
  chanel: { x: 0.5000, y: 0.1475, w: 0.0516 },
  chloe: { x: 0.5078, y: 0.1642, w: 0.0520 },
  darius: { x: 0.5026, y: 0.1635, w: 0.0516 },
  devon: { x: 0.5000, y: 0.1485, w: 0.0500 },
  devonte: { x: 0.4844, y: 0.1570, w: 0.0520 },
  diamond: { x: 0.5130, y: 0.1751, w: 0.0520 },
  gisele: { x: 0.4948, y: 0.1635, w: 0.0516 },
  imani: { x: 0.4896, y: 0.1374, w: 0.0516 },
  jaden: { x: 0.4935, y: 0.1613, w: 0.0516 },
  jayda: { x: 0.4909, y: 0.2064, w: 0.0516 },
  jordan: { x: 0.4922, y: 0.1955, w: 0.0520 },
  julian: { x: 0.4961, y: 0.1490, w: 0.0516 },
  keisha: { x: 0.5039, y: 0.1533, w: 0.0520 },
  kenya: { x: 0.4948, y: 0.1599, w: 0.0473 },
  khalil: { x: 0.4857, y: 0.1483, w: 0.0516 },
  kory: { x: 0.5078, y: 0.2013, w: 0.0473 },
  lexi: { x: 0.5130, y: 0.1759, w: 0.0516 },
  luna: { x: 0.5000, y: 0.1610, w: 0.0510 },
  malik: { x: 0.4935, y: 0.1584, w: 0.0520 },
  marcus: { x: 0.4909, y: 0.1722, w: 0.0520 },
  mateo: { x: 0.4948, y: 0.1650, w: 0.0516 },
  maya: { x: 0.4987, y: 0.1563, w: 0.0516 },
  miles: { x: 0.4980, y: 0.1945, w: 0.0500 },
  monae: { x: 0.4987, y: 0.1628, w: 0.0520 },
  monique: { x: 0.4922, y: 0.1730, w: 0.0516 },
  narrator: { x: 0.4896, y: 0.1751, w: 0.0516 },
  nasir: { x: 0.4922, y: 0.1555, w: 0.0516 },
  nia: { x: 0.5000, y: 0.1759, w: 0.0520 },
  nyx: { x: 0.5065, y: 0.1642, w: 0.0430 },
  phoenix: { x: 0.5000, y: 0.1680, w: 0.0500 },
  priya: { x: 0.5156, y: 0.1635, w: 0.0473 },
  raquel: { x: 0.4896, y: 0.1650, w: 0.0516 },
  raven: { x: 0.4896, y: 0.1519, w: 0.0516 },
  romeo: { x: 0.4948, y: 0.1512, w: 0.0440 },
  roxie: { x: 0.5078, y: 0.1599, w: 0.0516 },
  roxy: { x: 0.4935, y: 0.1541, w: 0.0516 },
  saige: { x: 0.4935, y: 0.1730, w: 0.0440 },
  sasha: { x: 0.5013, y: 0.1635, w: 0.0516 },
  simone: { x: 0.5020, y: 0.1628, w: 0.0490 },
  skylar: { x: 0.4935, y: 0.1773, w: 0.0520 },
  taliyah: { x: 0.5130, y: 0.1773, w: 0.0473 },
  tashia: { x: 0.5182, y: 0.1744, w: 0.0516 },
  tatiana: { x: 0.4948, y: 0.1533, w: 0.0520 },
  tiana: { x: 0.4974, y: 0.1577, w: 0.0516 },
  trey: { x: 0.5039, y: 0.1599, w: 0.0520 },
  valentina: { x: 0.4987, y: 0.1570, w: 0.0473 },
  zari: { x: 0.4961, y: 0.1853, w: 0.0516 },
  zena: { x: 0.5000, y: 0.1526, w: 0.0516 },
  zora: { x: 0.5143, y: 0.2115, w: 0.0473 },
  zuri: { x: 0.5026, y: 0.1650, w: 0.0440 },
  // Unified 3D Family Cast Sprites (fam_3d_*.jpg)
  fam_amiyah: { x: 0.5000, y: 0.2217, w: 0.0560 },
  fam_jada: { x: 0.5091, y: 0.2260, w: 0.0560 },
  fam_john: { x: 0.4987, y: 0.1613, w: 0.0559 },
  fam_josh: { x: 0.4883, y: 0.1897, w: 0.0560 },
  fam_kai: { x: 0.4883, y: 0.2224, w: 0.0560 },
  fam_maya_daughter: { x: 0.4987, y: 0.2100, w: 0.0560 },
  fam_nova: { x: 0.5039, y: 0.2100, w: 0.0560 },
  fam_peter: { x: 0.5143, y: 0.1519, w: 0.0560 },
  fam_praise: { x: 0.5195, y: 0.2028, w: 0.0560 },
  fam_racquel_jr: { x: 0.5156, y: 0.2100, w: 0.0560 },
  fam_sky: { x: 0.5313, y: 0.1933, w: 0.0559 },
  fam_tyler: { x: 0.4909, y: 0.2115, w: 0.0560 },
  fam_zayla: { x: 0.4935, y: 0.1999, w: 0.0560 },
  // Unified 3D Poet's Corner & Comedy Stage Cast (768x1376 char_3d_*.jpg)
  ty_poet: { x: 0.5052, y: 0.1773, w: 0.0480 },
  mary_poet: { x: 0.5078, y: 0.1781, w: 0.0480 },
  dezi_comedian: { x: 0.5050, y: 0.1860, w: 0.0520 },
  letta_comedian: { x: 0.5050, y: 0.1875, w: 0.0520 },
  // Unified 3D Baddies University Cast (768x1376 bu_3d_*.jpg)
  bu_renee: { x: 0.4980, y: 0.1940, w: 0.0500 },
  bu_jazz: { x: 0.5000, y: 0.1740, w: 0.0540 },
  bu_nia: { x: 0.4980, y: 0.1685, w: 0.0490 },
  bu_tasha: { x: 0.4980, y: 0.2145, w: 0.0480 },
  bu_kayla: { x: 0.4990, y: 0.1665, w: 0.0480 },
  bu_monique: { x: 0.4990, y: 0.1740, w: 0.0500 },
  bu_player: { x: 0.4990, y: 0.2440, w: 0.0520 },
};

/**
 * Pixel-verified normalized mouth parting coordinates (in 848x1264 source image space)
 * for stylized 3D semi-chibi sprites (`stylized3d_*.jpg`) so lip-sync locks dead-center on lips/teeth.
 */
const STYLIZED_3D_MOUTH_MAP: Record<string, { x: number; y: number; w: number }> = {
  amara: { x: 0.5060, y: 0.1710, w: 0.0800 },
  carmen: { x: 0.5110, y: 0.1700, w: 0.0680 },
  jayda: { x: 0.4990, y: 0.2260, w: 0.0800 },
  saige: { x: 0.4940, y: 0.1748, w: 0.0560 },
};

const CHARACTER_PRIORS: Record<string, CharacterCalibrationPrior> = {
  carmen: {
    origFaceCenterX: 0.506,
    origEyeY: 0.131,
    origEyeHalfSpanX: 0.037,
    origMouthX: 0.506,
    origMouthY: 0.164,
    origMouthWidth: 0.038,
    origChinY: 0.185,
    origNeckY: 0.21,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.45,
    fallbackSkinRgb: [193, 120, 68],
    fallbackLipRgb: [107, 47, 41],
    maxInteriorHoleY: 0.9,
  },
  jayda: {
    origFaceCenterX: 0.5,
    origEyeY: 0.172,
    origEyeHalfSpanX: 0.038,
    origMouthX: 0.5,
    origMouthY: 0.208,
    origMouthWidth: 0.044,
    origChinY: 0.232,
    origNeckY: 0.245,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [99, 57, 37],
    fallbackLipRgb: [68, 34, 19],
    maxInteriorHoleY: 0.9,
  },
  saige: {
    origFaceCenterX: 0.5,
    origEyeY: 0.156,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.189,
    origMouthWidth: 0.044,
    origChinY: 0.211,
    origNeckY: 0.224,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.54,
    fallbackSkinRgb: [165, 100, 71],
    fallbackLipRgb: [135, 73, 53],
    maxInteriorHoleY: 0.9,
    hasSunglasses: true,
  },
  nyx: {
    origFaceCenterX: 0.532,
    origEyeY: 0.14,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.536,
    origMouthY: 0.176,
    origMouthWidth: 0.042,
    origChinY: 0.199,
    origNeckY: 0.212,
    cropCoreLeftU: 0.3,
    cropCoreRightU: 0.7,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.45,
    fallbackSkinRgb: [232, 159, 124],
    fallbackLipRgb: [225, 147, 107],
    maxInteriorHoleY: 0.9,
  },
  priya: {
    origFaceCenterX: 0.5,
    origEyeY: 0.135,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.174,
    origMouthWidth: 0.048,
    origChinY: 0.199,
    origNeckY: 0.214,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [195, 129, 83],
    fallbackLipRgb: [151, 83, 60],
    protectedOrigBoxes: [[0.2, 0.85, 0.8, 0.98]],
    maxInteriorHoleY: 0.86,
  },
  zena: {
    origFaceCenterX: 0.5,
    origEyeY: 0.129,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.168,
    origMouthWidth: 0.048,
    origChinY: 0.191,
    origNeckY: 0.206,
    cropCoreLeftU: 0.29,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [163, 84, 49],
    fallbackLipRgb: [128, 54, 36],
    protectedOrigBoxes: [[0.32, 0.85, 0.68, 0.98]],
    maxInteriorHoleY: 0.9,
  },
  amara: {
    origFaceCenterX: 0.514,
    origEyeY: 0.142,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.518,
    origMouthY: 0.18,
    origMouthWidth: 0.044,
    origChinY: 0.201,
    origNeckY: 0.216,
    cropCoreLeftU: 0.3,
    cropCoreRightU: 0.7,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.48,
    fallbackSkinRgb: [89, 52, 38],
    fallbackLipRgb: [73, 37, 29],
    protectedOrigBoxes: [[0.22, 0.86, 0.78, 0.98]],
    maxInteriorHoleY: 0.88,
  },
  monique: {
    origFaceCenterX: 0.5,
    origEyeY: 0.135,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.173,
    origMouthWidth: 0.046,
    origChinY: 0.197,
    origNeckY: 0.212,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [133, 77, 52],
    fallbackLipRgb: [116, 59, 41],
    maxInteriorHoleY: 0.89,
  },
  narrator: {
    origFaceCenterX: 0.5,
    origEyeY: 0.156,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.192,
    origMouthWidth: 0.044,
    origChinY: 0.216,
    origNeckY: 0.228,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [182, 113, 73],
    fallbackLipRgb: [172, 102, 64],
    maxInteriorHoleY: 0.9,
  },
  keisha: {
    origFaceCenterX: 0.5,
    origEyeY: 0.146,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.183,
    origMouthWidth: 0.048,
    origChinY: 0.206,
    origNeckY: 0.22,
    cropCoreLeftU: 0.3,
    cropCoreRightU: 0.7,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [139, 79, 54],
    fallbackLipRgb: [116, 61, 46],
    maxInteriorHoleY: 0.9,
  },
  valentina: {
    origFaceCenterX: 0.5,
    origEyeY: 0.127,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.163,
    origMouthWidth: 0.046,
    origChinY: 0.187,
    origNeckY: 0.202,
    cropCoreLeftU: 0.3,
    cropCoreRightU: 0.7,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [218, 153, 83],
    fallbackLipRgb: [186, 113, 74],
    protectedOrigBoxes: [[0.34, 0.85, 0.66, 0.98]],
    maxInteriorHoleY: 0.88,
  },
  diamond: {
    origFaceCenterX: 0.514,
    origEyeY: 0.144,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.518,
    origMouthY: 0.182,
    origMouthWidth: 0.048,
    origChinY: 0.204,
    origNeckY: 0.218,
    cropCoreLeftU: 0.3,
    cropCoreRightU: 0.7,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.48,
    fallbackSkinRgb: [207, 148, 93],
    fallbackLipRgb: [191, 123, 76],
    protectedOrigBoxes: [[0.34, 0.85, 0.66, 0.98]],
    maxInteriorHoleY: 0.88,
  },
  lexi: {
    origFaceCenterX: 0.5,
    origEyeY: 0.128,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.165,
    origMouthWidth: 0.044,
    origChinY: 0.188,
    origNeckY: 0.202,
    cropCoreLeftU: 0.3,
    cropCoreRightU: 0.7,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.48,
    fallbackSkinRgb: [184, 106, 70],
    fallbackLipRgb: [148, 82, 59],
    protectedOrigBoxes: [[0.32, 0.21, 0.68, 0.56]],
    maxInteriorHoleY: 0.9,
  },
  tiana: {
    origFaceCenterX: 0.5,
    origEyeY: 0.113,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.151,
    origMouthWidth: 0.046,
    origChinY: 0.175,
    origNeckY: 0.19,
    cropCoreLeftU: 0.3,
    cropCoreRightU: 0.7,
    cropArmTopV: 0.19,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [97, 55, 39],
    fallbackLipRgb: [73, 38, 27],
    protectedOrigBoxes: [[0.28, 0.86, 0.7, 0.98]],
    maxInteriorHoleY: 0.88,
  },
  zuri: {
    origFaceCenterX: 0.5,
    origEyeY: 0.152,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.189,
    origMouthWidth: 0.044,
    origChinY: 0.213,
    origNeckY: 0.226,
    cropCoreLeftU: 0.3,
    cropCoreRightU: 0.7,
    cropArmTopV: 0.19,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [202, 127, 60],
    fallbackLipRgb: [183, 104, 52],
    protectedOrigBoxes: [
      [0.26, 0.2, 0.74, 0.5],
      [0.32, 0.85, 0.68, 0.98],
    ],
    maxInteriorHoleY: 0.88,
  },
  chanel: {
    origFaceCenterX: 0.5,
    origEyeY: 0.13,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.165,
    origMouthWidth: 0.044,
    origChinY: 0.188,
    origNeckY: 0.202,
    cropCoreLeftU: 0.3,
    cropCoreRightU: 0.7,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [145, 87, 61],
    fallbackLipRgb: [126, 69, 50],
    protectedOrigBoxes: [[0.32, 0.85, 0.68, 0.98]],
    maxInteriorHoleY: 0.9,
    hasGlasses: true,
  },
  brielle: {
    origFaceCenterX: 0.5,
    origEyeY: 0.146,
    origEyeHalfSpanX: 0.038,
    origMouthX: 0.5,
    origMouthY: 0.184,
    origMouthWidth: 0.046,
    origChinY: 0.207,
    origNeckY: 0.222,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.48,
    fallbackSkinRgb: [195, 123, 65],
    fallbackLipRgb: [178, 106, 56],
    maxInteriorHoleY: 0.9,
  },
  roxy: {
    origFaceCenterX: 0.5,
    origEyeY: 0.139,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.176,
    origMouthWidth: 0.046,
    origChinY: 0.2,
    origNeckY: 0.214,
    cropCoreLeftU: 0.3,
    cropCoreRightU: 0.7,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [169, 98, 63],
    fallbackLipRgb: [138, 72, 49],
    maxInteriorHoleY: 0.9,
  },
  roxie: {
    origFaceCenterX: 0.5,
    origEyeY: 0.134,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.171,
    origMouthWidth: 0.046,
    origChinY: 0.195,
    origNeckY: 0.21,
    cropCoreLeftU: 0.3,
    cropCoreRightU: 0.7,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [154, 87, 61],
    fallbackLipRgb: [118, 55, 45],
    maxInteriorHoleY: 0.9,
  },
  // === Unified 2D Illustrated Cast Sprites Calibration Priors ===
  axel: {
    origFaceCenterX: 0.494,
    origEyeY: 0.162,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.494,
    origMouthY: 0.198,
    origMouthWidth: 0.042,
    origChinY: 0.224,
    origNeckY: 0.238,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [174, 122, 91],
    fallbackLipRgb: [132, 82, 66],
    maxInteriorHoleY: 0.9,
  },
  chloe: {
    origFaceCenterX: 0.492,
    origEyeY: 0.122,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.492,
    origMouthY: 0.157,
    origMouthWidth: 0.044,
    origChinY: 0.18,
    origNeckY: 0.195,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [107, 58, 37],
    fallbackLipRgb: [82, 42, 34],
    maxInteriorHoleY: 0.9,
  },
  darius: {
    origFaceCenterX: 0.526,
    origEyeY: 0.122,
    origEyeHalfSpanX: 0.038,
    origMouthX: 0.53,
    origMouthY: 0.162,
    origMouthWidth: 0.048,
    origChinY: 0.188,
    origNeckY: 0.204,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [189, 120, 61],
    fallbackLipRgb: [140, 80, 44],
    protectedOrigBoxes: [[0.28, 0.86, 0.72, 0.98]],
    maxInteriorHoleY: 0.9,
  },
  devonte: {
    origFaceCenterX: 0.494,
    origEyeY: 0.146,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.494,
    origMouthY: 0.181,
    origMouthWidth: 0.044,
    origChinY: 0.209,
    origNeckY: 0.224,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [55, 30, 20],
    fallbackLipRgb: [46, 24, 18],
    maxInteriorHoleY: 0.9,
  },
  gisele: {
    origFaceCenterX: 0.5,
    origEyeY: 0.126,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.161,
    origMouthWidth: 0.048,
    origChinY: 0.185,
    origNeckY: 0.2,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [152, 88, 50],
    fallbackLipRgb: [131, 61, 36],
    protectedOrigBoxes: [[0.28, 0.86, 0.72, 0.98]],
    maxInteriorHoleY: 0.9,
  },
  imani: {
    origFaceCenterX: 0.524,
    origEyeY: 0.125,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.526,
    origMouthY: 0.162,
    origMouthWidth: 0.044,
    origChinY: 0.186,
    origNeckY: 0.2,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [123, 70, 50],
    fallbackLipRgb: [96, 52, 42],
    maxInteriorHoleY: 0.9,
  },
  jaden: {
    origFaceCenterX: 0.494,
    origEyeY: 0.128,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.494,
    origMouthY: 0.163,
    origMouthWidth: 0.042,
    origChinY: 0.187,
    origNeckY: 0.202,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [132, 73, 44],
    fallbackLipRgb: [102, 54, 38],
    maxInteriorHoleY: 0.9,
  },
  julian: {
    origFaceCenterX: 0.486,
    origEyeY: 0.164,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.484,
    origMouthY: 0.199,
    origMouthWidth: 0.044,
    origChinY: 0.218,
    origNeckY: 0.232,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.22,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [167, 102, 50],
    fallbackLipRgb: [126, 70, 42],
    maxInteriorHoleY: 0.9,
  },
  kenya: {
    origFaceCenterX: 0.5,
    origEyeY: 0.148,
    origEyeHalfSpanX: 0.038,
    origMouthX: 0.5,
    origMouthY: 0.187,
    origMouthWidth: 0.05,
    origChinY: 0.211,
    origNeckY: 0.224,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [137, 63, 38],
    fallbackLipRgb: [112, 41, 8],
    protectedOrigBoxes: [[0.28, 0.85, 0.72, 0.98]],
    maxInteriorHoleY: 0.9,
  },
  khalil: {
    origFaceCenterX: 0.5,
    origEyeY: 0.125,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.16,
    origMouthWidth: 0.044,
    origChinY: 0.188,
    origNeckY: 0.204,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [118, 74, 54],
    fallbackLipRgb: [84, 50, 37],
    maxInteriorHoleY: 0.9,
  },
  malik: {
    origFaceCenterX: 0.5,
    origEyeY: 0.122,
    origEyeHalfSpanX: 0.038,
    origMouthX: 0.5,
    origMouthY: 0.159,
    origMouthWidth: 0.046,
    origChinY: 0.188,
    origNeckY: 0.204,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [99, 57, 44],
    fallbackLipRgb: [67, 34, 29],
    maxInteriorHoleY: 0.9,
  },
  marcus: {
    origFaceCenterX: 0.5,
    origEyeY: 0.105,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.142,
    origMouthWidth: 0.046,
    origChinY: 0.168,
    origNeckY: 0.184,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [192, 133, 107],
    fallbackLipRgb: [138, 82, 74],
    maxInteriorHoleY: 0.9,
  },
  mateo: {
    origFaceCenterX: 0.494,
    origEyeY: 0.112,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.494,
    origMouthY: 0.148,
    origMouthWidth: 0.046,
    origChinY: 0.175,
    origNeckY: 0.192,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [131, 81, 42],
    fallbackLipRgb: [104, 58, 36],
    maxInteriorHoleY: 0.9,
  },
  maya: {
    origFaceCenterX: 0.5,
    origEyeY: 0.146,
    origEyeHalfSpanX: 0.038,
    origMouthX: 0.5,
    origMouthY: 0.184,
    origMouthWidth: 0.044,
    origChinY: 0.208,
    origNeckY: 0.222,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [192, 151, 128],
    fallbackLipRgb: [158, 92, 86],
    maxInteriorHoleY: 0.9,
  },
  nasir: {
    origFaceCenterX: 0.488,
    origEyeY: 0.123,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.486,
    origMouthY: 0.16,
    origMouthWidth: 0.044,
    origChinY: 0.186,
    origNeckY: 0.202,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [95, 60, 43],
    fallbackLipRgb: [71, 42, 32],
    maxInteriorHoleY: 0.9,
  },
  raquel: {
    origFaceCenterX: 0.5,
    origEyeY: 0.135,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.172,
    origMouthWidth: 0.048,
    origChinY: 0.196,
    origNeckY: 0.21,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [145, 89, 66],
    fallbackLipRgb: [126, 66, 64],
    maxInteriorHoleY: 0.9,
  },
  raven: {
    origFaceCenterX: 0.5,
    origEyeY: 0.111,
    origEyeHalfSpanX: 0.038,
    origMouthX: 0.5,
    origMouthY: 0.149,
    origMouthWidth: 0.046,
    origChinY: 0.175,
    origNeckY: 0.192,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [143, 120, 110],
    fallbackLipRgb: [118, 72, 66],
    maxInteriorHoleY: 0.9,
    hasGlasses: true,
  },
  romeo: {
    origFaceCenterX: 0.5,
    origEyeY: 0.115,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.151,
    origMouthWidth: 0.048,
    origChinY: 0.178,
    origNeckY: 0.194,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [176, 118, 89],
    fallbackLipRgb: [134, 78, 68],
    maxInteriorHoleY: 0.9,
  },
  sasha: {
    origFaceCenterX: 0.5,
    origEyeY: 0.144,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.181,
    origMouthWidth: 0.048,
    origChinY: 0.205,
    origNeckY: 0.218,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [185, 114, 75],
    fallbackLipRgb: [166, 96, 63],
    protectedOrigBoxes: [[0.28, 0.85, 0.72, 0.98]],
    maxInteriorHoleY: 0.9,
  },
  skylar: {
    origFaceCenterX: 0.52,
    origEyeY: 0.145,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.522,
    origMouthY: 0.182,
    origMouthWidth: 0.044,
    origChinY: 0.206,
    origNeckY: 0.22,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [183, 109, 64],
    fallbackLipRgb: [138, 72, 54],
    maxInteriorHoleY: 0.9,
  },
  tashia: {
    origFaceCenterX: 0.54,
    origEyeY: 0.141,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.542,
    origMouthY: 0.178,
    origMouthWidth: 0.044,
    origChinY: 0.202,
    origNeckY: 0.216,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [160, 102, 69],
    fallbackLipRgb: [126, 68, 60],
    maxInteriorHoleY: 0.9,
  },
  tatiana: {
    origFaceCenterX: 0.5,
    origEyeY: 0.119,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.155,
    origMouthWidth: 0.046,
    origChinY: 0.179,
    origNeckY: 0.194,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [168, 106, 71],
    fallbackLipRgb: [140, 75, 56],
    maxInteriorHoleY: 0.9,
  },
  trey: {
    origFaceCenterX: 0.5,
    origEyeY: 0.123,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.159,
    origMouthWidth: 0.044,
    origChinY: 0.186,
    origNeckY: 0.202,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [194, 134, 60],
    fallbackLipRgb: [142, 86, 52],
    maxInteriorHoleY: 0.9,
  },
  zari: {
    origFaceCenterX: 0.53,
    origEyeY: 0.15,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.536,
    origMouthY: 0.189,
    origMouthWidth: 0.048,
    origChinY: 0.214,
    origNeckY: 0.228,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.19,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [220, 149, 79],
    fallbackLipRgb: [178, 114, 61],
    maxInteriorHoleY: 0.9,
  },
  camille: {
    origFaceCenterX: 0.5,
    origEyeY: 0.175,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.21,
    origMouthWidth: 0.042,
    origChinY: 0.233,
    origNeckY: 0.246,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.19,
    cropArmBottomV: 0.55,
    fallbackSkinRgb: [124, 73, 38],
    fallbackLipRgb: [105, 57, 27],
    maxInteriorHoleY: 0.9,
  },
  kory: {
    origFaceCenterX: 0.5,
    origEyeY: 0.142,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.178,
    origMouthWidth: 0.044,
    origChinY: 0.202,
    origNeckY: 0.216,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.22,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [121, 76, 54],
    fallbackLipRgb: [102, 58, 41],
    protectedOrigBoxes: [[0.28, 0.85, 0.72, 0.98]],
    maxInteriorHoleY: 0.9,
  },
  monae: {
    origFaceCenterX: 0.5,
    origEyeY: 0.142,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.178,
    origMouthWidth: 0.048,
    origChinY: 0.202,
    origNeckY: 0.216,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [135, 65, 45],
    fallbackLipRgb: [104, 43, 34],
    protectedOrigBoxes: [[0.28, 0.85, 0.72, 0.98]],
    maxInteriorHoleY: 0.9,
  },
  zora: {
    origFaceCenterX: 0.5,
    origEyeY: 0.138,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.175,
    origMouthWidth: 0.048,
    origChinY: 0.2,
    origNeckY: 0.215,
    cropCoreLeftU: 0.27,
    cropCoreRightU: 0.73,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [171, 98, 64],
    fallbackLipRgb: [141, 78, 58],
    maxInteriorHoleY: 0.9,
  },
  taliyah: {
    origFaceCenterX: 0.5,
    origEyeY: 0.153,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.189,
    origMouthWidth: 0.044,
    origChinY: 0.213,
    origNeckY: 0.226,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.23,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [176, 99, 55],
    fallbackLipRgb: [148, 78, 47],
    maxInteriorHoleY: 0.9,
  },
  celeste: {
    origFaceCenterX: 0.5,
    origEyeY: 0.144,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.5,
    origMouthY: 0.178,
    origMouthWidth: 0.044,
    origChinY: 0.201,
    origNeckY: 0.216,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [144, 88, 62],
    fallbackLipRgb: [117, 61, 46],
    maxInteriorHoleY: 0.9,
    hasGlasses: true,
  },
  devon: {
    origFaceCenterX: 0.625,
    origEyeY: 0.123,
    origEyeHalfSpanX: 0.098,
    origMouthX: 0.63,
    origMouthY: 0.166,
    origMouthWidth: 0.105,
    origChinY: 0.192,
    origNeckY: 0.21,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [157, 81, 50],
    fallbackLipRgb: [120, 62, 54],
    disableFaceOverlays: true,
  },
  nia: {
    origFaceCenterX: 0.542,
    origEyeY: 0.163,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.546,
    origMouthY: 0.199,
    origMouthWidth: 0.042,
    origChinY: 0.222,
    origNeckY: 0.235,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.22,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [156, 91, 62],
    fallbackLipRgb: [138, 68, 70],
    maxInteriorHoleY: 0.9,
  },
  jordan: {
    origFaceCenterX: 0.665,
    origEyeY: 0.106,
    origEyeHalfSpanX: 0.095,
    origMouthX: 0.675,
    origMouthY: 0.145,
    origMouthWidth: 0.105,
    origChinY: 0.172,
    origNeckY: 0.194,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [168, 95, 61],
    fallbackLipRgb: [140, 70, 72],
    disableFaceOverlays: true,
  },
  cayla: {
    origFaceCenterX: 0.501,
    origEyeY: 0.168,
    origEyeHalfSpanX: 0.044,
    origMouthX: 0.5015,
    origMouthY: 0.2045,
    origMouthWidth: 0.052,
    origChinY: 0.228,
    origNeckY: 0.242,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.23,
    cropArmBottomV: 0.58,
    fallbackSkinRgb: [166, 97, 65],
    fallbackLipRgb: [142, 72, 74],
    disableFaceOverlays: true,
  },
  miles: {
    origFaceCenterX: 0.455,
    origEyeY: 0.1,
    origEyeHalfSpanX: 0.1,
    origMouthX: 0.455,
    origMouthY: 0.142,
    origMouthWidth: 0.105,
    origChinY: 0.166,
    origNeckY: 0.188,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [165, 90, 57],
    fallbackLipRgb: [122, 66, 58],
    disableFaceOverlays: true,
  },
  simone: {
    origFaceCenterX: 0.526,
    origEyeY: 0.141,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.526,
    origMouthY: 0.178,
    origMouthWidth: 0.044,
    origChinY: 0.202,
    origNeckY: 0.216,
    cropCoreLeftU: 0.28,
    cropCoreRightU: 0.72,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [162, 94, 61],
    fallbackLipRgb: [142, 72, 74],
    maxInteriorHoleY: 0.9,
  },
  phoenix: {
    origFaceCenterX: 0.503,
    origEyeY: 0.142,
    origEyeHalfSpanX: 0.044,
    origMouthX: 0.503,
    origMouthY: 0.1765,
    origMouthWidth: 0.052,
    origChinY: 0.201,
    origNeckY: 0.220,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.22,
    cropArmBottomV: 0.56,
    fallbackSkinRgb: [215, 152, 134],
    fallbackLipRgb: [164, 92, 94],
    disableFaceOverlays: true,
  },
  // === Official Poets (Ty & Mary — 8 Full-Body Studio Renders) ===
  ty_poet: {
    origFaceCenterX: 0.396,
    origEyeY: 0.127,
    origRightEyeY: 0.124,
    origLeftEyeY: 0.13,
    origEyeHalfSpanX: 0.044,
    origMouthX: 0.406,
    origMouthY: 0.169,
    origMouthWidth: 0.068,
    origChinY: 0.189,
    origNeckY: 0.205,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.52,
    fallbackSkinRgb: [164, 102, 72],
    fallbackLipRgb: [138, 72, 68],
    maxInteriorHoleY: 0.9,
  },
  ty_poet_mic: {
    origFaceCenterX: 0.458,
    origEyeY: 0.148,
    origRightEyeY: 0.146,
    origLeftEyeY: 0.15,
    origEyeHalfSpanX: 0.036,
    origMouthX: 0.464,
    origMouthY: 0.195,
    origMouthWidth: 0.056,
    origChinY: 0.222,
    origNeckY: 0.236,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.22,
    cropArmBottomV: 0.54,
    fallbackSkinRgb: [162, 100, 70],
    fallbackLipRgb: [136, 70, 66],
    protectedOrigBoxes: [[0.81, 0.21, 0.96, 0.39]],
    maxInteriorHoleY: 0.9,
  },
  ty_poet_white: {
    origFaceCenterX: 0.4,
    origEyeY: 0.139,
    origRightEyeY: 0.136,
    origLeftEyeY: 0.141,
    origEyeHalfSpanX: 0.045,
    origMouthX: 0.415,
    origMouthY: 0.178,
    origMouthWidth: 0.088,
    origChinY: 0.202,
    origNeckY: 0.216,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.52,
    fallbackSkinRgb: [164, 102, 72],
    fallbackLipRgb: [138, 74, 70],
    protectedOrigBoxes: [[0.08, 0.22, 0.72, 0.41]],
    maxInteriorHoleY: 0.9,
  },
  ty_poet_maroon: {
    origFaceCenterX: 0.429,
    origEyeY: 0.147,
    origRightEyeY: 0.145,
    origLeftEyeY: 0.148,
    origEyeHalfSpanX: 0.045,
    origMouthX: 0.436,
    origMouthY: 0.189,
    origMouthWidth: 0.072,
    origChinY: 0.209,
    origNeckY: 0.222,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.5,
    fallbackSkinRgb: [162, 100, 70],
    fallbackLipRgb: [136, 72, 68],
    maxInteriorHoleY: 0.9,
  },
  mary_poet: {
    origFaceCenterX: 0.612,
    origEyeY: 0.143,
    origEyeHalfSpanX: 0.048,
    origMouthX: 0.612,
    origMouthY: 0.186,
    origMouthWidth: 0.068,
    origChinY: 0.21,
    origNeckY: 0.224,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.52,
    fallbackSkinRgb: [170, 110, 78],
    fallbackLipRgb: [148, 78, 74],
    maxInteriorHoleY: 0.9,
  },
  mary_poet_robe: {
    origFaceCenterX: 0.602,
    origEyeY: 0.149,
    origEyeHalfSpanX: 0.048,
    origMouthX: 0.602,
    origMouthY: 0.192,
    origMouthWidth: 0.072,
    origChinY: 0.218,
    origNeckY: 0.232,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.54,
    fallbackSkinRgb: [170, 110, 78],
    fallbackLipRgb: [146, 78, 74],
    protectedOrigBoxes: [
      [0.56, 0.3, 0.78, 0.41],
      [0.24, 0.23, 0.88, 0.87],
    ],
    maxInteriorHoleY: 0.9,
  },
  mary_poet_journal: {
    origFaceCenterX: 0.575,
    origEyeY: 0.143,
    origEyeHalfSpanX: 0.05,
    origMouthX: 0.578,
    origMouthY: 0.185,
    origMouthWidth: 0.078,
    origChinY: 0.209,
    origNeckY: 0.222,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.52,
    fallbackSkinRgb: [168, 108, 76],
    fallbackLipRgb: [144, 76, 72],
    protectedOrigBoxes: [[0.24, 0.24, 0.89, 0.63]],
    maxInteriorHoleY: 0.9,
  },
  mary_poet_noir: {
    origFaceCenterX: 0.595,
    origEyeY: 0.143,
    origEyeHalfSpanX: 0.047,
    origMouthX: 0.608,
    origMouthY: 0.186,
    origMouthWidth: 0.074,
    origChinY: 0.21,
    origNeckY: 0.224,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.52,
    fallbackSkinRgb: [170, 110, 78],
    fallbackLipRgb: [148, 78, 74],
    maxInteriorHoleY: 0.9,
  },
  // === Official Comedians (Dezi & Letta — Upgraded Native Transparent Cutouts) ===
  dezi_comedian: {
    origFaceCenterX: 0.48,
    origEyeY: 0.119,
    origRightEyeY: 0.114,
    origLeftEyeY: 0.123,
    origEyeHalfSpanX: 0.032,
    origMouthX: 0.488,
    origMouthY: 0.165,
    origMouthWidth: 0.044,
    origChinY: 0.19,
    origNeckY: 0.205,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.52,
    fallbackSkinRgb: [129, 81, 57],
    fallbackLipRgb: [96, 43, 33],
    maxInteriorHoleY: 0.9,
  },
  dezi_olive_casual: {
    origFaceCenterX: 0.478,
    origEyeY: 0.119,
    origRightEyeY: 0.114,
    origLeftEyeY: 0.123,
    origEyeHalfSpanX: 0.032,
    origMouthX: 0.488,
    origMouthY: 0.165,
    origMouthWidth: 0.044,
    origChinY: 0.19,
    origNeckY: 0.205,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.52,
    fallbackSkinRgb: [165, 110, 76],
    fallbackLipRgb: [113, 52, 39],
    maxInteriorHoleY: 0.9,
  },
  dezi_blue_dress_roast: {
    origFaceCenterX: 0.482,
    origEyeY: 0.119,
    origRightEyeY: 0.114,
    origLeftEyeY: 0.123,
    origEyeHalfSpanX: 0.032,
    origMouthX: 0.488,
    origMouthY: 0.165,
    origMouthWidth: 0.044,
    origChinY: 0.19,
    origNeckY: 0.205,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.52,
    fallbackSkinRgb: [132, 83, 60],
    fallbackLipRgb: [106, 52, 41],
    maxInteriorHoleY: 0.9,
  },
  dezi_white_crop: {
    origFaceCenterX: 0.48,
    origEyeY: 0.119,
    origRightEyeY: 0.114,
    origLeftEyeY: 0.123,
    origEyeHalfSpanX: 0.032,
    origMouthX: 0.488,
    origMouthY: 0.165,
    origMouthWidth: 0.044,
    origChinY: 0.19,
    origNeckY: 0.205,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.2,
    cropArmBottomV: 0.52,
    fallbackSkinRgb: [129, 81, 57],
    fallbackLipRgb: [96, 43, 33],
    maxInteriorHoleY: 0.9,
  },
  letta_comedian: {
    origFaceCenterX: 0.478,
    origEyeY: 0.119,
    origRightEyeY: 0.114,
    origLeftEyeY: 0.123,
    origEyeHalfSpanX: 0.032,
    origMouthX: 0.486,
    origMouthY: 0.165,
    origMouthWidth: 0.044,
    origChinY: 0.19,
    origNeckY: 0.205,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.54,
    fallbackSkinRgb: [205, 145, 108],
    fallbackLipRgb: [140, 75, 60],
    maxInteriorHoleY: 0.9,
  },
  letta_burgundy_point: {
    origFaceCenterX: 0.48,
    origEyeY: 0.119,
    origRightEyeY: 0.114,
    origLeftEyeY: 0.123,
    origEyeHalfSpanX: 0.032,
    origMouthX: 0.486,
    origMouthY: 0.166,
    origMouthWidth: 0.05,
    origChinY: 0.191,
    origNeckY: 0.206,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.52,
    fallbackSkinRgb: [200, 141, 103],
    fallbackLipRgb: [142, 78, 64],
    maxInteriorHoleY: 0.9,
  },
  letta_beige_blazer: {
    origFaceCenterX: 0.48,
    origEyeY: 0.119,
    origRightEyeY: 0.114,
    origLeftEyeY: 0.123,
    origEyeHalfSpanX: 0.032,
    origMouthX: 0.486,
    origMouthY: 0.166,
    origMouthWidth: 0.05,
    origChinY: 0.191,
    origNeckY: 0.206,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.54,
    fallbackSkinRgb: [200, 141, 103],
    fallbackLipRgb: [142, 78, 64],
    maxInteriorHoleY: 0.9,
  },
  letta_emerald_mic: {
    origFaceCenterX: 0.48,
    origEyeY: 0.119,
    origRightEyeY: 0.114,
    origLeftEyeY: 0.123,
    origEyeHalfSpanX: 0.032,
    origMouthX: 0.488,
    origMouthY: 0.165,
    origMouthWidth: 0.046,
    origChinY: 0.19,
    origNeckY: 0.205,
    cropCoreLeftU: 0.26,
    cropCoreRightU: 0.74,
    cropArmTopV: 0.21,
    cropArmBottomV: 0.54,
    fallbackSkinRgb: [200, 142, 104],
    fallbackLipRgb: [151, 103, 88],
    maxInteriorHoleY: 0.9,
  },
};

const rigCache = new Map<string, Promise<RiggedCharacterAsset>>();
const styledPortraitCache = new Map<string, Promise<string>>();
const headshotPortraitCache = new Map<string, Promise<string>>();
const transparentCutoutCache = new Map<string, Promise<string>>();

let spriteCachePurgeExecuted = false;

/**
 * Clears and invalidates all in-memory, localStorage, CacheStorage, and IndexedDB sprite caches
 * whenever CHARACTER_RIG_PIPELINE_VERSION changes (or when forced), without touching user saves
 * or custom camera uploads.
 */
export function purgeAllSpriteCaches(force = false): void {
  if (typeof window === 'undefined') return;
  try {
    const storedVersion = window.localStorage?.getItem(SPRITE_CACHE_VERSION_STORAGE_KEY);
    if (!force && (spriteCachePurgeExecuted || storedVersion === CHARACTER_RIG_PIPELINE_VERSION)) {
      spriteCachePurgeExecuted = true;
      return;
    }
    spriteCachePurgeExecuted = true;

    rigCache.clear();
    styledPortraitCache.clear();
    headshotPortraitCache.clear();
    transparentCutoutCache.clear();

    if (window.localStorage) {
      const staleKeyPatterns = [
        'b2b_sprite_',
        'bgm_sprite_',
        'b2b_cutout_',
        'bgm_portrait_cache_',
        'b2b_rig_cache_',
      ];
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (!k) continue;
        const lower = k.toLowerCase();
        if (staleKeyPatterns.some((prefix) => lower.startsWith(prefix))) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
      window.localStorage.setItem(
        SPRITE_CACHE_VERSION_STORAGE_KEY,
        CHARACTER_RIG_PIPELINE_VERSION
      );
    }

    if (typeof window.caches !== 'undefined' && typeof window.caches.keys === 'function') {
      window.caches
        .keys()
        .then((names) => {
          names.forEach((name) => {
            if (/sprite|portrait|character|cutout/i.test(name)) {
              window.caches.delete(name).catch(() => {});
            }
          });
        })
        .catch(() => {});
    }

    if (typeof window.indexedDB !== 'undefined' && typeof window.indexedDB.deleteDatabase === 'function') {
      const legacySpriteDbs = ['b2b_sprite_cache', 'bgm_sprite_cache', 'character_sprite_cache'];
      legacySpriteDbs.forEach((dbName) => {
        try {
          window.indexedDB.deleteDatabase(dbName);
        } catch {
          // ignore unavailable IDB
        }
      });
    }
  } catch {
    // ignore storage access issues in restricted iframes
  }
}

purgeAllSpriteCaches(false);

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function isCrossOriginUrl(src: string): boolean {
  if (!src) return false;
  if (src.startsWith('/') || src.startsWith('./') || src.startsWith('../')) return false;
  if (src.startsWith('data:') || src.startsWith('blob:')) return false;
  if (typeof window === 'undefined' || !window.location?.origin) return false;
  try {
    const parsed = new URL(src, window.location.href);
    return parsed.origin !== window.location.origin;
  } catch {
    return false;
  }
}

function loadImageDirect(src: string, useCors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) {
      img.crossOrigin = 'anonymous';
    }
    img.decoding = 'async';
    img.onload = () => {
      if ((img.naturalWidth || img.width) <= 0 || (img.naturalHeight || img.height) <= 0) {
        reject(new Error(`Image loaded with 0 dimensions: ${src}`));
        return;
      }
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const normalized = normalizeLocalImagePath(src);
  const crossOrigin = isCrossOriginUrl(normalized);

  // Load local bundled character sprites directly via HTMLImageElement with zero fetch() API calls.
  try {
    return await loadImageDirect(normalized, crossOrigin);
  } catch {
    if (!normalized.startsWith('data:') && !normalized.startsWith('blob:')) {
      const sep = normalized.includes('?') ? '&' : '?';
      return await loadImageDirect(`${normalized}${sep}r=1`, false);
    }
    throw new Error(`Failed to decode character sprite: ${normalized}`);
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [236, 72, 153];
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Generates & caches a crisp, centered circular-ready headshot portrait cropped directly from the
 * character's actual full-body sprite artwork (face, hair crown, and upper shoulders cleanly framed
 * inside a square canvas so `object-fit: cover; object-position: top center` always shows their face).
 */
export function getCharacterHeadshotUrl(
  characterId: CharacterId,
  imageUrl: string
): Promise<string> {
  const normalizedUrl = normalizeLocalImagePath(imageUrl);
  if (!normalizedUrl || normalizedUrl.startsWith('data:image/svg')) {
    return Promise.resolve(normalizedUrl);
  }
  const cacheKey = `${CHARACTER_RIG_PIPELINE_VERSION}::${String(characterId || '').toLowerCase()}::${normalizedUrl}`;
  const existing = headshotPortraitCache.get(cacheKey);
  if (existing) {
    return existing;
  }
  if (headshotPortraitCache.size >= 80) {
    const oldest = headshotPortraitCache.keys().next().value;
    if (oldest) headshotPortraitCache.delete(oldest);
  }

  const task = (async () => {
    const rig = await getRiggedCharacterAsset(characterId, normalizedUrl, null, null);
    if (
      !rig ||
      rig.width <= 0 ||
      rig.height <= 0 ||
      rig.bodyCoreCanvas.width <= 0 ||
      rig.bodyCoreCanvas.height <= 0 ||
      rig.headCanvas.width <= 0 ||
      rig.headCanvas.height <= 0
    ) {
      return normalizedUrl;
    }

    const outSize = 224;
    const c = createCanvas(outSize, outSize);
    const ctx = c.getContext('2d');
    if (!ctx) {
      c.width = 0;
      c.height = 0;
      return normalizedUrl;
    }

    ctx.clearRect(0, 0, outSize, outSize);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Crop cleanly from the defringed transparent rig around head & upper shoulders with generous headroom
    const bustBottomY = Math.min(
      rig.height,
      Math.max(
        rig.joints.neckY * 1.95,
        Math.max(rig.joints.leftShoulderY, rig.joints.rightShoulderY) * 1.45,
        rig.height * 0.36
      )
    );
    const cropH = Math.max(48, Math.min(rig.height, Math.round(bustBottomY)));
    const cropW = Math.max(48, Math.min(rig.width, Math.round(cropH * 1.04)));
    const rawSx = Math.round(rig.face.centerX - cropW * 0.5);
    const sx = Math.max(0, Math.min(rig.width - cropW, rawSx));

    const padTop = Math.round(outSize * 0.04);
    const availH = outSize - padTop;
    const scale = Math.min(outSize / cropW, availH / cropH);
    const drawW = cropW * scale;
    const drawH = cropH * scale;
    const dx = (outSize - drawW) * 0.5;
    const dy = padTop;

    ctx.drawImage(rig.bodyCoreCanvas, sx, 0, cropW, cropH, dx, dy, drawW, drawH);
    ctx.drawImage(rig.headCanvas, sx, 0, cropW, cropH, dx, dy, drawW, drawH);

    const dataUrl = c.toDataURL('image/png');
    c.width = 0;
    c.height = 0;
    return dataUrl;
  })().catch(() => {
    headshotPortraitCache.delete(cacheKey);
    return normalizedUrl;
  });

  headshotPortraitCache.set(cacheKey, task);
  return task;
}

/**
 * Generates & caches a bust-up character portrait reflecting the character's
 * active Season Theme, Scene Outfit Swap (bonnet, shades, gown, clubwear, or hoops-off),
 * cleanly composited over a soft studio gradient backdrop.
 */
export function getStyledCharacterPortraitUrl(
  characterId: CharacterId,
  imageUrl: string,
  wardrobeSpec?: WardrobeVisualSpec | null
): Promise<string> {
  if (!wardrobeSpec || !imageUrl || imageUrl.startsWith('data:image/svg')) {
    return Promise.resolve(imageUrl);
  }
  const cacheKey = `${CHARACTER_RIG_PIPELINE_VERSION}::${characterId}::${imageUrl}::${wardrobeSpec.cacheKey}`;
  const existing = styledPortraitCache.get(cacheKey);
  if (existing) {
    return existing;
  }
  if (styledPortraitCache.size >= 48) {
    const oldest = styledPortraitCache.keys().next().value;
    if (oldest) styledPortraitCache.delete(oldest);
  }

  const task = (async () => {
    const rig = await getRiggedCharacterAsset(characterId, imageUrl, null, wardrobeSpec);
    if (
      !rig ||
      rig.width <= 0 ||
      rig.height <= 0 ||
      rig.bodyCoreCanvas.width <= 0 ||
      rig.bodyCoreCanvas.height <= 0 ||
      rig.headCanvas.width <= 0 ||
      rig.headCanvas.height <= 0
    ) {
      return imageUrl;
    }
    const outW = 220;
    const outH = 260;
    const c = createCanvas(outW, outH);
    const pctx = c.getContext('2d');
    if (!pctx) return imageUrl;

    const grad = pctx.createLinearGradient(0, 0, outW, outH);
    grad.addColorStop(0, '#161124');
    grad.addColorStop(0.55, '#120d1e');
    grad.addColorStop(1, '#0b0814');
    pctx.fillStyle = grad;
    pctx.fillRect(0, 0, outW, outH);

    // Crop from crown down to upper waist/chest so outfit, necklace, bonnet, shades, & earring state are all clear
    const bustBottomY = Math.min(rig.height, Math.max(rig.joints.hipY * 0.94, rig.joints.neckY * 2.15));
    const bustHeight = Math.min(rig.height, Math.max(1, Math.min(rig.height, Math.max(40, bustBottomY))));
    const scale = Math.min((outW * 0.94) / Math.max(1, rig.width), (outH * 0.97) / bustHeight);
    const drawW = rig.width * scale;
    const drawH = bustHeight * scale;
    const dx = outW * 0.5 - rig.face.centerX * scale;
    const clampedDx = Math.max(outW - drawW - 6, Math.min(6, dx));
    const dy = outH - drawH;

    pctx.drawImage(
      rig.bodyCoreCanvas,
      0,
      0,
      rig.width,
      bustHeight,
      clampedDx,
      dy,
      drawW,
      drawH
    );
    pctx.drawImage(
      rig.headCanvas,
      0,
      0,
      rig.width,
      bustHeight,
      clampedDx,
      dy,
      drawW,
      drawH
    );

    const url = c.toDataURL('image/webp', 0.88);
    c.width = 0;
    c.height = 0;
    return url;
  })().catch(() => imageUrl);

  styledPortraitCache.set(cacheKey, task);
  return task;
}

/**
 * Generates & caches a crisp transparent-background PNG character cutout (zero white/gray studio box)
 * directly from the defringed rigged character canvas, for use inside Group Video / FaceTime and Dual Call tiles.
 */
export function getTransparentCharacterCutoutUrl(
  characterId: CharacterId,
  imageUrl: string,
  wardrobeSpec?: WardrobeVisualSpec | null,
  cropMode: 'bust' | 'full' = 'bust'
): Promise<string> {
  const normalizedUrl = normalizeLocalImagePath(imageUrl);
  if (!normalizedUrl || normalizedUrl.startsWith('data:image/svg')) {
    return Promise.resolve(normalizedUrl);
  }
  const styleKey = wardrobeSpec?.cacheKey || 'default';
  const cacheKey = `${CHARACTER_RIG_PIPELINE_VERSION}::${cropMode}::${String(characterId || '').toLowerCase()}::${normalizedUrl}::${styleKey}`;
  const existing = transparentCutoutCache.get(cacheKey);
  if (existing) {
    return existing;
  }
  if (transparentCutoutCache.size >= 64) {
    const oldest = transparentCutoutCache.keys().next().value;
    if (oldest) transparentCutoutCache.delete(oldest);
  }

  const task = (async () => {
    const rig = await getRiggedCharacterAsset(characterId, normalizedUrl, null, wardrobeSpec || null);
    if (
      !rig ||
      rig.width <= 0 ||
      rig.height <= 0 ||
      rig.bodyCoreCanvas.width <= 0 ||
      rig.bodyCoreCanvas.height <= 0 ||
      rig.headCanvas.width <= 0 ||
      rig.headCanvas.height <= 0
    ) {
      return normalizedUrl;
    }

    const srcH =
      cropMode === 'bust'
        ? Math.min(
            rig.height,
            Math.max(48, Math.round(Math.max(rig.joints.hipY * 1.04, rig.joints.neckY * 2.45)))
          )
        : rig.height;
    const outW = cropMode === 'bust' ? 320 : Math.min(512, Math.max(220, rig.width));
    const outH = cropMode === 'bust' ? 380 : Math.round((outW / Math.max(1, rig.width)) * srcH);

    const c = createCanvas(outW, outH);
    const pctx = c.getContext('2d');
    if (!pctx) return normalizedUrl;

    pctx.clearRect(0, 0, outW, outH);
    pctx.imageSmoothingEnabled = true;
    pctx.imageSmoothingQuality = 'high';

    const scale = Math.min((outW * 0.96) / Math.max(1, rig.width), (outH * 0.96) / Math.max(1, srcH));
    const drawW = rig.width * scale;
    const drawH = srcH * scale;
    const rawDx = outW * 0.5 - rig.face.centerX * scale;
    const dx = Math.max(outW - drawW - 4, Math.min(4, rawDx));
    const dy = outH - drawH;

    pctx.drawImage(rig.bodyCoreCanvas, 0, 0, rig.width, srcH, dx, dy, drawW, drawH);
    pctx.drawImage(rig.headCanvas, 0, 0, rig.width, srcH, dx, dy, drawW, drawH);

    const url = c.toDataURL('image/png');
    c.width = 0;
    c.height = 0;
    return url;
  })().catch(() => {
    transparentCutoutCache.delete(cacheKey);
    return normalizedUrl;
  });

  transparentCutoutCache.set(cacheKey, task);
  return task;
}

/**
 * Extracts a clean, grounded 2D illustrated Episode-style character asset from its studio sprite,
 * removes exterior studio backdrop + enclosed arm/leg backdrop gaps with row-adaptive matting
 * and spill decontamination, applies Seasonal & Scene Wardrobe Styling, and splits into articulated layers.
 */
export function getRiggedCharacterAsset(
  characterId: CharacterId,
  imageUrl: string,
  outfitTintHex: string | null = null,
  wardrobeSpec: WardrobeVisualSpec | null = null
): Promise<RiggedCharacterAsset> {
  const normalizedUrl = normalizeLocalImagePath(imageUrl);
  const styleKey = wardrobeSpec?.cacheKey || outfitTintHex || 'default';
  const cacheKey = `${CHARACTER_RIG_PIPELINE_VERSION}::${characterId}::${normalizedUrl}::${styleKey}`;
  const existing = rigCache.get(cacheKey);
  if (existing) {
    // Refresh LRU order
    rigCache.delete(cacheKey);
    rigCache.set(cacheKey, existing);
    return existing;
  }

  const maxCachedRigs =
    typeof window !== 'undefined' && window.innerWidth <= 768 ? 12 : 24;
  if (rigCache.size >= maxCachedRigs) {
    const oldestKey = rigCache.keys().next().value;
    if (oldestKey) {
      // Only remove the Map reference; never zero canvas dimensions in-place while live React components may reference the asset.
      rigCache.delete(oldestKey);
    }
  }

  const task = buildRiggedAsset(characterId, normalizedUrl, outfitTintHex, wardrobeSpec).catch(
    async (err) => {
      // Recover cleanly from transient canvas memory pressure by trimming older cached rigs and retrying once
      if (rigCache.size > 2) {
        let evicted = 0;
        for (const key of Array.from(rigCache.keys())) {
          if (key === cacheKey) continue;
          rigCache.delete(key);
          evicted++;
          if (evicted >= 6) break;
        }
        try {
          return await buildRiggedAsset(characterId, normalizedUrl, outfitTintHex, wardrobeSpec);
        } catch {
          rigCache.delete(cacheKey);
          throw err;
        }
      }
      rigCache.delete(cacheKey);
      throw err;
    }
  );
  rigCache.set(cacheKey, task);
  return task;
}

/**
 * Evicts cached character rigs so live Mouth Tuner coordinate changes immediately rebuild
 * with the newly saved mouth position across all mounted character sprites.
 */
export function clearCharacterRigCache(characterId?: string): void {
  if (!characterId) {
    rigCache.clear();
    styledPortraitCache.clear();
    headshotPortraitCache.clear();
    transparentCutoutCache.clear();
    return;
  }
  const norm = normalizeMouthCalibrationKey(characterId);
  const pruneMap = (map: Map<string, unknown>) => {
    for (const key of Array.from(map.keys())) {
      const parts = key.split('::');
      const keyChar = normalizeMouthCalibrationKey(parts[1] || parts[0] || '');
      if (keyChar === norm || key.toLowerCase().includes(norm)) {
        map.delete(key);
      }
    }
  };
  let removed = 0;
  for (const key of Array.from(rigCache.keys())) {
    const parts = key.split('::');
    const keyChar = normalizeMouthCalibrationKey(parts[1] || parts[0] || '');
    if (keyChar === norm || key.toLowerCase().includes(norm)) {
      rigCache.delete(key);
      removed++;
    }
  }
  pruneMap(styledPortraitCache);
  pruneMap(headshotPortraitCache);
  pruneMap(transparentCutoutCache);
  if (removed === 0) {
    rigCache.clear();
  }
}

/**
 * Computes the exact 50% horizontal X-axis midpoint of a character's face/head bounding box
 * directly on the final post-enhancer rig pixels.
 * Uses the median per-row (left + right) / 2 of the central facial skin bounding box
 * (ignoring detached side-swept hair, bangs, or raised hands), falling back cleanly
 * to the upper head silhouette midpoint if skin is obscured (e.g. heavy sunglasses/shadow).
 */
function computeSymmetricFaceCenterX(
  fullData: Uint8ClampedArray,
  cropW: number,
  cropH: number,
  eyeApproxY: number,
  mouthApproxY: number
): number {
  if (cropW < 16 || cropH < 32) return cropW * 0.5;

  const medianOf = (values: number[]): number => {
    if (values.length === 0) return cropW * 0.5;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1
      ? sorted[mid]
      : (sorted[mid - 1] + sorted[mid]) * 0.5;
  };

  // Step 1: Upper head silhouette bounding box midpoint (robust outer anchor)
  const headY0 = Math.max(2, Math.floor(cropH * 0.03));
  const headY1 = Math.min(cropH - 2, Math.ceil(mouthApproxY + cropH * 0.03));
  const headMids: number[] = [];
  const headHalfWidths: number[] = [];

  for (let y = headY0; y <= headY1; y++) {
    let rowLeft = -1;
    let rowRight = -1;
    const rowOff = y * cropW * 4;
    for (let x = 0; x < cropW; x++) {
      if (fullData[rowOff + x * 4 + 3] > 150) {
        if (rowLeft === -1) rowLeft = x;
        rowRight = x;
      }
    }
    if (rowLeft >= 0 && rowRight - rowLeft >= cropW * 0.08) {
      headMids.push((rowLeft + rowRight) * 0.5);
      headHalfWidths.push((rowRight - rowLeft) * 0.5);
    }
  }

  const headCenterX = headMids.length >= 4 ? medianOf(headMids) : cropW * 0.5;
  const headHalfW =
    headHalfWidths.length >= 4
      ? Math.max(cropW * 0.1, Math.min(cropW * 0.42, medianOf(headHalfWidths)))
      : cropW * 0.24;

  // Step 2: Facial skin bounding box strictly between eye line and chin (eliminates side-swept hair bias!)
  const faceY0 = Math.max(2, Math.floor(eyeApproxY - cropH * 0.008));
  const faceY1 = Math.min(cropH - 2, Math.ceil(mouthApproxY + cropH * 0.022));
  const scanX0 = Math.max(0, Math.floor(headCenterX - headHalfW * 0.84));
  const scanX1 = Math.min(cropW - 1, Math.ceil(headCenterX + headHalfW * 0.84));
  const skinRowMids: number[] = [];

  const isFaceSkinPixel = (p: number): boolean => {
    if (fullData[p + 3] < 200) return false;
    const r = fullData[p];
    const g = fullData[p + 1];
    const b = fullData[p + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum < 34 || lum > 242) return false;
    return r >= g - 6 && r >= b + 4 && r - b <= 142;
  };

  for (let y = faceY0; y <= faceY1; y++) {
    // Find the longest contiguous skin span on this row (tolerating <= 4px nose-shadow/beard/glasses gaps)
    let bestStart = -1;
    let bestEnd = -1;
    let curStart = -1;
    let curEnd = -1;
    let gap = 0;

    for (let x = scanX0; x <= scanX1; x++) {
      const p = (y * cropW + x) * 4;
      if (isFaceSkinPixel(p)) {
        if (curStart === -1) curStart = x;
        curEnd = x;
        gap = 0;
      } else if (curStart !== -1) {
        gap++;
        if (gap > 4) {
          if (curEnd - curStart > bestEnd - bestStart) {
            bestStart = curStart;
            bestEnd = curEnd;
          }
          curStart = -1;
          curEnd = -1;
          gap = 0;
        }
      }
    }
    if (curStart !== -1 && curEnd - curStart > bestEnd - bestStart) {
      bestStart = curStart;
      bestEnd = curEnd;
    }

    const spanW = bestEnd - bestStart;
    if (bestStart >= 0 && spanW >= cropW * 0.065 && spanW <= cropW * 0.52) {
      skinRowMids.push((bestStart + bestEnd) * 0.5);
    }
  }

  const rawCenter = skinRowMids.length >= 6 ? medianOf(skinRowMids) : headCenterX;
  return Math.max(cropW * 0.25, Math.min(cropW * 0.75, rawCenter));
}

/**
 * Universal runtime facial & mouth landmark detector for ANY character sprite
 * (unmapped NPCs, side characters, auditionees, custom uploads, or future sprites).
 * Runs directly on the cropped RGBA buffer in ~2ms to locate the exact horizontal lip-parting line.
 */
function detectUniversalMouthLandmarks(
  fullData: Uint8ClampedArray,
  cropW: number,
  cropH: number
): { mouthX: number; mouthY: number; mouthW: number; faceCenterX: number } | null {
  if (cropW < 36 || cropH < 64) return null;

  const lumAt = (x: number, y: number): number => {
    const ix = Math.max(0, Math.min(cropW - 1, Math.round(x)));
    const iy = Math.max(0, Math.min(cropH - 1, Math.round(y)));
    const p = (iy * cropW + ix) * 4;
    if (fullData[p + 3] < 160) return 128;
    return 0.299 * fullData[p] + 0.587 * fullData[p + 1] + 0.114 * fullData[p + 2];
  };

  const isSkinAt = (x: number, y: number): boolean => {
    const ix = Math.max(0, Math.min(cropW - 1, Math.round(x)));
    const iy = Math.max(0, Math.min(cropH - 1, Math.round(y)));
    const p = (iy * cropW + ix) * 4;
    if (fullData[p + 3] < 180) return false;
    const r = fullData[p];
    const g = fullData[p + 1];
    const b = fullData[p + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return lum >= 36 && lum <= 242 && r >= g - 5 && r > b + 5 && r - b < 135;
  };

  // 1. Estimate head horizontal center & width from upper opaque silhouette (top 3%..28% of cropped figure)
  const headY0 = Math.max(2, Math.floor(cropH * 0.03));
  const headY1 = Math.min(cropH - 4, Math.floor(cropH * 0.28));
  let headSumX = 0;
  let headCnt = 0;
  let skinSumX = 0;
  let skinCnt = 0;
  let minHeadX = cropW;
  let maxHeadX = 0;
  for (let y = headY0; y <= headY1; y += 2) {
    for (let x = 0; x < cropW; x += 2) {
      const p = (y * cropW + x) * 4;
      if (fullData[p + 3] > 160) {
        headSumX += x;
        headCnt++;
        if (x < minHeadX) minHeadX = x;
        if (x > maxHeadX) maxHeadX = x;
        if (isSkinAt(x, y)) {
          skinSumX += x;
          skinCnt++;
        }
      }
    }
  }
  if (headCnt < 30) return null;

  const approxFaceX = skinCnt > 24 ? skinSumX / skinCnt : headSumX / headCnt;
  const approxFaceSpan = Math.max(24, Math.min(cropW * 0.45, (maxHeadX - minHeadX) * 0.65));
  const minHalf = Math.max(6, Math.round(approxFaceSpan * 0.14));
  const maxHalf = Math.max(minHalf + 4, Math.round(approxFaceSpan * 0.34));
  const eyeSearchY0 = Math.max(4, Math.floor(cropH * 0.04));
  const eyeSearchY1 = Math.min(cropH - 18, Math.floor(cropH * 0.27));
  const cxMin = Math.max(maxHalf + 4, Math.round(approxFaceX - approxFaceSpan * 0.28));
  const cxMax = Math.min(cropW - maxHalf - 5, Math.round(approxFaceX + approxFaceSpan * 0.28));

  // 2. Locate symmetric pair of dark eye sockets surrounded by skin
  let bestEyeScore = -1e9;
  let bestEyeY = Math.round(cropH * 0.105);
  let bestFaceX = Math.round(approxFaceX);
  let bestEyeHalf = Math.round((minHalf + maxHalf) * 0.5);

  const probeRad = Math.max(2, Math.min(4, Math.round(minHalf * 0.28)));
  const yStep = cropH > 600 ? 2 : 1;
  const xStep = cropW > 320 ? 2 : 1;

  for (let y = eyeSearchY0; y <= eyeSearchY1; y += yStep) {
    for (let cx = cxMin; cx <= cxMax; cx += xStep) {
      const noseLum = (lumAt(cx, y) + lumAt(cx, y + 2)) * 0.5;
      if (noseLum < 42) continue;
      for (let half = minHalf; half <= maxHalf; half += 2) {
        const belowDy = Math.max(4, Math.round(half * 0.42));
        if (y + belowDy + 2 >= cropH) continue;
        let eyeL = 0;
        let eyeR = 0;
        let belowL = 0;
        let belowR = 0;
        let samples = 0;
        for (let dx = -probeRad; dx <= probeRad; dx++) {
          eyeL += lumAt(cx - half + dx, y);
          eyeR += lumAt(cx + half + dx, y);
          belowL += lumAt(cx - half + dx, y + belowDy);
          belowR += lumAt(cx + half + dx, y + belowDy);
          samples++;
        }
        eyeL /= samples;
        eyeR /= samples;
        belowL /= samples;
        belowR /= samples;
        const symDiff = Math.abs(eyeL - eyeR);
        const contrastL = belowL - eyeL + (noseLum - eyeL) * 0.65;
        const contrastR = belowR - eyeR + (noseLum - eyeR) * 0.65;
        const skinBonus =
          (isSkinAt(cx - half, y + belowDy) ? 14 : -20) +
          (isSkinAt(cx + half, y + belowDy) ? 14 : -20);
        const centerPrior = -Math.abs(cx - approxFaceX) * 0.45;
        const score =
          Math.min(contrastL, contrastR) * 1.35 +
          (contrastL + contrastR) * 0.25 -
          symDiff * 1.05 +
          skinBonus +
          centerPrior;
        if (score > bestEyeScore) {
          bestEyeScore = score;
          bestEyeY = y;
          bestFaceX = cx;
          bestEyeHalf = half;
        }
      }
    }
  }

  // 3. Search directly below eyes for the horizontal lip-parting crease / warm lip band
  const myMin = Math.max(bestEyeY + 10, Math.round(bestEyeY + bestEyeHalf * 1.48));
  const myMax = Math.min(cropH - 8, Math.round(bestEyeY + bestEyeHalf * 2.55));
  if (myMax <= myMin) return null;

  let bestMouthScore = -1e9;
  let bestMouthY = Math.round(bestEyeY + bestEyeHalf * 1.95);
  let bestMouthX = bestFaceX;
  const mouthProbeSpan = Math.max(4, Math.min(11, Math.round(bestEyeHalf * 0.46)));
  const lipOffset = Math.max(2, Math.round(bestEyeHalf * 0.16));

  for (let y = myMin; y <= myMax; y++) {
    for (let mx = bestFaceX - 6; mx <= bestFaceX + 6; mx++) {
      if (mx - mouthProbeSpan < 2 || mx + mouthProbeSpan >= cropW - 2) continue;
      const centerP = (y * cropW + mx) * 4;
      if (fullData[centerP + 3] < 200) continue;

      let lineLum = 0;
      let aboveLum = 0;
      let belowLum = 0;
      let lipWarmth = 0;
      let validN = 0;
      for (let dx = -mouthProbeSpan; dx <= mouthProbeSpan; dx++) {
        const px = mx + dx;
        const pMid = (y * cropW + px) * 4;
        if (fullData[pMid + 3] < 180) continue;
        lineLum += lumAt(px, y);
        aboveLum += lumAt(px, y - lipOffset);
        belowLum += lumAt(px, y + lipOffset);
        const pUp = (Math.max(0, y - 2) * cropW + px) * 4;
        const pDn = (Math.min(cropH - 1, y + 2) * cropW + px) * 4;
        lipWarmth += ((fullData[pUp] - fullData[pUp + 1]) + (fullData[pDn] - fullData[pDn + 1])) * 0.5;
        validN++;
      }
      if (validN < 5) continue;
      lineLum /= validN;
      aboveLum /= validN;
      belowLum /= validN;
      lipWarmth /= validN;

      const dip =
        Math.min(aboveLum - lineLum, belowLum - lineLum) * 1.25 +
        ((aboveLum + belowLum) * 0.5 - lineLum) * 0.65;
      const expectedY = bestEyeY + bestEyeHalf * 1.96;
      const score =
        dip * 1.2 +
        lipWarmth * 0.3 -
        Math.abs(y - expectedY) * 0.55 -
        Math.abs(mx - bestFaceX) * 0.75;
      if (score > bestMouthScore) {
        bestMouthScore = score;
        bestMouthY = y;
        bestMouthX = mx;
      }
    }
  }

  const mouthW = Math.max(12, Math.min(cropW * 0.14, bestEyeHalf * 1.68));
  return {
    mouthX: bestMouthX,
    mouthY: bestMouthY,
    mouthW,
    faceCenterX: bestFaceX,
  };
}

/**
 * Enhances any pre-matted 3D semi-realistic cast/family render into the cohesive
 * Stylized 3D Semi-Realism aesthetic (slightly stylized semi-chibi full-body proportions
 * with a larger expressive head, smooth luminous 3D subsurface-scattered skin glow,
 * and rich tactile 3D fabric/hair specular depth — zero 2D outlines, zero edge halos).
 */
function applyStylized3DSemiChibiEnhancer(
  canvas: HTMLCanvasElement,
  faceCenterX: number,
  neckY: number
): void {
  const w = canvas.width;
  const h = canvas.height;
  if (w < 24 || h < 24) return;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  // 1. Slightly stylized semi-chibi full-body head emphasis (1.16x anchored cleanly at neck collar)
  const headScale = 1.16;
  const headCanvas = createCanvas(w, h);
  let bodySnap: HTMLCanvasElement | null = null;
  try {
    const headCtx = headCanvas.getContext('2d');
    if (headCtx) {
      headCtx.drawImage(canvas, 0, 0);
      bodySnap = createCanvas(w, h);
      const bodyCtx = bodySnap.getContext('2d');
      if (bodyCtx) {
        bodyCtx.drawImage(canvas, 0, 0);
        const cutY = Math.max(12, Math.min(h - 12, Math.round(neckY)));
        const feather = Math.max(9, Math.round(h * 0.024));
        ctx.clearRect(0, 0, w, h);
        // Draw torso & legs cleanly untouched
        ctx.drawImage(bodySnap, 0, 0);
        // Softly feather out original head above neck collar
        const clearGrad = ctx.createLinearGradient(0, Math.max(0, cutY - feather), 0, cutY + feather * 0.25);
        clearGrad.addColorStop(0, 'rgba(0,0,0,1)');
        clearGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = clearGrad;
        ctx.fillRect(0, 0, w, cutY + feather * 0.25);
        ctx.restore();

        // Isolate head + full hair volume with smooth neck collar crossfade
        const headMaskGrad = headCtx.createLinearGradient(0, Math.max(0, cutY - feather * 0.65), 0, cutY + feather * 0.65);
        headMaskGrad.addColorStop(0, 'rgba(0,0,0,0)');
        headMaskGrad.addColorStop(1, 'rgba(0,0,0,1)');
        headCtx.save();
        headCtx.globalCompositeOperation = 'destination-out';
        headCtx.fillStyle = headMaskGrad;
        headCtx.fillRect(0, cutY - feather * 0.65, w, h - (cutY - feather * 0.65));
        headCtx.restore();

        // Composite smoothly enlarged semi-chibi 3D head onto the neck anchor
        ctx.save();
        ctx.translate(faceCenterX, cutY + feather * 0.12);
        ctx.scale(headScale, headScale);
        ctx.translate(-faceCenterX, -(cutY + feather * 0.12));
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(headCanvas, 0, 0);
        ctx.restore();
      }
    }
  } finally {
    // Always release temporary GPU canvas backing stores to prevent mobile/Safari canvas pool exhaustion
    headCanvas.width = 0;
    headCanvas.height = 0;
    if (bodySnap) {
      bodySnap.width = 0;
      bodySnap.height = 0;
    }
  }

  // Preserve 100% clean, original, un-tinted character artwork colors (zero saturation/warmth/neon shift).
}

async function buildRiggedAsset(
  characterId: CharacterId,
  imageUrl: string,
  outfitTintHex: string | null,
  wardrobeSpec: WardrobeVisualSpec | null = null
): Promise<RiggedCharacterAsset> {
  const img = await loadImage(imageUrl);
  // Yield one macrotask so UI transitions & audio scheduling stay butter-smooth
  await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;
  if (origW <= 0 || origH <= 0) {
    throw new Error(`Invalid character source dimensions (${origW}x${origH}) for ${characterId}`);
  }
  const normalizedCharId =
    characterId === 'nylah'
      ? 'amara'
      : characterId === 'shea' || characterId === 'tyshea'
        ? 'monique'
        : characterId === 'roxanne'
          ? 'roxie'
          : characterId === 'india'
            ? 'tiana'
            : characterId === 'sienna'
              ? 'diamond'
              : characterId;

  // Match the exact loaded sprite URL directly to its verified facial coordinate map first,
  // so aliases, audition/new-girl characters reusing a canonical sprite, and pose overrides
  // ALWAYS lock onto that sprite's own exact eyes & mouth — and custom selfies safely disable overlays!
  const urlLower = (imageUrl || '').toLowerCase();
  const isCustomUnverifiedUpload =
    urlLower.startsWith('data:image/') ||
    urlLower.startsWith('blob:') ||
    urlLower.includes('/assets/families/');

  const resolvePriorIdFromUrl = (): string | null => {
    if (!urlLower || isCustomUnverifiedUpload) return null;
    // Exact Poet's Corner uploaded sprite map
    if (urlLower.includes('image_23f3213_3_5dcf1221')) return 'ty_poet';
    if (urlLower.includes('image_bc045628_3_ffc0c78b')) return 'ty_poet_mic';
    if (urlLower.includes('image_68d03ae8_3_2dcf73d2')) return 'ty_poet_white';
    if (urlLower.includes('image_285a6191_3_d5a0583e')) return 'ty_poet_maroon';
    if (urlLower.includes('image_68d03ae8_2_25bf4e9a')) return 'mary_poet';
    if (urlLower.includes('image_bc045628_2_8e0901e8')) return 'mary_poet_robe';
    if (urlLower.includes('image_285a6191_2_d977f64c')) return 'mary_poet_journal';
    if (urlLower.includes('image_23f3213_2_d33a83e9')) return 'mary_poet_noir';
    // Exact Comedy Club cutout sprite map
    if (urlLower.includes('dezi_denim_signature_cutout')) return 'dezi_comedian';
    if (urlLower.includes('dezi_denim_roast_cutout')) return 'dezi_blue_dress_roast';
    if (urlLower.includes('dezi_headset_corset_cutout')) return 'dezi_olive_casual';
    if (urlLower.includes('letta_casual_cutout')) return 'letta_comedian';
    if (urlLower.includes('letta_purple_sequin_cutout')) return 'letta_burgundy_point';
    if (urlLower.includes('letta_emerald_gown_cutout')) return 'letta_emerald_mic';
    // Stylized 3D Semi-Realism & Unified 3D Poet's Corner / Comedy Stage renders
    if (urlLower.includes('stylized3d_ty_poet') || urlLower.includes('impasto_ty_poet') || urlLower.includes('char_3d_ty_poet')) return 'ty_poet';
    if (urlLower.includes('stylized3d_mary_poet') || urlLower.includes('impasto_mary_poet') || urlLower.includes('char_3d_mary_poet')) return 'mary_poet';
    if (urlLower.includes('stylized3d_dezi_comedian') || urlLower.includes('impasto_dezi_comedian') || urlLower.includes('char_3d_dezi_comedian')) return 'dezi_comedian';
    if (urlLower.includes('stylized3d_letta_comedian') || urlLower.includes('impasto_letta_comedian') || urlLower.includes('char_3d_letta_comedian')) return 'letta_comedian';
    // Unified 3D Baddies University sprite filename patterns (bu_3d_<id>_*.jpg)
    const bu3dMatch = /bu_3d_([a-z0-9_]+?)(?:_\d+[-.a-z0-9]*)?\.(?:jpe?g|png|webp)/i.exec(urlLower);
    if (bu3dMatch && bu3dMatch[1]) {
      const buKey = `bu_${bu3dMatch[1]}`;
      if (buKey in UNIFIED_3D_MOUTH_MAP) {
        return buKey;
      }
    }
    // Stylized 3D & Unified 3D Family Cast sprite filename patterns (handles Vite hashed names too!)
    const famImpastoMatch = /(?:stylized3d_fam_|impasto_fam_|fam_3d_)([a-z_]+?)(?:_\d+[-.a-z0-9]*)?\.(?:jpe?g|png|webp)/i.exec(urlLower);
    if (famImpastoMatch && famImpastoMatch[1]) {
      const famKey = `fam_${famImpastoMatch[1]}`;
      if (famKey in UNIFIED_3D_MOUTH_MAP) {
        return famKey;
      }
    }
    const isKnownRigKey = (k: string): boolean =>
      k in CHARACTER_PRIORS || k in UNIFIED_3D_MOUTH_MAP;
    // Stylized 3D semi-chibi cast sprite filename patterns (stylized3d_<id>_*.jpg)
    const stylized3dMatch = /(?:stylized3d_|impasto_)([a-z0-9]+)(?:[_.-]|$)/i.exec(urlLower);
    if (stylized3dMatch && stylized3dMatch[1] && isKnownRigKey(stylized3dMatch[1])) {
      return stylized3dMatch[1];
    }
    // Unified 3D & canonical cast sprite filename patterns (handles local /images/characters/ and legacy /assets/bgm3d/)
    const bgm3dMatch = /\/(?:images\/characters|assets\/bgm3d)\/char_([a-z0-9]+)\.(?:jpe?g|png|webp)/i.exec(urlLower);
    if (bgm3dMatch && bgm3dMatch[1] && isKnownRigKey(bgm3dMatch[1])) {
      return bgm3dMatch[1];
    }
    const castMatch = /char_(?:2d_|3d_)?([a-z0-9]+)(?:[_.-]|$)/i.exec(urlLower);
    if (castMatch && castMatch[1] && isKnownRigKey(castMatch[1])) {
      return castMatch[1];
    }
    const castDirMatch = /\/assets\/cast\/([a-z0-9]+)\.(?:png|jpe?g|webp)/i.exec(urlLower);
    if (castDirMatch && castDirMatch[1] && isKnownRigKey(castDirMatch[1])) {
      return castDirMatch[1];
    }
    return null;
  };

  const isImpastoSprite = urlLower.includes('stylized3d_') || urlLower.includes('impasto_');
  const isUnified3DSprite =
    !isImpastoSprite &&
    (urlLower.includes('char_3d_') ||
      urlLower.includes('fam_3d_') ||
      urlLower.includes('bu_3d_') ||
      urlLower.includes('/images/characters/char_') ||
      urlLower.includes('/assets/bgm3d/char_'));
  const isStudioChromaSprite = isUnified3DSprite || isImpastoSprite;

  const urlMatchedRigId = resolvePriorIdFromUrl();
  const aliasRigId =
    normalizedCharId in CHARACTER_PRIORS || normalizedCharId in UNIFIED_3D_MOUTH_MAP
      ? normalizedCharId
      : dynamicRigAliases.get(normalizedCharId) || null;
  const hasMatchedRigKey = urlMatchedRigId !== null || aliasRigId !== null;
  const resolvedRigId: string = urlMatchedRigId || aliasRigId || 'carmen';
  const prior = CHARACTER_PRIORS[resolvedRigId] || CHARACTER_PRIORS.carmen;
  const unified3DMouth =
    isUnified3DSprite && !isCustomUnverifiedUpload && hasMatchedRigKey
      ? UNIFIED_3D_MOUTH_MAP[resolvedRigId] || null
      : null;
  const stylized3DMouth =
    isImpastoSprite && !isCustomUnverifiedUpload && hasMatchedRigKey
      ? STYLIZED_3D_MOUTH_MAP[resolvedRigId] || null
      : null;
  const hasVerifiedFaceMap =
    !isCustomUnverifiedUpload &&
    !isStudioChromaSprite &&
    !prior.disableFaceOverlays &&
    (urlMatchedRigId !== null || (aliasRigId !== null && aliasRigId in CHARACTER_PRIORS));

  const workCanvas = createCanvas(origW, origH);
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    workCanvas.width = 0;
    workCanvas.height = 0;
    throw new Error('2D canvas context unavailable for character rig build');
  }
  ctx.drawImage(img, 0, 0, origW, origH);

  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, origW, origH);
  } catch (err) {
    workCanvas.width = 0;
    workCanvas.height = 0;
    throw err;
  }
  const data = imgData.data;
  const totalPx = origW * origH;

  // 0. Detect pre-matted transparent PNGs so we preserve source alpha directly
  let transparentBorderSamples = 0;
  let totalBorderSamples = 0;
  for (let x = 0; x < origW; x += Math.max(1, Math.floor(origW / 24))) {
    totalBorderSamples += 2;
    if (data[x * 4 + 3] < 32) transparentBorderSamples++;
    if (data[((origH - 1) * origW + x) * 4 + 3] < 32) transparentBorderSamples++;
  }
  for (let y = 0; y < origH; y += Math.max(1, Math.floor(origH / 24))) {
    totalBorderSamples += 2;
    if (data[(y * origW) * 4 + 3] < 32) transparentBorderSamples++;
    if (data[(y * origW + origW - 1) * 4 + 3] < 32) transparentBorderSamples++;
  }
  const isNativeTransparentPng =
    imageUrl.toLowerCase().includes('.png') ||
    (totalBorderSamples > 0 && transparentBorderSamples / totalBorderSamples >= 0.45);

  // 1. Sample row-specific studio backdrop RGB strictly from the outermost left & right border pixels.
  // Pick the brighter/cleaner side whenever a diagonal floor cast shadow touches one border.
  const rowBgR = new Float32Array(origH);
  const rowBgG = new Float32Array(origH);
  const rowBgB = new Float32Array(origH);
  let wallR = 0;
  let wallG = 0;
  let wallB = 0;
  let wallCnt = 0;
  for (let y = 0; y < origH; y++) {
    const l1 = (y * origW + 2) * 4;
    const l2 = (y * origW + Math.min(origW - 1, 8)) * 4;
    const r1 = (y * origW + Math.max(0, origW - 3)) * 4;
    const r2 = (y * origW + Math.max(0, origW - 9)) * 4;
    const lr = (data[l1] + data[l2]) * 0.5;
    const lg = (data[l1 + 1] + data[l2 + 1]) * 0.5;
    const lb = (data[l1 + 2] + data[l2 + 2]) * 0.5;
    const rr = (data[r1] + data[r2]) * 0.5;
    const rg = (data[r1 + 1] + data[r2 + 1]) * 0.5;
    const rb = (data[r1 + 2] + data[r2 + 2]) * 0.5;
    const lLum = (lr + lg + lb) / 3;
    const rLum = (rr + rg + rb) / 3;
    if (Math.abs(lLum - rLum) > 10) {
      if (lLum >= rLum) {
        rowBgR[y] = lr;
        rowBgG[y] = lg;
        rowBgB[y] = lb;
      } else {
        rowBgR[y] = rr;
        rowBgG[y] = rg;
        rowBgB[y] = rb;
      }
    } else {
      rowBgR[y] = (lr + rr) * 0.5;
      rowBgG[y] = (lg + rg) * 0.5;
      rowBgB[y] = (lb + rb) * 0.5;
    }
    if (y >= Math.floor(origH * 0.22) && y <= Math.floor(origH * 0.52)) {
      wallR += rowBgR[y];
      wallG += rowBgG[y];
      wallB += rowBgB[y];
      wallCnt++;
    }
  }
  const upperWallR = wallCnt > 0 ? wallR / wallCnt : rowBgR[0];
  const upperWallG = wallCnt > 0 ? wallG / wallCnt : rowBgG[0];
  const upperWallB = wallCnt > 0 ? wallB / wallCnt : rowBgB[0];
  const upperWallLum = (upperWallR + upperWallG + upperWallB) / 3;
  const upperWallSpan =
    Math.max(upperWallR, upperWallG, upperWallB) - Math.min(upperWallR, upperWallG, upperWallB);

  let floorSumR = 0;
  let floorSumG = 0;
  let floorSumB = 0;
  let floorCnt = 0;
  const floorSampleMinY = Math.floor(origH * 0.86);
  const floorSampleMaxY = Math.min(origH - 1, Math.floor(origH * 0.97));
  for (let y = floorSampleMinY; y <= floorSampleMaxY; y++) {
    floorSumR += rowBgR[y];
    floorSumG += rowBgG[y];
    floorSumB += rowBgB[y];
    floorCnt++;
  }
  const floorRefR = floorCnt > 0 ? floorSumR / floorCnt : upperWallR;
  const floorRefG = floorCnt > 0 ? floorSumG / floorCnt : upperWallG;
  const floorRefB = floorCnt > 0 ? floorSumB / floorCnt : upperWallB;
  const floorRefLum = (floorRefR + floorRefG + floorRefB) / 3;
  const hasDarkerConcreteFloor = floorRefLum < upperWallLum - 10;

  // Detect uniform studio backdrops directly from the border pixels too (works even on base64-inlined JPEGs)
  const hasUniformStudioBorder =
    !isNativeTransparentPng &&
    upperWallLum >= 140 &&
    upperWallSpan <= 44 &&
    upperWallR <= upperWallB + 10;
  const useStudioEdgeFlood = isStudioChromaSprite || hasUniformStudioBorder;

  // Sample top-center studio wall reference so outer-edge vignettes never break edge-seeded matching
  let topCenterR = upperWallR;
  let topCenterG = upperWallG;
  let topCenterB = upperWallB;
  if (useStudioEdgeFlood) {
    let tcSumR = 0;
    let tcSumG = 0;
    let tcSumB = 0;
    let tcCnt = 0;
    const tcMaxY = Math.max(4, Math.min(origH - 1, Math.floor(origH * 0.03)));
    const tcMinX = Math.floor(origW * 0.25);
    const tcMaxX = Math.ceil(origW * 0.75);
    for (let y = 2; y <= tcMaxY; y++) {
      for (let x = tcMinX; x <= tcMaxX; x += 3) {
        const idx = (y * origW + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = (r + g + b) / 3;
        const span = Math.max(r, g, b) - Math.min(r, g, b);
        if (lum >= 145 && span <= 44 && r <= b + 8) {
          tcSumR += r;
          tcSumG += g;
          tcSumB += b;
          tcCnt++;
        }
      }
    }
    if (tcCnt >= 6) {
      topCenterR = tcSumR / tcCnt;
      topCenterG = tcSumG / tcCnt;
      topCenterB = tcSumB / tcCnt;
    }
  }

  const neckOrigPxY = origH * prior.origNeckY;
  const hipOrigPxY = origH * 0.47;
  const eyeOrigPxY = origH * prior.origEyeY;
  const faceOrigPxX = origW * prior.origFaceCenterX;
  const eyeOrigHalfSpanPx = origW * prior.origEyeHalfSpanX;
  const fallbackSkin = prior.fallbackSkinRgb;

  // Deterministic warm-skin detector so exposed skin is never absorbed by background removal
  const isSkinLikePixel = (r: number, g: number, b: number, yPx: number, xPx: number): boolean => {
    const lum = (r + g + b) / 3;
    const isWarmHue = r > b + 12 && r >= g - 2 && g >= b + 2;
    if (isWarmHue && lum > 52 && lum < 238) return true;
    const distSkin =
      Math.abs(r - fallbackSkin[0]) +
      Math.abs(g - fallbackSkin[1]) +
      Math.abs(b - fallbackSkin[2]);
    if (isWarmHue && distSkin < 92 && lum > 48 && lum < 238) return true;
    if (
      yPx > neckOrigPxY &&
      yPx < hipOrigPxY * 1.1 &&
      Math.abs(xPx - faceOrigPxX) > origW * 0.145 &&
      isWarmHue &&
      distSkin < 110
    ) {
      return true;
    }
    return false;
  };

  // Local 4-neighbor RGB gradient magnitude (guards shadow sweeps from jumping across crisp shoe/heel contours)
  const getLocalGrad = (x: number, y: number): number => {
    const cIdx = (y * origW + x) * 4;
    const cr = data[cIdx];
    const cg = data[cIdx + 1];
    const cb = data[cIdx + 2];
    let maxStep = 0;
    if (x > 0) {
      const n = cIdx - 4;
      const d = Math.abs(cr - data[n]) + Math.abs(cg - data[n + 1]) + Math.abs(cb - data[n + 2]);
      if (d > maxStep) maxStep = d;
    }
    if (x < origW - 1) {
      const n = cIdx + 4;
      const d = Math.abs(cr - data[n]) + Math.abs(cg - data[n + 1]) + Math.abs(cb - data[n + 2]);
      if (d > maxStep) maxStep = d;
    }
    if (y > 0) {
      const n = cIdx - origW * 4;
      const d = Math.abs(cr - data[n]) + Math.abs(cg - data[n + 1]) + Math.abs(cb - data[n + 2]);
      if (d > maxStep) maxStep = d;
    }
    if (y < origH - 1) {
      const n = cIdx + origW * 4;
      const d = Math.abs(cr - data[n]) + Math.abs(cg - data[n + 1]) + Math.abs(cb - data[n + 2]);
      if (d > maxStep) maxStep = d;
    }
    return maxStep;
  };

  // Cool blue-gray ambient cast shadows on studio sweeps strictly follow r < g < b (never matching
  // purple/lavender sneakers where g < r & g < b, warm/red/gold shoes where r > b, or dark boots).
  const isCoolStudioShadowHue = (
    r: number,
    g: number,
    b: number,
    br: number,
    bg: number,
    bb: number,
    y: number
  ): boolean => {
    if (y <= origH * 0.72) return false;
    const expectedBlueBias = Math.max(upperWallB - upperWallR, bb - br);
    if (expectedBlueBias < 8) return false;
    const lum = (r + g + b) / 3;
    return lum >= 98 && b >= g + 4 && g >= r + 3 && b - r <= 54;
  };

  // Ironclad foreground protection: dark/black clothing & hair, warm skin, cream/ivory/warm fabrics,
  // and neutral-white/silver garments can NEVER be treated as transparent background!
  const isProtectedForeground = (
    r: number,
    g: number,
    b: number,
    br: number,
    bg: number,
    bb: number,
    minDistBg: number,
    x: number,
    y: number,
    allowFloorShadowLum = false
  ): boolean => {
    const lum = (r + g + b) / 3;
    // 1. Hard dark/black garment, hair, boot & outline protection (relaxed slightly for smooth cast floor shadows)
    const minProtectedLum = allowFloorShadowLum && y > origH * 0.72 ? 72 : 100;
    if (lum < minProtectedLum) return true;
    // 2. Hard warm skin protection
    if (isSkinLikePixel(r, g, b, y, x)) return true;
    // 3. Hard warm/cream/ivory/beige fabric protection (e.g. Chanel's cream blazer & cream pants)
    if (r > b + 4 && minDistBg > 16) return true;
    // 4. Hard neutral-white / silver-grey garment protection on cool blue-grey backdrops (e.g. Maya's white fur coat)
    const expectedBlueBias = Math.max(upperWallB - upperWallR, bb - br);
    if (expectedBlueBias >= 8 && y < origH * 0.74) {
      const minRequiredBlue = Math.max(4, expectedBlueBias * 0.54);
      if (b - r < minRequiredBlue && minDistBg > 16) {
        return true;
      }
    } else if (expectedBlueBias >= 6 && y < origH * 0.74) {
      const rowBgLum = (br + bg + bb) / 3;
      if (
        lum >= Math.min(204, rowBgLum + 5) &&
        b - r <= Math.max(4, expectedBlueBias - 6) &&
        minDistBg > 18
      ) {
        return true;
      }
    }
    // 5. Lower-body footwear & sock protection (y > 72%):
    // Protects distinct pastel/lavender/colored sneakers (e.g. Priya's lavender sneakers, Zena's purple kicks)
    // and crisp bright white boots/soles/socks while allowing cool blue-gray studio shadows & concrete floors to clear.
    if (y > origH * 0.72) {
      const rowBgLum = (br + bg + bb) / 3;
      const bgSpan = Math.max(upperWallSpan, Math.max(br, bg, bb) - Math.min(br, bg, bb));
      const pxSpan = Math.max(r, g, b) - Math.min(r, g, b);
      const isCoolShadow = isCoolStudioShadowHue(r, g, b, br, bg, bb, y);
      if (!isCoolShadow && pxSpan >= Math.max(13, bgSpan + 8) && minDistBg > 14) {
        return true;
      }
      const onConcreteFloorRow =
        hasDarkerConcreteFloor && rowBgLum < (upperWallLum + floorRefLum) * 0.5;
      if (onConcreteFloorRow) {
        // Protect crisp white/ivory boots & sneakers (e.g. Kory's white boots) on darker concrete floor rows
        if (lum >= Math.max(206, rowBgLum + 24) && b - r <= 5 && minDistBg >= 24) {
          return true;
        }
      } else {
        const brightThreshold =
          expectedBlueBias >= 8 ? Math.max(rowBgLum + 12, upperWallLum + 6) : rowBgLum + 12;
        const maxBlueForWhiteShoe =
          expectedBlueBias >= 8 ? Math.min(5, Math.max(3, expectedBlueBias - 6)) : 14;
        if (lum >= brightThreshold && b - r <= maxBlueForWhiteShoe && minDistBg >= 24) {
          return true;
        }
      }
    }
    return false;
  };

  const isExteriorBgCandidate = (pIdx: number, x: number, y: number, fromIdx?: number): boolean => {
    const i = pIdx * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const br = rowBgR[y];
    const bg = rowBgG[y];
    const bb = rowBgB[y];

    const lum = (r + g + b) / 3;
    const chromaSpan = Math.max(r, g, b) - Math.min(r, g, b);
    const distRow = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
    const distWall = Math.abs(r - upperWallR) + Math.abs(g - upperWallG) + Math.abs(b - upperWallB);
    const distTopCenter = useStudioEdgeFlood
      ? Math.abs(r - topCenterR) + Math.abs(g - topCenterG) + Math.abs(b - topCenterB)
      : distWall;
    const distFloor =
      y > origH * 0.74
        ? Math.abs(r - floorRefR) + Math.abs(g - floorRefG) + Math.abs(b - floorRefB)
        : distRow;
    const minDistBg = Math.min(distRow, distWall, distTopCenter, distFloor);
    const chromaDiff = Math.abs(r - g - (br - bg)) + Math.abs(g - b - (bg - bb));
    const isCoolShadow = isCoolStudioShadowHue(r, g, b, br, bg, bb, y);

    // Never key out neon/magenta backgrounds via studio rules unless outer border itself is magenta
    const isNeonColorBg = (bb > bg + 18 && br > bg + 8) || (br > bg + 28 && bb > bg + 14);
    if (isNeonColorBg && !useStudioEdgeFlood) {
      if (b > g + 12 && r > g + 4 && (b > 45 || r > 45)) {
        return true;
      }
    }

    const allowFloorShadowCheck = y > origH * 0.74 && fromIdx !== undefined;
    if (isProtectedForeground(r, g, b, br, bg, bb, minDistBg, x, y, allowFloorShadowCheck)) {
      return false;
    }

    const bgSpan = Math.max(upperWallSpan, Math.max(br, bg, bb) - Math.min(br, bg, bb));
    const isCoolBackdropHue = b >= g - 2 && g >= r - 2 && b >= r + 3;
    const maxChromaSpan =
      isCoolShadow
        ? 54
        : y > origH * 0.70
          ? Math.min(isCoolBackdropHue ? 42 : 24, Math.max(15, bgSpan + 9))
          : isCoolBackdropHue
            ? 42
            : 24;
    const maxChromaDiff = isCoolShadow ? 38 : y > origH * 0.70 ? 18 : 24;
    if (chromaSpan > maxChromaSpan || chromaDiff > maxChromaDiff) return false;
    if (r > b + 4) return false;

    const stepFromParent =
      fromIdx !== undefined
        ? Math.abs(r - data[fromIdx * 4]) +
          Math.abs(g - data[fromIdx * 4 + 1]) +
          Math.abs(b - data[fromIdx * 4 + 2])
        : 0;

    // 1. Direct tight match to outer border / studio wall / concrete floor / top-center backdrop
    const rowBgLum = (br + bg + bb) / 3;
    const onConcreteFloorRow =
      hasDarkerConcreteFloor && rowBgLum < (upperWallLum + floorRefLum) * 0.5;
    const floorCapLum = onConcreteFloorRow
      ? Math.min(Math.max(198, rowBgLum + 8), Math.max(rowBgLum, floorRefLum) + 20)
      : Math.max(rowBgLum, upperWallLum) + 10;
    const directMinLum =
      y < origH * 0.72 ? Math.max(106, rowBgLum - 28) : Math.max(96, Math.min(rowBgLum, floorRefLum) - 26);
    const directMaxLum = y > origH * 0.72 ? floorCapLum : 255;
    const directMaxDist = y > origH * 0.72 ? (onConcreteFloorRow ? 42 : 34) : 42;
    const directMaxChroma = y > origH * 0.72 ? 14 : 20;
    if (
      lum >= directMinLum &&
      lum <= directMaxLum &&
      minDistBg <= directMaxDist &&
      chromaDiff <= directMaxChroma
    ) {
      return true;
    }

    // 2. Smooth border-connected studio gradient/vignette continuation (edge-stopping in lower shoe/sock zone)
    const maxContDist = y > origH * 0.72 ? 78 : 70;
    const maxStep = y > origH * 0.72 ? 10 : 10;
    const maxContLum = y > origH * 0.72 ? floorCapLum : 252;
    const maxContChroma = y > origH * 0.72 ? 14 : 20;
    if (
      fromIdx !== undefined &&
      stepFromParent <= maxStep &&
      lum >= 102 &&
      lum <= maxContLum &&
      minDistBg <= maxContDist &&
      chromaDiff <= maxContChroma
    ) {
      return true;
    }

    // 3. Soft studio floor cast shadow, cool blue-gray ambient shadow puddles & concrete floor sweep
    // Strictly requires smooth low-gradient steps so sharp sock cuffs, white rubber soles, boots,
    // lavender/purple sneakers, stiletto heels, and props are NEVER clipped!
    if (y > origH * 0.74 && fromIdx !== undefined) {
      const localGrad = getLocalGrad(x, y);

      // 3A. Cool blue-gray ambient studio cast shadow puddles (e.g. Dezi, Letta, Zari)
      if (
        isCoolShadow &&
        stepFromParent <= 18 &&
        localGrad <= 28 &&
        lum >= 98 &&
        lum <= floorCapLum &&
        Math.min(distRow, distWall, distFloor) <= 215
      ) {
        return true;
      }

      // 3B. Neutral gray cast shadows & mottled studio concrete floor / ground reflections
      // (e.g. Brielle's cast shadow, Cayla/Miles/Kory/Monae/Devon concrete studio floors)
      if (
        chromaSpan <= Math.max(15, bgSpan + 9) &&
        chromaDiff <= 18 &&
        r <= b + 4
      ) {
        const floorDist = Math.min(distRow, distFloor);
        const neutralFloorMaxLum = onConcreteFloorRow
          ? Math.min(198, Math.max(rowBgLum, floorRefLum) + 22)
          : rowBgLum + 6;
        if (
          stepFromParent <= 14 &&
          localGrad <= 24 &&
          lum >= 76 &&
          lum <= neutralFloorMaxLum &&
          floorDist <= 225
        ) {
          return true;
        }
        if (
          hasDarkerConcreteFloor &&
          stepFromParent <= 22 &&
          localGrad <= 34 &&
          lum >= 82 &&
          lum <= neutralFloorMaxLum &&
          floorDist <= 310
        ) {
          return true;
        }
      }
    }

    return false;
  };

  // 2. Strict Outermost-Border-Seeded BFS Flood-Fill (or pre-matted transparent PNG preservation)
  const bgMask = new Uint8Array(totalPx);
  const earringRimMask = new Uint8Array(totalPx);
  if (isNativeTransparentPng) {
    for (let pIdx = 0; pIdx < totalPx; pIdx++) {
      if (data[pIdx * 4 + 3] < 24) {
        bgMask[pIdx] = 1;
      }
    }
    const pngQueue = new Int32Array(totalPx);
    let pqHead = 0;
    let pqTail = 0;
    const isPngWhiteArtifact = (pIdx: number): boolean => {
      const i = pIdx * 4;
      const a = data[i + 3];
      if (a < 24) return true;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = (r + g + b) / 3;
      const span = Math.max(r, g, b) - Math.min(r, g, b);
      return lum >= 232 && span <= 14 && r <= b + 3;
    };
    const seedPng = (x: number, y: number) => {
      const idx = y * origW + x;
      if (bgMask[idx] === 0 && isPngWhiteArtifact(idx)) {
        bgMask[idx] = 1;
        pngQueue[pqTail++] = idx;
      }
    };
    for (let x = 0; x < origW; x++) {
      seedPng(x, 0);
      seedPng(x, origH - 1);
    }
    for (let y = 0; y < origH; y++) {
      seedPng(0, y);
      seedPng(origW - 1, y);
    }
    while (pqHead < pqTail) {
      const curr = pngQueue[pqHead++];
      const cx = curr % origW;
      const cy = (curr / origW) | 0;
      if (cx > 0 && bgMask[curr - 1] === 0 && isPngWhiteArtifact(curr - 1)) {
        bgMask[curr - 1] = 1;
        pngQueue[pqTail++] = curr - 1;
      }
      if (cx < origW - 1 && bgMask[curr + 1] === 0 && isPngWhiteArtifact(curr + 1)) {
        bgMask[curr + 1] = 1;
        pngQueue[pqTail++] = curr + 1;
      }
      if (cy > 0 && bgMask[curr - origW] === 0 && isPngWhiteArtifact(curr - origW)) {
        bgMask[curr - origW] = 1;
        pngQueue[pqTail++] = curr - origW;
      }
      if (cy < origH - 1 && bgMask[curr + origW] === 0 && isPngWhiteArtifact(curr + origW)) {
        bgMask[curr + origW] = 1;
        pngQueue[pqTail++] = curr + origW;
      }
    }
  } else {
    const queue = new Int32Array(totalPx);
    let qHead = 0;
    let qTail = 0;

    const trySeed = (x: number, y: number) => {
      const idx = y * origW + x;
      if (bgMask[idx] === 0 && isExteriorBgCandidate(idx, x, y)) {
        bgMask[idx] = 1;
        queue[qTail++] = idx;
      }
    };

    // Seed strictly from the 4 outermost border edges of the image
    for (let x = 0; x < origW; x++) {
      trySeed(x, 0);
      trySeed(x, origH - 1);
    }
    for (let y = 0; y < origH; y++) {
      trySeed(0, y);
      trySeed(origW - 1, y);
    }

    while (qHead < qTail) {
      const curr = queue[qHead++];
      const cx = curr % origW;
      const cy = (curr / origW) | 0;

      if (cx > 0) {
        const n = curr - 1;
        if (bgMask[n] === 0 && isExteriorBgCandidate(n, cx - 1, cy, curr)) {
          bgMask[n] = 1;
          queue[qTail++] = n;
        }
      }
      if (cx < origW - 1) {
        const n = curr + 1;
        if (bgMask[n] === 0 && isExteriorBgCandidate(n, cx + 1, cy, curr)) {
          bgMask[n] = 1;
          queue[qTail++] = n;
        }
      }
      if (cy > 0) {
        const n = curr - origW;
        if (bgMask[n] === 0 && isExteriorBgCandidate(n, cx, cy - 1, curr)) {
          bgMask[n] = 1;
          queue[qTail++] = n;
        }
      }
      if (cy < origH - 1) {
        const n = curr + origW;
        if (bgMask[n] === 0 && isExteriorBgCandidate(n, cx, cy + 1, curr)) {
          bgMask[n] = 1;
          queue[qTail++] = n;
        }
      }
    }

    // 3. Enclosed studio-wall & white cutout pocket removal (between ankles/heels, under arms/waistlines, skateboard wheels)
    // Protects face/eyes/teeth, skin, colored outfits, and white socks (restored via step 3a below).
    if (useStudioEdgeFlood) {
      const visitedHole = new Uint8Array(totalPx);
      const minPocketY = Math.floor(origH * 0.22);
      const maxPocketY = Math.floor(origH * 0.992);
      const headSafeMinX = (prior.origFaceCenterX - 0.14) * origW;
      const headSafeMaxX = (prior.origFaceCenterX + 0.14) * origW;
      const headSafeMaxY = (prior.origNeckY + 0.045) * origH;

      const isBrightStudioBackdrop =
        (upperWallR + upperWallG + upperWallB) / 3 >= 225 ||
        (topCenterR + topCenterG + topCenterB) / 3 >= 225;

      const isStrictStudioPocket = (pIdx: number, x: number, y: number): boolean => {
        if (bgMask[pIdx] === 1) return false;
        if (y <= headSafeMaxY && x >= headSafeMinX && x <= headSafeMaxX) return false;
        const i = pIdx * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const br = rowBgR[y];
        const bg = rowBgG[y];
        const bb = rowBgB[y];
        const lum = (r + g + b) / 3;
        const chromaSpan = Math.max(r, g, b) - Math.min(r, g, b);
        const isLowerFloorPocket = y > origH * 0.72;
        const distRow = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
        const distWall = Math.abs(r - upperWallR) + Math.abs(g - upperWallG) + Math.abs(b - upperWallB);
        const distTop = Math.abs(r - topCenterR) + Math.abs(g - topCenterG) + Math.abs(b - topCenterB);
        const distFloor = isLowerFloorPocket
          ? Math.abs(r - floorRefR) + Math.abs(g - floorRefG) + Math.abs(b - floorRefB)
          : distRow;
        const minDist = Math.min(distRow, distWall, distTop, distFloor);

        // High-confidence white studio cutout spots (e.g. trapped between Ty's ankles/red heels,
        // under arms/waistlines, or inside Zena's skateboard wheel gaps)
        const isPureStudioWhiteCutout =
          isBrightStudioBackdrop &&
          r >= 232 &&
          g >= 230 &&
          b >= 226 &&
          chromaSpan <= 18 &&
          minDist <= 58;
        if (isPureStudioWhiteCutout) {
          return true;
        }

        const minLum =
          isLowerFloorPocket && hasDarkerConcreteFloor
            ? 105
            : y > origH * 0.64
              ? 138
              : 160;
        const maxLum = isLowerFloorPocket && hasDarkerConcreteFloor ? 215 : 255;
        if (lum < minLum || lum > maxLum) return false;
        if (isProtectedForeground(r, g, b, br, bg, bb, minDist, x, y)) return false;
        const chromaDiff = Math.abs(r - g - (br - bg)) + Math.abs(g - b - (bg - bb));
        const expectedBlueBias = Math.max(upperWallB - upperWallR, bb - br);
        if (expectedBlueBias >= 5 && b < r + Math.max(3, expectedBlueBias * 0.5)) return false;
        if (r > b + (lum >= 228 ? 8 : 3)) return false;
        const maxD =
          isLowerFloorPocket && hasDarkerConcreteFloor
            ? 46
            : y > origH * 0.64
              ? 40
              : 30;
        return chromaDiff <= 18 && minDist <= maxD;
      };

      const compBuf: number[] = [];
      for (let y = minPocketY; y < maxPocketY; y++) {
        for (let x = 2; x < origW - 2; x++) {
          const startIdx = y * origW + x;
          if (visitedHole[startIdx] || !isStrictStudioPocket(startIdx, x, y)) continue;
          compBuf.length = 0;
          let head = 0;
          let sumDist = 0;
          let sumLum = 0;
          let minDist = Infinity;
          let maxCompY = y;
          let minCompY = y;
          let borderNonBgCount = 0;
          let borderDarkOrSaturatedCount = 0;
          visitedHole[startIdx] = 1;
          compBuf.push(startIdx);
          while (head < compBuf.length) {
            const cur = compBuf[head++];
            const cy = (cur / origW) | 0;
            if (cy > maxCompY) maxCompY = cy;
            if (cy < minCompY) minCompY = cy;
            const ci = cur * 4;
            const cr = data[ci];
            const cg = data[ci + 1];
            const cb = data[ci + 2];
            sumLum += (cr + cg + cb) / 3;
            const dFloor =
              cy > origH * 0.72
                ? Math.abs(cr - floorRefR) +
                  Math.abs(cg - floorRefG) +
                  Math.abs(cb - floorRefB)
                : Infinity;
            const d = Math.min(
              Math.abs(cr - rowBgR[cy]) +
                Math.abs(cg - rowBgG[cy]) +
                Math.abs(cb - rowBgB[cy]),
              Math.abs(cr - upperWallR) +
                Math.abs(cg - upperWallG) +
                Math.abs(cb - upperWallB),
              Math.abs(cr - topCenterR) +
                Math.abs(cg - topCenterG) +
                Math.abs(cb - topCenterB),
              dFloor
            );
            sumDist += d;
            if (d < minDist) minDist = d;
            const neighbors = [cur - 1, cur + 1, cur - origW, cur + origW];
            for (const nb of neighbors) {
              const nx = nb % origW;
              const ny = (nb / origW) | 0;
              if (nx <= 1 || nx >= origW - 2 || ny < minPocketY || ny >= maxPocketY) continue;
              if (!visitedHole[nb]) {
                if (isStrictStudioPocket(nb, nx, ny)) {
                  visitedHole[nb] = 1;
                  compBuf.push(nb);
                } else if (bgMask[nb] === 0) {
                  borderNonBgCount++;
                  const nbi = nb * 4;
                  const nr = data[nbi];
                  const ng = data[nbi + 1];
                  const nbB = data[nbi + 2];
                  const nLum = (nr + ng + nbB) / 3;
                  const nChroma = Math.max(nr, ng, nbB) - Math.min(nr, ng, nbB);
                  if (nLum < 188 || nChroma >= 28) {
                    borderDarkOrSaturatedCount++;
                  }
                }
              }
            }
          }
          const avgDist = sumDist / compBuf.length;
          const avgLum = sumLum / compBuf.length;
          const isLowerPocket = maxCompY > origH * 0.72;
          const isArmWaistOrLower = minCompY > origH * 0.3;
          const isSurroundedByForeground =
            borderNonBgCount > 0 &&
            borderDarkOrSaturatedCount / borderNonBgCount >= 0.42;

          // Pure white studio spots trapped between ankles/heels, under arms, or inside skateboard wheels
          const isSmallWhiteCutoutHole =
            isBrightStudioBackdrop &&
            isArmWaistOrLower &&
            avgLum >= 234 &&
            avgDist <= 42 &&
            minDist <= 22 &&
            compBuf.length >= 6 &&
            compBuf.length <= Math.round(totalPx * 0.045) &&
            isSurroundedByForeground;

          const qualifies =
            isSmallWhiteCutoutHole ||
            (isLowerPocket
              ? compBuf.length >= 42 && avgDist <= 34 && minDist <= 18
              : compBuf.length >= 16 && avgDist <= 24 && minDist <= 12);
          if (qualifies) {
            for (let k = 0; k < compBuf.length; k++) {
              bgMask[compBuf[k]] = 1;
            }
          }
        }
      }
    }

    // 3a. Anatomical Vertical Ankle/Sock/Shoe Continuity Bridge Recovery:
    // Seamlessly reconnects neutral-white socks or pale ankle cuffs (e.g. Zena's white socks)
    // sandwiched directly between solid legs above and solid sneakers below, while keeping open gaps
    // between legs or beside props 100% transparent.
    {
      const bridgeMinY = Math.floor(origH * 0.78);
      const bridgeMaxY = Math.floor(origH * 0.96);
      const maxBridgeGap = Math.max(18, Math.round(origH * 0.045));
      const restoreMask = new Uint8Array(totalPx);

      for (let x = 2; x < origW - 2; x++) {
        let y = bridgeMinY;
        while (y < bridgeMaxY) {
          if (bgMask[y * origW + x] === 1) {
            const gapStart = y;
            while (y < bridgeMaxY && bgMask[y * origW + x] === 1) y++;
            const gapEnd = y - 1;
            const gapH = gapEnd - gapStart + 1;
            if (gapH <= maxBridgeGap && gapStart > bridgeMinY && y < bridgeMaxY) {
              let solidAbove = 0;
              let solidBelow = 0;
              for (let dy = 1; dy <= 10 && gapStart - dy >= 0; dy++) {
                if (bgMask[(gapStart - dy) * origW + x] === 0) solidAbove++;
              }
              for (let dy = 0; dy < 10 && y + dy < origH; dy++) {
                if (bgMask[(y + dy) * origW + x] === 0) solidBelow++;
              }
              if (solidAbove >= 4 && solidBelow >= 4) {
                for (let gy = gapStart; gy <= gapEnd; gy++) {
                  restoreMask[gy * origW + x] = 1;
                }
              }
            }
          } else {
            y++;
          }
        }
      }

      // Tight horizontal seam seal inside restored ankle/sock columns so highlight folds stay 100% solid
      for (let y = bridgeMinY; y < bridgeMaxY; y++) {
        for (let x = 4; x < origW - 4; x++) {
          const idx = y * origW + x;
          if (bgMask[idx] === 1 && restoreMask[idx] === 0) {
            let leftFg = false;
            let rightFg = false;
            for (let dx = 1; dx <= 5; dx++) {
              if (bgMask[idx - dx] === 0 || restoreMask[idx - dx] === 1) {
                leftFg = true;
                break;
              }
            }
            for (let dx = 1; dx <= 5; dx++) {
              if (bgMask[idx + dx] === 0 || restoreMask[idx + dx] === 1) {
                rightFg = true;
                break;
              }
            }
            if (leftFg && rightFg) {
              let upFg = false;
              let dnFg = false;
              for (let dy = 1; dy <= 18 && y - dy >= 0; dy++) {
                if (bgMask[(y - dy) * origW + x] === 0) {
                  upFg = true;
                  break;
                }
              }
              for (let dy = 1; dy <= 18 && y + dy < origH; dy++) {
                if (bgMask[(y + dy) * origW + x] === 0) {
                  dnFg = true;
                  break;
                }
              }
              if (upFg && dnFg) {
                restoreMask[idx] = 1;
              }
            }
          }
        }
      }

      for (let p = 0; p < totalPx; p++) {
        if (restoreMask[p] === 1) {
          bgMask[p] = 0;
        }
      }
    }

    // 3b. Strict 3-pass morphological exterior edge erode + Shoe-Sole Matte Choker:
    // Eliminates white speckles, floor-shadow halo dust, and stray gray/blue background fringes stuck
    // around shoe soles, heels, laces, boots, pant cuffs, and hair while strictly protecting dark/black
    // garments, thin stiletto heels, warm skin, white socks/boots, and pastel/colored footwear.
    for (let erodePass = 0; erodePass < 3; erodePass++) {
      const toPeel: number[] = [];
      const passStartY = erodePass === 2 ? Math.max(2, Math.floor(origH * 0.78)) : 1;
      for (let y = passStartY; y < origH - 1; y++) {
        const br = rowBgR[y];
        const bg = rowBgG[y];
        const bb = rowBgB[y];
        const rowBgLum = (br + bg + bb) / 3;
        const rowBgSpan = Math.max(upperWallSpan, Math.max(br, bg, bb) - Math.min(br, bg, bb));
        const inLowerShoeZone = y > origH * 0.68;
        const inSoleChokerZone = y > origH * 0.78;
        const onConcreteFloorRow =
          hasDarkerConcreteFloor && rowBgLum < (upperWallLum + floorRefLum) * 0.5;
        const floorCapLum = onConcreteFloorRow
          ? Math.min(Math.max(198, rowBgLum + 8), Math.max(rowBgLum, floorRefLum) + 20)
          : Math.max(rowBgLum, upperWallLum) + 8;
        for (let x = 1; x < origW - 1; x++) {
          const pIdx = y * origW + x;
          if (bgMask[pIdx] === 1) continue;
          let bg4 = 0;
          if (bgMask[pIdx - 1] === 1) bg4++;
          if (bgMask[pIdx + 1] === 1) bg4++;
          if (bgMask[pIdx - origW] === 1) bg4++;
          if (bgMask[pIdx + origW] === 1) bg4++;
          if (bg4 === 0) continue;

          let bg8 = bg4;
          if (bgMask[pIdx - origW - 1] === 1) bg8++;
          if (bgMask[pIdx - origW + 1] === 1) bg8++;
          if (bgMask[pIdx + origW - 1] === 1) bg8++;
          if (bgMask[pIdx + origW + 1] === 1) bg8++;

          const i = pIdx * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = (r + g + b) / 3;
          const chromaSpan = Math.max(r, g, b) - Math.min(r, g, b);
          const distFloor = inLowerShoeZone
            ? Math.abs(r - floorRefR) + Math.abs(g - floorRefG) + Math.abs(b - floorRefB)
            : Infinity;
          const minD = Math.min(
            Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb),
            Math.abs(r - upperWallR) + Math.abs(g - upperWallG) + Math.abs(b - upperWallB),
            Math.abs(r - topCenterR) + Math.abs(g - topCenterG) + Math.abs(b - topCenterB),
            distFloor
          );
          const chromaDiff = Math.abs(r - g - (br - bg)) + Math.abs(g - b - (bg - bb));
          const isSkin = isSkinLikePixel(r, g, b, y, x);
          const isCoolShadow = isCoolStudioShadowHue(r, g, b, br, bg, bb, y);
          const isProt = isProtectedForeground(r, g, b, br, bg, bb, minD, x, y, inSoleChokerZone);
          const maxLowerErodeSpan = Math.max(14, rowBgSpan + 8);

          // Protect thin vertical stiletto heels / ankle straps (<= 3px wide) from being severed
          const bridgesThinStiletto =
            inSoleChokerZone &&
            x >= 3 &&
            x < origW - 3 &&
            (bgMask[pIdx - 1] === 1 || bgMask[pIdx - 2] === 1 || bgMask[pIdx - 3] === 1) &&
            (bgMask[pIdx + 1] === 1 || bgMask[pIdx + 2] === 1 || bgMask[pIdx + 3] === 1);

          if (erodePass === 0) {
            // Pass 1: Peel 1px of neutral studio fringe around silhouette (never peeling protected shoes/socks!)
            if (!isProt && !bridgesThinStiletto && minD < 54 && chromaDiff <= 18 && r <= b + 5) {
              toPeel.push(pIdx);
              continue;
            }
            // Lower shoe, boot & pant cuff halo trim (neutral gray floor haze + cool blue-gray shadow edge)
            if (
              inLowerShoeZone &&
              !isSkin &&
              !isProt &&
              !bridgesThinStiletto &&
              lum >= 82 &&
              lum <= floorCapLum &&
              ((chromaSpan <= maxLowerErodeSpan && chromaDiff <= 16 && (minD < 74 || (bg8 >= 5 && minD < 110))) ||
                (isCoolShadow && minD < 145))
            ) {
              toPeel.push(pIdx);
              continue;
            }
            // Stray neutral outer rim dust sticking out with >= 3 cardinal bg neighbors
            if (
              !isSkin &&
              !isProt &&
              !bridgesThinStiletto &&
              bg4 >= 3 &&
              lum >= 88 &&
              lum <= floorCapLum + 4 &&
              (chromaSpan <= maxLowerErodeSpan || isCoolShadow) &&
              minD < 115
            ) {
              toPeel.push(pIdx);
              continue;
            }
          } else if (erodePass === 1) {
            // Pass 2: Trim protruding 1px neutral/cool halo spikes without chewing footwear or socks
            if (
              !isSkin &&
              !isProt &&
              !bridgesThinStiletto &&
              bg8 >= 6 &&
              lum >= 82 &&
              lum <= floorCapLum &&
              (chromaSpan <= maxLowerErodeSpan || isCoolShadow) &&
              minD < 110
            ) {
              toPeel.push(pIdx);
              continue;
            }
            if (
              inLowerShoeZone &&
              !isSkin &&
              !isProt &&
              !bridgesThinStiletto &&
              lum >= 84 &&
              lum <= floorCapLum &&
              ((chromaSpan <= maxLowerErodeSpan && chromaDiff <= 14 && bg8 >= 5 && minD < 82) ||
                (isCoolShadow && bg8 >= 4 && minD < 135))
            ) {
              toPeel.push(pIdx);
              continue;
            }
            if (!isProt && !bridgesThinStiletto && bg8 >= 5 && minD < 46 && chromaDiff <= 16) {
              toPeel.push(pIdx);
            }
          } else {
            // Pass 3 (Shoe-Sole Matte Choker, strictly y > 78%):
            // Strips lingering 1px white/gray/blue-gray contact-shadow halos directly under & beside
            // shoe soles, heels, and laces while preserving crisp dark soles, white boots, and thin stilettos.
            if (isSkin || bridgesThinStiletto) continue;
            const hasBgBelow = bgMask[pIdx + origW] === 1;
            const aboveIdx = (pIdx - origW) * 4;
            const aboveLum = (data[aboveIdx] + data[aboveIdx + 1] + data[aboveIdx + 2]) / 3;
            const hasDarkSoleAbove = bgMask[pIdx - origW] === 0 && aboveLum < lum - 26;

            if (
              !isProt &&
              lum >= 78 &&
              lum <= floorCapLum + 8 &&
              ((chromaSpan <= maxLowerErodeSpan && minD < 78 && (hasBgBelow || bg8 >= 4)) ||
                (isCoolShadow && minD < 135))
            ) {
              toPeel.push(pIdx);
              continue;
            }
            // Bright white/light-gray anti-aliased fringe sitting directly beneath a dark shoe sole
            if (
              hasBgBelow &&
              hasDarkSoleAbove &&
              chromaSpan <= 18 &&
              r <= b + 5 &&
              lum >= 132 &&
              lum <= Math.max(floorCapLum + 24, 232) &&
              minD < 135
            ) {
              toPeel.push(pIdx);
            }
          }
        }
      }
      for (let k = 0; k < toPeel.length; k++) {
        bgMask[toPeel[k]] = 1;
      }
    }

    // 3c. Global connected-component speck/dust pruner:
    // Eliminates ALL detached white speckles, floor shadow fragments, and stray gray/blue cutout islands
    // around shoes, boots, pant cuffs, and hair while preserving 100% of the main character body!
    {
      const visComp = new Uint8Array(totalPx);
      const compQueue = new Int32Array(totalPx);
      const components: { pixels: number[]; maxY: number; touchesOuterSide: boolean }[] = [];
      let largestLen = 0;
      const lowerZoneY = Math.floor(origH * 0.68);

      for (let s = 0; s < totalPx; s++) {
        if (bgMask[s] === 1 || visComp[s] === 1) continue;
        let qh = 0;
        let qt = 0;
        visComp[s] = 1;
        compQueue[qt++] = s;
        let compMaxY = (s / origW) | 0;
        let touchesOuterSide = false;
        while (qh < qt) {
          const c = compQueue[qh++];
          const cx = c % origW;
          const cy = (c / origW) | 0;
          if (cy > compMaxY) compMaxY = cy;
          if (cx === 0 || cx === origW - 1) touchesOuterSide = true;
          if (cx > 0 && bgMask[c - 1] === 0 && visComp[c - 1] === 0) {
            visComp[c - 1] = 1;
            compQueue[qt++] = c - 1;
          }
          if (cx < origW - 1 && bgMask[c + 1] === 0 && visComp[c + 1] === 0) {
            visComp[c + 1] = 1;
            compQueue[qt++] = c + 1;
          }
          if (cy > 0 && bgMask[c - origW] === 0 && visComp[c - origW] === 0) {
            visComp[c - origW] = 1;
            compQueue[qt++] = c - origW;
          }
          if (cy < origH - 1 && bgMask[c + origW] === 0 && visComp[c + origW] === 0) {
            visComp[c + origW] = 1;
            compQueue[qt++] = c + origW;
          }
        }
        if (qt > largestLen) largestLen = qt;
        const pixels = Array.from(compQueue.subarray(0, qt));
        components.push({ pixels, maxY: compMaxY, touchesOuterSide });
      }

      if (largestLen > 500) {
        for (const comp of components) {
          const sz = comp.pixels.length;
          if (sz === largestLen) continue;
          const isLowerSpeck = comp.maxY >= lowerZoneY && sz < 280;
          const isGeneralSpeck = sz < 64;
          let isDetachedFloorIsland = false;
          if (
            !isLowerSpeck &&
            ((comp.maxY >= lowerZoneY && sz < 1200) || (comp.touchesOuterSide && sz < 2400))
          ) {
            let sumLum = 0;
            let sumSpan = 0;
            for (let k = 0; k < sz; k++) {
              const ci = comp.pixels[k] * 4;
              const cr = data[ci];
              const cg = data[ci + 1];
              const cb = data[ci + 2];
              sumLum += (cr + cg + cb) / 3;
              sumSpan += Math.max(cr, cg, cb) - Math.min(cr, cg, cb);
            }
            const avgLum = sumLum / sz;
            const avgSpan = sumSpan / sz;
            if (avgLum >= 82 && avgSpan <= 28) {
              isDetachedFloorIsland = true;
            }
          }
          if (isLowerSpeck || isGeneralSpeck || isDetachedFloorIsland) {
            for (let k = 0; k < sz; k++) {
              bgMask[comp.pixels[k]] = 1;
            }
          }
        }
      }
    }

    // 3d. Enclosed hoop-earring & ear-side studio backdrop pocket removal:
    // Removes trapped studio-wall pixels inside closed gold/silver hoop earrings (and dark braid-framed hoops)
    // without touching eyes, teeth, white collars, fur coats, silver hair, or breaking thin metallic hoop rings.
    if (useStudioEdgeFlood) {
      const earFaceCx =
        unified3DMouth
          ? origW * unified3DMouth.x
          : stylized3DMouth
            ? origW * stylized3DMouth.x
            : faceOrigPxX;
      const earMouthY =
        unified3DMouth
          ? origH * unified3DMouth.y
          : stylized3DMouth
            ? origH * stylized3DMouth.y
            : origH * prior.origMouthY;
      const earMinY = Math.max(2, Math.floor(earMouthY - origH * 0.038));
      const earMaxY = Math.min(origH - 3, Math.ceil(earMouthY + origH * 0.056));
      const earMinX = Math.max(2, Math.floor(earFaceCx - origW * 0.145));
      const earMaxX = Math.min(origW - 3, Math.ceil(earFaceCx + origW * 0.145));
      const minEarDx = origW * 0.036;
      const maxEarDx = origW * 0.138;
      const maxHoopW = Math.max(22, Math.round(origW * 0.034));
      const maxHoopH = Math.max(56, Math.round(origH * 0.048));
      const thinRimMaxPx = Math.max(12, Math.round(origW * 0.018));
      const braidRimMaxPx = Math.max(26, Math.round(origW * 0.046));
      const expectedWallBlueBias = Math.max(upperWallB - upperWallR, topCenterB - topCenterR);

      const isEarringStudioPixel = (pIdx: number, x: number, y: number): boolean => {
        if (bgMask[pIdx] === 1) return false;
        const i = pIdx * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const br = rowBgR[y];
        const bg = rowBgG[y];
        const bb = rowBgB[y];
        const lum = (r + g + b) / 3;
        const rowLum = (br + bg + bb) / 3;
        if (lum < Math.max(138, rowLum - 36) || lum > Math.min(248, rowLum + 24)) return false;
        if (r > b + 2) return false;
        if (expectedWallBlueBias >= 6 && b < r + Math.max(2, expectedWallBlueBias * 0.42)) {
          return false;
        }
        const distRow = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
        const distWall =
          Math.abs(r - upperWallR) + Math.abs(g - upperWallG) + Math.abs(b - upperWallB);
        const distTop =
          Math.abs(r - topCenterR) + Math.abs(g - topCenterG) + Math.abs(b - topCenterB);
        const minDist = Math.min(distRow, distWall, distTop);
        if (isProtectedForeground(r, g, b, br, bg, bb, minDist, x, y)) return false;
        const chromaDiff = Math.abs(r - g - (br - bg)) + Math.abs(g - b - (bg - bb));
        return minDist <= 34 && chromaDiff <= 18;
      };

      const visEar = new Uint8Array(totalPx);
      const earCompBuf: number[] = [];
      const removedEarPockets: number[] = [];

      for (let y = earMinY; y < earMaxY; y++) {
        for (let x = earMinX; x <= earMaxX; x++) {
          const startIdx = y * origW + x;
          if (visEar[startIdx] === 1 || !isEarringStudioPixel(startIdx, x, y)) continue;

          earCompBuf.length = 0;
          let head = 0;
          let sumDist = 0;
          let minCompDist = Infinity;
          let x0 = x;
          let x1 = x;
          let y0 = y;
          let y1 = y;
          let touchesYBound = false;
          visEar[startIdx] = 1;
          earCompBuf.push(startIdx);

          while (head < earCompBuf.length) {
            const cur = earCompBuf[head++];
            const cx = cur % origW;
            const cy = (cur / origW) | 0;
            if (cy <= earMinY || cy >= earMaxY - 1) touchesYBound = true;
            if (cx < x0) x0 = cx;
            if (cx > x1) x1 = cx;
            if (cy < y0) y0 = cy;
            if (cy > y1) y1 = cy;
            const ci = cur * 4;
            const d = Math.min(
              Math.abs(data[ci] - rowBgR[cy]) +
                Math.abs(data[ci + 1] - rowBgG[cy]) +
                Math.abs(data[ci + 2] - rowBgB[cy]),
              Math.abs(data[ci] - upperWallR) +
                Math.abs(data[ci + 1] - upperWallG) +
                Math.abs(data[ci + 2] - upperWallB),
              Math.abs(data[ci] - topCenterR) +
                Math.abs(data[ci + 1] - topCenterG) +
                Math.abs(data[ci + 2] - topCenterB)
            );
            sumDist += d;
            if (d < minCompDist) minCompDist = d;

            const nbs = [cur - 1, cur + 1, cur - origW, cur + origW];
            for (const nb of nbs) {
              const nx = nb % origW;
              const ny = (nb / origW) | 0;
              if (nx < earMinX || nx > earMaxX || ny < earMinY || ny >= earMaxY) continue;
              if (visEar[nb] === 0 && isEarringStudioPixel(nb, nx, ny)) {
                visEar[nb] = 1;
                earCompBuf.push(nb);
              }
            }
          }

          if (touchesYBound) continue;
          const sz = earCompBuf.length;
          const cw = x1 - x0 + 1;
          const chH = y1 - y0 + 1;
          const avgDist = sumDist / sz;
          const midX = (x0 + x1) * 0.5;
          const absDx = Math.abs(midX - earFaceCx);

          if (sz < 16 || sz > 1400) continue;
          if (absDx < minEarDx || absDx > maxEarDx) continue;
          if (cw > maxHoopW || chH > maxHoopH) continue;
          if (chH < cw * 1.15) continue;
          if (avgDist > 20 || minCompDist > 10) continue;

          // Verify thin metallic hoop rim (or dark hair braid) separates this pocket from exterior bgMask
          const side = midX < earFaceCx ? -1 : 1;
          const sampleRows = [
            Math.round(y0 + (y1 - y0) * 0.35),
            Math.round(y0 + (y1 - y0) * 0.5),
            Math.round(y0 + (y1 - y0) * 0.65),
          ];
          let bestDist = Infinity;
          let bestRayLum = 255;
          for (const ry of sampleRows) {
            let sumLum = 0;
            let cntLum = 0;
            for (let step = 1; step <= braidRimMaxPx; step++) {
              const sx = side < 0 ? x0 - step : x1 + step;
              if (sx < 0 || sx >= origW) break;
              if (bgMask[ry * origW + sx] === 1) {
                const rayLum = cntLum > 0 ? sumLum / cntLum : 0;
                if (step < bestDist) {
                  bestDist = step;
                  bestRayLum = rayLum;
                }
                break;
              }
              const si = (ry * origW + sx) * 4;
              sumLum += (data[si] + data[si + 1] + data[si + 2]) / 3;
              cntLum++;
            }
          }

          const isThinMetallicRim = bestDist <= thinRimMaxPx;
          const isDarkBraidRim =
            bestDist <= braidRimMaxPx && bestRayLum < 115 && avgDist <= 14 && minCompDist <= 6;
          if (!isThinMetallicRim && !isDarkBraidRim) continue;

          for (let k = 0; k < sz; k++) {
            const idx = earCompBuf[k];
            bgMask[idx] = 1;
            removedEarPockets.push(idx);
          }
        }
      }

      // Clean 1px studio anti-aliasing fringe inside the punched earring pocket without breaking thin hoop rims,
      // and tag adjacent metallic hoop pixels in earringRimMask so Step 4 keeps thin rings unbroken.
      if (removedEarPockets.length > 0) {
        const innerPeel: number[] = [];
        const checkedNb = new Uint8Array(totalPx);
        for (let k = 0; k < removedEarPockets.length; k++) {
          const p = removedEarPockets[k];
          const px = p % origW;
          const py = (p / origW) | 0;
          for (let dy = -1; dy <= 1; dy++) {
            const ny = py + dy;
            if (ny <= 1 || ny >= origH - 2) continue;
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = px + dx;
              if (nx <= 1 || nx >= origW - 2) continue;
              const nb = ny * origW + nx;
              if (bgMask[nb] === 1 || checkedNb[nb] === 1) continue;
              checkedNb[nb] = 1;

              const ni = nb * 4;
              const r = data[ni];
              const g = data[ni + 1];
              const b = data[ni + 2];
              const br = rowBgR[ny];
              const bg = rowBgG[ny];
              const bb = rowBgB[ny];
              const lum = (r + g + b) / 3;
              const rowLum = (br + bg + bb) / 3;
              const minD = Math.min(
                Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb),
                Math.abs(r - upperWallR) + Math.abs(g - upperWallG) + Math.abs(b - upperWallB),
                Math.abs(r - topCenterR) + Math.abs(g - topCenterG) + Math.abs(b - topCenterB)
              );
              const chromaDiff = Math.abs(r - g - (br - bg)) + Math.abs(g - b - (bg - bb));
              const isSkin = isSkinLikePixel(r, g, b, ny, nx);
              const isProt = isProtectedForeground(r, g, b, br, bg, bb, minD, nx, ny);

              // Structural thin-rim bridge check: never peel a pixel that has background on opposite sides
              const bridgesHoriz =
                (bgMask[nb - 1] === 1 || bgMask[nb - 2] === 1) &&
                (bgMask[nb + 1] === 1 || bgMask[nb + 2] === 1);
              const bridgesVert =
                (bgMask[nb - origW] === 1 || bgMask[nb - origW * 2] === 1) &&
                (bgMask[nb + origW] === 1 || bgMask[nb + origW * 2] === 1);

              if (
                !bridgesHoriz &&
                !bridgesVert &&
                !isSkin &&
                !isProt &&
                lum >= Math.max(126, rowLum - 40) &&
                minD < 58 &&
                chromaDiff <= 22 &&
                r <= b + 5
              ) {
                innerPeel.push(nb);
              }
            }
          }
        }
        for (let k = 0; k < innerPeel.length; k++) {
          bgMask[innerPeel[k]] = 1;
          removedEarPockets.push(innerPeel[k]);
        }

        // Protect ONLY crisp 1px metallic/dark/warm hoop rim pixels bordering punched pockets (never 2px studio-grey halo air)
        for (let k = 0; k < removedEarPockets.length; k++) {
          const p = removedEarPockets[k];
          const px = p % origW;
          const py = (p / origW) | 0;
          for (let dy = -1; dy <= 1; dy++) {
            const ny = py + dy;
            if (ny < 0 || ny >= origH) continue;
            for (let dx = -1; dx <= 1; dx++) {
              const nx = px + dx;
              if (nx < 0 || nx >= origW) continue;
              const nb = ny * origW + nx;
              if (bgMask[nb] === 1 || earringRimMask[nb] === 1) continue;
              const ni = nb * 4;
              const r = data[ni];
              const g = data[ni + 1];
              const b = data[ni + 2];
              const lum = (r + g + b) / 3;
              const chromaSpan = Math.max(r, g, b) - Math.min(r, g, b);
              const minD = Math.min(
                Math.abs(r - rowBgR[ny]) + Math.abs(g - rowBgG[ny]) + Math.abs(b - rowBgB[ny]),
                Math.abs(r - upperWallR) + Math.abs(g - upperWallG) + Math.abs(b - upperWallB),
                Math.abs(r - topCenterR) + Math.abs(g - topCenterG) + Math.abs(b - topCenterB)
              );
              const isWarmMetallicOrDark =
                lum < 142 || (chromaSpan >= 18 && r > b + 6 && minD >= 56);
              if (isWarmMetallicOrDark && minD >= 58) {
                earringRimMask[nb] = 1;
              }
            }
          }
        }
      }
    }
  }

  // 4. Smooth anti-aliased edge smoothing + foreground-neighbor color decontamination
  // (NEVER subtracts cool blue backdrop RGB -> ZERO yellow/green edge halos around hair, skin, or boots!)
  const origRgb = !isNativeTransparentPng ? new Uint8ClampedArray(data) : null;
  const isBoundary = new Uint8Array(totalPx);
  if (!isNativeTransparentPng) {
    for (let y = 0; y < origH; y++) {
      for (let x = 0; x < origW; x++) {
        const pIdx = y * origW + x;
        if (bgMask[pIdx] === 1) continue;
        if (
          (x > 0 && bgMask[pIdx - 1] === 1) ||
          (x < origW - 1 && bgMask[pIdx + 1] === 1) ||
          (y > 0 && bgMask[pIdx - origW] === 1) ||
          (y < origH - 1 && bgMask[pIdx + origW] === 1) ||
          (x > 0 && y > 0 && bgMask[pIdx - origW - 1] === 1) ||
          (x < origW - 1 && y > 0 && bgMask[pIdx - origW + 1] === 1) ||
          (x > 0 && y < origH - 1 && bgMask[pIdx + origW - 1] === 1) ||
          (x < origW - 1 && y < origH - 1 && bgMask[pIdx + origW + 1] === 1)
        ) {
          isBoundary[pIdx] = 1;
        }
      }
    }
  }

  const sampleInteriorFgColor = (
    cx: number,
    cy: number,
    radius: number
  ): [number, number, number] | null => {
    if (!origRgb) return null;
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let cnt = 0;
    for (let dy = -radius; dy <= radius; dy++) {
      const ny = cy + dy;
      if (ny < 0 || ny >= origH) continue;
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = cx + dx;
        if (nx < 0 || nx >= origW) continue;
        const np = ny * origW + nx;
        if (bgMask[np] === 0 && isBoundary[np] === 0) {
          const ni = np * 4;
          sr += origRgb[ni];
          sg += origRgb[ni + 1];
          sb += origRgb[ni + 2];
          cnt++;
        }
      }
    }
    return cnt > 0 ? [sr / cnt, sg / cnt, sb / cnt] : null;
  };

  let minX = origW;
  let minY = origH;
  let maxX = 0;
  let maxY = 0;
  const alphaFloor = isNativeTransparentPng ? 18 : 56;

  for (let y = 0; y < origH; y++) {
    const br = rowBgR[y];
    const bg = rowBgG[y];
    const bb = rowBgB[y];

    for (let x = 0; x < origW; x++) {
      const pIdx = y * origW + x;
      const i = pIdx * 4;
      if (bgMask[pIdx] === 1) {
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
        data[i + 3] = 0;
        continue;
      }

      if (isNativeTransparentPng) {
        const a = data[i + 3];
        if (a < 28) {
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
          data[i + 3] = 0;
          continue;
        }
        // Defringe semi-transparent white/off-white anti-aliased edge pixels on native PNGs too
        if (a < 225) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = (r + g + b) / 3;
          const chromaSpan = Math.max(r, g, b) - Math.min(r, g, b);
          if (lum >= 188 && chromaSpan <= 24 && a < 165) {
            data[i] = 0;
            data[i + 1] = 0;
            data[i + 2] = 0;
            data[i + 3] = 0;
            continue;
          }
        }
      } else if (isBoundary[pIdx] === 1 && origRgb) {
        let bgNeighbors = 0;
        if (x > 0 && bgMask[pIdx - 1] === 1) bgNeighbors += 2;
        if (x < origW - 1 && bgMask[pIdx + 1] === 1) bgNeighbors += 2;
        if (y > 0 && bgMask[pIdx - origW] === 1) bgNeighbors += 2;
        if (y < origH - 1 && bgMask[pIdx + origW] === 1) bgNeighbors += 2;
        if (x > 0 && y > 0 && bgMask[pIdx - origW - 1] === 1) bgNeighbors += 1;
        if (x < origW - 1 && y > 0 && bgMask[pIdx - origW + 1] === 1) bgNeighbors += 1;
        if (x > 0 && y < origH - 1 && bgMask[pIdx + origW - 1] === 1) bgNeighbors += 1;
        if (x < origW - 1 && y < origH - 1 && bgMask[pIdx + origW + 1] === 1) bgNeighbors += 1;

        const r = origRgb[i];
        const g = origRgb[i + 1];
        const b = origRgb[i + 2];
        const lum = (r + g + b) / 3;
        const inShoeDefringeZone = y > origH * 0.74;
        const distFloor = inShoeDefringeZone
          ? Math.abs(r - floorRefR) + Math.abs(g - floorRefG) + Math.abs(b - floorRefB)
          : Infinity;
        const minD = Math.min(
          Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb),
          Math.abs(r - upperWallR) + Math.abs(g - upperWallG) + Math.abs(b - upperWallB),
          Math.abs(r - topCenterR) + Math.abs(g - topCenterG) + Math.abs(b - topCenterB),
          distFloor
        );
        const isProt = isProtectedForeground(r, g, b, br, bg, bb, minD, x, y, inShoeDefringeZone);
        const isEarringRim = earringRimMask[pIdx] === 1;
        const isSkinPx = isSkinLikePixel(r, g, b, y, x);
        const chromaSpan = Math.max(r, g, b) - Math.min(r, g, b);
        const isCoolShadow = isCoolStudioShadowHue(r, g, b, br, bg, bb, y);
        const hasBgBelow = y < origH - 1 && bgMask[pIdx + origW] === 1;
        const bridgesThinStiletto =
          inShoeDefringeZone &&
          lum < 168 &&
          x >= 3 &&
          x < origW - 3 &&
          (bgMask[pIdx - 1] === 1 || bgMask[pIdx - 2] === 1 || bgMask[pIdx - 3] === 1) &&
          (bgMask[pIdx + 1] === 1 || bgMask[pIdx + 2] === 1 || bgMask[pIdx + 3] === 1);

        if (
          (!isProt &&
            !isEarringRim &&
            !bridgesThinStiletto &&
            (minD < (inShoeDefringeZone ? 66 : 48) || (isCoolShadow && minD < 130))) ||
          (!isEarringRim && !bridgesThinStiletto && bgNeighbors >= 10 && !isSkinPx) ||
          (inShoeDefringeZone &&
            !isEarringRim &&
            !bridgesThinStiletto &&
            !isSkinPx &&
            hasBgBelow &&
            !isProt &&
            chromaSpan <= 24 &&
            r <= b + 6 &&
            lum >= 82 &&
            minD < 98)
        ) {
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
          data[i + 3] = 0;
          continue;
        }

        const tDist = Math.min(1, Math.max(0, (minD - (inShoeDefringeZone ? 44 : 32)) / 62));
        const smoothDist = tDist * tDist * (3 - 2 * tDist);
        const neighborFactor = Math.max(0.24, 1 - bgNeighbors * 0.075);
        let fgAlpha = isEarringRim
          ? Math.min(1, Math.max(0.72, neighborFactor))
          : isProt
            ? Math.min(1, Math.max(0.45, neighborFactor))
            : Math.min(1, Math.max(0.16, smoothDist * neighborFactor));

        // Extend clean interior foreground RGB into the anti-aliased edge pixel and strip 1px white/off-white
        // studio fringe around shoe soles, heels, laces, hair, and clothing edges (never touches white garments
        // because genuine white fabric has high intLum so lum > intLum + 20 is false).
        const interior = sampleInteriorFgColor(x, y, 2) || sampleInteriorFgColor(x, y, 3);
        if (interior) {
          const intLum = (interior[0] + interior[1] + interior[2]) / 3;
          const looksBrightHalo = lum > intLum + 5 && (minD < 160 || chromaSpan <= 30);

          // Universal white / off-white outer fringe stripper (shoes, heels, laces, hair & dark clothing edges)
          if (
            !isEarringRim &&
            !isSkinPx &&
            !bridgesThinStiletto &&
            chromaSpan <= 24 &&
            r <= b + 6 &&
            lum >= 152 &&
            lum > intLum + 20 &&
            minD < 165
          ) {
            if (inShoeDefringeZone || hasBgBelow || bgNeighbors >= 4 || lum > intLum + 36) {
              data[i] = 0;
              data[i + 1] = 0;
              data[i + 2] = 0;
              data[i + 3] = 0;
              continue;
            }
            fgAlpha *= 0.45;
          }

          // Aggressive shoe-sole matte choker for mid-gray & light-gray contact rims around soles & laces
          if (
            inShoeDefringeZone &&
            !isEarringRim &&
            !isSkinPx &&
            !bridgesThinStiletto &&
            chromaSpan <= 24 &&
            r <= b + 6 &&
            lum > intLum + 18 &&
            minD < 155
          ) {
            if (hasBgBelow || bgNeighbors >= 4) {
              data[i] = 0;
              data[i + 1] = 0;
              data[i + 2] = 0;
              data[i + 3] = 0;
              continue;
            }
            fgAlpha *= 0.45;
          }

          // Skin-edge white/peachy-white background blend stripper (removes white halo along bare shoulders, arms & faces)
          if (
            isSkinPx &&
            !isEarringRim &&
            ((r >= 220 && g >= 212 && b >= 200 && lum > intLum + 20) ||
              (lum >= 202 && lum > intLum + 28))
          ) {
            if (bgNeighbors >= 4 || lum >= 224 || lum > intLum + 38) {
              data[i] = 0;
              data[i + 1] = 0;
              data[i + 2] = 0;
              data[i + 3] = 0;
              continue;
            }
            fgAlpha *= 0.55;
            data[i] = Math.round(r + (interior[0] - r) * 0.96);
            data[i + 1] = Math.round(g + (interior[1] - g) * 0.96);
            data[i + 2] = Math.round(b + (interior[2] - b) * 0.96);
          } else {
            const blendW = looksBrightHalo
              ? inShoeDefringeZone
                ? 0.99
                : 0.96
              : Math.min(0.96, Math.max(1 - fgAlpha * 0.85, 0.58));
            data[i] = Math.round(r + (interior[0] - r) * blendW);
            data[i + 1] = Math.round(g + (interior[1] - g) * blendW);
            data[i + 2] = Math.round(b + (interior[2] - b) * blendW);
          }
        }
        data[i + 3] = Math.round(fgAlpha * 255);
      } else {
        // 2nd-ring 1–2px JPEG white-fringe stripper & interior foreground color decontamination
        if (origRgb) {
          const touchesBoundary =
            (x > 0 && isBoundary[pIdx - 1] === 1) ||
            (x < origW - 1 && isBoundary[pIdx + 1] === 1) ||
            (y > 0 && isBoundary[pIdx - origW] === 1) ||
            (y < origH - 1 && isBoundary[pIdx + origW] === 1);
          if (touchesBoundary) {
            const r = origRgb[i];
            const g = origRgb[i + 1];
            const b = origRgb[i + 2];
            const lum = (r + g + b) / 3;
            const chromaSpan = Math.max(r, g, b) - Math.min(r, g, b);
            const inShoeDefringeZone = y > origH * 0.74;
            const distFloor = inShoeDefringeZone
              ? Math.abs(r - floorRefR) + Math.abs(g - floorRefG) + Math.abs(b - floorRefB)
              : Infinity;
            const minD = Math.min(
              Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb),
              Math.abs(r - upperWallR) + Math.abs(g - upperWallG) + Math.abs(b - upperWallB),
              Math.abs(r - topCenterR) + Math.abs(g - topCenterG) + Math.abs(b - topCenterB),
              distFloor
            );
            const isEarringRim = earringRimMask[pIdx] === 1;
            const isSkinPx = isSkinLikePixel(r, g, b, y, x);
            if ((minD < (inShoeDefringeZone ? 160 : 125) || chromaSpan <= 28) && !isSkinPx && !isEarringRim) {
              const interior = sampleInteriorFgColor(x, y, 2) || sampleInteriorFgColor(x, y, 3);
              if (interior) {
                const intLum = (interior[0] + interior[1] + interior[2]) / 3;
                // 2nd-pixel white fringe erosion directly around dark shoe soles, heels, and laces
                if (
                  inShoeDefringeZone &&
                  chromaSpan <= 22 &&
                  r <= b + 6 &&
                  lum >= 162 &&
                  lum > intLum + 28 &&
                  minD < 145
                ) {
                  data[i] = 0;
                  data[i + 1] = 0;
                  data[i + 2] = 0;
                  data[i + 3] = 0;
                  continue;
                }
                const haloDelta = inShoeDefringeZone ? 6 : 8;
                if (lum > intLum + haloDelta) {
                  const blend2 = inShoeDefringeZone ? 0.92 : 0.84;
                  data[i] = Math.round(r + (interior[0] - r) * blend2);
                  data[i + 1] = Math.round(g + (interior[1] - g) * blend2);
                  data[i + 2] = Math.round(b + (interior[2] - b) * blend2);
                }
              }
            }
          }
        }
        data[i + 3] = 255;
      }

      // 4A. Automatic Altercation / Sleepwear Dangling Earring Removal (hoops & drops off!)
      if (
        wardrobeSpec?.removeDanglingEarrings &&
        y > eyeOrigPxY + eyeOrigHalfSpanPx * 0.32 &&
        y < neckOrigPxY + origH * 0.025 &&
        data[i + 3] >= 120
      ) {
        const dxEar = Math.abs(x - faceOrigPxX);
        if (dxEar >= eyeOrigHalfSpanPx * 1.48 && dxEar <= eyeOrigHalfSpanPx * 3.45) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = (r + g + b) / 3;
          const isBrightMetallicOrWhiteHoop =
            (lum > 142 && !isSkinLikePixel(r, g, b, y, x)) ||
            (r > 165 && g > 130 && b < g - 16 && lum > 118);
          if (isBrightMetallicOrWhiteHoop) {
            const hasNearbyBg =
              (x > 3 && bgMask[pIdx - 3] === 1) ||
              (x < origW - 4 && bgMask[pIdx + 3] === 1) ||
              y > eyeOrigPxY + eyeOrigHalfSpanPx * 0.9;
            if (hasNearbyBg) {
              data[i] = 0;
              data[i + 1] = 0;
              data[i + 2] = 0;
              data[i + 3] = 0;
              bgMask[pIdx] = 1;
              continue;
            }
          }
        }
      }

      if (data[i + 3] < alphaFloor) {
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
        data[i + 3] = 0;
      }

      if (data[i + 3] >= alphaFloor) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // 4B. Global 2-Pass White / Cool-Grey Studio Halo & Skin-Fringe Edge Defringe + Smooth Anti-Aliased Rim Pass:
  // Strips semi-transparent and 1–2px light/cool-grey/peachy-white studio fringe bordering transparency across
  // hair, hoop earrings, bare shoulders, upper arms, faces, dark outfits, and shoes (Carmen, Roxy, Brielle, Khalil,
  // and all G1–G4 cast) without eating into genuine interior white clothing/sneakers, then applies smooth
  // coverage-based anti-aliasing + interior RGB decontamination so zero white halo or jagged stair-steps remain.
  {
    const stripMask = new Uint8Array(totalPx);
    const isVisibleAt = (px: number, py: number): boolean => {
      if (px < 0 || px >= origW || py < 0 || py >= origH) return false;
      return data[(py * origW + px) * 4 + 3] >= alphaFloor;
    };
    const isSolidOpaqueAt = (px: number, py: number): boolean => {
      if (px < 0 || px >= origW || py < 0 || py >= origH) return false;
      return data[(py * origW + px) * 4 + 3] >= 232;
    };

    for (let pass = 0; pass < 2; pass++) {
      stripMask.fill(0);
      for (let y = 0; y < origH; y++) {
        const br = rowBgR[y];
        const bg = rowBgG[y];
        const bb = rowBgB[y];
        const rowBgLum = (br + bg + bb) / 3;
        for (let x = 0; x < origW; x++) {
          const pIdx = y * origW + x;
          const i = pIdx * 4;
          const a = data[i + 3];
          if (a < alphaFloor) continue;

          const isSemiTransparent = a < 240;

          // Count transparent 8-neighbors to detect silhouette edges
          let transparentNeighbors = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              if (!isVisibleAt(x + dx, y + dy)) transparentNeighbors++;
            }
          }
          if (transparentNeighbors === 0 && !isSemiTransparent) continue;

          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = (r + g + b) / 3;
          const chromaSpan = Math.max(r, g, b) - Math.min(r, g, b);

          // Immediately strip semi-transparent white / light-grey studio fringe pixels
          if (
            isSemiTransparent &&
            ((r > 212 && g > 212 && b > 212) || (lum >= 184 && chromaSpan <= 24 && a < 210))
          ) {
            stripMask[pIdx] = 1;
            continue;
          }

          // Zap isolated 1px stray bright/cool-grey fringe specks protruding on hair, earrings, or shoes
          if (transparentNeighbors >= 6 && lum >= 132 && chromaSpan <= 36) {
            stripMask[pIdx] = 1;
            continue;
          }

          // Sample strictly interior opaque pixels within radius 3 to distinguish real white clothes/sneakers
          // from skin tones (shoulders/arms/faces), dark hair/heels, hoop earrings, and colored clothing
          let darkIntLum = 255;
          let sumIntLum = 0;
          let sumIntChroma = 0;
          let intCount = 0;
          for (let dy = -3; dy <= 3; dy++) {
            for (let dx = -3; dx <= 3; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = x + dx;
              const ny = y + dy;
              if (!isSolidOpaqueAt(nx, ny)) continue;
              const nIsInterior =
                isSolidOpaqueAt(nx - 1, ny) &&
                isSolidOpaqueAt(nx + 1, ny) &&
                isSolidOpaqueAt(nx, ny - 1) &&
                isSolidOpaqueAt(nx, ny + 1);
              if (!nIsInterior) continue;
              const ni = (ny * origW + nx) * 4;
              const nr = data[ni];
              const ng = data[ni + 1];
              const nb = data[ni + 2];
              const nLum = (nr + ng + nb) / 3;
              const nChroma = Math.max(nr, ng, nb) - Math.min(nr, ng, nb);
              if (nLum < darkIntLum) darkIntLum = nLum;
              sumIntLum += nLum;
              sumIntChroma += nChroma;
              intCount++;
            }
          }

          // Fallback to radius-2 visible neighbors for thin parts (hoop earrings, hair strands, stiletto heels)
          if (intCount === 0) {
            for (let dy = -2; dy <= 2; dy++) {
              for (let dx = -2; dx <= 2; dx++) {
                if (dx === 0 && dy === 0) continue;
                const nx = x + dx;
                const ny = y + dy;
                if (!isVisibleAt(nx, ny)) continue;
                const ni = (ny * origW + nx) * 4;
                const nr = data[ni];
                const ng = data[ni + 1];
                const nb = data[ni + 2];
                const nLum = (nr + ng + nb) / 3;
                const nChroma = Math.max(nr, ng, nb) - Math.min(nr, ng, nb);
                if (nLum < darkIntLum) darkIntLum = nLum;
                sumIntLum += nLum;
                sumIntChroma += nChroma;
                intCount++;
              }
            }
          }

          const foundInt = intCount > 0;
          const avgIntLum = foundInt ? sumIntLum / intCount : 255;
          const avgIntChroma = foundInt ? sumIntChroma / intCount : 0;
          // True when the interior silhouette itself is genuinely white fabric/socks/sneakers
          const isInteriorWhiteGarment = foundInt && avgIntLum >= 202 && avgIntChroma <= 20;

          const distRowBg = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
          const distTopBg =
            Math.abs(r - topCenterR) + Math.abs(g - topCenterG) + Math.abs(b - topCenterB);
          const distUpperBg =
            Math.abs(r - upperWallR) + Math.abs(g - upperWallG) + Math.abs(b - upperWallB);
          const distBg = Math.min(distRowBg, distTopBg, distUpperBg);

          const isNearWhiteRgb = r >= 224 && g >= 224 && b >= 224 && chromaSpan <= 20;
          // Cool/neutral studio-backdrop fringe (#C8CDD4–#EAECEF) blended onto hair, earrings, jackets, or shoes
          const isCoolGreyStudioFringe =
            lum >= 142 &&
            lum <= Math.max(236, rowBgLum + 18) &&
            chromaSpan <= 26 &&
            r <= b + 8 &&
            (distBg <= 95 || (foundInt && darkIntLum < 125 && lum - darkIntLum >= 36));
          // Washed-out skin/shoulder/arm halo where warm skin blends with cool light-grey/white studio backdrop
          const isWarmSkinWhiteHalo =
            r >= 198 &&
            g >= 178 &&
            b >= 162 &&
            lum >= 182 &&
            chromaSpan <= 58 &&
            foundInt &&
            avgIntLum < lum - 16 &&
            (avgIntChroma > chromaSpan + 8 || lum >= 200);
          const isHighWhiteFringe = lum >= 204 && chromaSpan <= 30;
          const isPaleMatteHalo = lum >= 146 && chromaSpan <= 32;

          // Keep thin metallic hoop earrings & stilettos intact while stripping their outer grey studio halo
          const isHighContrastDarkFeature = lum < 96 && distBg >= 120;

          const shouldStrip =
            !isHighContrastDarkFeature &&
            (// 1. Semi-transparent light/washed-out fringe bordering darker skin, hair, clothing, or shoes
            (isSemiTransparent &&
              !isInteriorWhiteGarment &&
              lum >= 164 &&
              foundInt &&
              avgIntLum < lum - 14) ||
            // 2. Cool/neutral grey studio backdrop fringe hugging dark hair, earrings, blazers, or shoes
            (!isInteriorWhiteGarment &&
              isCoolGreyStudioFringe &&
              foundInt &&
              (avgIntLum < lum - 18 || (pass === 0 && distBg <= 58 && transparentNeighbors >= 2))) ||
            // 3. Warm peachy-white or washed-out edge halo along bare shoulders, upper arms, and faces
            (!isInteriorWhiteGarment && isWarmSkinWhiteHalo && (pass === 0 || avgIntLum < 176)) ||
            // 4. Pure/near-white edge pixel hugging any non-white foreground (skin, dark clothing, hair, heels)
            (!isInteriorWhiteGarment &&
              isNearWhiteRgb &&
              ((foundInt && darkIntLum < 218) || (pass === 0 && distBg <= 54))) ||
            // 5. Bright neutral/warm fringe touching darker interior foreground
            (!isInteriorWhiteGarment &&
              isHighWhiteFringe &&
              foundInt &&
              darkIntLum < lum - 20 &&
              (pass === 0 || darkIntLum < 172)) ||
            // 6. Pale gray anti-aliased outline hugging black heels, black pants, dark hair, or shoes
            (!isInteriorWhiteGarment &&
              isPaleMatteHalo &&
              foundInt &&
              darkIntLum < 126 &&
              lum - darkIntLum >= 36) ||
            // 7. On genuine white garments/sneakers, ONLY strip 1px pure studio-backdrop seam on pass 0
            (isInteriorWhiteGarment &&
              pass === 0 &&
              chromaSpan <= 10 &&
              distBg <= 26 &&
              (isSemiTransparent || transparentNeighbors >= 3)));

          if (shouldStrip) {
            stripMask[pIdx] = 1;
          }
        }
      }

      for (let pIdx = 0; pIdx < totalPx; pIdx++) {
        if (stripMask[pIdx] === 1) {
          const i = pIdx * 4;
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
          data[i + 3] = 0;
        }
      }
    }

    // Pass 3: Universal 2-Ring Silhouette RGB Color Decontamination + Smooth Coverage Anti-Aliasing
    // (a) Pulls 1st- and 2nd-ring bright/grey-contaminated edge pixels cleanly toward interior foreground RGB
    //     on BOTH thick shapes (shoulders, hair, clothes, shoes) AND thin details (hoop earrings, hair strands).
    // (b) Applies smooth neighbor-coverage alpha feathering along the outer 1px silhouette so hard stair-steps
    //     become silky anti-aliased edges against dark mansion/rooftop/studio backgrounds.
    const rimAdjustR = new Uint8Array(totalPx);
    const rimAdjustG = new Uint8Array(totalPx);
    const rimAdjustB = new Uint8Array(totalPx);
    const rimAdjustA = new Uint8Array(totalPx);
    const rimAdjustFlag = new Uint8Array(totalPx);

    for (let y = 0; y < origH; y++) {
      const br = rowBgR[y];
      const bg = rowBgG[y];
      const bb = rowBgB[y];
      for (let x = 0; x < origW; x++) {
        const pIdx = y * origW + x;
        const i = pIdx * 4;
        const a = data[i + 3];
        if (a < alphaFloor) continue;

        let cardTrans = 0;
        if (!isVisibleAt(x - 1, y)) cardTrans++;
        if (!isVisibleAt(x + 1, y)) cardTrans++;
        if (!isVisibleAt(x, y - 1)) cardTrans++;
        if (!isVisibleAt(x, y + 1)) cardTrans++;

        let diagTrans = 0;
        if (!isVisibleAt(x - 1, y - 1)) diagTrans++;
        if (!isVisibleAt(x + 1, y - 1)) diagTrans++;
        if (!isVisibleAt(x - 1, y + 1)) diagTrans++;
        if (!isVisibleAt(x + 1, y + 1)) diagTrans++;

        const isOuterRim = cardTrans > 0 || diagTrans > 0;

        // Also detect 2nd-ring pixels sitting 1px inside the outer rim for gentle RGB decontamination
        let isSecondRing = false;
        if (!isOuterRim && a >= 238) {
          isSecondRing =
            !isVisibleAt(x - 2, y) ||
            !isVisibleAt(x + 2, y) ||
            !isVisibleAt(x, y - 2) ||
            !isVisibleAt(x, y + 2);
        }
        if (!isOuterRim && !isSecondRing && a >= 238) continue;

        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const lum = (r + g + b) / 3;
        const chromaSpan = Math.max(r, g, b) - Math.min(r, g, b);

        // Average strictly interior opaque color within radius 3 (keeps skin tones natural and warm!)
        let sr = 0;
        let sg = 0;
        let sb = 0;
        let sc = 0;
        let darkestLum = lum;
        let darkR = r;
        let darkG = g;
        let darkB = b;
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (!isSolidOpaqueAt(nx, ny)) continue;
            const nIsInterior =
              isSolidOpaqueAt(nx - 1, ny) &&
              isSolidOpaqueAt(nx + 1, ny) &&
              isSolidOpaqueAt(nx, ny - 1) &&
              isSolidOpaqueAt(nx, ny + 1);
            if (!nIsInterior) continue;
            const ni = (ny * origW + nx) * 4;
            const nr = data[ni];
            const ng = data[ni + 1];
            const nb = data[ni + 2];
            const nLum = (nr + ng + nb) / 3;
            sr += nr;
            sg += ng;
            sb += nb;
            sc++;
            if (nLum < darkestLum) {
              darkestLum = nLum;
              darkR = nr;
              darkG = ng;
              darkB = nb;
            }
          }
        }

        // Fallback for thin details (hoop earrings, thin hair strands, stiletto heels): sample visible neighbors
        if (sc === 0) {
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = x + dx;
              const ny = y + dy;
              if (!isVisibleAt(nx, ny)) continue;
              const ni = (ny * origW + nx) * 4;
              const nr = data[ni];
              const ng = data[ni + 1];
              const nb = data[ni + 2];
              const nLum = (nr + ng + nb) / 3;
              if (nLum < lum) {
                sr += nr;
                sg += ng;
                sb += nb;
                sc++;
                if (nLum < darkestLum) {
                  darkestLum = nLum;
                  darkR = nr;
                  darkG = ng;
                  darkB = nb;
                }
              }
            }
          }
        }

        let outR = r;
        let outG = g;
        let outB = b;
        let outA = a;
        let modified = false;

        if (sc > 0) {
          const intR = sr / sc;
          const intG = sg / sc;
          const intB = sb / sc;
          const intLum = (intR + intG + intB) / 3;
          const intChroma = Math.max(intR, intG, intB) - Math.min(intR, intG, intB);
          const isInteriorWhiteGarment = intLum >= 202 && intChroma <= 20;
          const distBg =
            Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);

          // Decontaminate bright or studio-grey washed-out edge RGB on outer rim and 2nd ring
          const lumDelta = lum - intLum;
          const isHaloContaminated =
            !isInteriorWhiteGarment &&
            (lumDelta >= (isSecondRing ? 18 : 6) ||
              (isOuterRim && chromaSpan + 10 < intChroma && lum > intLum + 2) ||
              (isOuterRim && distBg <= 88 && lum > intLum + 3));

          if (isHaloContaminated) {
            const targetR = lum - darkestLum >= 36 ? intR * 0.5 + darkR * 0.5 : intR;
            const targetG = lum - darkestLum >= 36 ? intG * 0.5 + darkG * 0.5 : intG;
            const targetB = lum - darkestLum >= 36 ? intB * 0.5 + darkB * 0.5 : intB;
            const pull = isSecondRing
              ? lumDelta >= 32
                ? 0.65
                : 0.42
              : lumDelta >= 28
                ? 0.96
                : 0.88;
            outR = Math.round(r + (targetR - r) * pull);
            outG = Math.round(g + (targetG - g) * pull);
            outB = Math.round(b + (targetB - b) * pull);
            if (isOuterRim) {
              if (lumDelta >= 54) {
                outA = 0;
              } else if (lumDelta >= 26) {
                outA = Math.min(outA, Math.round(a * 0.62));
              }
            }
            modified = true;
          }
        }

        // Smooth anti-aliased edge feathering on the outer 1px silhouette so cutouts never look jagged
        if (isOuterRim && outA >= alphaFloor) {
          const weightedBgExposure = cardTrans * 2 + diagTrans; // 1..12
          const targetEdgeAlpha =
            weightedBgExposure >= 9
              ? Math.round(outA * 0.44)
              : weightedBgExposure >= 6
                ? Math.round(outA * 0.68)
                : weightedBgExposure >= 3
                  ? Math.round(outA * 0.84)
                  : Math.round(outA * 0.93);
          if (targetEdgeAlpha < outA) {
            outA = targetEdgeAlpha;
            modified = true;
          }
        }

        if (modified) {
          rimAdjustR[pIdx] = outR;
          rimAdjustG[pIdx] = outG;
          rimAdjustB[pIdx] = outB;
          rimAdjustA[pIdx] = outA;
          rimAdjustFlag[pIdx] = 1;
        }
      }
    }

    minX = origW;
    maxX = 0;
    minY = origH;
    maxY = 0;
    for (let y = 0; y < origH; y++) {
      for (let x = 0; x < origW; x++) {
        const pIdx = y * origW + x;
        const i = pIdx * 4;
        if (rimAdjustFlag[pIdx] === 1) {
          if (rimAdjustA[pIdx] < alphaFloor) {
            data[i] = 0;
            data[i + 1] = 0;
            data[i + 2] = 0;
            data[i + 3] = 0;
          } else {
            data[i] = rimAdjustR[pIdx];
            data[i + 1] = rimAdjustG[pIdx];
            data[i + 2] = rimAdjustB[pIdx];
            data[i + 3] = rimAdjustA[pIdx];
          }
        }
        if (data[i + 3] >= alphaFloor) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  // Row/column solid-pixel density trim so stray JPEG noise or faint translucent studio floor shadows
  // can NEVER leave empty/shadow padding under shoe soles (which causes characters to float higher than co-stars),
  // while preserving crisp narrow stiletto tips (>= 3 solid opaque pixels wide)!
  const rowSolidCounts = new Int32Array(origH);
  const rowSoleCounts = new Int32Array(origH);
  const colSolidCounts = new Int32Array(origW);
  for (let y = 0; y < origH; y++) {
    const br = rowBgR[y];
    const bg = rowBgG[y];
    const bb = rowBgB[y];
    for (let x = 0; x < origW; x++) {
      const p = (y * origW + x) * 4;
      const a = data[p + 3];
      if (a > 95) {
        rowSolidCounts[y]++;
        colSolidCounts[x]++;
      }
      if (a >= 175) {
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const chromaSpan = Math.max(r, g, b) - Math.min(r, g, b);
        const distBg = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
        const distFloor =
          Math.abs(r - floorRefR) + Math.abs(g - floorRefG) + Math.abs(b - floorRefB);
        const lum = (r + g + b) / 3;
        const rowBgLum = (br + bg + bb) / 3;
        const isFaintFloorShadow =
          y > origH * 0.86 &&
          chromaSpan <= 24 &&
          r <= b + 4 &&
          lum >= 82 &&
          lum < Math.max(rowBgLum, upperWallLum) + 4 &&
          Math.min(distBg, distFloor) < 110;
        if (!isFaintFloorShadow) {
          rowSoleCounts[y]++;
        }
      }
    }
  }
  let denseMinY = 0;
  while (denseMinY < origH - 1 && rowSolidCounts[denseMinY] < 4) denseMinY++;
  let denseMaxY = origH - 1;
  while (denseMaxY > denseMinY && rowSoleCounts[denseMaxY] < 3) denseMaxY--;
  if (denseMaxY <= denseMinY) {
    denseMaxY = origH - 1;
    while (denseMaxY > denseMinY && rowSolidCounts[denseMaxY] < 3) denseMaxY--;
  }
  let denseMinX = 0;
  while (denseMinX < origW - 1 && colSolidCounts[denseMinX] < 4) denseMinX++;
  let denseMaxX = origW - 1;
  while (denseMaxX > denseMinX && colSolidCounts[denseMaxX] < 4) denseMaxX--;

  if (denseMaxX > denseMinX && denseMaxY > denseMinY) {
    minX = denseMinX;
    maxX = denseMaxX;
    minY = denseMinY;
    maxY = denseMaxY;
  }

  ctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = origW - 1;
    maxY = origH - 1;
  }

  const padX = Math.round(origW * 0.035);
  const padTop = Math.round(origH * 0.012);
  const extraTopHeadroom = isUnified3DSprite && !isImpastoSprite ? Math.round(origH * 0.042) : 0;
  const cropX = Math.max(0, minX - padX);
  const cropY = Math.max(0, minY - padTop);
  const cropRight = Math.min(origW - 1, maxX + padX);
  const cropBottom = maxY; // Exact rubber shoe sole / heel contact at bottom!
  const cropW = cropRight - cropX + 1;
  const srcCropH = cropBottom - cropY + 1;
  const cropH = srcCropH + extraTopHeadroom;

  const fullCanvas = createCanvas(cropW, cropH);
  const fullCtx = fullCanvas.getContext('2d', { willReadFrequently: true });
  if (!fullCtx) {
    workCanvas.width = 0;
    workCanvas.height = 0;
    fullCanvas.width = 0;
    fullCanvas.height = 0;
    throw new Error('2D canvas context unavailable for full character rig');
  }
  fullCtx.drawImage(workCanvas, cropX, cropY, cropW, srcCropH, 0, extraTopHeadroom, cropW, srcCropH);

  // 5. Sample skin & lip shading + compute head/neck articulation pivots
  let fullData = fullCtx.getImageData(0, 0, cropW, cropH).data;

  // For stylized 3D & unified 3D renders, derive centered head X directly from the cropped silhouette
  // so off-center legacy 2D priors can never clip a head or voluminous curly hair!
  let computed3DFaceX = cropW * 0.5;
  if (isStudioChromaSprite) {
    let sumX = 0;
    let cntX = 0;
    const hy0 = Math.floor(cropH * 0.04);
    const hy1 = Math.floor(cropH * (isImpastoSprite ? 0.22 : 0.20));
    for (let y = hy0; y <= hy1; y++) {
      for (let x = 0; x < cropW; x++) {
        if (fullData[(y * cropW + x) * 4 + 3] > 140) {
          sumX += x;
          cntX++;
        }
      }
    }
    if (cntX > 40) {
      computed3DFaceX = sumX / cntX;
    }
  }

  // Enhance all pre-matted 3D cast & family renders into cohesive Stylized 3D Semi-Realism
  // (slightly stylized semi-chibi head emphasis + luminous subsurface skin glow, zero outlines!)
  const enhNeckY = extraTopHeadroom + srcCropH * 0.198;
  const enhCutY = Math.max(12, Math.min(cropH - 12, Math.round(enhNeckY)));
  const enhFeather = Math.max(9, Math.round(cropH * 0.024));
  const enhAnchorY = enhCutY + enhFeather * 0.12;
  const didRunSemiChibiEnhancer = isUnified3DSprite && !isImpastoSprite;
  if (didRunSemiChibiEnhancer) {
    applyStylized3DSemiChibiEnhancer(fullCanvas, computed3DFaceX, enhNeckY);
    fullData = fullCtx.getImageData(0, 0, cropW, cropH).data;
  }

  // Exact pixel-verified mouth landmarks transformed cleanly through the 1.16x semi-chibi head scale
  let mappedMouth: { x: number; y: number; w: number } | null = null;
  if (stylized3DMouth) {
    mappedMouth = {
      x: stylized3DMouth.x * origW - cropX,
      y: stylized3DMouth.y * origH - cropY,
      w: stylized3DMouth.w * origW,
    };
  } else if (unified3DMouth) {
    const rawMx = unified3DMouth.x * origW - cropX;
    const rawMy = unified3DMouth.y * origH - cropY + extraTopHeadroom;
    const rawMw = unified3DMouth.w * origW;
    if (didRunSemiChibiEnhancer) {
      mappedMouth = {
        x: computed3DFaceX + (rawMx - computed3DFaceX) * 1.16,
        y: enhAnchorY + (rawMy - enhAnchorY) * 1.16,
        w: rawMw * 1.16,
      };
    } else {
      mappedMouth = { x: rawMx, y: rawMy, w: rawMw };
    }
  }

  // Universal runtime mouth landmark fallback ONLY for sprites without a pixel-verified map
  const autoDetectedMouth =
    !mappedMouth && !hasVerifiedFaceMap
      ? detectUniversalMouthLandmarks(fullData, cropW, cropH)
      : null;
  const useSoftPhotorealLipSync =
    mappedMouth !== null || autoDetectedMouth !== null || isStudioChromaSprite;
  // Universal mouth animation enabled for every character across all scenes and episodes
  const mouthAnimationEnabled = true;

  const approxEyeY = mappedMouth
    ? Math.max(cropH * 0.055, mappedMouth.y - cropH * 0.034)
    : autoDetectedMouth
      ? Math.max(cropH * 0.055, autoDetectedMouth.mouthY - cropH * 0.034)
      : isStudioChromaSprite
        ? cropH * (isImpastoSprite ? 0.145 : 0.115)
        : prior.origEyeY * origH - cropY;
  const approxMouthY = mappedMouth
    ? mappedMouth.y
    : autoDetectedMouth
      ? autoDetectedMouth.mouthY
      : isStudioChromaSprite
        ? cropH * (isImpastoSprite ? 0.195 : 0.155)
        : prior.origMouthY * origH - cropY;

  // Facial Symmetry Auto-Centering:
  // Lock every character's horizontal mouth/face center strictly to the exact 50% X-axis midpoint
  // of their post-enhancer face/head bounding box (deleting all off-center side-of-mouth map offsets!).
  const symmetricFaceCenterX = computeSymmetricFaceCenterX(
    fullData,
    cropW,
    cropH,
    approxEyeY,
    approxMouthY
  );
  const savedMouthCalibration = getMouthCalibration(characterId, resolvedRigId);

  const faceCenterX = symmetricFaceCenterX;
  const eyeY = approxEyeY;
  const leftEyeY =
    mappedMouth || autoDetectedMouth || isStudioChromaSprite
      ? eyeY
      : (prior.origLeftEyeY ?? prior.origEyeY) * origH - cropY;
  const rightEyeY =
    mappedMouth || autoDetectedMouth || isStudioChromaSprite
      ? eyeY
      : (prior.origRightEyeY ?? prior.origEyeY) * origH - cropY;
  const eyeHalfSpan = prior.origEyeHalfSpanX * origW;
  const mouthW = mappedMouth
    ? mappedMouth.w
    : autoDetectedMouth
      ? autoDetectedMouth.mouthW
      : prior.origMouthWidth * origW;

  // Lock mouthX strictly to the 50% horizontal center of the face/head bounding box
  // unless an explicit developer Mouth Tuner calibration is saved for this character.
  const mouthX = savedMouthCalibration
    ? savedMouthCalibration.normX * cropW
    : symmetricFaceCenterX;

  const rawMouthPitchY = savedMouthCalibration
    ? savedMouthCalibration.normY * cropH
    : approxMouthY;
  const chinY = mappedMouth || autoDetectedMouth
    ? rawMouthPitchY + Math.max(18, mouthW * 0.72)
    : isStudioChromaSprite
      ? cropH * (isImpastoSprite ? 0.22 : 0.178)
      : prior.origChinY * origH - cropY;
  // Keep auto-aligned mouthY strictly below the nose tip and cleanly above the chin
  const mouthPitchY = savedMouthCalibration
    ? rawMouthPitchY
    : Math.max(
        eyeY + Math.max(10, cropH * 0.024),
        Math.min(chinY - Math.max(5, mouthW * 0.16), rawMouthPitchY)
      );
  const neckY =
    isStudioChromaSprite || autoDetectedMouth
      ? Math.max(cropH * (isImpastoSprite ? 0.235 : 0.196), mouthPitchY + Math.max(26, mouthW * 0.9))
      : prior.origNeckY * origH - cropY;

  // Fine-snap mouthY vertically only (never shifts X!), skipped when exact Mouth Tuner calibration is saved:
  // - For 3D sprites with visible smiling upper teeth, place mouthY at the bottom edge of upper teeth.
  // - For closed-lip sprites, snap within +-3px vertically to the resting lip-parting line.
  let mouthY = mouthPitchY;
  let hasVisibleTeeth = false;
  if (!savedMouthCalibration && useSoftPhotorealLipSync && mouthAnimationEnabled) {
    const baseMx = Math.round(mouthX);
    const baseMy = Math.round(mouthPitchY);
    const teethProbeHalfX = Math.max(6, Math.min(16, Math.round(mouthW * 0.26)));
    let teethBottomOffset = 0;
    for (let dy = -4; dy <= 7; dy++) {
      const ty = baseMy + dy;
      if (ty < 2 || ty >= cropH - 2) continue;
      let teethPx = 0;
      for (let dx = -teethProbeHalfX; dx <= teethProbeHalfX; dx++) {
        const tx = baseMx + dx;
        if (tx < 0 || tx >= cropW) continue;
        const p = (ty * cropW + tx) * 4;
        if (fullData[p + 3] < 200) continue;
        const r = fullData[p];
        const g = fullData[p + 1];
        const b = fullData[p + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        if (lum > 164 && sat < 46) teethPx++;
      }
      if (teethPx >= Math.max(4, Math.floor(teethProbeHalfX * 0.45))) {
        hasVisibleTeeth = true;
        teethBottomOffset = dy + 1;
      }
    }
    if (hasVisibleTeeth) {
      mouthY = mouthPitchY + teethBottomOffset;
    } else {
      // Closed 3D lips: fine-snap tightly to resting upper-lip parting crease (favor downward crease, never creep upward onto upper lip/philtrum)
      let minCreaseScore = Infinity;
      let bestSnapY = baseMy;
      const halfProbeX = Math.max(4, Math.min(12, Math.round(mouthW * 0.24)));
      for (let dy = -2; dy <= 3; dy++) {
        const ty = baseMy + dy;
        if (ty < 4 || ty >= cropH - 4) continue;
        let sumLine = 0;
        let sumAbove = 0;
        let sumBelow = 0;
        let count = 0;
        for (let dx = -halfProbeX; dx <= halfProbeX; dx++) {
          const tx = baseMx + dx;
          if (tx < 0 || tx >= cropW) continue;
          const p = (ty * cropW + tx) * 4;
          if (fullData[p + 3] < 200) continue;
          const lum = fullData[p] * 0.299 + fullData[p + 1] * 0.587 + fullData[p + 2] * 0.114;
          const pUp = ((ty - 3) * cropW + tx) * 4;
          const pDn = ((ty + 3) * cropW + tx) * 4;
          const lumUp = fullData[pUp] * 0.299 + fullData[pUp + 1] * 0.587 + fullData[pUp + 2] * 0.114;
          const lumDn = fullData[pDn] * 0.299 + fullData[pDn + 1] * 0.587 + fullData[pDn + 2] * 0.114;
          sumLine += lum;
          sumAbove += lumUp;
          sumBelow += lumDn;
          count++;
        }
        if (count >= 4) {
          const avgLine = sumLine / count;
          const avgLip = (sumAbove + sumBelow) / (2 * count);
          const creaseContrast = avgLine - avgLip;
          const biasPenalty = dy < 0 ? Math.abs(dy) * 5.6 : Math.abs(dy) * 3.0;
          const score = creaseContrast + biasPenalty;
          if (score < minCreaseScore) {
            minCreaseScore = score;
            bestSnapY = ty;
          }
        }
      }
      mouthY = bestSnapY;
    }
  } else if (!savedMouthCalibration && hasVerifiedFaceMap) {
    const baseMy = Math.round(mouthPitchY);
    const baseMx = Math.round(mouthX);
    let minCreaseScore = Infinity;
    for (let dy = -1; dy <= 1; dy++) {
      const ty = baseMy + dy;
      if (ty < 2 || ty >= cropH - 2) continue;
      let sumLum = 0;
      let count = 0;
      const halfProbeX = Math.max(2, Math.min(4, Math.round(mouthW * 0.14)));
      for (let dx = -halfProbeX; dx <= halfProbeX; dx++) {
        const tx = baseMx + dx;
        if (tx < 0 || tx >= cropW) continue;
        const p = (ty * cropW + tx) * 4;
        if (fullData[p + 3] < 200) continue;
        const lum = fullData[p] * 0.299 + fullData[p + 1] * 0.587 + fullData[p + 2] * 0.114;
        sumLum += lum;
        count++;
      }
      if (count >= 3) {
        // Strong center-prior regularization so bright teeth or dark mustaches never pull mouthY off-center
        const score = sumLum / count + Math.abs(dy) * 8.0;
        if (score < minCreaseScore) {
          minCreaseScore = score;
          mouthY = ty;
        }
      }
    }
  }

  const samplePatchColor = (
    cx: number,
    cy: number,
    rad: number,
    fallback: [number, number, number]
  ): [number, number, number] => {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let cnt = 0;
    const x0 = Math.max(0, Math.round(cx - rad));
    const x1 = Math.min(cropW - 1, Math.round(cx + rad));
    const y0 = Math.max(0, Math.round(cy - rad));
    const y1 = Math.min(cropH - 1, Math.round(cy + rad));
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const idx = (py * cropW + px) * 4;
        if (fullData[idx + 3] < 200) continue;
        const r = fullData[idx];
        const g = fullData[idx + 1];
        const b = fullData[idx + 2];
        const lum = (r + g + b) / 3;
        if (lum > 36 && lum < 240) {
          sr += r;
          sg += g;
          sb += b;
          cnt++;
        }
      }
    }
    if (cnt < 4) return fallback;
    return [Math.round(sr / cnt), Math.round(sg / cnt), Math.round(sb / cnt)];
  };

  const cheekL = samplePatchColor(
    faceCenterX - eyeHalfSpan * 0.65,
    (eyeY + mouthY) * 0.52,
    3,
    prior.fallbackSkinRgb
  );
  const cheekR = samplePatchColor(
    faceCenterX + eyeHalfSpan * 0.65,
    (eyeY + mouthY) * 0.52,
    3,
    prior.fallbackSkinRgb
  );
  const skinRgb: [number, number, number] = [
    Math.round((cheekL[0] + cheekR[0]) / 2),
    Math.round((cheekL[1] + cheekR[1]) / 2),
    Math.round((cheekL[2] + cheekR[2]) / 2),
  ];

  // 6. Build Seamless Articulated Head Layer + Unified Full-Body Layer (Zero Arm/Wrist/Prop Cut Seams!)
  const headFeather = Math.max(6, Math.round(cropH * 0.014));
  const headCutBottom = Math.min(cropH, Math.round(neckY + headFeather));
  const headInnerHalfW =
    isNativeTransparentPng || isStudioChromaSprite ? Math.max(origW * 0.34, 48) : origW * 0.2;
  const headOuterHalfW =
    isNativeTransparentPng || isStudioChromaSprite ? Math.max(origW * 0.46, 66) : origW * 0.245;

  const headCanvas = createCanvas(cropW, cropH);
  const headCtx = headCanvas.getContext('2d');
  if (!headCtx) {
    workCanvas.width = 0;
    workCanvas.height = 0;
    fullCanvas.width = 0;
    fullCanvas.height = 0;
    throw new Error('2D canvas context unavailable for head rig layer');
  }
  const headImg = fullCtx.getImageData(0, 0, cropW, cropH);
  const hd = headImg.data;

  const bodyCoreCanvas = createCanvas(cropW, cropH);
  const bodyCtx = bodyCoreCanvas.getContext('2d');
  if (!bodyCtx) {
    workCanvas.width = 0;
    workCanvas.height = 0;
    fullCanvas.width = 0;
    fullCanvas.height = 0;
    headCanvas.width = 0;
    headCanvas.height = 0;
    throw new Error('2D canvas context unavailable for body rig layer');
  }
  const bodyImg = fullCtx.getImageData(0, 0, cropW, cropH);
  const bd = bodyImg.data;

  const coreLeftX = cropW * prior.cropCoreLeftU;
  const coreRightX = cropW * prior.cropCoreRightU;
  const armTopY = cropH * prior.cropArmTopV;
  const armBlendPx = Math.max(8, cropW * 0.035);

  for (let y = 0; y < cropH; y++) {
    let headW = 0;
    if (y <= neckY - headFeather * 0.5) {
      headW = 1;
    } else if (y < headCutBottom) {
      headW = 1 - (y - (neckY - headFeather * 0.5)) / (headFeather * 1.5);
    }
    headW = Math.max(0, Math.min(1, headW));

    let bodyHeadKeep = 1;
    if (y < neckY - headFeather * 0.9) {
      bodyHeadKeep = 0;
    } else if (y < neckY + headFeather * 0.35) {
      bodyHeadKeep = (y - (neckY - headFeather * 0.9)) / (headFeather * 1.25);
    }
    bodyHeadKeep = Math.max(0, Math.min(1, bodyHeadKeep));

    for (let x = 0; x < cropW; x++) {
      const idx = (y * cropW + x) * 4;
      const origA = fullData[idx + 3];
      if (origA === 0) {
        hd[idx + 3] = 0;
        bd[idx + 3] = 0;
        continue;
      }

      // Horizontally bound head layer to the head/hair capsule so raised hands or wide shoulders stay 100% on bodyCoreCanvas
      let hHeadMask = 0;
      if (headW > 0 || bodyHeadKeep < 1) {
        const dxHead = Math.abs(x - faceCenterX);
        if (dxHead <= headInnerHalfW) {
          hHeadMask = 1;
        } else if (dxHead < headOuterHalfW) {
          const ht =
            1 - (dxHead - headInnerHalfW) / Math.max(1, headOuterHalfW - headInnerHalfW);
          hHeadMask = ht * ht * (3 - 2 * ht);
        }
      }

      const effectiveHeadW = headW * hHeadMask;
      const effectiveBodyW = 1 - (1 - bodyHeadKeep) * hHeadMask;

      hd[idx + 3] = Math.round(origA * effectiveHeadW);
      bd[idx + 3] = Math.round(origA * effectiveBodyW);
    }
  }

  headCtx.putImageData(headImg, 0, 0);

  // Render all character artwork strictly in its clean, original, un-tinted colors (no recolor wash)
  bodyCtx.putImageData(bodyImg, 0, 0);

  let footMinX = cropW * 0.35;
  let footMaxX = cropW * 0.65;
  let foundFoot = false;
  let leftSumX = 0;
  let leftCnt = 0;
  let rightSumX = 0;
  let rightCnt = 0;
  for (let y = Math.floor(cropH * 0.94); y < cropH; y++) {
    for (let x = 0; x < cropW; x++) {
      if (fullData[(y * cropW + x) * 4 + 3] > 95) {
        if (!foundFoot) {
          footMinX = x;
          footMaxX = x;
          foundFoot = true;
        } else {
          if (x < footMinX) footMinX = x;
          if (x > footMaxX) footMaxX = x;
        }
      }
    }
  }
  const footMidX = (footMinX + footMaxX) / 2;
  for (let y = Math.floor(cropH * 0.95); y < cropH; y++) {
    for (let x = 0; x < cropW; x++) {
      if (fullData[(y * cropW + x) * 4 + 3] > 95) {
        if (x <= footMidX) {
          leftSumX += x;
          leftCnt++;
        } else {
          rightSumX += x;
          rightCnt++;
        }
      }
    }
  }
  const footSpreadW = Math.max(cropW * 0.24, footMaxX - footMinX);
  const leftFootX = leftCnt > 8 ? leftSumX / leftCnt : footMidX - footSpreadW * 0.26;
  const rightFootX = rightCnt > 8 ? rightSumX / rightCnt : footMidX + footSpreadW * 0.26;

  const lowerLipSample = samplePatchColor(
    mouthX,
    mouthY + Math.max(3, mouthW * 0.12),
    2,
    prior.fallbackLipRgb
  );
  // For unified 3D & auto-detected sprites, sample 100% from the sprite's own actual lower-lip pixels (strictly below any teeth!)
  const lipRgb: [number, number, number] = useSoftPhotorealLipSync
    ? [lowerLipSample[0], lowerLipSample[1], lowerLipSample[2]]
    : [
        Math.round(lowerLipSample[0] * 0.65 + prior.fallbackLipRgb[0] * 0.35),
        Math.round(lowerLipSample[1] * 0.65 + prior.fallbackLipRgb[1] * 0.35),
        Math.round(lowerLipSample[2] * 0.65 + prior.fallbackLipRgb[2] * 0.35),
      ];
  const cavityDarkRgb: [number, number, number] = [
    Math.max(12, Math.min(44, Math.round(lipRgb[0] * 0.22))),
    Math.max(4, Math.min(20, Math.round(lipRgb[1] * 0.14))),
    Math.max(6, Math.min(24, Math.round(lipRgb[2] * 0.16))),
  ];
  const cavityMidRgb: [number, number, number] = [
    Math.max(24, Math.min(72, Math.round(lipRgb[0] * 0.38))),
    Math.max(10, Math.min(34, Math.round(lipRgb[1] * 0.22))),
    Math.max(12, Math.min(40, Math.round(lipRgb[2] * 0.25))),
  ];

  const lipHighlightRgb: [number, number, number] = [
    Math.min(255, Math.round(lipRgb[0] * 1.24 + 26)),
    Math.min(255, Math.round(lipRgb[1] * 1.22 + 22)),
    Math.min(255, Math.round(lipRgb[2] * 1.2 + 20)),
  ];

  // 7A. Build Tightly-Masked, Symmetrically Centered Lower-Lip Patch (`lowerJawCanvas`)
  // Strictly centered on mouthX with soft alpha edge-feathering so surrounding
  // chin skin, cheek highlights, and nose shadows NEVER warp, ripple, or drift off-center.
  const jawHalfW = useSoftPhotorealLipSync
    ? Math.max(8, Math.round(mouthW * 0.46))
    : Math.max(6, Math.round(mouthW * 0.44));
  const jawX0 = Math.max(0, Math.floor(mouthX - jawHalfW));
  const jawX1 = Math.min(cropW - 1, Math.ceil(mouthX + jawHalfW));
  const jawY0 = Math.max(0, Math.round(mouthY));
  const jawLipDepth = useSoftPhotorealLipSync
    ? Math.max(9, Math.round(mouthW * 0.34))
    : Math.max(7, Math.round(mouthW * 0.32));
  const jawY1 = Math.min(cropH - 1, Math.round(mouthY + jawLipDepth));
  const jawW = Math.max(1, jawX1 - jawX0 + 1);
  const jawH = Math.max(1, jawY1 - jawY0 + 1);

  const lowerJawCanvas = createCanvas(jawW, jawH);
  const jawCtx = lowerJawCanvas.getContext('2d');
  const headPixels = headImg.data;
  if (mouthAnimationEnabled && jawCtx) {
    const jawImg = jawCtx.createImageData(jawW, jawH);
    const jd = jawImg.data;

    const lipSpanHalf = useSoftPhotorealLipSync
      ? Math.max(4, mouthW * 0.34)
      : Math.max(3, mouthW * 0.32);
    for (let py = 0; py < jawH; py++) {
      const srcY = jawY0 + py;
      const vNorm = py / Math.max(1, jawH - 1); // 0 at resting upper-lip line, 1 at soft fade under lower lip border
      // Tight elliptical taper strictly inside the lower lip contour so surrounding cheeks & chin never shift
      const rowMaxHalfW = jawHalfW * Math.max(0.32, 1 - vNorm * vNorm * 0.52);

      // Clean anti-aliased top edge at mouthY, solid across lower lip vermilion, smoothstep feathering below lower lip border
      let vAlpha = 1;
      if (py === 0) {
        vAlpha = 0.92;
      } else if (vNorm > 0.48) {
        const bt = (1 - vNorm) / 0.52;
        vAlpha = bt * bt * (3 - 2 * bt);
      }

      for (let px = 0; px < jawW; px++) {
        const srcX = jawX0 + px;
        const dx = Math.abs(srcX - mouthX);
        if (dx >= rowMaxHalfW) continue;

        let hAlpha = 1;
        // Solid across inner lower lip center, smoothstep alpha feather to 0 before mouth corners
        const innerSolid = Math.min(lipSpanHalf, rowMaxHalfW * 0.5);
        if (dx > innerSolid) {
          const ht = 1 - (dx - innerSolid) / Math.max(1, rowMaxHalfW - innerSolid);
          hAlpha = ht * ht * (3 - 2 * ht);
        }

        const srcIdx = (srcY * cropW + srcX) * 4;
        const srcAlpha = headPixels[srcIdx + 3];
        if (useSoftPhotorealLipSync && srcAlpha < 235) continue; // Zero edge/background bleeding
        const dstIdx = (py * jawW + px) * 4;
        const a = Math.round(srcAlpha * vAlpha * hAlpha);
        if (a <= 0) continue;

        jd[dstIdx] = headPixels[srcIdx];
        jd[dstIdx + 1] = headPixels[srcIdx + 1];
        jd[dstIdx + 2] = headPixels[srcIdx + 2];
        jd[dstIdx + 3] = a;
      }
    }
    jawCtx.putImageData(jawImg, 0, 0);
  }

  // 7B. Upper Lip Strictly Anchored (Zero Upper-Lip Movement / Zero Philtrum or Nose Distortion)
  // Keep upperLipCanvas as a 1x1 transparent placeholder so the resting upper lip on headCanvas stays 100% locked.
  const upperX0 = Math.max(0, Math.round(mouthX));
  const upperY0 = Math.max(0, Math.round(mouthY));
  const upperW = 1;
  const upperH = 1;
  const upperLipCanvas = createCanvas(upperW, upperH);

  // Subtle, clean vertical-only lower-lip micro-drop proportioned to each character's exact mouth scale
  const maxDropPx = useSoftPhotorealLipSync
    ? Math.max(3.2, Math.min(7.2, mouthW * 0.145))
    : Math.max(2.6, Math.min(5.6, mouthW * 0.14));

  // 8. Build Soft-Feathered 2D Cel-Shaded Closed Eyelids Layer (`closedEyesCanvas`)
  // Proportionally sized to eyeHalfSpan (never overlaps across the nose bridge on narrow sprites!)
  // Supports per-eye vertical alignment (leftEyeY/rightEyeY) so slightly tilted heads stay pixel-locked!
  const leftEyeCenterX = faceCenterX - eyeHalfSpan;
  const rightEyeCenterX = faceCenterX + eyeHalfSpan;
  const lidRx = Math.max(4, Math.min(eyeHalfSpan * 0.56, eyeHalfSpan * 0.54));
  const lidRy = Math.max(2.6, Math.min(eyeHalfSpan * 0.28, eyeHalfSpan * 0.265));
  const eyeBoxX0 = Math.max(0, Math.floor(leftEyeCenterX - lidRx - 3));
  const eyeBoxX1 = Math.min(cropW - 1, Math.ceil(rightEyeCenterX + lidRx + 3));
  const eyeBoxY0 = Math.max(0, Math.floor(Math.min(leftEyeY, rightEyeY) - lidRy - 3));
  const eyeBoxY1 = Math.min(cropH - 1, Math.ceil(Math.max(leftEyeY, rightEyeY) + lidRy + 3));
  const eyeBoxW = Math.max(1, eyeBoxX1 - eyeBoxX0 + 1);
  const eyeBoxH = Math.max(1, eyeBoxY1 - eyeBoxY0 + 1);

  const closedEyesCanvas = createCanvas(eyeBoxW, eyeBoxH);
  const ceCtx = closedEyesCanvas.getContext('2d');
  if (hasVerifiedFaceMap && !prior.hasSunglasses && !prior.hasGlasses && ceCtx) {
    const ceImg = ceCtx.createImageData(eyeBoxW, eyeBoxH);
    const ced = ceImg.data;

    // Blend sampled cheek skin with calibrated character skin prior so hair bangs never darken eyelids
    const baseR = Math.round(skinRgb[0] * 0.65 + prior.fallbackSkinRgb[0] * 0.35);
    const baseG = Math.round(skinRgb[1] * 0.65 + prior.fallbackSkinRgb[1] * 0.35);
    const baseB = Math.round(skinRgb[2] * 0.65 + prior.fallbackSkinRgb[2] * 0.35);

    for (let py = 0; py < eyeBoxH; py++) {
      const worldY = eyeBoxY0 + py;

      for (let px = 0; px < eyeBoxW; px++) {
        const worldX = eyeBoxX0 + px;
        const srcIdx = (worldY * cropW + worldX) * 4;
        if (headPixels[srcIdx + 3] < 160) continue;

        // Check if pixel belongs to left or right almond eye socket (individually anchored to leftEyeY / rightEyeY!)
        const isLeft = worldX < faceCenterX;
        const ecx = isLeft ? leftEyeCenterX : rightEyeCenterX;
        const ecy = isLeft ? leftEyeY : rightEyeY;
        const dx = worldX - ecx;
        const dy = worldY - ecy;
        const u = dx / lidRx;
        if (Math.abs(u) >= 1.0) continue;

        // Anatomical almond arch: slightly higher arch on upper lid, gentle curve on lower lid
        const topBound = -lidRy * (1.02 - 0.55 * u * u);
        const botBound = lidRy * (0.96 - 0.52 * u * u);
        if (dy < topBound || dy > botBound) continue;

        const vSpan = Math.max(1, botBound - topBound);
        const vNorm = (dy - topBound) / vSpan; // 0 = upper crease, 1 = lower lash margin

        // Keep 100% solid opacity across the entire sclera/iris core, feather smoothly only at outer almond rim
        const edgeDistX = 1 - Math.abs(u);
        const edgeDistY = Math.min(vNorm, 1 - vNorm) * 2; // 0 at top/bottom rim, 1 at vertical center
        const rimFactor = Math.min(
          1,
          Math.min(edgeDistX / 0.2, edgeDistY / 0.24)
        );
        const alpha = rimFactor * rimFactor * (3 - 2 * rimFactor);
        if (alpha <= 0.01) continue;

        // 2D Cel-Shaded Eyelid Painting: warm eyeshadow crease band at top, clean smooth lid tone, and crisp ink lash line
        const creaseShade = vNorm < 0.26 ? (0.26 - vNorm) / 0.26 : 0;
        const celHighlight = Math.abs(u) < 0.68 && vNorm >= 0.34 && vNorm <= 0.72 ? 5 : 0;

        let r = baseR * (1 - creaseShade * 0.22) + celHighlight;
        let g = baseG * (1 - creaseShade * 0.25) + celHighlight * 0.8;
        let b = baseB * (1 - creaseShade * 0.27) + celHighlight * 0.6;

        // Crisp 2D dark-ink eyelash curve right along the closed lower margin (vNorm ~ 0.78..0.90)
        const lashCenterV = 0.81 - 0.04 * (1 - u * u);
        const lashDist = Math.abs(vNorm - lashCenterV);
        if (lashDist < 0.11 && Math.abs(u) < 0.9) {
          const lashStrength =
            Math.min(1, (1 - lashDist / 0.11) * (1 - Math.pow(Math.abs(u) / 0.9, 3)) * 1.15);
          r = r * (1 - lashStrength) + 18 * lashStrength;
          g = g * (1 - lashStrength) + 12 * lashStrength;
          b = b * (1 - lashStrength) + 16 * lashStrength;
        }

        const dstIdx = (py * eyeBoxW + px) * 4;
        ced[dstIdx] = Math.max(0, Math.min(255, Math.round(r)));
        ced[dstIdx + 1] = Math.max(0, Math.min(255, Math.round(g)));
        ced[dstIdx + 2] = Math.max(0, Math.min(255, Math.round(b)));
        ced[dstIdx + 3] = Math.round(alpha * 255);
      }
    }
    ceCtx.putImageData(ceImg, 0, 0);
  }

  // Immediately release temporary uncropped workCanvas & unused fullCanvas GPU backing stores
  workCanvas.width = 0;
  workCanvas.height = 0;
  fullCanvas.width = 0;
  fullCanvas.height = 0;

  return {
    characterId,
    outfitTintHex,
    width: cropW,
    height: cropH,
    fullCanvas,
    headCanvas,
    bodyCoreCanvas,
    lowerJawCanvas,
    upperLipCanvas,
    closedEyesCanvas,
    closedEyesBox: {
      x: eyeBoxX0,
      y: eyeBoxY0,
      width: eyeBoxW,
      height: eyeBoxH,
    },
    jawPatchBox: {
      x: jawX0,
      y: jawY0,
      width: jawW,
      height: jawH,
      maxDropPx,
    },
    upperLipPatchBox: {
      x: upperX0,
      y: upperY0,
      width: upperW,
      height: upperH,
    },
    joints: {
      neckX: faceCenterX,
      neckY,
      leftShoulderX: coreLeftX + armBlendPx * 0.35,
      leftShoulderY: armTopY + cropH * 0.035,
      rightShoulderX: coreRightX - armBlendPx * 0.35,
      rightShoulderY: armTopY + cropH * 0.035,
      hipY: cropH * 0.47,
      kneeY: cropH * 0.71,
      ankleY: cropH * 0.89,
      leftFootX,
      rightFootX,
      footCenterX: footMidX,
      footSpreadWidth: footSpreadW,
    },
    face: {
      centerX: faceCenterX,
      leftEyeX: leftEyeCenterX,
      rightEyeX: rightEyeCenterX,
      eyeY,
      eyeWidth: lidRx * 2,
      eyeHeight: lidRy * 2,
      browY: eyeY - Math.max(7.5, eyeHalfSpan * 0.46),
      mouthX,
      mouthY,
      mouthWidth: Math.max(6, mouthW),
      mouthHeight: Math.max(3.6, mouthW * 0.46),
      chinY,
      skinCss: `rgb(${skinRgb[0]}, ${skinRgb[1]}, ${skinRgb[2]})`,
      skinShadowCss: `rgb(${Math.max(0, skinRgb[0] - 28)}, ${Math.max(0, skinRgb[1] - 24)}, ${Math.max(0, skinRgb[2] - 20)})`,
      lipCss: `rgb(${lipRgb[0]}, ${lipRgb[1]}, ${lipRgb[2]})`,
      lipHighlightCss: `rgb(${lipHighlightRgb[0]}, ${lipHighlightRgb[1]}, ${lipHighlightRgb[2]})`,
      cavityDarkCss: `rgb(${cavityDarkRgb[0]}, ${cavityDarkRgb[1]}, ${cavityDarkRgb[2]})`,
      cavityMidCss: `rgb(${cavityMidRgb[0]}, ${cavityMidRgb[1]}, ${cavityMidRgb[2]})`,
      hasSunglasses: prior.hasSunglasses,
      hasGlasses: prior.hasGlasses,
      facialAnimationEnabled: hasVerifiedFaceMap,
      mouthAnimationEnabled,
      isUnified3D: useSoftPhotorealLipSync,
      hasVisibleTeeth,
    },
  };
}
