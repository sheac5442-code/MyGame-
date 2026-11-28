import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Flame,
  Plus,
  ShieldAlert,
  Shuffle,
  Sparkles,
  UserCheck,
  Users,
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
  CAST_ROSTER,
  PERSONALITY_PROFILES,
  VOICE_PROFILES,
} from '../data/charactersAndVoices';
import { getEpisodesBySeason } from '../data/episodes';
import { VENUES } from '../data/venuesAndStore';
import { audioEngine } from '../services/audioAndVoice';
import { getEffectivePortrait } from '../services/customPortraitStorage';
import {
  CharacterId,
  CharacterRelationshipState,
  CustomBadGirlProfile,
  GenerationId,
  MidSeasonReplacementRecord,
  PendingReplacementTrigger,
  PersonalityArchetypeId,
  ReplacementSourceMode,
  VenueId,
} from '../types/game';
import { AnimatedCastCharacter } from './AnimatedCastCharacter';
import { CastPortraitImg } from './CastPortraitImg';
import { LiveEnvironmentStage } from './LiveEnvironmentStage';
import { useActionLock, useStageWatchdog } from '../utils/qaFailsafes';

interface HousemateReplacementModalProps {
  trigger: PendingReplacementTrigger;
  speakingSpeakerId: CharacterId | null;
  relationships: Record<CharacterId, CharacterRelationshipState>;
  unlockedUpgrades?: string[];
  customCharacters: CustomBadGirlProfile[];
  onCreateCustomBadGirl: (profile: CustomBadGirlProfile) => void;
  onFinalizeReplacement: (
    record: MidSeasonReplacementRecord,
    stance: 'alliance' | 'rivalry' | 'strategic',
    hostHousemateId: CharacterId
  ) => void;
  onClose: () => void;
}

type ReplacementStep = 'choose_source' | 'dramatic_entrance';

export const HousemateReplacementModal: React.FC<
  HousemateReplacementModalProps
