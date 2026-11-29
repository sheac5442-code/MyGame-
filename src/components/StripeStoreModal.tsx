import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Crown,
  ExternalLink,
  Film,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

export type StripeProductId = 'b2b_full_game_no_ads' | 'b2b_behind_the_scenes';

export interface StripeProductMeta {
  id: StripeProductId;
  name: string;
  tagline: string;
  description: string;
  priceDisplay: string;
  unitAmountCents: number;
  grantsAdFree: boolean;
  grantsFullGame: boolean;
  grantsVip: boolean;
  grantsWardrobePass: boolean;
  grantsBehindTheScenes?: boolean;
  badge?: string;
}

export interface StripeEntitlementsState {
  isVip: boolean;
  hasWardrobePass: boolean;
  isAdFree?: boolean;
  hasFullGame?: boolean;
  hasBehindTheScenes?: boolean;
  ownedProductIds: string[];
  claimedSessionIds: string[];
}

export interface VerifiedStripeProductResult {
  sessionId: string;
  product: StripeProductMeta;
}

interface StripeStoreModalProps {
  isOpen: boolean;
  entitlements: StripeEntitlementsState;
  isFullGameActive?: boolean;
  hasCompletedAllMainEpisodes?: boolean;
  mainCompletedCount?: number;
  totalMainEpisodes?: number;
  onPaymentVerified?: (result: VerifiedStripeProductResult) => void;
  onClose: () => void;
}

const FALLBACK_PRODUCTS: StripeProductMeta[] = [
  {
    id: 'b2b_full_game_no_ads',
    name: 'Full Game Unlock',
    tagline: 'First 2 Seasons Free (Seasons 1–2) · Unlock All 25 Seasons & 300 Episodes',
    description:
      'First 2 Seasons (Seasons 1 & 2 · 24 episodes) are free to play. Unlock Seasons 3–25 across all 25 seasons and 300 episodes, Executive Producer VIP badge, and all Designer Wardrobe outfits with a single one-time purchase.',
    priceDisplay: '$9.99',
    unitAmountCents: 999,
    grantsAdFree: true,
    grantsFullGame: true,
    grantsVip: true,
    grantsWardrobePass: true,
    grantsBehindTheScenes: false,
    badge: 'FULL GAME',
  },
  {
    id: 'b2b_behind_the_scenes',
    name: 'Behind The Scenes: The Untold Stories',
    tagline: 'All 10 Exclusive Documentary Categories · 23 Scenes · 56 Cast Dossiers',
    description:
      'Unlock the complete Behind The Scenes: The Untold Stories expansion — including all 10 exclusive documentary categories, 23 voiced animated scenes, multi-perspective showdowns, secret tapes, and 56 character dossiers with uncut confessionals. Requires completing all 25 seasons (300 episodes) of Baddies to Boardrooms.',
    priceDisplay: '$4.99',
    unitAmountCents: 499,
    grantsAdFree: true,
    grantsFullGame: false,
    grantsVip: false,
    grantsWardrobePass: false,
    grantsBehindTheScenes: true,
    badge: 'BEHIND THE SCENES',
  },
];

