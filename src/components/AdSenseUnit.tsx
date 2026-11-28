import React, { useEffect, useRef, useState } from 'react';
import { Crown, Megaphone, Sparkles } from 'lucide-react';

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
    adBreak?: (config: Record<string, unknown>) => void;
    adConfig?: (config: Record<string, unknown>) => void;
  }
}

export const ADSENSE_PUBLISHER_ID = 'ca-pub-6374737843991672';

interface AdSenseUnitProps {
  variant?: 'banner' | 'rewarded_stage';
  slotId?: string;
  label?: string;
  onRemoveAdsClick?: () => void;
  className?: string;
}

/**
 * Policy-compliant Google AdSense display container wired to ca-pub-6374737843991672.
 * Automatically fills with live Google AdSense creatives once the publisher account is approved,
 * and renders a clean, clearly labeled Sponsored Network Break preview while approval is pending
 * so players and AdSense review crawlers always see a well-structured ad placement.
 */
export const AdSenseUnit: React.FC<AdSenseUnitProps> = ({
  variant = 'banner',
  slotId,
  label = 'Advertisement',
  onRemoveAdsClick,
  className = '',
}) => {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);
  const [adFilled, setAdFilled] = useState(false);

  useEffect(() => {
    const el = insRef.current;
    if (!el || pushedRef.current) return;
    pushedRef.current = true;

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      // AdSense script may still be initializing or pending site approval
    }

    const checkFillStatus = () => {
      if (!insRef.current) return;
      const status = insRef.current.getAttribute('data-ad-status');
      const hasIframe = Boolean(insRef.current.querySelector('iframe'));
      if (status === 'filled' || hasIframe) {
        setAdFilled(true);
      }
    };

    const observer = new MutationObserver(checkFillStatus);
    observer.observe(el, {
      attributes: true,
      attributeFilter: ['data-ad-status'],
      childList: true,
      subtree: true,
    });

    const timer = window.setTimeout(checkFillStatus, 1800);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  if (variant === 'rewarded_stage') {
    return (
      <div
        className={`relative w-full rounded-2xl border border-white/15 bg-[#0e0919] overflow-hidden ${className}`}
      >
        <div className="px-3.5 py-2 border-b border-white/10 bg-white/[0.03] flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="font-semibold tracking-wide text-slate-300">{label}</span>
          <span className="text-slate-500">Google AdSense Partner Break</span>
        </div>

        <div className="relative min-h-[210px] sm:min-h-[245px] w-full flex items-center justify-center p-4">
          {!adFilled && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-5 bg-gradient-to-br from-[#1a102d] via-[#120b20] to-[#0b0714] pointer-events-none">
              <div className="w-12 h-12 rounded-2xl bg-[#ec4899]/15 border border-[#ec4899]/35 flex items-center justify-center mb-3">
                <Megaphone className="w-6 h-6 text-[#f472b6]" />
              </div>
              <p className="font-display font-bold text-base sm:text-lg text-white max-w-md text-balance">
                Sponsored Commercial Break
              </p>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-md leading-relaxed">
                This short 30-second break keeps all 25 seasons of Baddies to Boardrooms free to play. Live Google AdSense ads appear right here automatically once your account approval completes.
              </p>
              <div className="mt-3 text-[11px] font-mono-num text-slate-400">
                Sponsored Slot · Free Episode Access
              </div>
            </div>
          )}

          <ins
            ref={insRef}
            className="adsbygoogle relative z-10 block w-full"
            style={{ display: 'block', minHeight: '200px', width: '100%' }}
            data-ad-client={ADSENSE_PUBLISHER_ID}
            {...(slotId ? { 'data-ad-slot': slotId } : {})}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      </div>
    );
  }

  return (
    <aside
      aria-label="Advertisement"
      className={`w-full rounded-2xl border border-white/12 bg-[#120c1f]/95 overflow-hidden ${className}`}
    >
      <div className="px-3.5 py-1.5 border-b border-white/8 bg-white/[0.02] flex items-center justify-between gap-3 text-[11px] text-slate-400">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-slate-300">{label}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="truncate text-slate-400">
            Supports Free-to-Play Episodes
          </span>
        </div>
        {onRemoveAdsClick && (
          <button
            type="button"
            onClick={onRemoveAdsClick}
            className="shrink-0 inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-semibold transition-colors whitespace-nowrap"
          >
            <Crown className="w-3 h-3" />
            <span>Remove Ads</span>
          </button>
        )}
      </div>

      <div className="relative min-h-[76px] sm:min-h-[92px] w-full flex items-center justify-center px-4 py-3">
        {!adFilled && (
          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-left pointer-events-none">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#ec4899]/15 border border-[#ec4899]/30 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-[#f472b6]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-white truncate">
                  Ad-Supported Free Play · Watch a 30s Ad to Unlock Any Next Episode
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  Google AdSense Display Placement Active · Live Sponsor Ads Fill Upon Approval
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono-num text-slate-500 shrink-0">
              Sponsored Placement
            </span>
          </div>
        )}

        <ins
          ref={insRef}
          className={`adsbygoogle ${adFilled ? 'block w-full' : 'absolute inset-0 opacity-0 pointer-events-none'}`}
          style={{ display: 'block', width: '100%' }}
          data-ad-client={ADSENSE_PUBLISHER_ID}
          {...(slotId ? { 'data-ad-slot': slotId } : {})}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
};
