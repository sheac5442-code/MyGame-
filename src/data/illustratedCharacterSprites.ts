const axel3d = '/images/characters/char_3d_axel_1795135693876.webp';
const cayla3d = '/images/characters/char_3d_cayla_v2_1795625140112.webp';
const chloe3d = '/images/characters/char_3d_chloe_1795135574681.webp';
const darius3d = '/images/characters/char_3d_darius_1795135693919.webp';
const devon3d = '/images/characters/char_3d_devon_v2_1795625143541.webp';
const devonte3d = '/images/characters/char_3d_devonte_1795135697523.webp';
const deziComedian3d = '/images/characters/char_3d_dezi_comedian_1795313447020.webp';
const gisele3d = '/images/characters/char_3d_gisele_1795135575436.webp';
const imani3d = '/images/characters/char_3d_imani_1795135577278.webp';
const jaden3d = '/images/characters/char_3d_jaden_1795135693796.webp';
const jordan3d = '/images/characters/char_3d_jordan_1795135574894.webp';
const julian3d = '/images/characters/char_3d_julian_1795135693262.webp';
const kenya3d = '/images/characters/char_3d_kenya_1795135575850.webp';
const khalil3d = '/images/characters/char_3d_khalil_1795135695356.webp';
const lettaComedian3d = '/images/characters/char_3d_letta_comedian_1795313448271.webp';
const luna3d = '/images/characters/char_3d_luna_1795574831215.webp';
const malik3d = '/images/characters/char_3d_malik_1795135694772.webp';
const marcus3d = '/images/characters/char_3d_marcus_1795135694404.webp';
const maryPoet3d = '/images/characters/char_3d_mary_poet_v2_1795455000128.webp';
const mateo3d = '/images/characters/char_3d_mateo_1795135694574.webp';
const maya3d = '/images/characters/char_3d_maya_1795135575099.webp';
const miles3d = '/images/characters/char_3d_miles_v2_1795625142907.webp';
const narrator3d = '/images/characters/char_3d_narrator_1795135574265.webp';
const nasir3d = '/images/characters/char_3d_nasir_1795135695479.webp';
const nia3d = '/images/characters/char_3d_nia_1795135575693.webp';
const phoenix3d = '/images/characters/char_3d_phoenix_v2_1795625140703.webp';
const raquel3d = '/images/characters/char_3d_raquel_1795135575356.webp';
const raven3d = '/images/characters/char_3d_raven_1795135694123.webp';
const romeo3d = '/images/characters/char_3d_romeo_1795135693343.webp';
const sasha3d = '/images/characters/char_3d_sasha_1795135574228.webp';
const simone3d = '/images/characters/char_3d_simone_distinct_1795618329896.webp';
const skylar3d = '/images/characters/char_3d_skylar_1795135574227.webp';
const tashia3d = '/images/characters/char_3d_tashia_1795135574940.webp';
const tatiana3d = '/images/characters/char_3d_tatiana_1795135575144.webp';
const trey3d = '/images/characters/char_3d_trey_1795135693053.webp';
const tyPoet3d = '/images/characters/char_3d_ty_poet_v2_1795454998151.webp';
const zari3d = '/images/characters/char_3d_zari_1795135575482.webp';

/**
 * Unified Semi-Realistic 3D Full-Body Character Sprites (matching Lexi's smooth 3D CGI style).
 * Every cast member across all 25 seasons, 300 episodes, Confessionals, The Poet's Corner,
 * Comedy Stage, Auditions, Families, and Cast profiles renders in cohesive semi-realistic 3D CGI
 * with natural adult proportions, tactile fabrics, smooth studio lighting, and zero 2D cartoon outlines.
 */
