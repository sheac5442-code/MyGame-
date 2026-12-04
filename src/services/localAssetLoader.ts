/**
 * Local Asset Loader, Title-Screen Preloader & Graceful Fallback Helpers.
 * Ensures all sprites, backgrounds, and UI audio load strictly from local paths
 * (`/images/...`, `/audio/...`, `/data/...`) with graceful fallbacks if any file is missing.
 */

import type React from 'react';

export const DEFAULT_CHARACTER_IMAGE = '/images/characters/char_carmen_v2.jpg';
export const DEFAULT_BACKGROUND_IMAGE = '/images/backgrounds/env_grand_foyer.webp';

export const LOCAL_AUDIO_SFX = {
  footstepsWood: '/audio/sfx/footsteps-wood.wav',
  footstepsTile: '/audio/sfx/footsteps-tile.wav',
  footstepsCarpet: '/audio/sfx/footsteps-carpet.wav',
  footstepsConcrete: '/audio/sfx/footsteps-concrete.wav',
  doorOpen: '/audio/sfx/door-open.wav',
  doorClose: '/audio/sfx/door-close.wav',
  doorLatch: '/audio/sfx/door-latch.wav',
  tvChannelChange: '/audio/sfx/tv-channel-change.wav',
  tvPower: '/audio/sfx/tv-power.wav',
} as const;

export type LocalAudioSfxKey = keyof typeof LOCAL_AUDIO_SFX;

export const LOCAL_ASSET_MANIFEST_URL = '/data/asset-manifest.json';

export const CORE_PRELOAD_IMAGES: readonly string[] = [
  // Core Title & Opening Mansion Backgrounds
  '/images/backgrounds/grand_foyer_b2b_1795614892389.webp',
  '/images/backgrounds/vip_lounge_b2b_clean_1795614919260.webp',
  '/images/backgrounds/glam_bedroom_b2b_1795614896901.webp',
  '/images/backgrounds/env_kitchen.webp',
  '/images/backgrounds/env_confessional.webp',
  '/images/backgrounds/env_grand_foyer.webp',
  '/images/backgrounds/executive_boardroom_court_1794613794516.webp',
  // Core Cutscene Environment Backdrops (0ms instant cutscene startup)
  '/images/backgrounds/cutscene_env_boardroom_1795576174842.webp',
  '/images/backgrounds/cutscene_env_city_sunrise_1795576171147.webp',
  '/images/backgrounds/cutscene_env_office_lobby_1795576173965.webp',
  '/images/backgrounds/cutscene_env_rooftop_night_1795576180327.webp',
  '/images/backgrounds/cutscene_env_secret_document_1795576179761.webp',
  '/images/backgrounds/cutscene_env_suv_curb_1795576172756.webp',
  // Core Cast Sprites
  '/images/characters/char_carmen_v2.jpg',
  '/images/characters/char_jayda.webp',
  '/images/characters/char_saige.webp',
  '/images/characters/char_nyx.webp',
  '/images/characters/char_priya.webp',
  '/images/characters/char_zena.webp',
  '/images/characters/char_amara.webp',
  '/images/characters/char_camille.webp',
  '/images/characters/char_monique.webp',
  '/images/characters/char_keisha.webp',
  '/images/characters/char_valentina.webp',
  '/images/characters/char_diamond.webp',
  '/images/characters/char_lexi.webp',
  '/images/characters/char_roxy.webp',
  '/images/characters/char_tiana.webp',
  '/images/characters/char_zuri.webp',
  '/images/characters/char_chanel.webp',
  '/images/characters/char_brielle.webp',
  '/images/characters/char_roxie.webp',
];

const preloadedImages = new Map<string, HTMLImageElement>();
const failedImageUrls = new Set<string>();
const rawAudioCache = new Map<LocalAudioSfxKey, ArrayBuffer>();
const failedAudioKeys = new Set<LocalAudioSfxKey>();
const decodedAudioByCtx = new WeakMap<AudioContext, Map<LocalAudioSfxKey, AudioBuffer>>();
const pendingDecodeByCtx = new WeakMap<AudioContext, Map<LocalAudioSfxKey, Promise<AudioBuffer | null>>>();

let preloadPromise: Promise<void> | null = null;

/**
 * Normalizes any legacy `/assets/bgm3d/...` or `/assets/aistudio/...` path to `/images/...`.
 */
export function normalizeLocalImagePath(url?: string | null): string {
  const raw = (url || '').trim();
  if (!raw) return DEFAULT_BACKGROUND_IMAGE;
  if (raw.startsWith('/assets/bgm3d/char_')) {
    return raw.replace('/assets/bgm3d/', '/images/characters/');
  }
  if (raw.startsWith('/assets/bgm3d/')) {
    return raw.replace('/assets/bgm3d/', '/images/backgrounds/');
  }
  if (raw.startsWith('/assets/aistudio/')) {
    return raw.replace('/assets/aistudio/', '/images/gallery/');
  }
  return raw;
}

