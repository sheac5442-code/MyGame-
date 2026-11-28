import React, { useMemo, useState } from 'react';
import envBoardroomImg from '../assets/images/cutscene_env_boardroom_1795576174842.webp';
import envCitySunriseImg from '../assets/images/cutscene_env_city_sunrise_1795576171147.webp';
import envOfficeLobbyImg from '../assets/images/cutscene_env_office_lobby_1795576173965.webp';
import envRooftopNightImg from '../assets/images/cutscene_env_rooftop_night_1795576180327.webp';
import envSecretDocumentImg from '../assets/images/cutscene_env_secret_document_1795576179761.webp';
import envSuvCurbImg from '../assets/images/cutscene_env_suv_curb_1795576172756.webp';
import {
  CutsceneCameraPreset,
  CutsceneEnvironmentId,
} from '../data/cinematicCutscenesData';

interface CinematicCutscene3DStageProps {
  environmentId: CutsceneEnvironmentId;
  cameraPreset: CutsceneCameraPreset;
  cinematicCameraMode: boolean;
  wallScreenHeadline?: string;
  wallScreenSubtext?: string;
  wallScreenMode?:
    | 'brand'
    | 'empire_project'
    | 'million_dollar'
    | 'tv_executive'
    | 'tv_black'
    | 'pitch_charts'
    | 'contract_doc'
    | 'email_notice'
    | 'competitor_logo'
    | 'security_audit'
    | 'phase_two'
    | 'participants_doc'
    | 'northstar_live'
    | 'founding_review'
    | 'unknown_call';
  elevatorOpen?: number;
  showSuv?: boolean;
  showSkateboard?: boolean;
  showLaptopOpen?: boolean;
  showHelicopter?: boolean;
  lightsFlicker?: boolean;
  rainEffect?: boolean;
  isPaused?: boolean;
}

interface StageCameraFraming {
  scale: number;
  translateX: number;
  translateY: number;
  origin?: string;
}

const ENVIRONMENT_IMAGE_MAP: Record<
  CutsceneEnvironmentId,
  { src: string; alt: string; fallbackGradient: string }
> = {
  city_sunrise: {
    src: envCitySunriseImg,
    alt: 'Aerial sunrise city skyline with sunlit glass high-rises and grand boulevard',
    fallbackGradient: 'linear-gradient(180deg, #2d1b3d 0%, #c27848 52%, #181326 100%)',
  },
  suv_curb: {
    src: envSuvCurbImg,
    alt: 'Glossy black luxury Cadillac Escalade SUV and stretch limousine parked outside marble corporate tower entrance',
    fallbackGradient: 'linear-gradient(180deg, #1b182a 0%, #3a2b3d 48%, #0f0e16 100%)',
  },
  office_lobby: {
    src: envOfficeLobbyImg,
    alt: 'Marble-and-glass luxury corporate penthouse atrium with brushed-gold elevator bank and warm LED lighting',
    fallbackGradient: 'linear-gradient(180deg, #1d192b 0%, #3d2e29 52%, #12101a 100%)',
  },
  elevator_reveal: {
    src: envBoardroomImg,
    alt: 'Luxury executive glass boardroom revealed behind brushed-gold and stainless-steel elevator doors',
    fallbackGradient: 'linear-gradient(180deg, #111324 0%, #241b35 55%, #090811 100%)',
  },
  boardroom: {
    src: envBoardroomImg,
    alt: 'Luxury executive glass boardroom with polished black marble conference table and panoramic twilight city skyline',
    fallbackGradient: 'linear-gradient(180deg, #121526 0%, #241c32 55%, #0b0a12 100%)',
  },
  investor_room: {
    src: envBoardroomImg,
    alt: 'Executive investor presentation boardroom overlooking the illuminated skyline',
    fallbackGradient: 'linear-gradient(180deg, #0f1629 0%, #1d1b33 55%, #0a0912 100%)',
  },
  company_lounge: {
    src: envOfficeLobbyImg,
    alt: 'Luxury corporate penthouse lounge with velvet curved sofas, black marble coffee table, and golden-hour city views',
    fallbackGradient: 'linear-gradient(180deg, #241a30 0%, #5c3d35 50%, #15101d 100%)',
  },
  evening_hallway: {
    src: envRooftopNightImg,
    alt: 'Late-evening executive glass hallway overlooking the night skyline with brushed-steel elevator bay',
    fallbackGradient: 'linear-gradient(180deg, #0b1326 0%, #16182c 52%, #080910 100%)',
  },
  rooftop_night: {
    src: envRooftopNightImg,
    alt: 'Luxury skyscraper executive rooftop terrace overlooking panoramic night city lights',
    fallbackGradient: 'linear-gradient(180deg, #060a17 0%, #131b33 52%, #070810 100%)',
  },
  secret_document: {
    src: envSecretDocumentImg,
    alt: 'Close-up of a confidential business equity agreement on an obsidian executive desk beside a gold fountain pen',
    fallbackGradient: 'linear-gradient(180deg, #0b0910 0%, #1c1614 55%, #060509 100%)',
  },
  confessional_studio: {
    src: envBoardroomImg,
    alt: 'Dark velvet purple reality-show confessional studio with tufted black leather interview chair and warm rim spotlights',
    fallbackGradient: 'linear-gradient(180deg, #1b0c2e 0%, #2c134a 52%, #0c0615 100%)',
  },
  upscale_restaurant: {
    src: envRooftopNightImg,
    alt: 'Candlelit luxury private dining room with black marble table, wine cellar glow, and night skyline windows',
    fallbackGradient: 'linear-gradient(180deg, #170e10 0%, #341d15 50%, #090609 100%)',
  },
  night_surveillance: {
    src: envSuvCurbImg,
    alt: 'Late-night rain-slicked city street with dark luxury SUV parked across from illuminated glass corporate headquarters',
    fallbackGradient: 'linear-gradient(180deg, #060a16 0%, #121a2d 52%, #04060b 100%)',
  },
  company_archives: {
    src: envSecretDocumentImg,
    alt: 'Moody corporate basement archives filled with metal filing cabinets, archived banker boxes, and a glowing legacy computer terminal',
    fallbackGradient: 'linear-gradient(180deg, #120f0b 0%, #241c13 52%, #090806 100%)',
  },
  marcus_office: {
    src: envBoardroomImg,
    alt: 'Ultra-luxury corner skyscraper executive office at dusk with panoramic city skyline windows and obsidian marble desk',
    fallbackGradient: 'linear-gradient(180deg, #0c1730 0%, #1d1a26 52%, #08090f 100%)',
  },
};

