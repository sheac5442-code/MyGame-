import React, { useEffect, useState } from 'react';
import {
  ILLUSTRATED_2D_SPRITES,
  Illustrated2DCharacterId,
} from '../data/illustratedCharacterSprites';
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
}) => {
  const { portraitSrc } = useStyledCharacterPortrait({
    characterId,
    seasonNumber,
    episode,
    venueId,
    beat,
    isConfessional,
    isFightScene,
    equippedOutfitId,
    fallbackSrc,
  });

  const primarySrc = portraitSrc || fallbackSrc || '';
  const canonicalFallback =
    ILLUSTRATED_2D_SPRITES[String(characterId).toLowerCase() as Illustrated2DCharacterId] ||
    ILLUSTRATED_2D_SPRITES.carmen;

  const [fallbackTier, setFallbackTier] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    setFallbackTier(0);
  }, [primarySrc, characterId]);

  const resolvedSrc =
    fallbackTier === 0
      ? primarySrc || canonicalFallback
      : fallbackTier === 1
        ? fallbackSrc && fallbackSrc !== primarySrc
          ? fallbackSrc
          : canonicalFallback
        : ILLUSTRATED_2D_SPRITES.carmen;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      draggable={false}
      onContextMenu={(e) => e.preventDefault()}
      referrerPolicy="no-referrer"
      onError={() => {
        setFallbackTier((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : prev));
      }}
      className={className}
    />
  );
};
