import React, { useState } from 'react';
import {
  Bug,
  Check,
  Copy,
  FileText,
  LifeBuoy,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';

export type LegalSupportTab = 'terms' | 'privacy' | 'support';

interface LegalAndSupportModalProps {
  initialTab: LegalSupportTab;
  activeSeason: number;
  currentEpisodeCode: string;
  currentEpisodeTitle: string;
  completedEpisodesCount: number;
  unlockedSeasonsCount: number;
  onClose: () => void;
}

const SUPPORT_EMAIL_PLACEHOLDER = 'mansionepisodesgame@gmail.com';

const ISSUE_CATEGORIES = [
  'Episode / Storyline Issue',
  'Character Voice / Audio Problem',
  'Save Backup / Progress Recovery',
  'Visual / Layout Glitch',
  'Other Feedback',
] as const;

export const LegalAndSupportModal: React.FC<LegalAndSupportModalProps> = ({
  initialTab,
  activeSeason,
  currentEpisodeCode,
  currentEpisodeTitle,
  completedEpisodesCount,
  unlockedSeasonsCount,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<LegalSupportTab>(initialTab);
  const [issueCategory, setIssueCategory] = useState<string>(ISSUE_CATEGORIES[0]);
  const [issueDetails, setIssueDetails] = useState<string>('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

  const buildFormattedBugReport = () => {
    const viewport =
      typeof window !== 'undefined'
        ? `${window.innerWidth}x${window.innerHeight}`
        : 'Unknown';
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown';
    const platform = typeof navigator !== 'undefined' ? navigator.platform || 'Web' : 'Web';
    const timestamp = new Date().toISOString();

    return [
      '=== BADDIES TO BOARDROOMS: REALITY TV STORY GAME — SUPPORT / BUG REPORT ===',
      `Support Email: ${SUPPORT_EMAIL_PLACEHOLDER}`,
      `Category: ${issueCategory}`,
      `Current Location: Season ${activeSeason} · ${currentEpisodeCode} ("${currentEpisodeTitle}")`,
      `Progress: ${completedEpisodesCount} Episodes Completed · ${unlockedSeasonsCount}/25 Seasons Available`,
      `Device / Viewport: ${platform} · ${viewport}`,
      `Browser Agent: ${ua}`,
      `Timestamp (UTC): ${timestamp}`,
      '--- Player Description ---',
      issueDetails.trim() || '(Describe what happened right before the issue occurred)',
      '====================================================================',
    ].join('\n');
  };

  const copyTextSafe = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fall through to textarea fallback
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopySupportEmail = async () => {
    await copyTextSafe(SUPPORT_EMAIL_PLACEHOLDER);
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2500);
  };

  const handleCopyBugReport = async () => {
    await copyTextSafe(buildFormattedBugReport());
    setCopiedReport(true);
    window.setTimeout(() => setCopiedReport(false), 3200);
  };

  const tabs: Array<{ id: LegalSupportTab; label: string; icon: React.ReactNode }> = [
    { id: 'terms', label: 'Terms of Service', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'privacy', label: 'Privacy Policy', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'support', label: 'Support & Bug Report', icon: <LifeBuoy className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-[85] bg-[#07050c]/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-2xl bg-[#120c1e] border border-[#ec4899]/50 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92dvh] text-white">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#0b0713] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-[10px] sm:text-[11px] font-mono-num font-bold text-[#f472b6] uppercase tracking-wider">
              BADDIES TO BOARDROOMS · LEGAL &amp; PLAYER SUPPORT
            </div>
            <h2 className="text-base sm:text-lg font-display font-black text-white">
              {activeTab === 'terms'
                ? 'Terms of Service'
                : activeTab === 'privacy'
                  ? 'Privacy Policy'
                  : 'Customer Support & Report a Bug'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal and support modal"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#1b1429] hover:bg-rose-600 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#0e0918] border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[34px] px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap transition-colors shrink-0 ${
                activeTab === tab.id
                  ? 'bg-[#ec4899] text-white shadow-md'
                  : 'bg-[#1a122a] text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
          {activeTab === 'terms' && (
            <div className="space-y-4">
              <div className="bg-[#181028] border border-white/10 rounded-xl p-4 space-y-2">
                <h3 className="text-sm font-extrabold text-white">
                  1. Entertainment &amp; Fictional Content
                </h3>
                <p>
                  Baddies to Boardrooms: Reality TV Story Game (B2B.TV) is an original, 100% fictional
                  interactive story game provided for personal entertainment. All characters,
                  episodes, confessionals, social feeds, and storylines are works of fiction and
                  have no affiliation with any television network, production studio, or real-world
                  social media platform.
                </p>
              </div>

              <div className="bg-[#181028] border border-amber-400/35 rounded-xl p-4 space-y-2">
                <h3 className="text-sm font-extrabold text-amber-300">
                  2. Virtual Currency, Outfits &amp; Optional Stripe Purchases
                </h3>
                <p>
                  All 25 seasons and 300 episodes are playable free of charge. Players may
                  optionally purchase virtual Cash Vault packs, Shade/Tea Tokens, or the Executive
                  Producer VIP Pass through <strong className="text-white">Stripe Checkout</strong>.
                  All virtual currency and digital items{' '}
                  <strong className="text-white">hold zero real-world monetary value</strong>,
                  cannot be redeemed or exchanged for real currency, and may not be transferred or
                  sold outside Baddies to Boardrooms.
                </p>
              </div>

              <div className="bg-[#181028] border border-white/10 rounded-xl p-4 space-y-2">
                <h3 className="text-sm font-extrabold text-white">
                  3. Local Save Data &amp; Player Responsibility
                </h3>
                <p>
                  Game progress, choices, settings, and unlocked outfits are saved locally in your
                  browser storage so your story resumes immediately. Because clearing browser data
                  or switching devices can erase local storage, we strongly encourage copying a{' '}
                  <strong className="text-[#f472b6]">Save Backup Code</strong> from the Settings
                  menu after completing major seasons.
                </p>
              </div>

              <div className="bg-[#181028] border border-white/10 rounded-xl p-4 space-y-2">
                <h3 className="text-sm font-extrabold text-white">4. Fair Community Conduct</h3>
                <p>
                  When using the Player Community Lounge or custom character tools, players agree
                  not to post unlawful, abusive, or harmful content or attempt to exploit or
                  disrupt game services.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <div className="bg-[#181028] border border-emerald-400/35 rounded-xl p-4 space-y-2">
                <h3 className="text-sm font-extrabold text-emerald-300">
                  1. How Your Game Data Is Stored
                </h3>
                <p>
                  Your episode progress, cast choices, selected New Girls, audio preferences, and
                  tutorial status are stored locally and securely on your device (via browser
                  storage) strictly to run the game and remember where you left off.
                </p>
              </div>

              <div className="bg-[#181028] border border-white/10 rounded-xl p-4 space-y-2">
                <h3 className="text-sm font-extrabold text-white">
                  2. Secure Stripe Payments
                </h3>
                <p>
                  First 2 Seasons (Seasons 1 &amp; 2) are free to play. The optional one-time Full Game unlock
                  is processed securely by <strong className="text-white">Stripe</strong>; we never
                  see, process, or store your credit card numbers or banking details on our servers.
                </p>
              </div>

              <div className="bg-[#181028] border border-white/10 rounded-xl p-4 space-y-2">
                <h3 className="text-sm font-extrabold text-white">
                  3. Portable Save Codes &amp; Data Control
                </h3>
                <p>
                  You are always in full control of your data. You can export your progress at any
                  time via the <strong className="text-[#f472b6]">Save-Code Backup</strong> tool
                  in Settings, or clear your local browser storage to remove saved data from your
                  device. We do not sell player personal information to third-party data brokers.
                </p>
              </div>

              <div className="bg-[#181028] border border-white/10 rounded-xl p-4 space-y-2">
                <h3 className="text-sm font-extrabold text-white">4. Privacy Inquiries</h3>
                <p>
                  For any privacy questions or data inquiries, reach out to our team at{' '}
                  <span className="font-mono-num font-bold text-[#f472b6]">
                    {SUPPORT_EMAIL_PLACEHOLDER}
                  </span>
                  .
                </p>
              </div>
            </div>
          )}

          {activeTab === 'support' && (
            <div className="space-y-4">
              {/* Direct Email Card */}
              <div className="bg-[#181028] border border-[#ec4899]/40 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-[#f472b6] uppercase tracking-wider flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    <span>Direct Player Support Email</span>
                  </div>
                  <a
                    href={`mailto:${SUPPORT_EMAIL_PLACEHOLDER}?subject=${encodeURIComponent(
                      `Baddies to Boardrooms Support (${currentEpisodeCode})`
                    )}`}
                    className="inline-block text-sm sm:text-base font-mono-num font-extrabold text-white hover:text-[#f472b6] underline decoration-[#ec4899]/60 underline-offset-4 transition-colors break-all"
                  >
                    {SUPPORT_EMAIL_PLACEHOLDER}
                  </a>
                  <p className="text-[11px] text-slate-400">
                    Include your formatted bug report below for fastest help with audio, saves, or
                    gameplay.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopySupportEmail}
                  className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#25173c] hover:bg-[#332052] border border-white/15 text-xs font-bold text-white flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Email Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#f472b6]" />
                      <span>Copy Email</span>
                    </>
                  )}
                </button>
              </div>

              {/* Report a Bug Quick Form */}
              <div className="bg-[#181028] border border-white/10 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                    <Bug className="w-4 h-4 text-amber-300" />
                    <span>Report an Issue (Auto-Includes Session Diagnostics)</span>
                  </h3>
                  <span className="text-[10px] font-mono-num font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 rounded-md">
                    {currentEpisodeCode}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] bg-[#100a1c] border border-white/10 rounded-lg p-2.5 font-mono-num text-slate-300">
                  <div>
                    <span className="text-slate-500">Season/Ep:</span>{' '}
                    <span className="text-white font-bold">
                      S{String(activeSeason).padStart(2, '0')} · {currentEpisodeCode}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Progress:</span>{' '}
                    <span className="text-white font-bold">
                      {completedEpisodesCount} Eps · {unlockedSeasonsCount}/25 Seasons
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-200">Issue Type</label>
                  <select
                    value={issueCategory}
                    onChange={(e) => setIssueCategory(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl bg-[#0d0915] border border-white/15 px-3 text-xs sm:text-sm text-white focus:outline-none focus:border-[#ec4899]"
                  >
                    {ISSUE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} className="bg-[#120c1e]">
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-200">
                    What Happened?
                  </label>
                  <textarea
                    rows={3}
                    value={issueDetails}
                    onChange={(e) => setIssueDetails(e.target.value)}
                    placeholder="Briefly tell us what screen you were on and what happened..."
                    className="w-full rounded-xl bg-[#0d0915] border border-white/15 p-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ec4899] resize-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleCopyBugReport}
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors shadow-lg"
                >
                  {copiedReport ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-200" />
                      <span>
                        Bug Report Copied! Paste into an email to {SUPPORT_EMAIL_PLACEHOLDER}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Pre-Formatted Bug Report for Support</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 bg-[#0b0713] border-t border-white/10 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[10px] sm:text-[11px] text-slate-400">
            Baddies to Boardrooms: Reality TV Story Game (B2B.TV)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 rounded-xl bg-[#1f1632] hover:bg-[#2c1f47] border border-white/15 text-xs font-bold text-white transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
