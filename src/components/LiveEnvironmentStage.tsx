import React, { useState } from 'react';
import { VENUES } from '../data/venuesAndStore';
import { VenueId } from '../types/game';

interface LiveEnvironmentStageProps {
  venueId: VenueId;
  useAltCamera?: boolean;
  isConfessional?: boolean;
  cameraFlashActive?: boolean;
  unlockedUpgrades?: string[];
}

/**
 * Full-screen 3D Sunday City / Baddies to Boardrooms & Living World environment backdrop with natural motion.
 */
export const LiveEnvironmentStage: React.FC<LiveEnvironmentStageProps> = ({
  venueId,
  useAltCamera = false,
  isConfessional = false,
  cameraFlashActive = false,
}) => {
  const effectiveVenueId = isConfessional ? VenueId.CONFESSIONAL_ROOM : venueId;
  const venue = VENUES[effectiveVenueId] || VENUES[VenueId.VIP_LOUNGE];
  const bgUrl =
    useAltCamera && venue.secondaryBgUrl ? venue.secondaryBgUrl : venue.backgroundUrl;

  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none bg-[#08050e]">
      {/* Primary 3D Environment Artwork (Floor-Aligned Confessional Studio Framing) */}
      {!imgErrors[bgUrl] ? (
        <img
          key={bgUrl}
          src={bgUrl}
          alt={venue.name}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          referrerPolicy="no-referrer"
          onError={() => setImgErrors((prev) => ({ ...prev, [bgUrl]: true }))}
          className={`w-full h-full object-cover ${
            effectiveVenueId === VenueId.CONFESSIONAL_ROOM
              ? 'object-[55%_72%] scale-[1.08] -translate-y-[3.5%]'
              : effectiveVenueId === VenueId.NEIGHBORHOOD_STREET ||
                  effectiveVenueId === VenueId.MANSION_DRIVEWAY
                ? 'object-[50%_96%] animate-live-venue'
                : effectiveVenueId === VenueId.GEN1_ESTATE_TERRACE ||
                    effectiveVenueId === VenueId.GEN2_FASHION_DISTRICT ||
                    effectiveVenueId === VenueId.GEN3_COURTSIDE_PARK
                  ? 'object-[50%_88%] animate-live-venue'
                  : effectiveVenueId === VenueId.GEN1_HERITAGE_STUDY ||
                      effectiveVenueId === VenueId.GEN2_MODERN_LOFT ||
                      effectiveVenueId === VenueId.GEN3_CREATOR_LOFT
                    ? 'object-[50%_76%] animate-live-venue'
                    : 'object-[50%_72%] animate-live-venue'
          } transition-all duration-700`}
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-b from-[#241336] via-[#140c21] to-[#09060e]" />
      )}

      {/* Beach Club Palm Framing Silhouettes */}
      {effectiveVenueId === VenueId.BEACH_CLUB && (
        <>
          <svg
            viewBox="0 0 220 200"
            className="absolute -top-4 -left-6 w-44 sm:w-64 h-auto text-[#071318]/50 origin-top-left animate-palm-sway"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              d="M0,0 Q90,25 195,55 Q110,45 0,24 Z M0,12 Q85,55 165,105 Q90,72 0,36 Z M0,25 Q65,80 120,150 Q55,100 0,48 Z"
            />
          </svg>
          <svg
            viewBox="0 0 220 200"
            className="absolute -top-4 -right-6 w-44 sm:w-64 h-auto text-[#071318]/50 origin-top-right animate-palm-sway-reverse"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              d="M220,0 Q130,25 25,55 Q110,45 220,24 Z M220,12 Q135,55 55,105 Q130,72 220,36 Z M220,25 Q155,80 100,150 Q165,100 220,48 Z"
            />
          </svg>
        </>
      )}

      {/* CONFESSIONAL STUDIO: Realistic Broadcast Camera Rig & Blinking [REC] Tally Light */}
      {effectiveVenueId === VenueId.CONFESSIONAL_ROOM && (
        <>
          {/* Confessional Viewfinder Broadcast HUD */}
          <div className="absolute top-16 left-4 sm:left-6 flex items-center gap-2 px-2.5 py-1 rounded backdrop-blur-sm z-10 border bg-black/60 border-white/10">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
            <span className="text-[11px] font-mono font-bold text-rose-400 tracking-wider">● REC</span>
            <span className="text-slate-500 text-xs">|</span>
            <span className="text-[10px] font-mono text-slate-300">01:42:19:08</span>
            <span className="text-slate-500 text-xs hidden sm:inline">|</span>
            <span className="text-[9px] font-mono hidden sm:inline font-bold text-emerald-400">
              4K 60FPS
            </span>
          </div>

          <div className="absolute top-16 right-4 sm:right-6 flex items-center gap-1.5 px-2.5 py-1 rounded bg-black/60 border border-white/10 text-[10px] font-mono text-slate-300 backdrop-blur-sm z-10">
            <span>MIC A:</span>
            <div className="flex items-end gap-0.5 h-3">
              <span className="w-1 h-1.5 bg-emerald-400 rounded-xs animate-pulse" />
              <span className="w-1 h-3 bg-emerald-400 rounded-xs animate-pulse" />
              <span className="w-1 h-2 bg-emerald-400 rounded-xs animate-pulse" />
              <span className="w-1 h-2.5 bg-amber-400 rounded-xs animate-pulse" />
            </div>
          </div>

          <div className="absolute top-20 left-5 w-5 h-5 border-t-2 border-l-2 border-white/30" />
          <div className="absolute top-20 right-5 w-5 h-5 border-t-2 border-r-2 border-white/30" />
          <div className="absolute bottom-20 left-5 w-5 h-5 border-b-2 border-l-2 border-white/30" />
          <div className="absolute bottom-20 right-5 w-5 h-5 border-b-2 border-r-2 border-white/30" />

          {/* Broadcast Camera on Heavy-Duty Tripod with Matte Box + Animated Female Camera Operator Silhouette */}
          <div className="absolute bottom-2 sm:bottom-4 left-3 sm:left-8 z-10 pointer-events-none opacity-85 hover:opacity-100 transition-opacity">
            <div className="relative w-28 sm:w-36 h-36 sm:h-44 flex flex-col items-center">
              {/* Camera Operator Girl Silhouette (Adjusting focus & framing the shot) */}
              <div className="absolute -left-3 top-2 w-16 h-28 opacity-90 animate-subtle-sway">
                {/* Head with headset & bun */}
                <div className="relative mx-auto w-6 h-6 rounded-full bg-[#1b1526] border border-purple-400/30">
                  {/* Headset arc & mic */}
                  <div className="absolute -top-1 left-0 right-0 h-2 border-t-2 border-slate-300 rounded-full" />
                  <div className="absolute top-2 -right-1 w-2.5 h-1 bg-slate-400 rounded-full" />
                </div>
                {/* Torso & arms reaching toward camera body/lens */}
                <div className="w-10 h-14 mx-auto mt-0.5 rounded-t-xl bg-gradient-to-b from-[#241a38] to-[#120d1c] border-x border-white/10 relative">
                  <div className="absolute -right-3 top-2 w-5 h-2 bg-[#2d2146] rotate-12 rounded-full" />
                </div>
              </div>

              {/* Broadcast Camera Rig Body */}
              <div className="relative z-10 ml-6 flex flex-col items-center">
                {/* Matte Box & Large Studio Lens */}
                <div className="flex items-center">
                  <div className="w-9 h-7 bg-[#0c0814] border border-white/30 rounded-xs shadow-md relative overflow-hidden flex items-center justify-center">
                    {/* Glowing Lens Ring & Glint */}
                    <div className="w-5 h-5 rounded-full border border-sky-400/60 bg-radial from-cyan-400/30 via-purple-500/20 to-black/80 flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-white/40" />
                    </div>
                  </div>
                  {/* Camera Main Body */}
                  <div className="w-11 h-8 bg-[#181224] border border-white/20 rounded-sm relative flex flex-col justify-between p-1">
                    {/* Top Red Tally Light */}
                    <div className="flex justify-between items-center">
                      <div className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e] animate-ping" />
                      <div className="text-[6px] font-mono font-bold text-white/70">B2B-4K</div>
                    </div>
                    {/* Side LCD monitor swing-out */}
                    <div className="w-6 h-3.5 bg-black border border-white/30 rounded-xs flex items-center justify-center">
                      <div className="w-4 h-2 bg-purple-500/30 rounded-2xs" />
                    </div>
                  </div>
                </div>

                {/* Professional Studio Tripod Legs */}
                <div className="relative w-16 h-20 -mt-1 flex justify-center">
                  {/* Center column */}
                  <div className="w-1 h-full bg-[#1b1528] border-x border-white/15" />
                  {/* Left leg spread */}
                  <div className="absolute top-0 left-2 w-1 h-full bg-[#1b1528] border-x border-white/15 -rotate-25 origin-top" />
                  {/* Right leg spread */}
                  <div className="absolute top-0 right-2 w-1 h-full bg-[#1b1528] border-x border-white/15 rotate-25 origin-top" />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Measured Atmospheric Top & Subtle Lower Scrim (keeps 3D marble/wood/street floors clearly visible!) */}
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#07050c]/82 via-[#07050c]/28 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-t from-[#07050c]/68 via-[#07050c]/18 to-transparent" />

      {/* Drama Impact Flash (Neutral white flash on backdrop layer only — zero blend-mode color wash) */}
      {cameraFlashActive && (
        <div className="absolute inset-0 bg-white/15 transition-opacity duration-150" />
      )}
    </div>
  );
};
