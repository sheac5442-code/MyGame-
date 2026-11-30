import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Mic,
  Play,
  Sparkles,
  UserCheck,
  UserMinus,
  X,
} from 'lucide-react';
import {
  CAST_IDS,
  CAST_ROSTER,
  PERSONALITY_PROFILES,
  pickContextualCharacterLine,
  VOICE_PROFILES,
} from '../data/charactersAndVoices';
import {
  CANONICAL_GRADUATION_REASONS,
  CANONICAL_GRADUATION_SEASONS,
  CANONICAL_RETURN_SEASONS,
} from '../data/auditionsAndCastingData';
import { audioEngine } from '../services/audioAndVoice';
import { getEffectivePortrait } from '../services/customPortraitStorage';
import {
  DEFAULT_BACKGROUND_IMAGE,
  handleLocalImageError,
} from '../services/localAssetLoader';
import { CastPortraitImg } from './CastPortraitImg';
import {
  CharacterId,
  CharacterRelationshipState,
  UserConfession,
} from '../types/game';
import { enforceMildProfanityFilter } from '../utils/dialogueContentFilter';
import { useActionLock } from '../utils/qaFailsafes';

interface EliminationAndConfessionalModalProps {
  initialTab: 'elimination' | 'confessional';
  activeSeason?: number;
  activeSeasonCastIds?: CharacterId[];
  relationships: Record<CharacterId, CharacterRelationshipState>;
  userConfessions: UserConfession[];
  onEliminateCharacter: (charId: CharacterId) => void;
  onReinstateCharacter: (charId: CharacterId) => void;
  onOpenReplacementForEliminated?: (eliminatedCharId: CharacterId) => void;
  onSaveAndPlayConfession: (confession: UserConfession) => void;
  onClose: () => void;
}

export const EliminationAndConfessionalModal: React.FC<
  EliminationAndConfessionalModalProps