function getCameraFraming(
  preset: CutsceneCameraPreset,
  cinematic: boolean
): StageCameraFraming {
  const boost = cinematic ? 1.04 : 1.0;
  switch (preset) {
    case 'aerial_sunrise':
      return { scale: 1.04 * boost, translateX: 0, translateY: 0 };
    case 'push_highrise':
      return { scale: 1.24 * boost, translateX: 0, translateY: 3.5 };
    case 'suv_closeup_nylah':
      return { scale: 1.08 * boost, translateX: 4.0, translateY: -5.2 };
    case 'suv_mirror_zena':
      return { scale: 1.1 * boost, translateX: 1.5, translateY: -5.5 };
    case 'phone_jayda':
      return { scale: 1.06 * boost, translateX: -2.8, translateY: -6.5 };
    case 'lobby_walk_nyx':
      return { scale: 1.08 * boost, translateX: 1.5, translateY: -1.0 };
    case 'elevator_open_carmen':
      return { scale: 1.18 * boost, translateX: 0, translateY: -1.5 };
    case 'atrium_priya':
      return { scale: 1.06 * boost, translateX: -2.2, translateY: -1.0 };
    case 'skate_saige':
      return { scale: 1.08 * boost, translateX: -2.5, translateY: -2.5 };
    case 'group_orbit_360':
      return { scale: 1.03 * boost, translateX: 0, translateY: -0.5 };
    case 'elevator_boardroom_reveal':
      return { scale: 1.14 * boost, translateX: 0, translateY: 1.5 };
    case 'boardroom_wide':
      return { scale: 1.04 * boost, translateX: 0, translateY: 0 };
    case 'boardroom_speaker_left':
      return { scale: 1.1 * boost, translateX: 2.8, translateY: -0.8 };
    case 'boardroom_speaker_right':
      return { scale: 1.1 * boost, translateX: -2.8, translateY: -0.8 };
    case 'boardroom_tv_push':
      return { scale: 1.38 * boost, translateX: 0, translateY: 4.8 };
    case 'lounge_duo':
      return { scale: 1.1 * boost, translateX: 1.8, translateY: -1.5 };
    case 'lounge_wide':
      return { scale: 1.03 * boost, translateX: 0, translateY: 0 };
    case 'phone_text_closeup':
      return { scale: 1.16 * boost, translateX: 2.5, translateY: -2.0 };
    case 'hallway_night_nyx':
      return { scale: 1.09 * boost, translateX: 2.5, translateY: -1.0 };
    case 'hallway_elevator_priya':
      return { scale: 1.16 * boost, translateX: -4.2, translateY: 0.5 };
    case 'investor_wide':
      return { scale: 1.05 * boost, translateX: 0, translateY: 0 };
    case 'investor_panel':
      return { scale: 1.12 * boost, translateX: 0, translateY: 1.5 };
    case 'investor_nyx_zoom':
      return { scale: 1.15 * boost, translateX: -2.5, translateY: -1.2 };
    case 'rooftop_skyline':
      return { scale: 1.05 * boost, translateX: 1.5, translateY: 0 };
    case 'rooftop_helicopter_pullback':
      return { scale: 1.02, translateX: 0, translateY: 2.0 };
    case 'contract_signature_zoom':
      return { scale: 1.14 * boost, translateX: 1.5, translateY: -2.5 };
    case 'confessional_closeup':
      return { scale: 1.1 * boost, translateX: 0, translateY: -1.4 };
    case 'restaurant_wide':
      return { scale: 1.05 * boost, translateX: 0, translateY: -0.5 };
    case 'restaurant_faceoff':
      return { scale: 1.12 * boost, translateX: 0.8, translateY: -1.2 };
    case 'restaurant_folder_closeup':
      return { scale: 1.2 * boost, translateX: -2.2, translateY: -2.2 };
    case 'surveillance_watch':
      return { scale: 1.08 * boost, translateX: -1.2, translateY: 0.6 };
    case 'surveillance_pullaway':
      return { scale: 1.02, translateX: 2.2, translateY: 1.2 };
    case 'table_reaction_pan':
      return { scale: 1.09 * boost, translateX: -1.6, translateY: -0.6 };
    case 'nyx_freeze_zoom':
      return { scale: 1.2 * boost, translateX: 2.8, translateY: -1.6 };
    case 'archives_wide':
      return { scale: 1.05 * boost, translateX: 0, translateY: -0.4 };
    case 'archives_cabinet_zoom':
      return { scale: 1.14 * boost, translateX: -2.0, translateY: -1.2 };
    case 'archives_stamp_closeup':
      return { scale: 1.24 * boost, translateX: -3.2, translateY: -1.8 };
    case 'marcus_office_wide':
      return { scale: 1.05 * boost, translateX: 0, translateY: 0 };
    case 'marcus_desk_faceoff':
      return { scale: 1.12 * boost, translateX: -1.2, translateY: -0.8 };
    case 'marcus_window_turn':
      return { scale: 1.16 * boost, translateX: -3.4, translateY: 0.8 };
    case 'boardroom_rain_orbit':
      return { scale: 1.08 * boost, translateX: 0, translateY: -0.6 };
    case 'nylah_extreme_closeup':
      return { scale: 1.25 * boost, translateX: 0, translateY: -2.2 };
    default:
      return { scale: 1.05 * boost, translateX: 0, translateY: 0 };
  }
}

/**
 * Detailed, shaded realistic SVG luxury vehicles for smooth passing street traffic
 * (Zero blocky rectangles — sculpted roofs, tinted glass, chrome beltlines, alloy wheels, LED headlights & taillights)
 */