/**
 * Graceful `onError` handler for any local `<img>` element.
 * Swaps cleanly to a verified local fallback asset and prevents infinite error loops.
 */
export function handleLocalImageError(
  event: React.SyntheticEvent<HTMLImageElement>,
  fallbackUrl: string = DEFAULT_BACKGROUND_IMAGE
): void {
  const img = event.currentTarget;
  if (!img || img.dataset.localFallbackApplied === '1') return;
  img.dataset.localFallbackApplied = '1';
  if (img.src) {
    failedImageUrls.add(img.getAttribute('src') || img.src);
  }
  img.src = fallbackUrl;
}

/**
 * Preloads a single local image into browser memory without throwing on missing files.
 */
export function preloadLocalImage(url: string): Promise<boolean> {
  if (typeof window === 'undefined' || !url) return Promise.resolve(false);
  const normalized = normalizeLocalImagePath(url);
  if (preloadedImages.has(normalized)) return Promise.resolve(true);

  return new Promise<boolean>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if ((img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0) {
        failedImageUrls.delete(normalized);
        preloadedImages.set(normalized, img);
        resolve(true);
      } else {
        resolve(false);
      }
    };
    img.onerror = () => {
      resolve(false);
    };
    img.src = normalized;
  });
}

/**
 * Fetches a local `/audio/sfx/*.wav` file into an in-memory ArrayBuffer with graceful fallback.
 */
async function preloadLocalAudioRaw(key: LocalAudioSfxKey): Promise<boolean> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return false;
  if (rawAudioCache.has(key)) return true;
  if (failedAudioKeys.has(key)) return false;

  try {
    const res = await fetch(LOCAL_AUDIO_SFX[key], { cache: 'force-cache' });
    if (!res.ok) {
      failedAudioKeys.add(key);
      return false;
    }
    const buf = await res.arrayBuffer();
    if (!buf || buf.byteLength < 44) {
      failedAudioKeys.add(key);
      return false;
    }
    rawAudioCache.set(key, buf);
    return true;
  } catch {
    failedAudioKeys.add(key);
    return false;
  }
}

/**
 * Returns a decoded AudioBuffer for a local SFX file if ready; kicks off async decode if raw bytes
 * are preloaded and returns null immediately so procedural fallback plays with 0ms latency.
 */
export function getDecodedLocalAudioBuffer(
  ctx: AudioContext,
  key: LocalAudioSfxKey
): AudioBuffer | null {
  let ctxMap = decodedAudioByCtx.get(ctx);
  if (!ctxMap) {
    ctxMap = new Map();
    decodedAudioByCtx.set(ctx, ctxMap);
  }
  const existing = ctxMap.get(key);
  if (existing) return existing;

  const raw = rawAudioCache.get(key);
  if (!raw || failedAudioKeys.has(key)) {
    // Trigger background load for future plays without blocking current audio
    if (!failedAudioKeys.has(key)) {
      void preloadLocalAudioRaw(key);
    }
    return null;
  }

  let pendingMap = pendingDecodeByCtx.get(ctx);
  if (!pendingMap) {
    pendingMap = new Map();
    pendingDecodeByCtx.set(ctx, pendingMap);
  }
  if (!pendingMap.has(key)) {
    const decodeTask = ctx
      .decodeAudioData(raw.slice(0))
      .then((decoded) => {
        ctxMap!.set(key, decoded);
        pendingMap!.delete(key);
        return decoded;
      })
      .catch(() => {
        failedAudioKeys.add(key);
        pendingMap!.delete(key);
        return null;
      });
    pendingMap.set(key, decodeTask);
  }
  return null;
}

/**
 * Decodes all already-fetched local SFX buffers into the given AudioContext once unlocked.
 */
export function warmLocalAudioBuffersForContext(ctx: AudioContext): void {
  (Object.keys(LOCAL_AUDIO_SFX) as LocalAudioSfxKey[]).forEach((key) => {
    getDecodedLocalAudioBuffer(ctx, key);
  });
}

/**
 * Lightweight title-screen preloader: warms core sprites, key backgrounds, and local UI sound
 * files into browser memory before the first episode starts.
 */
export function preloadCoreGameAssets(extraImageUrls: string[] = []): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();

  const extraTasks = extraImageUrls
    .filter((u): u is string => Boolean(u && !preloadedImages.has(normalizeLocalImagePath(u))))
    .map((u) => preloadLocalImage(u));

  if (!preloadPromise) {
    const imageTasks = CORE_PRELOAD_IMAGES.map((url) => preloadLocalImage(url));
    const audioTasks = (Object.keys(LOCAL_AUDIO_SFX) as LocalAudioSfxKey[]).map((key) =>
      preloadLocalAudioRaw(key)
    );
    preloadPromise = Promise.all([...imageTasks, ...audioTasks]).then(() => undefined);
  }

  if (extraTasks.length === 0) return preloadPromise;
  return Promise.all([preloadPromise, ...extraTasks]).then(() => undefined);
}
