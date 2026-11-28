import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  FlipHorizontal,
  Image as ImageIcon,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
  Upload,
  User,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { CAST_ROSTER } from '../data/charactersAndVoices';
import { audioEngine } from '../services/audioAndVoice';
import {
  getCustomPortrait,
  removeCustomPortrait,
  saveCustomPortrait,
} from '../services/customPortraitStorage';
import { CharacterId } from '../types/game';

interface CameraPortraitModalProps {
  initialTargetId?: string; // 'player' or CharacterId
  onClose: () => void;
  onPortraitSaved?: (targetId: string, dataUrl: string) => void;
}

type GlamFilterId = 'natural' | 'glam' | 'golden' | 'noir' | 'cyber';

interface FilterPreset {
  id: GlamFilterId;
  label: string;
  cssFilter: string;
  tagline: string;
}

const GLAM_FILTERS: FilterPreset[] = [
  {
    id: 'natural',
    label: 'Natural HD',
    cssFilter: 'none',
    tagline: 'Clean, unfiltered studio portrait',
  },
  {
    id: 'glam',
    label: 'Reality Glam',
    cssFilter: 'contrast(1.1) saturate(1.25) brightness(1.04)',
    tagline: 'Vibrant pop with warm red-carpet gloss',
  },
  {
    id: 'golden',
    label: 'Golden Hour',
    cssFilter: 'sepia(0.2) saturate(1.3) contrast(1.08) brightness(1.06)',
    tagline: 'Warm Miami sunset glow',
  },
  {
    id: 'noir',
    label: 'BGM Noir',
    cssFilter: 'grayscale(0.85) contrast(1.35) brightness(0.95)',
    tagline: 'Dramatic confessional shadow intensity',
  },
  {
    id: 'cyber',
    label: 'Cyber Vixen',
    cssFilter: 'hue-rotate(310deg) saturate(1.4) contrast(1.15)',
    tagline: 'Neon night club VIP vibes',
  },
];

