import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copyright,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { audioEngine } from '../services/audioAndVoice';
import { cutsceneMusicEngine } from '../services/cutsceneMusicEngine';

export const LEGAL_ACKNOWLEDGED_STORAGE_KEY = 'b2b_legal_acknowledged';
export const LEGAL_ACCEPTANCE_STORAGE_KEY = 'b2b_legal_accepted_v1';

export function getSavedLegalAcceptanceTimestamp(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    if (window.localStorage.getItem(LEGAL_ACKNOWLEDGED_STORAGE_KEY) !== 'true') {
      return null;
    }
    const ts = window.localStorage.getItem(LEGAL_ACCEPTANCE_STORAGE_KEY);
    return ts && ts.trim().length > 0 ? ts.trim() : 'true';
  } catch {
    return null;
  }
}

interface LegalAgreementModalProps {
  isOpen: boolean;
  mode: 'gate' | 'viewer';
  acceptedAt?: string | null;
  onAccept?: (acceptedIsoTimestamp: string) => void;
  onClose?: () => void;
}

export const LegalAgreementModal: React.FC<LegalAgreementModalProps> = ({
  isOpen,
  mode,
  acceptedAt,
  onAccept,
  onClose,
}) => {
  const [hasConfirmedCheckbox, setHasConfirmedCheckbox] = useState<boolean>(false);
  const [showFullTerms, setShowFullTerms] = useState<boolean>(false);

  const isGate = mode === 'gate';

  // Reset checkbox & expanded state whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setHasConfirmedCheckbox(false);
    setShowFullTerms(false);
  }, [isOpen, mode]);

  // Freeze ALL background audio, beats, and narration while mandatory gate is active
  useEffect(() => {
    if (!isOpen || !isGate) return;
    audioEngine.stopSpeech();
    audioEngine.stopBeat();
    cutsceneMusicEngine.stopMusic();
  }, [isOpen, isGate]);

  // Lock background scrolling and block Escape/shortcuts in mandatory gate mode
  useEffect(() => {
    if (!isOpen) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGate) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          return;
        }
        const target = e.target as HTMLElement | null;
        const isInteractiveControl =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'BUTTON' ||
            target.tagName === 'LABEL' ||
            target.tagName === 'A');
        if (
          !isInteractiveControl &&
          ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)
        ) {
          e.preventDefault();
          e.stopPropagation();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, isGate, onClose]);

  if (!isOpen) return null;

  const handleConfirmEnter = () => {
    if (!hasConfirmedCheckbox) return;
    const timestamp = new Date().toISOString();
    try {
      window.localStorage.setItem(LEGAL_ACKNOWLEDGED_STORAGE_KEY, 'true');
      window.localStorage.setItem(LEGAL_ACCEPTANCE_STORAGE_KEY, timestamp);
    } catch {
      // ignore storage quota errors
    }
    onAccept?.(timestamp);
  };

  const formattedAcceptedDate =
    acceptedAt && acceptedAt !== 'true' && !Number.isNaN(Date.parse(acceptedAt))
      ? new Date(acceptedAt).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      : null;

  return (
    <div
      className="fixed inset-0 z-[9999] bg-[#040208]/95 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] select-text"
      role="dialog"
      aria-modal="true"
      aria-labelledby="b2b-legal-agreement-title"
      onClick={(e) => {
        e.stopPropagation();
        if (!isGate && e.target === e.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92dvh] rounded-2xl bg-gradient-to-b from-[#1a0f2e] via-[#120a21] to-[#090512] border border-amber-400/60 shadow-[0_0_48px_rgba(245,158,11,0.22),0_0_90px_rgba(0,0,0,0.95)] overflow-hidden text-white flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Luxury Gold-to-Pink Accent Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-300 via-[#ec4899] to-amber-400 shrink-0" />

        {/* Modal Header */}
        <div className="px-5 sm:px-7 pt-5 pb-4 border-b border-amber-400/20 bg-white/[0.025] flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-2 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/45 text-[10px] sm:text-[11px] font-extrabold tracking-[0.14em] uppercase text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.18)]">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>18+ MATURE AUDIENCES · LEGAL &amp; CONTENT NOTICE</span>
            </div>
            <h2
              id="b2b-legal-agreement-title"
              className="font-display font-black text-xl sm:text-2xl tracking-tight text-white leading-tight"
            >
              Welcome to Baddies to Boardrooms
            </h2>
            <p className="text-xs text-slate-300">
              Please review the age requirement, fiction disclaimer, and copyright notice before entering.
            </p>
          </div>

          {!isGate && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Legal Notice"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-rose-600 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scrollable Content Sections */}
        <div className="px-5 sm:px-7 py-5 overflow-y-auto custom-scrollbar space-y-4 bg-[#0b0615]/85">
          {/* Section 1: 18+ Age Restriction */}
          <section className="rounded-xl p-4 bg-[#160d28]/90 border border-rose-400/30 space-y-1.5">
            <div className="flex items-center gap-2 text-rose-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <h3 className="text-xs sm:text-sm font-display font-black uppercase tracking-wider text-rose-200">
                18+ Age Restriction &amp; Mature Content Advisory
              </h3>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
              This interactive reality TV story game is intended strictly for mature audiences aged{' '}
              <strong className="text-white">18 and older</strong> (or the age of majority in your
              jurisdiction). Gameplay contains mature themes, strong interpersonal drama, sharp
              dialogue, and simulated high-stakes confrontations. By continuing, you confirm that you
              meet the minimum age requirement in your region.
            </p>
          </section>

          {/* Section 2: Work of Fiction Disclaimer */}
          <section className="rounded-xl p-4 bg-[#160d28]/90 border border-amber-400/25 space-y-1.5">
            <div className="flex items-center gap-2 text-amber-300">
              <BookOpen className="w-4 h-4 shrink-0" />
              <h3 className="text-xs sm:text-sm font-display font-black uppercase tracking-wider text-amber-200">
                Work of Fiction Disclaimer
              </h3>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
              All characters, storylines, mansions, businesses, corporations, events, and dialogue
              across all <strong className="text-white">25 seasons</strong> are works of fiction. Any
              resemblance to real persons, living or dead, or actual businesses and events is purely
              coincidental. This experience is an independent fictional franchise and is not
              affiliated with, endorsed by, or sponsored by any television network, production
              company, or real-world brand.
            </p>
          </section>

          {/* Section 3: Copyright Notice */}
          <section className="rounded-xl p-4 bg-[#160d28]/90 border border-[#ec4899]/35 space-y-1.5">
            <div className="flex items-center gap-2 text-[#f472b6]">
              <Copyright className="w-4 h-4 shrink-0" />
              <h3 className="text-xs sm:text-sm font-display font-black uppercase tracking-wider text-[#f9a8d4]">
                Copyright &amp; Intellectual Property Notice
              </h3>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-100 leading-relaxed font-medium">
              © 2026 Baddies to Boardrooms / B2B.TV. All Rights Reserved. Unauthorized reproduction,
              redistribution, or commercial use of characters, scripts, artwork, or gameplay systems
              is strictly prohibited.
            </p>
          </section>

          {/* Collapsible Additional Terms & Privacy Details */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowFullTerms((v) => !v)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold text-slate-300 hover:text-amber-200 hover:bg-white/[0.03] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                <span>Terms of Service, Virtual Goods &amp; Privacy Details</span>
              </span>
              {showFullTerms ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {showFullTerms && (
              <div className="px-4 pb-4 pt-2 border-t border-white/10 space-y-2.5 text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                <p>
                  <strong className="text-white">Personal Entertainment License:</strong> Access is
                  granted strictly for personal, non-commercial entertainment. Copying, remixing,
                  scraping, reverse-engineering, or redistributing game scripts, character designs,
                  or code without prior written consent is prohibited.
                </p>
                <p>
                  <strong className="text-white">Virtual Goods &amp; Local Saves:</strong> In-game
                  currencies (Cash, Clout, Diamonds) have no real-world monetary value and cannot be
                  exchanged for cash. Save progress and legal acknowledgements are stored locally in
                  your browser via <code className="text-amber-200/90">localStorage</code> and may
                  be cleared anytime via your browser settings.
                </p>
                <p>
                  <strong className="text-white">Legal &amp; Support Inquiries:</strong> Contact{' '}
                  <a
                    href="mailto:sheac5442@gmail.com"
                    className="text-[#f472b6] hover:text-amber-300 underline font-semibold"
                  >
                    sheac5442@gmail.com
                  </a>{' '}
                  for copyright, DMCA, or privacy requests.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="px-5 sm:px-7 py-4 border-t border-amber-400/20 bg-[#0d0718] space-y-3.5 shrink-0">
          {isGate ? (
            <>
              <label
                htmlFor="b2b-legal-confirm-checkbox"
                className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/15 cursor-pointer transition-colors select-none"
              >
                <span className="relative mt-0.5 flex items-center justify-center shrink-0">
                  <input
                    id="b2b-legal-confirm-checkbox"
                    type="checkbox"
                    checked={hasConfirmedCheckbox}
                    onChange={(e) => setHasConfirmedCheckbox(e.target.checked)}
                    className="peer sr-only"
                  />
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                      hasConfirmedCheckbox
                        ? 'bg-[#ec4899] border-[#f472b6] shadow-[0_0_12px_rgba(236,72,153,0.55)]'
                        : 'bg-[#170e29] border-amber-300/60'
                    }`}
                  >
                    {hasConfirmedCheckbox && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                  </span>
                </span>
                <span className="text-xs sm:text-[13px] font-semibold text-slate-100 leading-snug">
                  I confirm I am 18+ years old and have read and agree to the Disclaimers &amp;
                  Copyright Notice
                </span>
              </label>

              <button
                type="button"
                disabled={!hasConfirmedCheckbox}
                onClick={handleConfirmEnter}
                className={`w-full min-h-[50px] px-6 py-3 rounded-xl font-display font-black text-xs sm:text-sm tracking-[0.08em] uppercase flex items-center justify-center gap-2 transition-all ${
                  hasConfirmedCheckbox
                    ? 'bg-gradient-to-r from-[#ec4899] via-[#db2777] to-[#f472b6] hover:brightness-110 active:scale-[0.99] text-white shadow-[0_0_28px_rgba(236,72,153,0.45)] cursor-pointer'
                    : 'bg-[#ec4899]/35 text-white/50 border border-white/10 cursor-not-allowed'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>I UNDERSTAND · ENTER THE MANSION</span>
              </button>
            </>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-[11px] sm:text-xs text-slate-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                {formattedAcceptedDate ? (
                  <span>
                    18+ Legal Notice acknowledged on{' '}
                    <span className="text-white font-semibold">{formattedAcceptedDate}</span>
                  </span>
                ) : (
                  <span>© 2026 Baddies to Boardrooms / B2B.TV. All Rights Reserved.</span>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-6 py-2 rounded-xl bg-gradient-to-r from-[#ec4899] to-[#db2777] hover:brightness-110 text-white font-display font-extrabold text-xs sm:text-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
