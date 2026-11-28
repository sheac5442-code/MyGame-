import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Crown,
  Film,
  Lock,
  Play,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import { audioEngine } from '../services/audioAndVoice';
import { EpisodeData } from '../types/game';
import { AdSenseUnit } from './AdSenseUnit';

export const REWARDED_AD_DURATION_SECONDS = 30;

interface RewardedAdUnlockModalProps {
  isOpen: boolean;
  episode: EpisodeData | null;
  autoStart?: boolean;
  onUnlocked: (episode: EpisodeData) => void;
  onOpenVipStore: () => void;
  onClose: () => void;
}

type AdPhase = 'prompt' | 'watching' | 'unlocked';

/**
 * 30-Second Rewarded Ad Episode Unlock Modal.
 * Lets free players unlock every episode across all 25 seasons by watching a 30-second ad:
 *  1. Attempts Google AdSense H5 Games Rewarded Ad (`window.adBreak({ type: 'reward' })`) when live.
 *  2. Seamlessly displays the 30-second Google AdSense commercial break container (ca-pub-6374737843991672)
 *     with viewability-aware countdown while AdSense approval is pending or H5 reward fill is unavailable.
 *  3. Permanently unlocks the episode upon completion and offers an optional VIP Ad-Free upgrade.
 */
export const RewardedAdUnlockModal: React.FC<RewardedAdUnlockModalProps> = ({
  isOpen,
  episode,
  autoStart = false,
  onUnlocked,
  onOpenVipStore,
  onClose,
}) => {
  const [phase, setPhase] = useState<AdPhase>('prompt');
  const [secondsLeft, setSecondsLeft] = useState<number>(REWARDED_AD_DURATION_SECONDS);
  const [isTabPaused, setIsTabPaused] = useState<boolean>(false);
  const [nativeAdStatus, setNativeAdStatus] = useState<string | null>(null);
  const unlockedFiredRef = useRef<boolean>(false);
  const autoStartTriggeredRef = useRef<boolean>(false);

  // Reset modal state whenever opened for a new episode
  useEffect(() => {
    if (!isOpen || !episode) {
      unlockedFiredRef.current = false;
      autoStartTriggeredRef.current = false;
      return;
    }
    audioEngine.stopSpeech();
    unlockedFiredRef.current = false;
    autoStartTriggeredRef.current = false;
    setPhase('prompt');
    setSecondsLeft(REWARDED_AD_DURATION_SECONDS);
    setIsTabPaused(false);
    setNativeAdStatus(null);
  }, [isOpen, episode?.id]);

  const completeRewardUnlock = useCallback(() => {
    if (!episode || unlockedFiredRef.current) return;
    unlockedFiredRef.current = true;
    setSecondsLeft(0);
    setPhase('unlocked');
    audioEngine.playCashChime();
  }, [episode]);

  const startRewardedAdBreak = useCallback(() => {
    if (!episode || phase === 'watching' || phase === 'unlocked') return;
    audioEngine.unlockAudio();
    audioEngine.stopSpeech();
    setNativeAdStatus(null);
    setSecondsLeft(REWARDED_AD_DURATION_SECONDS);
    setPhase('watching');

    // Attempt Google AdSense H5 Games Rewarded Video Ad first when available & approved
    if (typeof window !== 'undefined' && typeof window.adBreak === 'function') {
      try {
        let handledByGoogleH5 = false;
        window.adBreak({
          type: 'reward',
          name: `unlock_s${episode.season}_e${episode.episodeInSeason}`,
          beforeAd: () => {
            handledByGoogleH5 = true;
            audioEngine.stopSpeech();
            setNativeAdStatus('Playing Google Rewarded Ad');
          },
          afterAd: () => {
            setNativeAdStatus(null);
          },
          beforeReward: (showAdFn: () => void) => {
            handledByGoogleH5 = true;
            showAdFn();
          },
          adViewed: () => {
            completeRewardUnlock();
          },
          adDismissed: () => {
            // Player dismissed Google's native ad early — return cleanly to prompt
            if (!unlockedFiredRef.current) {
              setPhase('prompt');
              setSecondsLeft(REWARDED_AD_DURATION_SECONDS);
              setNativeAdStatus('Watch the full 30-second ad to unlock this episode free.');
            }
          },
          adBreakDone: () => {
            // If Google H5 Games Ads didn't fill yet (e.g., pending AdSense approval),
            // our in-modal 30-second AdSense commercial break continues seamlessly.
            if (!handledByGoogleH5) {
              setNativeAdStatus(null);
            }
          },
        });
      } catch {
        // Fallback seamlessly to in-modal 30-second AdSense break
      }
    }
  }, [completeRewardUnlock, episode, phase]);

  // Optional auto-start when user tapped "Watch 30s Ad" directly on a locked slide
  useEffect(() => {
    if (!isOpen || !episode || !autoStart || autoStartTriggeredRef.current) return;
    autoStartTriggeredRef.current = true;
    startRewardedAdBreak();
  }, [autoStart, episode, isOpen, startRewardedAdBreak]);

  // Viewability-compliant 30-second countdown timer (pauses if tab is backgrounded)
  useEffect(() => {
    if (!isOpen || phase !== 'watching') return;

    const handleVisibility = () => {
      setIsTabPaused(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    handleVisibility();

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          completeRewardUnlock();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [completeRewardUnlock, isOpen, phase]);

  // Escape key closes modal when not mid-countdown
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && phase !== 'watching') {
        e.preventDefault();
        if (phase === 'unlocked' && episode) {
          onUnlocked(episode);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [episode, isOpen, onClose, onUnlocked, phase]);

  if (!isOpen || !episode) return null;

  const progressPct = Math.min(
    100,
    Math.max(
      0,
      ((REWARDED_AD_DURATION_SECONDS - secondsLeft) / REWARDED_AD_DURATION_SECONDS) * 100
    )
  );

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="b2b-rewarded-ad-title"
    >
      <div
        className="absolute inset-0"
        onClick={() => {
          if (phase === 'prompt') onClose();
          if (phase === 'unlocked') onUnlocked(episode);
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl max-h-[92dvh] rounded-2xl bg-[#130c22] border border-white/15 shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Top Accent Progress Strip */}
        <div className="h-1.5 w-full bg-white/10 shrink-0 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#ec4899] via-[#f472b6] to-amber-400 transition-all duration-500"
            style={{ width: phase === 'watching' ? `${progressPct}%` : phase === 'unlocked' ? '100%' : '18%' }}
          />
        </div>

        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                phase === 'unlocked'
                  ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                  : 'bg-[#ec4899]/20 border border-[#ec4899]/40 text-[#f472b6]'
              }`}
            >
              {phase === 'unlocked' ? (
                <Unlock className="w-5 h-5" />
              ) : phase === 'watching' ? (
                <Film className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-xs text-slate-400 font-medium truncate">
                Season {episode.season} · Episode {episode.episodeInSeason}
                {episode.isReunionEpisode ? ' · Reunion Special' : ''}
              </div>
              <h2
                id="b2b-rewarded-ad-title"
                className="font-display font-bold text-base sm:text-lg text-white truncate"
              >
                {episode.title}
              </h2>
            </div>
          </div>

          {phase !== 'watching' ? (
            <button
              type="button"
              onClick={() => (phase === 'unlocked' ? onUnlocked(episode) : onClose())}
              aria-label="Close episode unlock dialog"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 flex items-center gap-1.5 text-xs font-mono-num font-bold text-amber-300 shrink-0 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>{secondsLeft}s</span>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {phase === 'prompt' && (
            <>
              <div className="space-y-2">
                <h3 className="font-display font-bold text-xl text-white text-balance">
                  Watch a 30-second ad to unlock this episode free
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Every episode across all 25 seasons of Baddies to Boardrooms is 100% free to play. Watch one quick 30-second commercial break to unlock{' '}
                  <span className="text-white font-semibold">{episode.title}</span> permanently on this device.
                </p>
              </div>

              {nativeAdStatus && (
                <div className="rounded-xl px-4 py-3 bg-amber-500/15 border border-amber-400/35 text-xs text-amber-200">
                  {nativeAdStatus}
                </div>
              )}

              {/* Primary & Secondary Actions */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={startRewardedAdBreak}
                  className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-display font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-[#ec4899]/25 transition-colors"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Watch 30s Ad · Unlock Free</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenVipStore();
                  }}
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-amber-400/35 text-amber-200 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Crown className="w-4 h-4 text-amber-300" />
                  <span>Skip All Ads Forever · Upgrade to VIP Pass</span>
                </button>
              </div>

              <AdSenseUnit
                variant="banner"
                label="Advertisement"
                onRemoveAdsClick={() => {
                  onClose();
                  onOpenVipStore();
                }}
              />
            </>
          )}

          {phase === 'watching' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span className="font-semibold text-white">
                  {isTabPaused
                    ? 'Commercial paused — keep this tab active to finish unlocking'
                    : nativeAdStatus || `Unlocking ${episode.title} in ${secondsLeft} seconds`}
                </span>
                <span className="font-mono-num tabular-nums text-amber-300 font-bold">
                  {REWARDED_AD_DURATION_SECONDS - secondsLeft}s / {REWARDED_AD_DURATION_SECONDS}s
                </span>
              </div>

              <AdSenseUnit variant="rewarded_stage" label="Advertisement · 30s Rewarded Break" />

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Reward grants automatically at 0s</span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            </>
          )}

          {phase === 'unlocked' && (
            <div className="py-4 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/20 border border-emerald-400/45 flex items-center justify-center text-emerald-300">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-xl text-white">
                  Episode Unlocked
                </h3>
                <p className="text-sm text-slate-300 max-w-md mx-auto">
                  Season {episode.season} · Episode {episode.episodeInSeason} ({episode.title}) is now unlocked permanently for free playback.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUnlocked(episode)}
                className="w-full min-h-[48px] py-3 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>Play Episode Now</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
