const executiveFullBodySprite = '/images/characters/char_3d_executive_fullbody_1795710954645.webp';
const executivePortrait = '/images/characters/char_3d_executive_1795574832667.webp';
const investorsPanelImg = '/images/characters/char_3d_investors_1795574832484.webp';
import {
  CAST_ROSTER,
  getCharacterVoiceProfile,
  VOICE_PROFILES,
} from './charactersAndVoices';
import { ILLUSTRATED_2D_SPRITES } from './illustratedCharacterSprites';
import { readProtectedStorage, writeProtectedStorage } from '../utils/secureSaveStorage';
import { CutsceneMusicMood, CutsceneSfxCue } from '../services/cutsceneMusicEngine';
import { CharacterId, EmotionState, GestureState, VoiceProfile } from '../types/game';
import { buildAllSeriesCutscenes } from './seriesCutscenesChoreography';

export type CoreCutsceneId =
  | 'cutscene_1_introduction'
  | 'cutscene_2_board_meeting'
  | 'cutscene_6_season_finale'
  | 'cutscene_86_stage_300_eternal_crown';

export type CutsceneId = CoreCutsceneId | `series_cs_${string}`;

export type CutsceneTvCameraMove =
  | 'wide_establish'
  | 'slow_push_in'
  | 'whip_pan_left'
  | 'whip_pan_right'
  | 'handheld_shake'
  | 'split_screen';

export type CutsceneLightingGrade =
  | 'golden_hour'
  | 'cool_tension'
  | 'flashbulbs'
  | 'crimson_clash'
  | 'velvet_glam'
  | 'noir_shadow'
  | 'none';

export type CutsceneEnvironmentId =
  | 'city_sunrise'
  | 'suv_curb'
  | 'office_lobby'
  | 'elevator_reveal'
  | 'boardroom'
  | 'company_lounge'
  | 'evening_hallway'
  | 'investor_room'
  | 'rooftop_night'
  | 'secret_document'
  | 'confessional_studio'
  | 'upscale_restaurant'
  | 'night_surveillance'
  | 'company_archives'
  | 'marcus_office';

export type CutsceneCameraPreset =
  | 'aerial_sunrise'
  | 'push_highrise'
  | 'suv_closeup_nylah'
  | 'suv_mirror_zena'
  | 'phone_jayda'
  | 'lobby_walk_nyx'
  | 'elevator_open_carmen'
  | 'atrium_priya'
  | 'skate_saige'
  | 'group_orbit_360'
  | 'elevator_boardroom_reveal'
  | 'boardroom_wide'
  | 'boardroom_speaker_left'
  | 'boardroom_speaker_right'
  | 'boardroom_tv_push'
  | 'lounge_duo'
  | 'lounge_wide'
  | 'phone_text_closeup'
  | 'hallway_night_nyx'
  | 'hallway_elevator_priya'
  | 'investor_wide'
  | 'investor_panel'
  | 'investor_nyx_zoom'
  | 'rooftop_skyline'
  | 'rooftop_helicopter_pullback'
  | 'contract_signature_zoom'
  | 'confessional_closeup'
  | 'restaurant_wide'
  | 'restaurant_faceoff'
  | 'restaurant_folder_closeup'
  | 'surveillance_watch'
  | 'surveillance_pullaway'
  | 'table_reaction_pan'
  | 'nyx_freeze_zoom'
  | 'archives_wide'
  | 'archives_cabinet_zoom'
  | 'archives_stamp_closeup'
  | 'marcus_office_wide'
  | 'marcus_desk_faceoff'
  | 'marcus_window_turn'
  | 'boardroom_rain_orbit'
  | 'nylah_extreme_closeup';

export type CutsceneStageActorSpeakerKey =
  | 'nylah'
  | 'zena'
  | 'jayda'
  | 'nyx'
  | 'carmen'
  | 'priya'
  | 'saige'
  | 'executive'
  | 'brielle'
  | 'marcus'
  | 'roxy'
  | 'keisha'
  | 'monique'
  | 'raquel'
  | 'tashia'
  | 'skylar'
  | 'lexi'
  | 'tiana'
  | 'valentina'
  | 'diamond'
  | 'khalil'
  | 'trey'
  | 'darius'
  | 'malik'
  | 'maya'
  | 'chloe'
  | 'imani'
  | 'raven'
  | 'zuri'
  | 'chanel'
  | 'julian'
  | 'nasir'
  | 'zari'
  | 'kenya'
  | 'gisele'
  | 'sasha'
  | 'taliyah'
  | 'celeste'
  | 'simone'
  | 'devon'
  | 'phoenix'
  | 'jordan'
  | 'nia'
  | 'cayla'
  | 'miles'
  | 'camille'
  | 'kory'
  | 'monae'
  | 'zora'
  | (string & {});

export type CutsceneSpeakerKey =
  | CutsceneStageActorSpeakerKey
  | 'unknown_woman'
  | 'narrator'
  | 'unknown_caller'
  | 'mysterious_voice'
  | 'investor_1'
  | 'investor_2'
  | 'investor_3'
  | 'title_card';

export type CutsceneActorMotion =
  | 'walk_in_left'
  | 'walk_in_right'
  | 'step_forward'
  | 'skate_in'
  | 'elevator_step'
  | 'seated_table'
  | 'turn_suspicious'
  | 'walk_away'
  | 'stand_rooftop'
  | 'closeup_focus'
  | 'idle';

export interface CutsceneStageActor {
  speakerKey: CutsceneStageActorSpeakerKey;
  /** Horizontal stage coordinate from -1 (far left) to +1 (far right) */
  slotX: number;
  /** Depth scale multiplier (e.g. 0.82 background, 1.0 midground, 1.18 close-up) */
  scale: number;
  /** Vertical ground offset in % (0 = standing on floor, negative = seated behind table) */
  groundOffsetPct?: number;
  motion: CutsceneActorMotion;
  emotion: EmotionState;
  gesture: GestureState;
  propTag?: 'phone' | 'laptop' | 'drink' | 'skateboard' | 'portfolio' | 'mirror';
}

export interface CutsceneChoiceImpact {
  friendshipDeltas: Partial<Record<CharacterId, number>>;
  rivalryDeltas: Partial<Record<CharacterId, number>>;
  trustDeltas: Partial<Record<CharacterId, number>>;
  respectDeltas: Partial<Record<CharacterId, number>>;
  carmenRelationshipDelta: number;
  reputationDelta: number;
  influenceDelta: number;
  dramaDelta: number;
  memorySummary: string;
}

export interface CutsceneChoiceOption {
  id: 'A' | 'B' | 'C';
  label: string;
  subtitle: string;
  strategyBadge: string;
  impact: CutsceneChoiceImpact;
  reactionBeats: CutsceneBeat[];
  investorCallbackLine: string;
}

export interface CutsceneBeat {
  id: string;
  sceneHeader?: string;
  speakerKey: CutsceneSpeakerKey;
  speakerLabel: string;
  text: string;
  stageDirection?: string;
  environmentId: CutsceneEnvironmentId;
  cameraPreset: CutsceneCameraPreset;
  musicMood: CutsceneMusicMood;
  sfxCue?: CutsceneSfxCue;
  /** Live 3D wall screen display text (Boardroom / Investor Room) */
  wallScreenHeadline?: string;
  wallScreenSubtext?: string;
  wallScreenMode?:
    | 'brand'
    | 'empire_project'
    | 'million_dollar'
    | 'tv_executive'
    | 'tv_black'
    | 'pitch_charts'
    | 'contract_doc'
    | 'email_notice'
    | 'competitor_logo'
    | 'security_audit'
    | 'phase_two'
    | 'participants_doc'
    | 'northstar_live'
    | 'founding_review'
    | 'unknown_call';
  /** Animated elevator door state (0 = closed, 1 = fully open) */
  elevatorOpen?: number;
  /** Animated 3D prop toggles */
  showSuv?: boolean;
  showSkateboard?: boolean;
  showLaptopOpen?: boolean;
  showHelicopter?: boolean;
  /** Overlay cutouts / visual moments */
  showExecutiveMonitor?: boolean;
  showInvestorsPanel?: boolean;
  activeInvestorIndex?: 0 | 1 | 2;
  /** Cutscene 7 / 12 / 13 / 14 / 19 executive alert or dossier card overlay */
  emailOverlay?: {
    subject: string;
    from: string;
    body: string;
    companyName?: string;
    highlightBadge?: string;
  };
  /** Cutscene 17 viral social-media leak & live comment section overlay */
  socialLeakOverlay?: {
    headline: string;
    sourceHandle: string;
    subcopy: string;
    comments: Array<{ user: string; text: string }>;
  };
  /** Cutscene 20 encrypted incoming video call overlay from Unknown Woman */
  showUnknownWomanCall?: boolean;
  /** Cutscene 20 midnight storm rain on boardroom glass */
  rainEffect?: boolean;
  /** Cutscene 12 hijacked broadcast displaying all 7 women's dossier photos with file numbers */
  showSevenPhotosMonitor?: boolean;
  /** Cutscene 12 & 14 dramatic lighting flicker */
  lightsFlicker?: boolean;
  /** Cutscene 10 reality-show confessional lower-third studio nameplate */
  confessionalBanner?: {
    name: string;
    role: string;
    accentHex: string;
  };
  phoneNotification?: {
    sender: string;
    message: string;
    replyMessage?: string;
    timeLabel?: string;
  };
  titleCardLines?: string[];
  cutToBlack?: boolean;
  /** Pause timing in ms for cinematic rhythm */
  pauseBeforeMs?: number;
  pauseAfterMs?: number;
  /** TV-series dynamic multi-shot camera choreography */
  cameraMove?: CutsceneTvCameraMove;
  /** TV-series dramatic lighting & color-grade tint */
  lightingGrade?: CutsceneLightingGrade;
  /** Split-screen tension face-off pair [leftSpeakerKey, rightSpeakerKey] */
  splitScreenActors?: [string, string];
  /** Visible animated 3D women on stage */
  actors: CutsceneStageActor[];
  /** Optional interactive choice prompt triggered immediately after this beat completes */
  choicePrompt?: {
    promptTitle: string;
    promptSubtitle: string;
    options: CutsceneChoiceOption[];
  };
}

