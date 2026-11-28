import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crown,
  Flame,
  Mic,
  Play,
  Plus,
  Sparkles,
  Star,
  ThumbsUp,
  Users,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import {
  APPEARANCE_RIG_PRESETS,
  AUDITION_CHALLENGER_PROFILES,
  BUILT_IN_CAST_IDS,
  CUSTOM_OUTFIT_PRESETS,
  DRIP_COLOR_SWATCHES,
  ENTRANCE_STYLE_PRESETS,
  getAuditionConfessionalScript,
} from '../data/auditionsAndCastingData';
import {
  CAST_IDS,
  CAST_ROSTER,
  PERSONALITY_PROFILES,
  VOICE_PROFILES,
} from '../data/charactersAndVoices';
import { getEpisodesBySeason } from '../data/episodes';
import { SEASONS_CATALOG } from '../data/franchiseCatalog';
import { VENUES } from '../data/venuesAndStore';
import { getEffectivePortrait } from '../services/customPortraitStorage';
import { audioEngine, QueuedVoiceItem } from '../services/audioAndVoice';
import {
  CharacterId,
  CharacterRelationshipState,
  CustomBadGirlProfile,
  GenerationId,
  PersonalityArchetypeId,
  SeasonCastingRecord,
  VenueId,
} from '../types/game';
import { AnimatedCastCharacter } from './AnimatedCastCharacter';
import { CastPortraitImg } from './CastPortraitImg';
import { LiveEnvironmentStage } from './LiveEnvironmentStage';

interface AuditionsCastingModalProps {
  initialSeasonNumber: number;
  isPreSeasonAutoOpen?: boolean;
  speakingSpeakerId: CharacterId | null;
  relationships: Record<CharacterId, CharacterRelationshipState>;
  unlockedUpgrades?: string[];
  customCharacters: CustomBadGirlProfile[];
  seasonCastingLedger: Record<number, SeasonCastingRecord>;
  onCreateCustomBadGirl: (profile: CustomBadGirlProfile) => void;
  onUpdateSeasonCasting: (seasonNumber: number, record: SeasonCastingRecord) => void;
  onConfirmSeasonCastAndStart: (
    seasonNumber: number,
    record: SeasonCastingRecord
  ) => void;
  onClose: () => void;
}

type AuditionModalTab = 'tapes' | 'create' | 'fan_vote' | 'announcement';

