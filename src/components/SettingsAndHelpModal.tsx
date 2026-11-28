import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  Download,
  FileText,
  HelpCircle,
  LifeBuoy,
  Mic,
  MicOff,
  Music,
  Pause,
  Play,
  Settings,
  ShieldCheck,
  Subtitles,
  Swords,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { audioEngine } from '../services/audioAndVoice';
import {
  decodeAndValidateSaveCode,
  encodeSaveCode,
  SaveBackupPayload,
} from '../utils/saveBackupCodec';
import { LegalSupportTab } from './LegalAndSupportModal';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsAndHelpModalProps {
  // Independent Audio State
  isMasterMuted: boolean;
  voicesEnabled: boolean;
  voiceVolume: number;
  musicSfxEnabled: boolean;
  bgmVolume: number;
  sfxVolume: number;
  subtitlesEnabled: boolean;
  autoPlayEnabled: boolean;
  onToggleMasterMute: () => void;
  onToggleVoicesEnabled: () => void;
  onChangeVoiceVolume: (val: number) => void;
  onToggleMusicSfxEnabled: () => void;
  onChangeBgmVolume: (val: number) => void;
  onChangeSfxVolume: (val: number) => void;
  onToggleSubtitles: () => void;
  onToggleAutoPlay: () => void;

  // Save Backup & Restore Data
  saveSnapshot: Omit<SaveBackupPayload, 'v' | 'exportedAt'>;
  currentEpisodeCode: string;
  selectedNewGirlName?: string | null;
  onRestoreSavePayload: (payload: SaveBackupPayload) => void;

  // Tutorial & Legal/Support Links
  onReplayTutorial: () => void;
  onOpenHelpCenter?: () => void;
  onOpenLegalTab: (tab: LegalSupportTab) => void;
  onOpenLegalAgreement?: () => void;
  onOpenMouthCalibrator?: () => void;
  onStartTrailerMode?: () => void;
  onClose: () => void;
}

