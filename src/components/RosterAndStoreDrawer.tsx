import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Camera,
  Check,
  Crown,
  Feather,
  Flame,
  Heart,
  History,
  Home,
  Laugh,
  Layers,
  Lock,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  CAST_IDS,
  CAST_ROSTER,
  COMEDIANS_ROSTER,
  GENERATION_CAST_MAP,
  PERSONALITY_PROFILES,
  pickContextualCharacterLine,
  POETS_ROSTER,
  resolveSafeVoiceProfile,
  VOICE_PROFILES,
} from '../data/charactersAndVoices';
import { POET_PROFILES } from '../data/poetsCornerLibrary';
import { COMEDIAN_PROFILES } from '../data/comedyStageLibrary';
import {
  CANONICAL_GRADUATION_REASONS,
  CANONICAL_GRADUATION_SEASONS,
  CANONICAL_RETURN_SEASONS,
} from '../data/auditionsAndCastingData';
import { CameraPortraitModal } from './CameraPortraitModal';
import { CastPortraitImg } from './CastPortraitImg';
import { FamiliesDirectorySection } from './FamiliesDirectorySection';
import { FAMILY_HOUSEHOLDS } from '../data/familiesDirectoryData';
import { getEffectivePortrait } from '../services/customPortraitStorage';
import { getSeasonTheme } from '../data/seasonalWardrobes';
import { getLuxuryUpgradeOutfitForCharacter } from '../data/venuesAndStore';
import { getSeasonOutfitId, isPurchasedLuxuryOutfitId } from '../services/wardrobeEngine';
import {
  calculateEffectiveReputation,
  getReputationTier,
  MAIN_HOUSE_CHARACTERS,
  REPUTATION_TIERS,
} from '../services/reputationEngine';
import {
  getEpisodeById,
  getEpisodesBySeason,
  TOTAL_FRANCHISE_EPISODES,
} from '../data/episodes';
import { GENERATIONS_CATALOG, SEASONS_CATALOG } from '../data/franchiseCatalog';
import { audioEngine } from '../services/audioAndVoice';
import {
  Achievement,
  CharacterId,
  CharacterRelationshipState,
  ContinuityDatabase,
  EpisodeData,
  GenerationId,
  OutfitItem,
  SecretMission,
} from '../types/game';

export type HubTab =
  | 'episodes'
  | 'roster'
  | 'families'
  | 'missions'
  | 'settings';

interface RosterAndStoreDrawerProps {
  initialTab: HubTab;
  cash: number;
  activeSeason: number;
  activeEpisodeId?: number;
  completedEpisodes: number[];
  playerChoices: Record<string, 'A' | 'B' | 'C' | 'D'>;
  continuityDb: ContinuityDatabase;
  memoryLog: string[];
  relationships: Record<CharacterId, CharacterRelationshipState>;
  missions: SecretMission[];
  achievements: Achievement[];
  subtitlesEnabled: boolean;
  onSelectActiveSeason: (seasonNumber: number) => void;
  onStartEpisode: (ep: EpisodeData) => void;
  onOpenSeasonAuditions?: (seasonNumber: number) => void;
  onOpenSeasonNewGirlModal?: (seasonNumber: number) => void;
  seasonNewGirlChoices?: Record<number, CharacterId>;
  onReinstateCharacter?: (cid: CharacterId) => void;
  onClaimMission: (missionId: string) => void;
  onBuyAndEquipOutfit?: (cid: CharacterId, outfit: OutfitItem) => void;
  onEquipOutfit?: (cid: CharacterId, outfitId: string) => void;
  onToggleSubtitles: () => void;
  hasFullGame?: boolean;
  onOpenVipStore?: () => void;
  onClose: () => void;
}