const PassingLuxuryVehicle: React.FC<{
  variant: 'sedan' | 'coupe' | 'suv';
  direction: 'right' | 'left';
  bodyTop: string;
  bodyBottom: string;
  durationSec: number;
  delaySec: number;
  bottomPct: number;
  widthPct: number;
  opacity: number;
  isPaused: boolean;
}> = ({
  variant,
  direction,
  bodyTop,
  bodyBottom,
  durationSec,
  delaySec,
  bottomPct,
  widthPct,
  opacity,
  isPaused,
}) => {
  const uid = `${variant}_${direction}_${Math.round(delaySec * 10)}`;
  const flip = direction === 'left' ? 'scaleX(-1)' : undefined;

  return (
    <div
      className="absolute inset-x-0 pointer-events-none"
      style={{ bottom: `${bottomPct}%`, opacity }}
    >
      <div
        style={{
          width: `${widthPct}%`,
          animation: `${
            direction === 'right' ? 'cutsceneDriveRight' : 'cutsceneDriveLeft'
          } ${durationSec}s linear ${delaySec}s infinite`,
          animationPlayState: isPaused ? 'paused' : 'running',
        }}
      >
        <div style={{ transform: flip }}>
          <svg
            viewBox="0 0 360 120"
            className="w-full h-auto overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`paint_${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={bodyTop} />
                <stop offset="48%" stopColor={bodyBottom} />
                <stop offset="100%" stopColor="#05060a" />
              </linearGradient>
              <linearGradient id={`glass_${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#526885" stopOpacity="0.92" />
                <stop offset="45%" stopColor="#121a29" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#070a12" stopOpacity="0.98" />
              </linearGradient>
              <linearGradient id={`headBeam_${uid}`} x1="0" y1="0.5" x2="1" y2="0.5">
                <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.52" />
                <stop offset="55%" stopColor="#fde68a" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
              </linearGradient>
              <radialGradient id={`tailGlow_${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ff2d55" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#e11d48" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#e11d48" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`rim_${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f8fafc" />
                <stop offset="55%" stopColor="#94a3b8" />
                <stop offset="100%" stopColor="#334155" />
              </radialGradient>
            </defs>

            {/* Soft road contact shadow beneath chassis */}
            <ellipse cx="180" cy="106" rx="148" ry="10" fill="rgba(4,4,9,0.72)" />

            {/* Forward warm LED headlight beam cone */}
            <polygon
              points="332,68 465,48 465,102 332,84"
              fill={`url(#headBeam_${uid})`}
            />

            {/* Rear ruby taillight glow halo */}
            <ellipse cx="26" cy="70" rx="22" ry="12" fill={`url(#tailGlow_${uid})`} />

            {variant === 'suv' ? (
              <>
                {/* Luxury SUV Sculpted Body */}
                <path
                  d="M28,88 L26,56 Q28,46 42,40 L76,22 Q86,18 106,18 L216,18 Q232,18 244,28 L272,46 L326,51 Q342,54 344,68 L342,88 Q340,94 330,94 L300,94 Q295,68 272,68 Q249,68 244,94 L118,94 Q113,68 90,68 Q67,68 62,94 L36,94 Q28,94 28,88 Z"
                  fill={`url(#paint_${uid})`}
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="1.2"
                />
                {/* SUV Tinted Greenhouse Windows */}
                <path
                  d="M78,44 L96,24 L152,24 L152,45 Z M160,24 L214,24 Q226,24 236,32 L254,46 L160,46 Z M44,44 L68,26 L71,44 Z"
                  fill={`url(#glass_${uid})`}
                />
                {/* Chrome Window Trim & Door Beltline */}
                <path
                  d="M44,45 L256,47"
                  stroke="rgba(226,232,240,0.62)"
                  strokeWidth="1.8"
                  fill="none"
                />
                <path
                  d="M96,24 L220,24"
                  stroke="rgba(248,250,252,0.45)"
                  strokeWidth="1.3"
                  fill="none"
                />
              </>
            ) : variant === 'coupe' ? (
              <>
                {/* Sleek Luxury Sports Coupe Body */}
                <path
                  d="M24,88 L26,64 Q32,54 54,50 L102,30 Q124,22 168,23 Q202,24 232,44 L318,54 Q342,58 345,74 L342,89 Q338,94 326,94 L300,94 Q295,69 273,69 Q251,69 246,94 L118,94 Q113,69 91,69 Q69,69 64,94 L34,94 Q24,94 24,88 Z"
                  fill={`url(#paint_${uid})`}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.2"
                />
                {/* Coupe Tinted Cabin */}
                <path
                  d="M96,49 L126,30 Q152,27 180,29 L222,47 Z"
                  fill={`url(#glass_${uid})`}
                />
                {/* Specular Side Crease */}
                <path
                  d="M42,64 Q180,58 328,64"
                  stroke="rgba(248,250,252,0.34)"
                  strokeWidth="1.4"
                  fill="none"
                />
              </>
            ) : (
              <>
                {/* Luxury Executive Sedan Body */}
                <path
                  d="M22,88 L24,60 Q28,50 48,48 L96,28 Q112,23 148,23 L206,23 Q228,24 248,45 L322,52 Q342,56 344,72 L342,89 Q338,94 328,94 L300,94 Q295,68 273,68 Q251,68 246,94 L118,94 Q113,68 91,68 Q69,68 64,94 L32,94 Q22,94 22,88 Z"
                  fill={`url(#paint_${uid})`}
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="1.2"
                />
                {/* Sedan Tinted Greenhouse */}
                <path
                  d="M96,47 L118,28 L166,28 L166,47 Z M174,28 L206,28 Q222,29 238,47 L174,47 Z"
                  fill={`url(#glass_${uid})`}
                />
                {/* Chrome Trim Strip */}
                <path
                  d="M94,48 L242,48"
                  stroke="rgba(226,232,240,0.65)"
                  strokeWidth="1.6"
                  fill="none"
                />
                <path
                  d="M36,78 L328,78"
                  stroke="rgba(226,232,240,0.28)"
                  strokeWidth="1.1"
                  fill="none"
                />
              </>
            )}

            {/* LED Headlight & Taillight Clusters */}
            <path
              d="M322,60 L341,64 L339,71 L320,68 Z"
              fill="#fffbeb"
              opacity="0.96"
            />
            <rect x="24" y="62" width="14" height="7" rx="2" fill="#f43f5e" />

            {/* Spoked Alloy Wheels (Front & Rear) */}
            {[91, 273].map((cx) => (
              <g key={cx} transform={`translate(${cx}, 89)`}>
                <circle r="19" fill="#0b0c10" stroke="#1e293b" strokeWidth="2" />
                <g
                  style={{
                    animation: `cutsceneWheelSpin ${Math.max(
                      0.45,
                      durationSec / 14
                    )}s linear infinite`,
                    animationPlayState: isPaused ? 'paused' : 'running',
                  }}
                >
                  <circle r="12.5" fill={`url(#rim_${uid})`} />
                  <circle r="4" fill="#0f172a" />
                  <line x1="-11" y1="0" x2="11" y2="0" stroke="#0f172a" strokeWidth="1.6" />
                  <line x1="0" y1="-11" x2="0" y2="11" stroke="#0f172a" strokeWidth="1.6" />
                  <line x1="-8" y1="-8" x2="8" y2="8" stroke="#0f172a" strokeWidth="1.3" />
                  <line x1="8" y1="-8" x2="-8" y2="8" stroke="#0f172a" strokeWidth="1.3" />
                </g>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
};

/**
 * Brushed-Gold & Stainless-Steel Sliding Elevator Doors (realistic architectural finish, zero blocky slabs)
 */
const MetallicElevatorDoors: React.FC<{
  openRatio: number;
  floorLabel?: string;
  variant: 'lobby_bay' | 'hallway_bay' | 'reveal_portal';
}> = ({ openRatio, floorLabel = 'PH', variant }) => {
  const clamped = Math.max(0, Math.min(1, openRatio));
  const slidePct = clamped * 92;

  const doorMetalBg =
    variant === 'hallway_bay'
      ? 'linear-gradient(90deg, #4b5563 0%, #94a3b8 24%, #cbd5e1 48%, #64748b 78%, #334155 100%)'
      : 'linear-gradient(90deg, #5a4424 0%, #b89452 26%, #e7cf95 50%, #9c793b 78%, #4d391d 100%)';

  const frameBorder =
    variant === 'hallway_bay'
      ? 'border-amber-200/45 shadow-[inset_0_0_18px_rgba(253,224,71,0.22)]'
      : 'border-[#e5c377]/75 shadow-[inset_0_0_24px_rgba(245,208,120,0.25)]';

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Warm illuminated penthouse elevator cab / interior glow behind doors */}
      {variant !== 'reveal_portal' && (
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            opacity: Math.min(1, clamped * 1.15),
            background:
              'radial-gradient(ellipse at 50% 20%, rgba(254,243,199,0.92) 0%, rgba(217,164,74,0.62) 48%, rgba(28,22,34,0.94) 100%)',
          }}
        />
      )}

      {/* Left Sliding Brushed-Metal Door */}
      <div
        className={`absolute inset-y-0 left-0 w-1/2 border-r border-black/45 transition-transform duration-1000 ease-out ${frameBorder}`}
        style={{
          transform: `translate3d(-${slidePct}%, 0, 0)`,
          background: doorMetalBg,
        }}
      >
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.16) 0px, rgba(255,255,255,0.16) 1px, transparent 1px, transparent 4px)',
          }}
        />
        <div className="absolute inset-y-3 right-2 w-[2px] bg-gradient-to-b from-amber-100/70 via-amber-300/35 to-transparent" />
      </div>

      {/* Right Sliding Brushed-Metal Door */}
      <div
        className={`absolute inset-y-0 right-0 w-1/2 border-l border-black/45 transition-transform duration-1000 ease-out ${frameBorder}`}
        style={{
          transform: `translate3d(${slidePct}%, 0, 0)`,
          background: doorMetalBg,
        }}
      >
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.16) 0px, rgba(255,255,255,0.16) 1px, transparent 1px, transparent 4px)',
          }}
        />
        <div className="absolute inset-y-3 left-2 w-[2px] bg-gradient-to-b from-amber-100/70 via-amber-300/35 to-transparent" />
      </div>

      {/* Subtle architectural transom floor display */}
      {variant === 'reveal_portal' && (
        <div
          className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded bg-[#0c0a12]/90 border border-[#e5c377]/60 text-[10px] font-mono tracking-[0.25em] text-amber-200 uppercase shadow-lg transition-opacity duration-500"
          style={{ opacity: 1 - clamped * 0.7 }}
        >
          EXECUTIVE PENTHOUSE · {floorLabel}
        </div>
      )}
    </div>
  );
};