> = ({
  trigger,
  speakingSpeakerId,
  relationships,
  unlockedUpgrades = [],
  customCharacters,
  onCreateCustomBadGirl,
  onFinalizeReplacement,
  onClose,
}) => {
  const [step, setStep] = useState<ReplacementStep>('choose_source');
  const [sourceTab, setSourceTab] = useState<
    'existing' | 'custom' | 'create_new' | 'surprise'
  >('existing');
  const [chosenReplacementId, setChosenReplacementId] =
    useState<CharacterId | null>(null);
  const [chosenMode, setChosenMode] =
    useState<ReplacementSourceMode>('existing_roster');
  const [beatIdx, setBeatIdx] = useState<number>(0);

  const REPLACEMENT_OWNER_KEY = 'housemate_replacement_modal';

  // Stop background speech on open, and only stop our own speech on unmount so the next scene is never silenced
  useEffect(() => {
    audioEngine.stopSpeech();
    return () => {
      audioEngine.stopSpeechIfOwner(REPLACEMENT_OWNER_KEY);
    };
  }, []);

  // Inline Brand-New Girl Creator State
  const [newName, setNewName] = useState('');
  const [newMoniker, setNewMoniker] = useState('The Mid-Season Bombshell');
  const [newAge, setNewAge] = useState<number>(24);
  const [newHometown, setNewHometown] = useState('Miami, FL');
  const [lookIdx, setLookIdx] = useState<number>(2);
  const [outfitIdx, setOutfitIdx] = useState<number>(0);
  const [colorIdx, setColorIdx] = useState<number>(1);
  const [personalityId, setPersonalityId] =
    useState<PersonalityArchetypeId>('the_sassy_girl');
  const [voiceId, setVoiceId] = useState<string>('voice_the_sassy_girl_f');
  const [backstory, setBackstory] = useState(
    'Called in mid-season by executive producers to shake up every comfortable alliance in Baddies to Boardrooms.'
  );
  const [entranceStyle, setEntranceStyle] = useState(ENTRANCE_STYLE_PRESETS[1]);

  const normalizeCastId = (cid: CharacterId): CharacterId => {
    const stripped = String(cid || '').replace(/^audition_/, '') as CharacterId;
    const effective = CAST_ROSTER[stripped] ? stripped : cid;
    if (effective === 'nylah') return 'amara';
    if (effective === 'shea' || effective === 'tyshea') return 'monique';
    if (effective === 'roxanne') return 'roxie';
    if (effective === 'india') return 'tiana';
    if (effective === 'sienna') return 'diamond';
    return effective;
  };

  const eliminatedId = normalizeCastId(trigger.eliminatedCharacterId);
  const eliminatedMember = CAST_ROSTER[eliminatedId] || CAST_ROSTER.saige;

  // Determine active remaining housemates in this season so the replacement interacts directly with them!
  const remainingHousemates = useMemo(() => {
    const seasonEp =
      getEpisodesBySeason(trigger.seasonNumber)[
        Math.max(0, trigger.episodeInSeason - 1)
      ] || getEpisodesBySeason(trigger.seasonNumber)[0];
    const activeFromSeason = Array.from(
      new Set((seasonEp?.activeCharacters || ['carmen', 'jayda', 'nyx']).map(normalizeCastId))
    ).filter(
      (cid) => cid !== 'narrator' && cid !== eliminatedId && !relationships[cid]?.eliminated
    );
    if (activeFromSeason.length >= 2) return activeFromSeason;
    return BUILT_IN_CAST_IDS.map(normalizeCastId).filter(
      (cid) => cid !== eliminatedId && !relationships[cid]?.eliminated
    ).slice(0, 3);
  }, [relationships, eliminatedId, trigger.episodeInSeason, trigger.seasonNumber]);

  const welcomerId = remainingHousemates[0] || 'carmen';
  const testerId = remainingHousemates[1] || 'jayda';
  const welcomer = CAST_ROSTER[welcomerId] || CAST_ROSTER.carmen;
  const tester = CAST_ROSTER[testerId] || CAST_ROSTER.jayda;

  const eligibleExistingIds = useMemo(() => {
    const activeSet = new Set(remainingHousemates);
    return [
      ...AUDITION_CHALLENGER_PROFILES.map((c) => c.id),
      ...BUILT_IN_CAST_IDS,
    ].filter(
      (cid) =>
        cid !== trigger.eliminatedCharacterId &&
        !activeSet.has(cid) &&
        Boolean(CAST_ROSTER[cid])
    );
  }, [remainingHousemates, trigger.eliminatedCharacterId]);

  const replacementMember = chosenReplacementId
    ? CAST_ROSTER[chosenReplacementId] || CAST_ROSTER.diamond
    : CAST_ROSTER.diamond;

  const entranceBeats = useMemo(() => {
    if (!chosenReplacementId) return [];
    const rep = CAST_ROSTER[chosenReplacementId] || CAST_ROSTER.diamond;
    const script = getAuditionConfessionalScript(chosenReplacementId);
    const isSurprise = chosenMode === 'surprise_replacement';

    return [
      {
        speakerId: chosenReplacementId,
        isConfessional: false,
        emotion: 'confident' as const,
        gesture: 'hands_on_hips' as const,
        label: isSurprise
          ? `SURPRISE REPLACEMENT ENTRANCE · ${rep.entranceStyle || script.entranceDescription}`
          : `DRAMATIC FOYER ENTRANCE · ${rep.entranceStyle || script.entranceDescription}`,
        text: isSurprise
          ? `Ding-dong, ladies—SURPRISE! While y’all were still sweeping up after ${eliminatedMember.name}’s elimination, producers handed ME the open mansion key! I’m ${rep.name} from ${rep.hometown}, and nobody’s crown is safe anymore!`
          : `Step aside, security—I got my own bags and my own motion! I’m ${rep.name}, ${rep.age} out of ${rep.hometown}! ${eliminatedMember.name} couldn’t survive the heat, so I’m moving straight into her suite!`,
      },
      {
        speakerId: testerId,
        isConfessional: false,
        emotion: 'suspicious' as const,
        gesture: 'pointing' as const,
        label: `HOUSEMATE SIZING HER UP`,
        text: `Hold up, ${rep.name}! ${eliminatedMember.name}’s suitcase barely cleared the driveway and you’re already claiming rooms?! Don’t think walking in mid-season gives you a free pass in Season ${trigger.seasonNumber}!`,
      },
      {
        speakerId: welcomerId,
        isConfessional: false,
        emotion: 'scheming' as const,
        gesture: 'leaning_in' as const,
        label: `ALLIANCE SHIFT IN THE FOYER`,
        text: `Wait a minute, ${tester.name}—let her talk! With ${eliminatedMember.name} gone, ${rep.name}’s vote changes every single alliance in this house. Let’s hear whose side she’s really on!`,
      },
      {
        speakerId: chosenReplacementId,
        isConfessional: true,
        emotion: 'laughing' as const,
        gesture: 'clapping_back' as const,
        label: `REPLACEMENT CONFESSIONAL`,
        text: `${script.introLine} And tell ${tester.name} I didn’t come here to ask permission—how we move tonight sets the tone for the rest of Season ${trigger.seasonNumber}!`,
      },
    ];
  }, [
    chosenMode,
    chosenReplacementId,
    eliminatedMember.name,
    tester.name,
    testerId,
    trigger.seasonNumber,
    welcomerId,
  ]);

  // Speak each beat of the Dramatic Replacement Entrance automatically
  useEffect(() => {
    if (step !== 'dramatic_entrance' || !chosenReplacementId) return;
    const current = entranceBeats[beatIdx];
    if (!current) return;
    const speaker = CAST_ROSTER[current.speakerId] || CAST_ROSTER.carmen;
    const vp =
      VOICE_PROFILES[
        relationships[current.speakerId]?.voiceProfileId || speaker.voiceProfileId
      ] || VOICE_PROFILES.voice_the_boss_f;

    audioEngine.speakCharacterLine({
      speakerId: current.speakerId,
      text: current.text,
      voiceProfile: vp,
      voiceDirection: current.label,
      ownerKey: REPLACEMENT_OWNER_KEY,
      lineLockKey: `replacement_${chosenReplacementId}_${beatIdx}_${current.text}`,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, beatIdx, chosenReplacementId]);

  const startEntranceWithCharacter = (
    cid: CharacterId,
    mode: ReplacementSourceMode
  ) => {
    audioEngine.playDramaStinger();
    setChosenReplacementId(cid);
    setChosenMode(mode);
    setBeatIdx(0);
    setStep('dramatic_entrance');
  };

  const handleCreateAndEnterNow = (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (now < createLockRef.current) return;
    createLockRef.current = now + 700;
    const cleanName = newName.trim() || 'Sierra';
    const look = APPEARANCE_RIG_PRESETS[lookIdx] || APPEARANCE_RIG_PRESETS[0];
    const swatch = DRIP_COLOR_SWATCHES[colorIdx] || DRIP_COLOR_SWATCHES[1];
    const gen: GenerationId =
      trigger.seasonNumber <= 7
        ? 1
        : trigger.seasonNumber <= 14
          ? 2
          : trigger.seasonNumber <= 20
            ? 3
            : 4;
    const cid: CharacterId = `custom_rep_${Date.now()}`;

    const profile: CustomBadGirlProfile = {
      id: cid,
      name: cleanName,
      moniker: newMoniker.trim() || 'The Mid-Season Bombshell',
      handle: `@${cleanName.replace(/[^a-zA-Z0-9]/g, '')}VIP`,
      age: Math.max(18, Math.min(39, Math.round(newAge || 24))),
      hometown: newHometown.trim() || 'Miami, FL',
      generation: gen,
      baseRigId: look.baseRigId,
      appearanceLabel: look.appearanceLabel,
      hairstyleLabel: look.hairstyleLabel,
      outfitStyleLabel: CUSTOM_OUTFIT_PRESETS[outfitIdx] || CUSTOM_OUTFIT_PRESETS[0],
      customOutfitTintHex: swatch.hex,
      personalityId,
      attitudeSummary: PERSONALITY_PROFILES[personalityId]?.attitude || 'Bold, confident, and ready for the spotlight.',
      voiceProfileId: voiceId,
      backstory: backstory.trim(),
      entranceStyle,
      catchphrase: `${cleanName} just walked in and the whole season shifted!`,
      auditionWhyBelong: `Producers called ${cleanName} because this house needed real fire after ${eliminatedMember.name} packed her bags!`,
      auditionShadeLine: `Anybody comfortable in their alliance better wake up right now!`,
      createdAt: `Season ${trigger.seasonNumber} Mid-Season Replacement`,
    };

    onCreateCustomBadGirl(profile);
    startEntranceWithCharacter(cid, 'new_created');
  };

  const handleTriggerSurpriseReplacement = () => {
    const surprisePool = [
      ...customCharacters.map((c) => c.id),
      ...AUDITION_CHALLENGER_PROFILES.map((c) => c.id),
      ...eligibleExistingIds,
    ].filter(
      (cid) =>
        cid !== trigger.eliminatedCharacterId &&
        !remainingHousemates.includes(cid)
    );
    const randomPick =
      surprisePool[Math.floor(Math.random() * surprisePool.length)] ||
      AUDITION_CHALLENGER_PROFILES[0].id;
    startEntranceWithCharacter(randomPick, 'surprise_replacement');
  };

  const createLockRef = useRef<number>(0);
  const finalizedRef = useRef<boolean>(false);
  const { runLocked } = useActionLock(350);

  // 10-second soft-lock watchdog on mid-season replacement entrance beats
  const { stalled: isReplacementBeatStalled } = useStageWatchdog(
    `${step}:${beatIdx}`,
    step === 'dramatic_entrance' && beatIdx < entranceBeats.length - 1,
    10000
  );

  const handleLockFirstNightStance = (
    stance: 'alliance' | 'rivalry' | 'strategic'
  ) => {
    if (!chosenReplacementId || finalizedRef.current) return;
    finalizedRef.current = true;
    audioEngine.stopSpeech();
    audioEngine.playCashChime();
    const record: MidSeasonReplacementRecord = {
      id: `rep_${trigger.seasonNumber}_${Date.now()}`,
      seasonNumber: trigger.seasonNumber,
      triggeredAfterEpisodeInSeason: trigger.episodeInSeason,
      eliminatedCharacterId: trigger.eliminatedCharacterId,
      replacementCharacterId: chosenReplacementId,
      mode: chosenMode,
      entranceStance: stance,
      createdAt: `Season ${trigger.seasonNumber} Ep ${trigger.episodeInSeason}`,
    };
    onFinalizeReplacement(
      record,
      stance,
      stance === 'rivalry' ? testerId : welcomerId
    );
  };

  const currentBeat = entranceBeats[beatIdx];

  return (
    <div className="fixed inset-0 z-50 bg-[#09070d]/95 flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-5xl max-h-[94dvh] bg-[#110d19] border border-[#ec4899]/55 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-[#0c0814]">
          <div>
            <div className="text-[11px] font-mono-num font-extrabold text-[#f472b6] uppercase tracking-wider">
              MID-SEASON HOUSEMATE REPLACEMENT · SEASON {trigger.seasonNumber}
            </div>
            <h2 className="text-base sm:text-xl font-extrabold text-white">
              {eliminatedMember.name} Was Eliminated — Decide Who Replaces Her in the Mansion!
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.stopSpeech();
              onClose();
            }}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#1b1329] border border-white/10 text-slate-300 hover:bg-rose-600 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {step === 'choose_source' ? (
            <div className="space-y-5">
              {/* 4 Replacement Path Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSourceTab('existing')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    sourceTab === 'existing'
                      ? 'bg-[#ec4899] border-[#ec4899] text-white'
                      : 'bg-[#181126] border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  <Users className="w-4 h-4 mb-1" />
                  <div className="text-xs font-extrabold">1. Existing Roster</div>
                  <div className="text-[10px] opacity-85">Pick from franchise cast</div>
                </button>

                <button
                  type="button"
                  onClick={() => setSourceTab('custom')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    sourceTab === 'custom'
                      ? 'bg-[#ec4899] border-[#ec4899] text-white'
                      : 'bg-[#181126] border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  <UserCheck className="w-4 h-4 mb-1" />
                  <div className="text-xs font-extrabold">
                    2. Your Custom Girls ({customCharacters.length})
                  </div>
                  <div className="text-[10px] opacity-85">Send in a saved creation</div>
                </button>

                <button
                  type="button"
                  onClick={() => setSourceTab('create_new')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    sourceTab === 'create_new'
                      ? 'bg-[#ec4899] border-[#ec4899] text-white'
                      : 'bg-[#181126] border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  <Plus className="w-4 h-4 mb-1" />
                  <div className="text-xs font-extrabold">3. Create New Girl</div>
                  <div className="text-[10px] opacity-85">Design a bombshell now</div>
                </button>

                <button
                  type="button"
                  onClick={() => setSourceTab('surprise')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    sourceTab === 'surprise'
                      ? 'bg-amber-400 border-amber-300 text-[#120b1c]'
                      : 'bg-[#181126] border-amber-400/40 text-amber-200 hover:border-amber-300'
                  }`}
                >
                  <Shuffle className="w-4 h-4 mb-1" />
                  <div className="text-xs font-extrabold">4. Surprise Replacement!</div>
                  <div className="text-[10px] opacity-85">Unannounced doorbell twist</div>
                </button>
              </div>

              {sourceTab === 'existing' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {eligibleExistingIds.map((cid) => {
                    const girl = CAST_ROSTER[cid];
                    if (!girl) return null;
                    return (
                      <div
                        key={cid}
                        className="bg-[#171124] border border-white/10 hover:border-[#ec4899] rounded-2xl p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <CastPortraitImg
                            characterId={girl.id}
                            alt={girl.name}
                            seasonNumber={trigger.seasonNumber}
                            equippedOutfitId={relationships[girl.id]?.activeOutfitId}
                            fallbackSrc={getEffectivePortrait(
                              girl.id,
                              girl.portraitUrl,
                              girl.name,
                              girl.baseRigId
                            )}
                            className="w-14 h-16 rounded-xl object-cover object-top border border-white/15 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-extrabold text-white truncate">
                                {girl.name}
                              </span>
                              {girl.isAuditionChallenger && (
                                <span className="px-1.5 py-0.5 rounded bg-purple-500/25 text-purple-200 text-[9px] font-bold">
                                  CHALLENGER
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#f472b6] truncate">
                              {girl.moniker}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {girl.hometown} · Age {girl.age}
                            </div>
                          </div>
                        </div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {girl.attitudeSummary}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            startEntranceWithCharacter(cid, 'existing_roster')
                          }
                          className="w-full min-h-[38px] rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white text-xs font-extrabold"
                        >
                          Send {girl.name} Into the Mansion →
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {sourceTab === 'custom' && (
                <div>
                  {customCharacters.length === 0 ? (
                    <div className="bg-[#171124] border border-dashed border-[#ec4899]/50 rounded-2xl p-6 text-center space-y-3">
                      <p className="text-sm text-slate-300">
                        You haven’t saved any custom Bad Girls yet—create one right now to send her straight into the mansion!
                      </p>
                      <button
                        type="button"
                        onClick={() => setSourceTab('create_new')}
                        className="px-4 py-2.5 rounded-xl bg-[#ec4899] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Create Brand-New Replacement Girl</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {customCharacters.map((c) => {
                        const girl = CAST_ROSTER[c.id];
                        if (!girl) return null;
                        return (
                          <div
                            key={c.id}
                            className="bg-[#171124] border border-amber-400/40 rounded-2xl p-4 flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-center gap-3">
                              <CastPortraitImg
                                characterId={girl.id}
                                alt={girl.name}
                                seasonNumber={trigger.seasonNumber}
                                equippedOutfitId={relationships[girl.id]?.activeOutfitId}
                                fallbackSrc={getEffectivePortrait(
                                  girl.id,
                                  girl.portraitUrl,
                                  girl.name,
                                  girl.baseRigId
                                )}
                                className="w-14 h-16 rounded-xl object-cover object-top border border-amber-400/50"
                              />
                              <div className="min-w-0">
                                <div className="text-sm font-extrabold text-white truncate">
                                  {girl.name}, {girl.age}
                                </div>
                                <div className="text-xs text-amber-300 truncate">
                                  {girl.moniker}
                                </div>
                                <div className="text-[11px] text-slate-400 truncate">
                                  {girl.hometown}
                                </div>
                              </div>
                            </div>
                            <p className="text-xs text-slate-300 line-clamp-2">
                              {c.backstory}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                startEntranceWithCharacter(c.id, 'custom_created')
                              }
                              className="w-full min-h-[38px] rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white text-xs font-extrabold"
                            >
                              Enter Mansion as {girl.name} →
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {sourceTab === 'create_new' && (
                <form
                  onSubmit={handleCreateAndEnterNow}
                  className="bg-[#171124] border border-white/10 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold text-white">
                      Design Brand-New Replacement Housemate (18+)
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono-num font-extrabold bg-emerald-500/20 border border-emerald-400/50 text-emerald-300">
                      UNLIMITED CUSTOM SLOTS INCLUDED
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="e.g. Bianca"
                        className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Moniker
                      </label>
                      <input
                        type="text"
                        value={newMoniker}
                        onChange={(e) => setNewMoniker(e.target.value)}
                        className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Age (18+)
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
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Hometown
                      </label>
                      <input
                        type="text"
                        value={newHometown}
                        onChange={(e) => setNewHometown(e.target.value)}
                        className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Appearance & Hairstyle
                      </label>
                      <select
                        value={lookIdx}
                        onChange={(e) => setLookIdx(Number(e.target.value))}
                        className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                      >
                        {APPEARANCE_RIG_PRESETS.map((p, idx) => (
                          <option key={p.id} value={idx}>
                            {p.hairstyleLabel}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Outfit & Color
                      </label>
                      <select
                        value={outfitIdx}
                        onChange={(e) => setOutfitIdx(Number(e.target.value))}
                        className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                      >
                        {CUSTOM_OUTFIT_PRESETS.map((o, idx) => (
                          <option key={o} value={idx}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Drip Color Tint
                      </label>
                      <select
                        value={colorIdx}
                        onChange={(e) => setColorIdx(Number(e.target.value))}
                        className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                      >
                        {DRIP_COLOR_SWATCHES.map((sw, idx) => (
                          <option key={sw.id} value={idx}>
                            {sw.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Personality Attitude
                      </label>
                      <select
                        value={personalityId}
                        onChange={(e) =>
                          setPersonalityId(e.target.value as PersonalityArchetypeId)
                        }
                        className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white"
                      >
                        {Object.values(PERSONALITY_PROFILES).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Voice Identity
                      </label>
                      <select
                        value={voiceId}
                        onChange={(e) => setVoiceId(e.target.value)}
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
                      Entrance Style & Backstory
                    </label>
                    <select
                      value={entranceStyle}
                      onChange={(e) => setEntranceStyle(e.target.value)}
                      className="w-full min-h-[40px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-xs text-white mb-2"
                    >
                      {ENTRANCE_STYLE_PRESETS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <textarea
                      rows={2}
                      value={backstory}
                      onChange={(e) => setBackstory(e.target.value)}
                      className="w-full bg-[#0e0a16] border border-white/15 rounded-xl p-2.5 text-xs text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[46px] rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 bg-[#ec4899] hover:bg-[#db2777] text-white"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Create &amp; Launch Dramatic Mansion Entrance →</span>
                  </button>
                </form>
              )}

              {sourceTab === 'surprise' && (
                <div className="bg-gradient-to-br from-[#261338] to-[#140d21] border border-amber-400/50 rounded-2xl p-6 text-center space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-400/20 text-amber-300 text-xs font-mono-num font-extrabold">
                    <Shuffle className="w-4 h-4" />
                    <span>UNANNOUNCED PRODUCER TWIST</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-white">
                    Ring the Mansion Doorbell: Surprise Replacement!
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
                    Nobody in the house knows who’s outside! Trigger an unscripted mystery entrance where a surprise girl unexpectedly walks straight through the Grand Foyer doors after {eliminatedMember.name}’s elimination!
                  </p>
                  <button
                    type="button"
                    onClick={handleTriggerSurpriseReplacement}
                    className="min-h-[48px] px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#120b1c] font-extrabold text-sm inline-flex items-center gap-2 shadow-xl"
                  >
                    <Flame className="w-4 h-4" />
                    <span>Open the Mansion Doors Now!</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* STEP 2: DRAMATIC 2D ILLUSTRATED ENTRANCE SCENE + FIRST-NIGHT ALLIANCE/RIVALRY DECISION */
            <div className="space-y-4">
              <div className="relative h-72 sm:h-80 rounded-2xl overflow-hidden border border-[#ec4899]/50 bg-[#09060f]">
                <LiveEnvironmentStage
                  venueId={VenueId.GRAND_FOYER}
                  isConfessional={Boolean(currentBeat?.isConfessional)}
                  unlockedUpgrades={unlockedUpgrades}
                />

                <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-[#09070d]/85 border border-[#ec4899]/50 text-[10px] font-mono-num font-extrabold text-[#f472b6]">
                    {currentBeat?.label}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#09070d]/85 text-[10px] font-mono-num font-bold text-slate-300">
                    Scene Beat {beatIdx + 1} / {entranceBeats.length}
                  </span>
                </div>

                <div className="absolute inset-x-0 bottom-0 z-10 h-[88%] max-w-4xl mx-auto flex items-end justify-center px-4 pointer-events-none">
                  {currentBeat?.isConfessional ? (
                    <div className="h-full w-56 sm:w-64 flex items-end justify-center">
                      <AnimatedCastCharacter
                        characterId={replacementMember.id}
                        stageSlot="solo"
                        activeSpeakerSlot="solo"
                        isFocusSpeaker={true}
                        isActivelySpeakingAudio={
                          speakingSpeakerId === replacementMember.id
                        }
                        emotion={currentBeat.emotion}
                        gesture={currentBeat.gesture}
                        seasonNumber={trigger.seasonNumber}
                        venueId={VenueId.GRAND_FOYER}
                        isConfessional={Boolean(currentBeat?.isConfessional)}
                        activeOutfitId={relationships[replacementMember.id]?.activeOutfitId}
                        venueAccentHex={VENUES[VenueId.GRAND_FOYER].neonPrimary}
                      />
                    </div>
                  ) : (
                    <div className="h-full w-full flex items-end justify-evenly gap-1 sm:gap-4 overflow-visible">
                      {[welcomerId, replacementMember.id, testerId].map(
                        (cid, idx) => {
                          const slot =
                            idx === 0 ? 'left' : idx === 1 ? 'center' : 'right';
                          const normSpeaker = speakingSpeakerId ? normalizeCastId(speakingSpeakerId) : null;
                          const beatSpeaker = currentBeat?.speakerId ? normalizeCastId(currentBeat.speakerId) : null;
                          return (
                            <div
                              key={cid}
                              className="h-full flex-1 min-w-0 flex items-end justify-center overflow-visible"
                            >
                              <AnimatedCastCharacter
                                characterId={cid}
                                stageSlot={slot}
                                activeSpeakerSlot={
                                  beatSpeaker === cid ? slot : 'center'
                                }
                                isFocusSpeaker={beatSpeaker === cid}
                                isActivelySpeakingAudio={normSpeaker === cid}
                                emotion={
                                  beatSpeaker === cid
                                    ? currentBeat.emotion
                                    : 'suspicious'
                                }
                                gesture={
                                  beatSpeaker === cid
                                    ? currentBeat.gesture
                                    : 'hands_on_hips'
                                }
                                eliminated={false}
                                seasonNumber={trigger.seasonNumber}
                                venueId={VenueId.GRAND_FOYER}
                                isConfessional={Boolean(currentBeat?.isConfessional)}
                                activeOutfitId={relationships[cid]?.activeOutfitId}
                                venueAccentHex={
                                  VENUES[VenueId.GRAND_FOYER].neonPrimary
                                }
                              />
                            </div>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Dialogue Box */}
              {currentBeat && (
                <div className="bg-[#161022] border border-white/15 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-[240px]">
                    <div className="text-xs font-extrabold text-[#f472b6]">
                      {CAST_ROSTER[currentBeat.speakerId]?.name.toUpperCase()} ·{' '}
                      {CAST_ROSTER[currentBeat.speakerId]?.moniker}
                    </div>
                    <p className="text-xs sm:text-sm text-white leading-relaxed">
                      “{currentBeat.text.replace(/<[^>]+>/g, '')}”
                    </p>
                  </div>

                  {beatIdx < entranceBeats.length - 1 && (
                    <button
                      type="button"
                      onClick={() => runLocked(() => setBeatIdx((i) => i + 1))}
                      className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-extrabold shrink-0 transition-colors ${
                        isReplacementBeatStalled
                          ? 'bg-amber-400 hover:bg-amber-300 text-[#120b1c] ring-2 ring-amber-200/70'
                          : 'bg-[#ec4899] hover:bg-[#db2777] text-white'
                      }`}
                    >
                      {isReplacementBeatStalled
                        ? `Force Next (${beatIdx + 2}/${entranceBeats.length}) →`
                        : `Next Reaction (${beatIdx + 2}/${entranceBeats.length}) →`}
                    </button>
                  )}
                </div>
              )}

              {/* First-Night Impact Decision (Always accessible or highlighted on Beat 4) */}
              <div className="bg-[#181126] border border-[#ec4899]/50 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="text-xs font-mono-num font-extrabold text-amber-300 uppercase">
                  DECIDE HOW {replacementMember.name.toUpperCase()}’S ARRIVAL SHAKES UP SEASON {trigger.seasonNumber}:
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => handleLockFirstNightStance('alliance')}
                    className="text-left p-3.5 rounded-xl bg-[#1f1330] hover:bg-[#2c1945] border border-emerald-400/40 hover:border-emerald-400 space-y-1.5 transition-all"
                  >
                    <div className="text-[11px] font-extrabold text-emerald-300 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>FORM POWER ALLIANCE</span>
                    </div>
                    <div className="text-xs font-bold text-white">
                      Lock Day-One Pact With {welcomer.name}
                    </div>
                    <p className="text-[11px] text-slate-300">
                      +18 Friendship, +16 Trust, +15 Loyalty & Official Alliance in upcoming episodes.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLockFirstNightStance('rivalry')}
                    className="text-left p-3.5 rounded-xl bg-[#1f1330] hover:bg-[#2c1945] border border-rose-400/40 hover:border-rose-400 space-y-1.5 transition-all"
                  >
                    <div className="text-[11px] font-extrabold text-rose-300 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" />
                      <span>IGNITE FRONT-DOOR FEUD</span>
                    </div>
                    <div className="text-xs font-bold text-white">
                      Check {tester.name} Right in the Foyer
                    </div>
                    <p className="text-[11px] text-slate-300">
                      +22 Rivalry with {tester.name}, +18 House Drama & explosive episode tension.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLockFirstNightStance('strategic')}
                    className="text-left p-3.5 rounded-xl bg-[#1f1330] hover:bg-[#2c1945] border border-amber-400/40 hover:border-amber-400 space-y-1.5 transition-all"
                  >
                    <div className="text-[11px] font-extrabold text-amber-300 flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>SWING-VOTE STRATEGIST</span>
                    </div>
                    <div className="text-xs font-bold text-white">
                      Keep {replacementMember.name} Independent (+$20K)
                    </div>
                    <p className="text-[11px] text-slate-300">
                      +15 Reputation, +14 Business Partnership & +$20,000 Producer Bonus.
                    </p>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
