import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  DoorOpen,
  Eye,
  Heart,
  Luggage,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CAST_ROSTER,
  PERSONALITY_PROFILES,
  pickContextualCharacterLine,
  VOICE_PROFILES,
} from '../data/charactersAndVoices';
import { VENUES } from '../data/venuesAndStore';
import {
  audioEngine,
  formatDialogueForSubtitle,
  MouthViseme,
} from '../services/audioAndVoice';
import { getEffectivePortrait } from '../services/customPortraitStorage';
import { DEFAULT_BACKGROUND_IMAGE, handleLocalImageError } from '../services/localAssetLoader';
import { soundEngine } from '../services/soundEngine';
import {
  CharacterId,
  CharacterRelationshipState,
  HouseEntranceData,
  VenueId,
} from '../types/game';
import { AnimatedCastCharacter } from './AnimatedCastCharacter';
import { AnimatedDialogueText, useHumanTypewriter } from './AnimatedDialogueText';
import { CastPortraitImg } from './CastPortraitImg';
import { useStageWatchdog } from '../utils/qaFailsafes';
import { UNIFIED_POST_SPEECH_PAUSE_MS, useActiveAudioRefs } from '../utils/dialoguePlaybackGate';

interface CinematicHouseEntranceModalProps {
  entranceData: HouseEntranceData;
  relationships?: Record<CharacterId, CharacterRelationshipState>;
  autoContinue?: boolean;
  onClose: () => void;
  onEnterHouse: () => void;
}

type EntranceStep =
  | 'limo_arrival'
  | 'walking_doors'
  | 'foyer_reveal'
  | 'self_intro'
  | 'housemate_reactions';