export interface CinematicCutsceneDefinition {
  id: CutsceneId;
  order: number;
  code: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  locationLabel: string;
  /** Automatic story trigger rule — never replaces any playable episode */
  autoTriggerLabel: string;
  seasonNumber?: number;
  episodeId?: number;
  /** Reuses existing VENUES[venueId].backgroundUrl without duplicating image assets */
  venueBackgroundUrl?: string;
  triggerBeforeEpisodeId?: number;
  triggerAfterAct1EpisodeId?: number;
  triggerAfterAct2EpisodeId?: number;
  triggerAfterEpisodeId?: number;
  triggerOnNewGame?: boolean;
  hasInteractiveChoice?: boolean;
  beats: CutsceneBeat[];
}

export interface CutsceneActorMeta {
  speakerKey: CutsceneSpeakerKey;
  displayName: string;
  rigCharacterId: CharacterId;
  spriteUrl?: string;
  accentHex: string;
  roleTag: string;
  voiceProfile: VoiceProfile;
}

export const CUTSCENE_VISUAL_ASSETS = {
  executivePortrait,
  executiveFullBodySprite,
  investorsPanelImg,
} as const;

const EXECUTIVE_VOICE_PROFILE: VoiceProfile = {
  id: 'voice_cutscene_executive',
  characterId: 'executive',
  voiceId: 'voice_cutscene_executive',
  label: 'Mysterious Executive (Deep Boardroom Authority)',
  archetypeTag: 'Executive',
  sex: 'male',
  geminiVoiceName: 'Orus',
  age: 44,
  pitch: 0.84,
  rate: 0.93,
  pitchOffset: 0.84,
  speakingRate: 0.93,
  fallbackVoiceSlot: 1,
  cadenceDescription: 'Cold, commanding corporate billionaire baritone',
  stylePrompt:
    '44-year-old mysterious billionaire corporate executive with a deep, calm, chillingly authoritative baritone voice. Unhurried, crisp broadcast precision with subtle intrigue.',
};

const UNKNOWN_CALLER_VOICE_PROFILE: VoiceProfile = {
  id: 'voice_cutscene_unknown_caller',
  characterId: 'unknown_caller',
  voiceId: 'voice_cutscene_unknown_caller',
  label: 'Unknown Caller (Low Whispered Syndicate Voice)',
  archetypeTag: 'Mysterious Caller',
  sex: 'male',
  geminiVoiceName: 'Enceladus',
  age: 38,
  pitch: 0.82,
  rate: 0.95,
  pitchOffset: 0.82,
  speakingRate: 0.95,
  fallbackVoiceSlot: 2,
  cadenceDescription: 'Low, urgent covert phone caller baritone',
  stylePrompt:
    '38-year-old secretive high-stakes investor calling late at night. Low, tense, urgent voice with crisp phone-line intensity and impatience.',
};

const MYSTERIOUS_VOICE_PROFILE: VoiceProfile = {
  id: 'voice_cutscene_mysterious_voice',
  characterId: 'mysterious_voice',
  voiceId: 'voice_cutscene_mysterious_voice',
  label: 'Mysterious Voice (Pre-Recorded Broadcast Mastermind)',
  archetypeTag: 'Mastermind',
  sex: 'male',
  geminiVoiceName: 'Alnilam',
  age: 46,
  pitch: 0.79,
  rate: 0.9,
  pitchOffset: 0.79,
  speakingRate: 0.9,
  fallbackVoiceSlot: 1,
  cadenceDescription: 'Chilling, calculated pre-recorded mastermind baritone',
  stylePrompt:
    '46-year-old unseen corporate mastermind speaking through an encrypted pre-recorded boardroom broadcast. Deep, calm, ominous, hyper-controlled baritone with eerie poise and deliberate theatrical pauses.',
};

const INVESTOR_1_VOICE_PROFILE: VoiceProfile = {
  id: 'voice_cutscene_investor_1',
  characterId: 'investor_1',
  voiceId: 'voice_cutscene_investor_1',
  label: 'Investor 1 (Senior Venture Partner)',
  archetypeTag: 'Venture Partner',
  sex: 'male',
  geminiVoiceName: 'Fenrir',
  age: 48,
  pitch: 0.86,
  rate: 0.94,
  pitchOffset: 0.86,
  speakingRate: 0.94,
  fallbackVoiceSlot: 0,
  cadenceDescription: 'Seasoned venture capitalist deep baritone',
  stylePrompt:
    '48-year-old Black male managing venture capital partner with a deep, commanding, measured boardroom voice. Skeptical, shrewd, and dramatic when delivering a shock condition.',
};

const INVESTOR_2_VOICE_PROFILE: VoiceProfile = {
  id: 'voice_cutscene_investor_2',
  characterId: 'investor_2',
  voiceId: 'voice_cutscene_investor_2',
  label: 'Investor 2 (Managing Partner)',
  archetypeTag: 'Managing Partner',
  sex: 'female',
  geminiVoiceName: 'Kore',
  age: 41,
  pitch: 0.94,
  rate: 0.98,
  pitchOffset: 0.94,
  speakingRate: 0.98,
  fallbackVoiceSlot: 3,
  cadenceDescription: 'Sharp analytical managing partner contralto',
  stylePrompt:
    '41-year-old sharp female venture capital managing partner with a crisp, analytical, unimpressed executive voice demanding proof of execution.',
};

const INVESTOR_3_VOICE_PROFILE: VoiceProfile = {
  id: 'voice_cutscene_investor_3',
  characterId: 'investor_3',
  voiceId: 'voice_cutscene_investor_3',
  label: 'Investor 3 (Private Equity Lead)',
  archetypeTag: 'Equity Lead',
  sex: 'male',
  geminiVoiceName: 'Charon',
  age: 50,
  pitch: 0.88,
  rate: 0.92,
  pitchOffset: 0.88,
  speakingRate: 0.92,
  fallbackVoiceSlot: 4,
  cadenceDescription: 'Direct, incisive private equity baritone',
  stylePrompt:
    '50-year-old seasoned private equity investor with a blunt, direct, challenging executive delivery.',
};

function resolveVoiceOrFallback(charId: string, fallbackKey: string): VoiceProfile {
  return (
    getCharacterVoiceProfile(charId) ||
    VOICE_PROFILES[fallbackKey] ||
    VOICE_PROFILES.voice_the_boss_f
  );
}

/**
 * Exact 7 Canonical Women + Supporting Cutscene Voices
 * (Nylah uses the canonical `amara` sprite/voice with orange jacket & sneakers; zero character duplication.)
 */