export const StripeStoreModal: React.FC<StripeStoreModalProps> = ({
  isOpen,
  entitlements,
  isFullGameActive = false,
  hasCompletedAllMainEpisodes = false,
  mainCompletedCount = 0,
  totalMainEpisodes = 300,
  onPaymentVerified,
  onClose,
}) => {
  const [products, setProducts] = useState<StripeProductMeta[]>(FALLBACK_PRODUCTS);
  const [loadingProductId, setLoadingProductId] = useState<StripeProductId | null>(null);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [readyCheckout, setReadyCheckout] = useState<{
    sessionId: string;
    productId: StripeProductId;
    url: string;
    productName: string;
    priceDisplay: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setErrorMessage(null);
    setReadyCheckout(null);
    setCopiedLink(false);
    fetch('/api/stripe/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.products) && data.products.length > 0) {
          const validProducts = data.products.filter(
            (p: StripeProductMeta) =>
              p.id === 'b2b_full_game_no_ads' || p.id === 'b2b_behind_the_scenes'
          );
          if (validProducts.length > 0) setProducts(validProducts);
        }
      })
      .catch(() => {
        // fall back to default catalog
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  const verifyPendingSession = useCallback(
    async (silent = false) => {
      if (!readyCheckout?.sessionId || verifyingPayment) return;
      if (!silent) {
        setVerifyingPayment(true);
        setErrorMessage(null);
      }
      try {
        const res = await fetch(
          `/api/stripe/verify-session?session_id=${encodeURIComponent(readyCheckout.sessionId)}`
        );
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.verified && data.product) {
          onPaymentVerified?.({
            sessionId: readyCheckout.sessionId,
            product: data.product as StripeProductMeta,
          });
          setReadyCheckout(null);
          return;
        }
        if (!silent) {
          setErrorMessage(
            data?.error ||
              'Payment not completed yet. Finish checkout in the Stripe tab, then tap Verify Unlock.'
          );
        }
      } catch {
        if (!silent) {
          setErrorMessage('Could not check Stripe payment status right now. Please try again.');
        }
      } finally {
        if (!silent) setVerifyingPayment(false);
      }
    },
    [onPaymentVerified, readyCheckout?.sessionId, verifyingPayment]
  );

  // Auto-verify payment when player returns focus to the game tab after completing Stripe Checkout
  useEffect(() => {
    if (!isOpen || !readyCheckout?.sessionId) return;
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void verifyPendingSession(true);
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [isOpen, readyCheckout?.sessionId, verifyPendingSession]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const hasFullGameOwned = Boolean(
    isFullGameActive ||
      entitlements.hasFullGame ||
      entitlements.isVip ||
      entitlements.ownedProductIds.includes('b2b_full_game_no_ads')
  );

  const hasBehindTheScenesOwned = Boolean(
    entitlements.hasBehindTheScenes ||
      entitlements.ownedProductIds.includes('b2b_behind_the_scenes')
  );

  useEffect(() => {
    if (!readyCheckout) return;
    if (
      (readyCheckout.productId === 'b2b_full_game_no_ads' && hasFullGameOwned) ||
      (readyCheckout.productId === 'b2b_behind_the_scenes' && hasBehindTheScenesOwned)
    ) {
      setReadyCheckout(null);
    }
  }, [readyCheckout, hasFullGameOwned, hasBehindTheScenesOwned]);

  if (!isOpen) return null;

  const completionPct = Math.min(
    100,
    Math.round((mainCompletedCount / Math.max(1, totalMainEpisodes)) * 100)
  );

  const handleStartCheckout = async (product: StripeProductMeta) => {
    if (product.id === 'b2b_behind_the_scenes' && !hasCompletedAllMainEpisodes) {
      setErrorMessage(
        `Complete all 25 seasons (${totalMainEpisodes} episodes) of Baddies to Boardrooms before unlocking Behind The Scenes: The Untold Stories (${mainCompletedCount}/${totalMainEpisodes} completed).`
      );
      return;
    }

    setErrorMessage(null);
    setCopiedLink(false);
    setLoadingProductId(product.id);
    try {
      const res = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        setErrorMessage(
          data?.error ||
            'Stripe Checkout could not be started right now. Please try again shortly.'
        );
        return;
      }

      const checkoutUrl = String(data.url);
      const sessionId = String(data.sessionId || '');
      if (!checkoutUrl.startsWith('https://checkout.stripe.com/')) {
        setErrorMessage('Received an unexpected checkout URL. Please try again.');
        return;
      }

      setReadyCheckout({
        sessionId,
        productId: product.id,
        url: checkoutUrl,
        productName: product.name,
        priceDisplay: product.priceDisplay,
      });

      const isEmbeddedInIframe = (() => {
        try {
          return window.self !== window.top;
        } catch {
          return true;
        }
      })();

      if (!isEmbeddedInIframe) {
        window.location.assign(checkoutUrl);
      } else {
        try {
          const link = document.createElement('a');
          link.href = checkoutUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } catch {
          // Direct anchor button below remains ready for one tap
        }
      }
    } catch {
      setErrorMessage('Network error while connecting to Stripe Checkout.');
    } finally {
      setLoadingProductId(null);
    }
  };

  const handleCopyCheckoutUrl = async () => {
    if (!readyCheckout?.url) return;
    try {
      await navigator.clipboard.writeText(readyCheckout.url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/82 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="b2b-stripe-store-title"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-4xl max-h-[92dvh] rounded-2xl bg-gradient-to-b from-[#1a0f2c] via-[#120a20] to-[#0a0613] border border-amber-400/45 shadow-[0_0_50px_rgba(236,72,153,0.25)] flex flex-col overflow-hidden text-white">
        <div className="h-1 w-full bg-gradient-to-r from-amber-400 via-[#ec4899] to-purple-500 shrink-0" />

        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-white/10 bg-white/[0.03] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-400 to-[#ec4899] flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
              <Crown className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2
                id="b2b-stripe-store-title"
                className="font-display font-black text-base sm:text-xl tracking-tight text-white truncate"
              >
                Baddies to Boardrooms · Official Store
              </h2>
              <p className="text-[11px] sm:text-xs text-amber-300/90 font-semibold truncate">
                First 2 Seasons Free · Secure One-Time Unlocks via Stripe
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Store"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-rose-600 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Status Bar */}
          <div className="rounded-2xl p-3.5 sm:p-4 bg-[#160e26] border border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-200 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {hasFullGameOwned
                  ? `Full Game Active · Main Story Progress: ${mainCompletedCount}/${totalMainEpisodes} Episodes`
                  : 'First 2 Seasons Free (Seasons 1 & 2) — Unlock Full Game for $9.99 below.'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {hasFullGameOwned && (
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5" />
                  <span>Full Game Active</span>
                </span>
              )}
              {hasBehindTheScenesOwned && (
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1">
                  <Film className="w-3.5 h-3.5" />
                  <span>Behind The Scenes Active</span>
                </span>
              )}
            </div>
          </div>

          {errorMessage && (
            <div className="rounded-xl p-3.5 bg-rose-500/15 border border-rose-400/45 text-xs text-rose-100 leading-relaxed">
              {errorMessage}
            </div>
          )}

          {readyCheckout && (
            <div className="rounded-2xl p-4 bg-emerald-500/15 border border-emerald-400/55 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-extrabold text-emerald-300 uppercase tracking-wider">
                    Stripe Checkout Ready ({readyCheckout.priceDisplay})
                  </div>
                  <p className="text-xs text-slate-200">
                    Tap below to open secure Stripe Checkout for{' '}
                    <strong>{readyCheckout.productName}</strong> in a new tab.
                  </p>
                </div>
                <a
                  href={readyCheckout.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shrink-0 transition-colors whitespace-nowrap shadow-lg"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Stripe Checkout</span>
                </a>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-400/25">
                <button
                  type="button"
                  disabled={verifyingPayment}
                  onClick={() => void verifyPendingSession(false)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-emerald-200 flex items-center gap-1.5 transition-colors disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${verifyingPayment ? 'animate-spin' : ''}`} />
                  <span>{verifyingPayment ? 'Checking Stripe...' : 'Completed Payment? Verify Unlock'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyCheckoutUrl()}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-slate-300 flex items-center gap-1.5 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedLink ? 'Checkout Link Copied!' : 'Copy Link'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Storefront Product Grid ($9.99 Full Game + $4.99 Behind The Scenes Expansion) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {products.map((product) => {
              const isBtsProduct = product.id === 'b2b_behind_the_scenes';
              const isOwned = isBtsProduct ? hasBehindTheScenesOwned : hasFullGameOwned;
              const isLockedByPrerequisite = isBtsProduct && !hasCompletedAllMainEpisodes;
              const isLoading = loadingProductId === product.id;
              const isThisCheckoutReady = readyCheckout?.productId === product.id;

              return (
                <div
                  key={product.id}
                  className={`relative rounded-2xl p-5 border flex flex-col justify-between gap-5 transition-all ${
                    isBtsProduct
                      ? isLockedByPrerequisite
                        ? 'bg-[#120d1d] border-white/15 opacity-90'
                        : 'bg-gradient-to-br from-[#231238] via-[#190e2b] to-[#120a20] border-amber-400/50 shadow-lg shadow-amber-500/10'
                      : 'bg-gradient-to-br from-[#24123b] via-[#1a0f2e] to-[#130a22] border-[#ec4899]/50 shadow-lg shadow-[#ec4899]/10'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#f472b6]">
                          {product.tagline}
                        </div>
                        <h3 className="text-lg sm:text-xl font-display font-black text-white mt-0.5">
                          {product.name}
                        </h3>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-2xl font-mono-num font-black text-white tabular-nums">
                          {product.priceDisplay}
                        </div>
                        <div className="text-[10px] text-slate-400">One-time</div>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {product.description}
                    </p>

                    {isBtsProduct ? (
                      <>
                        <ul className="space-y-1.5 pt-1 text-xs text-slate-200">
                          <li className="flex items-center gap-2">
                            <Film className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            <span>10 Exclusive Categories · 23 Voiced Documentary Scenes</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Sparkles className="w-3.5 h-3.5 text-[#f472b6] shrink-0" />
                            <span>56 Cast Dossiers, Uncut Confessionals &amp; Secret Tapes</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>Requires completing all 25 seasons &amp; all 300 episodes first</span>
                          </li>
                        </ul>

                        {isLockedByPrerequisite && (
                          <div className="rounded-xl p-3 bg-black/45 border border-white/10 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span className="text-amber-300 flex items-center gap-1">
                                <Lock className="w-3 h-3" />
                                <span>Unavailable Until Story Complete</span>
                              </span>
                              <span className="font-mono-num text-slate-300">
                                {mainCompletedCount}/{totalMainEpisodes} Ep ({completionPct}%)
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-amber-400 to-[#ec4899] transition-all"
                                style={{ width: `${completionPct}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <ul className="space-y-1.5 pt-1 text-xs text-slate-200">
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>First 2 Seasons (Seasons 1 &amp; 2 · 24 episodes) always free to try</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          <span>Unlocks Seasons 3–25 (all 300 episodes) instantly</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-[#f472b6] shrink-0" />
                          <span>Executive Producer VIP Badge &amp; All Designer Outfits</span>
                        </li>
                      </ul>
                    )}
                  </div>

                  {isOwned ? (
                    <div className="w-full py-3 px-4 rounded-xl bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 text-xs font-extrabold flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {isBtsProduct
                          ? 'Behind The Scenes Owned & Active on This Device'
                          : 'Full Game Owned & Active on This Device'}
                      </span>
                    </div>
                  ) : isLockedByPrerequisite ? (
                    <button
                      type="button"
                      disabled
                      className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-white/10 border border-white/15 text-slate-400 font-display font-bold text-xs flex items-center justify-center gap-2 cursor-not-allowed"
                    >
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        Complete All 25 Seasons ({mainCompletedCount}/{totalMainEpisodes}) First
                      </span>
                    </button>
                  ) : isThisCheckoutReady && readyCheckout ? (
                    <a
                      href={readyCheckout.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Continue to Stripe ({product.priceDisplay})</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={loadingProductId !== null}
                      onClick={() => handleStartCheckout(product)}
                      className={`w-full min-h-[46px] py-3 px-4 rounded-xl font-display font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 ${
                        isBtsProduct
                          ? 'bg-gradient-to-r from-amber-500 via-[#ec4899] to-purple-600 hover:brightness-110 text-white shadow-lg shadow-amber-500/20'
                          : 'bg-gradient-to-r from-amber-400 via-[#ec4899] to-purple-500 hover:brightness-110 text-white shadow-lg shadow-[#ec4899]/25'
                      }`}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Connecting to Stripe...</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-4 h-4" />
                          <span>
                            {isBtsProduct
                              ? `Unlock Behind The Scenes · ${product.priceDisplay}`
                              : `Unlock Full Game · ${product.priceDisplay}`}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-white/10 bg-[#0b0714] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 shrink-0">
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>
              Payments are processed securely by Stripe. We never see or store your card details.
            </span>
          </div>
          <span className="text-slate-500">One-time digital unlock</span>
        </div>
      </div>
    </div>
  );
};
