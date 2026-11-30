import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Crown,
  Eye,
  Flame,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  Smartphone,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CAST_ROSTER, VOICE_PROFILES } from '../data/charactersAndVoices';
import { VENUES } from '../data/venuesAndStore';
import { audioEngine } from '../services/audioAndVoice';
import { getEffectivePortrait } from '../services/customPortraitStorage';
import {
  DEFAULT_BACKGROUND_IMAGE,
  handleLocalImageError,
} from '../services/localAssetLoader';
import {
  CharacterId,
  CharacterRelationshipState,
  CinematicFightData,
  FightRecord,
} from '../types/game';
import { AnimatedCastCharacter } from './AnimatedCastCharacter';
import { CastPortraitImg } from './CastPortraitImg';
import { useActionLock, useStageWatchdog } from '../utils/qaFailsafes';

interface CinematicFightModalProps {
  fightData: CinematicFightData;
  relationships?: Record<CharacterId, CharacterRelationshipState>;
  onClose: () => void;
  onFightLogged?: (record: FightRecord) => void;
}

type FightPhase =
  | 'heated_argument'
  | 'battle_stance'
  | 'brawl_action'
  | 'user_decision'
  | 'security_breakup'
  | 'aftermath_confessional';

export const CinematicFightModal: React.FC<CinematicFightModalProps> = ({
  fightData,
  relationships,
  onClose,
  onFightLogged,
}) => {
  const [phase, setPhase] = useState<FightPhase>('heated_argument');
  const [isSlowMotion, setIsSlowMotion] = useState(Boolean(fightData.isSlowMotionReplay));
  const [cameraZoom, setCameraZoom] = useState<'normal' | 'close' | 'wide' | 'dramatic'>('normal');
  const [screenShake, setScreenShake] = useState(false);
  const [actionStep, setActionStep] = useState(0);
  const [chosenIntervention, setChosenIntervention] = useState<FightRecord['userIntervention'] | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [activeConfessionalFighter, setActiveConfessionalFighter] = useState<1 | 2>(1);

  const normalizeCastId = (cid: CharacterId): CharacterId => {
    if (cid === 'nylah') return 'amara';
    if (cid === 'shea' || cid === 'tyshea') return 'monique';
    if (cid === 'roxanne') return 'roxie';
    if (cid === 'india') return 'tiana';
    if (cid === 'sienna') return 'diamond';
    return cid;
  };

  const f1 = CAST_ROSTER[normalizeCastId(fightData.fighter1Id)] || CAST_ROSTER.carmen;
  const f2 = CAST_ROSTER[normalizeCastId(fightData.fighter2Id)] || CAST_ROSTER.jayda;
  const venue = VENUES[fightData.venueId] || VENUES.vip_lounge;

  const timersRef = useRef<number[]>([]);
  const savedFightRef = useRef<boolean>(false);
  const { runLocked } = useActionLock(400);

  const clearAllFightTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const scheduleFightTimer = (cb: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      cb();
    }, ms);
    timersRef.current.push(id);
    return id;
  };

  // 10-second soft-lock watchdog on automated fight phases
  const { stalled: isFightPhaseStalled } = useStageWatchdog(
    `${phase}:${actionStep}`,
    phase === 'battle_stance' || phase === 'brawl_action' || phase === 'security_breakup',
    10000,
    () => {
      clearAllFightTimers();
      if (phase === 'battle_stance' || phase === 'brawl_action') {
        setPhase('user_decision');
        setCameraZoom('wide');
      } else if (phase === 'security_breakup') {
        setPhase('aftermath_confessional');
      }
    }
  );

  // Determine decisive fight winner based on character combat stats, storyline, and player intervention
  const fightWinner = React.useMemo<{
    winner: typeof f1;
    loser: typeof f2;
    winnerNum: 1 | 2;
    method: string;
    scoreline: string;
    strikeCount: number;
    controlPercent: number;
    details: string;
  }>(() => {
    if (fightData.predeterminedWinnerId) {
      if (normalizeCastId(fightData.predeterminedWinnerId) === f2.id) {
        return {
          winner: f2,
          loser: f1,
          winnerNum: 2,
          method: 'Decisive Counter & Clean Takedown',
          scoreline: 'Unanimous Victory · Stood Ten Toes Down',
          strikeCount: 14,
          controlPercent: 88,
          details: `${f2.name} dodged the initial rush, landed two heavy rights, and controlled the floor until security rushed in!`,
        };
      }
      return {
        winner: f1,
        loser: f2,
        winnerNum: 1,
        method: 'Dominant Power Right & Ground Control',
        scoreline: 'Unanimous Victory · Floor Dominance',
        strikeCount: 16,
        controlPercent: 92,
        details: `${f1.name} overpowered ${f2.name} with clean strikes, sent her to the rug, and dominated the altercation!`,
      };
    }

    const score1 = (f1.baseRespect || 70) + (f1.baseLoyalty || 60) + (chosenIntervention === 'picked_side' ? 30 : 0);
    const score2 = (f2.baseRespect || 65) + (f2.baseLoyalty || 55);

    if (score2 > score1) {
      return {
        winner: f2,
        loser: f1,
        winnerNum: 2,
        method: 'Explosive Counter-Jab & Slip Takedown',
        scoreline: 'Decisive Winner · Complete Floor Control',
        strikeCount: 13,
        controlPercent: 85,
        details: `${f2.name} caught ${f1.name} slipping, landed a flush three-piece combo, and claimed undisputed victory!`,
      };
    }
    return {
      winner: f1,
      loser: f2,
      winnerNum: 1,
      method: 'Dominant Power Right & Ground Takedown',
      scoreline: 'Undisputed Winner · Unbreakable Dominance',
      strikeCount: 15,
      controlPercent: 90,
      details: `${f1.name} stepped in aggressively, landed clean hooks, and sent ${f2.name} stumbling across the VIP table!`,
    };
  }, [fightData.predeterminedWinnerId, f1, f2, chosenIntervention]);

  // Trigger contextual camera shakes
  const triggerImpactShake = (severity: 'light' | 'heavy' = 'heavy') => {
    setScreenShake(true);
    window.setTimeout(() => setScreenShake(false), severity === 'heavy' ? 450 : 250);
  };

  // Phase 1: Heated Argument Entrance
  useEffect(() => {
    audioEngine.unlockAudio();
    audioEngine.playDramaStinger();
    audioEngine.playSfx('suspense_drone', 0.8);

    // Queue Fighter 1 -> Fighter 2 sequentially so Fighter 1's entire taunt is heard before Fighter 2 claps back
    const vp1 = VOICE_PROFILES[f1.voiceProfileId] || VOICE_PROFILES.voice_the_boss_f;
    const vp2 = VOICE_PROFILES[f2.voiceProfileId] || VOICE_PROFILES.voice_the_sassy_girl_f;
    audioEngine.enqueueConversation([
      {
        speakerId: f1.id,
        text:
          fightData.fighter1Taunt ||
          'Get the hell out of my face before I show your ass how we handle disrespect in this house!',
        voiceProfile: vp1,
        voiceDirection: 'Yelling heatedly in an escalating confrontation',
        emotion: 'angry',
        gesture: 'clapping_back',
        ownerKey: `cinematic_fight_${fightData.id}`,
      },
      {
        speakerId: f2.id,
        text:
          fightData.fighter2Taunt ||
          'You talk all that loud-ass shit, bitch, so step to me then!',
        voiceProfile: vp2,
        voiceDirection: 'Clapping back aggressively in her face',
        emotion: 'angry',
        gesture: 'clapping_back',
        ownerKey: `cinematic_fight_${fightData.id}`,
      },
    ]);

    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fightData]);

  // Handle Battle Stance Transition
  const startBattleStance = () => {
    runLocked(() => {
      clearAllFightTimers();
      audioEngine.stopSpeech();
      setPhase('battle_stance');
      setCameraZoom('close');
      audioEngine.playSfx('dramatic_sting', 1.0, isSlowMotion);
      audioEngine.playSfx('crowd_gasp', 0.9, isSlowMotion);

      scheduleFightTimer(() => {
        startPhysicalBrawl();
      }, isSlowMotion ? 3600 : 2200);
    }, 500);
  };

  // Handle Physical Brawl Altercation Sequence
  const startPhysicalBrawl = () => {
    clearAllFightTimers();
    setPhase('brawl_action');
    setActionStep(1);
    setCameraZoom('dramatic');
    triggerImpactShake('heavy');
    audioEngine.playSfx('swoosh', 1.0, isSlowMotion);
    audioEngine.playSfx('punch', 1.0, isSlowMotion);
    audioEngine.playSfx('crowd_shout', 0.8, isSlowMotion);

    const speedStep = isSlowMotion ? 1800 : 900;

    // Contact step 2: Swing & Push
    scheduleFightTimer(() => {
      setActionStep(2);
      triggerImpactShake('heavy');
      audioEngine.playSfx('swoosh', 1.0, isSlowMotion);
      audioEngine.playSfx('thud', 1.1, isSlowMotion);
      audioEngine.playSfx('breaking_glass', 0.7, isSlowMotion);
    }, speedStep);

    // Contact step 3: Grapple & Hair-Pull
    scheduleFightTimer(() => {
      setActionStep(3);
      setCameraZoom('close');
      triggerImpactShake('heavy');
      audioEngine.playSfx('slap', 1.0, isSlowMotion);
      audioEngine.playSfx('thud', 1.2, isSlowMotion);
      audioEngine.playSfx('crowd_gasp', 0.95, isSlowMotion);
    }, speedStep * 2);

    // Step 4: Prompt interactive player decision!
    scheduleFightTimer(() => {
      setPhase('user_decision');
      setCameraZoom('wide');
    }, speedStep * 3);
  };

  // Handle Player Interactive Decision
  const handleUserChoice = (intervention: FightRecord['userIntervention']) => {
    runLocked(() => {
      clearAllFightTimers();
      setChosenIntervention(intervention);
      setPhase('security_breakup');
      setCameraZoom('normal');

      if (intervention === 'broke_it_up') {
        audioEngine.playSfx('security_whistle', 1.0, isSlowMotion);
        audioEngine.playSfx('button_click');
      } else if (intervention === 'picked_side') {
        audioEngine.playSfx('crowd_shout', 1.1, isSlowMotion);
        audioEngine.playSfx('thud', 0.9, isSlowMotion);
      } else {
        audioEngine.playSfx('camera_shutter', 1.2);
        audioEngine.playSfx('camera_record_beep', 1.0);
        audioEngine.playCashChime();
      }

      scheduleFightTimer(() => {
        audioEngine.playSfx('security_whistle', 0.9, isSlowMotion);
        audioEngine.playSfx('door_slam', 0.8, isSlowMotion);
        audioEngine.playCashChime();
        audioEngine.playDramaStinger();
        setPhase('aftermath_confessional');
        speakConfessionalQuote(fightWinner.winnerNum);
      }, isSlowMotion ? 3500 : 2000);
    }, 500);
  };

  const speakConfessionalQuote = (fighterNum: 1 | 2) => {
    setActiveConfessionalFighter(fighterNum);
    const speaker = fighterNum === 1 ? f1 : f2;
    const isWinner = fightWinner.winnerNum === fighterNum;
    const defaultText = isWinner
      ? `I stood ten toes down and handled that shit! When you test ${speaker.name}, your ass gets dragged on national television!`
      : `Security jumped in before I could finish her ass, but this beef ain't damn near over—we settling this at the Reunion!`;
    const text = (fighterNum === 1 ? fightData.confessional1Quote : fightData.confessional2Quote) || defaultText;
    const vp = VOICE_PROFILES[speaker.voiceProfileId] || VOICE_PROFILES.voice_the_boss_f;
    const fightOwnerKey = `cinematic_fight_${fightData.id}`;
    audioEngine.speakCharacterLine({
      speakerId: speaker.id,
      text,
      voiceProfile: vp,
      voiceDirection: isWinner
        ? 'Triumphant reality TV post-fight victory confessional'
        : 'Frustrated reality TV post-fight confessional venting',
      emotion: isWinner ? 'confident' : 'angry',
      gesture: isWinner ? 'hair_flip' : 'clapping_back',
      isConfessional: true,
      ownerKey: fightOwnerKey,
      lineLockKey: `${fightOwnerKey}_confessional_${fighterNum}`,
    });
  };

  // Log fight to parent when complete (Single-fire lock prevents duplicate fight records)
  const handleFinishAndSave = () => {
    if (savedFightRef.current) return;
    savedFightRef.current = true;
    clearAllFightTimers();
    audioEngine.stopSpeechIfOwner(`cinematic_fight_${fightData.id}`);
    if (onFightLogged && chosenIntervention && !fightData.isSlowMotionReplay) {
      const record: FightRecord = {
        id: `fight_${fightData.id || Date.now()}_${Date.now()}`,
        seasonNumber: fightData.seasonNumber,
        episodeNumber: fightData.episodeNumber,
        fighter1Id: fightData.fighter1Id,
        fighter2Id: fightData.fighter2Id,
        venueId: fightData.venueId,
        headline: fightData.headline,
        cause: fightData.triggerCause || fightData.cause || 'Tensions boiled over into a physical brawl',
        intensity: 'full_brawl',
        userIntervention: chosenIntervention,
        winnerId: fightWinner.winner.id,
        winnerName: fightWinner.winner.name,
        victoryMethod: fightWinner.method,
        outcome: `${fightWinner.winner.name} won by ${fightWinner.method}. ${fightWinner.scoreline}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        confessional1Text:
          fightData.confessional1Quote ||
          'She stepped right in my personal space and found out real quick I don’t play that shit in this mansion!',
        confessional2Text:
          fightData.confessional2Quote ||
          'She swung first like she lost her damn mind, so I had to finish what she started right on camera!',
      };
      onFightLogged(record);
    }
    onClose();
  };

  // Replay Fight in Slow Motion (0.5x speed)
  const handleReplayFight = (slowMo: boolean) => {
    runLocked(() => {
      clearAllFightTimers();
      audioEngine.stopSpeech();
      setIsSlowMotion(slowMo);
      setPhase('battle_stance');
      setCameraZoom('close');
      audioEngine.playSfx('dramatic_sting', 1.0, slowMo);

      scheduleFightTimer(() => {
        startPhysicalBrawl();
      }, slowMo ? 3000 : 1500);
    }, 500);
  };

  // Cleanup all tracked timers on unmount (owner-scoped so closing never cuts off the returning episode line)
  useEffect(() => {
    const ownerKey = `cinematic_fight_${fightData.id}`;
    return () => {
      clearAllFightTimers();
      audioEngine.stopSpeechIfOwner(ownerKey);
    };
  }, [fightData.id]);

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-2 sm:p-4 select-none ${
        screenShake ? 'animate-shake' : ''
      }`}
    >
      <div className="relative w-full max-w-5xl h-[92dvh] max-h-[850px] bg-[#0c0814] border border-white/20 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
        {/* Background Venue Backdrop */}
        <div className="absolute inset-0 z-0">
          <img
            src={venue.backgroundUrl}
            alt={venue.name}
            onError={(e) => handleLocalImageError(e, DEFAULT_BACKGROUND_IMAGE)}
            className={`w-full h-full object-cover transition-transform duration-700 ${
              cameraZoom === 'close'
                ? 'scale-125 translate-y-[-6%]'
                : cameraZoom === 'dramatic'
                  ? 'scale-135 translate-y-[-10%]'
                  : cameraZoom === 'wide'
                    ? 'scale-100'
                    : 'scale-110'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/60" />
          {screenShake && (
            <div className="absolute inset-0 bg-rose-500/15 animate-pulse" />
          )}
        </div>

        {/* Reality TV Top Broadcast Overlay HUD */}
        <div className="relative z-20 flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/10 bg-black/60 backdrop-blur-md">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-rose-600/30 border border-rose-500/40 text-[11px] font-mono font-bold text-rose-300">
              <Camera className="w-3 h-3" />
              <span>LIVE MANSION CONFRONTATION CAM</span>
            </div>
            {isSlowMotion && (
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[10px] font-bold text-amber-300 animate-pulse">
                SLOW MOTION (0.5X)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const muted = audioEngine.toggleMute();
                setIsMuted(muted);
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 transition-colors"
              title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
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

        {/* Main Stage: Cinematic Face-off & Dynamic Altercation */}
        <div className="relative z-10 flex-1 overflow-hidden flex items-end justify-center">
          {/* Confrontation Headline & Venue Tag */}
          <div className="absolute top-4 inset-x-4 flex flex-col items-center text-center z-20">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/70 border border-white/15 text-xs text-slate-300 font-semibold mb-1 backdrop-blur-md">
              <Swords className="w-3.5 h-3.5 text-rose-400" />
              <span>
                {venue.name.toUpperCase()} · S{fightData.seasonNumber} E{fightData.episodeNumber}
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white tracking-wide drop-shadow-md">
              {fightData.headline}
            </h2>
          </div>

          {/* Bystander Housemates Reacting in the Background */}
          {fightData.bystanderIds.length > 0 && phase !== 'aftermath_confessional' && (
            <div className="absolute bottom-8 sm:bottom-10 inset-x-4 sm:inset-x-8 flex items-end justify-between pointer-events-none opacity-80 z-0 overflow-visible">
              {fightData.bystanderIds.slice(0, 2).map((rawBId, idx) => {
                const bId = normalizeCastId(rawBId);
                const bChar = CAST_ROSTER[bId];
                if (!bChar) return null;
                return (
                  <div
                    key={`${bId}_${idx}`}
                    className="flex flex-col items-center overflow-visible"
                  >
                    <div
                      className={`h-40 sm:h-52 relative flex items-end justify-center overflow-visible ${
                        idx === 0 ? '-scale-x-100' : ''
                      }`}
                    >
                      <AnimatedCastCharacter
                        characterId={bId}
                        stageSlot="center"
                        activeSpeakerSlot={null}
                        isFocusSpeaker={false}
                        isActivelySpeakingAudio={false}
                        emotion="shocked"
                        gesture="hair_flip"
                        seasonNumber={fightData.seasonNumber}
                        venueId={fightData.venueId}
                        activeOutfitId={relationships?.[bId]?.activeOutfitId}
                        eliminated={false}
                        venueAccentHex="#ec4899"
                      />
                    </div>
                    <div className="text-[10px] font-bold text-amber-300 bg-black/75 px-2 py-0.5 rounded-full border border-white/10 mt-1 whitespace-nowrap">
                      {idx === 0 ? '📱 Recording Tea!' : '😱 Screaming!'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Fighters Stage */}
          {phase !== 'aftermath_confessional' ? (
            <div className="relative w-full h-full flex items-end justify-evenly px-3 sm:px-10 pb-2 sm:pb-3 gap-4 sm:gap-12 overflow-visible">
              {/* Fighter 1 */}
              <div
                className={`relative flex-1 max-w-[260px] h-[74%] sm:h-[82%] flex flex-col items-center justify-end min-w-0 overflow-visible transition-transform duration-300 ${
                  phase === 'battle_stance'
                    ? 'translate-x-4 sm:translate-x-8'
                    : phase === 'brawl_action'
                      ? actionStep % 2 === 1
                        ? 'translate-x-8 sm:translate-x-16 rotate-3'
                        : 'translate-x-4 -rotate-2'
                      : ''
                }`}
              >
                <div className="w-full flex-1 min-h-0 flex items-end justify-center overflow-visible">
                  <AnimatedCastCharacter
                    characterId={f1.id}
                    stageSlot="left"
                    activeSpeakerSlot={phase === 'heated_argument' ? 'left' : null}
                    targetSlot="right"
                    isFocusSpeaker={true}
                    isActivelySpeakingAudio={false}
                    emotion={phase === 'battle_stance' ? 'confident' : 'angry'}
                    gesture={
                      phase === 'battle_stance'
                        ? 'clapping_back'
                        : phase === 'brawl_action'
                          ? 'pointing'
                          : 'pointing'
                    }
                    seasonNumber={fightData.seasonNumber}
                    venueId={fightData.venueId}
                    activeOutfitId={relationships?.[f1.id]?.activeOutfitId}
                    isFightScene={true}
                    venueAccentHex="#ef4444"
                  />
                </div>
                {/* Fighter 1 Name Tag (below soles so shoes stay 100% visible) */}
                <div className="mt-1 px-2.5 py-0.5 rounded-xl bg-black/85 border border-rose-500/50 text-[10px] sm:text-xs font-black text-rose-300 whitespace-nowrap shadow-lg shrink-0">
                  {f1.name.toUpperCase()}
                </div>
              </div>

              {/* Clash FX in center during brawl */}
              {phase === 'brawl_action' && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none">
                  <div className="w-24 h-24 rounded-full bg-rose-500/30 blur-xl animate-ping" />
                  <div className="text-3xl font-black text-amber-300 animate-bounce drop-shadow-[0_0_12px_#f59e0b]">
                    💥 POW!
                  </div>
                </div>
              )}

              {/* Security Guard rush-in silhouette during security_breakup */}
              {phase === 'security_breakup' && (
                <div className="absolute inset-0 z-25 flex items-center justify-center pointer-events-none">
                  <div className="px-6 py-3 rounded-2xl bg-black/90 border-2 border-amber-400 text-amber-300 font-black text-base sm:text-xl tracking-wider animate-bounce shadow-2xl flex items-center gap-2">
                    <ShieldAlert className="w-6 h-6 text-amber-400" />
                    <span>⚠️ SECURITY RUSHING IN · SEPARATING THE GIRLS!</span>
                  </div>
                </div>
              )}

              {/* Fighter 2 */}
              <div
                className={`relative flex-1 max-w-[260px] h-[74%] sm:h-[82%] flex flex-col items-center justify-end min-w-0 overflow-visible transition-transform duration-300 ${
                  phase === 'battle_stance'
                    ? '-translate-x-4 sm:-translate-x-8'
                    : phase === 'brawl_action'
                      ? actionStep % 2 === 0
                        ? '-translate-x-8 sm:-translate-x-16 -rotate-3'
                        : '-translate-x-4 rotate-2'
                      : ''
                }`}
              >
                <div className="w-full flex-1 min-h-0 flex items-end justify-center overflow-visible">
                  <AnimatedCastCharacter
                    characterId={f2.id}
                    stageSlot="right"
                    activeSpeakerSlot={phase === 'heated_argument' ? 'right' : null}
                    targetSlot="left"
                    isFocusSpeaker={true}
                    isActivelySpeakingAudio={false}
                    emotion="angry"
                    gesture={
                      phase === 'battle_stance'
                        ? 'hands_on_hips'
                        : phase === 'brawl_action'
                          ? 'pointing'
                          : 'hands_on_hips'
                    }
                    seasonNumber={fightData.seasonNumber}
                    venueId={fightData.venueId}
                    activeOutfitId={relationships?.[f2.id]?.activeOutfitId}
                    isFightScene={true}
                    venueAccentHex="#f59e0b"
                  />
                </div>
                {/* Fighter 2 Name Tag (below soles so shoes stay 100% visible) */}
                <div className="mt-1 px-2.5 py-0.5 rounded-xl bg-black/85 border border-amber-400/50 text-[10px] sm:text-xs font-black text-amber-300 whitespace-nowrap shadow-lg shrink-0">
                  {f2.name.toUpperCase()}
                </div>
              </div>
            </div>
          ) : (
            /* Post-Fight Aftermath & Confessional Stage with Official Winner Reveal */
            <div className="relative w-full h-full flex flex-col items-center justify-center p-4 z-20">
              <div className="w-full max-w-2xl bg-black/85 border border-purple-500/40 rounded-3xl p-5 sm:p-6 backdrop-blur-xl space-y-4 shadow-2xl">
                
                {/* OFFICIAL FIGHT WINNER BROADCAST BANNER */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-500/25 via-yellow-500/20 to-amber-600/25 border-2 border-amber-400/80 p-4 shadow-[0_0_35px_rgba(245,158,11,0.35)]">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-amber-400 shrink-0 shadow-xl bg-black">
                        <CastPortraitImg
                          characterId={fightWinner.winner.id}
                          alt={fightWinner.winner.name}
                          seasonNumber={fightData.seasonNumber}
                          venueId={fightData.venueId}
                          equippedOutfitId={relationships?.[fightWinner.winner.id]?.activeOutfitId}
                          isConfessional={true}
                          fallbackSrc={getEffectivePortrait(
                            fightWinner.winner.id,
                            fightWinner.winner.portraitUrl,
                            fightWinner.winner.name,
                            fightWinner.winner.baseRigId
                          )}
                          className="w-full h-full object-cover object-top"
                        />
                        <div className="absolute top-1 left-1 bg-amber-400 text-black text-[9px] font-black px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow">
                          <Crown className="w-2.5 h-2.5" /> WINNER
                        </div>
                      </div>
                      <div>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/25 text-amber-300 border border-amber-400/50 text-[10px] font-black tracking-wider uppercase mb-1">
                          <Trophy className="w-3.5 h-3.5 text-amber-300 animate-bounce" />
                          OFFICIAL BRAWL WINNER
                        </div>
                        <h3 className="text-lg sm:text-xl font-display font-black text-white flex items-center gap-2">
                          <span>{fightWinner.winner.name}</span>
                          <span className="text-xs font-semibold text-amber-300">({fightWinner.winner.moniker})</span>
                        </h3>
                        <p className="text-xs text-amber-200/95 font-medium mt-0.5">
                          {fightWinner.method} · <span className="text-slate-300">{fightWinner.details}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end border-t sm:border-t-0 pt-2 sm:pt-0 border-white/10 text-right">
                      <div className="px-3 py-1.5 rounded-xl bg-black/60 border border-amber-400/30 text-center">
                        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Scorecard</div>
                        <div className="text-xs font-black text-amber-300">{fightWinner.strikeCount} Landed Strikes</div>
                        <div className="text-[10px] text-emerald-400 font-extrabold">{fightWinner.controlPercent}% Control</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                    <span className="text-xs font-mono font-bold text-rose-400">
                      POST-FIGHT CONFESSIONAL REACTION
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => speakConfessionalQuote(1)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 ${
                        activeConfessionalFighter === 1
                          ? 'bg-rose-600 text-white'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {fightWinner.winnerNum === 1 && <Crown className="w-3 h-3 text-amber-300" />}
                      <span>{f1.name}’s Side</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => speakConfessionalQuote(2)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 ${
                        activeConfessionalFighter === 2
                          ? 'bg-amber-500 text-black'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {fightWinner.winnerNum === 2 && <Crown className="w-3 h-3 text-amber-900" />}
                      <span>{f2.name}’s Side</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <CastPortraitImg
                    characterId={activeConfessionalFighter === 1 ? f1.id : f2.id}
                    alt="Confessional"
                    seasonNumber={fightData.seasonNumber}
                    venueId={fightData.venueId}
                    equippedOutfitId={
                      relationships?.[activeConfessionalFighter === 1 ? f1.id : f2.id]?.activeOutfitId
                    }
                    isConfessional={true}
                    fallbackSrc={
                      activeConfessionalFighter === 1
                        ? getEffectivePortrait(f1.id, f1.portraitUrl, f1.name, f1.baseRigId)
                        : getEffectivePortrait(f2.id, f2.portraitUrl, f2.name, f2.baseRigId)
                    }
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-[#ec4899] shadow-lg shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[#f472b6]">
                      {activeConfessionalFighter === 1 ? f1.moniker : f2.moniker}
                    </div>
                    <p className="text-sm sm:text-base font-semibold text-slate-100 italic leading-snug">
                      “
                      {activeConfessionalFighter === 1
                        ? fightData.confessional1Quote ||
                          (fightWinner.winnerNum === 1
                            ? `I stood ten toes down and handled that shit! When you test ${f1.name}, your ass gets dragged on national television!`
                            : `Security jumped in before I could finish her ass, but this beef ain't damn near over—we settling this at the Reunion!`)
                        : fightData.confessional2Quote ||
                          (fightWinner.winnerNum === 2
                            ? `I stood ten toes down and handled that shit! When you test ${f2.name}, your ass gets dragged on national television!`
                            : `Security jumped in before I could finish her ass, but this beef ain't damn near over—we settling this at the Reunion!`)}
                      ”
                    </p>
                  </div>
                </div>

                {/* Slow Motion Replay Option */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleReplayFight(true)}
                      className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors shadow-md"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>🎬 Replay Fight (Slow Motion 0.5x)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReplayFight(false)}
                      className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold transition-colors"
                    >
                      <span>Replay Normal</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleFinishAndSave}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 transition-colors shadow-lg"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Save to ShadeFeed & Continue →</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Control & Interactive Choice Drawer */}
        <div className="relative z-30 p-4 sm:p-5 bg-gradient-to-t from-black via-black/95 to-black/80 border-t border-white/10">
          {phase === 'heated_argument' ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-slate-300 space-y-1">
                <div>
                  <span className="font-extrabold text-pink-300 mr-1.5">{f1.name}:</span>
                  “
                  {fightData.fighter1Taunt ||
                    'Get the hell out of my face before I show your ass how we handle disrespect in this house!'}
                  ”
                </div>
                <div>
                  <span className="font-extrabold text-amber-300 mr-1.5">{f2.name}:</span>
                  “
                  {fightData.fighter2Taunt ||
                    'You talk all that loud-ass shit, bitch, so step to me then!'}
                  ”
                </div>
              </div>
              <button
                type="button"
                onClick={startBattleStance}
                className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-black text-sm tracking-wide shadow-xl flex items-center justify-center gap-2 transition-all transform active:scale-95"
              >
                <Swords className="w-4 h-4" />
                <span>Enter Battle Stance & Fight! →</span>
              </button>
            </div>
          ) : phase === 'battle_stance' ? (
            <div className="flex items-center justify-between gap-3 text-center">
              <div className="flex-1 flex items-center justify-center gap-3 py-1">
                <span className="text-sm sm:text-base font-black text-amber-300 uppercase tracking-widest animate-pulse">
                  ⚔️ BATTLE STANCE · SQUARING UP IN THE MANSION!
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearAllFightTimers();
                  startPhysicalBrawl();
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 ${
                  isFightPhaseStalled
                    ? 'bg-amber-400 text-[#120b1c]'
                    : 'bg-white/10 hover:bg-white/20 text-slate-200'
                }`}
              >
                {isFightPhaseStalled ? 'Force Brawl →' : 'Skip →'}
              </button>
            </div>
          ) : phase === 'brawl_action' ? (
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs font-bold text-rose-400 animate-pulse">
                💥 PHYSICAL ALTERCATION IN PROGRESS · CAMERAS CAPTURING EVERY HIT
              </div>
              <button
                type="button"
                onClick={() => {
                  clearAllFightTimers();
                  setPhase('user_decision');
                  setCameraZoom('wide');
                }}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200 shrink-0"
              >
                Make Your Move →
              </button>
            </div>
          ) : phase === 'user_decision' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-extrabold text-white tracking-wide flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-rose-500" />
                  <span>INTERACTIVE DECISION · CHOOSE HOW TO HANDLE THIS FIGHT:</span>
                </h3>
                <span className="text-[11px] font-mono text-emerald-400 font-bold">
                  Affects Alliances & Storyline
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* Option 1: Break it up */}
                <button
                  type="button"
                  onClick={() => handleUserChoice('broke_it_up')}
                  className="p-3.5 rounded-2xl bg-[#1a1426] hover:bg-[#251c38] border border-white/10 hover:border-emerald-500 text-left transition-all flex flex-col justify-between gap-2 shadow-lg group"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-black text-emerald-400 mb-1">
                      <span className="flex items-center gap-1">
                        <Shield className="w-3.5 h-3.5" /> STEP IN
                      </span>
                      <span className="text-[10px] text-slate-400">+Leadership</span>
                    </div>
                    <div className="text-xs font-extrabold text-white group-hover:text-emerald-300">
                      Break Up The Fight
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                      Step in between the girls and call security before anyone gets seriously hurt.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-400">+25 House Respect →</span>
                </button>

                {/* Option 2: Back a side */}
                <button
                  type="button"
                  onClick={() => handleUserChoice('picked_side')}
                  className="p-3.5 rounded-2xl bg-[#1a1426] hover:bg-[#251c38] border border-white/10 hover:border-rose-500 text-left transition-all flex flex-col justify-between gap-2 shadow-lg group"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-black text-rose-400 mb-1">
                      <span className="flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5" /> PICK SIDES
                      </span>
                      <span className="text-[10px] text-slate-400">+Alliance</span>
                    </div>
                    <div className="text-xs font-extrabold text-white group-hover:text-rose-300">
                      Back {f1.name}’s Corner
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                      Hold back {f2.name} and solidify your ride-or-die pact with {f1.name}.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold text-rose-400">+35 Ride-or-Die Loyalty →</span>
                </button>

                {/* Option 3: Film the Drama */}
                <button
                  type="button"
                  onClick={() => handleUserChoice('filmed_drama')}
                  className="p-3.5 rounded-2xl bg-[#1a1426] hover:bg-[#251c38] border border-white/10 hover:border-amber-400 text-left transition-all flex flex-col justify-between gap-2 shadow-lg group"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-black text-amber-400 mb-1">
                      <span className="flex items-center gap-1">
                        <Smartphone className="w-3.5 h-3.5" /> VIRAL TEA
                      </span>
                      <span className="font-mono text-[10px] text-emerald-400">+$12,500</span>
                    </div>
                    <div className="text-xs font-extrabold text-white group-hover:text-amber-300">
                      Film The Whole Brawl
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                      Stand back, whip out your phone, and let the fight play out for maximum ratings!
                    </p>
                  </div>
                  <span className="text-[10px] font-bold text-amber-400">+50 ShadeFeed Clout →</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Confrontation resolved · Decisions saved into Mansion Continuity & ShadeFeed
              </span>
              <button
                type="button"
                onClick={handleFinishAndSave}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition-colors"
              >
                Close & Return to Mansion
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