export const ILLUSTRATED_2D_SPRITES = {
  amara: '/images/characters/char_amara.webp',
  axel: axel3d,
  brielle: '/images/characters/char_brielle.webp',
  camille: '/images/characters/char_camille.webp',
  carmen: '/images/characters/char_carmen_v2.jpg',
  cayla: cayla3d,
  celeste: '/images/characters/char_celeste.webp',
  chanel: '/images/characters/char_chanel.webp',
  chloe: chloe3d,
  darius: darius3d,
  devon: devon3d,
  devonte: devonte3d,
  dezi_comedian: deziComedian3d,
  diamond: '/images/characters/char_diamond.webp',
  gisele: gisele3d,
  imani: imani3d,
  jaden: jaden3d,
  jayda: '/images/characters/char_jayda.webp',
  jordan: jordan3d,
  julian: julian3d,
  keisha: '/images/characters/char_keisha.webp',
  kenya: kenya3d,
  khalil: khalil3d,
  kory: '/images/characters/char_kory.webp',
  letta_comedian: lettaComedian3d,
  lexi: '/images/characters/char_lexi.webp',
  luna: luna3d,
  malik: malik3d,
  marcus: marcus3d,
  mary_poet: maryPoet3d,
  mateo: mateo3d,
  maya: maya3d,
  miles: miles3d,
  monae: '/images/characters/char_monae.webp',
  monique: '/images/characters/char_monique.webp',
  narrator: narrator3d,
  nasir: nasir3d,
  nia: nia3d,
  nyx: '/images/characters/char_nyx.webp',
  phoenix: phoenix3d,
  priya: '/images/characters/char_priya.webp',
  raquel: raquel3d,
  raven: raven3d,
  romeo: romeo3d,
  roxie: '/images/characters/char_roxie.webp',
  roxy: '/images/characters/char_roxy.webp',
  saige: '/images/characters/char_saige.webp',
  sasha: sasha3d,
  simone: simone3d,
  skylar: skylar3d,
  taliyah: '/images/characters/char_taliyah.webp',
  tashia: tashia3d,
  tatiana: tatiana3d,
  tiana: '/images/characters/char_tiana.webp',
  trey: trey3d,
  ty_poet: tyPoet3d,
  valentina: '/images/characters/char_valentina.webp',
  zari: zari3d,
  zena: '/images/characters/char_zena.webp',
  zora: '/images/characters/char_zora.webp',
  zuri: '/images/characters/char_zuri.webp',
} as const;

export type Illustrated2DCharacterId = keyof typeof ILLUSTRATED_2D_SPRITES;

export const ILLUSTRATED_2D_SPRITE_IDS = new Set<string>(
  Object.keys(ILLUSTRATED_2D_SPRITES)
);

/**
 * Translates any legacy 2D/cartoon/impasto/chibi sprite URL, /assets/bgm3d/char_*.jpg, /assets/cast/*.png,
 * or 2d://<id> token into the canonical semi-realistic 3D character sprite URL.
 */