export const CUTSCENE_CAST_META: Record<CutsceneSpeakerKey, CutsceneActorMeta> = {
  nylah: {
    speakerKey: 'nylah',
    displayName: 'Nylah',
    rigCharacterId: 'amara',
    spriteUrl: ILLUSTRATED_2D_SPRITES.amara,
    accentHex: CAST_ROSTER.amara?.accentColor || '#f97316',
    roleTag: 'The Boss & Dealmaker',
    voiceProfile: resolveVoiceOrFallback('amara', 'voice_the_hustler_f'),
  },
  zena: {
    speakerKey: 'zena',
    displayName: 'Zena',
    rigCharacterId: 'zena',
    spriteUrl: ILLUSTRATED_2D_SPRITES.zena,
    accentHex: CAST_ROSTER.zena?.accentColor || '#c084fc',
    roleTag: 'Luxury Brand Visionary',
    voiceProfile: resolveVoiceOrFallback('zena', 'voice_the_chill_f'),
  },
  jayda: {
    speakerKey: 'jayda',
    displayName: 'Jayda',
    rigCharacterId: 'jayda',
    spriteUrl: ILLUSTRATED_2D_SPRITES.jayda,
    accentHex: CAST_ROSTER.jayda?.accentColor || '#f59e0b',
    roleTag: 'Unfiltered Truth-Teller',
    voiceProfile: resolveVoiceOrFallback('jayda', 'voice_the_sassy_girl_f'),
  },
  nyx: {
    speakerKey: 'nyx',
    displayName: 'Nyx',
    rigCharacterId: 'nyx',
    spriteUrl: ILLUSTRATED_2D_SPRITES.nyx,
    accentHex: CAST_ROSTER.nyx?.accentColor || '#fb7185',
    roleTag: 'The Calculating Wildcard',
    voiceProfile: resolveVoiceOrFallback('nyx', 'voice_the_hood_comedian_f'),
  },
  carmen: {
    speakerKey: 'carmen',
    displayName: 'Carmen',
    rigCharacterId: 'carmen',
    spriteUrl: ILLUSTRATED_2D_SPRITES.carmen,
    accentHex: CAST_ROSTER.carmen?.accentColor || '#818cf8',
    roleTag: 'Self-Made Disruptor',
    voiceProfile: resolveVoiceOrFallback('carmen', 'voice_the_boss_f'),
  },
  priya: {
    speakerKey: 'priya',
    displayName: 'Priya',
    rigCharacterId: 'priya',
    spriteUrl: ILLUSTRATED_2D_SPRITES.priya,
    accentHex: CAST_ROSTER.priya?.accentColor || '#38bdf8',
    roleTag: 'Strategy & Research Lead',
    voiceProfile: resolveVoiceOrFallback('priya', 'voice_the_fashionista_f'),
  },
  saige: {
    speakerKey: 'saige',
    displayName: 'Saige',
    rigCharacterId: 'saige',
    spriteUrl: ILLUSTRATED_2D_SPRITES.saige,
    accentHex: CAST_ROSTER.saige?.accentColor || '#a855f7',
    roleTag: 'Culture & Street Strategist',
    voiceProfile: resolveVoiceOrFallback('saige', 'voice_the_sneaky_mastermind_f'),
  },
  brielle: {
    speakerKey: 'brielle',
    displayName: 'Brielle',
    rigCharacterId: 'brielle',
    spriteUrl: ILLUSTRATED_2D_SPRITES.brielle,
    accentHex: CAST_ROSTER.brielle?.accentColor || '#eab308',
    roleTag: 'The Brickell Broker · Rival',
    voiceProfile: resolveVoiceOrFallback('brielle', 'voice_the_boss_f'),
  },
  marcus: {
    speakerKey: 'marcus',
    displayName: 'Marcus',
    rigCharacterId: 'marcus',
    spriteUrl: ILLUSTRATED_2D_SPRITES.marcus,
    accentHex: CAST_ROSTER.marcus?.accentColor || '#0284c7',
    roleTag: 'The Atlanta Mogul · Northstar Contact',
    voiceProfile: resolveVoiceOrFallback('marcus', 'voice_the_boss_m'),
  },
  unknown_woman: {
    speakerKey: 'unknown_woman',
    displayName: 'Unknown Woman',
    rigCharacterId: 'unknown_woman',
    spriteUrl: ILLUSTRATED_2D_SPRITES.luna,
    accentHex: '#e11d48',
    roleTag: 'Encrypted Video Caller',
    voiceProfile: {
      id: 'voice_unknown_woman_f',
      characterId: 'unknown_woman',
      voiceId: 'voice_unknown_woman_f',
      label: 'Enigmatic Shadowed Alto',
      archetypeTag: 'Shadowed Rival',
      sex: 'female',
      geminiVoiceName: 'Gacrux',
      age: 34,
      pitch: 0.89,
      rate: 0.94,
      pitchOffset: 0.89,
      speakingRate: 0.94,
      fallbackVoiceSlot: 3,
      cadenceDescription: 'Velvety, icy, deliberate adult female contralto',
      stylePrompt:
        '34-year-old enigmatic woman speaking over an encrypted video call in a velvety, icy, deliberate adult female contralto carrying quiet menace and intimate history with Nylah.',
    },
  },
  narrator: {
    speakerKey: 'narrator',
    displayName: 'Narrator',
    rigCharacterId: 'narrator',
    spriteUrl: ILLUSTRATED_2D_SPRITES.narrator,
    accentHex: '#f59e0b',
    roleTag: 'Voiceover',
    voiceProfile: VOICE_PROFILES.voice_narrator_broadcast,
  },
  executive: {
    speakerKey: 'executive',
    displayName: 'Executive',
    rigCharacterId: 'executive',
    spriteUrl: executiveFullBodySprite,
    accentHex: '#38bdf8',
    roleTag: 'Mysterious Business Executive',
    voiceProfile: EXECUTIVE_VOICE_PROFILE,
  },
  unknown_caller: {
    speakerKey: 'unknown_caller',
    displayName: 'Unknown Caller',
    rigCharacterId: 'unknown_caller',
    spriteUrl: ILLUSTRATED_2D_SPRITES.luna,
    accentHex: '#f43f5e',
    roleTag: 'Encrypted Line',
    voiceProfile: UNKNOWN_CALLER_VOICE_PROFILE,
  },
  mysterious_voice: {
    speakerKey: 'mysterious_voice',
    displayName: 'Mysterious Voice',
    rigCharacterId: 'mysterious_voice',
    spriteUrl: executiveFullBodySprite,
    accentHex: '#e11d48',
    roleTag: 'Hijacked Broadcast',
    voiceProfile: MYSTERIOUS_VOICE_PROFILE,
  },
  investor_1: {
    speakerKey: 'investor_1',
    displayName: 'Investor 1',
    rigCharacterId: 'investor_1',
    spriteUrl: executiveFullBodySprite,
    accentHex: '#eab308',
    roleTag: 'Lead Venture Partner',
    voiceProfile: INVESTOR_1_VOICE_PROFILE,
  },
  investor_2: {
    speakerKey: 'investor_2',
    displayName: 'Investor 2',
    rigCharacterId: 'investor_2',
    spriteUrl: executiveFullBodySprite,
    accentHex: '#94a3b8',
    roleTag: 'Managing Partner',
    voiceProfile: INVESTOR_2_VOICE_PROFILE,
  },
  investor_3: {
    speakerKey: 'investor_3',
    displayName: 'Investor 3',
    rigCharacterId: 'investor_3',
    spriteUrl: executiveFullBodySprite,
    accentHex: '#60a5fa',
    roleTag: 'Private Equity Lead',
    voiceProfile: INVESTOR_3_VOICE_PROFILE,
  },
  title_card: {
    speakerKey: 'title_card',
    displayName: 'Baddies to Boardrooms',
    rigCharacterId: 'narrator',
    spriteUrl: ILLUSTRATED_2D_SPRITES.narrator,
    accentHex: '#ec4899',
    roleTag: 'Cinematic Title',
    voiceProfile: VOICE_PROFILES.voice_narrator_broadcast,
  },
  // Additive Gen 1–4 Cast Entries (each locked to their exact existing CAST_ROSTER sprite & unique voice profile)
  ...(
    [
      'roxy',
      'keisha',
      'monique',
      'raquel',
      'tashia',
      'skylar',
      'lexi',
      'tiana',
      'valentina',
      'diamond',
      'khalil',
      'trey',
      'darius',
      'malik',
      'maya',
      'chloe',
      'imani',
      'raven',
      'zuri',
      'chanel',
      'julian',
      'nasir',
      'zari',
      'kenya',
      'gisele',
      'sasha',
      'taliyah',
      'celeste',
      'simone',
      'devon',
      'phoenix',
      'jordan',
      'nia',
      'cayla',
      'miles',
      'camille',
      'kory',
      'monae',
      'zora',
    ] as const
  ).reduce(
    (acc, id) => {
      const member = CAST_ROSTER[id];
      const fallbackVoiceKey =
        member?.voiceProfileId ||
        (member?.sex === 'male' ? 'voice_the_boss_m' : 'voice_the_boss_f');
      acc[id] = {
        speakerKey: id,
        displayName: member?.name || id.charAt(0).toUpperCase() + id.slice(1),
        rigCharacterId: id,
        spriteUrl: ILLUSTRATED_2D_SPRITES[id] || member?.portraitUrl,
        accentHex: member?.accentColor || '#ec4899',
        roleTag: member?.moniker || 'Featured Cast',
        voiceProfile: resolveVoiceOrFallback(id, fallbackVoiceKey),
      };
      return acc;
    },
    {} as Record<string, CutsceneActorMeta>
  ),
} as Record<string, CutsceneActorMeta>;

// Register every remaining CAST_ROSTER character seamlessly into CUTSCENE_CAST_META
// so all 25 seasons of TV-series cutscenes reuse existing sprites with zero missing speakers.
Object.entries(CAST_ROSTER).forEach(([cid, member]) => {
  if (!member) return;
  if (cid === 'amara' || cid in CUTSCENE_CAST_META) return;
  const fallbackVoiceKey =
    member.voiceProfileId ||
    (member.sex === 'male' ? 'voice_the_boss_m' : 'voice_the_boss_f');
  CUTSCENE_CAST_META[cid] = {
    speakerKey: cid,
    displayName: member.name || cid.charAt(0).toUpperCase() + cid.slice(1),
    rigCharacterId: cid as CharacterId,
    spriteUrl:
      (ILLUSTRATED_2D_SPRITES as Record<string, string | undefined>)[cid] || member.portraitUrl,
    accentHex: member.accentColor || '#ec4899',
    roleTag: member.moniker || 'Featured Cast',
    voiceProfile: resolveVoiceOrFallback(cid, fallbackVoiceKey),
  };
});

