import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FastForward,
  Feather,
  Flame,
  MessageCircle,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  Swords,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  CAST_ROSTER,
  VOICE_PROFILES,
} from '../data/charactersAndVoices';
import { VENUES } from '../data/venuesAndStore';
import { audioEngine } from '../services/audioAndVoice';
import { VenueId } from '../types/game';

interface MiniVisualTutorialModalProps {
  onUnlockAudio: () => void;
  onFinish: () => void;
}

const TOTAL_STEPS = 4;

const STEP_LABELS = [
  'Dialogue & Auto Play',
  'Drama & Social HUD',
  'Special Stages',
  'Settings & Save Backup',
] as const;

export const MiniVisualTutorialModal: React.FC<MiniVisualTutorialModalProps> = ({
  onUnlockAudio,
  onFinish,
}) => {
  const [step, setStep] = useState<number>(0);

  // Brief optional cast voice intro per step (automatically silenced if player muted voices)
  useEffect(() => {
    const stepVoices: Array<{
      speakerId: 'carmen' | 'jayda' | 'saige' | 'nyx';
      text: string;
      direction: string;
    }> = [
      {
        speakerId: 'carmen',
        text: 'Welcome to Baddies to Boardrooms, baby! Tap Next Line to pace the drama, Replay to hear any line again, or toggle Auto Play to sit back and watch the show roll.',
        direction: 'Commanding Atlanta boss giving a quick 30-second onboarding tour',
      },
      {
        speakerId: 'jayda',
        text: 'Check the right-side Drama and Social HUD! Every shady comment, spilled tea confession, and house choice shifts your alliances, rivalries, and mansion reputation.',
        direction: 'Fiery Bronx castmate explaining Shade, Tea, and Cast relationships',
      },
      {
        speakerId: 'saige',
        text: 'Ready for live showdowns? Jump into Open Auditions to cast new girls, Fight Cam for house brawls, and Ty and Mary’s Poet’s Corner for spoken-word duels.',
        direction: 'Smooth DMV mastermind spotlighting Auditions and Poet’s Corner',
      },
      {
        speakerId: 'nyx',
        text: 'Last tip! Tap the Settings gear up top anytime to mute Voices or Music separately, copy your Save Backup Code, or hit up Support. Now let’s make TV!',
        direction: 'Witty Chicago fan-favorite wrapping up the 30-second guide',
      },
    ];

    const TUTORIAL_OWNER_KEY = 'mini_visual_tutorial_modal';
    const current = stepVoices[step] || stepVoices[0];
    const speaker = CAST_ROSTER[current.speakerId];
    if (speaker) {
      audioEngine.speakCharacterLine({
        speakerId: current.speakerId,
        text: current.text,
        voiceProfile: VOICE_PROFILES[speaker.voiceProfileId],
        voiceDirection: current.direction,
        ownerKey: TUTORIAL_OWNER_KEY,
        lineLockKey: `mini_tutorial_step_${step}`,
      });
    }

    return () => {
      audioEngine.stopSpeechIfOwner(TUTORIAL_OWNER_KEY);
    };
  }, [step]);

  const handleClose = () => {
    onUnlockAudio();
    audioEngine.stopSpeechIfOwner('mini_visual_tutorial_modal');
    onFinish();
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-[#07050c]/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="How to Play Baddies to Boardrooms"
    >
      <div className="w-full max-w-xl bg-[#120c1e] border border-[#ec4899]/55 rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(236,72,153,0.22)] flex flex-col max-h-[92dvh]">
        {/* Top Progress Header with Prominent Skip Tutorial Button */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#0b0713] border-b border-white/10 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono-num font-bold text-[#f472b6] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>30-SECOND GUIDE · STEP {step + 1} OF {TOTAL_STEPS}</span>
            </div>
            <h2 className="text-sm sm:text-base font-extrabold text-white">
              {STEP_LABELS[step]}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="min-h-[38px] px-3.5 rounded-xl bg-[#1f1630] hover:bg-rose-600 border border-[#ec4899]/40 hover:border-rose-400 text-xs font-extrabold text-white flex items-center gap-1.5 transition-colors shrink-0"
          >
            <span>Skip Tutorial</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Segmented 4-Step Progress Bar */}
        <div className="grid grid-cols-4 gap-1.5 px-4 sm:px-5 pt-3 bg-[#120c1e]">
          {[0, 1, 2, 3].map((idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Go to tutorial step ${idx + 1}: ${STEP_LABELS[idx]}`}
              onClick={() => {
                onUnlockAudio();
                setStep(idx);
              }}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? 'bg-[#ec4899]' : 'bg-white/15 hover:bg-white/30'
              }`}
            />
          ))}
        </div>

        {/* Spotlight Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {step === 0 && (
            <>
              {/* STEP 1: Dialogue & Auto Play */}
              <div className="relative h-52 sm:h-60 rounded-2xl overflow-hidden border border-white/15 bg-[#09060e] p-3.5 flex flex-col justify-between">
                <img
                  src={VENUES[VenueId.VIP_LOUNGE].backgroundUrl}
                  alt="Dialogue and Auto Play Preview"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-50"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09060e] via-[#09060e]/60 to-[#09060e]/35" />

                {/* Spotlight Pill: Auto Play Toggle */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 bg-[#0b0713]/95 border border-emerald-400/70 rounded-xl px-3 py-1.5 shadow-lg">
                    <Play className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                    <span className="text-[11px] font-extrabold text-emerald-300">
                      Auto Play: ON
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 bg-[#0b0713]/95 border border-white/20 rounded-xl px-2.5 py-1.5 text-[10px] font-bold text-slate-300">
                    <Pause className="w-3 h-3 text-amber-300" />
                    <span>Tap anytime to pause</span>
                  </div>
                </div>

                {/* Spotlight Mock Dialogue Card */}
                <div className="relative z-10 bg-[#120b1d]/95 border border-[#ec4899]/60 rounded-xl p-3 space-y-2.5 shadow-xl">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#f472b6] uppercase tracking-wider">
                      Carmen · Season 1, Ep 1
                    </span>
                    <span className="text-[10px] font-mono-num text-emerald-400 font-bold">
                      LIVE VOICE ON
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-white leading-snug">
                    “Welcome to Baddies to Boardrooms—swipe up for the next episode, or control every line right here.”
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ec4899] text-white text-[11px] font-extrabold shadow">
                      <FastForward className="w-3.5 h-3.5" />
                      <span>Next Line</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1d142e] border border-white/20 text-slate-100 text-[11px] font-bold">
                      <RotateCcw className="w-3.5 h-3.5 text-sky-300" />
                      <span>Replay Voice</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-white">
                  1. Dialogue, Replay &amp; Auto Play
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Every castmate speaks automatically in her own voice. Tap{' '}
                  <strong className="text-[#f472b6]">Next Line</strong> to advance at your own speed, tap{' '}
                  <strong className="text-sky-300">Replay</strong> to re-hear any iconic clapback, or flip{' '}
                  <strong className="text-emerald-400">Auto Play</strong> in the top bar to lean back and binge episodes hands-free.
                </p>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              {/* STEP 2: Drama & Social HUD (Shade, Tea, Cast) */}
              <div className="relative h-52 sm:h-60 rounded-2xl overflow-hidden border border-white/15 bg-[#09060e] p-3.5 flex flex-col justify-between">
                <img
                  src={VENUES[VenueId.EXECUTIVE_KITCHEN].backgroundUrl}
                  alt="Drama and Social HUD Preview"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-45"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09060e] via-[#09060e]/65 to-[#09060e]/35" />

                {/* Top Meters */}
                <div className="relative z-10 grid grid-cols-3 gap-2">
                  <div className="bg-[#120b1d]/95 border border-[#ec4899]/50 rounded-xl px-2.5 py-2 text-center">
                    <div className="text-[10px] font-bold text-[#f472b6] uppercase">Drama</div>
                    <div className="text-xs font-mono-num font-extrabold text-white">↑ Viral Heat</div>
                  </div>
                  <div className="bg-[#120b1d]/95 border border-purple-400/50 rounded-xl px-2.5 py-2 text-center">
                    <div className="text-[10px] font-bold text-purple-300 uppercase">Alliances</div>
                    <div className="text-xs font-mono-num font-extrabold text-white">Trust &amp; Beef</div>
                  </div>
                  <div className="bg-[#120b1d]/95 border border-amber-400/50 rounded-xl px-2.5 py-2 text-center">
                    <div className="text-[10px] font-bold text-amber-300 uppercase">Reputation</div>
                    <div className="text-xs font-mono-num font-extrabold text-white">Clout &amp; Cash</div>
                  </div>
                </div>

                {/* Right-Rail Action Spotlights */}
                <div className="relative z-10 grid grid-cols-3 gap-2">
                  <div className="bg-[#140e22]/95 border border-[#ec4899]/55 rounded-xl p-2.5 flex flex-col items-center text-center gap-1">
                    <MessageCircle className="w-4 h-4 text-[#f472b6]" />
                    <span className="text-[11px] font-extrabold text-white">Shade</span>
                    <span className="text-[10px] text-slate-300 leading-tight">
                      Post receipts &amp; clap back
                    </span>
                  </div>
                  <div className="bg-[#140e22]/95 border border-purple-400/55 rounded-xl p-2.5 flex flex-col items-center text-center gap-1">
                    <Mic className="w-4 h-4 text-purple-300" />
                    <span className="text-[11px] font-extrabold text-white">Spill Tea</span>
                    <span className="text-[10px] text-slate-300 leading-tight">
                      Confessionals &amp; vote-outs
                    </span>
                  </div>
                  <div className="bg-[#140e22]/95 border border-amber-400/55 rounded-xl p-2.5 flex flex-col items-center text-center gap-1">
                    <Users className="w-4 h-4 text-amber-300" />
                    <span className="text-[11px] font-extrabold text-white">Cast</span>
                    <span className="text-[10px] text-slate-300 leading-tight">
                      Track loyalty &amp; rivalries
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-white">
                  2. Drama &amp; Social HUD (Shade, Tea, Cast)
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Use the right-side social rail and episode choices to run the house. Posting in{' '}
                  <strong className="text-[#f472b6]">Shade</strong>, airing confessionals in{' '}
                  <strong className="text-purple-300">Spill Tea</strong>, and checking your{' '}
                  <strong className="text-amber-300">Cast</strong> roster directly shape relationships, alliances, eliminations, and Reunion receipts.
                </p>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              {/* STEP 3: Special Stages (Auditions & Poet's Corner) */}
              <div className="relative h-52 sm:h-60 rounded-2xl overflow-hidden border border-white/15 bg-[#09060e] p-3.5 flex flex-col justify-end gap-2.5">
                <img
                  src={VENUES[VenueId.REUNION_STAGE].backgroundUrl}
                  alt="Auditions and Poet's Corner Preview"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-55"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09060e] via-[#09060e]/60 to-[#09060e]/30" />

                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="bg-[#150e24]/95 border border-[#ec4899]/60 rounded-xl p-3 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#f472b6]">
                      <Flame className="w-4 h-4 shrink-0" />
                      <span>Open Auditions &amp; Fight Cam</span>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug">
                      Cast official new girls each season, trigger live house showdowns, and face explosive Episode 12 Reunions.
                    </p>
                  </div>

                  <div className="bg-[#150e24]/95 border border-amber-400/60 rounded-xl p-3 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                      <Feather className="w-4 h-4 shrink-0" />
                      <span>The Poet&apos;s Corner</span>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug">
                      Step onto Ty &amp; Mary&apos;s live spoken-word stage for emotional official performances and poetry duels.
                    </p>
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between bg-[#0e0918]/95 border border-white/15 rounded-xl px-3 py-2 text-[11px] text-slate-200">
                  <span className="flex items-center gap-1.5 font-bold">
                    <Swords className="w-3.5 h-3.5 text-rose-400" />
                    <span>All 12 episodes of Seasons 1, 8, 15 &amp; 21 are 100% Free!</span>
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-white">
                  3. Special Stages: Auditions &amp; Poet&apos;s Corner
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Beyond regular episodes, open the top bar or menu anytime to enter{' '}
                  <strong className="text-[#f472b6]">Season Auditions</strong>, watch cinematic{' '}
                  <strong className="text-rose-300">Showdowns</strong>, or visit{' '}
                  <strong className="text-amber-300">The Poet&apos;s Corner</strong> for live spoken-word performances.
                </p>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              {/* STEP 4: Settings & Save Backup */}
              <div className="relative h-52 sm:h-60 rounded-2xl overflow-hidden border border-white/15 bg-[#09060e] p-3.5 flex flex-col justify-between">
                <img
                  src={VENUES[VenueId.CONFESSIONAL_ROOM].backgroundUrl}
                  alt="Settings and Save Backup Preview"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-40"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09060e] via-[#09060e]/70 to-[#09060e]/35" />

                {/* Spotlight Top Header Gear Icon */}
                <div className="relative z-10 flex items-center justify-between bg-[#0b0713]/95 border border-sky-400/50 rounded-xl px-3 py-2">
                  <span className="text-[11px] font-bold text-slate-200">
                    Tap the top-header <strong className="text-white">Gear Icon</strong> anytime
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#ec4899] text-white text-[11px] font-extrabold shadow">
                    <Settings className="w-3.5 h-3.5" />
                    <span>Settings</span>
                  </span>
                </div>

                {/* 3 Key Settings Capabilities */}
                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="bg-[#140d21]/95 border border-white/15 rounded-xl p-2.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#f472b6]">
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Split Audio</span>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-snug">
                      Mute or mix Character Voices &amp; Music/SFX independently.
                    </p>
                  </div>

                  <div className="bg-[#140d21]/95 border border-emerald-400/40 rounded-xl p-2.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-300">
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Backup</span>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-snug">
                      Copy &amp; restore your progress code across devices.
                    </p>
                  </div>

                  <div className="bg-[#140d21]/95 border border-sky-400/40 rounded-xl p-2.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-sky-300">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Help &amp; Legal</span>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-snug">
                      Replay this guide, report bugs, or view policies.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-white">
                  4. Settings, Independent Audio &amp; Save Backup
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Open the <strong className="text-white">Settings gear icon</strong> in the top header anytime to mute{' '}
                  <strong className="text-[#f472b6]">Character Voices</strong> and{' '}
                  <strong className="text-amber-300">Music / SFX</strong> separately, copy a{' '}
                  <strong className="text-emerald-400">Save Backup Code</strong> so you never lose progress, or contact Support.
                </p>
              </div>
            </>
          )}

          {/* Footer Step Navigation (Skip Tutorial always accessible) */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => {
                  onUnlockAudio();
                  setStep((s) => Math.max(0, s - 1));
                }}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#1b1429] border border-white/15 text-xs font-bold text-slate-200 disabled:opacity-35 hover:text-white flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              {step < TOTAL_STEPS - 1 && (
                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-[42px] px-3 rounded-xl bg-transparent hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-300 hover:text-white transition-colors"
                >
                  Skip Tutorial
                </button>
              )}
            </div>

            {step < TOTAL_STEPS - 1 ? (
              <button
                type="button"
                onClick={() => {
                  onUnlockAudio();
                  setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
                }}
                className="min-h-[42px] px-5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-colors"
              >
                <span>Next Step</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[42px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#09140e] text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Enter Season 1, Ep 1!</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
