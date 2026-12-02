import { useEffect, useMemo, useState } from 'react';
import { CAST_ROSTER, COMEDIANS_ROSTER, POETS_ROSTER } from '../data/charactersAndVoices';
import {
  getCharacterReunionPalette,
  getCharacterSeasonalPalette,
  getCharacterStyleDna,
  getSeasonTheme,
} from '../data/seasonalWardrobes';
import { OUTFIT_CATALOG } from '../data/venuesAndStore';
import { getStyledCharacterPortraitUrl } from './characterRigEngine';
import { getEffectivePortrait } from './customPortraitStorage';
import {
  CharacterId,
  DialogueBeat,
  EpisodeData,
  ResolvedWardrobeLook,
  SceneWardrobeMode,
  VenueId,
  WardrobeVisualSpec,
} from '../types/game';

export interface WardrobeContextInput {
  characterId: CharacterId;
  seasonNumber?: number;
  episode?: EpisodeData | null;
  venueId?: VenueId | string;
  beat?: DialogueBeat | null;
  isConfessional?: boolean;
  isFightScene?: boolean;
  equippedOutfitId?: string | null;
}

const VIP_STORE_COLOR_MAP: Record<
  string,
  { top: string; bottom: string; accent: string; trim: string; label: string }
> = {
  fit_carmen_vip_magenta: {
    top: '#be185d',
    bottom: '#500724',
    accent: '#facc15',
    trim: '#fef08a',
    label: 'Magenta Velvet Couture',
  },
  fit_jayda_gold_boss: {
    top: '#d97706',
    bottom: '#78350f',
    accent: '#fde047',
    trim: '#fef9c3',
    label: '24K Metallic Designer Set',
  },
  fit_saige_noir_trench: {
    top: '#1e1b4b',
    bottom: '#0f172a',
    accent: '#38bdf8',
    trim: '#e0f2fe',
    label: 'Midnight Patent & Diamond Coat',
  },
  fit_priya_vip_emerald: {
    top: '#047857',
    bottom: '#064e3b',
    accent: '#fbbf24',
    trim: '#fef3c7',
    label: 'Emerald Silk & 24K Gold Set',
  },
  fit_amara_vip_champagne: {
    top: '#c2410c',
    bottom: '#78350f',
    accent: '#fde047',
    trim: '#ffedd5',
    label: 'Champagne Gold CEO Couture',
  },
  fit_nyx_vip_amethyst: {
    top: '#7e22ce',
    bottom: '#18181b',
    accent: '#f472b6',
    trim: '#f5d0fe',
    label: 'Amethyst Studded Diamond Couture',
  },
  fit_zena_vip_velvet: {
    top: '#6d28d9',
    bottom: '#2e1065',
    accent: '#facc15',
    trim: '#fef08a',
    label: 'Royal Violet Velvet Runway Set',
  },
  fit_monique_vip_imperial: {
    top: '#065f46',
    bottom: '#022c22',
    accent: '#f59e0b',
    trim: '#fde68a',
    label: 'Imperial Jade & Diamond Jumpsuit',
  },
  fit_keisha_vip_crimson: {
    top: '#b91c1c',
    bottom: '#1c1917',
    accent: '#f59e0b',
    trim: '#fef3c7',
    label: 'Crimson Leather & 24K Designer Bomber',
  },
  fit_valentina_vip_rosegold: {
    top: '#db2777',
    bottom: '#831843',
    accent: '#fde047',
    trim: '#fce7f3',
    label: 'Rose-Gold Diamond Satin Couture',
  },
  fit_diamond_vip_crystal: {
    top: '#a21caf',
    bottom: '#3b0764',
    accent: '#e2e8f0',
    trim: '#ffffff',
    label: 'Crystal Orchid Platinum Corset',
  },
  fit_lexi_vip_scarlet: {
    top: '#be123c',
    bottom: '#4c0519',
    accent: '#facc15',
    trim: '#ffe4e6',
    label: 'Scarlet Velvet & Gold Designer Suit',
  },
  fit_tiana_vip_platinum: {
    top: '#475569',
    bottom: '#0f172a',
    accent: '#f8fafc',
    trim: '#e2e8f0',
    label: 'Liquid Platinum & Diamond Couture',
  },
  fit_zuri_vip_crown: {
    top: '#9333ea',
    bottom: '#1e1b4b',
    accent: '#facc15',
    trim: '#f3e8ff',
    label: '24K Gold-Trimmed Crown Violet Couture',
  },
  fit_chanel_vip_gold: {
    top: '#ca8a04',
    bottom: '#1c1917',
    accent: '#fef08a',
    trim: '#ffffff',
    label: 'Champagne Silk & 24K Runway Suit',
  },
};