export function resolveCutsceneActorMeta(speakerKey: string | undefined): CutsceneActorMeta {
  if (!speakerKey) return CUTSCENE_CAST_META.narrator;
  const normalized = speakerKey.toLowerCase();
  if (normalized === 'amara') return CUTSCENE_CAST_META.nylah;
  if (normalized === 'shea' || normalized === 'tyshea') return CUTSCENE_CAST_META.monique;
  if (CUTSCENE_CAST_META[normalized]) return CUTSCENE_CAST_META[normalized];
  const roster = CAST_ROSTER[normalized as CharacterId];
  if (roster) {
    return {
      speakerKey: normalized,
      displayName: roster.name,
      rigCharacterId: normalized as CharacterId,
      spriteUrl:
        (ILLUSTRATED_2D_SPRITES as Record<string, string | undefined>)[normalized] ||
        roster.portraitUrl,
      accentHex: roster.accentColor || '#ec4899',
      roleTag: roster.moniker || 'Featured Cast',
      voiceProfile: resolveVoiceOrFallback(
        normalized,
        roster.sex === 'male' ? 'voice_the_boss_m' : 'voice_the_boss_f'
      ),
    };
  }
  return CUTSCENE_CAST_META.narrator;
}

// Helper to build a full 7-woman ensemble around a scene cleanly
function buildSevenWomanEnsemble(
  focusSpeaker: 'nylah' | 'zena' | 'jayda' | 'nyx' | 'carmen' | 'priya' | 'saige' | null,
  mode: 'lobby' | 'boardroom' | 'investor' | 'rooftop',
  overrideEmotions?: Partial<Record<'nylah' | 'zena' | 'jayda' | 'nyx' | 'carmen' | 'priya' | 'saige', EmotionState>>,
  overrideGestures?: Partial<Record<'nylah' | 'zena' | 'jayda' | 'nyx' | 'carmen' | 'priya' | 'saige', GestureState>>
): CutsceneStageActor[] {
  const order: Array<'saige' | 'priya' | 'zena' | 'nylah' | 'jayda' | 'carmen' | 'nyx'> = [
    'saige',
    'priya',
    'zena',
    'nylah',
    'jayda',
    'carmen',
    'nyx',
  ];
  const slots = [-0.82, -0.55, -0.28, 0.0, 0.28, 0.55, 0.82];
  return order.map((key, idx) => {
    const isFocus = focusSpeaker === key;
    const baseScale = isFocus ? 0.98 : 0.94;
    return {
      speakerKey: key,
      slotX: slots[idx],
      scale: baseScale,
      groundOffsetPct: 0,
      motion:
        mode === 'boardroom'
          ? 'seated_table'
          : mode === 'rooftop'
            ? 'stand_rooftop'
            : isFocus
              ? 'step_forward'
              : 'idle',
      emotion: overrideEmotions?.[key] || (isFocus ? 'confident' : 'amused'),
      gesture: overrideGestures?.[key] || (isFocus ? 'pointing' : 'idle'),
      propTag: mode === 'boardroom' && key === 'priya' ? 'laptop' : undefined,
    };
  });
}

function buildGen4Ensemble(
  speakers: Array<CutsceneStageActor['speakerKey']>,
  activeSpeaker: CutsceneStageActor['speakerKey'] | null,
  emotions: Partial<Record<CutsceneStageActor['speakerKey'], EmotionState>> = {},
  gestures: Partial<Record<CutsceneStageActor['speakerKey'], GestureState>> = {},
  seated = false
): CutsceneStageActor[] {
  const count = speakers.length;
  return speakers.map((speakerKey, idx) => {
    const slotX =
      count === 1 ? 0 : Number((-0.78 + (idx / (count - 1)) * 1.56).toFixed(2));
    const isActive = activeSpeaker === speakerKey;
    const motion: CutsceneActorMotion = isActive
      ? 'step_forward'
      : seated
        ? 'seated_table'
        : 'idle';
    return {
      speakerKey,
      slotX,
      scale: isActive ? (count >= 5 ? 1.0 : 1.06) : count >= 5 ? 0.92 : 0.95,
      groundOffsetPct: seated ? -2 : 0,
      motion,
      emotion: emotions[speakerKey] || 'confident',
      gesture: gestures[speakerKey] || (isActive ? 'pointing' : 'idle'),
    };
  });
}

