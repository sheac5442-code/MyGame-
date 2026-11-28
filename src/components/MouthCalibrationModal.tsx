import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CAST_ROSTER, COMEDIANS_ROSTER, POETS_ROSTER } from '../data/charactersAndVoices';
import { CUTSCENE_CAST_META } from '../data/cinematicCutscenesData';
import { ILLUSTRATED_2D_SPRITES } from '../data/illustratedCharacterSprites';
import {
  clearCharacterRigCache,
  getRiggedCharacterAsset,
  RiggedCharacterAsset,
} from '../services/characterRigEngine';
import { getEffectivePortrait } from '../services/customPortraitStorage';
import {
  getAllMouthCalibrations,
  normalizeMouthCalibrationKey,
  resetAllMouthCalibrations,
  resetMouthCalibration,
  saveMouthCalibration,
} from '../services/mouthCalibrationStore';

interface MouthCalibrationModalProps {
  onClose: () => void;
}

interface CalibratableCharacter {
  id: string;
  name: string;
  category: string;
  portraitUrl: string;
}

function formatSpriteKeyName(rawKey: string): string {
  return rawKey
    .replace(/^fam_/, 'Family: ')
    .replace(/^bu_/, 'Baddies U: ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export const MouthCalibrationModal: React.FC<MouthCalibrationModalProps> = ({ onClose }) => {
  const catalog = useMemo<CalibratableCharacter[]>(() => {
    const map = new Map<string, CalibratableCharacter>();

    const addEntry = (id: string, name: string, category: string, portraitUrl: string) => {
      const norm = normalizeMouthCalibrationKey(id);
      if (!norm || !portraitUrl || map.has(norm)) return;
      map.set(norm, { id: norm, name, category, portraitUrl });
    };

    Object.values(CAST_ROSTER).forEach((m) => {
      const url = getEffectivePortrait(m.id, m.portraitUrl, m.name, m.baseRigId);
      addEntry(m.id, m.name, 'Main Cast', url);
    });

    Object.values(POETS_ROSTER).forEach((m) => {
      const url = getEffectivePortrait(m.id, m.portraitUrl, m.name, m.baseRigId);
      addEntry(m.id, m.name, "Poet's Corner", url);
    });

    Object.values(COMEDIANS_ROSTER).forEach((m) => {
      const url = getEffectivePortrait(m.id, m.portraitUrl, m.name, m.baseRigId);
      addEntry(m.id, m.name, 'Comedy Stage', url);
    });

    Object.values(CUTSCENE_CAST_META).forEach((meta) => {
      if (meta.rigCharacterId && meta.spriteUrl) {
        addEntry(meta.rigCharacterId, meta.displayName, 'Cutscene Cast', meta.spriteUrl);
      }
    });

    Object.entries(ILLUSTRATED_2D_SPRITES).forEach(([key, url]) => {
      if (typeof url === 'string' && url) {
        const cat = key.startsWith('fam_')
          ? 'Family Cast'
          : key.startsWith('bu_')
            ? 'Baddies U'
            : 'Supporting Cast';
        addEntry(key, formatSpriteKeyName(key), cat, url);
      }
    });

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(() => catalog[0]?.id || 'carmen');
  const [calibrations, setCalibrations] = useState(() => getAllMouthCalibrations());
  const [rigAsset, setRigAsset] = useState<RiggedCharacterAsset | null>(null);
  const [loadingRig, setLoadingRig] = useState(false);
  const [rigVersion, setRigVersion] = useState(0);
  const [testTalking, setTestTalking] = useState(true);
  const [showCrosshair, setShowCrosshair] = useState(true);
  const [savedPulse, setSavedPulse] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDraggingRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [catalog, searchQuery]);

  const selectedChar = useMemo(
    () => catalog.find((c) => c.id === selectedId) || catalog[0],
    [catalog, selectedId]
  );

  const selectedIndex = useMemo(
    () => filteredCatalog.findIndex((c) => c.id === selectedChar?.id),
    [filteredCatalog, selectedChar]
  );

  // Load the exact character rig used in-game
  useEffect(() => {
    if (!selectedChar) return;
    let cancelled = false;
    setLoadingRig(true);
    getRiggedCharacterAsset(selectedChar.id, selectedChar.portraitUrl, null, null)
      .then((asset) => {
        if (!cancelled) {
          setRigAsset(asset);
          setLoadingRig(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRigAsset(null);
          setLoadingRig(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedChar, rigVersion]);

  // Compute the zoomed face viewport mapping between rig pixels and preview canvas pixels
  const faceViewport = useMemo(() => {
    const canvasW = 340;
    const canvasH = 360;
    if (!rigAsset || rigAsset.width <= 0 || rigAsset.height <= 0) {
      return {
        canvasW,
        canvasH,
        srcX: 0,
        srcY: 0,
        srcW: 100,
        srcH: 100,
        scale: 1,
        drawX: 0,
        drawY: 0,
      };
    }

    const headCenterX = rigAsset.face.centerX;
    const headTopY = 0;
    const headBottomY = Math.min(
      rigAsset.height,
      Math.max(rigAsset.joints.neckY + rigAsset.height * 0.055, rigAsset.face.chinY + 26)
    );
    const cropH = Math.max(72, headBottomY - headTopY);
    const cropW = Math.min(rigAsset.width, Math.max(cropH * 0.94, rigAsset.width * 0.68));
    const srcX = Math.max(
      0,
      Math.min(rigAsset.width - cropW, headCenterX - cropW * 0.5)
    );
    const srcY = headTopY;
    const srcW = Math.min(rigAsset.width - srcX, cropW);
    const srcH = Math.min(rigAsset.height - srcY, cropH);

    const scale = Math.min((canvasW - 16) / Math.max(1, srcW), (canvasH - 16) / Math.max(1, srcH));
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const drawX = (canvasW - drawW) * 0.5;
    const drawY = (canvasH - drawH) * 0.5;

    return { canvasW, canvasH, srcX, srcY, srcW, srcH, scale, drawX, drawY };
  }, [rigAsset]);

  const flashSaved = useCallback(() => {
    setSavedPulse(true);
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      setSavedPulse(false);
      saveTimerRef.current = null;
    }, 950);
  }, []);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const commitMouthRigCoords = useCallback(
    (rigX: number, rigY: number) => {
      if (!selectedChar || !rigAsset || rigAsset.width <= 0 || rigAsset.height <= 0) return;
      const clampedRigX = Math.max(4, Math.min(rigAsset.width - 4, rigX));
      const clampedRigY = Math.max(4, Math.min(rigAsset.height * 0.5, rigY));
      const normX = clampedRigX / rigAsset.width;
      const normY = clampedRigY / rigAsset.height;

      // Clear rig cache BEFORE saving so subscriber notifications rebuild with fresh coordinates immediately
      clearCharacterRigCache(selectedChar.id);
      saveMouthCalibration(selectedChar.id, normX, normY);
      setCalibrations(getAllMouthCalibrations());
      setRigVersion((v) => v + 1);
      flashSaved();
    },
    [selectedChar, rigAsset, flashSaved]
  );

  const nudgeMouth = useCallback(
    (dxPx: number, dyPx: number) => {
      if (!rigAsset) return;
      commitMouthRigCoords(rigAsset.face.mouthX + dxPx, rigAsset.face.mouthY + dyPx);
    },
    [rigAsset, commitMouthRigCoords]
  );

  const handleSnapCenterX = useCallback(() => {
    if (!rigAsset) return;
    commitMouthRigCoords(rigAsset.face.centerX, rigAsset.face.mouthY);
  }, [rigAsset, commitMouthRigCoords]);

  const handleResetCharacter = useCallback(() => {
    if (!selectedChar) return;
    clearCharacterRigCache(selectedChar.id);
    resetMouthCalibration(selectedChar.id);
    setCalibrations(getAllMouthCalibrations());
    setRigVersion((v) => v + 1);
    flashSaved();
  }, [selectedChar, flashSaved]);

  const handleResetAll = useCallback(() => {
    if (!confirmResetAll) {
      setConfirmResetAll(true);
      return;
    }
    clearCharacterRigCache();
    resetAllMouthCalibrations();
    setCalibrations({});
    setConfirmResetAll(false);
    setRigVersion((v) => v + 1);
    flashSaved();
  }, [confirmResetAll, flashSaved]);

  const handleCopyJson = useCallback(async () => {
    const payload = JSON.stringify(getAllMouthCalibrations(), null, 2);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(payload);
      }
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  }, []);

  // Keyboard Arrow Keys nudging (1px normal, 4px with Shift) + Escape to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTypingInSearch =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (isTypingInSearch) return;

      const step = e.shiftKey ? 4 : 1;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        nudgeMouth(0, -step);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        nudgeMouth(0, step);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        nudgeMouth(-step, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nudgeMouth(step, 0);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nudgeMouth, onClose]);

  // Convert pointer click/drag on the zoomed preview canvas into exact rig coordinates
  const applyPointerToCanvas = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas || !rigAsset) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const logicalX = ((clientX - rect.left) / rect.width) * faceViewport.canvasW;
      const logicalY = ((clientY - rect.top) / rect.height) * faceViewport.canvasH;
      const rigX = faceViewport.srcX + (logicalX - faceViewport.drawX) / faceViewport.scale;
      const rigY = faceViewport.srcY + (logicalY - faceViewport.drawY) / faceViewport.scale;
      commitMouthRigCoords(rigX, rigY);
    },
    [rigAsset, faceViewport, commitMouthRigCoords]
  );

  // Live 60fps preview loop rendering the exact symmetric vertical-only lower-lip micro-animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !rigAsset) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(faceViewport.canvasW * dpr);
    canvas.height = Math.round(faceViewport.canvasH * dpr);

    let rafId = 0;
    let disposed = false;

    const drawLoop = (nowMs: number) => {
      if (disposed) return;
      const { canvasW, canvasH, srcX, srcY, scale, drawX, drawY } = faceViewport;
      const fc = rigAsset.face;
      const jb = rigAsset.jawPatchBox;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, canvasW, canvasH);

      // Subtle checkerboard studio backdrop
      ctx.fillStyle = '#130c1f';
      ctx.fillRect(0, 0, canvasW, canvasH);

      // Clip to preview frame and transform into rig coordinate space
      ctx.save();
      ctx.translate(drawX - srcX * scale, drawY - srcY * scale);
      ctx.scale(scale, scale);

      if (rigAsset.fullCanvas.width > 0 && rigAsset.fullCanvas.height > 0) {
        ctx.drawImage(rigAsset.fullCanvas, 0, 0);
      }

      // Live symmetric vertical-only lower-lip test cycle (exact same math as AnimatedCastCharacter!)
      if (testTalking) {
        const stepIdx = Math.floor(nowMs / 145) % 7;
        const frame: 0 | 1 | 2 =
          stepIdx === 0 || stepIdx === 4 ? 0 : stepIdx === 2 || stepIdx === 5 ? 2 : 1;

        if (frame > 0) {
          const openT = frame === 2 ? 1.0 : 0.52;
          const isMediumFrame = frame === 2;
          const dropY = Math.min(
            jb.maxDropPx,
            Math.max(1.6, jb.maxDropPx * (0.34 + openT * 0.66))
          );
          const lipScaleY = 1 + openT * 0.085;
          const halfW = Math.max(3.0, fc.mouthWidth * (isMediumFrame ? 0.34 : 0.27));
          const topAnchorY = fc.mouthY;
          const bottomCavityY = topAnchorY + dropY;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(fc.mouthX - halfW, topAnchorY);
          ctx.quadraticCurveTo(fc.mouthX, topAnchorY, fc.mouthX + halfW, topAnchorY);
          ctx.quadraticCurveTo(fc.mouthX, bottomCavityY + 0.5, fc.mouthX - halfW, topAnchorY);
          ctx.closePath();

          const cavityGrad = ctx.createLinearGradient(
            fc.mouthX,
            topAnchorY,
            fc.mouthX,
            bottomCavityY + 0.5
          );
          cavityGrad.addColorStop(0, fc.cavityDarkCss);
          cavityGrad.addColorStop(0.65, fc.cavityMidCss);
          cavityGrad.addColorStop(1, fc.cavityDarkCss);
          ctx.globalAlpha = isMediumFrame ? 0.92 : 0.84;
          ctx.fillStyle = cavityGrad;
          ctx.fill();
          ctx.restore();

          if (
            rigAsset.lowerJawCanvas.width > 0 &&
            rigAsset.lowerJawCanvas.height > 0 &&
            jb.width > 0 &&
            jb.height > 0
          ) {
            ctx.save();
            ctx.translate(fc.mouthX, topAnchorY + dropY);
            ctx.scale(1, lipScaleY);
            ctx.translate(-fc.mouthX, -topAnchorY);
            ctx.drawImage(rigAsset.lowerJawCanvas, jb.x, jb.y, jb.width, jb.height);
            ctx.restore();
          }
        }
      }

      ctx.restore(); // exit rig coordinate space

      // Crisp screen-space alignment guides (50% face symmetry line + mouth center crosshair)
      if (showCrosshair) {
        const symScreenX = drawX + (fc.centerX - srcX) * scale;
        const mouthScreenX = drawX + (fc.mouthX - srcX) * scale;
        const mouthScreenY = drawY + (fc.mouthY - srcY) * scale;
        const mouthHalfScreenW = Math.max(8, fc.mouthWidth * 0.34 * scale);

        // Vertical 50% facial symmetry center line
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(symScreenX, 8);
        ctx.lineTo(symScreenX, canvasH - 8);
        ctx.stroke();
        ctx.restore();

        // Active mouth horizontal lip line + center reticle
        ctx.save();
        ctx.strokeStyle = 'rgba(236, 72, 153, 0.92)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(mouthScreenX - mouthHalfScreenW, mouthScreenY);
        ctx.lineTo(mouthScreenX + mouthHalfScreenW, mouthScreenY);
        ctx.moveTo(mouthScreenX, mouthScreenY - 12);
        ctx.lineTo(mouthScreenX, mouthScreenY + 12);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(mouthScreenX, mouthScreenY, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ec4899';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore(); // exit DPR scale

      rafId = window.requestAnimationFrame(drawLoop);
    };

    rafId = window.requestAnimationFrame(drawLoop);
    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [rigAsset, faceViewport, testTalking, showCrosshair]);

  const calibratedCount = Object.keys(calibrations).length;
  const isSelectedCalibrated = Boolean(selectedChar && calibrations[selectedChar.id]);

  const goPrev = () => {
    if (filteredCatalog.length === 0) return;
    const prevIdx = selectedIndex <= 0 ? filteredCatalog.length - 1 : selectedIndex - 1;
    setSelectedId(filteredCatalog[prevIdx].id);
  };

  const goNext = () => {
    if (filteredCatalog.length === 0) return;
    const nextIdx = selectedIndex >= filteredCatalog.length - 1 ? 0 : selectedIndex + 1;
    setSelectedId(filteredCatalog[nextIdx].id);
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Developer Mouth Calibration Tuner"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[92dvh] bg-[#0e0918] border border-[#ec4899]/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-[#1a0f2e] via-[#150d24] to-[#1a0f2e] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#ec4899]/20 border border-[#ec4899]/50 flex items-center justify-center shrink-0">
              <Crosshair className="w-4 h-4 text-[#f472b6]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
                  Mouth Calibration Tuner
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-bold text-slate-300 whitespace-nowrap">
                  Ctrl+Shift+M
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Click on face or use Arrow Keys (Shift+Arrow = 4px) — auto-saves permanently
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {savedPulse && (
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
              aria-label="Close Mouth Tuner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[260px_1fr] overflow-hidden">
          {/* Left Character List */}
          <div className="border-b md:border-b-0 md:border-r border-white/10 bg-[#0b0714] flex flex-col min-h-[160px] max-h-[210px] md:max-h-none">
            <div className="p-2.5 border-b border-white/10 space-y-2 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${catalog.length} characters...`}
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ec4899]/60"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 px-0.5">
                <span>{filteredCatalog.length} shown</span>
                <span className="text-emerald-300 font-semibold">
                  {calibratedCount} custom saved
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
              {filteredCatalog.map((item) => {
                const active = item.id === selectedChar?.id;
                const isCustom = Boolean(calibrations[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[#ec4899]/25 border border-[#ec4899]/60 text-white'
                        : 'bg-transparent hover:bg-white/5 border border-transparent text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{item.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {item.category} · {item.id}
                      </div>
                    </div>
                    {isCustom && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-bold text-emerald-300 shrink-0">
                        SAVED
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Live Face Tuner Workspace */}
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 flex flex-col gap-3.5">
            {/* Character Switcher Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200"
                  title="Previous character"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div>
                  <div className="text-sm font-extrabold flex items-center gap-2">
                    <span>{selectedChar?.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isSelectedCalibrated
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                      }`}
                    >
                      {isSelectedCalibrated ? 'Custom Saved' : 'Auto 50% Centered'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {rigAsset
                      ? `Mouth X: ${rigAsset.face.mouthX.toFixed(1)}px (${((rigAsset.face.mouthX / rigAsset.width) * 100).toFixed(1)}%) · Y: ${rigAsset.face.mouthY.toFixed(1)}px (${((rigAsset.face.mouthY / rigAsset.height) * 100).toFixed(1)}%)`
                      : 'Loading character rig...'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={goNext}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200"
                  title="Next character"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTestTalking((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 transition-colors ${
                    testTalking
                      ? 'bg-[#ec4899]/25 border-[#ec4899]/60 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  {testTalking ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>{testTalking ? 'Talking ON' : 'Talking OFF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCrosshair((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 transition-colors ${
                    showCrosshair
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>Guides</span>
                </button>
              </div>
            </div>

            {/* Canvas + Nudge Controls Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
              {/* Interactive Face Preview Canvas */}
              <div className="flex flex-col items-center gap-2">
                <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-inner bg-[#130c1f]">
                  <canvas
                    ref={canvasRef}
                    width={faceViewport.canvasW}
                    height={faceViewport.canvasH}
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      isDraggingRef.current = true;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      applyPointerToCanvas(e.clientX, e.clientY);
                    }}
                    onPointerMove={(e) => {
                      if (!isDraggingRef.current) return;
                      applyPointerToCanvas(e.clientX, e.clientY);
                    }}
                    onPointerUp={(e) => {
                      isDraggingRef.current = false;
                      try {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      } catch {
                        // ignore
                      }
                    }}
                    className="w-[290px] h-[307px] sm:w-[340px] sm:h-[360px] block cursor-crosshair touch-none"
                  />
                  {loadingRig && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-xs font-bold text-slate-200">
                      Updating...
                    </div>
                  )}
                </div>
                <div className="text-[10px] text-slate-400 text-center">
                  Blue dashed line = 50% face symmetry center · Pink dot = mouth anchor
                </div>
              </div>

              {/* Precision Controls */}
              <div className="space-y-3">
                {/* Directional Nudge Pad */}
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
                  <div className="text-xs font-bold text-slate-200">
                    Nudge Mouth Position (or Arrow Keys)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 max-w-[180px] mx-auto">
                    <div />
                    <button
                      type="button"
                      onClick={() => nudgeMouth(0, -1)}
                      className="h-10 rounded-lg bg-white/10 hover:bg-[#ec4899]/35 border border-white/15 flex items-center justify-center active:scale-95 transition"
                      title="Move Up 1px (ArrowUp)"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <div />
                    <button
                      type="button"
                      onClick={() => nudgeMouth(-1, 0)}
                      className="h-10 rounded-lg bg-white/10 hover:bg-[#ec4899]/35 border border-white/15 flex items-center justify-center active:scale-95 transition"
                      title="Move Left 1px (ArrowLeft)"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleSnapCenterX}
                      className="h-10 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-extrabold text-sky-200 active:scale-95 transition"
                      title="Lock X to exact 50% face center"
                    >
                      50% X
                    </button>
                    <button
                      type="button"
                      onClick={() => nudgeMouth(1, 0)}
                      className="h-10 rounded-lg bg-white/10 hover:bg-[#ec4899]/35 border border-white/15 flex items-center justify-center active:scale-95 transition"
                      title="Move Right 1px (ArrowRight)"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <div />
                    <button
                      type="button"
                      onClick={() => nudgeMouth(0, 1)}
                      className="h-10 rounded-lg bg-white/10 hover:bg-[#ec4899]/35 border border-white/15 flex items-center justify-center active:scale-95 transition"
                      title="Move Down 1px (ArrowDown)"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <div />
                  </div>
                  <p className="text-[10px] text-slate-400 text-center">
                    Click anywhere on the face to jump instantly, then tap arrows for 1px precision.
                  </p>
                </div>

                {/* Reset & Export Actions */}
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                  <button
                    type="button"
                    onClick={handleSnapCenterX}
                    className="w-full py-2 px-3 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-xs font-bold text-sky-200 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Snap X to Exact 50% Face Center</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetCharacter}
                    disabled={!isSelectedCalibrated}
                    className="w-full py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed border border-white/10 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset {selectedChar?.name} to Auto-Center</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleCopyJson}
                      className="py-2 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-slate-300 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
                    >
                      {copiedJson ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                          <span className="text-emerald-300">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Config</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleResetAll}
                      disabled={calibratedCount === 0}
                      className={`py-2 px-2.5 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                        confirmResetAll
                          ? 'bg-rose-600/30 border-rose-400/60 text-rose-200'
                          : 'bg-white/5 hover:bg-rose-500/15 border-white/10 text-slate-300 hover:text-rose-200'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{confirmResetAll ? 'Confirm Reset All?' : 'Reset All'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