export function resolveIllustrated2DSpriteUrl(
  rawUrl?: string | null,
  characterId?: string
): string | null {
  const idLower = (characterId || '').toLowerCase();
  if (idLower && idLower in ILLUSTRATED_2D_SPRITES) {
    return ILLUSTRATED_2D_SPRITES[idLower as Illustrated2DCharacterId];
  }
  if (idLower.startsWith('ty_poet')) {
    return ILLUSTRATED_2D_SPRITES.ty_poet;
  }
  if (idLower.startsWith('mary_poet')) {
    return ILLUSTRATED_2D_SPRITES.mary_poet;
  }
  if (idLower.startsWith('dezi_')) {
    return ILLUSTRATED_2D_SPRITES.dezi_comedian;
  }
  if (idLower.startsWith('letta_')) {
    return ILLUSTRATED_2D_SPRITES.letta_comedian;
  }
  if (idLower === 'nylah' || idLower.includes('nylah')) {
    return ILLUSTRATED_2D_SPRITES.amara;
  }
  if (idLower === 'shea') {
    return ILLUSTRATED_2D_SPRITES.monique;
  }
  if (idLower === 'roxanne') {
    return ILLUSTRATED_2D_SPRITES.roxie;
  }

  const url = (rawUrl || '').trim();
  if (!url) return null;

  const urlLower = url.toLowerCase();
  const stylizedMatch = /stylized3d_([a-z0-9_]+?)(?:_\d+[-.a-z0-9]*)?\.(?:png|jpe?g|webp)/i.exec(url);
  if (stylizedMatch && stylizedMatch[1]) {
    const key = stylizedMatch[1].toLowerCase();
    if (key in ILLUSTRATED_2D_SPRITES) {
      return ILLUSTRATED_2D_SPRITES[key as Illustrated2DCharacterId];
    }
  }

  // Upgrade any legacy 2D or impasto Poet's Corner / Comedy Stage sprites to stylized 3D renders
  if (
    urlLower.includes('impasto_ty_poet') ||
    urlLower.includes('image_23f3213_3_5dcf1221') ||
    urlLower.includes('image_bc045628_3_ffc0c78b') ||
    urlLower.includes('image_68d03ae8_3_2dcf73d2') ||
    urlLower.includes('image_285a6191_3_d5a0583e')
  ) {
    return ILLUSTRATED_2D_SPRITES.ty_poet;
  }
  if (
    urlLower.includes('impasto_mary_poet') ||
    urlLower.includes('image_68d03ae8_2_25bf4e9a') ||
    urlLower.includes('image_bc045628_2_8e0901e8') ||
    urlLower.includes('image_285a6191_2_d977f64c') ||
    urlLower.includes('image_23f3213_2_d33a83e9')
  ) {
    return ILLUSTRATED_2D_SPRITES.mary_poet;
  }
  if (
    urlLower.includes('impasto_dezi_comedian') ||
    urlLower.includes('dezi_denim_signature_cutout') ||
    urlLower.includes('dezi_denim_roast_cutout') ||
    urlLower.includes('dezi_headset_corset_cutout')
  ) {
    return ILLUSTRATED_2D_SPRITES.dezi_comedian;
  }
  if (
    urlLower.includes('impasto_letta_comedian') ||
    urlLower.includes('letta_casual_cutout') ||
    urlLower.includes('letta_purple_sequin_cutout') ||
    urlLower.includes('letta_emerald_gown_cutout')
  ) {
    return ILLUSTRATED_2D_SPRITES.letta_comedian;
  }

  const impastoMatch = /impasto_([a-z0-9]+)(?:_[0-9a-z-]+|\.(?:png|jpe?g|webp))/i.exec(url);
  if (impastoMatch && impastoMatch[1]) {
    const key = impastoMatch[1].toLowerCase();
    if (key in ILLUSTRATED_2D_SPRITES) {
      return ILLUSTRATED_2D_SPRITES[key as Illustrated2DCharacterId];
    }
  }

  const schemeMatch = /^2d:\/\/([a-z0-9_]+)$/i.exec(url);
  if (schemeMatch && schemeMatch[1]) {
    const key = schemeMatch[1].toLowerCase();
    if (key in ILLUSTRATED_2D_SPRITES) {
      return ILLUSTRATED_2D_SPRITES[key as Illustrated2DCharacterId];
    }
  }

  const bgm3dMatch = /\/assets\/bgm3d\/char_([a-z0-9_]+)\.(?:jpe?g|png|webp)/i.exec(url);
  if (bgm3dMatch && bgm3dMatch[1]) {
    const key = bgm3dMatch[1].toLowerCase();
    if (key in ILLUSTRATED_2D_SPRITES) {
      return ILLUSTRATED_2D_SPRITES[key as Illustrated2DCharacterId];
    }
  }

  const legacy2dMatch = /char_(?:2d_)?([a-z0-9]+)(?:_[0-9a-z-]+|\.(?:png|jpe?g|webp))/i.exec(url);
  if (legacy2dMatch && legacy2dMatch[1] && !url.includes('char_3d_')) {
    const key = legacy2dMatch[1].toLowerCase();
    if (key in ILLUSTRATED_2D_SPRITES) {
      return ILLUSTRATED_2D_SPRITES[key as Illustrated2DCharacterId];
    }
  }

  const castPngMatch = /\/assets\/cast\/([a-z0-9_]+)\.png/i.exec(url);
  if (castPngMatch && castPngMatch[1]) {
    const key = castPngMatch[1].toLowerCase();
    if (key in ILLUSTRATED_2D_SPRITES) {
      return ILLUSTRATED_2D_SPRITES[key as Illustrated2DCharacterId];
    }
  }

  if (url.includes('char_brielle_3d') || url.includes('08bdac33')) {
    return ILLUSTRATED_2D_SPRITES.brielle;
  }
  if (url.includes('char_roxy_3d') || url.includes('334f2809')) {
    return ILLUSTRATED_2D_SPRITES.roxy;
  }

  return null;
}