export const CINEMATIC_CUTSCENES: CinematicCutsceneDefinition[] = [
  // =========================================================================
  // CUTSCENE 1 — THE INTRODUCTION (AMARA CHANGED TO NYLAH)
  // =========================================================================
  {
    id: 'cutscene_1_introduction',
    order: 1,
    code: 'CUTSCENE 01',
    title: 'The Introduction',
    subtitle: 'Seven Women. Seven Personalities. One Empire.',
    durationLabel: '~90 sec',
    locationLabel: 'Sunrise Cityscape · Luxury High-Rise · Glass Boardroom',
    autoTriggerLabel: 'Plays at Story Opening (Season 1 · Episode 1)',
    triggerBeforeEpisodeId: 1,
    triggerOnNewGame: true,
    beats: [
      {
        id: 'c1_s1_b1',
        sceneHeader: 'Scene 1 · City Establishing Shot',
        speakerKey: 'narrator',
        speakerLabel: 'Narrator',
        text: "They said we were too loud. Too ambitious. Too different. They said girls like us would never make it into the boardroom.",
        stageDirection:
          'Wide aerial camera sweeps across the sunlit skyline at sunrise as city traffic glides below glowing skyscrapers.',
        environmentId: 'city_sunrise',
        cameraPreset: 'aerial_sunrise',
        musicMood: 'hiphop_empire',
        sfxCue: 'bass_drop',
        pauseBeforeMs: 900,
        pauseAfterMs: 450,
        actors: [],
      },
      {
        id: 'c1_s1_b2',
        sceneHeader: 'Scene 1 · Luxury High-Rise Approach',
        speakerKey: 'narrator',
        speakerLabel: 'Narrator',
        text: "But they forgot one thing. We don't need permission to build an empire.",
        stageDirection:
          'Camera pushes smoothly toward a towering glass luxury high-rise catching golden sunrise reflections.',
        environmentId: 'city_sunrise',
        cameraPreset: 'push_highrise',
        musicMood: 'hiphop_empire',
        pauseBeforeMs: 250,
        pauseAfterMs: 550,
        actors: [],
      },
      {
        id: 'c1_s2_nylah',
        sceneHeader: 'Scene 2 · The Girls Arrive',
        speakerKey: 'nylah',
        speakerLabel: 'Nylah',
        text: "Everybody wants to be a boss until it's time to make boss decisions.",
        stageDirection:
          'Nylah walks confidently toward a luxury black SUV. Close-up highlights her signature orange jacket and matching orange sneakers.',
        environmentId: 'suv_curb',
        cameraPreset: 'suv_closeup_nylah',
        musicMood: 'hiphop_empire',
        sfxCue: 'suv_engine',
        showSuv: true,
        pauseBeforeMs: 300,
        pauseAfterMs: 350,
        actors: [
          {
            speakerKey: 'nylah',
            slotX: -0.05,
            scale: 1.12,
            motion: 'walk_in_left',
            emotion: 'confident',
            gesture: 'hands_on_hips',
          },
        ],
      },
      {
        id: 'c1_s2_zena',
        sceneHeader: 'Scene 2 · The Girls Arrive',
        speakerKey: 'zena',
        speakerLabel: 'Zena',
        text: 'Please. I was born ready. I just needed the right bank account.',
        stageDirection: 'Zena checks and fixes her braids in the passenger-side mirror of the luxury black SUV.',
        environmentId: 'suv_curb',
        cameraPreset: 'suv_mirror_zena',
        musicMood: 'hiphop_empire',
        showSuv: true,
        pauseBeforeMs: 200,
        pauseAfterMs: 350,
        actors: [
          {
            speakerKey: 'zena',
            slotX: 0.08,
            scale: 1.1,
            motion: 'closeup_focus',
            emotion: 'amused',
            gesture: 'hair_flip',
            propTag: 'mirror',
          },
        ],
      },
      {
        id: 'c1_s2_jayda',
        sceneHeader: 'Scene 2 · The Girls Arrive',
        speakerKey: 'jayda',
        speakerLabel: 'Jayda',
        text: "I hope this meeting comes with food. I didn't wake up this early to discuss somebody else's dreams.",
        stageDirection: 'Jayda laughs effortlessly while checking messages on her glowing phone outside the tower entrance.',
        environmentId: 'suv_curb',
        cameraPreset: 'phone_jayda',
        musicMood: 'hiphop_empire',
        sfxCue: 'phone_text',
        showSuv: true,
        pauseBeforeMs: 200,
        pauseAfterMs: 350,
        actors: [
          {
            speakerKey: 'jayda',
            slotX: 0,
            scale: 0.98,
            groundOffsetPct: 0,
            motion: 'walk_in_right',
            emotion: 'laughing',
            gesture: 'shrugging',
            propTag: 'phone',
          },
        ],
      },
      {
        id: 'c1_s2_nyx',
        sceneHeader: 'Scene 2 · The Girls Arrive',
        speakerKey: 'nyx',
        speakerLabel: 'Nyx',
        text: 'Some people talk about success. Other people calculate it.',
        stageDirection: 'Nyx strides purposefully across the reflective marble floor of the luxury office lobby.',
        environmentId: 'office_lobby',
        cameraPreset: 'lobby_walk_nyx',
        musicMood: 'hiphop_empire',
        pauseBeforeMs: 220,
        pauseAfterMs: 350,
        actors: [
          {
            speakerKey: 'nyx',
            slotX: 0,
            scale: 1.12,
            motion: 'walk_in_left',
            emotion: 'scheming',
            gesture: 'leaning_in',
          },
        ],
      },
      {
        id: 'c1_s2_carmen',
        sceneHeader: 'Scene 2 · The Girls Arrive',
        speakerKey: 'carmen',
        speakerLabel: 'Carmen',
        text: "I'm not competing with anybody. I'm competing with the version of me that had nothing.",
        stageDirection: 'Brass and glass elevator doors chime and slide open as Carmen steps smoothly forward.',
        environmentId: 'office_lobby',
        cameraPreset: 'elevator_open_carmen',
        musicMood: 'hiphop_empire',
        sfxCue: 'elevator_ding',
        elevatorOpen: 1,
        pauseBeforeMs: 300,
        pauseAfterMs: 380,
        actors: [
          {
            speakerKey: 'carmen',
            slotX: 0,
            scale: 1.12,
            motion: 'elevator_step',
            emotion: 'confident',
            gesture: 'hands_on_hips',
          },
        ],
      },
      {
        id: 'c1_s2_priya',
        sceneHeader: 'Scene 2 · The Girls Arrive',
        speakerKey: 'priya',
        speakerLabel: 'Priya',
        text: 'Everybody sees the attitude. Nobody sees the work behind it.',
        stageDirection: 'Priya glides through the glass atrium carrying her executive laptop and leather business portfolio.',
        environmentId: 'office_lobby',
        cameraPreset: 'atrium_priya',
        musicMood: 'hiphop_empire',
        pauseBeforeMs: 200,
        pauseAfterMs: 350,
        actors: [
          {
            speakerKey: 'priya',
            slotX: -0.04,
            scale: 1.1,
            motion: 'walk_in_right',
            emotion: 'confident',
            gesture: 'hands_on_hips',
            propTag: 'portfolio',
          },
        ],
      },
      {
        id: 'c1_s2_saige',
        sceneHeader: 'Scene 2 · The Girls Arrive',
        speakerKey: 'saige',
        speakerLabel: 'Saige',
        text: "Corporate world? Cute. Let's see if corporate can handle us.",
        stageDirection: 'Saige skates smoothly up to the high-rise entrance plaza on her skateboard and pops to a sharp stop.',
        environmentId: 'suv_curb',
        cameraPreset: 'skate_saige',
        musicMood: 'hiphop_empire',
        sfxCue: 'skateboard_roll',
        showSkateboard: true,
        pauseBeforeMs: 260,
        pauseAfterMs: 420,
        actors: [
          {
            speakerKey: 'saige',
            slotX: 0.04,
            scale: 1.12,
            motion: 'skate_in',
            emotion: 'amused',
            gesture: 'clapping_back',
            propTag: 'skateboard',
          },
        ],
      },
      {
        id: 'c1_s3_b1',
        sceneHeader: 'Scene 3 · The Group Entrance',
        speakerKey: 'jayda',
        speakerLabel: 'Jayda',
        text: "So, who's pretending to be professional first?",
        stageDirection: 'All seven women unite in the grand luxury office lobby as the camera orbits smoothly around the group.',
        environmentId: 'office_lobby',
        cameraPreset: 'group_orbit_360',
        musicMood: 'hiphop_empire',
        elevatorOpen: 0,
        pauseBeforeMs: 250,
        pauseAfterMs: 260,
        actors: buildSevenWomanEnsemble('jayda', 'lobby', { jayda: 'laughing', zena: 'amused' }, { jayda: 'shrugging' }),
      },
      {
        id: 'c1_s3_b2',
        sceneHeader: 'Scene 3 · The Group Entrance',
        speakerKey: 'zena',
        speakerLabel: 'Zena',
        text: 'Not you. We have standards.',
        stageDirection: 'Zena flips her hair with an effortless side-eye while the camera continues its 360-degree sweep.',
        environmentId: 'office_lobby',
        cameraPreset: 'group_orbit_360',
        musicMood: 'hiphop_empire',
        pauseBeforeMs: 140,
        pauseAfterMs: 240,
        actors: buildSevenWomanEnsemble('zena', 'lobby', { zena: 'confident', jayda: 'shocked' }, { zena: 'hair_flip' }),
      },
      {
        id: 'c1_s3_b3',
        sceneHeader: 'Scene 3 · The Group Entrance',
        speakerKey: 'jayda',
        speakerLabel: 'Jayda',
        text: "See? This is why I don't like working with family.",
        stageDirection: 'Jayda claps back playfully as Priya, Saige, and Carmen crack up.',
        environmentId: 'office_lobby',
        cameraPreset: 'group_orbit_360',
        musicMood: 'hiphop_empire',
        pauseBeforeMs: 140,
        pauseAfterMs: 240,
        actors: buildSevenWomanEnsemble('jayda', 'lobby', { jayda: 'amused', carmen: 'laughing', saige: 'amused' }, { jayda: 'clapping_back' }),
      },
      {
        id: 'c1_s3_b4',
        sceneHeader: 'Scene 3 · The Group Entrance',
        speakerKey: 'nylah',
        speakerLabel: 'Nylah',
        text: "Can we get upstairs before y'all embarrass the entire company?",
        stageDirection: 'Nylah steps forward leading the squad toward the executive elevator. Everybody laughs.',
        environmentId: 'office_lobby',
        cameraPreset: 'group_orbit_360',
        musicMood: 'hiphop_empire',
        sfxCue: 'group_laugh',
        pauseBeforeMs: 140,
        pauseAfterMs: 650,
        actors: buildSevenWomanEnsemble(
          'nylah',
          'lobby',
          {
            nylah: 'laughing',
            zena: 'laughing',
            jayda: 'laughing',
            nyx: 'amused',
            carmen: 'laughing',
            priya: 'laughing',
            saige: 'laughing',
          },
          { nylah: 'hands_on_hips' }
        ),
      },
      {
        id: 'c1_s4_reveal',
        sceneHeader: 'Scene 4 · The Reveal',
        speakerKey: 'narrator',
        speakerLabel: 'Narrator',
        text: 'Seven women. Seven personalities. One opportunity to turn ambition into an empire.',
        stageDirection:
          'The elevator doors slide wide open, unveiling a massive glass boardroom. Illuminated across the wall: BADDIES TO BOARDROOMS.',
        environmentId: 'elevator_reveal',
        cameraPreset: 'elevator_boardroom_reveal',
        musicMood: 'hiphop_empire',
        sfxCue: 'elevator_doors',
        elevatorOpen: 1,
        wallScreenMode: 'brand',
        wallScreenHeadline: 'BADDIES TO BOARDROOMS',
        wallScreenSubtext: 'EXECUTIVE EMPIRE HEADQUARTERS',
        pauseBeforeMs: 400,
        pauseAfterMs: 700,
        actors: buildSevenWomanEnsemble('nylah', 'lobby', {
          nylah: 'confident',
          zena: 'confident',
          jayda: 'confident',
          nyx: 'scheming',
          carmen: 'confident',
          priya: 'confident',
          saige: 'confident',
        }),
      },
      {
        id: 'c1_s4_title',
        sceneHeader: 'Title Sequence',
        speakerKey: 'title_card',
        speakerLabel: 'Baddies to Boardrooms',
        text: 'BADDIES TO BOARDROOMS',
        stageDirection: 'Cut to black. The gold title illuminates across the cinema frame.',
        environmentId: 'elevator_reveal',
        cameraPreset: 'elevator_boardroom_reveal',
        musicMood: 'hiphop_empire',
        sfxCue: 'bass_drop',
        cutToBlack: true,
        titleCardLines: ['BADDIES TO BOARDROOMS'],
        pauseBeforeMs: 250,
        pauseAfterMs: 2800,
        actors: [],
      },
    ],
  },

  // =========================================================================
  // CUTSCENE 2 — THE FIRST BOARD MEETING (AMARA CHANGED TO NYLAH)
  // =========================================================================
  {
    id: 'cutscene_2_board_meeting',
    order: 2,
    code: 'CUTSCENE 02',
    title: 'The First Board Meeting',
    subtitle: 'The Empire Project & The Million-Dollar Challenge',
    durationLabel: '~90 sec',
    locationLabel: 'Luxury Executive Boardroom',
    autoTriggerLabel: 'Plays After Season 1 · Episode 2',
    triggerBeforeEpisodeId: 3,
    triggerAfterEpisodeId: 2,
    beats: [
      {
        id: 'c2_b1',
        sceneHeader: 'Luxury Executive Boardroom · The Empire Project',
        speakerKey: 'nylah',
        speakerLabel: 'Nylah',
        text: "Okay, ladies. We're here to build something bigger than ourselves.",
        stageDirection:
          'All seven women sit around the long black marble conference table. The wall display reads: THE EMPIRE PROJECT.',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_wide',
        musicMood: 'boardroom_tension',
        wallScreenMode: 'empire_project',
        wallScreenHeadline: 'THE EMPIRE PROJECT',
        wallScreenSubtext: 'EXECUTIVE STRATEGY SESSION',
        pauseBeforeMs: 500,
        pauseAfterMs: 260,
        actors: buildSevenWomanEnsemble('nylah', 'boardroom', { nylah: 'confident' }, { nylah: 'pointing' }),
      },
      {
        id: 'c2_b2',
        speakerKey: 'jayda',
        speakerLabel: 'Jayda',
        text: 'Can we build something that pays weekly?',
        stageDirection: 'Jayda leans forward over the marble table with unapologetic Bronx energy.',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_speaker_right',
        musicMood: 'boardroom_tension',
        wallScreenMode: 'empire_project',
        wallScreenHeadline: 'THE EMPIRE PROJECT',
        pauseBeforeMs: 120,
        pauseAfterMs: 220,
        actors: buildSevenWomanEnsemble('jayda', 'boardroom', { jayda: 'amused', zena: 'angry' }, { jayda: 'shrugging' }),
      },
      {
        id: 'c2_b3',
        speakerKey: 'zena',
        speakerLabel: 'Zena',
        text: 'Can you let somebody finish one sentence?',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_speaker_left',
        musicMood: 'boardroom_tension',
        wallScreenMode: 'empire_project',
        wallScreenHeadline: 'THE EMPIRE PROJECT',
        pauseBeforeMs: 100,
        pauseAfterMs: 200,
        actors: buildSevenWomanEnsemble('zena', 'boardroom', { zena: 'angry', jayda: 'amused' }, { zena: 'clapping_back' }),
      },
      {
        id: 'c2_b4',
        speakerKey: 'jayda',
        speakerLabel: 'Jayda',
        text: 'Can you let somebody breathe?',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_speaker_right',
        musicMood: 'boardroom_tension',
        wallScreenMode: 'empire_project',
        wallScreenHeadline: 'THE EMPIRE PROJECT',
        pauseBeforeMs: 100,
        pauseAfterMs: 220,
        actors: buildSevenWomanEnsemble('jayda', 'boardroom', { jayda: 'angry', zena: 'suspicious' }, { jayda: 'clapping_back' }),
      },
      {
        id: 'c2_b5',
        speakerKey: 'carmen',
        speakerLabel: 'Carmen',
        text: "Y'all already arguing and we haven't made one dollar.",
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_speaker_right',
        musicMood: 'boardroom_tension',
        wallScreenMode: 'empire_project',
        wallScreenHeadline: 'THE EMPIRE PROJECT',
        pauseBeforeMs: 140,
        pauseAfterMs: 240,
        actors: buildSevenWomanEnsemble('carmen', 'boardroom', { carmen: 'suspicious' }, { carmen: 'hands_on_hips' }),
      },
      {
        id: 'c2_b6',
        speakerKey: 'nyx',
        speakerLabel: 'Nyx',
        text: "That's because nobody has presented an actual plan yet.",
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_speaker_right',
        musicMood: 'boardroom_tension',
        wallScreenMode: 'empire_project',
        wallScreenHeadline: 'THE EMPIRE PROJECT',
        pauseBeforeMs: 120,
        pauseAfterMs: 240,
        actors: buildSevenWomanEnsemble('nyx', 'boardroom', { nyx: 'scheming' }, { nyx: 'leaning_in' }),
      },
      {
        id: 'c2_b7',
        speakerKey: 'priya',
        speakerLabel: 'Priya',
        text: "I've been researching potential business opportunities. We need a strategy, funding, and a realistic timeline.",
        stageDirection: 'Priya opens her sleek laptop on the black marble conference table.',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_speaker_left',
        musicMood: 'boardroom_tension',
        sfxCue: 'laptop_chime',
        showLaptopOpen: true,
        wallScreenMode: 'empire_project',
        wallScreenHeadline: 'THE EMPIRE PROJECT',
        pauseBeforeMs: 180,
        pauseAfterMs: 260,
        actors: buildSevenWomanEnsemble('priya', 'boardroom', { priya: 'confident' }, { priya: 'pointing' }),
      },
      {
        id: 'c2_b8',
        speakerKey: 'saige',
        speakerLabel: 'Saige',
        text: 'And a little personality. Nobody wants to invest in a boring company.',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_speaker_left',
        musicMood: 'boardroom_tension',
        showLaptopOpen: true,
        wallScreenMode: 'empire_project',
        wallScreenHeadline: 'THE EMPIRE PROJECT',
        pauseBeforeMs: 120,
        pauseAfterMs: 240,
        actors: buildSevenWomanEnsemble('saige', 'boardroom', { saige: 'amused' }, { saige: 'shrugging' }),
      },
      {
        id: 'c2_b9',
        speakerKey: 'nylah',
        speakerLabel: 'Nylah',
        text: "Good. Because I didn't bring everybody here to play small.",
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_wide',
        musicMood: 'boardroom_tension',
        showLaptopOpen: true,
        wallScreenMode: 'empire_project',
        wallScreenHeadline: 'THE EMPIRE PROJECT',
        pauseBeforeMs: 140,
        pauseAfterMs: 420,
        actors: buildSevenWomanEnsemble('nylah', 'boardroom', { nylah: 'confident' }, { nylah: 'hands_on_hips' }),
      },
      {
        id: 'c2_b10_exec',
        sceneHeader: 'Incoming Executive Broadcast',
        speakerKey: 'executive',
        speakerLabel: 'Executive',
        text: "Congratulations. You've been selected for the first major business challenge.",
        stageDirection:
          'Suddenly, the boardroom television powers on. A mysterious executive appears on screen above: ONE MILLION DOLLAR BUSINESS OPPORTUNITY.',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_tv_push',
        musicMood: 'boardroom_tension',
        sfxCue: 'tv_power_on',
        showLaptopOpen: true,
        showExecutiveMonitor: true,
        wallScreenMode: 'million_dollar',
        wallScreenHeadline: 'ONE MILLION DOLLAR BUSINESS OPPORTUNITY',
        wallScreenSubtext: 'LIVE EXECUTIVE TRANSMISSION',
        pauseBeforeMs: 450,
        pauseAfterMs: 420,
        actors: buildSevenWomanEnsemble('nylah', 'boardroom', {
          nylah: 'shocked',
          zena: 'shocked',
          jayda: 'shocked',
          nyx: 'scheming',
          carmen: 'shocked',
          priya: 'shocked',
          saige: 'shocked',
        }),
      },
      {
        id: 'c2_b11',
        speakerKey: 'jayda',
        speakerLabel: 'Jayda',
        text: 'Hold on. Did somebody say a million?',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_speaker_right',
        musicMood: 'boardroom_tension',
        showLaptopOpen: true,
        wallScreenMode: 'million_dollar',
        wallScreenHeadline: 'ONE MILLION DOLLAR BUSINESS OPPORTUNITY',
        pauseBeforeMs: 140,
        pauseAfterMs: 220,
        actors: buildSevenWomanEnsemble('jayda', 'boardroom', { jayda: 'shocked', zena: 'amused' }, { jayda: 'pointing' }),
      },
      {
        id: 'c2_b12',
        speakerKey: 'zena',
        speakerLabel: 'Zena',
        text: 'Now she wants to participate.',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_speaker_left',
        musicMood: 'boardroom_tension',
        showLaptopOpen: true,
        wallScreenMode: 'million_dollar',
        wallScreenHeadline: 'ONE MILLION DOLLAR BUSINESS OPPORTUNITY',
        pauseBeforeMs: 120,
        pauseAfterMs: 200,
        actors: buildSevenWomanEnsemble('zena', 'boardroom', { zena: 'amused' }, { zena: 'hair_flip' }),
      },
      {
        id: 'c2_b13',
        speakerKey: 'jayda',
        speakerLabel: 'Jayda',
        text: "I've been participating. I've been emotionally invested.",
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_speaker_right',
        musicMood: 'boardroom_tension',
        showLaptopOpen: true,
        wallScreenMode: 'million_dollar',
        wallScreenHeadline: 'ONE MILLION DOLLAR BUSINESS OPPORTUNITY',
        pauseBeforeMs: 120,
        pauseAfterMs: 280,
        actors: buildSevenWomanEnsemble('jayda', 'boardroom', { jayda: 'confident' }, { jayda: 'hands_on_hips' }),
      },
      {
        id: 'c2_b14_exec',
        speakerKey: 'executive',
        speakerLabel: 'Executive',
        text: 'You have seven days to develop a business proposal. Only one proposal will receive the investment.',
        stageDirection: 'The seven women exchange sharp, calculating looks around the table.',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_tv_push',
        musicMood: 'boardroom_tension',
        showLaptopOpen: true,
        showExecutiveMonitor: true,
        wallScreenMode: 'million_dollar',
        wallScreenHeadline: 'ONE MILLION DOLLAR BUSINESS OPPORTUNITY',
        wallScreenSubtext: '7 DAYS · ONE WINNING PROPOSAL',
        pauseBeforeMs: 200,
        pauseAfterMs: 380,
        actors: buildSevenWomanEnsemble('carmen', 'boardroom', {
          nylah: 'suspicious',
          zena: 'suspicious',
          jayda: 'shocked',
          nyx: 'scheming',
          carmen: 'shocked',
          priya: 'suspicious',
          saige: 'suspicious',
        }),
      },
      {
        id: 'c2_b15',
        speakerKey: 'carmen',
        speakerLabel: 'Carmen',
        text: 'Wait. Are we competing against each other?',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_speaker_right',
        musicMood: 'boardroom_tension',
        showLaptopOpen: true,
        wallScreenMode: 'million_dollar',
        wallScreenHeadline: 'ONE MILLION DOLLAR BUSINESS OPPORTUNITY',
        pauseBeforeMs: 160,
        pauseAfterMs: 280,
        actors: buildSevenWomanEnsemble('carmen', 'boardroom', { carmen: 'shocked' }, { carmen: 'leaning_in' }),
      },
      {
        id: 'c2_b16_exec',
        speakerKey: 'executive',
        speakerLabel: 'Executive',
        text: 'That depends on whether you can learn to work together.',
        stageDirection: 'The boardroom screen snaps abruptly to black.',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_tv_push',
        musicMood: 'boardroom_tension',
        sfxCue: 'tv_power_off',
        showLaptopOpen: true,
        showExecutiveMonitor: true,
        wallScreenMode: 'tv_black',
        pauseBeforeMs: 160,
        pauseAfterMs: 550,
        actors: buildSevenWomanEnsemble('nyx', 'boardroom', { nyx: 'scheming', nylah: 'suspicious' }),
      },
      {
        id: 'c2_b17_nyx',
        speakerKey: 'nyx',
        speakerLabel: 'Nyx',
        text: 'Well, this just got interesting.',
        stageDirection: 'A subtle smirk crosses Nyx’s face as the room falls quiet. Cut to black.',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_speaker_right',
        musicMood: 'boardroom_tension',
        sfxCue: 'suspense_hit',
        wallScreenMode: 'tv_black',
        pauseBeforeMs: 250,
        pauseAfterMs: 900,
        actors: [
          {
            speakerKey: 'nyx',
            slotX: 0,
            scale: 1.15,
            motion: 'closeup_focus',
            emotion: 'scheming',
            gesture: 'leaning_in',
          },
        ],
      },
      {
        id: 'c2_end_black',
        speakerKey: 'title_card',
        speakerLabel: 'Baddies to Boardrooms',
        text: 'SEVEN DAYS ON THE CLOCK.',
        environmentId: 'boardroom',
        cameraPreset: 'boardroom_wide',
        musicMood: 'silent',
        cutToBlack: true,
        titleCardLines: ['SEVEN DAYS ON THE CLOCK.'],
        pauseBeforeMs: 200,
        pauseAfterMs: 1800,
        actors: [],
      },
    ],
  },

  // =========================================================================
  // CUTSCENE 6 — THE SEASON FINALE TEASER
  // =========================================================================
  {
    id: 'cutscene_6_season_finale',
    order: 6,
    code: 'CUTSCENE 06',
    title: 'The Season Finale Teaser',
    subtitle: 'Executive Rooftop · The Empire Is Just Getting Started',
    durationLabel: '~75 sec',
    locationLabel: 'Executive Rooftop · Night Skyline',
    autoTriggerLabel: 'Plays After Season 1 · Episode 12 (Finale)',
    triggerAfterEpisodeId: 12,
    beats: [
      {
        id: 'c6_b1',
        sceneHeader: 'Executive Rooftop · Nighttime',
        speakerKey: 'nylah',
        speakerLabel: 'Nylah',
        text: 'We started with a dream.',
        stageDirection: 'All seven women stand side by side along the executive rooftop parapet overlooking the glowing night skyline.',
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'rooftop_finale',
        pauseBeforeMs: 450,
        pauseAfterMs: 220,
        actors: buildSevenWomanEnsemble('nylah', 'rooftop', { nylah: 'confident' }, { nylah: 'hands_on_hips' }),
      },
      {
        id: 'c6_b2',
        speakerKey: 'priya',
        speakerLabel: 'Priya',
        text: 'And a plan.',
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'rooftop_finale',
        pauseBeforeMs: 100,
        pauseAfterMs: 200,
        actors: buildSevenWomanEnsemble('priya', 'rooftop', { priya: 'confident' }, { priya: 'pointing' }),
      },
      {
        id: 'c6_b3',
        speakerKey: 'zena',
        speakerLabel: 'Zena',
        text: 'And a little attitude.',
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'rooftop_finale',
        pauseBeforeMs: 100,
        pauseAfterMs: 180,
        actors: buildSevenWomanEnsemble('zena', 'rooftop', { zena: 'amused' }, { zena: 'hair_flip' }),
      },
      {
        id: 'c6_b4',
        speakerKey: 'jayda',
        speakerLabel: 'Jayda',
        text: 'A lot of attitude.',
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'rooftop_finale',
        pauseBeforeMs: 90,
        pauseAfterMs: 220,
        actors: buildSevenWomanEnsemble('jayda', 'rooftop', { jayda: 'laughing' }, { jayda: 'clapping_back' }),
      },
      {
        id: 'c6_b5',
        speakerKey: 'carmen',
        speakerLabel: 'Carmen',
        text: 'We lost some battles.',
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'rooftop_finale',
        pauseBeforeMs: 110,
        pauseAfterMs: 220,
        actors: buildSevenWomanEnsemble('carmen', 'rooftop', { carmen: 'confident' }, { carmen: 'idle' }),
      },
      {
        id: 'c6_b6',
        speakerKey: 'nyx',
        speakerLabel: 'Nyx',
        text: 'We learned who we could trust.',
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'rooftop_finale',
        pauseBeforeMs: 120,
        pauseAfterMs: 240,
        actors: buildSevenWomanEnsemble('nyx', 'rooftop', { nyx: 'scheming' }, { nyx: 'leaning_in' }),
      },
      {
        id: 'c6_b7',
        speakerKey: 'saige',
        speakerLabel: 'Saige',
        text: "And we haven't even gotten started.",
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'rooftop_finale',
        pauseBeforeMs: 110,
        pauseAfterMs: 360,
        actors: buildSevenWomanEnsemble('saige', 'rooftop', { saige: 'confident' }, { saige: 'hands_on_hips' }),
      },
      {
        id: 'c6_b8_heli',
        sceneHeader: 'Skyline Pullback',
        speakerKey: 'narrator',
        speakerLabel: 'Narrator',
        text: 'Because getting to the boardroom is one thing. Staying there is another.',
        stageDirection:
          'The camera pulls steadily away from the seven women as a luxury helicopter glides across the midnight skyline.',
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_helicopter_pullback',
        musicMood: 'rooftop_finale',
        sfxCue: 'helicopter_pass',
        showHelicopter: true,
        pauseBeforeMs: 320,
        pauseAfterMs: 650,
        actors: buildSevenWomanEnsemble(null, 'rooftop', {
          nylah: 'confident',
          zena: 'confident',
          jayda: 'confident',
          nyx: 'scheming',
          carmen: 'confident',
          priya: 'confident',
          saige: 'confident',
        }),
      },
      {
        id: 'c6_b9_doc',
        sceneHeader: 'The Hidden Signature',
        speakerKey: 'narrator',
        speakerLabel: 'Narrator',
        text: 'Next time, the real competition begins.',
        stageDirection:
          'Cut to a mysterious business contract under warm desk light. The camera zooms toward a fresh signature—its name obscured in shadow.',
        environmentId: 'secret_document',
        cameraPreset: 'contract_signature_zoom',
        musicMood: 'night_suspense',
        sfxCue: 'suspense_hit',
        pauseBeforeMs: 300,
        pauseAfterMs: 800,
        actors: [],
      },
      {
        id: 'c6_end_final',
        sceneHeader: 'Season Finale Teaser',
        speakerKey: 'title_card',
        speakerLabel: 'Baddies to Boardrooms',
        text: 'BADDIES TO BOARDROOMS — THE EMPIRE IS JUST GETTING STARTED.',
        environmentId: 'secret_document',
        cameraPreset: 'contract_signature_zoom',
        musicMood: 'rooftop_finale',
        sfxCue: 'bass_drop',
        cutToBlack: true,
        titleCardLines: ['BADDIES TO BOARDROOMS', 'THE EMPIRE IS JUST GETTING STARTED.'],
        pauseBeforeMs: 250,
        pauseAfterMs: 3800,
        actors: [],
      },
    ],
  },
  // =========================================================================
  // GRAND SERIES FINALE — STAGE 300: THE ETERNAL CROWN
  // =========================================================================
  {
    id: 'cutscene_86_stage_300_eternal_crown',
    order: 86,
    code: 'SERIES FINALE',
    title: 'Stage 300: The Eternal Crown',
    subtitle: 'Grand Centennial Series Finale · All 25 Seasons, 300 Episodes, and Four Generations take their unforgettable final bow.',
    durationLabel: '~90 sec',
    locationLabel: 'Centennial Stage 300 & Executive Rooftop Skyline · Night',
    autoTriggerLabel: 'Plays After Season 25 · Episode 300 (Grand Series Finale)',
    triggerAfterEpisodeId: 300,
    beats: [
      {
        id: 'c86_b1',
        sceneHeader: 'EPISODE 300 · GRAND CENTENNIAL SERIES FINALE',
        speakerKey: 'nylah',
        speakerLabel: 'Nylah',
        text: "We stepped out of a black SUV in Season One wondering if this city was big enough for our dreams. Three hundred episodes later—we own the skyline.",
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'rooftop_finale',
        actors: buildGen4Ensemble(['nylah', 'carmen', 'zena', 'jayda', 'nyx', 'priya', 'saige'], 'nylah', { nylah: 'confident', carmen: 'confident', zena: 'confident', jayda: 'laughing', nyx: 'amused', priya: 'confident', saige: 'confident' }),
      },
      {
        id: 'c86_b2',
        speakerKey: 'lexi',
        speakerLabel: 'Lexi',
        text: "Generation Two stood ten toes down through every audit and every storm—and left the armor stronger than we found it.",
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'rooftop_finale',
        actors: buildGen4Ensemble(['lexi', 'darius', 'malik', 'khalil', 'trey', 'raven', 'maya'], 'lexi', { lexi: 'confident', darius: 'confident', malik: 'confident', khalil: 'confident', trey: 'confident', raven: 'confident', maya: 'confident' }),
      },
      {
        id: 'c86_b3',
        speakerKey: 'zuri',
        speakerLabel: 'Zuri',
        text: "Generation Three shattered the blackout, built Parcel 404, and proved unbought creators always outlast the noise.",
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'rooftop_finale',
        actors: buildGen4Ensemble(['zuri', 'priya', 'celeste', 'nasir', 'julian', 'sasha', 'gisele'], 'zuri', { zuri: 'confident', priya: 'confident', celeste: 'confident', nasir: 'confident', julian: 'amused', sasha: 'confident', gisele: 'laughing' }),
      },
      {
        id: 'c86_b4',
        speakerKey: 'simone',
        speakerLabel: 'Simone',
        text: "And Generation Four carries the 50/50 Legacy Charter straight into the future—with independent fellows and founding families standing as one.",
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'rooftop_finale',
        actors: buildGen4Ensemble(['simone', 'cayla', 'jordan', 'devon', 'nia', 'phoenix', 'miles'], 'simone', { simone: 'confident', cayla: 'laughing', jordan: 'confident', devon: 'confident', nia: 'confident', phoenix: 'amused', miles: 'confident' }),
      },
      {
        id: 'c86_b5',
        sceneHeader: 'THE FINAL TOAST · BADDIES TO BOARDROOMS',
        speakerKey: 'monique',
        speakerLabel: 'Tyshea',
        text: "To every single player who walked with us through all twenty-five seasons and three hundred episodes: remember you never needed to shrink to lead. Keep building. Keep owning. Keep reigning.",
        stageDirection: 'Golden searchlights sweep across the night skyline as all four generations raise their glasses beneath the glowing Baddies to Boardrooms crest.',
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_helicopter_pullback',
        musicMood: 'rooftop_finale',
        showHelicopter: true,
        sfxCue: 'helicopter_pass',
        actors: buildGen4Ensemble(['monique', 'carmen', 'nylah', 'lexi', 'zuri', 'simone', 'cayla'], 'monique', { monique: 'confident', carmen: 'confident', nylah: 'confident', lexi: 'confident', zuri: 'confident', simone: 'confident', cayla: 'laughing' }),
      },
      {
        id: 'c86_end_finale',
        sceneHeader: 'GRAND SERIES FINALE',
        speakerKey: 'title_card',
        speakerLabel: 'Baddies to Boardrooms',
        text: 'BADDIES TO BOARDROOMS — 25 SEASONS · 300 EPISODES · ONE ETERNAL LEGACY.',
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_helicopter_pullback',
        musicMood: 'rooftop_finale',
        sfxCue: 'bass_drop',
        cutToBlack: true,
        titleCardLines: [
          'BADDIES TO BOARDROOMS',
          '25 SEASONS · 300 EPISODES · SIGNATURE CINEMATIC CUTSCENES',
          'FROM THE MANSION FLOOR TO THE C-SUITE FOREVER.',
        ],
        pauseBeforeMs: 250,
        pauseAfterMs: 4200,
        actors: [],
      },
    ],
  },
  // =========================================================================
  // LIGHTWEIGHT TV-SERIES CUTSCENES (#5 ONWARD · ALL 25 SEASONS / 300 EPISODES)
  // =========================================================================
  ...buildAllSeriesCutscenes(),
];