export function getSeasonOutfitId(seasonNumber: number, characterId: CharacterId): string {
  const s = Math.max(1, Math.min(25, Math.round(seasonNumber || 1)));
  return `season_${s}_${String(characterId).toLowerCase()}`;
}

export function isSeasonAutoOutfitId(outfitId?: string | null): boolean {
  if (!outfitId) return true;
  if (outfitId.startsWith('season_')) return true;
  if (isPurchasedLuxuryOutfitId(outfitId)) return false;
  return outfitId.startsWith('fit_');
}

export function isPurchasedLuxuryOutfitId(outfitId?: string | null): boolean {
  if (!outfitId) return false;
  if (outfitId.startsWith('fit_luxury_')) return true;
  if (VIP_STORE_COLOR_MAP[outfitId]) return true;
  const item = OUTFIT_CATALOG.find((o) => o.id === outfitId);
  return Boolean(item && (item.cashCost ?? 0) > 0);
}

function lookupCharacterMeta(characterId: CharacterId) {
  const lower = String(characterId || '').toLowerCase();
  const normalized =
    lower === 'nylah'
      ? 'amara'
      : lower === 'shea' || lower === 'tyshea'
        ? 'monique'
        : lower === 'roxanne'
          ? 'roxie'
          : lower === 'india'
            ? 'tiana'
            : lower === 'sienna'
              ? 'diamond'
              : lower;
  return (
    CAST_ROSTER[characterId] ||
    CAST_ROSTER[normalized] ||
    POETS_ROSTER[characterId] ||
    POETS_ROSTER[normalized] ||
    COMEDIANS_ROSTER[characterId] ||
    COMEDIANS_ROSTER[normalized]
  );
}

/**
 * Deterministic Reunion detection:
 * Triggers exclusive Reunion Formal Glam across ALL attending cast (Main, Returning, Poets, Comedians)
 * whenever the episode or venue is a Reunion, then restores their regular seasonal outfit afterward.
 */
export function isReunionSceneContext(ctx: WardrobeContextInput): boolean {
  const venue = ctx.beat?.venueOverride || ctx.venueId || ctx.episode?.venueId || '';
  if (venue === VenueId.REUNION_STAGE) return true;
  if (ctx.episode?.isReunionEpisode) return true;
  if (ctx.episode?.episodeInSeason === 12) return true;
  const epTitle = ctx.episode?.title || '';
  const epSetting = ctx.episode?.settingLabel || '';
  if (/\breunion\b/i.test(epTitle) || /\breunion stage\b/i.test(epSetting)) {
    return true;
  }
  return false;
}

/**
 * Deterministic scene wardrobe mode selector:
 * 1. Reunion Formal Glam Override (automatic on any Reunion episode/stage, reverts afterward).
 * 2. Purchased Luxury Designer Clothing Upgrade (immediately active & persistent when equipped).
 * 3. Consistent Seasonal Outfit (Seasons 1–20+: stays 100% consistent across all regular episodes
 *    within a season and switches cleanly when seasonNumber increments).
 */
export function detectSceneWardrobeMode(ctx: WardrobeContextInput): SceneWardrobeMode {
  if (isReunionSceneContext(ctx)) {
    return 'reunion_gala';
  }

  if (ctx.equippedOutfitId && isPurchasedLuxuryOutfitId(ctx.equippedOutfitId)) {
    return 'vip_store_custom';
  }

  return 'seasonal_default';
}