/**
 * Properly Framed, Unclipped Architectural Boardroom Wall Display
 */
const BoardroomWallDisplay: React.FC<{
  mode: NonNullable<CinematicCutscene3DStageProps['wallScreenMode']>;
  headline: string;
  subtext: string;
}> = ({ mode, headline, subtext }) => {
  if (mode === 'tv_black') {
    return (
      <div className="w-full h-full bg-[#06070c] relative overflow-hidden border border-white/10">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            background:
              'linear-gradient(125deg, rgba(255,255,255,0.16) 0%, transparent 42%, rgba(255,255,255,0.05) 100%)',
          }}
        />
      </div>
    );
  }

  if (mode === 'pitch_charts') {
    const bars = [
      { label: 'Q1', pct: 34, color: 'from-sky-500 to-sky-300' },
      { label: 'Q2', pct: 52, color: 'from-indigo-500 to-indigo-300' },
      { label: 'Q3', pct: 72, color: 'from-purple-500 to-fuchsia-400' },
      { label: 'Q4', pct: 88, color: 'from-pink-500 to-rose-400' },
      { label: 'Y2', pct: 98, color: 'from-amber-500 to-yellow-300' },
    ];
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#081020] via-[#121026] to-[#080912] border border-amber-300/45 p-2 flex flex-col justify-between overflow-hidden">
        <div className="flex items-center justify-between gap-1 border-b border-white/10 pb-1">
          <span className="text-[clamp(6px,0.75vw,10px)] font-display font-extrabold tracking-wider text-amber-200 uppercase truncate">
            {headline || 'THE EMPIRE PROJECT'}
          </span>
          <span className="text-[clamp(5px,0.62vw,9px)] font-mono text-emerald-300 shrink-0">
            +340% ARR
          </span>
        </div>
        <div className="flex-1 flex items-end justify-around gap-1.5 pt-1.5 pb-0.5 px-1">
          {bars.map((b) => (
            <div key={b.label} className="flex-1 h-full flex flex-col items-center justify-end gap-0.5">
              <div
                className={`w-full rounded-t bg-gradient-to-t ${b.color} shadow-sm`}
                style={{ height: `${b.pct}%` }}
              />
              <span className="text-[clamp(5px,0.58vw,8px)] font-mono text-slate-300 leading-none">
                {b.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'contract_doc') {
    return (
      <div className="w-full h-full bg-gradient-to-b from-[#0b1020] to-[#070912] border border-amber-300/60 p-2 flex flex-col justify-between overflow-hidden">
        <div className="flex items-center justify-between border-b border-amber-300/25 pb-1">
          <span className="text-[clamp(5px,0.62vw,9px)] font-mono font-bold text-amber-300 uppercase truncate">
            {headline || 'UNAUTHORIZED PARTNERSHIP'}
          </span>
          <span className="text-[clamp(4.5px,0.52vw,8px)] font-mono text-rose-400 shrink-0">
            UNAPPROVED
          </span>
        </div>
        <div className="space-y-1 my-1">
          <div className="h-1 w-[86%] bg-slate-500/45 rounded-full" />
          <div className="h-1 w-[72%] bg-slate-500/35 rounded-full" />
          <div className="h-1 w-[92%] bg-amber-300/35 rounded-full" />
          <div className="h-1 w-[64%] bg-slate-500/35 rounded-full" />
        </div>
        <div className="flex items-center justify-between pt-1 border-t border-white/10 text-[clamp(4.5px,0.52vw,8px)] font-mono text-slate-300">
          <span className="truncate">{subtext || 'SIGNED · AUTH TOKEN'}</span>
          <span className="text-amber-200 italic shrink-0">Authorized</span>
        </div>
      </div>
    );
  }

  if (mode === 'email_notice') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#230914] via-[#13081a] to-[#08060e] border border-rose-500/70 p-2 flex flex-col justify-center items-center text-center overflow-hidden">
        <span className="text-[clamp(4.5px,0.55vw,8px)] font-mono font-bold tracking-[0.2em] text-rose-400 uppercase">
          INCOMING PRIORITY MAIL
        </span>
        <p className="mt-1 text-[clamp(6px,0.9vw,13px)] font-display font-black text-white uppercase leading-tight max-w-[96%] truncate">
          {headline || 'FINAL NOTICE'}
        </p>
        <p className="mt-0.5 text-[clamp(4.5px,0.58vw,8.5px)] font-mono text-amber-200/90 truncate max-w-[96%]">
          {subtext || 'PARTNERSHIP CONFIRMATION'}
        </p>
      </div>
    );
  }

  if (mode === 'competitor_logo') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#070b14] via-[#11192c] to-[#05070e] border border-amber-400/80 p-2 flex flex-col items-center justify-center text-center overflow-hidden">
        <svg viewBox="0 0 64 40" className="w-[26%] h-auto mb-1" aria-hidden="true">
          <polygon
            points="32,3 58,36 46,36 32,16 18,36 6,36"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="3.2"
          />
          <polygon points="32,19 41,36 23,36" fill="#f43f5e" opacity="0.85" />
        </svg>
        <p className="text-[clamp(6px,0.92vw,13px)] font-display font-black tracking-[0.2em] text-amber-200 uppercase leading-none truncate max-w-[96%]">
          {headline || 'VANGUARD APEX'}
        </p>
        <p className="mt-0.5 text-[clamp(4.5px,0.55vw,8px)] font-mono tracking-[0.18em] text-rose-400 uppercase truncate max-w-[96%]">
          {subtext || 'RIVAL HOLDING GROUP'}
        </p>
      </div>
    );
  }

  if (mode === 'security_audit') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#08131f] via-[#0e1529] to-[#070812] border border-cyan-400/55 p-2 flex flex-col justify-between overflow-hidden">
        <div className="flex items-center justify-between border-b border-cyan-400/25 pb-1">
          <span className="text-[clamp(5px,0.62vw,9px)] font-mono font-bold text-cyan-300 uppercase truncate">
            {headline || 'INTERNAL ACCESS AUDIT'}
          </span>
          <span className="text-[clamp(4.5px,0.52vw,8px)] font-mono text-rose-400 shrink-0">
            BREACH
          </span>
        </div>
        <div className="space-y-1 font-mono text-[clamp(4.5px,0.52vw,8px)] text-slate-300 leading-tight">
          <div className="flex justify-between">
            <span className="text-cyan-200">NODE_04 · HQ_INT</span>
            <span className="text-amber-300">AUTH_OK</span>
          </div>
          <div className="flex justify-between">
            <span className="text-rose-300">ACCT_LOG · TRACE</span>
            <span className="text-rose-400">FLAGGED</span>
          </div>
        </div>
        <p className="text-[clamp(4.5px,0.52vw,8px)] font-mono text-amber-200/90 uppercase truncate">
          {subtext || 'INTERNAL COMPANY NETWORK'}
        </p>
      </div>
    );
  }

  if (mode === 'phase_two') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#1f0610] via-[#0d0614] to-[#050409] border border-rose-500/80 p-2 flex flex-col items-center justify-center text-center overflow-hidden">
        <span className="text-[clamp(4.5px,0.55vw,8px)] font-mono font-bold tracking-[0.22em] text-rose-400 uppercase">
          ENCRYPTED OVERRIDE
        </span>
        <p className="mt-1 text-[clamp(6.5px,1.02vw,15px)] font-display font-black tracking-[0.14em] text-transparent bg-clip-text bg-gradient-to-r from-rose-200 via-amber-200 to-rose-300 uppercase leading-tight max-w-[96%]">
          {headline || 'PROJECT BOARDROOM — PHASE TWO'}
        </p>
        <p className="mt-0.5 text-[clamp(4.5px,0.55vw,8px)] font-mono tracking-[0.16em] text-slate-300 uppercase truncate max-w-[96%]">
          {subtext || '7 TARGETS ACTIVE'}
        </p>
      </div>
    );
  }

  if (mode === 'participants_doc' || mode === 'founding_review') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#081022] via-[#101228] to-[#06070f] border border-amber-400/70 p-2 flex flex-col justify-between overflow-hidden">
        <div className="flex items-center justify-between border-b border-amber-300/25 pb-1">
          <span className="text-[clamp(4.8px,0.58vw,8.5px)] font-mono font-bold text-amber-300 uppercase truncate">
            {headline || 'PROJECT BOARDROOM'}
          </span>
          <span className="text-[clamp(4.5px,0.5vw,7.5px)] font-mono text-rose-400 shrink-0">
            CLASSIFIED
          </span>
        </div>
        <div className="space-y-1 my-1">
          <div className="h-1 w-[88%] bg-amber-300/45 rounded-full" />
          <div className="h-1 w-[74%] bg-slate-400/40 rounded-full" />
          <div className="h-1 w-[62%] bg-rose-400/45 rounded-full" />
        </div>
        <p className="text-[clamp(4.5px,0.52vw,8px)] font-mono text-slate-300 uppercase truncate">
          {subtext || 'ORIGINAL PARTICIPANTS'}
        </p>
      </div>
    );
  }

  if (mode === 'northstar_live') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#170914] via-[#0c1428] to-[#05070e] border border-rose-500/75 p-2 flex flex-col items-center justify-center text-center overflow-hidden">
        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-[clamp(4.5px,0.52vw,7.5px)] font-mono font-bold tracking-[0.2em] text-white uppercase">
          LIVE INTERVIEW
        </span>
        <p className="mt-1 text-[clamp(6px,0.9vw,13px)] font-display font-black tracking-[0.12em] text-amber-200 uppercase leading-tight max-w-[96%] truncate">
          {headline || 'NORTHSTAR HOLDINGS'}
        </p>
        <p className="mt-0.5 text-[clamp(4.5px,0.52vw,8px)] font-mono text-slate-300 uppercase truncate max-w-[96%]">
          {subtext || 'BREAKING BUSINESS NETWORK'}
        </p>
      </div>
    );
  }

  if (mode === 'unknown_call') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#1a050d] via-[#090612] to-[#040308] border border-rose-500/80 p-2 flex flex-col items-center justify-center text-center overflow-hidden">
        <span className="text-[clamp(4.5px,0.55vw,8px)] font-mono font-bold tracking-[0.22em] text-rose-400 uppercase">
          INCOMING VIDEO CALL
        </span>
        <p className="mt-1 text-[clamp(6.5px,1.05vw,15px)] font-display font-black tracking-[0.16em] text-white uppercase leading-tight">
          {headline || 'CALLER ID: UNKNOWN'}
        </p>
        <div className="mt-1.5 flex items-center gap-1">
          <span className="w-1.5 h-2.5 rounded-full bg-rose-400 animate-pulse" />
          <span className="w-1.5 h-4 rounded-full bg-amber-300 animate-pulse" />
          <span className="w-1.5 h-3 rounded-full bg-rose-400 animate-pulse" />
          <span className="w-1.5 h-2 rounded-full bg-amber-300 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full h-full relative flex flex-col items-center justify-center text-center px-3 py-2 overflow-hidden border border-[#e5c377]/65"
      style={{
        background:
          mode === 'million_dollar'
            ? 'radial-gradient(ellipse at center, #2d1444 0%, #140b24 68%, #090611 100%)'
            : 'radial-gradient(ellipse at center, #221235 0%, #10091c 70%, #07050e 100%)',
      }}
    >
      {/* Architectural inset gold hairline border */}
      <div className="absolute inset-1.5 border border-[#e5c377]/30 pointer-events-none" />
      <p className="text-[clamp(5px,0.65vw,10px)] font-mono font-semibold tracking-[0.22em] text-amber-300/95 uppercase leading-tight max-w-full truncate">
        {subtext || 'EXECUTIVE HEADQUARTERS'}
      </p>
      <p className="mt-1 text-[clamp(8px,1.25vw,19px)] font-display font-black tracking-[0.09em] text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-white to-amber-200 uppercase leading-tight max-w-[96%] break-words">
        {headline || 'BADDIES TO BOARDROOMS'}
      </p>
      <div className="mt-1.5 w-[42%] h-[1.5px] bg-gradient-to-r from-transparent via-amber-300/85 to-transparent" />
    </div>
  );
};