export const CUTSCENE_MAP: Record<string, CinematicCutsceneDefinition> =
  CINEMATIC_CUTSCENES.reduce(
    (acc, cs) => {
      acc[cs.id] = cs;
      return acc;
    },
    {} as Record<string, CinematicCutsceneDefinition>
  );

// Dedicated additive persistence keys (never overwrites existing game save progress)
const CUTSCENE_PROGRESS_STORAGE_KEY = 'b2b_cinematic_cutscenes_v1';
export const SEEN_CUTSCENES_STORAGE_KEY = 'b2b_seen_cutscenes';

export interface CinematicCutsceneProgress {
  watchedIds: CutsceneId[];
  cutscene3Choice: 'A' | 'B' | 'C' | null;
  cutsceneChoicesById?: Record<string, 'A' | 'B' | 'C'>;
  carmenRelationshipScore: number;
  cinematicCameraMode: boolean;
}

export function loadSeenCutscenes(): CutsceneId[] {
  try {
    const raw = readProtectedStorage(SEEN_CUTSCENES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is CutsceneId => typeof id === 'string' && id in CUTSCENE_MAP);
    }
    if (parsed && typeof parsed === 'object') {
      return Object.entries(parsed)
        .filter(([id, seen]) => Boolean(seen) && id in CUTSCENE_MAP)
        .map(([id]) => id as CutsceneId);
    }
    return [];
  } catch {
    return [];
  }
}

