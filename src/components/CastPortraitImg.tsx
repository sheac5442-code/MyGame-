import React, { useEffect, useState } from 'react';
import {
  ILLUSTRATED_2D_SPRITES,
  Illustrated2DCharacterId,
} from '../data/illustratedCharacterSprites';
import { getCharacterHeadshotUrl } from '../services/characterRigEngine';
import { normalizeLocalImagePath } from '../services/localAssetLoader';
import { useStyledCharacterPortrait } from '../services/wardrobeEngine';
import { CharacterId, DialogueBeat, EpisodeData, VenueId } from '../types/game';

interface CastPortraitImgProps {
  characterId: CharacterId;
  alt: string;
  className?: string;
  seasonNumber?: number;
  episode?: EpisodeData | null;
  venueId?: VenueId | string;
  beat?: DialogueBeat | null;
  isConfessional?: boolean;
  isFightScene?: boolean;
  equippedOutfitId?: string | null;
  fallbackSrc?: string;
  /** When true, crops a clean centered headshot directly from the character's sprite artwork for circular avatars. */
  headshot?: boolean;
}

function normalizeCastPortraitId(id: string): string {
  const lower = String(id || '').trim().toLowerCase();
  if (lower === 'nylah') return 'amara';
  if (lower === 'shea' || lower === 'tyshea') return 'monique';
  if (lower === 'roxanne') return 'roxie';
  if (lower === 'india') return 'tiana';
  if (lower === 'sienna') return 'diamond';
  return lower;
}

export const CastPortraitImg: React.FC<CastPortraitImgProps> = ({
  characterId,
  alt,
  className = 'w-full h-full object-cover object-top',
  seasonNumber,
  episode,
  venueId,
  beat,
  isConfessional,
  isFightScene,
  equippedOutfitId,
  fallbackSrc,
  headshot = false,
}) => {
  const normalizedId = normalizeCastPortraitId(String(characterId));
  const { portraitSrc } = useStyledCharacterPortrait({
    characterId: normalizedId as CharacterId,
    seasonNumber,
    episode,
    venueId,
    beat,
    isConfessional,
    isFightScene,
    equippedOutfitId,
    fallbackSrc,
  });

  const canonicalFallback =
    ILLUSTRATED_2D_SPRITES[normalizedId as Illustrated2DCharacterId] ||
    ILLUSTRATED_2D_SPRITES.carmen;

  const primarySrc = normalizeLocalImagePath(portraitSrc || fallbackSrc || canonicalFallback);
  const normalizedFallback = fallbackSrc ? normalizeLocalImagePath(fallbackSrc) : canonicalFallback;

  const [fallbackTier, setFallbackTier] = useState<0 | 1 | 2>(0);
  const [headshotSrc, setHeadshotSrc] = useState<string | null>(null);

  useEffect(() => {
    setFallbackTier(0);
    setHeadshotSrc(null);
  }, [primarySrc, normalizedId]);

  const baseSrc =
    fallbackTier === 0
      ? primarySrc || canonicalFallback
      : fallbackTier === 1
        ? normalizedFallback && normalizedFallback !== primarySrc
          ? normalizedFallback
          : canonicalFallback
        : ILLUSTRATED_2D_SPRITES.carmen;

  useEffect(() => {
    if (!headshot) {
      setHeadshotSrc(null);
      return;
    }
    let cancelled = false;
    const sourceToCrop = baseSrc || canonicalFallback;
    getCharacterHeadshotUrl(normalizedId as CharacterId, sourceToCrop)
      .then((croppedUrl) => {
        if (!cancelled && croppedUrl) {
          setHeadshotSrc(croppedUrl);
        }
      })
      .catch(() => {
        // Keep baseSrc fallback cleanly
      });
    return () => {
      cancelled = true;
    };
  }, [headshot, normalizedId, baseSrc, canonicalFallback]);

  const resolvedSrc = (headshot && headshotSrc) || baseSrc || canonicalFallback;
  const isExternalHttp =
    resolvedSrc.startsWith('http://') || resolvedSrc.startsWith('https://');

  return (
    <img
      src={resolvedSrc}
      alt=""
      aria-label={alt}
      draggable={false}
      onContextMenu={(e) => e.preventDefault()}
      referrerPolicy={isExternalHttp ? 'no-referrer' : undefined}
      onError={() => {
        if (headshotSrc) {
          setHeadshotSrc(null);
        }
        setFallbackTier((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : prev));
      }}
      className={`${className} text-transparent select-none`}
      style={
        headshot
          ? { objectFit: 'cover', objectPosition: 'top center' }
          : undefined
      }
    />
  );
};