export const SettingsAndHelpModal: React.FC<SettingsAndHelpModalProps> = ({
  isMasterMuted,
  voicesEnabled,
  voiceVolume,
  musicSfxEnabled,
  bgmVolume,
  sfxVolume,
  subtitlesEnabled,
  autoPlayEnabled,
  onToggleMasterMute,
  onToggleVoicesEnabled,
  onChangeVoiceVolume,
  onToggleMusicSfxEnabled,
  onChangeBgmVolume,
  onChangeSfxVolume,
  onToggleSubtitles,
  onToggleAutoPlay,
  saveSnapshot,
  currentEpisodeCode,
  selectedNewGirlName,
  onRestoreSavePayload,
  onReplayTutorial,
  onOpenHelpCenter,
  onOpenLegalTab,
  onOpenLegalAgreement,
  onOpenMouthCalibrator,
  onStartTrailerMode,
  onClose,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [showExportBox, setShowExportBox] = useState(false);
  const [pasteInput, setPasteInput] = useState('');
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreSuccess, setRestoreSuccess] = useState<string | null>(null);

  const generatedSaveCode = useMemo(
    () => encodeSaveCode(saveSnapshot),
    [saveSnapshot]
  );

  const handleCopySaveCode = async () => {
    setRestoreError(null);
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(generatedSaveCode);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = generatedSaveCode;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    setShowExportBox(true);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 3000);
  };

  const handleRestoreFromCode = () => {
    setRestoreError(null);
    setRestoreSuccess(null);
    const result = decodeAndValidateSaveCode(pasteInput);
    if (!result.ok) {
      setRestoreError(result.error);
      return;
    }

    onRestoreSavePayload(result.data);
    setPasteInput('');
    setRestoreSuccess(
      `Restored Season ${result.data.activeSeason} (${result.data.completedEpisodes.length} episodes completed)!`
    );
  };

  return (
    <div className="fixed inset-0 z-[75] bg-[#07050c]/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-2xl bg-[#120c1e] border border-[#ec4899]/50 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92dvh] text-white">
        {/* Header */}
        <div className="px-5 py-4 bg-[#0b0713] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#ec4899]/20 border border-[#ec4899]/50 flex items-center justify-center text-[#f472b6]">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono-num font-bold text-[#f472b6] uppercase tracking-wider">
                BADDIES TO BOARDROOMS · STUDIO CONTROLS
              </div>
              <h2 className="font-display font-black text-base sm:text-lg text-white">
                Settings, Save Backup &amp; Help
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1b1429] hover:bg-rose-600 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* SECTION 1: Independent Audio Controls */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#f472b6]">
                1. Audio &amp; Playback Controls
              </h3>
              <button
                type="button"
                onClick={onToggleMasterMute}
                className={`px-3 py-1 rounded-lg font-extrabold text-[11px] flex items-center gap-1.5 border transition-colors ${
                  isMasterMuted
                    ? 'bg-rose-600/30 border-rose-400 text-rose-200'
                    : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                }`}
              >
                {isMasterMuted ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>{isMasterMuted ? 'All Audio Muted' : 'Master Audio ON'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Independent Character Voices (TTS) Card */}
              <div className="bg-[#181028] border border-white/10 rounded-2xl p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {voicesEnabled && !isMasterMuted ? (
                      <Mic className="w-4 h-4 text-[#f472b6]" />
                    ) : (
                      <MicOff className="w-4 h-4 text-slate-400" />
                    )}
                    <div>
                      <div className="text-xs font-extrabold text-white">
                        Character Voices (TTS)
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Cast dialogue &amp; narration
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleVoicesEnabled}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-colors ${
                      voicesEnabled
                        ? 'bg-[#ec4899] border-[#f472b6] text-white'
                        : 'bg-white/5 border-white/15 text-slate-400 hover:text-white'
                    }`}
                  >
                    {voicesEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono-num">
                    <span className="text-slate-400">Voice Level</span>
                    <span className="text-[#f472b6] font-bold">
                      {voicesEnabled ? `${Math.round(voiceVolume * 100)}%` : '0%'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1.25"
                    step="0.05"
                    value={voicesEnabled ? voiceVolume : 0}
                    onChange={(e) => onChangeVoiceVolume(parseFloat(e.target.value))}
                    className="w-full accent-[#ec4899] cursor-pointer"
                  />
                </div>
              </div>

              {/* Independent Background Music & SFX Card */}
              <div className="bg-[#181028] border border-white/10 rounded-2xl p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Music className="w-4 h-4 text-amber-300" />
                    <div>
                      <div className="text-xs font-extrabold text-white">
                        Background Music &amp; SFX
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Mansion ambience &amp; drama hits
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleMusicSfxEnabled}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-colors ${
                      musicSfxEnabled
                        ? 'bg-amber-400 border-amber-300 text-[#120b1c]'
                        : 'bg-white/5 border-white/15 text-slate-400 hover:text-white'
                    }`}
                  >
                    {musicSfxEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="space-y-2">
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <span className="text-slate-400">Music Volume</span>
                      <span className="text-amber-300 font-bold">
                        {musicSfxEnabled ? `${Math.round((bgmVolume / 0.4) * 100)}%` : '0%'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="0.4"
                      step="0.02"
                      value={musicSfxEnabled ? bgmVolume : 0}
                      onChange={(e) => onChangeBgmVolume(parseFloat(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Swords className="w-2.5 h-2.5 text-rose-300" /> SFX Volume
                      </span>
                      <span className="text-rose-300 font-bold">
                        {musicSfxEnabled ? `${Math.round(sfxVolume * 100)}%` : '0%'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={musicSfxEnabled ? sfxVolume : 0}
                      onChange={(e) => onChangeSfxVolume(parseFloat(e.target.value))}
                      className="w-full accent-rose-400 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Playback Quick Toggles + Quick SFX Test */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onToggleAutoPlay}
                className={`min-h-[38px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  autoPlayEnabled
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                    : 'bg-[#181028] border-white/15 text-slate-300 hover:text-white'
                }`}
              >
                {autoPlayEnabled ? (
                  <Play className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                ) : (
                  <Pause className="w-3.5 h-3.5 text-amber-300" />
                )}
                <span>Auto Play: {autoPlayEnabled ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleSubtitles}
                className={`min-h-[38px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  subtitlesEnabled
                    ? 'bg-[#ec4899]/20 border-[#ec4899]/60 text-[#f472b6]'
                    : 'bg-[#181028] border-white/15 text-slate-300 hover:text-white'
                }`}
              >
                <Subtitles className="w-3.5 h-3.5" />
                <span>Captions: {subtitlesEnabled ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => audioEngine.playSfx('dramatic_sting', musicSfxEnabled ? sfxVolume : 0)}
                className="col-span-2 sm:col-span-1 min-h-[38px] px-3 py-2 rounded-xl bg-[#181028] hover:bg-[#24183b] border border-white/15 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                <span>Test SFX</span>
              </button>
            </div>
          </section>

          {/* SECTION 2: Save-Code Backup & Restore System */}
          <section className="bg-[#181028] border border-amber-400/35 rounded-2xl p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5" />
                  <span>2. Save-Code Backup &amp; Restore Progress</span>
                </h3>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Back up your Season, Episode, New Girl lock &amp; Unlocked Passes to
                  transfer across browsers or devices safely.
                </p>
              </div>
              <span className="text-[10px] font-mono-num font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2 py-1 rounded-lg">
                {currentEpisodeCode}
                {selectedNewGirlName ? ` · New Girl: ${selectedNewGirlName}` : ''}
              </span>
            </div>

            {/* Copy Save Code */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleCopySaveCode}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#120b1c] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors shadow-md"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Save Code Copied to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Save Code (Export Progress)</span>
                  </>
                )}
              </button>

              {showExportBox && (
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-400">
                    Your Backup Code (keep this somewhere safe):
                  </div>
                  <textarea
                    readOnly
                    rows={2}
                    value={generatedSaveCode}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full rounded-xl bg-[#0b0713] border border-amber-400/30 p-2.5 text-[10px] font-mono-num text-amber-200 select-all focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Paste & Restore Save Code */}
            <div className="pt-2 border-t border-white/10 space-y-2">
              <label className="block text-xs font-bold text-slate-200">
                Paste &amp; Restore Save Code
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={pasteInput}
                  onChange={(e) => {
                    setPasteInput(e.target.value);
                    if (restoreError) setRestoreError(null);
                  }}
                  placeholder="Paste BGM1-... save code here"
                  className="flex-1 min-h-[40px] rounded-xl bg-[#0b0713] border border-white/15 px-3 text-xs font-mono-num text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ec4899]"
                />
                <button
                  type="button"
                  onClick={handleRestoreFromCode}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Restore Save</span>
                </button>
              </div>

              {restoreError && (
                <div className="text-[11px] font-semibold text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-xl px-3 py-2 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
                  <span>{restoreError}</span>
                </div>
              )}

              {restoreSuccess && (
                <div className="text-[11px] font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 rounded-xl px-3 py-2 flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
                  <span>{restoreSuccess}</span>
                </div>
              )}
            </div>
          </section>

          {/* SECTION 3: Guide, Legal & Player Support */}
          <section className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
              3. How-to-Play Guide, Policies &amp; Support
            </h3>

            <PWAInstallButton className="w-full" />

            {onOpenHelpCenter && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenHelpCenter();
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#ec4899]/25 to-[#8b5cf6]/25 hover:from-[#ec4899]/40 hover:to-[#8b5cf6]/40 border border-[#ec4899]/60 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
              >
                <HelpCircle className="w-4 h-4 text-[#f472b6]" />
                <span>Open Help Center &amp; FAQ (Searchable Guide)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onReplayTutorial();
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1d1330] hover:bg-[#2a1c46] border border-[#ec4899]/50 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[#f472b6]" />
              <span>Replay How-to-Play Guide (30-Sec Walkthrough)</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onOpenLegalTab('terms')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#181028] hover:bg-[#25183c] border border-white/10 text-[11px] font-bold text-slate-200 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                <span>Terms of Service</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenLegalTab('privacy')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#181028] hover:bg-[#25183c] border border-white/10 text-[11px] font-bold text-slate-200 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>Privacy Policy</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenLegalTab('support')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#181028] hover:bg-[#25183c] border border-[#ec4899]/40 text-[11px] font-bold text-[#f472b6] hover:text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <LifeBuoy className="w-3.5 h-3.5 text-[#f472b6] shrink-0" />
                <span>Support / Bug</span>
              </button>
            </div>

            {onOpenLegalAgreement && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLegalAgreement();
                }}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 hover:text-[#f472b6] flex items-center justify-center gap-2 transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-[#f472b6] shrink-0" />
                <span>© 2026 Tyshea C. | Terms &amp; Privacy</span>
              </button>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#0b0713] border-t border-white/10 space-y-2 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {onOpenLegalAgreement ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLegalAgreement();
                }}
                className="min-h-[44px] text-[11px] font-bold text-slate-400 hover:text-[#f472b6] underline underline-offset-4 transition-colors"
              >
                © 2026 Tyshea C. | Terms &amp; Privacy
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-6 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-extrabold text-xs sm:text-sm shadow-lg transition-colors"
            >
              Done &amp; Return to Mansion
            </button>
          </div>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <p className="text-[10px] text-slate-400/90 text-center leading-snug">
              © 2026 Tyshea Carter. All Rights Reserved. Unauthorized copying, asset extraction, or
              redistribution is prohibited.
            </p>
            {onOpenMouthCalibrator && (
              <button
                type="button"
                onClick={onOpenMouthCalibrator}
                className="text-[10px] text-slate-500/60 hover:text-[#f472b6] transition-colors px-1.5 py-0.5 rounded"
                title="Developer Mouth Calibration Mode (Ctrl+Shift+M)"
              >
                Calibrate Mouths
              </button>
            )}
            {onStartTrailerMode && (
              <button
                type="button"
                onClick={onStartTrailerMode}
                className="text-[10px] text-slate-500/60 hover:text-[#f472b6] transition-colors px-1.5 py-0.5 rounded"
                title="Play 30-second clean promo Trailer Mode (ESC or double-click to exit)"
              >
                Trailer Mode
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