export function resolveActiveSceneWardrobe(ctx: WardrobeContextInput): ResolvedWardrobeLook {
  const seasonNumber = Math.max(
    1,
    Math.min(25, Math.round(ctx.seasonNumber || ctx.episode?.season || 1))
  );
  const seasonTheme = getSeasonTheme(seasonNumber);
  const dna = getCharacterStyleDna(ctx.characterId);
  const member = lookupCharacterMeta(ctx.characterId);
  const sceneMode = detectSceneWardrobeMode(ctx);
  const baseCut = dna.preferredCut || seasonTheme.defaultCut;
  const seasonPalette = getCharacterSeasonalPalette(ctx.characterId, seasonNumber);

  // 1. AUTOMATIC REUNION FORMAL GLAM OVERRIDE (All Main Cast, Returning Cast, Poets, Comedians)
  if (sceneMode === 'reunion_gala') {
    const reunionPalette = getCharacterReunionPalette(ctx.characterId);
    const visualSpec: WardrobeVisualSpec = {
      cacheKey: `v3_reunion_s${seasonNumber}_${ctx.characterId}`,
      topHex: reunionPalette.topHex,
      bottomHex: reunionPalette.bottomHex,
      accentHex: reunionPalette.accentHex,
      trimHex: reunionPalette.trimHex,
      themeAccentHex: '#f59e0b',
      garmentCut: 'reunion_gown',
      footwearMode: 'stilettos',
      headwearMode: 'none',
      eyewearMode: 'none',
      jewelryMode: 'diamond_choker',
      removeDanglingEarrings: false,
      sheerCoverUp: false,
      satinSheen: true,
      rhinestoneSparkle: true,
      fauxFurCollar: false,
      recolorStrength: 0.72,
    };
    return {
      outfitId: `reunion_gala_s${seasonNumber}_${ctx.characterId}`,
      outfitName: reunionPalette.formalLabel,
      seasonNumber,
      seasonThemeName: seasonTheme.themeName,
      sceneMode,
      isSceneOverride: true,
      overrideLabel: 'Reunion Formal',
      styleSummary: `${reunionPalette.formalLabel} · 24K Diamond & Gold Reunion Couture`,
      visualSpec,
    };
  }

  // 2. PURCHASED LUXURY DESIGNER CLOTHING UPGRADE (Immediate visual swap + persistent)
  if (sceneMode === 'vip_store_custom' && ctx.equippedOutfitId) {
    const catalogOutfit = OUTFIT_CATALOG.find((o) => o.id === ctx.equippedOutfitId);
    const mapped = VIP_STORE_COLOR_MAP[ctx.equippedOutfitId];
    const reunionFallback = getCharacterReunionPalette(ctx.characterId);
    const topHex = mapped?.top || reunionFallback.topHex;
    const bottomHex = mapped?.bottom || reunionFallback.bottomHex;
    const accentHex = mapped?.accent || '#facc15';
    const trimHex = mapped?.trim || '#fef08a';
    const outfitName =
      catalogOutfit?.name || mapped?.label || `${member?.name || ctx.characterId} Luxury Couture`;
    const visualSpec: WardrobeVisualSpec = {
      cacheKey: `v3_lux_${ctx.equippedOutfitId}_${ctx.characterId}`,
      topHex,
      bottomHex,
      accentHex,
      trimHex,
      themeAccentHex: accentHex,
      garmentCut: 'reunion_gown',
      footwearMode: 'stilettos',
      headwearMode: 'none',
      eyewearMode: 'none',
      jewelryMode: 'diamond_choker',
      removeDanglingEarrings: false,
      sheerCoverUp: false,
      satinSheen: true,
      rhinestoneSparkle: true,
      fauxFurCollar: false,
      recolorStrength: 0.78,
    };
    return {
      outfitId: ctx.equippedOutfitId,
      outfitName,
      seasonNumber,
      seasonThemeName: seasonTheme.themeName,
      sceneMode,
      isSceneOverride: true,
      overrideLabel: 'Designer Luxury',
      styleSummary: `${outfitName} · 24K Gold & Diamond Couture Upgrade`,
      visualSpec,
    };
  }

  // 3. DETERMINISTIC SEASONAL WARDROBE (Seasons 1–20+: 100% consistent across all regular episodes of the season!)
  const visualSpec: WardrobeVisualSpec = {
    cacheKey: `v3_s${seasonNumber}_reg_${ctx.characterId}`,
    topHex: seasonPalette.topHex,
    bottomHex: seasonPalette.bottomHex,
    accentHex: seasonPalette.accentHex,
    trimHex: seasonPalette.trimHex,
    themeAccentHex: seasonTheme.primaryPalette[2] || seasonPalette.accentHex,
    garmentCut: baseCut,
    footwearMode: dna.preferredFootwear || seasonTheme.defaultFootwear,
    headwearMode: 'none',
    eyewearMode: 'none',
    jewelryMode: dna.preferredJewelry || seasonTheme.defaultJewelry,
    removeDanglingEarrings: false,
    sheerCoverUp: Boolean(seasonTheme.sheerCoverUp),
    satinSheen: seasonPalette.satinSheen,
    rhinestoneSparkle: seasonPalette.rhinestoneSparkle,
    fauxFurCollar: Boolean(seasonTheme.fauxFurCollar),
    recolorStrength: seasonNumber > 1 ? 0.45 : 0,
  };

  return {
    outfitId: getSeasonOutfitId(seasonNumber, ctx.characterId),
    outfitName: `S${seasonNumber} ${seasonPalette.aestheticTag} · ${dna.archetypeLabel}`,
    seasonNumber,
    seasonThemeName: seasonTheme.themeName,
    sceneMode: 'seasonal_default',
    isSceneOverride: false,
    overrideLabel: `S${seasonNumber} ${seasonTheme.shortTag}`,
    styleSummary: `Season ${seasonNumber} ${seasonPalette.aestheticTag} · ${seasonTheme.fashionSummary}`,
    visualSpec,
  };
}

