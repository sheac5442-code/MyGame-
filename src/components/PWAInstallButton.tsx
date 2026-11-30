import React, { useState } from 'react';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className={`min-h-[44px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#ec4899]/25 to-purple-600/30 hover:from-[#ec4899]/40 hover:to-purple-600/45 border border-[#ec4899]/60 text-xs font-extrabold text-white flex items-center justify-center gap-1.5 transition-all select-none ${className}`}
      >
        <Download className="w-3.5 h-3.5 text-[#f472b6] shrink-0" />
        <span>{compact ? 'Install App' : 'Install B2B.TV App'}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowInstallGuide(true)}
        className={`min-h-[44px] px-3.5 py-2 rounded-xl bg-[#181028] hover:bg-[#25183c] border border-[#ec4899]/45 text-xs font-bold text-[#f9a8d4] hover:text-white flex items-center justify-center gap-1.5 transition-colors select-none ${className}`}
      >
        {isIOS ? (
          <Smartphone className="w-3.5 h-3.5 text-[#f472b6] shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 text-[#f472b6] shrink-0" />
        )}
        <span>
          {isIOS
            ? compact
              ? 'Add to Home'
              : 'Install on iPhone / iPad'
            : compact
              ? 'Install App'
              : 'Install B2B.TV App'}
        </span>
      </button>

      {showInstallGuide && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#07050c]/85 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#120c1e] border border-[#ec4899]/50 p-5 shadow-2xl text-white space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-extrabold text-white">
                {isIOS ? 'Install on iPhone / iPad' : 'Install Baddies to Boardrooms'}
              </h3>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                aria-label="Close Install Guide"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-xs text-slate-200 leading-relaxed space-y-2 list-decimal list-inside">
                <li>
                  Tap the <strong className="text-white">Share</strong> button in your Safari toolbar.
                </li>
                <li>
                  Scroll down and tap <strong className="text-[#f472b6]">Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong className="text-white">Add</strong> to launch full-screen like a native app.
                </li>
              </ol>
            ) : (
              <div className="space-y-3 text-xs text-slate-200 leading-relaxed">
                {isInIframe && (
                  <p className="rounded-xl bg-[#ec4899]/15 border border-[#ec4899]/35 px-3 py-2 text-[11px] text-[#fbcfe8]">
                    Open the app link directly in Chrome, Edge, or Safari to unlock one-tap Home Screen &amp; Desktop installation.
                  </p>
                )}
                <ul className="space-y-2">
                  <li>
                    <strong className="text-white">Android (Chrome):</strong> Tap the{' '}
                    <strong className="text-[#f472b6]">⋮ Menu</strong> →{' '}
                    <strong className="text-white">Install app</strong> or{' '}
                    <strong className="text-white">Add to Home screen</strong>.
                  </li>
                  <li>
                    <strong className="text-white">iPhone / iPad (Safari):</strong> Tap{' '}
                    <strong className="text-[#f472b6]">Share</strong> →{' '}
                    <strong className="text-white">Add to Home Screen</strong>.
                  </li>
                  <li>
                    <strong className="text-white">Desktop (Chrome / Edge):</strong> Click the{' '}
                    <strong className="text-[#f472b6]">Install icon</strong> in the right side of your address bar.
                  </li>
                </ul>
                {isInIframe && (
                  <button
                    type="button"
                    onClick={() => {
                      void handleCopyUrl();
                    }}
                    className="w-full min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>App Link Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#f472b6]" />
                        <span>Copy Standalone App Link</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white text-xs font-extrabold transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      style={{ bottom: 'max(12px, env(safe-area-inset-bottom))' }}
      className="fixed left-3 z-[90] flex items-center gap-2 rounded-xl bg-amber-600/95 border border-amber-300/60 px-3 py-2 text-[11px] font-bold text-white shadow-xl backdrop-blur-md select-none"
    >
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      <span>Offline Mode — Playing from cached files</span>
    </div>
  );
};