/**
 * Sleek Executive Twin-Turbine Helicopter for Rooftop Night Finale
 */
const ExecutiveNightHelicopter: React.FC<{ isPaused: boolean }> = ({ isPaused }) => (
  <div
    className="absolute top-[11%] inset-x-0 pointer-events-none z-20"
    aria-hidden="true"
  >
    <div
      className="w-[22%] min-w-[140px] max-w-[270px]"
      style={{
        animation: 'cutsceneHeliFlight 17s ease-in-out infinite',
        animationPlayState: isPaused ? 'paused' : 'running',
      }}
    >
      <svg viewBox="0 0 320 120" className="w-full h-auto overflow-visible">
        <defs>
          <linearGradient id="heliBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="52%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
          <linearGradient id="heliGlass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="heliBeam" x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.42" />
            <stop offset="65%" stopColor="#fde68a" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Volumetric Searchlight Cone */}
        <polygon points="236,68 330,178 242,188 214,70" fill="url(#heliBeam)" />

        {/* Blurred Spinning Main Rotor Disc */}
        <ellipse
          cx="188"
          cy="24"
          rx="108"
          ry="4.5"
          fill="rgba(226,232,240,0.45)"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1"
        />
        <rect x="184" y="24" width="8" height="12" fill="#475569" />

        {/* Tail Boom & Fin */}
        <path
          d="M140,48 L44,44 L34,26 L46,26 L56,42 L140,56 Z"
          fill="url(#heliBody)"
        />
        <line x1="48" y1="47" x2="142" y2="52" stroke="#f59e0b" strokeWidth="1.8" />
        {/* Tail Rotor Blur */}
        <circle
          cx="36"
          cy="34"
          r="11"
          fill="rgba(226,232,240,0.28)"
          stroke="rgba(248,250,252,0.4)"
          strokeWidth="1"
        />
        {/* Red Anti-Collision Strobe */}
        <circle cx="40" cy="24" r="3.2" fill="#fb7185" />

        {/* Sculpted Fuselage */}
        <path
          d="M132,54 Q146,34 196,34 Q236,34 252,52 Q262,62 246,72 Q212,78 158,74 Q134,70 132,54 Z"
          fill="url(#heliBody)"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1"
        />
        {/* Tinted Cockpit Canopy */}
        <path
          d="M196,38 Q228,38 244,52 Q246,60 226,62 L194,60 Z"
          fill="url(#heliGlass)"
        />
        {/* Gold Executive Livery Pinstripe */}
        <path
          d="M140,61 Q196,65 246,62"
          stroke="#f59e0b"
          strokeWidth="2.4"
          fill="none"
        />
        {/* Landing Skids */}
        <path
          d="M158,74 L154,84 M222,74 L226,84 M142,84 L244,84 Q252,84 256,79"
          stroke="#cbd5e1"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </div>
  </div>
);