export const CameraPortraitModal: React.FC<CameraPortraitModalProps> = ({
  initialTargetId = 'player',
  onClose,
  onPortraitSaved,
}) => {
  const [targetId, setTargetId] = useState<string>(initialTargetId);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<GlamFilterId>('glam');
  const [snapshotDataUrl, setSnapshotDataUrl] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [timerEnabled, setTimerEnabled] = useState<boolean>(false);
  const [flashActive, setFlashActive] = useState<boolean>(false);
  const [useForSocial, setUseForSocial] = useState<boolean>(true);
  const [savedSuccessMsg, setSavedSuccessMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const existingCustom = getCustomPortrait(targetId);

  // Initialize camera stream
  const startCamera = async (mode: 'user' | 'environment') => {
    try {
      setCameraError(null);
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Camera access is not supported on this browser/environment. Use the "Upload Photo" button below.'
        );
        return;
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 720 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: unknown) {
      console.warn('getUserMedia error:', err);
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not access camera. Please allow camera permissions or upload an image file.';
      setCameraError(msg);
    }
  };

  useEffect(() => {
    if (!snapshotDataUrl) {
      startCamera(facingMode);
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      if (countdownTimerRef.current) {
        window.clearInterval(countdownTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode, snapshotDataUrl]);

  // Flip camera between front and back
  const handleToggleFacingMode = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
  };

  // Capture snapshot from video stream onto canvas with selected filter
  const takeSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    if (video.videoWidth === 0 || video.videoHeight === 0) return;

    // Trigger flash animation and shutter sound
    setFlashActive(true);
    audioEngine.playSfx('camera_shutter', 1.0);
    window.setTimeout(() => setFlashActive(false), 240);

    const canvas = document.createElement('canvas');
    // Square/portrait crop 3:4
    const targetW = 600;
    const targetH = 800;
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      // Calculate crop from video aspect ratio
      const vRatio = video.videoWidth / video.videoHeight;
      const targetRatio = targetW / targetH;
      let sx = 0;
      let sy = 0;
      let sw = video.videoWidth;
      let sh = video.videoHeight;

      if (vRatio > targetRatio) {
        sw = video.videoHeight * targetRatio;
        sx = (video.videoWidth - sw) / 2;
      } else {
        sh = video.videoWidth / targetRatio;
        sy = (video.videoHeight - sh) / 2;
      }

      // Apply filter to canvas context
      const filterObj = GLAM_FILTERS.find((f) => f.id === activeFilter);
      if (filterObj && filterObj.cssFilter !== 'none') {
        ctx.filter = filterObj.cssFilter;
      }

      // Mirror if front camera for natural selfie look
      if (facingMode === 'user') {
        ctx.translate(targetW, 0);
        ctx.scale(-1, 1);
      }

      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      setSnapshotDataUrl(dataUrl);

      // Stop camera stream while reviewing
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        setStream(null);
      }
    }
  };

  // Countdown timer trigger
  const handleTriggerCapture = () => {
    if (!timerEnabled) {
      takeSnapshot();
      return;
    }

    setCountdown(3);
    audioEngine.playSfx('camera_record_beep', 0.8);

    let count = 3;
    countdownTimerRef.current = window.setInterval(() => {
      count -= 1;
      if (count > 0) {
        setCountdown(count);
        audioEngine.playSfx('camera_record_beep', 0.8);
      } else {
        if (countdownTimerRef.current) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdown(null);
        takeSnapshot();
      }
    }, 1000);
  };

  // Fallback: Upload from file / device camera picker
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Re-render onto canvas to ensure standard size & filter
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 800;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const filterObj = GLAM_FILTERS.find((f) => f.id === activeFilter);
          if (filterObj && filterObj.cssFilter !== 'none') {
            ctx.filter = filterObj.cssFilter;
          }
          ctx.drawImage(img, 0, 0, 600, 800);
          setSnapshotDataUrl(canvas.toDataURL('image/jpeg', 0.88));
          if (stream) {
            stream.getTracks().forEach((track) => track.stop());
            setStream(null);
          }
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  // Retake photo
  const handleRetake = () => {
    setSnapshotDataUrl(null);
    setSavedSuccessMsg(null);
    startCamera(facingMode);
  };

  // Save portrait
  const handleSavePortrait = () => {
    if (!snapshotDataUrl) return;

    // Save to the selected target
    saveCustomPortrait(targetId, snapshotDataUrl);

    // If requested, also set as player social avatar
    if (useForSocial) {
      saveCustomPortrait('social_avatar', snapshotDataUrl);
      saveCustomPortrait('player', snapshotDataUrl);
    }

    audioEngine.playSfx('bell_ding', 1.0);
    setSavedSuccessMsg('Portrait updated successfully!');

    onPortraitSaved?.(targetId, snapshotDataUrl);

    window.setTimeout(() => {
      onClose();
    }, 1200);
  };

  // Reset to original
  const handleResetToDefault = () => {
    removeCustomPortrait(targetId);
    if (useForSocial) {
      removeCustomPortrait('social_avatar');
      removeCustomPortrait('player');
    }
    audioEngine.playSfx('button_click', 1.0);
    setSavedSuccessMsg('Reset to original portrait.');
    window.setTimeout(() => {
      onClose();
    }, 900);
  };

  const targetLabel =
    targetId === 'player'
      ? 'Player Profile (You)'
      : CAST_ROSTER[targetId as CharacterId]?.name || targetId;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-gradient-to-b from-[#1c122f] via-[#120a22] to-[#0a0514] border-2 border-[#ec4899]/50 rounded-3xl shadow-[0_0_60px_rgba(236,72,153,0.35)] text-white overflow-hidden my-auto max-h-[96dvh] flex flex-col">
        {/* White Camera Flash Overlay */}
        {flashActive && (
          <div className="absolute inset-0 bg-white z-50 pointer-events-none animate-out fade-out duration-200" />
        )}

        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between bg-white/5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#ec4899] to-[#8b5cf6] flex items-center justify-center shadow-lg">
              <Camera className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-display font-black tracking-tight text-white flex items-center gap-2">
                Edit Portrait · Camera Tool
              </h2>
              <p className="text-xs text-slate-300">
                Snap your photo and set it as your character profile or social media portrait
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          {/* Target Assignment Selector */}
          <div className="bg-[#170f26] border border-white/10 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#f472b6]" />
                Assign Portrait To:
              </span>
              <span className="text-slate-400 text-[11px]">
                Currently: <strong className="text-white">{targetLabel}</strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setTargetId('player')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  targetId === 'player'
                    ? 'bg-[#ec4899] text-white shadow-md'
                    : 'bg-white/5 text-slate-300 hover:text-white border border-white/10'
                }`}
              >
                <User className="w-3 h-3" />
                Player Profile (You)
              </button>

              {['carmen', 'jayda', 'kahlani', 'maliyah', 'saige'].map((cid) => {
                const member = CAST_ROSTER[cid as CharacterId];
                if (!member) return null;
                const isSelected = targetId === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setTargetId(cid)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                      isSelected
                        ? 'bg-[#8b5cf6] text-white shadow-md'
                        : 'bg-white/5 text-slate-300 hover:text-white border border-white/10'
                    }`}
                  >
                    <span>{member.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Camera Viewfinder or Snapshot Preview */}
          <div className="relative mx-auto w-full max-w-sm aspect-[3/4] rounded-3xl overflow-hidden border-2 border-[#ec4899]/60 shadow-[0_0_40px_rgba(236,72,153,0.3)] bg-black flex items-center justify-center">
            {snapshotDataUrl ? (
              // Snapshot Preview
              <img
                src={snapshotDataUrl}
                alt="Captured Portrait"
                className="w-full h-full object-cover"
              />
            ) : cameraError ? (
              // Error State with fallback
              <div className="p-6 text-center space-y-3">
                <Camera className="w-12 h-12 text-slate-500 mx-auto" />
                <p className="text-xs text-rose-300 leading-relaxed">{cameraError}</p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white text-xs font-bold flex items-center gap-2 mx-auto"
                >
                  <Upload className="w-4 h-4" />
                  Upload Photo from Device
                </button>
              </div>
            ) : (
              // Live Video Stream
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{
                    filter: GLAM_FILTERS.find((f) => f.id === activeFilter)?.cssFilter,
                    transform: facingMode === 'user' ? 'scaleX(-1)' : 'none',
                  }}
                  className="w-full h-full object-cover"
                />

                {/* Reality TV Framing Guide Overlays */}
                <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4">
                  {/* Top Bar with LIVE indicator */}
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-600/80 text-white text-[10px] font-black uppercase tracking-wider">
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                      Studio Cam
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-black/60 text-slate-200 text-[10px] font-mono-num font-bold border border-white/20">
                      B2B.TV
                    </span>
                  </div>

                  {/* Oval Portrait Head Guide */}
                  <div className="mx-auto my-auto w-48 h-64 border-2 border-dashed border-white/40 rounded-full flex items-center justify-center">
                    <span className="text-[11px] text-white/70 font-semibold bg-black/50 px-2 py-0.5 rounded-md">
                      Center Face Here
                    </span>
                  </div>

                  {/* Bottom Lower Third Bar */}
                  <div className="text-center">
                    <p className="text-[11px] text-white font-bold bg-black/70 py-1 px-3 rounded-full backdrop-blur-sm border border-white/20 inline-block">
                      {targetLabel} · Confessional Portrait
                    </p>
                  </div>
                </div>

                {/* Countdown Overlay */}
                {countdown !== null && (
                  <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-30">
                    <span className="text-7xl font-display font-black text-white animate-ping">
                      {countdown}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Hidden File Picker Fallback */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="user"
            onChange={handleFileUpload}
            className="hidden"
          />

          {/* Glam Filter Selector (Available in both live and preview modes) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Glam Reality TV Filters:
              </span>
              <span className="text-[11px] text-slate-400">
                {GLAM_FILTERS.find((f) => f.id === activeFilter)?.tagline}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {GLAM_FILTERS.map((f) => {
                const isActive = activeFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActiveFilter(f.id)}
                    className={`py-2 px-1 rounded-xl text-center transition-all border ${
                      isActive
                        ? 'bg-gradient-to-t from-[#ec4899] to-[#8b5cf6] border-white text-white font-extrabold shadow-md'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    <div className="text-[11px] font-bold truncate">{f.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Social Posts Checkbox */}
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
            <input
              type="checkbox"
              checked={useForSocial}
              onChange={(e) => setUseForSocial(e.target.checked)}
              className="w-4 h-4 rounded text-[#ec4899] accent-[#ec4899]"
            />
            <div className="text-xs">
              <span className="font-bold text-white block">
                Use for Cast Social Feed & Confessional Booth
              </span>
              <span className="text-[11px] text-slate-400">
                Automatically shows this custom portrait on your in-game tweets, comments, and confessionals
              </span>
            </div>
          </label>

          {/* Success Banner */}
          {savedSuccessMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold text-center flex items-center justify-center gap-2">
              <Check className="w-4 h-4" />
              {savedSuccessMsg}
            </div>
          )}
        </div>

        {/* Modal Controls / Actions Footer */}
        <div className="p-4 sm:p-5 border-t border-white/10 bg-white/5 flex flex-wrap items-center justify-between gap-3">
          {snapshotDataUrl ? (
            // Actions when photo is taken: Retake or Confirm
            <>
              <button
                type="button"
                onClick={handleRetake}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Retake Photo
              </button>

              <div className="flex items-center gap-2">
                {existingCustom && (
                  <button
                    type="button"
                    onClick={handleResetToDefault}
                    className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold transition-colors border border-rose-500/30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Reset to Default
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSavePortrait}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#ec4899] to-[#8b5cf6] hover:brightness-110 text-white text-xs font-extrabold shadow-lg shadow-[#ec4899]/30 transition-all"
                >
                  <Check className="w-4 h-4" />
                  Save & Set as Portrait
                </button>
              </div>
            </>
          ) : (
            // Actions when camera is live: Shutter snap, timer, camera switch, upload
            <>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerEnabled((t) => !t)}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    timerEnabled
                      ? 'bg-[#ec4899] border-[#ec4899] text-white'
                      : 'bg-white/10 border-white/10 text-slate-300 hover:text-white'
                  }`}
                  title="3-Second Self-Timer"
                >
                  <Timer className="w-4 h-4" />
                  <span>3s</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleFacingMode}
                  className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-slate-300 hover:text-white transition-colors"
                  title="Flip Camera (Front/Back)"
                >
                  <FlipHorizontal className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-slate-300 hover:text-white transition-colors"
                  title="Upload from Gallery/Files"
                >
                  <Upload className="w-4 h-4" />
                </button>
              </div>

              {/* Big Circular Snap Button */}
              <button
                type="button"
                onClick={handleTriggerCapture}
                className="flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#ec4899] via-[#f43f5e] to-[#8b5cf6] hover:scale-105 active:scale-95 text-white text-sm font-black tracking-wide shadow-[0_0_25px_rgba(236,72,153,0.5)] transition-all"
              >
                <Camera className="w-5 h-5 animate-pulse" />
                Snap Photo
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