> = ({
  initialTab,
  activeSeason = 1,
  activeSeasonCastIds = [],
  relationships,
  userConfessions,
  onEliminateCharacter,
  onReinstateCharacter,
  onOpenReplacementForEliminated,
  onSaveAndPlayConfession,
  onClose,
}) => {
  const [tab, setTab] = useState<'elimination' | 'confessional'>(initialTab);
  const [selectedNominee, setSelectedNominee] = useState<CharacterId>(
    activeSeasonCastIds[0] || 'saige'
  );

  const isWentHomeForSeason = (id: CharacterId): boolean => {
    const rel = relationships[id];
    if (rel?.eliminated) return false;
    if (rel?.returned) return false;
    if (rel?.homeStatus === 'went_home') return true;
    const gradSeason = rel?.leftSeason ?? CANONICAL_GRADUATION_SEASONS[id];
    const returnSeasons = CANONICAL_RETURN_SEASONS[id];
    return (
      gradSeason !== undefined &&
      activeSeason > gradSeason &&
      !returnSeasons?.includes(activeSeason)
    );
  };

  // Confessional Upload Form — sort active season cast first on Chopping Block (excluding narrator, husbands, eliminated & went-home alumni)
  const activeHouseGirls = [
    ...CAST_IDS.filter(
      (id) =>
        id !== 'narrator' &&
        CAST_ROSTER[id]?.role !== 'husband' &&
        !relationships[id]?.eliminated &&
        !isWentHomeForSeason(id)
    ),
  ].sort((a, b) => {
    const aIn = activeSeasonCastIds.includes(a) ? 0 : 1;
    const bIn = activeSeasonCastIds.includes(b) ? 0 : 1;
    return aIn - bIn;
  });
  const eliminatedGirls = CAST_IDS.filter((id) => id !== 'narrator' && relationships[id]?.eliminated);
  const wentHomeAlumni = CAST_IDS.filter(
    (id) => id !== 'narrator' && CAST_ROSTER[id]?.role !== 'husband' && isWentHomeForSeason(id)
  );

  const [confessGirl, setConfessGirl] = useState<CharacterId>(
    activeHouseGirls[0] || 'carmen'
  );
  const [confessTitle, setConfessTitle] = useState('Unfiltered Post-Elimination Tea');
  const [confessText, setConfessText] = useState('');
  const [uploadedPreview, setUploadedPreview] = useState<string | undefined>(undefined);
  const [isGeneratingRoast, setIsGeneratingRoast] = useState(false);
  const [confessNotice, setConfessNotice] = useState<string | null>(null);
  const actionLockRef = useRef<number>(0);
  const lastSpokenLineKeyRef = useRef<string>('');
  const draftSpeechCounterRef = useRef<number>(0);
  const relationshipsRef = useRef(relationships);
  const activeHouseGirlsRef = useRef(activeHouseGirls);
  relationshipsRef.current = relationships;
  activeHouseGirlsRef.current = activeHouseGirls;
  const { runLocked } = useActionLock(400);

  // Automatically speak the selected nominee's survival plea when viewing the Chopping Block
  useEffect(() => {
    if (tab !== 'elimination' || !selectedNominee) return;
    const cid = selectedNominee;
    const currentLineKey = `${activeSeason}-elimination-chopping_block-${cid}`;
    if (lastSpokenLineKeyRef.current === currentLineKey) return;

    const member = CAST_ROSTER[cid];
    const rel = relationshipsRef.current[cid];
    if (!member || !rel || rel.eliminated) return;
    lastSpokenLineKeyRef.current = currentLineKey;

    const vp = VOICE_PROFILES[rel.voiceProfileId] || VOICE_PROFILES[member.voiceProfileId];
    const pleaLines: Record<string, string> = {
      carmen:
        'Vote ME out?! Girl, please—without Carmen on this feed, your damn views drop to public-access weather channel!',
      jayda:
        'Put my name on that ballot and I’m airing everybody’s dirty-ass leaked DMs at the Episode 12 Reunion!',
      saige:
        'Keep me around and I guarantee our crew runs the next three votes. Do the damn math.',
      nyx:
        'If y’all vote me out, who the hell is gonna roast Carmen’s contour at 2 AM?! Keep the comedy alive!',
      priya:
        'Voting out 2.4 million followers? Bad for aesthetics, worse for your damn brand deals, darling.',
      zena:
        'I kept it solid from Day One. Vote out the fake-ass snakes, not the real ones.',
      amara:
        'Nylah NyNy brings real motion and real checks here—eliminating me is dumb-ass business for the whole mansion!',
      monique:
        'Baby, I built the blueprint for this mansion! Vote an OG out and watch this whole house go to hell.',
      keisha:
        'Write my name down if you feeling bold—just know we settling every damn receipt face-to-face on that Reunion Stage!',
      valentina:
        'Eliminate me?! Darling, the cameras follow MY ass from the foyer straight to the yacht!',
      diamond:
        'Wait, wait—keep me in and I’ll expose which shady bitch has secretly been recording conversations in the kitchen!',
      lexi:
        'Gen 2 runs the algorithm now! Send me home and my livestream tonight pulls triple your damn episode ratings!',
      tiana:
        'I own half the VIP partnerships funding this cast trip—voting me out only screws up your own damn bag.',
      zuri:
        'My auntie Tyshea taught me every mansion rule in the book. Keep me here and we take the crown together.',
      chanel:
        'I haven’t even opened my second archive vault yet—eliminating me before the Reunion would be tragic as hell.',
    };

    const getPleaFor = (id: CharacterId) => {
      if (pleaLines[id]) return pleaLines[id];
      const m = CAST_ROSTER[id];
      return `${m?.name || 'I'} came too far to get packed up tonight! ${
        m?.catchphrases?.[0] || 'Keep me in Baddies to Boardrooms and watch me run this whole house!'
      }`;
    };

    // Pre-load adjacent active nominees so clicking between housemates on the chopping block speaks in 0ms
    activeHouseGirlsRef.current.slice(0, 4).forEach((nomId) => {
      if (nomId === cid) return;
      const nomMember = CAST_ROSTER[nomId];
      if (!nomMember) return;
      const nomRel = relationshipsRef.current[nomId];
      const nomVp =
        VOICE_PROFILES[nomRel?.voiceProfileId] || VOICE_PROFILES[nomMember.voiceProfileId];
      audioEngine.prefetchCharacterLine({
        speakerId: nomId,
        text: getPleaFor(nomId),
        voiceProfile: nomVp,
        voiceDirection: 'Chopping block survival plea',
      });
    });

    const ELIM_OWNER_KEY = 'elimination_confessional_modal';
    const pleaText = getPleaFor(cid);
    audioEngine.stopSpeech();
    audioEngine.speakCharacterLine({
      speakerId: cid,
      text: pleaText,
      voiceProfile: vp,
      voiceDirection: 'Chopping block survival plea',
      ownerKey: ELIM_OWNER_KEY,
      lineLockKey: currentLineKey,
    });
  }, [tab, selectedNominee, activeSeason]);

  // Stop only this modal's speech on unmount so returning to the story stage never gets silenced
  useEffect(() => {
    return () => {
      audioEngine.stopSpeechIfOwner('elimination_confessional_modal');
    };
  }, []);

  // Auto-speak when entering the Confessional Studio tab or switching confessional housemate
  useEffect(() => {
    if (tab !== 'confessional') return;
    const currentLineKey = `${activeSeason}-confessional-booth_intro-${confessGirl}`;
    if (lastSpokenLineKeyRef.current === currentLineKey) return;
    lastSpokenLineKeyRef.current = currentLineKey;

    const member = CAST_ROSTER[confessGirl];
    if (!member) return;
    const rel = relationshipsRef.current[confessGirl];
    const vp = VOICE_PROFILES[rel?.voiceProfileId || member.voiceProfileId] || VOICE_PROFILES.voice_the_boss_f;
    audioEngine.stopSpeech();
    audioEngine.speakCharacterLine({
      speakerId: confessGirl,
      text: `${member.name} in the Confessional booth! Cameras rolling—spill the real shit or let me cook up a ruthless roast right now!`,
      voiceProfile: vp,
      voiceDirection: 'Direct diary-room confessional check-in',
      ownerKey: 'elimination_confessional_modal',
      lineLockKey: currentLineKey,
    });
  }, [tab, confessGirl, activeSeason]);

  const handleConfirmVoteOut = (cid: CharacterId) => {
    runLocked(() => {
      const currentLineKey = `${activeSeason}-elimination-vote_out-${cid}`;
      const member = CAST_ROSTER[cid];
      const rel = relationshipsRef.current[cid];
      if (member) {
        const vp = VOICE_PROFILES[rel?.voiceProfileId || member.voiceProfileId] || VOICE_PROFILES.voice_the_boss_f;
        const exitLine = pickContextualCharacterLine(
          cid,
          rel?.personalityId || member.personalityId,
          'eliminationReaction'
        );

        audioEngine.stopSpeech();
        audioEngine.playDramaStinger();
        if (lastSpokenLineKeyRef.current !== currentLineKey) {
          lastSpokenLineKeyRef.current = currentLineKey;
          audioEngine.speakCharacterLine({
            speakerId: cid,
            text: exitLine,
            voiceProfile: vp,
            voiceDirection: 'Dramatic exit speech at the mansion doors',
            ownerKey: 'elimination_confessional_modal',
            lineLockKey: currentLineKey,
          });
        }
      }
      onEliminateCharacter(cid);
    }, 400);
  };

  const handleAuditionReturn = (cid: CharacterId) => {
    runLocked(() => {
      const currentLineKey = `${activeSeason}-elimination-return-${cid}`;
      const member = CAST_ROSTER[cid];
      const rel = relationshipsRef.current[cid];
      const vp =
        (rel?.voiceProfileId && VOICE_PROFILES[rel.voiceProfileId]) ||
        (member?.voiceProfileId && VOICE_PROFILES[member.voiceProfileId]) ||
        VOICE_PROFILES.voice_the_boss_f;
      audioEngine.stopSpeech();
      audioEngine.playCashChime();
      if (lastSpokenLineKeyRef.current !== currentLineKey) {
        lastSpokenLineKeyRef.current = currentLineKey;
        audioEngine.speakCharacterLine({
          speakerId: cid,
          text: `Miss me, Mansion?! I just tore up the Audition Stage and reclaimed my bedroom key!`,
          voiceProfile: vp,
          voiceDirection: 'Triumphant return entrance on the Audition Stage',
          ownerKey: 'elimination_confessional_modal',
          lineLockKey: currentLineKey,
        });
      }
      onReinstateCharacter(cid);
    }, 400);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAiDraftConfession = () => {
    if (isGeneratingRoast) return;
    setIsGeneratingRoast(true);
    setConfessNotice(null);
    const member = CAST_ROSTER[confessGirl];
    if (!member) {
      setIsGeneratingRoast(false);
      return;
    }
    const rel = relationships[confessGirl];
    const resolvedPersonalityId = rel?.personalityId || member.personalityId;
    const pers = PERSONALITY_PROFILES[resolvedPersonalityId] || PERSONALITY_PROFILES.the_boss;
    const slangPool = pers?.slang || [];
    const slangTag = slangPool[Math.floor(Math.random() * slangPool.length)] || 'period';

    const localRoastPool = [
      `${member.name} in the building! Half this mansion is packing suitcases after tonight’s vote, and I’m still sitting pretty on the velvet throne — ${slangTag}!`,
      pickContextualCharacterLine(confessGirl, resolvedPersonalityId, 'meetRival'),
      pickContextualCharacterLine(confessGirl, resolvedPersonalityId, 'eliminationReaction'),
      pickContextualCharacterLine(confessGirl, resolvedPersonalityId, 'funnyCommentReaction'),
      `Everybody tried to plot on ${member.name} behind closed doors, and look who still holds the keycard to the penthouse. ${pers?.title || 'Boss'} energy only!`,
    ];
    const draft = localRoastPool[draftSpeechCounterRef.current % localRoastPool.length];

    setConfessText(draft);
    setIsGeneratingRoast(false);
    draftSpeechCounterRef.current += 1;
    const draftLineKey = `${activeSeason}-confessional-ai_roast-${confessGirl}_${draftSpeechCounterRef.current}`;
    lastSpokenLineKeyRef.current = draftLineKey;
    const vp = VOICE_PROFILES[rel?.voiceProfileId || member.voiceProfileId] || VOICE_PROFILES.voice_the_boss_f;
    audioEngine.stopSpeech();
    audioEngine.speakCharacterLine({
      speakerId: confessGirl,
      text: draft,
      voiceProfile: vp,
      voiceDirection: 'Delivering unfiltered reality-TV Confessional Room roast',
      ownerKey: 'elimination_confessional_modal',
      lineLockKey: draftLineKey,
    });
  };

  const handlePublishConfession = (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (now < actionLockRef.current) return;
    if (!confessText.trim()) return;
    actionLockRef.current = now + 500;
    const newConfession: UserConfession = {
      id: `uconf_${Date.now()}`,
      characterId: confessGirl,
      title: enforceMildProfanityFilter(
        confessTitle.trim() || `${CAST_ROSTER[confessGirl]?.name || confessGirl}'s House Confessional`
      ),
      confessionText: enforceMildProfanityFilter(confessText.trim()),
      customImageDataUrl: uploadedPreview,
      createdAt: 'Just now',
    };
    onSaveAndPlayConfession(newConfession);
    setConfessText('');
    setConfessNotice('Confessional saved & queued for broadcast!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#09070d]/92 flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-5xl h-[92dvh] bg-[#110d19] border border-white/15 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10 bg-[#0c0913]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('elimination')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                tab === 'elimination'
                  ? 'bg-[#ec4899] text-white'
                  : 'bg-[#1c152b] text-slate-300 hover:text-white'
              }`}
            >
              Vote Girls Out & Auditions
            </button>
            <button
              type="button"
              onClick={() => setTab('confessional')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                tab === 'confessional'
                  ? 'bg-[#ec4899] text-white'
                  : 'bg-[#1c152b] text-slate-300 hover:text-white'
              }`}
            >
              Upload House Confessions
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.stopSpeech();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#1c152b] border border-white/10 text-slate-300 hover:bg-rose-600 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {confessNotice && (
          <div className="px-5 py-2 bg-amber-500/15 border-b border-amber-400/30 text-xs font-semibold text-amber-200 flex items-center justify-between gap-2">
            <span>{confessNotice}</span>
            <button
              type="button"
              onClick={() => setConfessNotice(null)}
              className="text-amber-300 hover:text-white text-[11px] font-bold shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'elimination' ? (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                  Mansion Chopping Block · Vote Girls Out
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  Review house rivalry tension, check each girl’s standing, and cast the deciding vote to pack her bags. Eliminated girls can battle back via the Audition Stage!
                </p>
              </div>

              {/* Active House Roster */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeHouseGirls.map((cid) => {
                  const member = CAST_ROSTER[cid];
                  const rel = relationships[cid];
                  if (!member || !rel) return null;
                  const isSelected = selectedNominee === cid;
                  const inCurrentSeason = activeSeasonCastIds.includes(cid);

                  return (
                    <div
                      key={cid}
                      onClick={() => setSelectedNominee(cid)}
                      className={`cursor-pointer rounded-2xl p-4 border transition-all bg-[#171124] flex flex-col justify-between gap-3 ${
                        isSelected
                          ? 'border-[#ec4899] ring-1 ring-[#ec4899]'
                          : 'border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <CastPortraitImg
                          characterId={member.id}
                          alt={member.name}
                          seasonNumber={activeSeason}
                          equippedOutfitId={rel.activeOutfitId}
                          isConfessional={false}
                          fallbackSrc={getEffectivePortrait(
                            member.id,
                            member.portraitUrl,
                            member.name,
                            member.baseRigId
                          )}
                          className="w-16 h-20 rounded-xl object-cover object-top border border-white/15 shrink-0"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-base font-bold text-white truncate">
                              {member.name}
                            </span>
                            {inCurrentSeason && (
                              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#ec4899]/25 text-[#f472b6] border border-[#ec4899]/40 shrink-0">
                                Season Cast
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#f472b6] truncate">
                            {member.moniker}
                          </div>
                          <div className="text-xs text-slate-400 font-mono-num">
                            Loyalty {rel.friendship} · Rivalry {rel.rivalry}
                          </div>
                          {rel.inAlliance && (
                            <div className="text-[11px] text-emerald-400 font-semibold">
                              Secret Ally
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/10">
                        <button
                          type="button"
                          disabled={activeHouseGirls.length <= 2}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleConfirmVoteOut(cid);
                          }}
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-xs font-bold text-white flex items-center justify-center gap-1.5"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                          <span>Vote Out {member.name}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Audition Stage Replacement Queue */}
              <div className="bg-[#181226] border border-white/10 rounded-2xl p-5 space-y-4">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    Housemate Replacement Queue · Eliminated Spots
                  </h3>
                  <p className="text-xs text-slate-400">
                    Whenever a girl is eliminated, choose an existing character, custom Bad Girl, brand-new housemate, or Surprise Replacement to take her spot—or bring her back in for a second chance!
                  </p>
                </div>

                {eliminatedGirls.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No housemates have been eliminated this season yet. Vote someone out above (or play an Elimination Episode) to open a Housemate Replacement spot!
                  </p>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {eliminatedGirls.map((cid) => {
                      const member = CAST_ROSTER[cid];
                      if (!member) return null;
                      return (
                        <div
                          key={cid}
                          className="flex flex-wrap items-center justify-between gap-3 bg-[#110c1b] border border-[#ec4899]/40 rounded-xl p-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <CastPortraitImg
                              characterId={member.id}
                              alt={member.name}
                              seasonNumber={activeSeason}
                              equippedOutfitId={relationships[cid]?.activeOutfitId}
                              fallbackSrc={getEffectivePortrait(
                                member.id,
                                member.portraitUrl,
                                member.name,
                                member.baseRigId
                              )}
                              className="w-12 h-14 rounded-lg object-cover object-top border border-rose-500/50"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white truncate">
                                {member.name} (Eliminated)
                              </div>
                              <div className="text-xs text-slate-400 truncate">
                                Spot Open · Choose Replacement or Second Chance
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {onOpenReplacementForEliminated && (
                              <button
                                type="button"
                                onClick={() => {
                                  audioEngine.stopSpeech();
                                  onOpenReplacementForEliminated(cid);
                                }}
                                className="min-h-[40px] px-3 py-2 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-xs font-extrabold text-white flex items-center gap-1.5"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Choose Replacement</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleAuditionReturn(cid)}
                              className="min-h-[40px] px-3 py-2 rounded-xl bg-[#241937] hover:bg-[#31224a] border border-white/15 text-xs font-bold text-slate-200 flex items-center gap-1.5"
                            >
                              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Second Chance</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Went Home / Graduated Alumni Section (Not Eliminated) */}
              <div className="bg-[#181226] border border-amber-400/25 rounded-2xl p-5 space-y-4">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    Went Home · Graduated Alumni (Not Eliminated)
                  </h3>
                  <p className="text-xs text-slate-400">
                    These girls stepped away or graduated home honorably—they were never voted out. They only appear on special Guest Visits or if you invite them back into the house!
                  </p>
                </div>

                {wentHomeAlumni.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    All eligible alumni are currently active in this season’s house.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {wentHomeAlumni.map((cid) => {
                      const member = CAST_ROSTER[cid];
                      if (!member) return null;
                      const rel = relationships[cid];
                      const leftSeason = rel?.leftSeason ?? CANONICAL_GRADUATION_SEASONS[cid];
                      const leftReason =
                        rel?.leftReason ||
                        CANONICAL_GRADUATION_REASONS[cid] ||
                        'Graduated home honorably; visits for special Mansion occasions.';
                      return (
                        <div
                          key={cid}
                          className="flex flex-wrap items-center justify-between gap-3 bg-[#110c1b] border border-amber-400/35 rounded-xl p-3"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <CastPortraitImg
                              characterId={member.id}
                              alt={member.name}
                              seasonNumber={activeSeason}
                              equippedOutfitId={rel?.activeOutfitId}
                              fallbackSrc={getEffectivePortrait(
                                member.id,
                                member.portraitUrl,
                                member.name,
                                member.baseRigId
                              )}
                              className="w-12 h-14 rounded-lg object-cover object-top border border-amber-400/50 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-sm font-bold text-white truncate">
                                  {member.name}
                                </span>
                                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200">
                                  Went Home{leftSeason ? ` S${leftSeason}` : ''} · Not Eliminated
                                </span>
                              </div>
                              <div className="text-xs text-slate-300 line-clamp-2 mt-0.5">
                                {leftReason}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAuditionReturn(cid)}
                            className="min-h-[40px] px-3 py-2 rounded-xl bg-emerald-600/85 hover:bg-emerald-500 text-xs font-extrabold text-white flex items-center gap-1.5 shrink-0"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Bring Back / Invite</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Upload / Record Custom Confession Form */}
              <form
                onSubmit={handlePublishConfession}
                className="lg:col-span-7 bg-[#171124] border border-white/10 rounded-2xl p-5 space-y-4"
              >
                <div>
                  <h2 className="text-xl font-extrabold text-white">
                    Confessional Studio · Upload Custom Confession
                  </h2>
                  <p className="text-xs text-slate-400">
                    Script or upload custom confessions for the girls chosen to stay in the house and launch an animated Confessional Room scene!
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Select Active House Girl
                    </label>
                    <select
                      value={confessGirl}
                      onChange={(e) => setConfessGirl(e.target.value as CharacterId)}
                      className="w-full min-h-[44px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-sm text-white"
                    >
                      {activeHouseGirls.map((cid) => (
                        <option key={cid} value={cid}>
                          {CAST_ROSTER[cid]?.name || cid} — {CAST_ROSTER[cid]?.moniker || 'Housemate'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Confessional Chyron Title
                    </label>
                    <input
                      type="text"
                      value={confessTitle}
                      onChange={(e) => setConfessTitle(e.target.value)}
                      className="w-full min-h-[44px] bg-[#0e0a16] border border-white/15 rounded-xl px-3 text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-300">
                      Confessional Dialogue
                    </label>
                    <button
                      type="button"
                      disabled={isGeneratingRoast}
                      onClick={handleAiDraftConfession}
                      className="text-xs font-bold text-[#f472b6] hover:text-white flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isGeneratingRoast ? 'Writing Tea...' : 'Auto-Write Spicy Roast'}</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={confessText}
                    onChange={(e) => setConfessText(e.target.value)}
                    placeholder="Write what she says directly to the Confessional camera..."
                    className="w-full bg-[#0e0a16] border border-white/15 rounded-xl p-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ec4899]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="cursor-pointer min-h-[42px] px-3.5 py-2 rounded-xl bg-[#241b35] hover:bg-[#2f2345] border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-2">
                    <Camera className="w-4 h-4 text-[#f472b6]" />
                    <span>{uploadedPreview ? 'Custom Snapshot Attached' : 'Optional: Upload Snapshot'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-bold text-sm flex items-center gap-2 transition-colors"
                  >
                    <Mic className="w-4 h-4" />
                    <span>Air Animated Confessional (+$15,000)</span>
                  </button>
                </div>
              </form>

              {/* Right: Saved Confessional Vault */}
              <div className="lg:col-span-5 bg-[#171124] border border-white/10 rounded-2xl p-5 space-y-3">
                <h3 className="text-base font-bold text-white">
                  Aired Confessional Tapes ({userConfessions.length})
                </h3>
                {userConfessions.length === 0 ? (
                  <div className="space-y-3">
                    <img
                      src="/images/backgrounds/env_confessional.webp"
                      alt="Confessional Velvet Chair"
                      onError={(e) => handleLocalImageError(e, DEFAULT_BACKGROUND_IMAGE)}
                      className="w-full h-40 object-cover rounded-xl border border-white/10"
                    />
                    <p className="text-xs text-slate-400">
                      No custom tapes recorded yet. Pick a housemate on the left, write her unfiltered thoughts, and air it in the Confessional Room!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                    {userConfessions.map((uc) => {
                      const girl = CAST_ROSTER[uc.characterId];
                      if (!girl) return null;
                      return (
                        <div
                          key={uc.id}
                          className="bg-[#110c1b] border border-white/10 rounded-xl p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {uc.customImageDataUrl ? (
                                <img
                                  src={uc.customImageDataUrl}
                                  alt={girl.name}
                                  referrerPolicy="no-referrer"
                                  className="w-10 h-10 rounded-lg object-cover object-top"
                                />
                              ) : (
                                <CastPortraitImg
                                  characterId={girl.id}
                                  alt={girl.name}
                                  seasonNumber={activeSeason}
                                  equippedOutfitId={relationships[girl.id]?.activeOutfitId}
                                  isConfessional={true}
                                  fallbackSrc={getEffectivePortrait(
                                    girl.id,
                                    girl.portraitUrl,
                                    girl.name,
                                    girl.baseRigId
                                  )}
                                  className="w-10 h-10 rounded-lg object-cover object-top"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">
                                  {uc.title}
                                </div>
                                <div className="text-[11px] text-[#f472b6]">
                                  {girl.name} · {uc.createdAt}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onSaveAndPlayConfession(uc)}
                              className="min-h-[36px] px-3 py-1 rounded-lg bg-[#ec4899] text-white text-xs font-bold flex items-center gap-1 shrink-0"
                            >
                              <Play className="w-3 h-3" />
                              <span>Play</span>
                            </button>
                          </div>
                          <p className="text-xs text-slate-300 line-clamp-3">
                            “{uc.confessionText}”
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