/**
 * React hook returning a styled bust-up portrait URL reflecting the character's active
 * Season Outfit (Seasons 1–20+), Reunion Formal Glam, or Purchased Luxury Clothing Upgrade.
 */
export function useStyledCharacterPortrait(
  ctx: WardrobeContextInput & { fallbackSrc?: string }
): { portraitSrc: string; rawPortraitUrl: string; wardrobe: ResolvedWardrobeLook } {
  const member = lookupCharacterMeta(ctx.characterId);
  const rawPortraitUrl =
    ctx.fallbackSrc ||
    (member
      ? getEffectivePortrait(
          ctx.characterId,
          member.portraitUrl,
          member.name,
          member.baseRigId
        )
      : '');

  const wardrobe = useMemo(
    () =>
      resolveActiveSceneWardrobe({
        characterId: ctx.characterId,
        seasonNumber: ctx.seasonNumber,
        episode: ctx.episode,
        venueId: ctx.venueId,
        beat: ctx.beat,
        isConfessional: ctx.isConfessional,
        isFightScene: ctx.isFightScene,
        equippedOutfitId: ctx.equippedOutfitId,
      }),
    [
      ctx.characterId,
      ctx.seasonNumber,
      ctx.episode,
      ctx.venueId,
      ctx.beat,
      ctx.isConfessional,
      ctx.isFightScene,
      ctx.equippedOutfitId,
    ]
  );

  const [styledUrl, setStyledUrl] = useState<string>(rawPortraitUrl);

  useEffect(() => {
    setStyledUrl(rawPortraitUrl);
    if (
      !rawPortraitUrl ||
      rawPortraitUrl.startsWith('data:image/svg') ||
      ctx.characterId === 'narrator'
    ) {
      return;
    }
    // Skip re-rendering portrait if Season 1 default (recolorStrength === 0) to keep S1 instantaneous
    if (wardrobe.visualSpec.recolorStrength <= 0.01) {
      return;
    }
    let cancelled = false;
    getStyledCharacterPortraitUrl(
      ctx.characterId,
      rawPortraitUrl,
      wardrobe.visualSpec
    ).then((url) => {
      if (!cancelled && url) {
        setStyledUrl(url);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [ctx.characterId, rawPortraitUrl, wardrobe.visualSpec]);

  return { portraitSrc: styledUrl || rawPortraitUrl, rawPortraitUrl, wardrobe };
}
