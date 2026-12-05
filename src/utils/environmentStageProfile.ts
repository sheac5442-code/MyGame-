import { VenueId } from '../types/game';

export interface EnvironmentStageProfile {
  /** Base scale multiplier applied from bottom-center (`origin-bottom`) to match room depth & furniture scale */
  scale: number;
  /** Vertical floor-plane nudge (% of stage container height, positive moves feet slightly down onto foreground floor) */
  groundTranslateYPct: number;
  /** Tailwind height class tuned for 1-, 2-, or 3-character framing in this environment */
  heightClass: string;
}

/**
 * Standardized character scaling, vertical bottom-anchor alignment, and perspective grounding
 * per environment template so cast members always match furniture scale and room depth
 * (e.g., Glam Bedroom Suite, Confessional Studio, Grand Foyer, Boardroom, Rooftop, Street).
 */
export function getEnvironmentStageProfile(
  venueId: VenueId | undefined,
  castCount: number,
  isConfessional = false
): EnvironmentStageProfile {
  if (isConfessional || venueId === VenueId.CONFESSIONAL_ROOM) {
    return {
      scale: 1.09,
      groundTranslateYPct: 1.5,
      heightClass: 'h-full',
    };
  }

  const safeCount = Math.max(1, Math.min(3, castCount));

  // Intimate close-up bedroom / vanity / study / apartment interiors where furniture sits close to camera
  if (
    venueId === VenueId.GLAM_SUITE ||
    venueId === VenueId.PENTHOUSE_APARTMENT ||
    venueId === VenueId.GEN1_HERITAGE_STUDY ||
    venueId === VenueId.GEN2_MODERN_LOFT ||
    venueId === VenueId.GEN3_CREATOR_LOFT ||
    venueId === VenueId.POETS_CORNER
  ) {
    const isGlam = venueId === VenueId.GLAM_SUITE;
    return {
      scale: isGlam
        ? safeCount === 1
          ? 1.1
          : safeCount === 2
            ? 1.07
            : 1.04
        : safeCount === 1
          ? 1.06
          : 1.03,
      groundTranslateYPct: isGlam ? 2.5 : 2.0,
      heightClass:
        safeCount === 1
          ? 'h-full'
          : safeCount === 2
            ? 'h-[min(100%,62dvh)] sm:h-[min(100%,72dvh)] lg:h-full'
            : 'h-[min(100%,54dvh)] sm:h-[min(100%,64dvh)] lg:h-full',
    };
  }

  // Kitchen / VIP Lounge / Boutique / Boardroom / Nightclub mid-close luxury rooms
  if (
    venueId === VenueId.EXECUTIVE_KITCHEN ||
    venueId === VenueId.VIP_LOUNGE ||
    venueId === VenueId.BOARDROOM_COURT ||
    venueId === VenueId.LUXURY_BOUTIQUE ||
    venueId === VenueId.CITY_NIGHTCLUB
  ) {
    return {
      scale: safeCount === 1 ? 1.05 : safeCount === 2 ? 1.02 : 1.0,
      groundTranslateYPct: 2.0,
      heightClass:
        safeCount === 1
          ? 'h-full'
          : safeCount === 2
            ? 'h-[min(100%,58dvh)] sm:h-[min(100%,68dvh)] lg:h-full'
            : 'h-[min(100%,50dvh)] sm:h-[min(100%,62dvh)] lg:h-full',
    };
  }

  // Wide exterior / street / driveway / terrace / park / yacht / rooftop environments
  if (
    venueId === VenueId.NEIGHBORHOOD_STREET ||
    venueId === VenueId.MANSION_DRIVEWAY ||
    venueId === VenueId.GEN3_COURTSIDE_PARK ||
    venueId === VenueId.GEN2_FASHION_DISTRICT
  ) {
    return {
      scale: safeCount === 1 ? 0.96 : 0.94,
      groundTranslateYPct: 5.0,
      heightClass:
        safeCount === 1
          ? 'h-full'
          : safeCount === 2
            ? 'h-[min(100%,56dvh)] sm:h-[min(100%,66dvh)] lg:h-full'
            : 'h-[min(100%,48dvh)] sm:h-[min(100%,60dvh)] lg:h-full',
    };
  }

  if (
    venueId === VenueId.ROOFTOP_RESTAURANT ||
    venueId === VenueId.BEACH_CLUB ||
    venueId === VenueId.INTERNATIONAL_YACHT ||
    venueId === VenueId.GEN1_ESTATE_TERRACE
  ) {
    return {
      scale: safeCount === 1 ? 1.01 : 0.98,
      groundTranslateYPct: 3.0,
      heightClass:
        safeCount === 1
          ? 'h-full'
          : safeCount === 2
            ? 'h-[min(100%,56dvh)] sm:h-[min(100%,66dvh)] lg:h-full'
            : 'h-[min(100%,48dvh)] sm:h-[min(100%,60dvh)] lg:h-full',
    };
  }

  // Grand Foyer, Audition Stage, Soundstage Studio, Reunion Stage (canonical balanced full-body framing)
  return {
    scale: safeCount === 1 ? 1.04 : safeCount === 2 ? 1.01 : 0.98,
    groundTranslateYPct: 1.5,
    heightClass:
      safeCount === 1
        ? 'h-full'
        : safeCount === 2
          ? 'h-[min(100%,56dvh)] sm:h-[min(100%,66dvh)] lg:h-full'
          : 'h-[min(100%,48dvh)] sm:h-[min(100%,60dvh)] lg:h-full',
  };
}

export interface AfterDarkStageProfile {
  /** Base height multiplier on top of stage container */
  baseScale: number;
  /** Baseline vertical anchor above the bottom of the stage viewport (%) */
  baseBottomPct: number;
  /** Horizontal spread multiplier for multi-actor positioning */
  spreadFactor: number;
}

/**
 * Standardized character proportion & grounding calibration for Baddies After Dark sets
 * (Hot Seat Studio, Rooftop Terrace, Penthouse Lounge, Reunion Stage, Late-Night Kitchen/Suite).
 */
export function getAfterDarkStageProfile(
  locationLabel: string | undefined,
  actorCount: number
): AfterDarkStageProfile {
  const lower = (locationLabel || '').toLowerCase();
  const isIntimateRoom =
    lower.includes('hot seat') ||
    lower.includes('studio') ||
    lower.includes('suite') ||
    lower.includes('bedroom') ||
    lower.includes('penthouse') ||
    lower.includes('kitchen') ||
    lower.includes('lounge') ||
    lower.includes('confessional');

  const isRooftopOrWide =
    lower.includes('roof') ||
    lower.includes('terrace') ||
    lower.includes('reunion') ||
    lower.includes('stage');

  const baseScale =
    actorCount <= 1
      ? isIntimateRoom
        ? 1.12
        : 1.06
      : actorCount === 2
        ? isIntimateRoom
          ? 1.06
          : 1.02
        : isRooftopOrWide
          ? 0.98
          : 1.0;

  const spreadFactor =
    actorCount <= 1
      ? 12
      : actorCount === 2
        ? 25
        : actorCount === 3
          ? 27
          : 33;

  return {
    baseScale,
    baseBottomPct: isRooftopOrWide ? 1 : 0,
    spreadFactor,
  };
}