export function saveSeenCutscenes(seenIds: CutsceneId[]): void {
  try {
    const unique = Array.from(new Set(seenIds));
    writeProtectedStorage(SEEN_CUTSCENES_STORAGE_KEY, JSON.stringify(unique));
  } catch {
    // ignore storage errors
  }
}

export function clearSeenCutscenes(): void {
  try {
    localStorage.removeItem(SEEN_CUTSCENES_STORAGE_KEY);
    const current = loadCinematicCutsceneProgress();
    saveCinematicCutsceneProgress({
      ...current,
      watchedIds: [],
    });
  } catch {
    // ignore storage errors
  }
}

export function loadCinematicCutsceneProgress(): CinematicCutsceneProgress {
  const seenList = loadSeenCutscenes();
  try {
    const raw = readProtectedStorage(CUTSCENE_PROGRESS_STORAGE_KEY);
    if (!raw) {
      return {
        watchedIds: seenList,
        cutscene3Choice: null,
        cutsceneChoicesById: {},
        carmenRelationshipScore: 65,
        cinematicCameraMode: true,
      };
    }
    const parsed = JSON.parse(raw) as Partial<CinematicCutsceneProgress> & Record<string, unknown>;
    const mergedWatched = Array.from(
      new Set<CutsceneId>([
        ...(Array.isArray(parsed.watchedIds) ? parsed.watchedIds : []),
        ...seenList,
      ])
    );
    const legacyScoreKey = 'luna' + 'RelationshipScore';
    const rawScore =
      typeof parsed.carmenRelationshipScore === 'number'
        ? parsed.carmenRelationshipScore
        : typeof parsed[legacyScoreKey] === 'number'
          ? (parsed[legacyScoreKey] as number)
          : 65;
    const cleanedChoiceMap: Record<string, 'A' | 'B' | 'C'> = {};
    if (parsed.cutsceneChoicesById && typeof parsed.cutsceneChoicesById === 'object') {
      Object.entries(parsed.cutsceneChoicesById).forEach(([k, v]) => {
        if (v === 'A' || v === 'B' || v === 'C') {
          cleanedChoiceMap[k] = v;
        }
      });
    }
    return {
      watchedIds: mergedWatched,
      cutscene3Choice:
        parsed.cutscene3Choice === 'A' ||
        parsed.cutscene3Choice === 'B' ||
        parsed.cutscene3Choice === 'C'
          ? parsed.cutscene3Choice
          : null,
      cutsceneChoicesById: cleanedChoiceMap,
      carmenRelationshipScore: Math.max(0, Math.min(100, rawScore)),
      cinematicCameraMode: parsed.cinematicCameraMode !== false,
    };
  } catch {
    return {
      watchedIds: seenList,
      cutscene3Choice: null,
      cutsceneChoicesById: {},
      carmenRelationshipScore: 65,
      cinematicCameraMode: true,
    };
  }
}

export function saveCinematicCutsceneProgress(progress: CinematicCutsceneProgress): void {
  try {
    writeProtectedStorage(CUTSCENE_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    saveSeenCutscenes(progress.watchedIds);
  } catch {
    // ignore storage errors
  }
}

/**
 * Helper to look up whether starting an episode should automatically trigger an unseen cutscene
 * right before that episode's opening dialogue begins.
 */
export function getDesignatedCutsceneBeforeEpisode(
  episodeId: number,
  watchedIds: CutsceneId[]
): CinematicCutsceneDefinition | null {
  const match = CINEMATIC_CUTSCENES.find((c) => c.triggerBeforeEpisodeId === episodeId);
  if (!match) return null;
  if (watchedIds.includes(match.id)) return null;
  return match;
}

/**
 * Helper to look up whether a completed episode unlocks an automatic designated cutscene.
 */
export function getDesignatedCutsceneAfterEpisode(
  episodeId: number,
  watchedIds: CutsceneId[]
): CinematicCutsceneDefinition | null {
  const match = CINEMATIC_CUTSCENES.find((c) => c.triggerAfterEpisodeId === episodeId);
  if (!match) return null;
  if (watchedIds.includes(match.id)) return null;
  return match;
}