export const CinematicHouseEntranceModal: React.FC<CinematicHouseEntranceModalProps> = ({
  entranceData,
  relationships,
  autoContinue = false,
  onClose,
  onEnterHouse,
}) => {
  useActiveAudioRefs();
  const [step, setStep] = useState<EntranceStep>('limo_arrival');
  const [activeReactionIdx, setActiveReactionIdx] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [walkingProgress, setWalkingProgress] = useState(0);
  const [mouthLevel, setMouthLevel] = useState(0);
  const [mouthViseme, setMouthViseme] = useState<MouthViseme>('rest');
  const [speakingSpeakerId, setSpeakingSpeakerId] = useState<CharacterId | null>(null);
  const [activeSpokenLine, setActiveSpokenLine] = useState<string>('');
  const [activeSpokenSpeakerName, setActiveSpokenSpeakerName] = useState<string>('');
  const [introReplayNonce, setIntroReplayNonce] = useState(0);
  const {
    typedChars: entranceTypedChars,
    isComplete: isEntranceTypeComplete,
    wasInstantCompleted: wasEntranceInstantCompleted,
    completeNow: completeEntranceTypeNow,
  } = useHumanTypewriter({
    text: activeSpokenLine,
    identityKey: `${step}::${activeReactionIdx}::${introReplayNonce}::${activeSpokenLine}`,
    active: Boolean(activeSpokenLine),
    speakerId: speakingSpeakerId || 'narrator',
    playTicks: true,
  });

  useEffect(() => {
    return audioEngine.subscribeMouthLevel((lvl, viseme, speaker) => {
      setMouthLevel(lvl);
      setMouthViseme(viseme);
      setSpeakingSpeakerId(speaker);
    });
  }, []);

  const normalizeCastId = (cid: CharacterId): CharacterId => {
    if (cid === 'nylah') return 'amara';
    if (cid === 'shea' || cid === 'tyshea') return 'monique';
    if (cid === 'roxanne') return 'roxie';
    if (cid === 'india') return 'tiana';
    if (cid === 'sienna') return 'diamond';
    return cid;
  };

  const entrantId = normalizeCastId(entranceData.characterId || entranceData.entrantId || 'tashia');
  const newGirl = CAST_ROSTER[entrantId] || CAST_ROSTER.tashia || CAST_ROSTER.carmen;
  const currentHousemateIds = (entranceData.currentHousemateIds || entranceData.housemateIds || ['carmen', 'jayda', 'monique']).map(normalizeCastId);
  const housemates = Array.from(new Set(currentHousemateIds))
    .filter((id) => id !== entrantId)
    .map((id) => CAST_ROSTER[id])
    .filter(Boolean);

  const entranceOwnerKey = `cinematic_entrance_${newGirl.id}`;
  const timersRef = useRef<number[]>([]);
  const enteredHouseRef = useRef<boolean>(false);
  const triggeredReactionsRef = useRef<boolean>(false);
  const spokenReactionIdxRef = useRef<number>(-1);
  const onEnterHouseRef = useRef(onEnterHouse);
  const autoContinueRef = useRef(autoContinue);
  onEnterHouseRef.current = onEnterHouse;
  autoContinueRef.current = autoContinue;

  const triggerEnterHouseOnce = () => {
    if (enteredHouseRef.current) return;
    enteredHouseRef.current = true;
    timersRef.current.forEach(window.clearTimeout);
    timersRef.current = [];
    audioEngine.stopSpeechIfOwner(entranceOwnerKey);
    onEnterHouseRef.current();
  };

  // Watchdog disabled during player-paced reading so silent playback never triggers premature skips
  const { stalled: isEntranceStalled } = useStageWatchdog(
    `${step}:${activeReactionIdx}`,
    false,
    10000,
    () => {
      if (
        audioEngine.hasPendingBlockedTurn() ||
        audioEngine.hasFailedTurn() ||
        !audioEngine.isAudioContextRunning()
      ) {
        return;
      }
      if (step === 'self_intro' && !triggeredReactionsRef.current) {
        setStep('housemate_reactions');
        if (housemates.length > 0) {
          triggerHousemateReactions();
        } else if (autoContinueRef.current) {
          triggerEnterHouseOnce();
        }
      } else if (step === 'housemate_reactions' && autoContinueRef.current) {
        if (activeReactionIdx < housemates.length - 1) {
          handleNextReaction(activeReactionIdx + 1);
        } else {
          triggerEnterHouseOnce();
        }
      }
    }
  );

  const addTimer = (cb: () => void, ms: number) => {
    const t = window.setTimeout(cb, ms);
    timersRef.current.push(t);
  };

  const buildSelfIntroSpeech = (): string => {
    const rawIntro =
      entranceData.introLine?.trim() ||
      newGirl.auditionConfessionalText?.trim() ||
      newGirl.catchphrases?.[1]?.trim() ||
      newGirl.catchphrases?.[0]?.trim() ||
      `I came here to shake up Season ${entranceData.seasonNumber} and claim my spot!`;
    if (rawIntro.toLowerCase().includes(newGirl.name.toLowerCase())) {
      return rawIntro;
    }
    return `What's up everybody! I'm ${newGirl.name} from ${newGirl.hometown}! ${rawIntro}`;
  };

  const speakNewGirlSelfIntro = (isManualReplay = false) => {
    if (isManualReplay) {
      timersRef.current.forEach(window.clearTimeout);
      timersRef.current = [];
    }
    const speechText = buildSelfIntroSpeech();
    const formattedSpeech = formatDialogueForSubtitle(speechText);
    const readingWaitMs = Math.max(
      3200,
      audioEngine.getMinimumReadingDurationMs(formattedSpeech) + UNIFIED_POST_SPEECH_PAUSE_MS
    );
    setStep('self_intro');
    setActiveSpokenSpeakerName(newGirl.name);
    setActiveSpokenLine(formattedSpeech);
    setIntroReplayNonce((n) => n + 1);

    audioEngine.unlockAudio();
    audioEngine.clearLineLock();
    const vp = VOICE_PROFILES[newGirl.voiceProfileId] || VOICE_PROFILES.voice_the_sassy_girl_f;
    audioEngine.speakCharacterLine({
      speakerId: newGirl.id,
      text: speechText,
      voiceProfile: vp,
      voiceDirection: `Making a grand confident reality TV entrance and introducing herself to the house as ${newGirl.name}`,
      ownerKey: entranceOwnerKey,
      lineLockKey: isManualReplay ? undefined : `${entranceOwnerKey}_self_intro`,
      forceRestart: true,
      onEnd: () => {
        if (enteredHouseRef.current || isManualReplay) return;
        addTimer(() => {
          if (enteredHouseRef.current) return;
          setStep('housemate_reactions');
          if (housemates.length === 0) {
            if (autoContinueRef.current) {
              addTimer(() => {
                triggerEnterHouseOnce();
              }, 1200);
            }
            return;
          }
          triggeredReactionsRef.current = false;
          triggerHousemateReactions();
        }, readingWaitMs);
      },
    });
  };

  useEffect(() => {
    enteredHouseRef.current = false;
    triggeredReactionsRef.current = false;
    spokenReactionIdxRef.current = -1;
    setStep('limo_arrival');
    setActiveReactionIdx(0);
    setWalkingProgress(0);
    setActiveSpokenSpeakerName('');
    setActiveSpokenLine('');

    audioEngine.unlockAudio();
    audioEngine.clearLineLock();

    // Step 1: Limo Arrival at Front Gates (no door visibly opening yet)

    // After 1.5s, transition to walking up front steps on concrete driveway
    addTimer(() => {
      setStep('walking_doors');
      soundEngine.playFootsteps('concrete', 0.9);
      setWalkingProgress(45);
    }, 1500);

    // After 3.0s, front double doors swing open into Grand Foyer marble tile
    addTimer(() => {
      setStep('foyer_reveal');
      setWalkingProgress(100);
      soundEngine.playDoorOpen(0.95);
    }, 3000);

    // Subtle tile footsteps as she steps inside the foyer
    addTimer(() => {
      soundEngine.playFootsteps('tile', 0.8);
    }, 3450);

    // After 4.2s, the new girl steps into center frame and introduces herself out loud!
    addTimer(() => {
      speakNewGirlSelfIntro(false);
    }, 4200);

    return () => {
      timersRef.current.forEach(window.clearTimeout);
      timersRef.current = [];
      audioEngine.stopSpeechIfOwner(entranceOwnerKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entrantId, entranceData.seasonNumber, entranceData.introLine]);

  const triggerHousemateReactions = () => {
    if (housemates.length === 0 || triggeredReactionsRef.current) return;
    triggeredReactionsRef.current = true;
    spokenReactionIdxRef.current = 0;
    setActiveReactionIdx(0);
    const firstHousemate = housemates[0];
    const vp = VOICE_PROFILES[firstHousemate.voiceProfileId] || VOICE_PROFILES.voice_the_boss_f;
    const reaction = pickContextualCharacterLine(
      firstHousemate.id,
      firstHousemate.personalityId,
      'enterLocation'
    );
    const formattedReaction = formatDialogueForSubtitle(reaction);
    const reactionReadMs = Math.max(
      2800,
      audioEngine.getMinimumReadingDurationMs(formattedReaction) + UNIFIED_POST_SPEECH_PAUSE_MS
    );
    setActiveSpokenSpeakerName(firstHousemate.name);
    setActiveSpokenLine(formattedReaction);
    audioEngine.playSfx('crowd_gasp', 0.7);
    audioEngine.clearLineLock();
    audioEngine.speakCharacterLine({
      speakerId: firstHousemate.id,
      text: reaction,
      voiceProfile: vp,
      voiceDirection: 'Giving immediate reality TV shade or reaction to new housemate entering',
      ownerKey: entranceOwnerKey,
      lineLockKey: `${entranceOwnerKey}_reaction_0`,
      forceRestart: true,
      onEnd: () => {
        if (enteredHouseRef.current) return;
        if (housemates.length > 1) {
          addTimer(() => {
            if (enteredHouseRef.current) return;
            handleNextReaction(1);
          }, reactionReadMs);
        } else if (autoContinueRef.current) {
          addTimer(() => {
            if (enteredHouseRef.current) return;
            triggerEnterHouseOnce();
          }, reactionReadMs);
        }
      },
    });
  };

  const handleNextReaction = (forcedNextIdx?: number | React.MouseEvent) => {
    const isAutoForced = typeof forcedNextIdx === 'number';
    if (!isAutoForced) {
      timersRef.current.forEach(window.clearTimeout);
      timersRef.current = [];
    }
    const nextIdx = isAutoForced
      ? forcedNextIdx
      : (activeReactionIdx + 1) % Math.max(1, housemates.length);
    if (isAutoForced && spokenReactionIdxRef.current >= nextIdx) {
      return;
    }
    spokenReactionIdxRef.current = nextIdx;
    setActiveReactionIdx(nextIdx);
    const hm = housemates[nextIdx];
    if (hm) {
      const vp = VOICE_PROFILES[hm.voiceProfileId] || VOICE_PROFILES.voice_the_boss_f;
      const reaction = pickContextualCharacterLine(
        hm.id,
        hm.personalityId,
        'enterLocation'
      );
      const formattedReaction = formatDialogueForSubtitle(reaction);
      const reactionReadMs = Math.max(
        2800,
        audioEngine.getMinimumReadingDurationMs(formattedReaction) + UNIFIED_POST_SPEECH_PAUSE_MS
      );
      setActiveSpokenSpeakerName(hm.name);
      setActiveSpokenLine(formattedReaction);
      audioEngine.clearLineLock();
      audioEngine.speakCharacterLine({
        speakerId: hm.id,
        text: reaction,
        voiceProfile: vp,
        voiceDirection: 'Expressing in-character attitude to new arrival',
        ownerKey: entranceOwnerKey,
        lineLockKey: isAutoForced ? `${entranceOwnerKey}_reaction_${nextIdx}` : undefined,
        forceRestart: true,
        onEnd: () => {
          if (enteredHouseRef.current || !isAutoForced) return;
          if (nextIdx < housemates.length - 1) {
            addTimer(() => {
              if (enteredHouseRef.current) return;
              handleNextReaction(nextIdx + 1);
            }, reactionReadMs);
          } else if (autoContinueRef.current) {
            addTimer(() => {
              if (enteredHouseRef.current) return;
              triggerEnterHouseOnce();
            }, reactionReadMs);
          }
        },
      });
    }
  };

  const activeReactingGirl = housemates[activeReactionIdx] || housemates[0];

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-2 sm:p-4 select-none">
      <div className="relative w-full max-w-5xl h-[92dvh] max-h-[850px] bg-[#0c0814] border border-white/20 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
        {/* Dynamic Background */}
        <div className="absolute inset-0 z-0">
          <img
            src={
              step === 'limo_arrival' || step === 'walking_doors'
                ? VENUES.mansion_driveway.backgroundUrl
                : VENUES.grand_foyer.backgroundUrl
            }
            alt={
              step === 'limo_arrival' || step === 'walking_doors'
                ? 'Mansion Gates & Driveway Arrival'
                : 'Grand Foyer Mansion Entrance'
            }
            referrerPolicy="no-referrer"
            onError={(e) => handleLocalImageError(e, DEFAULT_BACKGROUND_IMAGE)}
            className="w-full h-full object-cover transition-all duration-1000 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/60" />
        </div>

        {/* Top Header Broadcast HUD */}
        <div className="relative z-20 flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/10 bg-black/60 backdrop-blur-md">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="w-3 h-3 rounded-full bg-[#ec4899] animate-ping" />
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ec4899]/20 border border-[#ec4899]/40 text-xs font-mono font-bold text-[#f472b6]">
              <DoorOpen className="w-3.5 h-3.5" />
              <span>
                {entranceData.isMidSeasonReplacement
                  ? '⚡ MID-SEASON REPLACEMENT ARRIVAL'
                  : `🌟 SEASON ${entranceData.seasonNumber} PREMIERE ENTRANCE`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                onClose();
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-rose-600 text-slate-300 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Visual Stage */}
        <div className="relative z-10 flex-1 overflow-hidden flex items-end justify-center">
          {/* Stage 1 & 2: Exterior Arrival & Walking up front doors */}
          {(step === 'limo_arrival' || step === 'walking_doors') && (
            <div className="relative w-full h-full flex flex-col items-center justify-end pt-4 pb-1 px-6 text-center">
              <div className="mb-2 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/80 border border-amber-400/50 text-amber-300 font-black text-xs sm:text-sm tracking-widest uppercase shadow-xl animate-pulse shrink-0">
                <Luggage className="w-4 h-4" />
                <span>BLACK LUXURY SUV ARRIVING AT THE MANSION GATES</span>
              </div>

              {/* Animated Walking Full-Body Grounded Character */}
              <div className="relative flex-1 min-h-0 w-[68%] max-w-[280px] sm:max-w-[320px] flex items-end justify-center overflow-visible">
                <AnimatedCastCharacter
                  characterId={newGirl.id}
                  stageSlot="center"
                  activeSpeakerSlot={null}
                  isFocusSpeaker={false}
                  isActivelySpeakingAudio={false}
                  emotion="confident"
                  gesture="hair_flip"
                  seasonNumber={entranceData.seasonNumber}
                  venueId={entranceData.venueId || VenueId.MANSION_DRIVEWAY}
                  activeOutfitId={relationships?.[newGirl.id]?.activeOutfitId}
                  eliminated={false}
                  venueAccentHex="#ec4899"
                />
              </div>

              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl bg-black/75 border border-white/10 text-xs font-mono text-slate-200 whitespace-nowrap pointer-events-none">
                👠 {newGirl.name} steps out onto the red carpet driveway...
              </div>
            </div>
          )}

          {/* Stage 3: Front Doors Swing Open into Grand Foyer */}
          {step === 'foyer_reveal' && (
            <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
              <div className="px-5 py-2.5 rounded-2xl bg-black/90 border-2 border-amber-400 text-amber-300 font-black text-sm sm:text-base tracking-widest uppercase shadow-2xl animate-pulse">
                📢 HOUSE INTERCOM ANNOUNCEMENT
              </div>
              <div className="px-6 py-3 rounded-2xl bg-black/95 border-2 border-[#ec4899] text-white font-black text-base sm:text-2xl tracking-wider shadow-2xl animate-bounce">
                🚪 DOUBLE DOORS BURST OPEN · {newGirl.name.toUpperCase()} IS IN THE HOUSE!
              </div>
              <p className="text-xs sm:text-sm font-mono text-slate-300 max-w-md">
                "Attention Baddies to Boardrooms: {newGirl.name} from {newGirl.hometown} has officially arrived!"
              </p>
            </div>
          )}

          {/* Stage 4 & 5: In Grand Foyer with New Girl & Housemates Reacting */}
          {(step === 'self_intro' || step === 'housemate_reactions') && (
            <div className="relative w-full h-full flex items-end justify-evenly gap-2 sm:gap-8 px-3 sm:px-10 pt-5 pb-0.5 overflow-visible">
              {/* Reacting Housemate (if in reactions phase) */}
              {step === 'housemate_reactions' && activeReactingGirl && (
                <div className="relative flex-1 max-w-[280px] h-full z-10 flex items-end justify-center min-w-0 overflow-visible">
                  <AnimatedCastCharacter
                    characterId={activeReactingGirl.id}
                    stageSlot="left"
                    activeSpeakerSlot="left"
                    targetSlot="right"
                    isFocusSpeaker={true}
                    isActivelySpeakingAudio={false}
                    mouthLevel={0}
                    mouthViseme="rest"
                    isDirectListener={false}
                    emotion="suspicious"
                    gesture="hands_on_hips"
                    seasonNumber={entranceData.seasonNumber}
                    venueId={VenueId.GRAND_FOYER}
                    activeOutfitId={relationships?.[activeReactingGirl.id]?.activeOutfitId}
                    eliminated={false}
                    venueAccentHex="#a855f7"
                  />
                  <div className="absolute bottom-1 left-1/2 -translate-x-1/2 z-30 px-2.5 py-0.5 rounded-xl bg-black/85 border border-purple-500/50 text-[10px] sm:text-xs font-extrabold text-purple-300 whitespace-nowrap pointer-events-none">
                    {activeReactingGirl.name.toUpperCase()} (Reacting)
                  </div>
                </div>
              )}

              {/* Entering New Girl (Identical Scale & Horizontal Floor Baseline) */}
              <div
                className={`relative z-20 flex items-end justify-center min-w-0 overflow-visible transition-all duration-500 h-full ${
                  step === 'self_intro'
                    ? 'w-[70%] max-w-[320px] mx-auto'
                    : 'flex-1 max-w-[280px]'
                }`}
              >
                <AnimatedCastCharacter
                  characterId={newGirl.id}
                  stageSlot={step === 'self_intro' ? 'center' : 'right'}
                  activeSpeakerSlot={step === 'self_intro' ? 'center' : 'left'}
                  targetSlot={step === 'housemate_reactions' ? 'left' : 'solo'}
                  isFocusSpeaker={step === 'self_intro'}
                  isActivelySpeakingAudio={false}
                  mouthLevel={0}
                  mouthViseme="rest"
                  isDirectListener={step === 'housemate_reactions'}
                  speakerEmotion={step === 'housemate_reactions' ? 'suspicious' : undefined}
                  emotion="confident"
                  gesture={step === 'self_intro' ? 'pointing' : 'hands_on_hips'}
                  seasonNumber={entranceData.seasonNumber}
                  venueId={VenueId.GRAND_FOYER}
                  activeOutfitId={relationships?.[newGirl.id]?.activeOutfitId}
                  eliminated={false}
                  venueAccentHex="#f59e0b"
                />
                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 z-30 px-2.5 py-0.5 rounded-xl bg-black/90 border border-amber-400 text-[10px] sm:text-xs font-black text-amber-300 shadow-xl whitespace-nowrap pointer-events-none">
                  ⭐ {newGirl.name.toUpperCase()} · NEW HOUSEMATE
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Lower Dialogue & Lower Third Title Card */}
        <div className="relative z-30 p-4 sm:p-5 bg-gradient-to-t from-black via-black/95 to-black/80 border-t border-white/10 space-y-3">
          {/* Lower Third Reality TV Graphics Card */}
          <div className="b2b-dialogue-box flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl p-4">
            <div className="flex items-center gap-3">
              <CastPortraitImg
                characterId={newGirl.id}
                alt={newGirl.name}
                seasonNumber={entranceData.seasonNumber}
                venueId={VenueId.GRAND_FOYER}
                equippedOutfitId={relationships?.[newGirl.id]?.activeOutfitId}
                fallbackSrc={getEffectivePortrait(
                  newGirl.id,
                  newGirl.portraitUrl,
                  newGirl.name,
                  newGirl.baseRigId
                )}
                className="w-14 h-14 rounded-xl object-cover object-top border-2 border-[#D4AF37] shadow-md shrink-0"
              />
              <div>
                <div className="text-sm sm:text-base font-black text-[#F8F4FF] flex items-center gap-1.5 flex-wrap">
                  <span className="b2b-speaker-badge inline-flex items-center px-2.5 py-0.5 rounded-md text-xs sm:text-sm font-black uppercase tracking-wide">
                    {newGirl.name.toUpperCase()}
                  </span>
                  <span className="text-[#E9D5FF]/85 text-xs font-bold">({newGirl.age} yrs)</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-[#FFD166] text-[10px] font-bold border border-[#D4AF37]/60">
                    {newGirl.hometown}
                  </span>
                </div>
                <div className="text-xs font-extrabold text-[#C77DFF] mt-0.5">
                  “{newGirl.moniker}” · {newGirl.attitudeSummary}
                </div>
                <p
                  onClick={() => {
                    if (activeSpokenLine && !isEntranceTypeComplete) {
                      completeEntranceTypeNow();
                    }
                  }}
                  className="text-sm sm:text-base mt-1.5 leading-relaxed cursor-pointer"
                >
                  {activeSpokenLine ? (
                    <>
                      <span className="b2b-speaker-badge inline-flex items-center px-2 py-0.5 rounded font-black uppercase text-[10.5px] mr-1.5">
                        {activeSpokenSpeakerName || newGirl.name}:
                      </span>
                      <AnimatedDialogueText
                        text={activeSpokenLine}
                        typedChars={entranceTypedChars}
                        wasInstantCompleted={wasEntranceInstantCompleted}
                      />
                    </>
                  ) : (
                    <span className="italic font-semibold text-[#F8F4FF]/90">
                      “{newGirl.catchphrases?.[0] || entranceData.catchphrase || ''}”
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Quick Action Navigation */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
              {(step === 'self_intro' || step === 'housemate_reactions') && (
                <button
                  type="button"
                  onClick={() => speakNewGirlSelfIntro(true)}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200 transition-colors inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replay Intro
                </button>
              )}
              {step === 'housemate_reactions' && housemates.length > 1 && (
                <button
                  type="button"
                  onClick={handleNextReaction}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200 transition-colors"
                >
                  Next Girl's Reaction →
                </button>
              )}
              <button
                type="button"
                onClick={triggerEnterHouseOnce}
                className={`px-5 py-2.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1.5 shadow-lg transition-transform active:scale-95 ${
                  isEntranceStalled
                    ? 'bg-amber-400 hover:bg-amber-300 text-[#120b1c] ring-2 ring-amber-200/70'
                    : 'bg-[#ec4899] hover:bg-[#db2777] text-white'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isEntranceStalled ? 'Continue Into Mansion →' : 'Enter Mansion & Start Drama →'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
