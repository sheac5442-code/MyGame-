import {
  ILLUSTRATED_2D_SPRITES,
  ILLUSTRATED_2D_SPRITE_IDS,
  Illustrated2DCharacterId,
  resolveIllustrated2DSpriteUrl,
} from '../data/illustratedCharacterSprites';

import { purgeAllSpriteCaches } from './characterRigEngine';

/**
 * Custom Portrait Storage & Management System
 * Stores player selfies and custom character portraits in local storage.
 * Automatically synchronizes across Roster, Social Feed, Confessionals, and Gameplay HUD.
 */

const STORAGE_KEY = 'bgm_custom_portraits_db';
const ART_STYLE_VERSION_KEY = 'bgm_art_style_version';
const CURRENT_ART_STYLE_VERSION = '3d_semirealistic_unified_v11';

export function purgeLegacyPortraitCaches(): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    const version = localStorage.getItem(ART_STYLE_VERSION_KEY);
    if (version === CURRENT_ART_STYLE_VERSION) return;

    const rawPortraits = localStorage.getItem(STORAGE_KEY);
    if (rawPortraits) {
      const parsed = JSON.parse(rawPortraits);
      const cleaned: Record<string, string> = {};
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        Object.entries(parsed as Record<string, unknown>).forEach(([k, v]) => {
          if (typeof v !== 'string') return;
          const lower = v.toLowerCase();
          // Keep genuine player camera/file data:image/ uploads for custom slots only
          if (lower.startsWith('data:image/') && k.toLowerCase().startsWith('custom_')) {
            cleaned[k] = v;
          }
        });
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    }

    const savedChatAvatar = localStorage.getItem('bgm_chat_avatar');
    if (savedChatAvatar) {
      const sanitized = sanitizeCharacterPortraitUrl('', savedChatAvatar);
      localStorage.setItem('bgm_chat_avatar', sanitized);
    }

    purgeAllSpriteCaches(true);
    localStorage.setItem(ART_STYLE_VERSION_KEY, CURRENT_ART_STYLE_VERSION);
  } catch (err) {
    console.warn('Failed to purge legacy portrait caches', err);
  }
}

export function getAllCustomPortraits(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, string>)
      : {};
  } catch (err) {
    console.warn('Failed to read custom portraits from localStorage', err);
    return {};
  }
}

export function getCustomPortrait(targetId: string): string | null {
  const all = getAllCustomPortraits();
  return all[targetId] || null;
}

export function saveCustomPortrait(targetId: string, dataUrl: string): void {
  try {
    const all = getAllCustomPortraits();
    all[targetId] = dataUrl;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));

    // Dispatch global event for instant UI reactivity
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('bgm_portrait_updated', {
          detail: { targetId, dataUrl },
        })
      );
    }
  } catch (err) {
    console.error('Failed to save custom portrait to localStorage', err);
  }
}

export function removeCustomPortrait(targetId: string): void {
  try {
    const all = getAllCustomPortraits();
    delete all[targetId];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('bgm_portrait_updated', {
          detail: { targetId, dataUrl: null },
        })
      );
    }
  } catch (err) {
    console.error('Failed to remove custom portrait from localStorage', err);
  }
}

/**
 * Guarantees that every character resolves to its unique canonical 2D illustrated portrait asset
 * with zero legacy 3D / photorealistic fallbacks.
 */