export const CinematicCutscene3DStage: React.FC<CinematicCutscene3DStageProps> = ({
  environmentId,
  cameraPreset,
  cinematicCameraMode,
  wallScreenHeadline = 'BADDIES TO BOARDROOMS',
  wallScreenSubtext = '',
  wallScreenMode = 'brand',
  elevatorOpen = 0,
  showSkateboard = false,
  showLaptopOpen = false,
  showHelicopter = false,
  lightsFlicker = false,
  rainEffect = false,
  isPaused = false,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const envConfig = ENVIRONMENT_IMAGE_MAP[environmentId] || ENVIRONMENT_IMAGE_MAP.city_sunrise;

  const framing = useMemo(
    () => getCameraFraming(cameraPreset, cinematicCameraMode),
    [cameraPreset, cinematicCameraMode]
  );

  const imgFailed = Boolean(failedImages[environmentId]);

  return (
    <div
      className="absolute inset-0 w-full h-full overflow-hidden bg-[#07050e] select-none"
      aria-label={envConfig.alt}
    >
      {/* Aspect-locked 16:9 cover plane so all architectural overlays stay 100% locked to the background pixels across phone, tablet, and desktop */}
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          width: 'max(100%, calc(100dvh * 16 / 9))',
          height: 'max(100%, calc(100vw * 9 / 16))',
          aspectRatio: '16 / 9',
        }}
      >
        {/* Smooth Cinematic Camera Choreography Layer */}
        <div
          className="relative w-full h-full transition-transform duration-[1400ms] ease-out will-change-transform"
          style={{
            transform: `scale(${framing.scale}) translate3d(${framing.translateX}%, ${framing.translateY}%, 0)`,
          }}
        >
          {/* Subtle continuous breathing camera drift when Cinematic Cam is enabled */}
          <div
            className="relative w-full h-full"
            style={
              cinematicCameraMode
                ? {
                    animation: 'cutsceneCamDrift 16s ease-in-out infinite',
                    animationPlayState: isPaused ? 'paused' : 'running',
                  }
                : undefined
            }
          >
            {/* Photorealistic High-Detail Luxury Environment Backdrop */}
            {!imgFailed ? (
              <img
                src={envConfig.src}
                alt={envConfig.alt}
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [environmentId]: true }))
                }
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div
                className="absolute inset-0 w-full h-full"
                style={{ background: envConfig.fallbackGradient }}
              />
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 1: SUNRISE CITYSCAPE — AERIAL MOVING TRAFFIC & SUN  */}
            {/* =============================================================== */}
            {environmentId === 'city_sunrise' && (
              <>
                {/* Warm Sunrise Atmospheric Glow on Central Flagship Tower */}
                <div
                  className="absolute pointer-events-none"
                  style={{
                    left: '26%',
                    top: '4%',
                    width: '32%',
                    height: '38%',
                    background:
                      'radial-gradient(circle, rgba(254,240,180,0.48) 0%, rgba(251,146,60,0.16) 45%, transparent 72%)',
                    animation: 'cutsceneSunGlow 7s ease-in-out infinite',
                    animationPlayState: isPaused ? 'paused' : 'running',
                  }}
                />

                {/* Smooth Animated Aerial Avenue Traffic Streams */}
                <div
                  className="absolute overflow-hidden pointer-events-none"
                  style={{
                    left: '44.5%',
                    top: '50%',
                    width: '11%',
                    height: '50%',
                  }}
                >
                  {[
                    { lane: '28%', delay: 0, dur: 6.4, dir: 'north' },
                    { lane: '36%', delay: -2.2, dur: 7.2, dir: 'north' },
                    { lane: '42%', delay: -4.1, dur: 5.8, dir: 'north' },
                    { lane: '58%', delay: -1.1, dur: 6.1, dir: 'south' },
                    { lane: '66%', delay: -3.5, dur: 7.0, dir: 'south' },
                    { lane: '74%', delay: -5.0, dur: 5.6, dir: 'south' },
                  ].map((car, idx) => (
                    <div
                      key={idx}
                      className="absolute w-1.5 h-3 rounded-full"
                      style={{
                        left: car.lane,
                        background:
                          car.dir === 'north'
                            ? 'linear-gradient(180deg, #fef08a 0%, rgba(251,191,36,0.2) 100%)'
                            : 'linear-gradient(180deg, rgba(244,63,94,0.25) 0%, #fb7185 100%)',
                        boxShadow:
                          car.dir === 'north'
                            ? '0 0 8px rgba(254,240,138,0.85)'
                            : '0 0 8px rgba(251,113,133,0.85)',
                        animation: `${
                          car.dir === 'north'
                            ? 'cutsceneAvenueNorth'
                            : 'cutsceneAvenueSouth'
                        } ${car.dur}s linear ${car.delay}s infinite`,
                        animationPlayState: isPaused ? 'paused' : 'running',
                      }}
                    />
                  ))}
                </div>
              </>
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 2: LUXURY SUV & LIMO CURB — REAL PASSING TRAFFIC    */}
            {/* =============================================================== */}
            {environmentId === 'suv_curb' && (
              <>
                {/* Subtle living headlight shimmer on parked Escalade & Stretch Limo */}
                <div
                  className="absolute pointer-events-none"
                  style={{
                    left: '18.5%',
                    top: '65%',
                    width: '13%',
                    height: '12%',
                    background:
                      'radial-gradient(ellipse at center, rgba(255,251,235,0.42) 0%, transparent 72%)',
                    animation: 'cutsceneSunGlow 4.5s ease-in-out infinite',
                    animationPlayState: isPaused ? 'paused' : 'running',
                  }}
                />
                <div
                  className="absolute pointer-events-none"
                  style={{
                    left: '61%',
                    top: '69%',
                    width: '11%',
                    height: '9%',
                    background:
                      'radial-gradient(ellipse at center, rgba(255,251,235,0.48) 0%, transparent 72%)',
                    animation: 'cutsceneSunGlow 5.2s ease-in-out 1.2s infinite',
                    animationPlayState: isPaused ? 'paused' : 'running',
                  }}
                />

                {/* Detailed Realistic Passing Street Traffic on Foreground Boulevard */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                  <PassingLuxuryVehicle
                    variant="sedan"
                    direction="right"
                    bodyTop="#262c3a"
                    bodyBottom="#0d1018"
                    durationSec={12.5}
                    delaySec={-2.5}
                    bottomPct={2.5}
                    widthPct={23}
                    opacity={0.92}
                    isPaused={isPaused}
                  />
                  <PassingLuxuryVehicle
                    variant="coupe"
                    direction="left"
                    bodyTop="#94a3b8"
                    bodyBottom="#334155"
                    durationSec={10.8}
                    delaySec={-6.4}
                    bottomPct={6.2}
                    widthPct={20}
                    opacity={0.86}
                    isPaused={isPaused}
                  />
                  <PassingLuxuryVehicle
                    variant="suv"
                    direction="right"
                    bodyTop="#1f1b2e"
                    bodyBottom="#090810"
                    durationSec={15.2}
                    delaySec={-9.8}
                    bottomPct={1.2}
                    widthPct={26}
                    opacity={0.94}
                    isPaused={isPaused}
                  />
                </div>

                {/* Realistic Skateboard Prop for Saige's Entrance (Beat 9) */}
                {showSkateboard && (
                  <div
                    className="absolute bottom-[11.5%] left-[56%] w-[11%] min-w-[96px] max-w-[165px] pointer-events-none"
                    style={{
                      animation: 'cutsceneSkateRoll 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                      animationPlayState: isPaused ? 'paused' : 'running',
                    }}
                  >
                    <svg viewBox="0 0 180 54" className="w-full h-auto" aria-hidden="true">
                      <ellipse cx="90" cy="48" rx="74" ry="5" fill="rgba(0,0,0,0.62)" />
                      {/* Deck with upward nose/tail kick */}
                      <path
                        d="M12,24 Q24,30 42,30 L138,30 Q156,30 168,24 L170,29 Q156,36 138,36 L42,36 Q24,36 10,29 Z"
                        fill="#1e1b4b"
                        stroke="#c084fc"
                        strokeWidth="1.5"
                      />
                      {/* Metallic Trucks */}
                      <rect x="44" y="36" width="12" height="6" rx="2" fill="#cbd5e1" />
                      <rect x="124" y="36" width="12" height="6" rx="2" fill="#cbd5e1" />
                      {/* Violet Urethane Wheels */}
                      <circle cx="46" cy="44" r="6" fill="#a855f7" stroke="#f5d0fe" strokeWidth="1.4" />
                      <circle cx="56" cy="44" r="6" fill="#9333ea" stroke="#e9d5ff" strokeWidth="1.2" />
                      <circle cx="126" cy="44" r="6" fill="#a855f7" stroke="#f5d0fe" strokeWidth="1.4" />
                      <circle cx="136" cy="44" r="6" fill="#9333ea" stroke="#e9d5ff" strokeWidth="1.2" />
                    </svg>
                  </div>
                )}
              </>
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 3: PENTHOUSE GLASS ATRIUM & BRUSHED-GOLD ELEVATORS  */}
            {/* =============================================================== */}
            {environmentId === 'office_lobby' && (
              <>
                {/* Properly Framed, Unclipped Architectural Building Sign Above Elevator Bank */}
                <div
                  className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center px-3 py-1 rounded-sm bg-[#0f0c14]/92 border border-[#e5c377]/75 shadow-[0_6px_22px_rgba(0,0,0,0.65)] pointer-events-none"
                  style={{
                    top: '40.0%',
                    width: '23.8%',
                    minHeight: '3.6%',
                  }}
                >
                  <span className="text-[clamp(7px,0.92vw,14px)] font-display font-black tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-[#f7e2a8] via-[#fff7e0] to-[#d9a94e] uppercase whitespace-nowrap leading-none">
                    BADDIES TO BOARDROOMS
                  </span>
                </div>

                {/* Animated Center Brushed-Gold Elevator Portal (Opens Smoothly for Carmen on Beat 7) */}
                <div
                  className="absolute pointer-events-none"
                  style={{
                    left: '48.25%',
                    top: '49.3%',
                    width: '3.55%',
                    height: '12.6%',
                  }}
                >
                  <MetallicElevatorDoors
                    openRatio={elevatorOpen}
                    variant="lobby_bay"
                  />
                </div>
              </>
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 4: ELEVATOR REVEAL INTO EXECUTIVE BOARDROOM         */}
            {/* =============================================================== */}
            {environmentId === 'elevator_reveal' && (
              <>
                {/* Properly Framed Unclipped Boardroom Wall Sign Inside Rear Screen Bezel */}
                <div
                  className="absolute pointer-events-none rounded-[2px] overflow-hidden shadow-[0_0_24px_rgba(245,208,120,0.22)]"
                  style={{
                    left: '41.2%',
                    top: '35.8%',
                    width: '17.6%',
                    height: '18.2%',
                  }}
                >
                  <BoardroomWallDisplay
                    mode={wallScreenMode}
                    headline={wallScreenHeadline || 'BADDIES TO BOARDROOMS'}
                    subtext={wallScreenSubtext || 'SEVEN WOMEN · ONE EMPIRE'}
                  />
                </div>

                {/* Realistic Brushed-Gold & Stainless-Steel Sliding Elevator Portal Foreground Frame */}
                <div className="absolute inset-0 pointer-events-none">
                  {/* Architectural Left & Right Marble-and-Brass Elevator Jambs */}
                  <div
                    className="absolute inset-y-0 left-0 w-[6%] border-r border-[#e5c377]/65"
                    style={{
                      background:
                        'linear-gradient(90deg, #0d0a12 0%, #1c1624 65%, #8a6c34 100%)',
                    }}
                  />
                  <div
                    className="absolute inset-y-0 right-0 w-[6%] border-l border-[#e5c377]/65"
                    style={{
                      background:
                        'linear-gradient(270deg, #0d0a12 0%, #1c1624 65%, #8a6c34 100%)',
                    }}
                  />
                  {/* Sliding Brushed Metallic Doors Parting Open Smoothly */}
                  <div className="absolute inset-y-0 left-[6%] right-[6%]">
                    <MetallicElevatorDoors
                      openRatio={elevatorOpen}
                      floorLabel="52 · BOARDROOM"
                      variant="reveal_portal"
                    />
                  </div>
                </div>
              </>
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 5: EXECUTIVE BOARDROOM & INVESTOR PRESENTATION ROOM */}
            {/* =============================================================== */}
            {(environmentId === 'boardroom' || environmentId === 'investor_room') && (
              <>
                {/* Live Unclipped Executive Display Locked Inside Recessed Rear Monitor Bezel */}
                <div
                  className="absolute pointer-events-none rounded-[2px] overflow-hidden shadow-[0_0_26px_rgba(245,208,120,0.24)]"
                  style={{
                    left: '41.2%',
                    top: '35.8%',
                    width: '17.6%',
                    height: '18.2%',
                  }}
                >
                  <BoardroomWallDisplay
                    mode={wallScreenMode}
                    headline={wallScreenHeadline}
                    subtext={wallScreenSubtext}
                  />
                </div>

                {/* Sleek Open Executive Laptop on the Polished Black Marble Table */}
                {showLaptopOpen && (
                  <div
                    className="absolute pointer-events-none"
                    style={{
                      left: '43.5%',
                      top: '65.5%',
                      width: '8.5%',
                    }}
                  >
                    <svg viewBox="0 0 120 72" className="w-full h-auto" aria-hidden="true">
                      <ellipse cx="60" cy="64" rx="48" ry="6" fill="rgba(0,0,0,0.55)" />
                      {/* Open Brushed-Aluminum Lid */}
                      <rect
                        x="22"
                        y="10"
                        width="76"
                        height="44"
                        rx="3"
                        fill="#1e293b"
                        stroke="#cbd5e1"
                        strokeWidth="2"
                      />
                      {/* Glowing Analytics Screen */}
                      <rect x="26" y="14" width="68" height="36" rx="1.5" fill="#0c1b33" />
                      <polyline
                        points="32,42 46,35 58,38 72,26 88,20"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="2.2"
                      />
                      <rect x="32" y="21" width="22" height="3" rx="1" fill="#fbbf24" />
                      {/* Tapered Aluminum Base */}
                      <polygon
                        points="12,56 108,56 116,62 4,62"
                        fill="#cbd5e1"
                        stroke="#64748b"
                        strokeWidth="1"
                      />
                    </svg>
                  </div>
                )}
              </>
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 6: LATE-EVENING HALLWAY — BRUSHED STEEL ELEVATOR    */}
            {/* =============================================================== */}
            {environmentId === 'evening_hallway' && (
              <div
                className="absolute pointer-events-none"
                style={{
                  left: '60.9%',
                  top: '38.6%',
                  width: '7.1%',
                  height: '21.5%',
                }}
              >
                <MetallicElevatorDoors
                  openRatio={elevatorOpen}
                  variant="hallway_bay"
                />
              </div>
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 7: ROOFTOP NIGHT — EXECUTIVE HELICOPTER FLYOVER     */}
            {/* =============================================================== */}
            {environmentId === 'rooftop_night' && showHelicopter && (
              <ExecutiveNightHelicopter isPaused={isPaused} />
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 8: SECRET DOCUMENT — MYSTERIOUS HIDDEN NAME SHADOW  */}
            {/* =============================================================== */}
            {environmentId === 'secret_document' && (
              <div
                className="absolute pointer-events-none"
                style={{
                  left: '35%',
                  top: '63%',
                  width: '33%',
                  height: '21%',
                  transform: 'rotate(-14deg)',
                  background:
                    'radial-gradient(ellipse at center, rgba(6,4,10,0.94) 0%, rgba(8,6,14,0.86) 52%, rgba(8,6,14,0) 86%)',
                  filter: 'blur(5px)',
                }}
              />
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 9: CONFESSIONAL STUDIO — PURPLE & GOLD RIM SPOTLIGHT */}
            {/* =============================================================== */}
            {environmentId === 'confessional_studio' && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 24%, rgba(192,132,252,0.18) 0%, rgba(245,158,11,0.08) 38%, rgba(8,4,16,0.52) 100%)',
                }}
              />
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 10: UPSCALE RESTAURANT — WARM CANDLELIGHT SHIMMER   */}
            {/* =============================================================== */}
            {environmentId === 'upscale_restaurant' && (
              <div
                className="absolute pointer-events-none"
                style={{
                  left: '34%',
                  top: '46%',
                  width: '32%',
                  height: '32%',
                  background:
                    'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(234,88,12,0.12) 48%, transparent 74%)',
                  animation: 'cutsceneCandleShimmer 3.6s ease-in-out infinite',
                  animationPlayState: isPaused ? 'paused' : 'running',
                }}
              />
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 11: NIGHT SURVEILLANCE — DISTANT HEADLIGHT GLOW     */}
            {/* =============================================================== */}
            {environmentId === 'night_surveillance' && (
              <>
                <div
                  className="absolute pointer-events-none"
                  style={{
                    left: '20%',
                    top: '56%',
                    width: '28%',
                    height: '22%',
                    background:
                      'radial-gradient(ellipse at center, rgba(254,243,199,0.28) 0%, rgba(56,189,248,0.1) 52%, transparent 76%)',
                    animation: 'cutsceneSunGlow 5.5s ease-in-out infinite',
                    animationPlayState: isPaused ? 'paused' : 'running',
                  }}
                />
                <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-65">
                  <PassingLuxuryVehicle
                    variant="sedan"
                    direction="left"
                    bodyTop="#1e293b"
                    bodyBottom="#070a12"
                    durationSec={16.5}
                    delaySec={-5.2}
                    bottomPct={2.5}
                    widthPct={22}
                    opacity={0.72}
                    isPaused={isPaused}
                  />
                </div>
              </>
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 12: COMPANY ARCHIVES — LEGACY TERMINAL AMBER GLOW   */}
            {/* =============================================================== */}
            {environmentId === 'company_archives' && (
              <div
                className="absolute pointer-events-none"
                style={{
                  left: '72%',
                  top: '44%',
                  width: '22%',
                  height: '28%',
                  background:
                    'radial-gradient(circle, rgba(251,191,36,0.28) 0%, rgba(217,119,6,0.09) 52%, transparent 74%)',
                  animation: 'cutsceneCandleShimmer 4.2s ease-in-out infinite',
                  animationPlayState: isPaused ? 'paused' : 'running',
                }}
              />
            )}

            {/* =============================================================== */}
            {/* ENVIRONMENT 13: MARCUS SKYLINE OFFICE — TWILIGHT CITY SHIMMER   */}
            {/* =============================================================== */}
            {environmentId === 'marcus_office' && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 42%, rgba(56,189,248,0.1) 0%, rgba(245,158,11,0.06) 45%, rgba(5,7,14,0.42) 100%)',
                }}
              />
            )}

            {/* =============================================================== */}
            {/* MIDNIGHT STORM RAIN ON BOARDROOM GLASS (Cutscene 20)            */}
            {/* =============================================================== */}
            {rainEffect && (
              <div
                className="absolute inset-0 pointer-events-none z-10 overflow-hidden opacity-45"
                aria-hidden="true"
              >
                <div
                  className="absolute -inset-y-1/4 -inset-x-8"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(104deg, transparent 0px, transparent 18px, rgba(186,230,253,0.26) 19px, transparent 20px), repeating-linear-gradient(104deg, transparent 0px, transparent 41px, rgba(224,242,254,0.18) 42px, transparent 43px)',
                    animation: 'cutsceneRainFall 1.15s linear infinite',
                    animationPlayState: isPaused ? 'paused' : 'running',
                  }}
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse at 50% 0%, rgba(56,189,248,0.14) 0%, transparent 62%)',
                  }}
                />
              </div>
            )}

            {/* =============================================================== */}
            {/* DRAMATIC BOARDROOM LIGHT FLICKER (Cutscenes 12 & 14)            */}
            {/* =============================================================== */}
            {lightsFlicker && (
              <div
                className="absolute inset-0 bg-[#030208] pointer-events-none z-20"
                style={{
                  animation: 'cutsceneLightsFlicker 1.85s ease-in-out infinite',
                  animationPlayState: isPaused ? 'paused' : 'running',
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Subtle Ground Atmosphere Blend at Lower Floor Edge */}
      <div
        className="absolute inset-x-0 bottom-0 h-[18%] pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(6,4,11,0.58) 0%, rgba(6,4,11,0.18) 55%, transparent 100%)',
        }}
      />
    </div>
  );
};