export const AuditionsCastingModal: React.FC<AuditionsCastingModalProps> = ({
  initialSeasonNumber,
  isPreSeasonAutoOpen = false,
  speakingSpeakerId,
  relationships,
  unlockedUpgrades = [],
  customCharacters,
  seasonCastingLedger,
  onCreateCustomBadGirl,
  onUpdateSeasonCasting,
  onConfirmSeasonCastAndStart,
  onClose,
}) => {
  const [targetSeason, setTargetSeason] = useState<number>(initialSeasonNumber);
  const [activeTab, setActiveTab] = useState<AuditionModalTab>('tapes');
  const [poolFilter, setPoolFilter] = useState<
    'all' | 'hopefuls' | 'custom' | 'icons'
  >('all');
  const [stageMode, setStageMode] = useState<'entrance' | 'confessional'>('entrance');
  const [announcementIndex, setAnnouncementIndex] = useState<number>(0);
  const [isRollingAnnouncement, setIsRollingAnnouncement] = useState<boolean>(false);
  const submitLockRef = useRef<number>(0);
  const confirmCastLockRef = useRef<boolean>(false);
  const announcementWatchdogRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (announcementWatchdogRef.current !== null) {
        window.clearTimeout(announcementWatchdogRef.current);
      }
    };
  }, []);

  const seasonMeta = useMemo(
    () =>
      SEASONS_CATALOG.find((s) => s.seasonNumber === targetSeason) ||
      SEASONS_CATALOG[0],
    [targetSeason]
  );

  const defaultSeasonEp1Cast = useMemo(() => {
    const ep1 = getEpisodesBySeason(targetSeason)[0];
    return ep1 ? ep1.activeCharacters.slice(0, 4) : ['carmen', 'jayda', 'nyx', 'saige'];
  }, [targetSeason]);

  const currentRecord: SeasonCastingRecord = useMemo(() => {
    const existing = seasonCastingLedger[targetSeason];
    if (existing) return existing;

    const baseVotes: Record<string, number> = {};
    CAST_IDS.forEach((cid, idx) => {
      const isChallenger =
        Boolean(CAST_ROSTER[cid]?.isAuditionChallenger) || cid.startsWith('audition_');
      const isCustom = cid.startsWith('custom_');
      baseVotes[cid] = isCustom
        ? 410
        : isChallenger
          ? 360 + ((idx * 37) % 140)
          : 320 + ((idx * 29) % 150);
    });

    return {
      seasonNumber: targetSeason,
      selectedCastIds: [...defaultSeasonEp1Cast],
      fanVotes: baseVotes,
      playerBallotsUsed: 0,
      castConfirmed: false,
    };
  }, [defaultSeasonEp1Cast, seasonCastingLedger, targetSeason]);

  const allCandidates: CharacterId[] = useMemo(() => {
    const customIds = customCharacters.map((c) => c.id);
    const challengerIds = AUDITION_CHALLENGER_PROFILES.map((c) => c.id);
    const ordered = Array.from(
      new Set<CharacterId>([
        ...customIds,
        ...challengerIds,
        ...defaultSeasonEp1Cast,
        ...BUILT_IN_CAST_IDS,
      ])
    ).filter((cid) => Boolean(CAST_ROSTER[cid]));

    if (poolFilter === 'custom') {
      return ordered.filter((cid) => CAST_ROSTER[cid]?.isCustomCreated);
    }
    if (poolFilter === 'hopefuls') {
      return ordered.filter((cid) => CAST_ROSTER[cid]?.isAuditionChallenger);
    }
    if (poolFilter === 'icons') {
      return ordered.filter(
        (cid) =>
          !CAST_ROSTER[cid]?.isCustomCreated && !CAST_ROSTER[cid]?.isAuditionChallenger
      );
    }
    return ordered;
  }, [customCharacters, defaultSeasonEp1Cast, poolFilter]);

  const [spotlightId, setSpotlightId] = useState<CharacterId>(
    () =>
      customCharacters[0]?.id ||
      AUDITION_CHALLENGER_PROFILES[0]?.id ||
      defaultSeasonEp1Cast[0] ||
      'carmen'
  );

  // ---------------- CUSTOM BAD GIRL CREATOR STATE ----------------
  const [newName, setNewName] = useState('');
  const [newMoniker, setNewMoniker] = useState('The Untouchable');
  const [newHandle, setNewHandle] = useState('');
  const [newAge, setNewAge] = useState<number>(23);
  const [newHometown, setNewHometown] = useState('Atlanta, GA');
  const [selectedAppearanceIdx, setSelectedAppearanceIdx] = useState<number>(2);
  const [selectedOutfitIdx, setSelectedOutfitIdx] = useState<number>(0);
  const [selectedColorIdx, setSelectedColorIdx] = useState<number>(1);
  const [newPersonalityId, setNewPersonalityId] =
    useState<PersonalityArchetypeId>('the_boss');
  const [newVoiceId, setNewVoiceId] = useState<string>('voice_the_boss_f');
  const [newAttitude, setNewAttitude] = useState(
    'Unapologetic boss energy—loyal to real ones, ruthless when crossed.'
  );
  const [newBackstory, setNewBackstory] = useState(
    'Turned a local hustler brand into citywide buzz and stepped into Baddies to Boardrooms to claim top billing and real ownership.'
  );
  const [newEntranceStyle, setNewEntranceStyle] = useState(ENTRANCE_STYLE_PRESETS[0]);
  const [newWhyBelong, setNewWhyBelong] = useState(
    'I bring real star power, zero fake alliances, and ten-toes accountability from Episode One to the Reunion!'
  );
  const [newShadeLine, setNewShadeLine] = useState(
    'Half my competition practiced their tough talk in the mirror this morning—wait till the mansion doors lock!'
  );
  const [creatorBanner, setCreatorBanner] = useState<string | null>(null);

  const selectedLookPreset =
    APPEARANCE_RIG_PRESETS[selectedAppearanceIdx] || APPEARANCE_RIG_PRESETS[0];
  const selectedColorSwatch =
    DRIP_COLOR_SWATCHES[selectedColorIdx] || DRIP_COLOR_SWATCHES[0];

  const spotlightMember = CAST_ROSTER[spotlightId] || CAST_ROSTER.carmen;
  const spotlightScript = useMemo(
    () => getAuditionConfessionalScript(spotlightId),
    [spotlightId]
  );

  const AUDITIONS_OWNER_KEY = 'auditions_casting_modal';

  const playCandidateTape = (
    cid: CharacterId,
    mode: 'entrance' | 'confessional'
  ) => {
    const member = CAST_ROSTER[cid] || CAST_ROSTER.carmen;
    const rel = relationships[cid];
    const vp =
      VOICE_PROFILES[rel?.voiceProfileId || member.voiceProfileId] ||
      VOICE_PROFILES.voice_the_boss_f;
    const script = getAuditionConfessionalScript(cid);

    setSpotlightId(cid);
    setStageMode(mode);

    if (mode === 'entrance') {
      audioEngine.speakCharacterLine({
        speakerId: cid,
        text: script.introLine,
        voiceProfile: vp,
        voiceDirection: `Audition video entrance for ${member.name}: ${script.entranceDescription}`,
        ownerKey: AUDITIONS_OWNER_KEY,
        forceRestart: true,
      });
    } else {
      const turns: QueuedVoiceItem[] = [
        {
          speakerId: cid,
          text: script.introLine,
          voiceProfile: vp,
          voiceDirection: 'Audition Confessional: explaining why she belongs in Baddies to Boardrooms',
          ownerKey: AUDITIONS_OWNER_KEY,
        },
        {
          speakerId: cid,
          text: script.shadeLine,
          voiceProfile: vp,
          voiceDirection: 'Audition Confessional: throwing playful, sharp shade at her competition',
          ownerKey: AUDITIONS_OWNER_KEY,
        },
      ];
      audioEngine.enqueueConversation(turns);
    }
  };

  // Ensure background dialogue is stopped while user enters auditions, and only stop our own speech on unmount
  useEffect(() => {
    audioEngine.stopSpeech();
    return () => {
      audioEngine.stopSpeechIfOwner(AUDITIONS_OWNER_KEY);
    };
  }, []);

  // Stop only this modal's ongoing speech when switching tabs
  useEffect(() => {
    audioEngine.stopSpeechIfOwner(AUDITIONS_OWNER_KEY);
  }, [activeTab]);

  const handleToggleCastSelection = (cid: CharacterId) => {
    const current = [...currentRecord.selectedCastIds];
    let nextSelected: CharacterId[];
    if (current.includes(cid)) {
      if (current.length <= 2) return; // Keep at least 2 housemates
      nextSelected = current.filter((id) => id !== cid);
    } else {
      if (current.length >= 4) {
        // Replace the 4th slot cleanly so user can always swap contestants in 1 click
        nextSelected = [...current.slice(0, 3), cid];
      } else {
        nextSelected = [...current, cid];
      }
    }
    onUpdateSeasonCasting(targetSeason, {
      ...currentRecord,
      selectedCastIds: nextSelected,
    });
  };

  const handleVoteFanFavorite = (cid: CharacterId) => {
    const voteBoost = 150;
    const updatedVotes = {
      ...currentRecord.fanVotes,
      [cid]: (currentRecord.fanVotes[cid] || 320) + voteBoost,
    };
    const sortedIds = Object.keys(updatedVotes).sort(
      (a, b) => (updatedVotes[b] || 0) - (updatedVotes[a] || 0)
    );
    const topWinner = (sortedIds[0] as CharacterId) || cid;

    // Ensure Fan Favorite Winner is automatically given a spot in the Season Cast!
    let nextSelected = [...currentRecord.selectedCastIds];
    if (!nextSelected.includes(topWinner)) {
      nextSelected =
        nextSelected.length >= 4
          ? [...nextSelected.slice(0, 3), topWinner]
          : [...nextSelected, topWinner];
    }

    audioEngine.playCashChime();

    onUpdateSeasonCasting(targetSeason, {
      ...currentRecord,
      fanVotes: updatedVotes,
      fanFavoriteWinnerId: topWinner,
      playerBallotsUsed: currentRecord.playerBallotsUsed + 1,
      selectedCastIds: nextSelected,
    });
  };

  const handleAutoSpiceBio = () => {
    const displayName = newName.trim() || 'Nova';
    const pers = PERSONALITY_PROFILES[newPersonalityId];
    const cityShort = newHometown.split(',')[0].trim() || 'Atlanta';
    setNewAttitude(`${pers.attitude} Runs ${cityShort} rooms with effortless confidence.`);
    setNewBackstory(
      `Self-made ${cityShort} tastemaker (${newAge}) who turned underground events into viral motion and auditioned for Baddies to Boardrooms to take full control.`
    );
    setNewWhyBelong(
      `I’m ${displayName} from ${cityShort}, and Season ${targetSeason} needs a grown woman who stands on business without hiding behind group chats!`
    );
    setNewShadeLine(
      `Tell the rest of the audition line to keep their receipts handy, because ${displayName} clocks every bluff on Day One!`
    );
  };

  const handleTestCreatorVoice = () => {
    const vp = VOICE_PROFILES[newVoiceId] || VOICE_PROFILES.voice_the_boss_f;
    const sampleName = newName.trim() || 'Your New Bad Girl';
    audioEngine.speakCharacterLine({
      speakerId: selectedLookPreset.baseRigId,
      text: `What’s good, Mansion! It’s ${sampleName} out of ${newHometown}—${newWhyBelong}`,
      voiceProfile: vp,
      voiceDirection: 'Audition Studio live voice check',
      ownerKey: AUDITIONS_OWNER_KEY,
      forceRestart: true,
    });
  };

  const handleSubmitCustomGirl = (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (now < submitLockRef.current) return;
    const trimmedName = newName.trim();
    if (!trimmedName) {
      setCreatorBanner('Enter a name for your Bad Girl before submitting!');
      return;
    }
    submitLockRef.current = now + 700;
    const clampedAge = Math.max(18, Math.min(39, Math.round(newAge || 23)));
    const gen: GenerationId =
      targetSeason <= 7 ? 1 : targetSeason <= 14 ? 2 : targetSeason <= 20 ? 3 : 4;
    const customId: CharacterId = `custom_bg_${Date.now()}`;
    const cleanHandle =
      newHandle.trim() ||
      `@${trimmedName.replace(/[^a-zA-Z0-9]/g, '')}Official`;

    const profile: CustomBadGirlProfile = {
      id: customId,
      name: trimmedName,
      moniker: newMoniker.trim() || `The ${newHometown.split(',')[0]} Star`,
      handle: cleanHandle,
      age: clampedAge,
      hometown: newHometown.trim() || 'Atlanta, GA',
      generation: gen,
      baseRigId: selectedLookPreset.baseRigId,
      appearanceLabel: selectedLookPreset.appearanceLabel,
      hairstyleLabel: selectedLookPreset.hairstyleLabel,
      outfitStyleLabel:
        CUSTOM_OUTFIT_PRESETS[selectedOutfitIdx] || CUSTOM_OUTFIT_PRESETS[0],
      customOutfitTintHex: selectedColorSwatch.hex,
      personalityId: newPersonalityId,
      attitudeSummary: newAttitude.trim(),
      voiceProfileId: newVoiceId,
      backstory: newBackstory.trim(),
      entranceStyle: newEntranceStyle,
      catchphrase: newWhyBelong.trim(),
      auditionWhyBelong: newWhyBelong.trim(),
      auditionShadeLine: newShadeLine.trim(),
      createdAt: `Season ${targetSeason} Open Auditions`,
    };

    onCreateCustomBadGirl(profile);

    // Automatically place her onto the Season Cast shortlist & open her live Audition Tape!
    const current = [...currentRecord.selectedCastIds];
    const nextSelected = current.includes(customId)
      ? current
      : current.length >= 4
        ? [...current.slice(0, 3), customId]
        : [...current, customId];

    onUpdateSeasonCasting(targetSeason, {
      ...currentRecord,
      selectedCastIds: nextSelected,
      fanVotes: {
        ...currentRecord.fanVotes,
        [customId]: 460,
      },
    });

    audioEngine.playCashChime();
    setNewName('');
    setCreatorBanner(
      `${trimmedName} (${clampedAge}) submitted to the Franchise Roster & added to Season ${targetSeason} Cast!`
    );
    setPoolFilter('all');
    setSpotlightId(customId);
    setActiveTab('tapes');
  };

  const handleRollOfficialAnnouncement = () => {
    if (isRollingAnnouncement) return;
    const finalCast = currentRecord.selectedCastIds.slice(0, 4);
    if (finalCast.length === 0) return;
    setIsRollingAnnouncement(true);
    setAnnouncementIndex(0);
    if (announcementWatchdogRef.current !== null) {
      window.clearTimeout(announcementWatchdogRef.current);
    }
    // 10-second per-speaker emergency safety watchdog so announcement state can never hang
    announcementWatchdogRef.current = window.setTimeout(() => {
      setIsRollingAnnouncement(false);
    }, Math.max(10000, finalCast.length * 10000));

    const turns: QueuedVoiceItem[] = finalCast.map((cid, idx) => {
      const m = CAST_ROSTER[cid] || CAST_ROSTER.carmen;
      const vp =
        VOICE_PROFILES[relationships[cid]?.voiceProfileId || m.voiceProfileId] ||
        VOICE_PROFILES.voice_the_boss_f;
      const isFanFav = currentRecord.fanFavoriteWinnerId === cid;
      return {
        speakerId: cid,
        text: `${m.name}—${m.moniker} from ${m.hometown}—officially locked in for Season ${targetSeason}${
          isFanFav ? ' as your Fan Favorite winner' : ''
        }! ${m.catchphrases?.[0] || 'Get the mansion keys ready!'}`,
        voiceProfile: vp,
        voiceDirection: `Official Season ${targetSeason} Cast Announcement reveal`,
        onStart: () => setAnnouncementIndex(idx),
        onEnd:
          idx === finalCast.length - 1
            ? () => setIsRollingAnnouncement(false)
            : undefined,
      };
    });

    audioEngine.playDramaStinger();
    audioEngine.enqueueConversation(turns);
  };

  const fanLeaderboard = useMemo(() => {
    const entries = Object.keys(currentRecord.fanVotes)
      .filter((cid) => Boolean(CAST_ROSTER[cid]))
      .map((cid) => ({
        cid: cid as CharacterId,
        votes: currentRecord.fanVotes[cid] || 0,
      }))
      .sort((a, b) => b.votes - a.votes);
    const maxVotes = Math.max(1, entries[0]?.votes || 500);
    return entries.slice(0, 12).map((e) => ({
      ...e,
      pct: Math.min(100, Math.round((e.votes / maxVotes) * 100)),
    }));
  }, [currentRecord.fanVotes]);

  return (
    <div className="fixed inset-0 z-50 bg-[#09070d]/95 flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl h-[94dvh] bg-[#110d19] border border-[#ec4899]/45 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Top Producer Casting Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#0c0814]">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-[#ec4899] text-[10px] font-mono-num font-extrabold uppercase tracking-wider text-white">
                {isPreSeasonAutoOpen
                  ? `NEW SEASON CASTING OPEN · BEFORE S${String(targetSeason).padStart(2, '0')}E01`
                  : 'EXECUTIVE PRODUCER CASTING STUDIO'}
              </span>
              <span className="text-xs font-mono-num font-bold text-amber-300">
                Generation {seasonMeta.generation} · Season {targetSeason}: “{seasonMeta.title}”
              </span>
            </div>
            <h2 className="text-base sm:text-xl font-extrabold text-white">
              Baddies to Boardrooms Open Auditions & Official Season Casting
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={targetSeason}
              onChange={(e) => {
                audioEngine.stopSpeech();
                setTargetSeason(Number(e.target.value));
              }}
              className="min-h-[40px] bg-[#1b1329] border border-white/15 rounded-xl px-3 text-xs font-bold text-white"
            >
              {SEASONS_CATALOG.map((s) => (
                <option key={s.seasonNumber} value={s.seasonNumber}>
                  Season {s.seasonNumber} (Gen {s.generation}) — {s.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                onClose();
              }}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#1b1329] border border-white/10 text-slate-300 hover:bg-rose-600 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Casting Sub-Navigation Tabs */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-2.5 bg-[#140e20] border-b border-white/10 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5">
            {(
              [
                {
                  id: 'tapes',
                  label: '1. Open Auditions & Confessionals',
                  icon: Video,
                },
                {
                  id: 'create',
                  label: '2. Create Custom Bad Girl (18+)',
                  icon: Plus,
                },
                {
                  id: 'fan_vote',
                  label: '3. Fan Favorite Vote',
                  icon: ThumbsUp,
                },
                {
                  id: 'announcement',
                  label: `4. Official Cast (${currentRecord.selectedCastIds.length}/4)`,
                  icon: Crown,
                },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    audioEngine.stopSpeech();
                    setIsRollingAnnouncement(false);
                    setActiveTab(t.id);
                  }}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    activeTab === t.id
                      ? 'bg-[#ec4899] text-white'
                      : 'bg-[#1e1530] text-slate-300 hover:text-white border border-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              if (confirmCastLockRef.current) return;
              confirmCastLockRef.current = true;
              audioEngine.stopSpeech();
              setIsRollingAnnouncement(false);
              onConfirmSeasonCastAndStart(targetSeason, {
                ...currentRecord,
                castConfirmed: true,
                announcedAt: 'Official Pre-Season Lock',
              });
            }}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#08120d] text-xs font-extrabold flex items-center gap-1.5 shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Lock Cast & Start S{String(targetSeason).padStart(2, '0')}E01 →</span>
          </button>
        </div>

        {/* Main Studio Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeTab === 'tapes' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Auditioning Contestants Pool */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                    Auditioning Pool ({allCandidates.length})
                  </div>
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'hopefuls', label: 'New Hopefuls' },
                        { id: 'custom', label: `Your Girls (${customCharacters.length})` },
                        { id: 'icons', label: 'Icons' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPoolFilter(f.id)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                          poolFilter === f.id
                            ? 'bg-[#ec4899] text-white'
                            : 'bg-[#1a1228] text-slate-300 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {poolFilter === 'custom' && customCharacters.length === 0 ? (
                  <div className="bg-[#181126] border border-dashed border-[#ec4899]/50 rounded-2xl p-5 text-center space-y-3">
                    <p className="text-xs text-slate-300">
                      You haven’t created a custom Bad Girl yet! Build your own 18+ bombshell with custom appearance, hairstyle, outfit, attitude, and entrance style.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('create')}
                      className="px-4 py-2 rounded-xl bg-[#ec4899] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create Custom Bad Girl Now</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[60dvh] overflow-y-auto pr-1">
                    {allCandidates.map((cid) => {
                      const girl = CAST_ROSTER[cid];
                      if (!girl) return null;
                      const isSpotlight = spotlightId === cid;
                      const isSelected = currentRecord.selectedCastIds.includes(cid);
                      const isFanFav = currentRecord.fanFavoriteWinnerId === cid;

                      return (
                        <div
                          key={cid}
                          onClick={() => playCandidateTape(cid, stageMode)}
                          className={`cursor-pointer rounded-xl p-3 border transition-all flex items-center justify-between gap-3 ${
                            isSpotlight
                              ? 'bg-[#241538] border-[#ec4899] ring-1 ring-[#ec4899]'
                              : 'bg-[#161022] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <CastPortraitImg
                              characterId={girl.id}
                              alt={girl.name}
                              seasonNumber={targetSeason}
                              equippedOutfitId={relationships[girl.id]?.activeOutfitId}
                              fallbackSrc={getEffectivePortrait(
                                girl.id,
                                girl.portraitUrl,
                                girl.name,
                                girl.baseRigId
                              )}
                              className="w-12 h-14 rounded-lg object-cover object-top border border-white/15 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-extrabold text-white truncate">
                                  {girl.name}
                                </span>
                                <span className="text-[10px] font-mono-num text-slate-400">
                                  {girl.age}
                                </span>
                                {girl.isCustomCreated && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[9px] font-bold">
                                    CUSTOM
                                  </span>
                                )}
                                {girl.isAuditionChallenger && (
                                  <span className="px-1.5 py-0.5 rounded bg-purple-500/25 text-purple-200 text-[9px] font-bold">
                                    NEW
                                  </span>
                                )}
                                {isFanFav && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 text-[9px] font-bold">
                                    👑 FAN FAV
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#f472b6] truncate">
                                {girl.moniker} · {girl.hometown}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {PERSONALITY_PROFILES[girl.personalityId]?.title}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleCastSelection(cid);
                            }}
                            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-emerald-500 text-[#07130d]'
                                : 'bg-[#281b3d] hover:bg-[#ec4899] text-white border border-white/15'
                            }`}
                          >
                            {isSelected ? '✓ Casted' : '+ Select'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right: Live 2D Video-Style Audition Entrance & Audition Confessional Stage */}
              <div className="lg:col-span-7 space-y-4">
                <div className="relative h-72 sm:h-80 rounded-2xl overflow-hidden border border-[#ec4899]/50 bg-[#09060f]">
                  <LiveEnvironmentStage
                    venueId={VenueId.AUDITION_STAGE}
                    isConfessional={stageMode === 'confessional'}
                    unlockedUpgrades={unlockedUpgrades}
                  />

                  <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#09070d]/85 border border-[#ec4899]/50 text-[10px] font-mono-num font-extrabold text-[#f472b6]">
                      {stageMode === 'entrance'
                        ? `● AUDITION ENTRANCE TAPE · ${spotlightMember.name.toUpperCase()}`
                        : `● AUDITION CONFESSIONAL BOOTH · SHADE & RECEIPTS`}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => playCandidateTape(spotlightId, 'entrance')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${
                          stageMode === 'entrance'
                            ? 'bg-[#ec4899] text-white'
                            : 'bg-[#09070d]/85 text-slate-200 border border-white/15'
                        }`}
                      >
                        <Video className="w-3 h-3" />
                        <span>Entrance Video</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => playCandidateTape(spotlightId, 'confessional')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${
                          stageMode === 'confessional'
                            ? 'bg-[#ec4899] text-white'
                            : 'bg-[#09070d]/85 text-slate-200 border border-white/15'
                        }`}
                      >
                        <Mic className="w-3 h-3" />
                        <span>Audition Confessional</span>
                      </button>
                    </div>
                  </div>

                  {/* Full-Body 2D Rigged Contestant */}
                  <div className="absolute inset-x-0 bottom-0 z-10 h-[90%] flex items-end justify-center pointer-events-none">
                    <div className="h-full w-64 flex items-end justify-center">
                      <AnimatedCastCharacter
                        characterId={spotlightId}
                        stageSlot="solo"
                        activeSpeakerSlot="solo"
                        isFocusSpeaker={true}
                        isActivelySpeakingAudio={speakingSpeakerId === spotlightId}
                        emotion={stageMode === 'confessional' ? 'scheming' : 'confident'}
                        gesture={
                          stageMode === 'confessional' ? 'clapping_back' : 'hands_on_hips'
                        }
                        seasonNumber={targetSeason}
                        venueId={VenueId.AUDITION_STAGE}
                        isConfessional={stageMode === 'confessional'}
                        activeOutfitId={relationships[spotlightId]?.activeOutfitId}
                        venueAccentHex={VENUES[VenueId.AUDITION_STAGE].neonPrimary}
                      />
                    </div>
                  </div>
                </div>

                {/* Casting Profile + Spoken Audition Confessional Card */}
                <div className="bg-[#171124] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg sm:text-xl font-extrabold text-white">
                          {spotlightMember.name}, {spotlightMember.age}
                        </h3>
                        <span className="text-xs font-semibold text-[#f472b6]">
                          {spotlightMember.handle}
                        </span>
                      </div>
                      <div className="text-xs text-amber-300 font-bold">
                        {spotlightMember.moniker} · {spotlightMember.hometown}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleVoteFanFavorite(spotlightId)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#251a3a] hover:bg-[#31224d] border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5"
                      >
                        <Star className="w-3.5 h-3.5 text-amber-300" />
                        <span>
                          Vote Fan Fav ({currentRecord.fanVotes[spotlightId] || 340})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleCastSelection(spotlightId)}
                        className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${
                          currentRecord.selectedCastIds.includes(spotlightId)
                            ? 'bg-emerald-500 text-[#07130d]'
                            : 'bg-[#ec4899] hover:bg-[#db2777] text-white'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>
                          {currentRecord.selectedCastIds.includes(spotlightId)
                            ? `Selected for Season ${targetSeason}`
                            : `Cast Into Season ${targetSeason}`}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="bg-[#110c1b] border border-white/10 rounded-xl p-3 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-purple-300">
                        Entrance Style & Look
                      </div>
                      <p className="text-slate-200">{spotlightScript.entranceDescription}</p>
                      <p className="text-[11px] text-slate-400">
                        {spotlightMember.hairstyle} · {spotlightMember.fashionIdentity}
                      </p>
                    </div>
                    <div className="bg-[#110c1b] border border-white/10 rounded-xl p-3 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-amber-300">
                        Personality & Backstory
                      </div>
                      <p className="text-slate-200">{spotlightMember.attitudeSummary}</p>
                      <p className="text-[11px] text-slate-400 line-clamp-2">
                        {spotlightMember.personalHistory}
                      </p>
                      <p className="text-[11px] text-slate-300">
                        <strong className="text-white">Languages:</strong>{' '}
                        <span
                          className={
                            spotlightMember.languages?.startsWith('Bilingual:')
                              ? 'text-[#f472b6] font-semibold'
                              : ''
                          }
                        >
                          {spotlightMember.languages || 'English'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="bg-[#1d122b] border border-[#ec4899]/35 rounded-xl p-3.5 space-y-2 text-xs">
                    <div className="font-bold text-[#f472b6]">
                      AUDITION CONFESSIONAL QUOTE & COMPETITION SHADE:
                    </div>
                    <p className="text-white leading-relaxed">
                      “{spotlightScript.introLine.replace(/<[^>]+>/g, '')}”
                    </p>
                    <p className="text-amber-200/95 italic">
                      Shade at Competition: “{spotlightScript.shadeLine.replace(/<[^>]+>/g, '')}”
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'create' && (
            <form
              onSubmit={handleSubmitCustomGirl}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* Left: Live 2D Custom Girl Preview Stage */}
              <div className="lg:col-span-5 space-y-4">
                <div className="relative h-80 sm:h-96 rounded-2xl overflow-hidden border border-[#ec4899]/50 bg-[#09060f]">
                  <LiveEnvironmentStage
                    venueId={VenueId.AUDITION_STAGE}
                    unlockedUpgrades={unlockedUpgrades}
                  />
                  <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-lg bg-[#09070d]/85 border border-white/15 text-[10px] font-mono-num font-bold text-amber-300">
                      LIVE 2D CASTING PREVIEW · {newAge} YRS (18+ VERIFIED)
                    </span>
                    <button
                      type="button"
                      onClick={handleTestCreatorVoice}
                      className="px-2.5 py-1 rounded-lg bg-[#ec4899] text-white text-[11px] font-bold flex items-center gap-1"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>Test Voice</span>
                    </button>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 z-10 h-[88%] flex items-end justify-center pointer-events-none">
                    <div className="h-full w-64 flex items-end justify-center">
                      <AnimatedCastCharacter
                        key={`${selectedLookPreset.baseRigId}_${selectedColorSwatch.id}`}
                        characterId={selectedLookPreset.baseRigId}
                        stageSlot="solo"
                        activeSpeakerSlot="solo"
                        isFocusSpeaker={true}
                        isActivelySpeakingAudio={
                          speakingSpeakerId === selectedLookPreset.baseRigId
                        }
                        emotion="confident"
                        gesture="hands_on_hips"
                        seasonNumber={targetSeason}
                        venueId={VenueId.AUDITION_STAGE}
                        venueAccentHex={
                          selectedColorSwatch.previewHex || '#ec4899'
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-[#171124] border border-white/10 rounded-2xl p-4 space-y-2 text-xs">
                  <div className="font-extrabold text-white text-sm">
                    {newName.trim() || 'Your Custom Bad Girl'} · “{newMoniker}”
                  </div>
                  <div className="text-[#f472b6] font-semibold">
                    Age {newAge} · {newHometown} ·{' '}
                    {PERSONALITY_PROFILES[newPersonalityId]?.title}
                  </div>
                  <div className="text-slate-300">
                    <strong>Hair & Appearance:</strong> {selectedLookPreset.hairstyleLabel}
                  </div>
                  <div className="text-slate-300">
                    <strong>Outfit:</strong> {CUSTOM_OUTFIT_PRESETS[selectedOutfitIdx]} (
                    {selectedColorSwatch.label})
                  </div>
                </div>
              </div>

              {/* Right: Full Customization Controls */}
              <div className="lg:col-span-7 bg-[#171124] border border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <h3 className="text-lg font-extrabold text-white">
                        Create & Submit Original Bad Girl (18+)
                      </h3>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono-num font-extrabold bg-emerald-500/20 border border-emerald-400/50 text-emerald-300">
                        UNLIMITED CUSTOM SLOTS INCLUDED
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Every custom girl speaks with AI voice, animates smoothly in 2D, joins the shared roster, and can be cast in seasons or mid-season replacements!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoSpiceBio}
                    className="px-3 py-1.5 rounded-xl bg-[#271b3d] hover:bg-[#352452] border border-[#ec4899]/40 text-xs font-bold text-[#f472b6] flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Auto-Write Spicy Bio</span>
                  </button>
                </div>

                {creatorBanner && (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/50 text-xs font-bold text-emerald-200">
                    {creatorBanner}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Stage Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Destiny, Kira, Milan"
                      className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Badgirl Moniker
                    </label>
                    <input
                      type="text"
                      value={newMoniker}
                      onChange={(e) => setNewMoniker(e.target.value)}
                      placeholder="The Untouchable"
                      className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Age (18+ Adult Only)
                    </label>
                    <input
                      type="number"
                      min={18}
                      max={39}
                      value={newAge}
                      onChange={(e) =>
                        setNewAge(Math.max(18, Math.min(39, Number(e.target.value) || 18)))
                      }
                      className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white font-mono-num"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      City / Neighborhood
                    </label>
                    <input
                      type="text"
                      value={newHometown}
                      onChange={(e) => setNewHometown(e.target.value)}
                      className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Social Handle
                    </label>
                    <input
                      type="text"
                      value={newHandle}
                      onChange={(e) => setNewHandle(e.target.value)}
                      placeholder="@DestinyRunsIt"
                      className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Appearance & Hairstyle
                    </label>
                    <select
                      value={selectedAppearanceIdx}
                      onChange={(e) => setSelectedAppearanceIdx(Number(e.target.value))}
                      className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                    >
                      {APPEARANCE_RIG_PRESETS.map((p, idx) => (
                        <option key={p.id} value={idx}>
                          {p.hairstyleLabel} ({p.appearanceLabel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Signature Outfit Silhouette
                    </label>
                    <select
                      value={selectedOutfitIdx}
                      onChange={(e) => setSelectedOutfitIdx(Number(e.target.value))}
                      className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                    >
                      {CUSTOM_OUTFIT_PRESETS.map((o, idx) => (
                        <option key={o} value={idx}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Outfit Drip Color Swatches */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1.5">
                    Outfit Color Tint
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {DRIP_COLOR_SWATCHES.map((sw, idx) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setSelectedColorIdx(idx)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 ${
                          selectedColorIdx === idx
                            ? 'border-white bg-white/15 text-white'
                            : 'border-white/10 bg-[#0e0a16] text-slate-300'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: sw.previewHex }}
                        />
                        <span>{sw.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Personality & Attitude Archetype
                    </label>
                    <select
                      value={newPersonalityId}
                      onChange={(e) =>
                        setNewPersonalityId(e.target.value as PersonalityArchetypeId)
                      }
                      className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                    >
                      {Object.values(PERSONALITY_PROFILES).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} — {p.attitude.slice(0, 42)}...
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      AI Voice Identity
                    </label>
                    <select
                      value={newVoiceId}
                      onChange={(e) => setNewVoiceId(e.target.value)}
                      className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                    >
                      {Object.values(VOICE_PROFILES).map((vp) => (
                        <option key={vp.id} value={vp.id}>
                          {vp.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Dramatic Mansion Entrance Style
                  </label>
                  <select
                    value={newEntranceStyle}
                    onChange={(e) => setNewEntranceStyle(e.target.value)}
                    className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                  >
                    {ENTRANCE_STYLE_PRESETS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Background Story
                    </label>
                    <textarea
                      rows={2}
                      value={newBackstory}
                      onChange={(e) => setNewBackstory(e.target.value)}
                      className="w-full bg-[#0e0a16] border border-white/15 rounded-xl p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Audition Confessional & Competition Shade
                    </label>
                    <textarea
                      rows={2}
                      value={newShadeLine}
                      onChange={(e) => setNewShadeLine(e.target.value)}
                      className="w-full bg-[#0e0a16] border border-white/15 rounded-xl p-2.5 text-xs text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[46px] rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors bg-[#ec4899] hover:bg-[#db2777] text-white"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    Submit Custom Bad Girl to Season {targetSeason} Auditions &amp; Roster
                  </span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'fan_vote' && (
            <div className="space-y-5">
              <div className="bg-[#181126] border border-amber-400/40 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num font-bold text-amber-300">
                    <span>LIVE FAN FAVORITE CASTING POLL · SEASON {targetSeason}</span>
                    <span>·</span>
                    <span className="text-emerald-300">
                      UNLIMITED FAN FAVORITE BALLOTS
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-white">
                    Vote Which Auditioning Girl Earns the Fan Favorite Mansion Spot!
                  </h3>
                  <p className="text-xs text-slate-300">
                    The #1 Fan Favorite automatically secures an Official Season {targetSeason} Housemate Key and enters Episode 1 with boosted Popularity &amp; Reputation!
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {currentRecord.fanFavoriteWinnerId && (
                    <div className="px-4 py-2.5 rounded-xl bg-amber-400/15 border border-amber-300/50 text-xs font-extrabold text-amber-200 flex items-center gap-2">
                      <Crown className="w-4 h-4 text-amber-300" />
                      <span>
                        Current Leader:{' '}
                        {CAST_ROSTER[currentRecord.fanFavoriteWinnerId]?.name}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {fanLeaderboard.map((entry, idx) => {
                  const girl = CAST_ROSTER[entry.cid];
                  if (!girl) return null;
                  const isLeader = idx === 0;
                  return (
                    <div
                      key={entry.cid}
                      className={`rounded-2xl p-4 border bg-[#161022] flex items-center justify-between gap-3 ${
                        isLeader
                          ? 'border-amber-400 ring-1 ring-amber-400/50'
                          : 'border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="text-sm font-mono-num font-extrabold text-amber-300 w-6">
                          #{idx + 1}
                        </div>
                        <CastPortraitImg
                          characterId={girl.id}
                          alt={girl.name}
                          seasonNumber={targetSeason}
                          equippedOutfitId={relationships[girl.id]?.activeOutfitId}
                          fallbackSrc={getEffectivePortrait(
                            girl.id,
                            girl.portraitUrl,
                            girl.name,
                            girl.baseRigId
                          )}
                          className="w-12 h-14 rounded-xl object-cover object-top border border-white/15 shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold text-white truncate">
                              {girl.name}
                            </span>
                            {isLeader && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#120b1c] text-[9px] font-extrabold">
                                FAN FAVORITE
                              </span>
                            )}
                          </div>
                          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#ec4899] to-amber-400"
                              style={{ width: `${entry.pct}%` }}
                            />
                          </div>
                          <div className="text-[11px] font-mono-num text-slate-400">
                            {entry.votes.toLocaleString()} Fan Votes · {girl.moniker}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleVoteFanFavorite(entry.cid)}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shrink-0 bg-[#ec4899] hover:bg-[#db2777] text-white"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>Vote +150</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'announcement' && (
            <div className="space-y-5">
              {/* 2D Official Cast Reveal Stage */}
              <div className="relative h-72 sm:h-80 rounded-2xl overflow-hidden border border-amber-400/50 bg-[#09060f]">
                <LiveEnvironmentStage
                  venueId={VenueId.REUNION_STAGE}
                  unlockedUpgrades={unlockedUpgrades}
                />
                <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-lg bg-[#09070d]/90 border border-amber-400/50 text-xs font-mono-num font-extrabold text-amber-300">
                    OFFICIAL SEASON {targetSeason} CAST ANNOUNCEMENT · “{seasonMeta.title.toUpperCase()}”
                  </span>
                  <button
                    type="button"
                    onClick={handleRollOfficialAnnouncement}
                    className="px-3.5 py-1.5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>
                      {isRollingAnnouncement
                        ? 'Rolling Cast Introductions...'
                        : 'Play Official Cast Reveal'}
                    </span>
                  </button>
                </div>

                <div className="absolute inset-x-0 bottom-0 z-10 h-[86%] max-w-4xl mx-auto flex items-end justify-evenly gap-2 px-4 pointer-events-none overflow-visible">
                  {currentRecord.selectedCastIds.slice(0, 3).map((cid, idx) => {
                    const slot = idx === 0 ? 'left' : idx === 1 ? 'center' : 'right';
                    return (
                      <div key={cid} className="h-full flex-1 min-w-0 flex items-end justify-center overflow-visible">
                        <AnimatedCastCharacter
                          characterId={cid}
                          stageSlot={slot}
                          activeSpeakerSlot={
                            announcementIndex === idx ? slot : 'center'
                          }
                          isFocusSpeaker={speakingSpeakerId === cid}
                          isActivelySpeakingAudio={speakingSpeakerId === cid}
                          emotion="confident"
                          gesture="hands_on_hips"
                          seasonNumber={targetSeason}
                          venueId={VenueId.AUDITION_STAGE}
                          activeOutfitId={relationships[cid]?.activeOutfitId}
                          venueAccentHex="#eab308"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Official Selected Housemates Cards */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#f472b6]" />
                    <span>
                      Official Season {targetSeason} Mansion Housemates (
                      {currentRecord.selectedCastIds.length} Selected)
                    </span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('tapes')}
                    className="text-xs font-bold text-[#f472b6] hover:text-white"
                  >
                    Swap Contestants in Open Auditions →
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {currentRecord.selectedCastIds.map((cid, idx) => {
                    const girl = CAST_ROSTER[cid];
                    if (!girl) return null;
                    const isFanFav = currentRecord.fanFavoriteWinnerId === cid;
                    return (
                      <div
                        key={cid}
                        className="bg-[#171124] border border-emerald-400/45 rounded-2xl p-4 space-y-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <CastPortraitImg
                            characterId={girl.id}
                            alt={girl.name}
                            seasonNumber={targetSeason}
                            equippedOutfitId={relationships[girl.id]?.activeOutfitId}
                            fallbackSrc={getEffectivePortrait(
                              girl.id,
                              girl.portraitUrl,
                              girl.name,
                              girl.baseRigId
                            )}
                            className="w-14 h-16 rounded-xl object-cover object-top border border-emerald-400/50"
                          />
                          <div className="min-w-0">
                            <div className="text-[10px] font-mono-num font-bold text-emerald-300">
                              OFFICIAL HOUSEKEY #{idx + 1}
                            </div>
                            <div className="text-base font-extrabold text-white truncate">
                              {girl.name}
                            </div>
                            <div className="text-xs text-[#f472b6] truncate">
                              {girl.moniker}
                            </div>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-300 line-clamp-2">
                          {girl.attitudeSummary}
                        </p>
                        {isFanFav && (
                          <div className="text-[10px] font-extrabold text-amber-300">
                            👑 Voted Season Fan Favorite (+Popularity & +Reputation)
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (confirmCastLockRef.current) return;
                    confirmCastLockRef.current = true;
                    audioEngine.stopSpeech();
                    setIsRollingAnnouncement(false);
                    onConfirmSeasonCastAndStart(targetSeason, {
                      ...currentRecord,
                      castConfirmed: true,
                      announcedAt: 'Official Cast Revealed',
                    });
                  }}
                  className="w-full min-h-[50px] rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-xl transition-colors"
                >
                  <Play className="w-5 h-5" />
                  <span>
                    Confirm Official Cast & Launch Season {targetSeason} Episode 1 →
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