export function sanitizeCharacterPortraitUrl(
  targetId: string,
  rawUrl?: string | null,
  baseRigId?: string,
  name?: string
): string {
  const idLower = (targetId || '').toLowerCase();
  const nameLower = (name || '').toLowerCase();
  const urlStr = rawUrl || '';

  if (idLower === 'narrator') {
    return ILLUSTRATED_2D_SPRITES.narrator;
  }

  // Preserve genuine player camera/file uploads for custom player-created slots
  if (
    idLower.startsWith('custom_') &&
    (urlStr.startsWith('data:image/') || urlStr.startsWith('blob:'))
  ) {
    return urlStr;
  }

  // Built-in cast, poets, comedians, and narrator ALWAYS resolve to unified semi-realistic 3D sprites
  if (ILLUSTRATED_2D_SPRITE_IDS.has(idLower)) {
    return ILLUSTRATED_2D_SPRITES[idLower as Illustrated2DCharacterId];
  }

  // Remap any legacy 2D /assets/cast/*.png, char_2d_*, stylized3d_*, impasto_*, or 2d:// token to unified semi-realistic 3D sprites
  const upgradedFromUrl = resolveIllustrated2DSpriteUrl(urlStr, targetId);
  if (upgradedFromUrl) {
    return upgradedFromUrl;
  }

  // Preserve custom player data URLs or bundled local semi-realistic 3D assets
  if (urlStr.startsWith('/assets/bgm3d/char_')) {
    return urlStr.replace('/assets/bgm3d/', '/images/characters/');
  }
  if (
    urlStr.startsWith('data:image/') ||
    urlStr.startsWith('blob:') ||
    urlStr.startsWith('/images/characters/') ||
    urlStr.includes('char_3d_') ||
    urlStr.includes('fam_3d_')
  ) {
    return urlStr;
  }

  if (
    idLower === 'brielle' ||
    idLower.includes('brielle') ||
    nameLower === 'brielle' ||
    urlStr.includes('08bdac33')
  ) {
    return ILLUSTRATED_2D_SPRITES.brielle;
  }

  if (
    idLower === 'roxie' ||
    idLower === 'roxanne' ||
    idLower.includes('roxie') ||
    idLower.includes('roxanne') ||
    nameLower === 'roxanne' ||
    urlStr.includes('char_roxie')
  ) {
    return ILLUSTRATED_2D_SPRITES.roxie;
  }

  if (
    idLower === 'roxy' ||
    idLower.includes('roxy') ||
    nameLower === 'roxy' ||
    urlStr.includes('334f2809') ||
    urlStr.includes('char_roxy')
  ) {
    return ILLUSTRATED_2D_SPRITES.roxy;
  }

  if (
    idLower === 'amara' ||
    idLower === 'nylah' ||
    idLower.includes('amara') ||
    idLower.includes('nylah') ||
    nameLower.includes('nylah')
  ) {
    return ILLUSTRATED_2D_SPRITES.amara;
  }

  if (idLower === 'shea' || idLower === 'monique') {
    return ILLUSTRATED_2D_SPRITES.monique;
  }

  if (idLower === 'valentina') {
    return ILLUSTRATED_2D_SPRITES.valentina;
  }

  if (
    idLower === 'ty_poet' ||
    idLower.startsWith('ty_poet_') ||
    urlStr.includes('image_23f3213_3_5dcf1221') ||
    urlStr.includes('image_bc045628_3_ffc0c78b') ||
    urlStr.includes('image_68d03ae8_3_2dcf73d2') ||
    urlStr.includes('image_285a6191_3_d5a0583e')
  ) {
    return ILLUSTRATED_2D_SPRITES.ty_poet;
  }

  if (
    idLower === 'mary_poet' ||
    idLower.startsWith('mary_poet_') ||
    urlStr.includes('image_68d03ae8_2_25bf4e9a') ||
    urlStr.includes('image_bc045628_2_8e0901e8') ||
    urlStr.includes('image_285a6191_2_d977f64c') ||
    urlStr.includes('image_23f3213_2_d33a83e9')
  ) {
    return ILLUSTRATED_2D_SPRITES.mary_poet;
  }

  if (
    idLower === 'dezi_comedian' ||
    idLower.startsWith('dezi_') ||
    urlStr.includes('dezi_denim_signature_cutout') ||
    urlStr.includes('dezi_denim_roast_cutout') ||
    urlStr.includes('dezi_headset_corset_cutout') ||
    urlStr.includes('image_fda9df08_016a2307') ||
    urlStr.includes('image_a0ff2f23_ce1a67f8') ||
    urlStr.includes('image_8c6a57c3_f59b3f67') ||
    urlStr.includes('image_3626b9c_3_e824140d') ||
    urlStr.includes('image_37b1fbc2_3_45eabc35') ||
    urlStr.includes('image_f1ad512_2_00529b4c') ||
    urlStr.includes('image_b8af94b4_2_98061fff')
  ) {
    return ILLUSTRATED_2D_SPRITES.dezi_comedian;
  }

  if (
    idLower === 'letta_comedian' ||
    idLower.startsWith('letta_') ||
    urlStr.includes('letta_casual_cutout') ||
    urlStr.includes('letta_purple_sequin_cutout') ||
    urlStr.includes('letta_emerald_gown_cutout') ||
    urlStr.includes('image_bfb7e643_246558d8') ||
    urlStr.includes('image_a2e9e942_ddc5dd74') ||
    urlStr.includes('image_2e2d779a_72b9c0e0') ||
    urlStr.includes('image_f1ad512_3_4d07d342') ||
    urlStr.includes('image_37b1fbc2_2_3ac232b3') ||
    urlStr.includes('image_b8af94b4_3_103f423a') ||
    urlStr.includes('image_3626b9c_4_ddf46612')
  ) {
    return ILLUSTRATED_2D_SPRITES.letta_comedian;
  }

  const isBuiltinOrNewGirl =
    ILLUSTRATED_2D_SPRITE_IDS.has(idLower) ||
    idLower.startsWith('newgirl_') ||
    idLower.startsWith('audition_') ||
    idLower === 'india' ||
    idLower === 'sienna';

  const isLegacyOrInvalidAsset =
    !urlStr ||
    urlStr.includes('/assets/aistudio/') ||
    urlStr.includes('file_0000') ||
    urlStr.includes('image_f02fcb') ||
    urlStr.includes('image_af9cce20') ||
    urlStr.includes('stylized3d_') ||
    (isBuiltinOrNewGirl &&
      !urlStr.includes('char_3d_') &&
      !urlStr.startsWith('/images/characters/') &&
      !urlStr.startsWith('/assets/bgm3d/char_'));

  if (isLegacyOrInvalidAsset) {
    const safeRig =
      baseRigId && ILLUSTRATED_2D_SPRITE_IDS.has(baseRigId)
        ? (baseRigId as Illustrated2DCharacterId)
        : ILLUSTRATED_2D_SPRITE_IDS.has(idLower)
          ? (idLower as Illustrated2DCharacterId)
          : idLower === 'india'
            ? 'tiana'
            : idLower === 'sienna'
              ? 'diamond'
              : 'carmen';
    return ILLUSTRATED_2D_SPRITES[safeRig];
  }

  return urlStr;
}

/**
 * Returns either the custom user-taken portrait (for custom characters) or falls back to the sanitized 2D illustrated asset URL.
 */
export function getEffectivePortrait(
  targetId: string,
  defaultUrl: string,
  nameFallback?: string,
  baseRigId?: string
): string {
  const custom = getCustomPortrait(targetId);
  const isCustomOnly = (targetId || '').toLowerCase().startsWith('custom_');
  const candidate =
    custom &&
    (isCustomOnly || custom.startsWith('data:image/')) &&
    !targetId.toLowerCase().includes('roxy') &&
    !targetId.toLowerCase().includes('roxie')
      ? custom
      : defaultUrl;
  return sanitizeCharacterPortraitUrl(targetId, candidate, baseRigId, nameFallback);
}