export const RosterAndStoreDrawer: React.FC<RosterAndStoreDrawerProps> = ({
  initialTab,
  cash,
  activeSeason,
  activeEpisodeId,
  completedEpisodes,
  playerChoices,
  continuityDb,
  memoryLog,
  relationships,
  missions,
  achievements,
  subtitlesEnabled,
  onSelectActiveSeason,
  onStartEpisode,
  onOpenSeasonAuditions,
  onOpenSeasonNewGirlModal,
  seasonNewGirlChoices = {},
  onReinstateCharacter,
  onClaimMission,
  onBuyAndEquipOutfit,
  onEquipOutfit,
  onToggleSubtitles,
  hasFullGame = false,
  onOpenVipStore,
  onClose,
}) => {
  const [tab, setTab] = useState<HubTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
  const initialGen: GenerationId =
    activeSeason <= 7 ? 1 : activeSeason <= 14 ? 2 : activeSeason <= 20 ? 3 : 4;
  const [selectedGen, setSelectedGen] = useState<GenerationId>(initialGen);
  const [browsedSeason, setBrowsedSeason] = useState<number>(activeSeason);
  const [rosterGenFilter, setRosterGenFilter] = useState<
    'all' | GenerationId | 'custom' | 'poets' | 'comedians'
  >('all');
  const [selectedGirl, setSelectedGirl] = useState<CharacterId>('carmen');
  const [selectedPoetId, setSelectedPoetId] = useState<'ty_poet' | 'mary_poet'>('ty_poet');
  const [selectedComedianId, setSelectedComedianId] = useState<'letta_comedian' | 'dezi_comedian'>('letta_comedian');
  const [audioCfg, setAudioCfg] = useState(() => audioEngine.getSettings());
  const [cameraModalTarget, setCameraModalTarget] = useState<string | null>(null);
  const [, setPortraitRevision] = useState<number>(0);

  useEffect(() => {
    const handlePortraitUpdate = () => {
      setPortraitRevision((r) => r + 1);
    };
    window.addEventListener('bgm_portrait_updated', handlePortraitUpdate);
    return () => {
      window.removeEventListener('bgm_portrait_updated', handlePortraitUpdate);
    };
  }, []);

  const ROSTER_OWNER_KEY = 'roster_and_store_drawer';

  useEffect(() => {
    return () => {
      audioEngine.stopSpeechIfOwner(ROSTER_OWNER_KEY);
    };
  }, []);

  const handlePreviewVoice = (cid: CharacterId) => {
    const member = CAST_ROSTER[cid];
    const rel = relationships[cid];
    const vp = resolveSafeVoiceProfile(cid, rel?.voiceProfileId || member.voiceProfileId);
    const sit =
      rel?.inAlliance || (rel?.friendship ?? 50) >= 65
        ? 'meetFriend'
        : (rel?.rivalry ?? 50) >= 65
          ? 'meetRival'
          : 'walkUp';
    const sampleLine = pickContextualCharacterLine(
      cid,
      rel?.personalityId || member.personalityId,
      sit
    );
    audioEngine.speakCharacterLine({
      speakerId: cid,
      text: sampleLine,
      voiceProfile: vp,
      voiceDirection: `Spontaneous ${member.name} urban street intro`,
      ownerKey: ROSTER_OWNER_KEY,
      lineLockKey: `roster_preview_${cid}_${sampleLine}`,
    });
  };

  const handlePreviewPoetVoice = (poetId: 'ty_poet' | 'mary_poet') => {
    const poet = POETS_ROSTER[poetId];
    const vp = resolveSafeVoiceProfile(poetId, poet.voiceProfileId);
    const sampleLine =
      poetId === 'ty_poet'
        ? 'Ty from Compton, Aquarius energy—I read the room before the cameras even warm up. Keep it real when you step to my mic.'
        : 'I’m Mary, born in Costa Mesa—Pisces intuition, coastal soul. When the spotlight drops, I speak what everybody feels and nobody admits.';
    audioEngine.speakCharacterLine({
      speakerId: poetId,
      text: sampleLine,
      voiceProfile: vp,
      voiceDirection:
        poetId === 'ty_poet'
          ? 'Smooth, soulful Compton female Aquarius spoken-word intro'
          : 'Lyrical, warm Costa Mesa female Pisces spoken-word intro',
      ownerKey: ROSTER_OWNER_KEY,
      lineLockKey: `roster_poet_preview_${poetId}_${Date.now()}`,
      forceRestart: true,
    });
  };

  const handlePreviewComedianVoice = (comedianId: 'letta_comedian' | 'dezi_comedian') => {
    const comic = COMEDIANS_ROSTER[comedianId];
    const vp = resolveSafeVoiceProfile(comedianId, comic.voiceProfileId);
    const sampleLine =
      comedianId === 'letta_comedian'
        ? 'Yo, it’s Letta from Sac-Town—April baby, zero filter! On mama’s, quit playing before I roast that lifting lacefront and your man’s rented car!'
        : 'Aw, hey sweetie... it’s Dezi, South Central L.A. July Cancer! Don’t worry, I’m real sweet—just kidding, deadass I got screenshots from two seasons ago!';
    audioEngine.speakCharacterLine({
      speakerId: comedianId,
      text: sampleLine,
      voiceProfile: vp,
      voiceDirection:
        comedianId === 'letta_comedian'
          ? 'Raw, rapid-fire Sacramento NorCal April Aries/Taurus stand-up comedy intro'
          : 'Slick South Central L.A. July Cancer fake-sweet-to-petty stand-up comedy intro',
      ownerKey: ROSTER_OWNER_KEY,
      lineLockKey: `roster_comedian_preview_${comedianId}_${Date.now()}`,
      forceRestart: true,
    });
  };

  // Automatically speak an authentic in-character greeting when viewing Cast Bios + pre-load adjacent cast
  React.useEffect(() => {
    if (tab !== 'roster') {
      audioEngine.stopSpeechIfOwner(ROSTER_OWNER_KEY);
      return;
    }
    if (rosterGenFilter === 'poets' || rosterGenFilter === 'comedians') {
      return;
    }
    handlePreviewVoice(selectedGirl);
    const currIdx = CAST_IDS.indexOf(selectedGirl);
    [CAST_IDS[currIdx + 1], CAST_IDS[currIdx + 2]].forEach((adjId) => {
      if (!adjId || !CAST_ROSTER[adjId]) return;
      const adjMember = CAST_ROSTER[adjId];
      const adjRel = relationships[adjId];
      const adjVp =
        VOICE_PROFILES[adjRel?.voiceProfileId] || VOICE_PROFILES[adjMember.voiceProfileId];
      const sample = pickContextualCharacterLine(
        adjId,
        adjRel?.personalityId || adjMember.personalityId,
        'walkUp'
      );
      audioEngine.prefetchCharacterLine({
        speakerId: adjId,
        text: sample,
        voiceProfile: adjVp,
        voiceDirection: `Spontaneous ${adjMember.name} urban street intro`,
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, selectedGirl, rosterGenFilter]);

  const seasonsInSelectedGen = useMemo(
    () => SEASONS_CATALOG.filter((s) => s.generation === selectedGen),
    [selectedGen]
  );

  const selectedSeasonMeta = useMemo(
    () =>
      SEASONS_CATALOG.find((s) => s.seasonNumber === browsedSeason) ||
      SEASONS_CATALOG[0],
    [browsedSeason]
  );

  const episodesInBrowsedSeason = useMemo(
    () => getEpisodesBySeason(browsedSeason),
    [browsedSeason]
  );

  // Pre-load opening dialogue beats when browsing seasons in the Episode Hub so clicking Play starts in 0ms
  React.useEffect(() => {
    if (tab !== 'episodes') return;
    const firstEp = episodesInBrowsedSeason[0];
    if (!firstEp) return;
    firstEp.openingBeats.slice(0, 2).forEach((beat) => {
      const girl = CAST_ROSTER[beat.speakerId];
      const rel = relationships[beat.speakerId];
      const vp = VOICE_PROFILES[rel?.voiceProfileId] || VOICE_PROFILES[girl.voiceProfileId];
      audioEngine.prefetchCharacterLine({
        speakerId: beat.speakerId,
        text: beat.text,
        voiceProfile: vp,
        voiceDirection: beat.voiceDirection,
      });
    });
  }, [tab, episodesInBrowsedSeason, relationships]);

  const continueEpisode = useMemo(() => {
    const completedSet = new Set(completedEpisodes);
    const activeSeasonStartId = getEpisodesBySeason(activeSeason)[0]?.id || 1;

    if (activeEpisodeId) {
      const activeEp = getEpisodeById(activeEpisodeId);
      if (activeEp.season === activeSeason && !completedSet.has(activeEp.id)) {
        return activeEp;
      }
    }

    if (continuityDb.lastPlayedEpisodeId) {
      const lastEp = getEpisodeById(continuityDb.lastPlayedEpisodeId);
      if (lastEp.season >= activeSeason && !completedSet.has(lastEp.id)) {
        return lastEp;
      }
    }

    for (let id = activeSeasonStartId; id <= TOTAL_FRANCHISE_EPISODES; id++) {
      if (!completedSet.has(id)) {
        return getEpisodeById(id);
      }
    }

    return getEpisodeById(
      activeEpisodeId || continuityDb.lastPlayedEpisodeId || activeSeasonStartId
    );
  }, [activeEpisodeId, activeSeason, completedEpisodes, continuityDb.lastPlayedEpisodeId]);

  const isSeasonUnlocked = (seasonNum: number) => Boolean(seasonNum <= 2 || hasFullGame);

  const isEpisodeUnlocked = (ep: EpisodeData) =>
    Boolean(ep.season <= 2 || ep.id <= 24 || hasFullGame);

  const playableCastIds = useMemo(
    () => CAST_IDS.filter((cid) => cid !== 'narrator' && Boolean(CAST_ROSTER[cid])),
    []
  );

  const getCastHomeStatus = (cid: CharacterId) => {
    const rel = relationships[cid];
    const gradSeason = rel?.leftSeason ?? CANONICAL_GRADUATION_SEASONS[cid];
    const returnSeasons = CANONICAL_RETURN_SEASONS[cid];
    const returned =
      rel?.returned === true ||
      Boolean(returnSeasons?.includes(activeSeason) && rel?.homeStatus !== 'eliminated');
    const isEliminated = rel?.eliminated === true && !rel?.returned;
    const isWentHome =
      !isEliminated &&
      !returned &&
      (rel?.homeStatus === 'went_home' ||
        (gradSeason !== undefined && activeSeason > gradSeason));
    const leftReason =
      rel?.leftReason ||
      (gradSeason !== undefined ? CANONICAL_GRADUATION_REASONS[cid] : undefined);
    return {
      isEliminated,
      isWentHome,
      returned,
      gradSeason,
      leftReason,
      visitReason: rel?.visitReason,
    };
  };

  const filteredRosterIds = useMemo(() => {
    let base: CharacterId[];
    if (rosterGenFilter === 'all' || rosterGenFilter === 'poets' || rosterGenFilter === 'comedians')
      base = playableCastIds;
    else if (rosterGenFilter === 'custom') {
      const customOrChallengers = playableCastIds.filter(
        (cid) =>
          CAST_ROSTER[cid]?.isCustomCreated || CAST_ROSTER[cid]?.isAuditionChallenger
      );
      base = customOrChallengers.length > 0 ? customOrChallengers : playableCastIds;
    } else {
      base = (GENERATION_CAST_MAP[rosterGenFilter] || playableCastIds).filter(
        (cid) => cid !== 'narrator' && Boolean(CAST_ROSTER[cid])
      );
    }

    // Hide voted-out eliminated girls unless reinstated, while keeping Went Home (Not Eliminated) alumni visible with status badges.
    return base.filter((cid) => {
      const isElim = relationships[cid]?.eliminated === true;
      if (!isElim) return true;
      if (relationships[cid]?.returned === true) return true;
      return false;
    });
  }, [rosterGenFilter, relationships, playableCastIds]);

  useEffect(() => {
    if (filteredRosterIds.length > 0 && !filteredRosterIds.includes(selectedGirl)) {
      setSelectedGirl(filteredRosterIds[0]);
    }
  }, [filteredRosterIds, selectedGirl]);

  const fanFavoriteLeaderboard = useMemo(() => {
    return [...playableCastIds]
      .filter((cid) => {
        const isElim = relationships[cid]?.eliminated === true;
        if (!isElim) return true;
        return relationships[cid]?.returned === true;
      })
      .sort((a, b) => {
        const scoreB =
          (continuityDb.fanFavoriteScores?.[b] ?? 50) +
          Math.round((relationships[b]?.friendship ?? 50) * 0.35);
        const scoreA =
          (continuityDb.fanFavoriteScores?.[a] ?? 50) +
          Math.round((relationships[a]?.friendship ?? 50) * 0.35);
        return scoreB - scoreA;
      });
  }, [continuityDb.fanFavoriteScores, relationships, playableCastIds]);

  return (
    <div className="fixed inset-0 z-50 bg-[#09070d]/92 flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl h-[92dvh] bg-[#110d19] border border-white/15 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Top Navigation Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#0c0913]">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'episodes', label: '25 Seasons · 300 Eps', icon: Layers },
                { id: 'roster', label: `Active Roster (${filteredRosterIds.length})`, icon: Users },
                { id: 'families', label: `Families (${FAMILY_HOUSEHOLDS.length})`, icon: Home },
                { id: 'missions', label: 'Continuity & Rankings', icon: Award },
                { id: 'settings', label: 'Audio Settings', icon: Settings },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    tab === item.id
                      ? 'bg-[#ec4899] text-white'
                      : 'bg-[#1b1429] text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                onClose();
              }}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#1b1429] border border-white/10 text-slate-300 hover:bg-rose-600 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* TAB 1: 4 GENERATIONS · 25 SEASONS · 300 PLAYABLE EPISODES */}
          {tab === 'episodes' && (
            <div className="space-y-6">
              {/* Continue Playing & Franchise Progress Hero */}
              <div className="bg-gradient-to-r from-[#1d112d] via-[#171026] to-[#121629] border border-[#ec4899]/40 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num font-bold">
                    <span className="text-[#f472b6] uppercase tracking-wider">
                      BADDIES TO BOARDROOMS FRANCHISE ARCHIVE
                    </span>
                    <span className="text-white/30">·</span>
                    <span className="text-emerald-400">
                      {completedEpisodes.length} / {TOTAL_FRANCHISE_EPISODES} EPISODES WATCHED
                    </span>
                    <span className="text-white/30">·</span>
                    <span className="text-amber-300">
                      {
                        SEASONS_CATALOG.filter((s) =>
                          getEpisodesBySeason(s.seasonNumber).every((e) =>
                            completedEpisodes.includes(e.id)
                          )
                        ).length
                      }{' '}
                      / {SEASONS_CATALOG.length} SEASONS WATCHED
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-2xl font-extrabold text-white">
                    Next Up: {continueEpisode.code} — “{continueEpisode.title}”
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                    Season {continueEpisode.season} · Generation {continueEpisode.generation} ·{' '}
                    {continueEpisode.settingLabel}. Every episode features 3 high-stakes interactive choices that carry across all 25 seasons.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectActiveSeason(continueEpisode.season);
                      onStartEpisode(continueEpisode);
                    }}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg"
                  >
                    <Play className="w-4 h-4" />
                    <span>Continue Playing ({continueEpisode.code})</span>
                  </button>
                </div>
              </div>

              {/* 4 Generation Selector Cards */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Step 1 · Select Franchise Era (4 Generations)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {GENERATIONS_CATALOG.map((gen) => {
                    const isSelected = selectedGen === gen.id;
                    const genTotalEps =
                      SEASONS_CATALOG.filter((s) => s.generation === gen.id).length * 12;
                    const genCompletedCount = completedEpisodes.filter((id) => {
                      const ep = getEpisodeById(id);
                      return ep.generation === gen.id;
                    }).length;

                    return (
                      <button
                        key={gen.id}
                        type="button"
                        onClick={() => {
                          setSelectedGen(gen.id);
                          if (
                            browsedSeason < gen.seasonStart ||
                            browsedSeason > gen.seasonEnd
                          ) {
                            setBrowsedSeason(gen.seasonStart);
                          }
                        }}
                        className={`text-left rounded-2xl overflow-hidden border transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#ec4899] ring-1 ring-[#ec4899] bg-[#1e1430]'
                            : 'border-white/10 bg-[#150f21] hover:border-white/25'
                        }`}
                      >
                        <div className="relative h-24 w-full overflow-hidden">
                          <img
                            src={gen.bannerUrl}
                            alt={gen.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#150f21] via-[#150f21]/55 to-transparent" />
                          <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono-num font-extrabold text-[#f472b6]">
                              {gen.eraSubtitle}
                            </span>
                            <span className="text-[11px] font-mono-num font-bold text-emerald-300 bg-[#09070d]/85 px-2 py-0.5 rounded">
                              {genCompletedCount >= genTotalEps
                                ? '✓ ERA WATCHED'
                                : `${genCompletedCount}/${genTotalEps} Watched`}
                            </span>
                          </div>
                        </div>
                        <div className="p-3.5 space-y-1.5">
                          <div className="text-sm font-extrabold text-white">
                            {gen.title}
                          </div>
                          <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                            {gen.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Seasons Selector Grid for the Active Generation */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Step 2 · Choose Season (Seasons{' '}
                    {seasonsInSelectedGen[0]?.seasonNumber}–
                    {seasonsInSelectedGen[seasonsInSelectedGen.length - 1]?.seasonNumber})
                  </div>
                  <div className="text-xs text-slate-400 font-mono-num">
                    Live Feed Currently Playing:{' '}
                    <strong className="text-emerald-400">Season {activeSeason}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {seasonsInSelectedGen.map((sMeta) => {
                    const isCurr = browsedSeason === sMeta.seasonNumber;
                    const isLiveSeason = activeSeason === sMeta.seasonNumber;
                    const seasonEps = getEpisodesBySeason(sMeta.seasonNumber);
                    const doneInSeason = seasonEps.filter((e) =>
                      completedEpisodes.includes(e.id)
                    ).length;
                    const isSeasonFullyWatched = doneInSeason >= 12;
                    const unlocked = isSeasonUnlocked(sMeta.seasonNumber);

                    return (
                      <button
                        key={sMeta.seasonNumber}
                        type="button"
                        onClick={() => setBrowsedSeason(sMeta.seasonNumber)}
                        className={`text-left p-3 rounded-xl border transition-all flex flex-col justify-between gap-1.5 ${
                          isCurr
                            ? 'bg-[#251739] border-[#ec4899] shadow-md'
                            : isSeasonFullyWatched
                              ? 'bg-[#13221d] border-emerald-400/50 hover:border-emerald-400'
                              : 'bg-[#161022] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-mono-num font-extrabold text-[#f472b6]">
                            SEASON {sMeta.seasonNumber}
                          </span>
                          <span
                            className={`text-[10px] font-mono-num font-bold ${
                              isSeasonFullyWatched
                                ? 'text-emerald-400'
                                : isLiveSeason
                                  ? 'text-[#f472b6]'
                                  : 'text-slate-300'
                            }`}
                          >
                            {isSeasonFullyWatched
                              ? '✓ WATCHED'
                              : isLiveSeason
                                ? `● LIVE (${doneInSeason}/12)`
                                : doneInSeason > 0
                                  ? `${doneInSeason}/12 Watched`
                                  : unlocked
                                    ? 'OPEN'
                                    : 'OPEN'}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white line-clamp-1">
                          {sMeta.title}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {isSeasonFullyWatched
                            ? 'Season Complete · All 12 Watched'
                            : sMeta.locationTheme}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Season Header Banner */}
              <div className="bg-[#181126] border border-white/15 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num font-bold text-[#f472b6]">
                    <span>SEASON {selectedSeasonMeta.seasonNumber} · GEN {selectedSeasonMeta.generation}</span>
                    <span>·</span>
                    <span>{selectedSeasonMeta.locationTheme}</span>
                    <span>·</span>
                    {episodesInBrowsedSeason.every((e) =>
                      completedEpisodes.includes(e.id)
                    ) ? (
                      <span className="text-emerald-400">✓ SEASON WATCHED (12/12)</span>
                    ) : (
                      <span className="text-emerald-300">
                        {
                          episodesInBrowsedSeason.filter((e) =>
                            completedEpisodes.includes(e.id)
                          ).length
                        }
                        /12 EPISODES WATCHED
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-extrabold text-white">
                    Season {selectedSeasonMeta.seasonNumber}: {selectedSeasonMeta.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-3xl">
                    {selectedSeasonMeta.seasonStoryline}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#f472b6] font-semibold">
                    Cast Spotlight:{' '}
                    {selectedSeasonMeta.featuredCast
                      .map((cid) => CAST_ROSTER[cid]?.name)
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {onOpenSeasonNewGirlModal && (
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.stopSpeech();
                        onOpenSeasonNewGirlModal(selectedSeasonMeta.seasonNumber);
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-rose-600 hover:from-fuchsia-500 hover:to-rose-500 text-xs font-black text-white flex items-center gap-1.5 shadow-lg shadow-pink-500/20 border border-pink-300/40"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-pink-200" />
                      <span>
                        {seasonNewGirlChoices && seasonNewGirlChoices[selectedSeasonMeta.seasonNumber]
                          ? `New Girl: ${CAST_ROSTER[seasonNewGirlChoices[selectedSeasonMeta.seasonNumber]]?.name || 'Selected'} (Switch)`
                          : `Choose Season ${selectedSeasonMeta.seasonNumber} New Girl`}
                      </span>
                    </button>
                  )}

                  {onOpenSeasonAuditions && (
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.stopSpeech();
                        onOpenSeasonAuditions(selectedSeasonMeta.seasonNumber);
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-xs font-extrabold text-white flex items-center gap-1.5 shadow-md"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        Season {selectedSeasonMeta.seasonNumber} Auditions & Casting
                      </span>
                    </button>
                  )}

                  {activeSeason !== selectedSeasonMeta.seasonNumber && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectActiveSeason(selectedSeasonMeta.seasonNumber);
                        onStartEpisode(episodesInBrowsedSeason[0]);
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#261a3b] hover:bg-[#342350] border border-[#ec4899]/50 text-xs font-extrabold text-white flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5 text-[#f472b6]" />
                      <span>Load Season {selectedSeasonMeta.seasonNumber} in Reel Feed</span>
                    </button>
                  )}

                  {isSeasonUnlocked(selectedSeasonMeta.seasonNumber) ? (
                    <div className="text-xs font-extrabold text-emerald-300 bg-emerald-500/15 border border-emerald-400/40 px-3.5 py-2 rounded-xl flex items-center gap-1.5">
                      <Check className="w-4 h-4" />
                      <span>
                        {selectedSeasonMeta.seasonNumber <= 2
                          ? `Season ${selectedSeasonMeta.seasonNumber} Free (Ep 1–12)`
                          : `Season ${selectedSeasonMeta.seasonNumber} Unlocked`}
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.stopSpeech();
                        onOpenVipStore?.();
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-[#ec4899] to-purple-500 hover:brightness-110 text-xs font-black text-white flex items-center gap-1.5 shadow-lg shadow-[#ec4899]/25"
                    >
                      <Crown className="w-4 h-4" />
                      <span>Unlock Full Game ($9.99)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 12 Episode Cards for Selected Season */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {episodesInBrowsedSeason.map((ep) => {
                  const isPaidUnlocked = isEpisodeUnlocked(ep);
                  const isDone = completedEpisodes.includes(ep.id);
                  const isPlayingNow = activeEpisodeId === ep.id;
                  const prevChoice = playerChoices[String(ep.id)];

                  return (
                    <div
                      key={ep.id}
                      className={`rounded-2xl overflow-hidden border bg-[#171124] flex flex-col justify-between ${
                        isPlayingNow
                          ? 'border-[#ec4899] ring-1 ring-[#ec4899]'
                          : isDone
                            ? 'border-emerald-400/50'
                            : ep.isReunionEpisode
                              ? 'border-amber-400/50'
                              : ep.isEliminationEpisode
                                ? 'border-rose-500/50'
                                : isPaidUnlocked
                                  ? 'border-white/15'
                                  : 'border-white/15'
                      }`}
                    >
                      <div className="relative h-36 w-full bg-[#0c0913] overflow-hidden">
                        <img
                          src={ep.thumbnailUrl}
                          alt={ep.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#171124] via-[#171124]/40 to-transparent" />
                        <div className="absolute top-2.5 left-2.5 text-[11px] font-mono-num font-bold text-white bg-[#09070d]/90 px-2.5 py-1 rounded-lg border border-white/10">
                          {ep.code} · Ep {ep.episodeInSeason}/12
                          {isPlayingNow ? ' · ● PLAYING' : ''}
                        </div>

                        <div
                          className={`absolute top-2.5 right-2.5 text-[11px] font-extrabold px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
                            isDone
                              ? 'bg-emerald-950/95 text-emerald-300 border-emerald-400/60'
                              : isPaidUnlocked
                                ? 'bg-[#09070d]/90 text-emerald-300 border-emerald-400/40'
                                : 'bg-[#09070d]/95 text-amber-300 border-amber-400/50'
                          }`}
                        >
                          {!isPaidUnlocked && <Lock className="w-3 h-3" />}
                          <span>
                            {isDone
                              ? `✓ WATCHED${prevChoice ? ` (${prevChoice})` : ''}`
                              : isPaidUnlocked
                                ? ep.season <= 2
                                  ? 'FREE'
                                  : 'UNLOCKED'
                                : 'FULL GAME ($9.99)'}
                          </span>
                        </div>

                        {(ep.isEliminationEpisode || ep.isReunionEpisode) && (
                          <div
                            className={`absolute bottom-2 left-2.5 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded ${
                              ep.isReunionEpisode
                                ? 'bg-amber-400 text-[#120b1c]'
                                : 'bg-rose-600 text-white'
                            }`}
                          >
                            {ep.isReunionEpisode
                              ? 'Episode 12 · Uncut Reunion Finale'
                              : 'Episode 10 · Elimination Ceremony'}
                          </div>
                        )}
                      </div>

                      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <div className="text-[11px] text-[#f472b6] font-semibold truncate">
                            {ep.settingLabel} · 3 Interactive Choices
                          </div>
                          <h4 className="text-sm sm:text-base font-extrabold text-white">
                            {ep.episodeInSeason}. {ep.title}
                          </h4>
                          <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                            {ep.synopsis}
                          </p>
                          <div className="text-[11px] text-slate-400 pt-0.5 truncate">
                            Cast:{' '}
                            {ep.activeCharacters
                              .map((c) => CAST_ROSTER[c]?.name)
                              .join(', ')}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (!isPaidUnlocked && onOpenVipStore) {
                              audioEngine.stopSpeech();
                              onOpenVipStore();
                              return;
                            }
                            onStartEpisode(ep);
                          }}
                          className={`w-full min-h-[42px] py-2 px-3.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
                            !isPaidUnlocked
                              ? 'bg-gradient-to-r from-amber-500/85 via-[#ec4899] to-purple-600 hover:brightness-110 text-white'
                              : 'bg-[#ec4899] hover:bg-[#db2777] text-white'
                          }`}
                        >
                          {!isPaidUnlocked ? (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>Unlock Full Game ($9.99)</span>
                            </>
                          ) : isDone ? (
                            <>
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Watched · Replay {ep.code}</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              <span>
                                {isPlayingNow ? `Playing ${ep.code} Now` : `Play ${ep.code} Now`}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: 15-CHARACTER MULTI-GENERATION ADULT CAST DATABASE */}
          {tab === 'roster' && (
            <div className="space-y-4">
              {/* Generation Filter Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#161022] border border-white/10 rounded-2xl p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `All Cast (${playableCastIds.length})` },
                      { id: 1, label: 'Gen 1 · Builders (S1–7)' },
                      { id: 2, label: 'Gen 2 · Inheritors (S8–14)' },
                      { id: 3, label: 'Gen 3 · Future Architects (S15–20)' },
                      { id: 4, label: 'Gen 4 · Next Chapter (S21–25)' },
                      { id: 'custom', label: 'Auditions & Custom Girls' },
                      { id: 'poets', label: "Poet's Corner (Ty & Mary)" },
                      { id: 'comedians', label: 'Comedy Stage (Letta & Dezi)' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={String(f.id)}
                      type="button"
                      onClick={() => {
                        setRosterGenFilter(f.id);
                        if (f.id === 'poets' || f.id === 'comedians') {
                          return;
                        }
                        const list =
                          f.id === 'all'
                            ? playableCastIds
                            : f.id === 'custom'
                              ? playableCastIds.filter(
                                  (cid) =>
                                    CAST_ROSTER[cid]?.isCustomCreated ||
                                    CAST_ROSTER[cid]?.isAuditionChallenger
                                )
                              : (GENERATION_CAST_MAP[f.id] || []).filter((cid) => cid !== 'narrator');
                        if (list.length > 0 && !list.includes(selectedGirl)) {
                          setSelectedGirl(list[0]);
                        }
                      }}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                        rosterGenFilter === f.id
                          ? f.id === 'poets'
                            ? 'bg-amber-500 text-[#120904]'
                            : f.id === 'comedians'
                              ? 'bg-orange-500 text-[#120904]'
                              : 'bg-[#ec4899] text-white'
                          : 'bg-[#0e0a16] text-slate-300 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCameraModalTarget('player')}
                    className="min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#ec4899] to-[#8b5cf6] hover:brightness-110 text-white flex items-center gap-1.5 shadow-md transition-all"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Take Player Photo (Camera)</span>
                  </button>
                  <span className="text-[11px] text-slate-400 hidden xl:inline">
                    Gen 1–4 Franchise Cast · 11-Metric Relationship Engine
                  </span>
                </div>
              </div>

              {rosterGenFilter === 'poets' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Poet Selector Column */}
                  <div className="lg:col-span-4 space-y-2.5">
                    {(['ty_poet', 'mary_poet'] as const).map((poetId) => {
                      const poetMember = POETS_ROSTER[poetId];
                      const poetSpec = POET_PROFILES[poetId];
                      const active = selectedPoetId === poetId;
                      return (
                        <button
                          key={poetId}
                          type="button"
                          onClick={() => setSelectedPoetId(poetId)}
                          className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center gap-3 ${
                            active
                              ? 'bg-[#211734] border-amber-400'
                              : 'bg-[#161022] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <CastPortraitImg
                            characterId={poetId}
                            alt={poetMember.name}
                            seasonNumber={activeSeason}
                            fallbackSrc={poetMember.portraitUrl}
                            className="w-14 h-18 rounded-xl object-cover object-top shrink-0 border border-amber-400/40"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-white truncate">
                                {poetMember.name} · {poetSpec.gender}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 shrink-0">
                                {poetSpec.zodiac}
                              </span>
                            </div>
                            <div className="text-xs text-amber-300 truncate">
                              {poetSpec.moniker}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              Born in {poetSpec.hometown}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Poet Full Bio Card */}
                  <div className="lg:col-span-8 bg-[#171124] border border-amber-400/25 rounded-2xl p-5 sm:p-6 space-y-5">
                    {(() => {
                      const poetMember = POETS_ROSTER[selectedPoetId];
                      const poetSpec = POET_PROFILES[selectedPoetId];
                      const isTy = selectedPoetId === 'ty_poet';
                      const vp = resolveSafeVoiceProfile(selectedPoetId, poetMember.voiceProfileId);
                      return (
                        <div className="flex flex-col sm:flex-row gap-5 items-start">
                          <div className="space-y-2 shrink-0">
                            <CastPortraitImg
                              characterId={selectedPoetId}
                              alt={poetMember.name}
                              seasonNumber={activeSeason}
                              fallbackSrc={poetMember.portraitUrl}
                              className="w-36 h-48 rounded-2xl object-cover object-top border-2 border-amber-400 shadow-lg"
                            />
                            <button
                              type="button"
                              onClick={() => handlePreviewPoetVoice(selectedPoetId)}
                              className="w-36 min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#120904] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Preview Voice</span>
                            </button>
                          </div>

                          <div className="space-y-3 flex-1 min-w-0">
                            <div>
                              <div className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                                <Feather className="w-3.5 h-3.5" />
                                <span>
                                  {poetSpec.archetypeLabel} · {poetSpec.moniker}
                                </span>
                              </div>
                              <h3 className="text-2xl font-extrabold text-white mt-0.5">
                                {poetMember.name}{' '}
                                <span className="text-sm font-normal text-slate-400">
                                  {poetMember.handle}
                                </span>
                              </h3>
                              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                <span className="text-[11px] font-bold bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-lg text-white">
                                  {poetSpec.gender} ({poetSpec.pronouns})
                                </span>
                                <span
                                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${
                                    isTy
                                      ? 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                                      : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                                  }`}
                                >
                                  Zodiac: {poetSpec.zodiac}
                                </span>
                                <span className="text-[11px] font-bold bg-amber-500/15 border border-amber-400/35 px-2.5 py-0.5 rounded-lg text-amber-200">
                                  Hometown: {poetSpec.hometown}
                                </span>
                              </div>
                            </div>

                            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                              {poetMember.bio}
                            </p>

                            <div className="text-xs text-slate-300 space-y-1.5">
                              <p>
                                <strong className="text-white">Poetic Style:</strong>{' '}
                                {poetSpec.styleDescription}
                              </p>
                              <p>
                                <strong className="text-white">Fashion Identity:</strong>{' '}
                                {poetSpec.fashionIdentity}{' '}
                                <span className="text-amber-300 font-semibold">
                                  (Season {activeSeason} Theme: {getSeasonTheme(activeSeason).themeName})
                                </span>
                              </p>
                              <p>
                                <strong className="text-white">Stage Presence:</strong>{' '}
                                {poetSpec.performanceStyle}
                              </p>
                              <p>
                                <strong className="text-white">Voice Profile:</strong>{' '}
                                {vp.label} ({vp.sex === 'female' ? 'Female Spoken Word' : vp.sex})
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              ) : rosterGenFilter === 'comedians' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Comedian Selector Column */}
                  <div className="lg:col-span-4 space-y-2.5">
                    {(['letta_comedian', 'dezi_comedian'] as const).map((comedianId) => {
                      const comicMember = COMEDIANS_ROSTER[comedianId];
                      const comicSpec = COMEDIAN_PROFILES[comedianId];
                      const active = selectedComedianId === comedianId;
                      return (
                        <button
                          key={comedianId}
                          type="button"
                          onClick={() => setSelectedComedianId(comedianId)}
                          className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center gap-3 ${
                            active
                              ? 'bg-[#211734] border-orange-400'
                              : 'bg-[#161022] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <CastPortraitImg
                            characterId={comedianId}
                            alt={comicMember.name}
                            seasonNumber={activeSeason}
                            fallbackSrc={comicMember.portraitUrl}
                            className="w-14 h-18 rounded-xl object-cover object-top shrink-0 border border-orange-400/40"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-white truncate">
                                {comicMember.name}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-200 shrink-0">
                                {comicSpec.zodiac}
                              </span>
                            </div>
                            <div className="text-xs text-amber-300 truncate">
                              {comicSpec.regionTag}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {comicSpec.birthday} · {comicSpec.hometown}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Comedian Full Bio Card */}
                  <div className="lg:col-span-8 bg-[#171124] border border-orange-400/25 rounded-2xl p-5 sm:p-6 space-y-5">
                    {(() => {
                      const comicMember = COMEDIANS_ROSTER[selectedComedianId];
                      const comicSpec = COMEDIAN_PROFILES[selectedComedianId];
                      const isLetta = selectedComedianId === 'letta_comedian';
                      const vp = resolveSafeVoiceProfile(selectedComedianId, comicMember.voiceProfileId);
                      return (
                        <div className="flex flex-col sm:flex-row gap-5 items-start">
                          <div className="space-y-2 shrink-0">
                            <CastPortraitImg
                              characterId={selectedComedianId}
                              alt={comicMember.name}
                              seasonNumber={activeSeason}
                              fallbackSrc={comicMember.portraitUrl}
                              className="w-36 h-48 rounded-2xl object-cover object-top border-2 border-orange-400 shadow-lg"
                            />
                            <button
                              type="button"
                              onClick={() => handlePreviewComedianVoice(selectedComedianId)}
                              className="w-36 min-h-[36px] px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-[#120904] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Preview Voice</span>
                            </button>
                          </div>

                          <div className="space-y-3 flex-1 min-w-0">
                            <div>
                              <div className="text-xs font-bold uppercase tracking-wider text-orange-300 flex items-center gap-1.5">
                                <Laugh className="w-3.5 h-3.5" />
                                <span>
                                  {comicSpec.archetypeLabel} · {comicSpec.regionTag}
                                </span>
                              </div>
                              <h3 className="text-2xl font-extrabold text-white mt-0.5">
                                {comicMember.name}{' '}
                                <span className="text-sm font-normal text-slate-400">
                                  {comicMember.handle}
                                </span>
                              </h3>
                              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                <span
                                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${
                                    isLetta
                                      ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                                      : 'bg-orange-500/20 border-orange-400/40 text-orange-200'
                                  }`}
                                >
                                  Birthday: {comicSpec.birthday} — {comicSpec.zodiac}
                                </span>
                                <span className="text-[11px] font-bold bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-lg text-white">
                                  Hometown: {comicSpec.hometown}
                                </span>
                                <span className="text-[11px] font-bold bg-rose-500/15 border border-rose-400/35 px-2.5 py-0.5 rounded-lg text-rose-200">
                                  {comicSpec.regionTag}
                                </span>
                              </div>
                            </div>

                            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                              {comicMember.bio}
                            </p>

                            <div className="text-xs text-slate-300 space-y-1.5">
                              <p>
                                <strong className="text-white">Comedy Style:</strong>{' '}
                                {comicSpec.comedyStyle}
                              </p>
                              <p>
                                <strong className="text-white">NorCal vs. SoCal Chemistry:</strong>{' '}
                                {comicSpec.dynamicWithPartner}
                              </p>
                              <p>
                                <strong className="text-white">Signature Lines:</strong> “
                                {comicSpec.signatureCatchphrases[0]}” · “{comicSpec.signatureCatchphrases[1]}”
                              </p>
                              <p>
                                <strong className="text-white">Voice Profile:</strong>{' '}
                                {vp.label}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Cast Selector Column */}
                <div className="lg:col-span-4 space-y-2 max-h-[68dvh] overflow-y-auto pr-1">
                  {filteredRosterIds.map((cid) => {
                    const member = CAST_ROSTER[cid];
                    const rel = relationships[cid];
                    const active = selectedGirl === cid;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => setSelectedGirl(cid)}
                        className={`w-full text-left p-2.5 rounded-2xl border transition-all flex items-center gap-3 ${
                          active
                            ? 'bg-[#211734] border-[#ec4899]'
                            : 'bg-[#161022] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <CastPortraitImg
                          characterId={cid}
                          alt={member.name}
                          seasonNumber={activeSeason}
                          equippedOutfitId={rel?.activeOutfitId}
                          fallbackSrc={getEffectivePortrait(cid, member.portraitUrl)}
                          className={`w-13 h-16 rounded-xl object-cover object-top shrink-0 border ${
                            rel?.eliminated ? 'border-rose-500/60' : 'border-white/10'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-white truncate">
                              {member.name}, {member.age}
                            </span>
                            <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-white/10 text-slate-200 shrink-0">
                              {member.role === 'husband'
                                ? 'Husband · 18+'
                                : member.role === 'youth'
                                  ? `Youth Fellow · Gen ${member.generation}`
                                  : member.isCustomCreated
                                    ? 'Custom 18+'
                                    : member.isAuditionChallenger
                                      ? 'Audition'
                                      : `Gen ${member.generation} · S${member.debutSeason}`}
                            </span>
                          </div>
                          <div className="text-xs text-[#f472b6] truncate">
                            {member.moniker} · {member.hometown}
                          </div>
                          {(() => {
                            const status = getCastHomeStatus(cid);
                            if (status.isEliminated) {
                              return (
                                <div className="text-[11px] text-rose-300 truncate">
                                  Eliminated (Voted Out) · Audition Ready
                                </div>
                              );
                            }
                            if (status.isWentHome) {
                              return (
                                <div className="text-[11px] text-amber-300 truncate font-semibold">
                                  Went Home S{status.gradSeason || '?'} · Not Eliminated (Guest Visits)
                                </div>
                              );
                            }
                            if (status.returned && status.gradSeason) {
                              return (
                                <div className="text-[11px] text-emerald-300 truncate font-semibold">
                                  Returned to Mansion · Loyalty {rel?.friendship ?? 50}
                                </div>
                              );
                            }
                            return (
                              <div className="text-[11px] text-slate-400 truncate">
                                {rel?.inAlliance
                                  ? `Locked Ally · Loyalty ${rel.friendship}`
                                  : `Loyalty ${rel?.friendship ?? 50} · Rivalry ${rel?.rivalry ?? 50}`}
                              </div>
                            );
                          })()}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Character Full Part 4 Dossier */}
                <div className="lg:col-span-8 bg-[#171124] border border-white/10 rounded-2xl p-5 sm:p-6 space-y-5">
                  {(() => {
                    const girl = CAST_ROSTER[selectedGirl] || CAST_ROSTER.carmen;
                    const rel =
                      relationships[selectedGirl] || relationships.carmen;
                    const pers =
                      PERSONALITY_PROFILES[rel?.personalityId || girl.personalityId] ||
                      PERSONALITY_PROFILES.the_boss;
                    const vp = resolveSafeVoiceProfile(
                      selectedGirl,
                      rel?.voiceProfileId || girl.voiceProfileId
                    );

                    return (
                      <>
                        <div className="flex flex-col sm:flex-row gap-5 items-start">
                          <div className="space-y-2 shrink-0">
                            <CastPortraitImg
                              characterId={selectedGirl}
                              alt={girl.name}
                              seasonNumber={activeSeason}
                              equippedOutfitId={rel?.activeOutfitId}
                              fallbackSrc={getEffectivePortrait(selectedGirl, girl.portraitUrl)}
                              className="w-36 h-48 rounded-2xl object-cover object-top border-2 border-[#ec4899] shadow-lg"
                            />
                            <button
                              type="button"
                              onClick={() => setCameraModalTarget(selectedGirl)}
                              className="w-36 min-h-[36px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#ec4899] to-[#8b5cf6] hover:brightness-110 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-[#ec4899]/25 transition-all"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>Edit Portrait</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePreviewVoice(selectedGirl)}
                              className="w-36 min-h-[36px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-1.5 border border-white/10 transition-colors"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Preview Voice</span>
                            </button>
                            {(rel?.eliminated || getCastHomeStatus(selectedGirl).isWentHome) && onReinstateCharacter && (
                              <button
                                type="button"
                                onClick={() => onReinstateCharacter(selectedGirl)}
                                className="w-36 min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold flex items-center justify-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>
                                  {getCastHomeStatus(selectedGirl).isWentHome ? 'Invite Back In' : 'Bring Back In'}
                                </span>
                              </button>
                            )}
                          </div>

                          <div className="space-y-2.5 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="text-xs font-semibold text-[#f472b6]">
                                  {girl.moniker} · Age {girl.age} · {girl.hometown}
                                </div>
                                <h3 className="text-2xl font-extrabold text-white">
                                  {girl.name}{' '}
                                  <span className="text-sm font-normal text-slate-400">
                                    {girl.handle}
                                  </span>
                                </h3>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {(() => {
                                  const status = getCastHomeStatus(selectedGirl);
                                  if (girl.role === 'husband') {
                                    return (
                                      <span className="text-[11px] font-bold bg-sky-500/20 border border-sky-400/50 px-2.5 py-1 rounded-xl text-sky-200">
                                        Mansion Husband · 18+
                                      </span>
                                    );
                                  }
                                  if (status.isEliminated) {
                                    return (
                                      <span className="text-[11px] font-bold bg-rose-500/20 border border-rose-400/50 px-2.5 py-1 rounded-xl text-rose-200">
                                        Eliminated (Voted Out)
                                      </span>
                                    );
                                  }
                                  if (status.isWentHome) {
                                    return (
                                      <span className="text-[11px] font-bold bg-amber-500/20 border border-amber-400/50 px-2.5 py-1 rounded-xl text-amber-200">
                                        Went Home S{status.gradSeason || '?'} · Not Eliminated
                                      </span>
                                    );
                                  }
                                  if (status.returned && status.gradSeason) {
                                    return (
                                      <span className="text-[11px] font-bold bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-1 rounded-xl text-emerald-200">
                                        Returned to House
                                      </span>
                                    );
                                  }
                                  return (
                                    <span className="text-[11px] font-bold bg-emerald-500/15 border border-emerald-400/35 px-2.5 py-1 rounded-xl text-emerald-300">
                                      Active House Cast
                                    </span>
                                  );
                                })()}
                                <span className="text-xs font-mono-num font-bold bg-[#110c1b] border border-white/15 px-3 py-1 rounded-xl text-amber-300">
                                  Gen {girl.generation} · Debut S{girl.debutSeason}
                                </span>
                              </div>
                            </div>

                            {(() => {
                              const status = getCastHomeStatus(selectedGirl);
                              if (!status.isWentHome && !(status.returned && status.visitReason)) return null;
                              return (
                                <div
                                  className={`rounded-xl px-3 py-2 text-xs border ${
                                    status.isWentHome
                                      ? 'bg-amber-500/10 border-amber-400/40 text-amber-100'
                                      : 'bg-emerald-500/10 border-emerald-400/40 text-emerald-100'
                                  }`}
                                >
                                  {status.isWentHome ? (
                                    <>
                                      <strong className="text-amber-300">
                                        Went Home Honorably (Season {status.gradSeason || '?'} · Not Eliminated):
                                      </strong>{' '}
                                      {status.leftReason || 'Stepped away on her own terms; only appears on special Guest Visits or if invited back.'}
                                    </>
                                  ) : (
                                    <>
                                      <strong className="text-emerald-300">House Return Status:</strong>{' '}
                                      {status.visitReason}
                                    </>
                                  )}
                                </div>
                              );
                            })()}

                            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                              {girl.bio}
                            </p>

                            <div className="text-xs text-slate-300">
                              <strong className="text-white">Personal History:</strong>{' '}
                              {girl.personalHistory}
                            </div>

                            <div className="text-xs text-slate-300">
                              <strong className="text-white">Languages:</strong>{' '}
                              <span
                                className={
                                  girl.languages?.startsWith('Bilingual:')
                                    ? 'text-[#f472b6] font-semibold'
                                    : ''
                                }
                              >
                                {girl.languages || 'English'}
                              </span>
                            </div>

                            <div className="text-xs text-slate-300">
                              <strong className="text-white">Appearance & Fashion Identity:</strong>{' '}
                              {girl.skinTone}, {girl.bodyType}, {girl.hairstyle}.{' '}
                              {girl.fashionIdentity}{' '}
                              <span className="text-[#f472b6] font-semibold">
                                (Season {activeSeason} Theme: {getSeasonTheme(activeSeason).themeName})
                              </span>
                            </div>

                            {onBuyAndEquipOutfit && onEquipOutfit && (() => {
                              const luxuryFit = getLuxuryUpgradeOutfitForCharacter(selectedGirl, girl.name);
                              const seasonFitId = getSeasonOutfitId(activeSeason, selectedGirl);
                              const ownsLuxury = Boolean(rel?.unlockedOutfits?.includes(luxuryFit.id));
                              const wearingLuxury =
                                rel?.activeOutfitId === luxuryFit.id ||
                                isPurchasedLuxuryOutfitId(rel?.activeOutfitId);
                              return (
                                <div className="rounded-xl bg-[#110c1b] border border-amber-400/35 p-3 flex flex-wrap items-center justify-between gap-2.5">
                                  <div className="min-w-0">
                                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                                      <Sparkles className="w-3 h-3" />
                                      <span>Wardrobe &amp; Designer Clothing Upgrade</span>
                                    </div>
                                    <div className="text-xs font-bold text-white truncate mt-0.5">
                                      {wearingLuxury
                                        ? `Active: ${luxuryFit.name}`
                                        : `Active: Season ${activeSeason} Auto Look`}
                                    </div>
                                    <div className="text-[11px] text-slate-400">
                                      {ownsLuxury
                                        ? 'Switch anytime between your Designer Couture and Seasonal Look.'
                                        : `Upgrade ${girl.name} to ${luxuryFit.name} (+${luxuryFit.popularityBonus} Clout).`}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    {ownsLuxury ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => onEquipOutfit(selectedGirl, luxuryFit.id)}
                                          className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold border transition-colors ${
                                            wearingLuxury
                                              ? 'bg-amber-400 text-[#140b1f] border-amber-300'
                                              : 'bg-white/10 text-amber-200 border-amber-400/40 hover:bg-amber-400/20'
                                          }`}
                                        >
                                          {wearingLuxury ? '✓ Luxury Equipped' : 'Wear Luxury'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => onEquipOutfit(selectedGirl, seasonFitId)}
                                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                                            !wearingLuxury
                                              ? 'bg-[#ec4899] text-white border-pink-400'
                                              : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
                                          }`}
                                        >
                                          S{activeSeason} Look
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => onBuyAndEquipOutfit(selectedGirl, luxuryFit)}
                                        className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 hover:brightness-110 text-[#140b1f] text-xs font-black flex items-center gap-1.5 shadow-md"
                                      >
                                        <Crown className="w-3.5 h-3.5" />
                                        <span>Unlock &amp; Wear Outfit</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })()}

                            <div className="text-xs text-slate-300">
                              <strong className="text-white">Family & Legacy Ties:</strong>{' '}
                              {girl.familyConnections || rel.familyConnectionLabel || 'Mansion Sisterhood'}
                            </div>

                            {(girl.familyPhotoUrl || girl.spouseCharacterId || girl.husbandId) && (
                              <div className="bg-[#110c1b] border border-[#ec4899]/35 rounded-2xl p-3.5 flex flex-col sm:flex-row gap-3.5 items-start">
                                {(() => {
                                  const matchedHousehold = FAMILY_HOUSEHOLDS.find((hh) =>
                                    hh.members.some((m) => m.linkedCastId === girl.id)
                                  );
                                  const memberThumbs = matchedHousehold
                                    ? matchedHousehold.members
                                        .filter((m) => Boolean(m.portraitUrl))
                                        .slice(0, 4)
                                    : [];
                                  if (memberThumbs.length === 0) return null;
                                  return (
                                    <div className="w-full sm:w-32 h-36 rounded-xl bg-[#d8dce5] border border-white/15 shrink-0 p-1 grid grid-cols-2 gap-1 overflow-hidden">
                                      {memberThumbs.map((m) => (
                                        <div
                                          key={m.slotId}
                                          className="rounded-md overflow-hidden bg-[#cfd4df] h-full"
                                        >
                                          <img
                                            src={m.portraitUrl!}
                                            alt={m.name}
                                            referrerPolicy="no-referrer"
                                            className="w-full h-full object-cover object-top"
                                          />
                                        </div>
                                      ))}
                                    </div>
                                  );
                                })()}
                                <div className="min-w-0 flex-1 space-y-1.5">
                                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#f472b6]">
                                    {girl.familyTitle || 'Verified Mansion Family & Marriage'}
                                  </div>
                                  {girl.familyMembersSummary && (
                                    <p className="text-xs text-slate-200 leading-relaxed">
                                      {girl.familyMembersSummary}
                                    </p>
                                  )}
                                  <p className="text-[10px] text-slate-400">
                                    Children shown in family portraits are non-playable background only; all playable Mansion cast and husbands are 18+ adults.
                                  </p>
                                  {(() => {
                                    const spouseId = girl.spouseCharacterId || girl.husbandId;
                                    const spouse = spouseId ? CAST_ROSTER[spouseId] : undefined;
                                    if (!spouseId || !spouse) return null;
                                    return (
                                      <button
                                        type="button"
                                        onClick={() => setSelectedGirl(spouseId)}
                                        className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#241937] hover:bg-[#31224a] border border-[#ec4899]/40 text-xs font-bold text-white transition-colors"
                                      >
                                        <Heart className="w-3.5 h-3.5 text-[#f472b6]" />
                                        <span>
                                          View Spouse: {spouse.name} ({spouse.role === 'husband' ? 'Husband' : 'Wife'})
                                        </span>
                                      </button>
                                    );
                                  })()}
                                </div>
                              </div>
                            )}

                            {/* 11-Dimension Persistent Relationship & Reputation Matrix */}
                            <div className="pt-1 space-y-1.5">
                              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#f472b6]">
                                11-Dimension Relationship & Reputation Standing
                              </div>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-num">
                                <div className="bg-[#110c1b] rounded-xl p-2 border border-white/10">
                                  <div className="text-[10px] text-slate-400">1. Friendship</div>
                                  <div className="text-xs font-bold text-emerald-400">
                                    {rel.friendship}/100
                                  </div>
                                </div>
                                <div className="bg-[#110c1b] rounded-xl p-2 border border-white/10">
                                  <div className="text-[10px] text-slate-400">2. Rivalry</div>
                                  <div className="text-xs font-bold text-rose-400">
                                    {rel.rivalry}/100
                                  </div>
                                </div>
                                <div className="bg-[#110c1b] rounded-xl p-2 border border-white/10">
                                  <div className="text-[10px] text-slate-400">3. Trust</div>
                                  <div className="text-xs font-bold text-sky-300">
                                    {rel.trust ?? 56}/100
                                  </div>
                                </div>
                                <div className="bg-[#110c1b] rounded-xl p-2 border border-white/10">
                                  <div className="text-[10px] text-slate-400">4. Respect</div>
                                  <div className="text-xs font-bold text-amber-300">
                                    {rel.respect ?? 68}/100
                                  </div>
                                </div>
                                <div className="bg-[#110c1b] rounded-xl p-2 border border-white/10">
                                  <div className="text-[10px] text-slate-400">5. Loyalty</div>
                                  <div className="text-xs font-bold text-emerald-300">
                                    {rel.loyalty ?? 62}/100
                                  </div>
                                </div>
                                <div className="bg-[#110c1b] rounded-xl p-2 border border-white/10">
                                  <div className="text-[10px] text-slate-400">6. Jealousy</div>
                                  <div className="text-xs font-bold text-fuchsia-300">
                                    {rel.jealousy ?? 20}/100
                                  </div>
                                </div>
                                <div className="bg-[#110c1b] rounded-xl p-2 border border-white/10">
                                  <div className="text-[10px] text-slate-400">
                                    {girl.role === 'youth' ? '7. Peer Mentorship' : '7. Romantic Interest'}
                                  </div>
                                  <div className="text-xs font-bold text-[#f472b6]">
                                    {girl.role === 'youth'
                                      ? `${rel.respect ?? 74}/100`
                                      : `${rel.romanticInterest ?? 15}/100`}
                                  </div>
                                </div>
                                <div className="bg-[#110c1b] rounded-xl p-2 border border-white/10">
                                  <div className="text-[10px] text-slate-400">8. Business Partner</div>
                                  <div className="text-xs font-bold text-cyan-300">
                                    {rel.businessPartnership ?? 65}/100
                                  </div>
                                </div>
                                <div className="bg-[#110c1b] rounded-xl p-2 border border-white/10">
                                  <div className="text-[10px] text-slate-400">9. Resentment</div>
                                  <div className="text-xs font-bold text-orange-300">
                                    {rel.personalResentment ?? 15}/100
                                  </div>
                                </div>
                                <div className="bg-[#110c1b] rounded-xl p-2 border border-white/10">
                                  <div className="text-[10px] text-slate-400">10. Family Bond</div>
                                  <div className="text-xs font-bold text-violet-300">
                                    {rel.familyBond ?? 48}/100
                                  </div>
                                </div>
                                <div className="bg-[#110c1b] rounded-xl p-2 border border-white/10 sm:col-span-2">
                                  <div className="text-[10px] text-slate-400">
                                    11. Professional Reputation · Status
                                  </div>
                                  <div className="text-xs font-bold text-amber-200">
                                    {rel.professionalReputation ?? 74}/100 ·{' '}
                                    {rel.inAlliance
                                      ? 'Locked Partner'
                                      : rel.romanceSpark && girl.role !== 'youth'
                                        ? 'VIP Spark'
                                        : 'Independent'}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Prominent Storyline Reputation System Tracker */}
                            {(() => {
                              const repScore = calculateEffectiveReputation(rel);
                              const repTier = getReputationTier(repScore);
                              const isMainCast =
                                MAIN_HOUSE_CHARACTERS.includes(selectedGirl as any) ||
                                selectedGirl === 'nylah' ||
                                selectedGirl === 'amara';

                              return (
                                <div className="mt-3 p-3.5 rounded-2xl border border-white/15 bg-gradient-to-r from-[#1b122c] to-[#120a1f] space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="text-base">{repTier.standingIcon}</span>
                                      <div>
                                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                          Player Storyline Reputation Standing
                                        </div>
                                        <div
                                          className="text-sm font-black flex items-center gap-1.5"
                                          style={{ color: repTier.badgeColor }}
                                        >
                                          <span>{repTier.label}</span>
                                          <span className="text-xs font-mono font-normal text-slate-300">
                                            ({repScore}/100)
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                    {isMainCast && (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-pink-500/30 to-purple-500/30 border border-pink-400/50 text-pink-300">
                                        👑 Core Main House Anchor
                                      </span>
                                    )}
                                  </div>

                                  {/* Progress Bar */}
                                  <div className="w-full bg-black/40 rounded-full h-2 overflow-hidden border border-white/10">
                                    <div
                                      className="h-full rounded-full transition-all duration-500"
                                      style={{
                                        width: `${repScore}%`,
                                        backgroundColor: repTier.badgeColor,
                                      }}
                                    />
                                  </div>

                                  {/* Tier details */}
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                                    <div className="bg-white/5 rounded-lg p-2 border border-white/5">
                                      <span className="font-bold text-slate-300">Story Perk: </span>
                                      <span className="text-slate-400">{repTier.perkDescription}</span>
                                    </div>
                                    <div className="bg-white/5 rounded-lg p-2 border border-white/5">
                                      <span className="font-bold text-slate-300">Dialogue Dynamic: </span>
                                      <span className="text-slate-400">{repTier.dialogueTone}</span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        </div>

                        {/* Deep Character Attributes Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="bg-[#110c1b] rounded-xl p-3.5 border border-white/10 space-y-1">
                            <div className="text-[11px] font-extrabold text-[#f472b6] uppercase">
                              Signature Catchphrases & Humor ({pers.title})
                            </div>
                            <p className="text-xs text-slate-300">
                              <strong className="text-white">{girl.voiceIdentityLabel}:</strong>{' '}
                              {girl.catchphrases?.[0]
                                ? `“${girl.catchphrases[0]}” — ${girl.senseOfHumor}`
                                : `${vp.cadenceDescription}. ${girl.senseOfHumor}`}
                            </p>
                          </div>

                          <div className="bg-[#110c1b] rounded-xl p-3.5 border border-white/10 space-y-1">
                            <div className="text-[11px] font-extrabold text-amber-300 uppercase">
                              Storyline Secrets & Romantic History
                            </div>
                            <p className="text-xs text-slate-300">
                              <strong className="text-white">Secret:</strong>{' '}
                              {girl.secrets.join(' ')} <strong className="text-white">Romance:</strong>{' '}
                              {girl.romanticHistory}
                            </p>
                          </div>

                          <div className="bg-[#110c1b] rounded-xl p-3.5 border border-white/10 space-y-1">
                            <div className="text-[11px] font-extrabold text-emerald-300 uppercase">
                              Strengths & Core Allies
                            </div>
                            <p className="text-xs text-slate-300">
                              {girl.strengths.join(' · ')} |{' '}
                              <strong className="text-white">Allies:</strong>{' '}
                              {girl.initialFriends
                                .map((id) => CAST_ROSTER[id]?.name)
                                .join(', ')}
                            </p>
                          </div>

                          <div className="bg-[#110c1b] rounded-xl p-3.5 border border-white/10 space-y-1">
                            <div className="text-[11px] font-extrabold text-rose-300 uppercase">
                              Flaws & Storyline Rivals
                            </div>
                            <p className="text-xs text-slate-300">
                              {girl.weaknesses.join(' · ')} |{' '}
                              <strong className="text-white">Rivals:</strong>{' '}
                              {girl.initialEnemies
                                .map((id) => CAST_ROSTER[id]?.name)
                                .join(', ')}
                            </p>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
              )}
            </div>
          )}

          {/* TAB 2B: FAMILIES DIRECTORY & NEXT-GEN TREE */}
          {tab === 'families' && (
            <FamiliesDirectorySection
              relationships={relationships}
              onJumpToRosterCharacter={(cid) => {
                setSelectedGirl(cid);
                setTab('roster');
              }}
            />
          )}

          {/* TAB 4: STORY CONTINUITY VAULT, FAN-FAVORITE RANKINGS & MISSIONS */}
          {tab === 'missions' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Story Continuity Vault + Fan-Favorite Cast Rankings */}
              <div className="lg:col-span-7 space-y-5">
                {/* Cross-Season Continuity Summary */}
                <div className="bg-[#171124] border border-[#ec4899]/35 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                        <History className="w-5 h-5 text-[#f472b6]" />
                        <span>25-Season Story Continuity Database</span>
                      </h2>
                      <p className="text-xs text-slate-400">
                        Betrayals, alliances, romances, exposed secrets & eliminations carry permanently across seasons and Reunions.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 font-mono-num">
                    <div className="bg-[#110c1b] border border-white/10 rounded-xl p-3">
                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Flame className="w-3 h-3 text-rose-400" />
                        <span>BETRAYALS</span>
                      </div>
                      <div className="text-base font-extrabold text-rose-400">
                        {continuityDb.betrayedCharacterIds.length}
                      </div>
                    </div>
                    <div className="bg-[#110c1b] border border-white/10 rounded-xl p-3">
                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Heart className="w-3 h-3 text-[#f472b6]" />
                        <span>ROMANCE SPARKS</span>
                      </div>
                      <div className="text-base font-extrabold text-[#f472b6]">
                        {continuityDb.romancedCharacterIds.length}
                      </div>
                    </div>
                    <div className="bg-[#110c1b] border border-white/10 rounded-xl p-3">
                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-300" />
                        <span>LOGGED EVENTS</span>
                      </div>
                      <div className="text-base font-extrabold text-amber-300">
                        {continuityDb.events.length || memoryLog.length}
                      </div>
                    </div>
                  </div>

                  {continuityDb.events.length === 0 && memoryLog.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Make your first interactive decision in Season 1 Episode 1 to start recording cross-season franchise history!
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {continuityDb.events.map((ev) => (
                        <div
                          key={ev.id}
                          className="bg-[#110c1b] border border-white/10 rounded-xl p-3 flex items-start justify-between gap-2"
                        >
                          <div className="space-y-0.5">
                            <div className="text-[10px] font-mono-num font-bold text-[#f472b6] uppercase">
                              {ev.episodeCode} · GEN {ev.generation} · {ev.category.replace('_', ' ')}
                            </div>
                            <div className="text-xs text-slate-200">{ev.headline}</div>
                          </div>
                          <span className="text-[10px] text-slate-500 shrink-0">
                            {ev.timestamp}
                          </span>
                        </div>
                      ))}
                      {continuityDb.events.length === 0 &&
                        memoryLog.map((entry, idx) => (
                          <div
                            key={idx}
                            className="text-xs text-slate-200 bg-[#110c1b] border border-white/10 rounded-xl p-3"
                          >
                            {entry}
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* Fan-Favorite Cast Rankings */}
                <div className="bg-[#171124] border border-white/10 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-amber-300" />
                      <span>Live Fan-Favorite Cast Rankings (All 15 Icons)</span>
                    </h3>
                    <span className="text-[11px] text-slate-400">Updated every episode</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {fanFavoriteLeaderboard.slice(0, 8).map((cid, index) => {
                      const girl = CAST_ROSTER[cid];
                      const score =
                        (continuityDb.fanFavoriteScores?.[cid] ?? 50) +
                        Math.round((relationships[cid]?.friendship ?? 50) * 0.35);
                      return (
                        <div
                          key={cid}
                          className="bg-[#110c1b] border border-white/10 rounded-xl p-2.5 flex items-center gap-3"
                        >
                          <span className="w-6 text-center font-mono-num text-xs font-extrabold text-amber-300">
                            #{index + 1}
                          </span>
                          <CastPortraitImg
                            characterId={cid}
                            alt={girl.name}
                            seasonNumber={activeSeason}
                            equippedOutfitId={relationships[cid]?.activeOutfitId}
                            fallbackSrc={girl.portraitUrl}
                            className="w-9 h-11 rounded-lg object-cover object-top shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-white truncate">
                              {girl.name}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              Gen {girl.generation} · Score {score}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right: Secret Missions & Franchise Achievements */}
              <div className="lg:col-span-5 space-y-4">
                <h2 className="text-lg font-extrabold text-white">
                  Secret Mansion Missions
                </h2>
                {missions.map((m) => (
                  <div
                    key={m.id}
                    className="bg-[#171124] border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-white">{m.title}</div>
                      <p className="text-xs text-slate-400">{m.description}</p>
                      <div className="text-xs text-amber-300 font-mono-num">
                        Progress: {m.progress} / {m.targetCount} · Story Milestone
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!m.completed || m.claimed}
                      onClick={() => onClaimMission(m.id)}
                      className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold shrink-0 ${
                        m.claimed
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : m.completed
                            ? 'bg-[#ec4899] hover:bg-[#db2777] text-white'
                            : 'bg-[#221a33] text-slate-500'
                      }`}
                    >
                      {m.claimed ? 'Claimed' : m.completed ? 'Claim Reward' : 'In Progress'}
                    </button>
                  </div>
                ))}

                <h3 className="text-base font-extrabold text-white pt-2">
                  Franchise Achievements
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {achievements.map((a) => (
                    <div
                      key={a.id}
                      className={`rounded-xl p-3.5 border ${
                        a.unlocked
                          ? 'bg-[#1e1530] border-[#ec4899]/50'
                          : 'bg-[#140f1f] border-white/5 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{a.title}</span>
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{a.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: VOICE & AUDIO CONTROLS */}
          {tab === 'settings' && (
            <div className="max-w-xl mx-auto bg-[#171124] border border-white/10 rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="text-xl font-extrabold text-white">
                  Urban Mode Voice & Instrumental Beat Controls
                </h2>
                <p className="text-xs text-slate-400">
                  Active Voice Mode:{' '}
                  <span className="text-[#f472b6] font-semibold">
                    Authentic Urban Mode · 15 Unique Neural Voices (Zero Robotic Voices)
                  </span>
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-200 mb-1.5">
                    <span>Character Dialogue Voice Volume</span>
                    <span className="font-mono-num">
                      {Math.round(audioCfg.voiceVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audioCfg.voiceVolume}
                    onChange={(e) =>
                      setAudioCfg(
                        audioEngine.updateSettings({ voiceVolume: Number(e.target.value) })
                      )
                    }
                    className="w-full accent-[#ec4899]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-200 mb-1.5">
                    <span>Urban Lo-Fi Hip-Hop Beat Volume</span>
                    <span className="font-mono-num">
                      {Math.round(audioCfg.musicVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.8}
                    step={0.04}
                    value={audioCfg.musicVolume}
                    onChange={(e) =>
                      setAudioCfg(
                        audioEngine.updateSettings({ musicVolume: Number(e.target.value) })
                      )
                    }
                    className="w-full accent-[#ec4899]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-200 mb-1.5">
                    <span>Speech Pacing / Speed</span>
                    <span className="font-mono-num">{audioCfg.speechSpeed.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.35}
                    step={0.05}
                    value={audioCfg.speechSpeed}
                    onChange={(e) =>
                      setAudioCfg(
                        audioEngine.updateSettings({ speechSpeed: Number(e.target.value) })
                      )
                    }
                    className="w-full accent-[#ec4899]"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <span className="text-xs font-semibold text-slate-200">
                    Synchronized Dialogue Subtitles
                  </span>
                  <button
                    type="button"
                    onClick={onToggleSubtitles}
                    className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold ${
                      subtitlesEnabled
                        ? 'bg-[#ec4899] text-white'
                        : 'bg-[#241b35] text-slate-300'
                    }`}
                  >
                    {subtitlesEnabled ? 'Enabled' : 'Hidden'}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <span className="text-xs font-semibold text-slate-200">
                    Master Mute All Audio
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAudioCfg(
                        audioEngine.updateSettings({ isMuted: !audioCfg.isMuted })
                      )
                    }
                    className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold ${
                      audioCfg.isMuted
                        ? 'bg-rose-600 text-white'
                        : 'bg-[#241b35] text-slate-300'
                    }`}
                  >
                    {audioCfg.isMuted ? 'Muted' : 'Audio Active'}
                  </button>
                </div>

                {/* Google Play Store Developer & Privacy Policy Compliance */}
                <div className="pt-4 border-t border-white/10 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    <h3 className="text-sm font-bold text-white tracking-wide uppercase">
                      Google Play Store & Privacy Compliance
                    </h3>
                  </div>
                  <div className="bg-[#0f0b1a] rounded-xl p-3.5 border border-white/10 text-xs text-slate-300 space-y-2">
                    <div className="flex justify-between items-center text-slate-200">
                      <span className="font-semibold">Privacy Policy Status</span>
                      <span className="text-emerald-400 font-mono font-bold">100% Client-Side / No Tracking</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      This application stores your progress, episode decisions, and custom character profiles locally on your device storage (localStorage). No personal identifiable information (PII), camera photos, contact lists, or location coordinates are collected, tracked, or sold to third-party ad brokers.
                    </p>
                    <div className="flex justify-between items-center text-slate-200 pt-1 border-t border-white/10">
                      <span className="font-semibold">Content Rating & Age Advisory</span>
                      <span className="text-amber-400 font-mono font-bold">Teen / Mature 16+</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Contains simulated reality television drama, interpersonal rivalries, and verbal shade. Purely creative dramatic fiction. Contains zero real-money gambling, zero real-world violence, and zero user-generated content toxicity.
                    </p>
                    <div className="flex justify-between items-center text-slate-200 pt-1 border-t border-white/10">
                      <span className="font-semibold">COPPA & GDPR Compliance</span>
                      <span className="text-emerald-400 font-mono font-bold">Compliant</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Fully compliant with Children’s Online Privacy Protection Act (COPPA), GDPR, and Google Play Families policy.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Fictional Entertainment & Social Media Platform Non-Affiliation Disclaimer Footer */}
          <div className="mt-8 p-4 rounded-2xl bg-[#0a0712] border border-white/10 text-center space-y-2">
            <p className="text-[11px] leading-relaxed text-slate-400">
              <span className="font-extrabold text-slate-300 uppercase tracking-wider">Fictional Disclaimer:</span>{' '}
              Baddies to Boardrooms: Reality TV Story Game (<span className="text-[#f472b6] font-bold">B2B.TV</span>) is an original, 100% fictional interactive story game. All characters, names, storylines, events, locations, and dialogues are entirely fictional works of creative entertainment. This game is <span className="font-bold text-slate-200">not affiliated with, endorsed by, sponsored by, or connected to</span> Bad Girls Club, Bunim/Murray Productions, Oxygen Media, Zeus Network, NBCUniversal, or any television network, production company, or existing reality show franchise.
            </p>
            <p className="text-[11px] leading-relaxed text-slate-400 pt-2 border-t border-white/10">
              <span className="font-extrabold text-slate-300 uppercase tracking-wider">Social Media Platform Non-Affiliation:</span>{' '}
              This application has <span className="font-bold text-slate-200">NO affiliation, connection, sponsorship, or endorsement</span> with TikTok, ByteDance, Instagram, Meta, or any real-world social media platform. All in-game simulated video feeds, social handles, statuses, posts, comments, and follower counts are 100% fictional simulation elements created strictly for dramatic narrative gameplay. Completely fictional.
            </p>
          </div>
        </div>
      </div>

      {/* Edit Portrait Camera Tool Modal */}
      {cameraModalTarget && (
        <CameraPortraitModal
          initialTargetId={cameraModalTarget}
          onClose={() => setCameraModalTarget(null)}
        />
      )}
    </div>
  );
};
