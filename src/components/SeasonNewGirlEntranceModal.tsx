import React, { useRef, useState } from 'react';
import {
  Crown,
  DoorOpen,
  Eye,
  Flame,
  Heart,
  HelpCircle,
  Play,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import {
  getSeasonNewGirlCandidates,
  SeasonNewGirlCandidate,
} from '../data/seasonNewGirlsData';
import { CAST_ROSTER } from '../data/charactersAndVoices';
import { SEASONS_CATALOG } from '../data/franchiseCatalog';
import { audioEngine } from '../services/audioAndVoice';
import { getEffectivePortrait } from '../services/customPortraitStorage';
import { CastPortraitImg } from './CastPortraitImg';
import { CharacterId } from '../types/game';

interface SeasonNewGirlEntranceModalProps {
  seasonNumber: number;
  seasonTitle?: string;
  candidates?: SeasonNewGirlCandidate[];
  selectedGirlId?: CharacterId;
  pastCastIds?: CharacterId[];
  onSelectGirl: (candidate: SeasonNewGirlCandidate) => void;
  onClose?: () => void;
  isMandatory?: boolean;
}

export const SeasonNewGirlEntranceModal: React.FC<SeasonNewGirlEntranceModalProps> = ({
  seasonNumber,
  seasonTitle,
  candidates: candidatesProp,
  selectedGirlId,
  pastCastIds,
  onSelectGirl,
  onClose,
  isMandatory = false,
}) => {
  const pastCastKey = pastCastIds ? pastCastIds.join(',') : '';
  const candidates = React.useMemo(
    () =>
      candidatesProp && candidatesProp.length > 0
        ? candidatesProp
        : getSeasonNewGirlCandidates(seasonNumber, pastCastIds, selectedGirlId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [candidatesProp, seasonNumber, pastCastKey, selectedGirlId]
  );

  const displayTitle =
    seasonTitle ||
    SEASONS_CATALOG.find((s) => s.seasonNumber === seasonNumber)?.title ||
    `Season ${seasonNumber}`;

  const initialPreviewId =
    (selectedGirlId && candidates.find((c) => c.id === selectedGirlId)?.id) ||
    candidates[0]?.id ||
    '';

  const [activePreviewId, setActivePreviewId] = useState<string>(initialPreviewId);

  const confirmedRef = useRef<boolean>(false);

  // Reset confirmation lock & default selection whenever the modal opens for a different season
  React.useEffect(() => {
    confirmedRef.current = false;
    setActivePreviewId(initialPreviewId);
    audioEngine.stopSpeech();
  }, [seasonNumber, initialPreviewId]);

  const selectedCandidate =
    candidates.find((c) => c.id === activePreviewId) || candidates[0];

  const handleConfirmSelection = (candidate: SeasonNewGirlCandidate) => {
    if (confirmedRef.current) return;
    confirmedRef.current = true;
    audioEngine.stopSpeech();
    audioEngine.playSfx('voting_chime', 1.0);
    audioEngine.playSfx('door_open', 1.0);
    onSelectGirl(candidate);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="relative w-full max-w-6xl bg-gradient-to-b from-[#190d2e] via-[#100720] to-[#0a0414] border-2 border-[#ec4899]/40 rounded-3xl shadow-[0_0_60px_rgba(236,72,153,0.3)] text-white overflow-hidden my-auto max-h-[94dvh] flex flex-col">
        {/* Ambient Top Glow Accents (Subtle warm rose only - zero purple blur over characters) */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-28 bg-[#ec4899]/12 blur-3xl pointer-events-none rounded-full" />

        {/* Modal Header */}
        <div className="relative p-5 sm:p-6 border-b border-white/10 flex items-start justify-between gap-4 bg-white/5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-[#ec4899] to-[#db2777] text-white text-xs font-black tracking-wider uppercase mb-2 shadow-lg">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              Season {seasonNumber} Cast Shakeup · Pick 1 of 4 New Girls
            </div>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-black tracking-tight text-white flex items-center gap-2">
              Who Enters The Mansion? <DoorOpen className="w-6 h-6 text-[#f472b6]" />
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl leading-relaxed">
              Every season begins with fresh blood in the house. Pick <span className="text-[#f472b6] font-bold">ONE</span> of the 4 new girls below for <span className="text-white font-semibold">Season {seasonNumber} ("{displayTitle}")</span> — she will immediately walk into the mansion and introduce herself to the house!
            </p>
          </div>

          {!isMandatory && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content Area */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
          {/* 4 Candidates Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {candidates.map((cand, idx) => {
              const isSelected = cand.id === activePreviewId;
              const rival = CAST_ROSTER[cand.dramaticImpact.targetRivalId];
              const ally = CAST_ROSTER[cand.dramaticImpact.targetAllyId];
              const slotLabels = [
                'Option A · The Disruptor',
                'Option B · The Strategist',
                'Option C · The Bombshell',
                'Option D · The Wildcard',
              ];

              return (
                <div
                  key={cand.id}
                  onClick={() => setActivePreviewId(cand.id)}
                  className={`group relative rounded-2xl p-4 sm:p-5 transition-all duration-300 cursor-pointer border flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#221332] border-[#ec4899] shadow-[0_0_25px_rgba(236,72,153,0.3)] scale-[1.01]'
                      : 'bg-white/5 hover:bg-white/10 border-white/10 hover:border-white/25'
                  }`}
                >
                  {/* Option Badge */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 bg-black/40 px-2.5 py-0.5 rounded-full border border-white/10">
                      {slotLabels[idx] || `Candidate ${idx + 1}`}
                    </span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#f472b6] bg-[#ec4899]/20 px-2 py-0.5 rounded-full border border-[#ec4899]/40">
                        <Crown className="w-3 h-3" /> Selected
                      </span>
                    )}
                  </div>

                  {/* Character Avatar & Identity */}
                  <div className="flex items-center gap-3.5 mb-3.5">
                    <div className="relative w-16 h-16 sm:w-18 sm:h-18 rounded-2xl overflow-hidden border-2 border-white/30 flex-shrink-0 shadow-md bg-black">
                      <CastPortraitImg
                        characterId={cand.id}
                        alt={cand.name}
                        seasonNumber={seasonNumber}
                        fallbackSrc={getEffectivePortrait(
                          cand.id,
                          cand.portraitUrl,
                          cand.name,
                          cand.baseRigId
                        )}
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg font-display font-black text-white truncate group-hover:text-[#f472b6] transition-colors">
                        {cand.name}
                      </h3>
                      <p className="text-xs font-semibold text-[#f472b6] truncate">{cand.moniker}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        Age {cand.age} · {cand.hometown}
                      </p>
                    </div>
                  </div>

                  {/* Archetype & Style Badges */}
                  <div className="space-y-2 mb-3.5 text-xs">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-[11px] text-slate-200 font-medium capitalize">
                        {cand.personalityId.replace('the_', '').replace('_', ' ')}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white/15 border border-white/20 text-[11px] text-slate-100 font-medium">
                        {cand.outfitStyleLabel.split('&')[0].trim()}
                      </span>
                    </div>
                    <p className="text-[12px] text-slate-300 line-clamp-2 italic leading-relaxed">
                      "{cand.attitudeSummary}"
                    </p>
                  </div>

                  {/* Scandal / Secret Warning */}
                  <div className="rounded-xl p-2.5 bg-black/40 border border-rose-500/30 text-[11px] text-rose-200 mb-3.5 flex items-start gap-2">
                    <Flame className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-rose-300 uppercase tracking-wide">House Threat: </span>
                      <span>{cand.secret}</span>
                    </div>
                  </div>

                  {/* Dramatic Target Summary */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-white/5 rounded-xl p-2.5 border border-white/10 mb-4">
                    <div className="flex items-center gap-1.5 text-rose-300">
                      <Swords className="w-3.5 h-3.5 flex-shrink-0 text-rose-400" />
                      <span className="truncate">Rival: <strong className="text-white">{rival?.name || 'Veterans'}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5 text-emerald-300">
                      <Heart className="w-3.5 h-3.5 flex-shrink-0 text-emerald-400" />
                      <span className="truncate">Ally: <strong className="text-white">{ally?.name || 'New Girls'}</strong></span>
                    </div>
                  </div>

                  {/* Silent Entrance Quote Preview & Selection Action */}
                  <div className="space-y-2">
                    <div className="w-full py-1.5 px-3 rounded-xl bg-black/40 border border-white/10 text-[11px] text-slate-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#f472b6] shrink-0" />
                      <span className="truncate italic">"{cand.catchphrase}"</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleConfirmSelection(cand);
                      }}
                      className={`w-full py-2.5 px-4 rounded-xl font-display font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#ec4899] to-[#8b5cf6] text-white hover:opacity-95 shadow-[#ec4899]/30'
                          : 'bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white'
                      }`}
                    >
                      <DoorOpen className="w-4 h-4" />
                      Choose {cand.name} to Enter
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Deep Profile Spotlight on Currently Highlighted Candidate */}
          {selectedCandidate && (
            <div className="rounded-2xl p-4 sm:p-5 bg-black/40 border border-white/15 backdrop-blur-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#f472b6]">
                    Spotlight Dossier
                  </span>
                  <h4 className="text-base font-bold text-white flex items-center gap-2">
                    {selectedCandidate.name} ({selectedCandidate.moniker}) · {selectedCandidate.hometown}
                  </h4>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span>Drama Bonus: <strong className="text-rose-400">+{selectedCandidate.dramaticImpact.houseDramaBonus}</strong></span>
                  <span>Popularity: <strong className="text-[#f472b6]">+{selectedCandidate.dramaticImpact.popularityBonus}</strong></span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs text-slate-300">
                <div>
                  <span className="text-slate-400 font-bold block mb-0.5">Background & Roots:</span>
                  <p className="leading-relaxed">{selectedCandidate.personalHistory}</p>
                  <p className="mt-1 text-slate-300">
                    <span className="text-slate-400 font-bold">Languages:</span>{' '}
                    <span
                      className={
                        selectedCandidate.name === 'Coco_Paris'
                          ? 'text-[#f472b6] font-semibold'
                          : ''
                      }
                    >
                      {selectedCandidate.name === 'Coco_Paris'
                        ? 'Bilingual: English and French'
                        : 'English'}
                    </span>
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block mb-0.5">Mansion Motivation:</span>
                  <p className="leading-relaxed">{selectedCandidate.motivation}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block mb-0.5">Signature Walk-In Entrance:</span>
                  <p className="leading-relaxed italic text-slate-200">"{selectedCandidate.entranceStyle}"</p>
                </div>
              </div>

              {/* Storyline Arc Preview */}
              <div className="p-3 rounded-xl bg-slate-900/60 border border-white/10 text-xs text-slate-200 flex items-start gap-2">
                <Zap className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-amber-300">Season {seasonNumber} Storyline Arc: </span>
                  <span>{selectedCandidate.storylineArc}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer / Legal Notice */}
        <div className="p-4 sm:p-5 border-t border-white/10 bg-black/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <p className="text-[11px] text-slate-400">
            <span className="font-bold text-slate-300">Continuity Guarantee:</span> The girl you choose becomes an active housemate across all 12 episodes of Season {seasonNumber}. Her relationships and consequences carry forward into future seasons!
          </p>

          <button
            type="button"
            onClick={() => handleConfirmSelection(selectedCandidate)}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#ec4899] to-[#8b5cf6] text-white font-display font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#ec4899]/30 hover:brightness-110 active:scale-95 transition-all whitespace-nowrap"
          >
            <DoorOpen className="w-4 h-4" />
            Confirm {selectedCandidate.name} Entrance
          </button>
        </div>
      </div>
    </div>
  );
};
