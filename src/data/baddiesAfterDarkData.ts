import imgHeroBanner from '../assets/images/after_dark_hero_banner_1795793953145.webp';
import imgReunionStage from '../assets/images/after_dark_reunion_stage_1795793954257.webp';
import imgHotSeatStudio from '../assets/images/after_dark_hotseat_studio_1795793954972.webp';
import imgSecretTapes from '../assets/images/after_dark_secret_tapes_1795793956859.webp';
import type {
  CutsceneBeat,
  CutsceneStageActor,
  CutsceneStageActorSpeakerKey,
} from './cinematicCutscenesData';
import type { EmotionState, GestureState } from '../types/game';
import { BADDIES_AFTER_DARK_PROGRAMS_PART_2 } from './baddiesAfterDarkProgramsPart2';

export interface AfterDarkChoiceOption {
  id: string;
  label: string;
  sublabel: string;
  toneTag: string;
  reactionBeats: AfterDarkBeat[];
}

export interface AfterDarkChoicePrompt {
  promptTitle: string;
  promptSubtitle: string;
  options: AfterDarkChoiceOption[];
}

export type AfterDarkBeat = Omit<CutsceneBeat, 'speakerLabel' | 'choicePrompt'> & {
  speakerLabel?: string;
  choicePrompt?: AfterDarkChoicePrompt;
};

export type AfterDarkCategoryId =
  | 'exclusive_episodes'
  | 'hot_seat'
  | 'secret_tapes'
  | 'reunion_room'
  | 'behind_closed_doors'
  | 'unseen_scenes'
  | 'after_the_cameras';

export type BroadcastDayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface AfterDarkScheduleSlot {
  dayKey: BroadcastDayKey;
  dayIndex: number; // 0 = Sunday ... 6 = Saturday (matches Date.getDay())
  dayLabel: string;
  showTitle: string;
  categoryId: AfterDarkCategoryId;
  tagline: string;
  airSlotLabel: string;
  isFlagshipPremiereNight?: boolean;
}

export interface AfterDarkCastStyleLook {
  speakerKey: CutsceneStageActorSpeakerKey;
  displayName: string;
  signatureKeep: string;
  afterDarkLook: string;
}

export interface AfterDarkProgram {
  id: string;
  code: string;
  categoryId: AfterDarkCategoryId;
  broadcastDay: BroadcastDayKey;
  title: string;
  subtitle: string;
  description: string;
  previewQuote: string;
  durationLabel: string;
  seasonContextLabel: string;
  /** Minimum episode the player must have reached to unlock without spoilers */
  unlockEpisodeId: number;
  isFlagshipPremiere?: boolean;
  isInteractive?: boolean;
  featuredCast: CutsceneStageActorSpeakerKey[];
  backdropUrl: string;
  voiceoverIntro: string;
  nextUpTeaser: string;
  locationLabel: string;
  /** Optional After Dark wardrobe styling note shown on preview cards */
  styleNote?: string;
  beats: AfterDarkBeat[];
  /** Optional storyline-branch adjustments keyed by saved Cutscene 3 choice ID */
  branchOverrides?: Record<
    string,
    {
      beatIndex: number;
      text: string;
      stageDirection?: string;
    }
  >;
}

export const AFTER_DARK_BACKDROPS = {
  heroBanner: imgHeroBanner,
  reunionStage: imgReunionStage,
  hotSeatStudio: imgHotSeatStudio,
  secretTapes: imgSecretTapes,
} as const;

export const AFTER_DARK_CATEGORY_META: Record<
  AfterDarkCategoryId,
  {
    id: AfterDarkCategoryId;
    title: string;
    shortLabel: string;
    subtitle: string;
    broadcastDayLabel: string;
    backdropUrl: string;
  }
> = {
  exclusive_episodes: {
    id: 'exclusive_episodes',
    title: 'Baddies After Dark: Exclusive Episodes',
    shortLabel: 'Exclusive Episodes',
    subtitle: 'Friday Premiere Night · Off-camera showdowns, between-episode alliances & cliffhanger aftermaths.',
    broadcastDayLabel: 'Fridays · Premiere Night',
    backdropUrl: imgHeroBanner,
  },
  hot_seat: {
    id: 'hot_seat',
    title: 'The Hot Seat: Character Interviews',
    shortLabel: 'The Hot Seat',
    subtitle: 'Unfiltered one-on-one confessionals — loyalty, regrets, hidden motives, and real feelings.',
    broadcastDayLabel: 'Mondays · Confessional Hour',
    backdropUrl: imgHotSeatStudio,
  },
  secret_tapes: {
    id: 'secret_tapes',
    title: 'The Secret Tapes',
    shortLabel: 'The Secret Tapes',
    subtitle: 'Recovered off-camera footage — midnight phone calls, overheard halls, and secret visitors.',
    broadcastDayLabel: 'Tuesdays · Late-Night Vault',
    backdropUrl: imgSecretTapes,
  },
  behind_closed_doors: {
    id: 'behind_closed_doors',
    title: 'Behind Closed Doors',
    shortLabel: 'Behind Closed Doors',
    subtitle: 'Private emotional moments, family calls, brotherhood checks, and the dreams behind the hustle.',
    broadcastDayLabel: 'Wednesdays · Unscripted Depth',
    backdropUrl: imgSecretTapes,
  },
  unseen_scenes: {
    id: 'unseen_scenes',
    title: 'The Scenes You Never Saw',
    shortLabel: 'Scenes You Never Saw',
    subtitle: 'Extended conversations, alternate camera angles, and what happened seconds after cameras cut.',
    broadcastDayLabel: 'Thursdays · Director Cut',
    backdropUrl: imgHeroBanner,
  },
  reunion_room: {
    id: 'reunion_room',
    title: 'The Reunion Room',
    shortLabel: 'The Reunion Room',
    subtitle: 'Hosted cast specials — grand entrances, played receipts, confrontations, and live viewer choices.',
    broadcastDayLabel: 'Saturdays · Reunion Special',
    backdropUrl: imgReunionStage,
  },
  after_the_cameras: {
    id: 'after_the_cameras',
    title: 'After the Cameras',
    shortLabel: 'After the Cameras',
    subtitle: 'Sunday reflections — quiet honesty, accountability, and emotional aftermath once the lights dim.',
    broadcastDayLabel: 'Sundays · Late Reflections',
    backdropUrl: imgHotSeatStudio,
  },
};

export const AFTER_DARK_WEEKLY_SCHEDULE: AfterDarkScheduleSlot[] = [
  {
    dayKey: 'monday',
    dayIndex: 1,
    dayLabel: 'Monday',
    showTitle: 'The Hot Seat',
    categoryId: 'hot_seat',
    tagline: 'One-on-one character interviews & unfiltered confessionals',
    airSlotLabel: '10:00 PM · Confessional Studio',
  },
  {
    dayKey: 'tuesday',
    dayIndex: 2,
    dayLabel: 'Tuesday',
    showTitle: 'The Secret Tapes',
    categoryId: 'secret_tapes',
    tagline: 'Hidden conversations, midnight calls & candid footage',
    airSlotLabel: '10:30 PM · Penthouse Vault',
  },
  {
    dayKey: 'wednesday',
    dayIndex: 3,
    dayLabel: 'Wednesday',
    showTitle: 'Behind Closed Doors',
    categoryId: 'behind_closed_doors',
    tagline: 'Family calls, private struggles & personal motivations',
    airSlotLabel: '10:00 PM · Private Suites',
  },
  {
    dayKey: 'thursday',
    dayIndex: 4,
    dayLabel: 'Thursday',
    showTitle: 'The Scenes You Never Saw',
    categoryId: 'unseen_scenes',
    tagline: 'Extended scenes, alternate angles & unseen aftermaths',
    airSlotLabel: '10:00 PM · Uncut Archive',
  },
  {
    dayKey: 'friday',
    dayIndex: 5,
    dayLabel: 'Friday',
    showTitle: 'Baddies After Dark',
    categoryId: 'exclusive_episodes',
    tagline: 'Exclusive Premiere Night · Off-camera drama & secret twists',
    airSlotLabel: '11:00 PM · Flagship Premiere',
    isFlagshipPremiereNight: true,
  },
  {
    dayKey: 'saturday',
    dayIndex: 6,
    dayLabel: 'Saturday',
    showTitle: 'The Reunion Room',
    categoryId: 'reunion_room',
    tagline: 'Hosted reunion specials, receipts & interactive cast debates',
    airSlotLabel: '10:00 PM · Soundstage Main',
  },
  {
    dayKey: 'sunday',
    dayIndex: 0,
    dayLabel: 'Sunday',
    showTitle: 'After the Cameras',
    categoryId: 'after_the_cameras',
    tagline: 'Emotional reflections & quiet story aftermath',
    airSlotLabel: '10:30 PM · Late Reflections',
  },
];

/** Official After Dark styling notes honoring the user's exact late-night VIP art direction */
export const AFTER_DARK_WARDROBE_GUIDE: Partial<
  Record<CutsceneStageActorSpeakerKey, AfterDarkCastStyleLook>
> = {
  nylah: {
    speakerKey: 'nylah',
    displayName: 'Nylah',
    signatureKeep: 'Long wavy dark brown hair, gold hoops, layered silver moon necklaces.',
    afterDarkLook:
      'Plunging black sheer-mesh & velvet bustier bodysuit, low-slung olive-green silk cargo trousers with silver waist chains, pointed-toe silver metallic heels.',
  },
  saige: {
    speakerKey: 'saige',
    displayName: 'Saige',
    signatureKeep: 'Double messy space buns, tiny dark Y2K sunglasses.',
    afterDarkLook:
      'Oversized off-the-shoulder black cropped varsity bomber over black lace bralette, pleated black leather micro-mini skirt, glossy patent-leather thigh-high stiletto boots.',
  },
  zena: {
    speakerKey: 'zena',
    displayName: 'Zena',
    signatureKeep: 'High curly top-knot bun, gold hoops, stacked gold chains.',
    afterDarkLook:
      'Cropped sleeveless distressed denim moto vest open over a black strappy leather bustier, dark-wash ripped skinny jeans, black heeled lace-up combat booties.',
  },
  nyx: {
    speakerKey: 'nyx',
    displayName: 'Nyx',
    signatureKeep: 'Sleek slicked-back black hair, dark berry lipstick, winged eyeliner, black choker.',
    afterDarkLook:
      'Black faux-leather corset crop top with exposed straps, tailored low-rise camo silk joggers with silver hip chains, black spiked stiletto heels.',
  },
  priya: {
    speakerKey: 'priya',
    displayName: 'Priya',
    signatureKeep: 'Sharp asymmetrical black bob, gold Cuban link chain.',
    afterDarkLook:
      'Cropped glossy tangerine-orange satin puffer bolero over black fishnet & leather bralette, high-waisted black coated skinny pants, neon-orange strappy heels.',
  },
  roxy: {
    speakerKey: 'roxy',
    displayName: 'Roxy',
    signatureKeep: 'Edgy pink undercut pixie hair, full sleeve tattoos, black choker, eyebrow slit.',
    afterDarkLook:
      'Cropped distressed graphic band tank over black fishnet bodysuit, zip-front black leather mini skirt, ripped denim thigh-high leg warmers, chunky platform buckle boots.',
  },
  malik: {
    speakerKey: 'malik',
    displayName: 'Malik',
    signatureKeep: 'Clean fade haircut, trimmed beard.',
    afterDarkLook:
      'Cropped glossy orange leather moto jacket over black fitted tee, black distressed slim jeans, fresh orange-and-black high-top sneakers.',
  },
  trey: {
    speakerKey: 'trey',
    displayName: 'Trey',
    signatureKeep: 'Neatly braided hair, calm confident expression.',
    afterDarkLook:
      'Tailored black satin bomber jacket over crisp white ribbed tank, black stacked cargo pants, diamond stud earrings, luxury black-and-white sneakers.',
  },
};

export function buildAfterDarkCast(
  speakers: CutsceneStageActorSpeakerKey[],
  activeSpeaker: CutsceneStageActorSpeakerKey | null,
  emotions: Partial<Record<CutsceneStageActorSpeakerKey, EmotionState>> = {},
  gestures: Partial<Record<CutsceneStageActorSpeakerKey, GestureState>> = {},
  seated = false
): CutsceneStageActor[] {
  const count = speakers.length;
  return speakers.map((speakerKey, idx) => {
    const slotX =
      count === 1 ? 0 : Number((-0.72 + (idx / (count - 1)) * 1.44).toFixed(2));
    const isActive = activeSpeaker === speakerKey;
    return {
      speakerKey,
      slotX,
      scale: isActive ? (count >= 4 ? 1.02 : 1.08) : count >= 4 ? 0.92 : 0.96,
      groundOffsetPct: seated ? -2 : 0,
      motion: isActive ? 'step_forward' : seated ? 'seated_table' : 'idle',
      emotion: emotions[speakerKey] || 'confident',
      gesture: gestures[speakerKey] || (isActive ? 'pointing' : 'idle'),
    };
  });
}

function makeChoice(
  id: string,
  label: string,
  sublabel: string,
  toneTag: string,
  reactionBeats: AfterDarkBeat[]
): AfterDarkChoiceOption {
  return {
    id,
    label,
    sublabel,
    toneTag,
    reactionBeats,
  };
}

const BADDIES_AFTER_DARK_PROGRAMS_PART_1: AfterDarkProgram[] = [
  // =========================================================================
  // FRIDAY — BADDIES AFTER DARK: EXCLUSIVE EPISODES (FLAGSHIP PREMIERE NIGHT)
  // =========================================================================
  {
    id: 'ad_excl_01_midnight_rooftop_pact',
    code: 'BAD · E01',
    categoryId: 'exclusive_episodes',
    broadcastDay: 'friday',
    title: 'After Midnight on the Roof',
    subtitle: 'What happened upstairs two hours after the Mansion Welcome Party wrapped',
    description:
      'Everyone thought Season 1 Night One ended when the lobby lights went down. Instead, Carmen, Nylah, and Saige met on the penthouse terrace at 1:40 AM to divide boardroom alliances before morning call.',
    previewQuote: '"Nobody downstairs is sleeping tonight—they are calculating who gets cut first."',
    durationLabel: '4m 10s',
    seasonContextLabel: 'Season 1 · Off-Camera Premiere',
    unlockEpisodeId: 1,
    isFlagshipPremiere: true,
    isInteractive: true,
    featuredCast: ['carmen', 'nylah', 'saige', 'nyx'],
    backdropUrl: imgHeroBanner,
    voiceoverIntro:
      'Tonight on Baddies After Dark Premiere Night: when the main cameras shut down after Episode One, the real power table opened upstairs.',
    nextUpTeaser: 'Next Friday Special: The Champagne Room Stand-Off between Jayda and Brielle.',
    locationLabel: 'PENTHOUSE ROOFTOP LOUNGE · 1:40 AM',
    styleNote: 'Nylah in plunging black sheer-mesh bustier & olive silk cargos · Saige in cropped varsity bomber & leather mini.',
    beats: [
      {
        id: 'ad_e1_b1',
        speakerKey: 'narrator',
        text: '1:40 AM. Two hours after the chandelier welcome dinner ended, the main production crew packed up. One rooftop camera stayed rolling.',
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'lounge_drama',
        sfxCue: 'bass_drop',
        actors: buildAfterDarkCast(['carmen', 'nylah', 'saige'], null, {
          carmen: 'confident',
          nylah: 'suspicious',
          saige: 'scheming',
        }),
      },
      {
        id: 'ad_e1_b2',
        speakerKey: 'nylah',
        text: "Don't look at the glass, Carmen—there's still a red light blinking on that corner rail. If we're having this talk, we keep our voices low and our numbers clean.",
        environmentId: 'rooftop_night',
        cameraPreset: 'lounge_duo',
        musicMood: 'lounge_drama',
        actors: buildAfterDarkCast(['nylah', 'carmen', 'saige'], 'nylah', {
          nylah: 'confident',
          carmen: 'amused',
          saige: 'suspicious',
        }),
      },
      {
        id: 'ad_e1_b3',
        speakerKey: 'carmen',
        text: "Let it blink. Everybody downstairs thinks this house is about who throws the loudest shade at brunch. They haven't realized the real fight is over who chairs the launch deck next week.",
        environmentId: 'rooftop_night',
        cameraPreset: 'boardroom_speaker_left',
        musicMood: 'boardroom_tension',
        actors: buildAfterDarkCast(['nylah', 'carmen', 'saige'], 'carmen', {
          nylah: 'confident',
          carmen: 'confident',
          saige: 'scheming',
        }),
      },
      {
        id: 'ad_e1_b4',
        speakerKey: 'saige',
        text: "Then I'll say what nobody wanted to say at dinner. Nyx already clocked which two seats at the investor table have voting weight. She's smiling for the vlog while quietly pulling Priya toward her side.",
        environmentId: 'rooftop_night',
        cameraPreset: 'boardroom_speaker_right',
        musicMood: 'night_suspense',
        actors: buildAfterDarkCast(['nylah', 'carmen', 'saige'], 'saige', {
          nylah: 'shocked',
          carmen: 'suspicious',
          saige: 'scheming',
        }),
      },
      {
        id: 'ad_e1_b5',
        speakerKey: 'nyx',
        stageDirection: 'Nyx steps quietly through the velvet balcony curtain holding two espresso martinis.',
        text: "Speaking of smiling for the vlog—if y'all are going to hold an unannounced executive committee on the roof at two in the morning, at least send the calendar invite.",
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'boardroom_tension',
        sfxCue: 'suspense_hit',
        actors: buildAfterDarkCast(['nylah', 'carmen', 'saige', 'nyx'], 'nyx', {
          nylah: 'suspicious',
          carmen: 'amused',
          saige: 'angry',
          nyx: 'laughing',
        }),
        choicePrompt: {
          promptTitle: 'After Dark Live Question',
          promptSubtitle: 'Who actually controls the rooftop room right now?',
          options: [
            makeChoice(
              'back_nylah_control',
              'Nylah — she spotted the camera and sets the terms',
              'Calm strategy beats surprise entrances',
              'BOSS READ',
              [
                {
                  id: 'ad_e1_r1',
                  speakerKey: 'nylah',
                  text: "Pull up a chair, Nyx. Nothing we say in the dark is anything I wouldn't stamp in ink at nine AM. Just remember who invited you to sit down.",
                  environmentId: 'rooftop_night',
                  cameraPreset: 'lounge_duo',
                  musicMood: 'hiphop_empire',
                  actors: buildAfterDarkCast(['nylah', 'nyx', 'carmen'], 'nylah', {
                    nylah: 'confident',
                    nyx: 'amused',
                    carmen: 'confident',
                  }),
                },
              ]
            ),
            makeChoice(
              'back_nyx_ambush',
              'Nyx — walking in uninvited shattered their secret pact',
              'Information is the ultimate midnight currency',
              'WILDCARD READ',
              [
                {
                  id: 'ad_e1_r2',
                  speakerKey: 'nyx',
                  text: "Oh, relax, Saige—I didn't come up here to snitch. I came up here so y'all know there are zero blind spots in this penthouse.",
                  environmentId: 'rooftop_night',
                  cameraPreset: 'lounge_duo',
                  musicMood: 'lounge_drama',
                  actors: buildAfterDarkCast(['saige', 'nyx', 'carmen'], 'nyx', {
                    saige: 'suspicious',
                    nyx: 'laughing',
                    carmen: 'amused',
                  }),
                },
              ]
            ),
          ],
        },
      },
      {
        id: 'ad_e1_b6',
        speakerKey: 'carmen',
        text: "Good. Now all four of us are awake. Tomorrow morning, everybody smiles for the mansion cameras—and we find out who actually brought receipts.",
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_helicopter_pullback',
        musicMood: 'rooftop_finale',
        actors: buildAfterDarkCast(['nylah', 'carmen', 'saige', 'nyx'], 'carmen', {
          nylah: 'confident',
          carmen: 'confident',
          saige: 'confident',
          nyx: 'amused',
        }),
      },
    ],
    branchOverrides: {
      defend_carmen: {
        beatIndex: 2,
        text: "Let it blink. You already proved you stand on business when the lobby got loud—now let's make sure nobody downstairs hijacks the launch deck before morning.",
      },
      expose_carmen: {
        beatIndex: 2,
        text: "Let it blink. Even after how tense things got downstairs, we both know letting Nyx run the investor table unchecked hurts everybody in this house.",
      },
    },
  },
  {
    id: 'ad_excl_02_champagne_velvet_standoff',
    code: 'BAD · E02',
    categoryId: 'exclusive_episodes',
    broadcastDay: 'friday',
    title: 'Velvet Rope & Cold Receipts',
    subtitle: 'Jayda confronts Brielle outside the VIP booth between Episodes 4 and 5',
    description:
      'Cameras never caught why Brielle arrived already heated in Episode 5. This exclusive episode shows the midnight confrontation outside the VIP velvet rope where Jayda intercepted Brielle with a printed vendor sheet.',
    previewQuote: '"You can wear Brickell tailored silk all night, Brielle—the invoice still has your signature."',
    durationLabel: '3m 50s',
    seasonContextLabel: 'Season 1 · Between Ep 4 & Ep 5',
    unlockEpisodeId: 4,
    isFlagshipPremiere: true,
    featuredCast: ['jayda', 'brielle', 'zena'],
    backdropUrl: imgHeroBanner,
    voiceoverIntro:
      'Friday Premiere Exclusive: before Episode Five even began, Jayda met Brielle past the velvet rope—and neither woman blinked.',
    nextUpTeaser: 'Coming up next: The 3 AM Boardroom Audit after the Season 1 Finale cliffhanger.',
    locationLabel: 'MIDNIGHT VIP LOUNGE CORRIDOR · 12:55 AM',
    styleNote: 'Zena in distressed denim moto vest & leather bustier · Jayda in late-night club glam.',
    beats: [
      {
        id: 'ad_e2_b1',
        speakerKey: 'narrator',
        text: 'Between Episodes Four and Five, the house split to two different after-parties. Jayda went straight to the VIP lounge where Brielle thought she was untouchable.',
        environmentId: 'evening_hallway',
        cameraPreset: 'hallway_night_nyx',
        musicMood: 'night_suspense',
        actors: buildAfterDarkCast(['jayda', 'brielle', 'zena'], null, {
          jayda: 'angry',
          brielle: 'confident',
          zena: 'suspicious',
        }),
      },
      {
        id: 'ad_e2_b2',
        speakerKey: 'jayda',
        text: "Don't turn around like you didn't hear my heels on this marble, Brielle. You told the whole table you had zero contact with our staging vendor—so explain why your Brickell LLC paid their rush deposit.",
        environmentId: 'company_lounge',
        cameraPreset: 'lounge_duo',
        musicMood: 'boardroom_tension',
        sfxCue: 'suspense_hit',
        actors: buildAfterDarkCast(['jayda', 'brielle', 'zena'], 'jayda', {
          jayda: 'angry',
          brielle: 'shocked',
          zena: 'suspicious',
        }),
      },
      {
        id: 'ad_e2_b3',
        speakerKey: 'brielle',
        text: "Lower your voice, Bronx. I didn't sabotage your showcase—I bought priority booking on the lighting rig so MY clients wouldn't get bumped. If your team moves slow, that's a management problem, not a conspiracy.",
        environmentId: 'company_lounge',
        cameraPreset: 'boardroom_speaker_right',
        musicMood: 'boardroom_tension',
        actors: buildAfterDarkCast(['jayda', 'brielle', 'zena'], 'brielle', {
          jayda: 'angry',
          brielle: 'confident',
          zena: 'suspicious',
        }),
      },
      {
        id: 'ad_e2_b4',
        speakerKey: 'zena',
        text: "Hold on—both of y'all breathe. Brielle, buying priority out from under our house date IS messy, and you know it. Jayda, keep that folded invoice in your clutch. We don't waste prime evidence in a dark hallway.",
        environmentId: 'company_lounge',
        cameraPreset: 'lounge_wide',
        musicMood: 'lounge_drama',
        actors: buildAfterDarkCast(['jayda', 'brielle', 'zena'], 'zena', {
          jayda: 'suspicious',
          brielle: 'scheming',
          zena: 'confident',
        }),
      },
      {
        id: 'ad_e2_b5',
        speakerKey: 'jayda',
        text: "Fine. You keep your lighting rig tonight, Brielle. Just make sure you bring that same energy when the lights come on in the boardroom.",
        environmentId: 'company_lounge',
        cameraPreset: 'lounge_duo',
        musicMood: 'hiphop_empire',
        actors: buildAfterDarkCast(['jayda', 'brielle', 'zena'], 'jayda', {
          jayda: 'confident',
          brielle: 'angry',
          zena: 'confident',
        }),
      },
    ],
  },
  {
    id: 'ad_excl_03_after_cliffhanger_3am',
    code: 'BAD · E03',
    categoryId: 'exclusive_episodes',
    broadcastDay: 'friday',
    title: 'Three AM After the Encrypted Call',
    subtitle: 'What Nylah and Priya uncovered immediately after the Season 3 Finale cliffhanger',
    description:
      'Seconds after the shocking Season 3 encrypted call ended, Nylah refused to wait until morning. She pulled Priya and Marcus into the archive room at 3:12 AM to trace the Detroit origin stamp.',
    previewQuote: '"Nobody calls from an encrypted line at midnight unless they already know we have the key."',
    durationLabel: '4m 25s',
    seasonContextLabel: 'Season 3–4 Bridge · Cliffhanger Aftermath',
    unlockEpisodeId: 36,
    isFlagshipPremiere: true,
    featuredCast: ['nylah', 'priya', 'marcus', 'roxy'],
    backdropUrl: imgHeroBanner,
    voiceoverIntro:
      'Baddies After Dark Exclusive: step directly into the unseen hour after the Season Three finale cliffhanger.',
    nextUpTeaser: 'Next in the Archive: Season 8 Generation Two Midnight Penthouse Handover.',
    locationLabel: 'EXECUTIVE ARCHIVES · 3:12 AM',
    styleNote: 'Priya in glossy tangerine-orange satin puffer bolero & coated skinny pants · Roxy in distressed band tank & leather mini.',
    beats: [
      {
        id: 'ad_e3_b1',
        speakerKey: 'priya',
        text: "I traced the bounce servers three times, Nylah. The call didn't route through Miami or Atlanta—it pinged a private studio relay outside Detroit before scrambling.",
        environmentId: 'company_archives',
        cameraPreset: 'archives_wide',
        musicMood: 'night_suspense',
        sfxCue: 'laptop_chime',
        actors: buildAfterDarkCast(['nylah', 'priya', 'marcus'], 'priya', {
          nylah: 'suspicious',
          priya: 'confident',
          marcus: 'suspicious',
        }),
      },
      {
        id: 'ad_e3_b2',
        speakerKey: 'marcus',
        text: "Detroit narrows the list to exactly two people who still know our original warehouse lock code—and one of them is Roxy.",
        environmentId: 'company_archives',
        cameraPreset: 'marcus_desk_faceoff',
        musicMood: 'boardroom_tension',
        actors: buildAfterDarkCast(['nylah', 'priya', 'marcus'], 'marcus', {
          nylah: 'shocked',
          priya: 'suspicious',
          marcus: 'confident',
        }),
      },
      {
        id: 'ad_e3_b3',
        speakerKey: 'nylah',
        text: "If Roxy is back in play, she isn't here for small talk—she's sitting on the unedited files from day one. Print the archive ledger. We meet her on our feet, never on defense.",
        environmentId: 'company_archives',
        cameraPreset: 'nylah_extreme_closeup',
        musicMood: 'investor_showdown',
        actors: buildAfterDarkCast(['nylah', 'priya', 'marcus'], 'nylah', {
          nylah: 'confident',
          priya: 'confident',
          marcus: 'confident',
        }),
      },
      {
        id: 'ad_e3_b4',
        speakerKey: 'roxy',
        stageDirection: 'Cut to a dimly lit studio balcony across town: Roxy closes her laptop and smiles.',
        text: "They traced the relay in under an hour. Good. I didn't fly back to play with amateurs.",
        environmentId: 'rooftop_night',
        cameraPreset: 'phone_text_closeup',
        musicMood: 'night_suspense',
        sfxCue: 'suspense_hit',
        actors: buildAfterDarkCast(['roxy'], 'roxy', { roxy: 'scheming' }, { roxy: 'leaning_in' }),
      },
    ],
  },
  {
    id: 'ad_excl_04_gen2_penthouse_toast',
    code: 'BAD · E04',
    categoryId: 'exclusive_episodes',
    broadcastDay: 'friday',
    title: 'New Keys, Old Rules',
    subtitle: 'Generation Two claims the penthouse after midnight in Season 8',
    description:
      'Before the official Season 8 cameras rolled on Monday morning, Lexi, Tiana, Valentina, and Khalil unlocked the penthouse roof for an unofficial midnight toast—and drew the first battle line of Generation Two.',
    previewQuote: '"Generation One built the marble. Generation Two decides who gets to stand on it."',
    durationLabel: '3m 45s',
    seasonContextLabel: 'Season 8 · Generation Two Off-Camera',
    unlockEpisodeId: 85,
    isFlagshipPremiere: true,
    featuredCast: ['lexi', 'tiana', 'valentina', 'khalil'],
    backdropUrl: imgHeroBanner,
    voiceoverIntro:
      'Baddies After Dark Premiere: before Generation Two ever stepped into daylight, they claimed the skyline after dark.',
    nextUpTeaser: 'Explore Saturday Reunion Room specials for the full Generation clash.',
    locationLabel: 'PENTHOUSE SKYLINE TERRACE · 11:58 PM',
    beats: [
      {
        id: 'ad_e4_b1',
        speakerKey: 'lexi',
        text: "Raise your glasses, everybody. No cameras, no producers whispering in earpieces—just the four of us who are actually going to define this era.",
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_skyline',
        musicMood: 'hiphop_empire',
        actors: buildAfterDarkCast(['lexi', 'tiana', 'valentina', 'khalil'], 'lexi', {
          lexi: 'confident',
          tiana: 'amused',
          valentina: 'scheming',
          khalil: 'confident',
        }),
      },
      {
        id: 'ad_e4_b2',
        speakerKey: 'valentina',
        text: "Cute speech, Counselor, except my tour roster already sold out two cities before we even signed the house lease. Let's not pretend we all walked in at the same altitude.",
        environmentId: 'rooftop_night',
        cameraPreset: 'lounge_duo',
        musicMood: 'lounge_drama',
        actors: buildAfterDarkCast(['lexi', 'tiana', 'valentina', 'khalil'], 'valentina', {
          lexi: 'suspicious',
          tiana: 'amused',
          valentina: 'confident',
          khalil: 'laughing',
        }),
      },
      {
        id: 'ad_e4_b3',
        speakerKey: 'tiana',
        text: "And my incubator owns the distribution contracts behind half those venues, Valentina. Tonight we toast—tomorrow we compare balance sheets.",
        environmentId: 'rooftop_night',
        cameraPreset: 'boardroom_speaker_left',
        musicMood: 'boardroom_tension',
        actors: buildAfterDarkCast(['lexi', 'tiana', 'valentina', 'khalil'], 'tiana', {
          lexi: 'amused',
          tiana: 'confident',
          valentina: 'shocked',
          khalil: 'amused',
        }),
      },
      {
        id: 'ad_e4_b4',
        speakerKey: 'khalil',
        text: "Yeah, Generation One definitely left the right kind of fire in these walls. Welcome to Season Eight after dark.",
        environmentId: 'rooftop_night',
        cameraPreset: 'rooftop_helicopter_pullback',
        musicMood: 'rooftop_finale',
        actors: buildAfterDarkCast(['lexi', 'tiana', 'valentina', 'khalil'], 'khalil', {
          lexi: 'confident',
          tiana: 'confident',
          valentina: 'confident',
          khalil: 'laughing',
        }),
      },
    ],
  },

  // =========================================================================
  // MONDAY — THE HOT SEAT: CHARACTER INTERVIEWS (ALL MAJOR CHARACTERS)
  // =========================================================================
  {
    id: 'ad_hs_01_carmen',
    code: 'HOT SEAT · 01',
    categoryId: 'hot_seat',
    broadcastDay: 'monday',
    title: 'Carmen in The Hot Seat',
    subtitle: 'The Franchise Architect talks leadership pressure, trust, and her one real regret',
    description:
      'Carmen sits alone under the gold studio spotlight to answer direct questions about carrying the franchise crown, who truly has her back, and what she has been holding close since Episode One.',
    previewQuote: '"People think wearing the crown makes you cold. No—getting betrayed twice makes you precise."',
    durationLabel: '3m 40s',
    seasonContextLabel: 'Season 1+ · Cast Confessional',
    unlockEpisodeId: 1,
    featuredCast: ['carmen'],
    backdropUrl: imgHotSeatStudio,
    voiceoverIntro:
      'Monday Night on The Hot Seat: Carmen sits down with zero filter to answer who she trusts—and what she would change.',
    nextUpTeaser: 'Next in The Hot Seat: Nylah reveals the deal she almost walked away from.',
    locationLabel: 'THE HOT SEAT STUDIO · CONFESSIONAL CHAIR',
    beats: [
      {
        id: 'ad_hs_carmen_1',
        speakerKey: 'narrator',
        text: 'Carmen, welcome to The Hot Seat. First question straight out the gate: everyone calls you The Franchise Architect, but who in this house do you actually trust when the cameras stop?',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'lounge_drama',
        confessionalBanner: { name: 'CARMEN', role: 'THE HOT SEAT · INTERVIEW', accentHex: '#818cf8' },
        actors: buildAfterDarkCast(['carmen'], null, { carmen: 'confident' }, { carmen: 'idle' }, true),
      },
      {
        id: 'ad_hs_carmen_2',
        speakerKey: 'carmen',
        text: "Trust is expensive in a mansion full of ambitious women. Nylah? She's sharp—we clash because we both see five moves ahead, and I respect a rival who doesn't hide her hands. Zena keeps her word. As for everybody else... let's just say I check the ink twice.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'lounge_drama',
        confessionalBanner: { name: 'CARMEN', role: 'THE FRANCHISE ARCHITECT', accentHex: '#818cf8' },
        actors: buildAfterDarkCast(['carmen'], 'carmen', { carmen: 'confident' }, { carmen: 'leaning_in' }, true),
      },
      {
        id: 'ad_hs_carmen_3',
        speakerKey: 'narrator',
        text: 'What is the biggest misunderstanding the cast has about you—and is there anything you regret?',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'night_suspense',
        actors: buildAfterDarkCast(['carmen'], null, { carmen: 'suspicious' }, { carmen: 'idle' }, true),
      },
      {
        id: 'ad_hs_carmen_4',
        speakerKey: 'carmen',
        text: "They think every move I make is about ego. They didn't see me sleeping on my aunt's couch rewriting pitch decks at four in the morning so nobody could ever lock me out of a boardroom again. My only regret? Waiting too long to tell the women I actually love that I'm proud of them.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'rooftop_finale',
        confessionalBanner: { name: 'CARMEN', role: 'UNFILTERED CONFESSIONAL', accentHex: '#818cf8' },
        actors: buildAfterDarkCast(['carmen'], 'carmen', { carmen: 'amused' }, { carmen: 'hands_on_hips' }, true),
      },
    ],
    branchOverrides: {
      defend_carmen: {
        beatIndex: 1,
        text: "Trust is earned in real moments. When the lobby tried to corner me, backing my play without flinching meant more than I let on in public. Nylah and Zena know how to stand on business—everybody else still has to prove it.",
      },
      expose_carmen: {
        beatIndex: 1,
        text: "Trust? Right now my circle is small. Getting called out in front of the whole floor taught me who's watching for a slip instead of building an empire. I respect honesty, even when it stings—just don't expect me to forget.",
      },
    },
  },
  {
    id: 'ad_hs_02_nylah',
    code: 'HOT SEAT · 02',
    categoryId: 'hot_seat',
    broadcastDay: 'monday',
    title: 'Nylah in The Hot Seat',
    subtitle: 'The Deal Table Hustler on sisterhood, loyalty tests, and never shrinking',
    description:
      'Nylah opens up about walking into the mansion with raw hustle, reading every contract line by line, and why she refuses to choose between being real and running a billion-dollar room.',
    previewQuote: '"I never traded who I am to get a seat at the table—I brought my own chair."',
    durationLabel: '3m 35s',
    seasonContextLabel: 'Season 1+ · Cast Confessional',
    unlockEpisodeId: 1,
    featuredCast: ['nylah'],
    backdropUrl: imgHotSeatStudio,
    voiceoverIntro:
      'In The Hot Seat tonight: Nylah gets candid about rivals, alliances, and what she has been quietly building.',
    nextUpTeaser: 'Next in The Hot Seat: Jayda brings pure Bronx honesty to the chair.',
    locationLabel: 'THE HOT SEAT STUDIO · CONFESSIONAL CHAIR',
    styleNote: AFTER_DARK_WARDROBE_GUIDE.nylah?.afterDarkLook,
    beats: [
      {
        id: 'ad_hs_nylah_1',
        speakerKey: 'narrator',
        text: 'Nylah, players watch you balance mansion chaos and high-stakes deals every episode. Who surprised you the most since Day One?',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'hiphop_empire',
        confessionalBanner: { name: 'NYLAH', role: 'THE DEAL TABLE HUSTLER', accentHex: '#f97316' },
        actors: buildAfterDarkCast(['nylah'], null, { nylah: 'confident' }, { nylah: 'idle' }, true),
      },
      {
        id: 'ad_hs_nylah_2',
        speakerKey: 'nylah',
        text: "Honestly? Priya and Saige. People sleep on the quiet ones until the spreadsheet hits the screen. Jayda has had my back from the jump—if Jayda says something is shady, I check it immediately. Nyx keeps me entertained, sure, but I watch her hands the whole time she's joking.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'lounge_drama',
        actors: buildAfterDarkCast(['nylah'], 'nylah', { nylah: 'amused' }, { nylah: 'pointing' }, true),
      },
      {
        id: 'ad_hs_nylah_3',
        speakerKey: 'narrator',
        text: 'What have you been hiding from the rest of the house—and what is your ultimate goal?',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'boardroom_tension',
        actors: buildAfterDarkCast(['nylah'], null, { nylah: 'scheming' }, { nylah: 'idle' }, true),
      },
      {
        id: 'ad_hs_nylah_4',
        speakerKey: 'nylah',
        text: "What I kept quiet? I've been keeping a private folder of every woman in this house's strongest skill—because my endgame isn't just winning a season. It's owning the parent holding company and making sure the right sisters own equity alongside me.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'rooftop_finale',
        actors: buildAfterDarkCast(['nylah'], 'nylah', { nylah: 'confident' }, { nylah: 'leaning_in' }, true),
      },
    ],
  },
  {
    id: 'ad_hs_03_jayda',
    code: 'HOT SEAT · 03',
    categoryId: 'hot_seat',
    broadcastDay: 'monday',
    title: 'Jayda in The Hot Seat',
    subtitle: 'The Bronx Truth-Teller holds nothing back about fake smiles and real friends',
    description:
      'Jayda settles into The Hot Seat to break down why she clocks energy in five seconds, which argument she wishes had gone differently, and what loyalty really looks like.',
    previewQuote: '"I am loud because I am honest. Worry about the ones whispering behind closed doors."',
    durationLabel: '3m 20s',
    seasonContextLabel: 'Season 1+ · Cast Confessional',
    unlockEpisodeId: 1,
    featuredCast: ['jayda'],
    backdropUrl: imgHotSeatStudio,
    voiceoverIntro:
      'Zero filters, zero sugar-coating—Jayda takes The Hot Seat.',
    nextUpTeaser: 'Next in The Hot Seat: Saige drops her dark sunglasses and reveals her true strategy.',
    locationLabel: 'THE HOT SEAT STUDIO · CONFESSIONAL CHAIR',
    beats: [
      {
        id: 'ad_hs_jayda_1',
        speakerKey: 'narrator',
        text: 'Jayda, you are never afraid to check someone in the middle of a room. Do people misread your intensity?',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'lounge_drama',
        confessionalBanner: { name: 'JAYDA', role: 'THE BRONX TRUTH-TELLER', accentHex: '#f59e0b' },
        actors: buildAfterDarkCast(['jayda'], null, { jayda: 'amused' }, { jayda: 'idle' }, true),
      },
      {
        id: 'ad_hs_jayda_2',
        speakerKey: 'jayda',
        text: "Every single day! Folks hear a Bronx accent with bass in it and immediately cry 'aggressive.' Meanwhile Brielle is out here smiling in designer cashmere while quietly shifting contracts behind everybody's back. At least with me, you know where you stand before I even finish pouring my drink.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'hiphop_empire',
        actors: buildAfterDarkCast(['jayda'], 'jayda', { jayda: 'confident' }, { jayda: 'hands_on_hips' }, true),
      },
      {
        id: 'ad_hs_jayda_3',
        speakerKey: 'narrator',
        text: 'If you could redo one moment from the mansion, what would you handle differently?',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'night_suspense',
        actors: buildAfterDarkCast(['jayda'], null, { jayda: 'suspicious' }, { jayda: 'idle' }, true),
      },
      {
        id: 'ad_hs_jayda_4',
        speakerKey: 'jayda',
        text: "Sometimes I swing first verbally before letting Zena or Priya hand me the full paper trail. I'm learning that letting somebody talk themselves into a corner hits twice as hard in a boardroom. Still keeping my edge though—don't get it twisted.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'rooftop_finale',
        actors: buildAfterDarkCast(['jayda'], 'jayda', { jayda: 'laughing' }, { jayda: 'pointing' }, true),
      },
    ],
  },
  {
    id: 'ad_hs_04_saige',
    code: 'HOT SEAT · 04',
    categoryId: 'hot_seat',
    broadcastDay: 'monday',
    title: 'Saige in The Hot Seat',
    subtitle: 'The Quiet Strategist explains why watching in silence wins the whole board',
    description:
      'Saige sits back in her After Dark cropped varsity bomber and tiny dark Y2K shades to reveal what she hears when everyone thinks she is just vibing in the corner.',
    previewQuote: '"Everybody talks loud when they are nervous. I just sit back and take mental notes."',
    durationLabel: '3m 25s',
    seasonContextLabel: 'Season 1+ · Cast Confessional',
    unlockEpisodeId: 1,
    featuredCast: ['saige'],
    backdropUrl: imgHotSeatStudio,
    voiceoverIntro:
      'She sees everything before anyone else notices. Saige takes The Hot Seat.',
    nextUpTeaser: 'Next in The Hot Seat: Zena opens up about luxury vision and protecting her peace.',
    locationLabel: 'THE HOT SEAT STUDIO · CONFESSIONAL CHAIR',
    styleNote: AFTER_DARK_WARDROBE_GUIDE.saige?.afterDarkLook,
    beats: [
      {
        id: 'ad_hs_saige_1',
        speakerKey: 'narrator',
        text: 'Saige, half the house thinks you are the calmest woman in the room, and the other half thinks you are quietly orchestrating every alliance. Which one is true?',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'night_suspense',
        confessionalBanner: { name: 'SAIGE', role: 'THE QUIET STRATEGIST', accentHex: '#a855f7' },
        actors: buildAfterDarkCast(['saige'], null, { saige: 'amused' }, { saige: 'idle' }, true),
      },
      {
        id: 'ad_hs_saige_2',
        speakerKey: 'saige',
        text: "Both. Why would I yell over twelve people when the truth always slips out five minutes after everybody lowers their voice? I watch who glances at who when money gets mentioned. That tells me more than a two-hour argument ever will.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'lounge_drama',
        actors: buildAfterDarkCast(['saige'], 'saige', { saige: 'scheming' }, { saige: 'leaning_in' }, true),
      },
      {
        id: 'ad_hs_saige_3',
        speakerKey: 'saige',
        text: "Who do I trust? Nylah earned it. Priya earned it. What am I building? My own cultural creative agency—so the next wave of creators never signs away their masters for a quick check.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'hiphop_empire',
        actors: buildAfterDarkCast(['saige'], 'saige', { saige: 'confident' }, { saige: 'idle' }, true),
      },
    ],
  },
  {
    id: 'ad_hs_05_zena',
    code: 'HOT SEAT · 05',
    categoryId: 'hot_seat',
    broadcastDay: 'monday',
    title: 'Zena in The Hot Seat',
    subtitle: 'The Human-First Creator on protecting peace without being mistaken for soft',
    description:
      'Zena steps under the warm gold light to share how she navigates mansion pressure, why she defends fairness, and the personal brand dream she refuses to compromise.',
    previewQuote: '"Kindness is my standard—not my weakness. Cross my boundary and you will meet the executive."',
    durationLabel: '3m 15s',
    seasonContextLabel: 'Season 1+ · Cast Confessional',
    unlockEpisodeId: 1,
    featuredCast: ['zena'],
    backdropUrl: imgHotSeatStudio,
    voiceoverIntro:
      'Grace under pressure—until someone pushes too far. Zena takes The Hot Seat.',
    nextUpTeaser: 'Next in The Hot Seat: Nyx spills the unedited truth behind her sharpest jokes.',
    locationLabel: 'THE HOT SEAT STUDIO · CONFESSIONAL CHAIR',
    styleNote: AFTER_DARK_WARDROBE_GUIDE.zena?.afterDarkLook,
    beats: [
      {
        id: 'ad_hs_zena_1',
        speakerKey: 'narrator',
        text: 'Zena, you are often the bridge when tempers explode. Does trying to keep the room grounded ever weigh on you?',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'lounge_drama',
        confessionalBanner: { name: 'ZENA', role: 'LUXURY BRAND VISIONARY', accentHex: '#c084fc' },
        actors: buildAfterDarkCast(['zena'], null, { zena: 'confident' }, { zena: 'idle' }, true),
      },
      {
        id: 'ad_hs_zena_2',
        speakerKey: 'zena',
        text: "Of course it does. People assume if you aren't flipping a champagne glass, you don't care. I care deeply—about our brands, our families watching at home, and building something that outlives one viral clip.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'lounge_drama',
        actors: buildAfterDarkCast(['zena'], 'zena', { zena: 'confident' }, { zena: 'leaning_in' }, true),
      },
      {
        id: 'ad_hs_zena_3',
        speakerKey: 'zena',
        text: "What would I do differently? Earlier on, I bit my tongue to keep the peace when Nyx or Brielle threw subtle digs. Not anymore. You can stay classy and still check somebody in crisp sentences.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'rooftop_finale',
        actors: buildAfterDarkCast(['zena'], 'zena', { zena: 'amused' }, { zena: 'hands_on_hips' }, true),
      },
    ],
  },
  {
    id: 'ad_hs_06_nyx',
    code: 'HOT SEAT · 06',
    categoryId: 'hot_seat',
    broadcastDay: 'monday',
    title: 'Nyx in The Hot Seat',
    subtitle: 'The House Comedian & Calculating Wildcard admits what is behind the smirk',
    description:
      'Nyx arrives in sleek slicked-back hair and faux-leather corset glam, laughing through her sharpest reads before revealing the one insecurity she never lets the cast see.',
    previewQuote: '"If I crack the joke first, nobody gets to write my punchline for me."',
    durationLabel: '3m 30s',
    seasonContextLabel: 'Season 1+ · Cast Confessional',
    unlockEpisodeId: 1,
    featuredCast: ['nyx'],
    backdropUrl: imgHotSeatStudio,
    voiceoverIntro:
      'Always laughing, always watching—Nyx finally lets the guard drop in The Hot Seat.',
    nextUpTeaser: 'Next in The Hot Seat: Priya breaks down the numbers nobody else noticed.',
    locationLabel: 'THE HOT SEAT STUDIO · CONFESSIONAL CHAIR',
    styleNote: AFTER_DARK_WARDROBE_GUIDE.nyx?.afterDarkLook,
    beats: [
      {
        id: 'ad_hs_nyx_1',
        speakerKey: 'narrator',
        text: 'Nyx, half the cast thinks you stir drama just to watch the fireworks. Be honest with the audience tonight—is it strategy or survival?',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'lounge_drama',
        confessionalBanner: { name: 'NYX', role: 'THE CALCULATING WILDCARD', accentHex: '#fb7185' },
        actors: buildAfterDarkCast(['nyx'], null, { nyx: 'laughing' }, { nyx: 'idle' }, true),
      },
      {
        id: 'ad_hs_nyx_2',
        speakerKey: 'nyx',
        text: "Ooh, starting spicy! Look—yes, I love a good reaction shot, I'm not gonna lie to the camera. When somebody walks in acting like they invented luxury ten minutes ago, somebody's gotta poke the balloon.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'hiphop_empire',
        actors: buildAfterDarkCast(['nyx'], 'nyx', { nyx: 'amused' }, { nyx: 'shrugging' }, true),
      },
      {
        id: 'ad_hs_nyx_3',
        speakerKey: 'nyx',
        text: "Real talk though? Growing up, being underestimated was normal. Making the whole room laugh—and keeping everybody guessing what I know—was how I stayed untouchable. One day soon they're gonna see I wasn't just the comedian. I was taking notes on the whole network.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'night_suspense',
        actors: buildAfterDarkCast(['nyx'], 'nyx', { nyx: 'scheming' }, { nyx: 'leaning_in' }, true),
      },
    ],
  },
  {
    id: 'ad_hs_07_priya',
    code: 'HOT SEAT · 07',
    categoryId: 'hot_seat',
    broadcastDay: 'monday',
    title: 'Priya in The Hot Seat',
    subtitle: 'The Global Creative Director on receipts, data, and choosing loyalty over clout',
    description:
      'Priya breaks down her exact read on every power pair in the mansion, why she never enters a meeting unprepared, and the global expansion goal driving her every move.',
    previewQuote: '"Drama fades by Monday morning. Ownership compounds forever."',
    durationLabel: '3m 15s',
    seasonContextLabel: 'Season 1+ · Cast Confessional',
    unlockEpisodeId: 1,
    featuredCast: ['priya'],
    backdropUrl: imgHotSeatStudio,
    voiceoverIntro:
      'Precision, polish, and razor-sharp receipts—Priya takes The Hot Seat.',
    nextUpTeaser: 'Next in The Hot Seat: Brielle defends her Brickell tactics.',
    locationLabel: 'THE HOT SEAT STUDIO · CONFESSIONAL CHAIR',
    styleNote: AFTER_DARK_WARDROBE_GUIDE.priya?.afterDarkLook,
    beats: [
      {
        id: 'ad_hs_priya_1',
        speakerKey: 'narrator',
        text: 'Priya, whenever a contract or leak hits the house, everyone runs straight to you. Who in this house actually listens to your advice?',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'boardroom_tension',
        confessionalBanner: { name: 'PRIYA', role: 'STRATEGY & RESEARCH LEAD', accentHex: '#38bdf8' },
        actors: buildAfterDarkCast(['priya'], null, { priya: 'confident' }, { priya: 'idle' }, true),
      },
      {
        id: 'ad_hs_priya_2',
        speakerKey: 'priya',
        text: "Nylah and Zena listen immediately—they ask two sharp questions and execute. Carmen listens after she double-checks my math herself, which I actually respect. Jayda rolls her eyes at my spreadsheets until my spreadsheet saves her launch budget.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'lounge_drama',
        actors: buildAfterDarkCast(['priya'], 'priya', { priya: 'amused' }, { priya: 'pointing' }, true),
      },
      {
        id: 'ad_hs_priya_3',
        speakerKey: 'priya',
        text: "My goal? Turning our flagship creative house into an international brand from Atlanta to Paris. And if I regret anything, it's letting people assume I'm all business and no heart—I ride hard for the sisters who earn my trust.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'rooftop_finale',
        actors: buildAfterDarkCast(['priya'], 'priya', { priya: 'confident' }, { priya: 'idle' }, true),
      },
    ],
  },
  {
    id: 'ad_hs_08_brielle',
    code: 'HOT SEAT · 08',
    categoryId: 'hot_seat',
    broadcastDay: 'monday',
    title: 'Brielle in The Hot Seat',
    subtitle: 'The Brickell Broker unapologetically explains why business is never personal',
    description:
      'Brielle sits calmly under the spotlight to answer why she plays hardball against the house, which cast member secretly impressed her, and whether she ever plans to call a truce.',
    previewQuote: '"They call me the villain because I read the fine print before they even opened the folder."',
    durationLabel: '3m 20s',
    seasonContextLabel: 'Season 2+ · Rival Confessional',
    unlockEpisodeId: 3,
    featuredCast: ['brielle'],
    backdropUrl: imgHotSeatStudio,
    voiceoverIntro:
      'Unapologetic and ice-cold—Brielle steps into The Hot Seat.',
    nextUpTeaser: 'Next in The Hot Seat: Marcus breaks his silence on the Northstar files.',
    locationLabel: 'THE HOT SEAT STUDIO · CONFESSIONAL CHAIR',
    beats: [
      {
        id: 'ad_hs_brielle_1',
        speakerKey: 'narrator',
        text: 'Brielle, almost everyone in the house views you as their biggest threat. Do you enjoy playing the rival?',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'boardroom_tension',
        confessionalBanner: { name: 'BRIELLE', role: 'THE BRICKELL BROKER', accentHex: '#eab308' },
        actors: buildAfterDarkCast(['brielle'], null, { brielle: 'amused' }, { brielle: 'idle' }, true),
      },
      {
        id: 'ad_hs_brielle_2',
        speakerKey: 'brielle',
        text: "Threat is just another word for prepared. I didn't come to Baddies to Boardrooms to braid hair and swap compliments—I came to close deals. Do I respect Carmen and Nylah? More than they'll ever hear me admit at a dinner table. Iron sharpens iron.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'investor_showdown',
        actors: buildAfterDarkCast(['brielle'], 'brielle', { brielle: 'confident' }, { brielle: 'hair_flip' }, true),
      },
      {
        id: 'ad_hs_brielle_3',
        speakerKey: 'brielle',
        text: "What do they misunderstand? If a real outside shark comes for our collective valuation, I'd rather stand across from Nylah as a partner than let some suit from Wall Street buy our house for pennies. Just don't tell Jayda I said anything nice.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'lounge_drama',
        actors: buildAfterDarkCast(['brielle'], 'brielle', { brielle: 'laughing' }, { brielle: 'leaning_in' }, true),
      },
    ],
  },
  {
    id: 'ad_hs_09_marcus',
    code: 'HOT SEAT · 09',
    categoryId: 'hot_seat',
    broadcastDay: 'monday',
    title: 'Marcus in The Hot Seat',
    subtitle: 'The Atlanta Mogul speaks on loyalty, business pressure, and backing the women',
    description:
      'Marcus takes a rare solo interview to discuss the truth behind Northstar Capital, his respect for the founding cast, and the quiet sacrifices behind staying solid.',
    previewQuote: '"Real power does not need to shout over anybody at the table—it builds a stronger room."',
    durationLabel: '3m 10s',
    seasonContextLabel: 'Season 3+ · Mogul Confessional',
    unlockEpisodeId: 6,
    featuredCast: ['marcus'],
    backdropUrl: imgHotSeatStudio,
    voiceoverIntro:
      'He rarely sits for interviews—tonight Marcus steps into The Hot Seat.',
    nextUpTeaser: 'Next in The Hot Seat: Roxy unloads the Detroit history everyone whispered about.',
    locationLabel: 'THE HOT SEAT STUDIO · CONFESSIONAL CHAIR',
    beats: [
      {
        id: 'ad_hs_marcus_1',
        speakerKey: 'narrator',
        text: 'Marcus, people constantly question where your loyalties sit when big capital enters the house. Set the record straight tonight.',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'boardroom_tension',
        confessionalBanner: { name: 'MARCUS', role: 'THE ATLANTA MOGUL', accentHex: '#0284c7' },
        actors: buildAfterDarkCast(['marcus'], null, { marcus: 'confident' }, { marcus: 'idle' }, true),
      },
      {
        id: 'ad_hs_marcus_2',
        speakerKey: 'marcus',
        text: "I came up watching good founders lose their companies because they signed quick term sheets without reading clause nine. When I push Carmen or Nylah hard in a meeting, it's because I'd rather test them in private than watch a boardroom eat them alive in public.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'hiphop_empire',
        actors: buildAfterDarkCast(['marcus'], 'marcus', { marcus: 'confident' }, { marcus: 'leaning_in' }, true),
      },
      {
        id: 'ad_hs_marcus_3',
        speakerKey: 'marcus',
        text: "My biggest regret? Not telling them about the early Northstar audit sooner. I thought keeping it quiet would shield them—turns out transparency is the only real armor.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'rooftop_finale',
        actors: buildAfterDarkCast(['marcus'], 'marcus', { marcus: 'amused' }, { marcus: 'idle' }, true),
      },
    ],
  },
  {
    id: 'ad_hs_10_roxy',
    code: 'HOT SEAT · 10',
    categoryId: 'hot_seat',
    broadcastDay: 'monday',
    title: 'Roxy in The Hot Seat',
    subtitle: 'The Bourbon Street Hurricane speaks on Detroit, loyalty scars, and unfinished business',
    description:
      'Rocking her signature pink undercut pixie and After Dark leather glam, Roxy explains why she kept the 2019 cloud backup—and why she came back to finish what she started.',
    previewQuote: '"I did not come back to burn the house down—I came back to make sure my name is on the deed."',
    durationLabel: '3m 25s',
    seasonContextLabel: 'Season 4+ · Wildcard Confessional',
    unlockEpisodeId: 37,
    featuredCast: ['roxy'],
    backdropUrl: imgHotSeatStudio,
    voiceoverIntro:
      'Loud, tattooed, and holding the oldest receipts in the vault—Roxy enters The Hot Seat.',
    nextUpTeaser: 'Explore Tuesday Secret Tapes for hidden footage you never saw.',
    locationLabel: 'THE HOT SEAT STUDIO · CONFESSIONAL CHAIR',
    styleNote: AFTER_DARK_WARDROBE_GUIDE.roxy?.afterDarkLook,
    beats: [
      {
        id: 'ad_hs_roxy_1',
        speakerKey: 'narrator',
        text: 'Roxy, your encrypted call shook the entire mansion. Why wait until Season Four to show your hand?',
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'night_suspense',
        confessionalBanner: { name: 'ROXY', role: 'THE BOURBON STREET HURRICANE', accentHex: '#f43f5e' },
        actors: buildAfterDarkCast(['roxy'], null, { roxy: 'scheming' }, { roxy: 'idle' }, true),
      },
      {
        id: 'ad_hs_roxy_2',
        speakerKey: 'roxy',
        text: "Because timing is everything, baby! Back in 2019 everybody laughed when I kept backups of every studio contract on my own drive. Fast-forward to now? Those drives are worth millions—and Nylah knows I don't bluff.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'hiphop_empire',
        actors: buildAfterDarkCast(['roxy'], 'roxy', { roxy: 'laughing' }, { roxy: 'pointing' }, true),
      },
      {
        id: 'ad_hs_roxy_3',
        speakerKey: 'roxy',
        text: "What do I actually want? Respect, my rightful credit, and a front-row seat when we crush the corporate sharks trying to buy us out. Once the air is clear, trust me—nobody rides harder than Roxy.",
        environmentId: 'confessional_studio',
        cameraPreset: 'confessional_closeup',
        musicMood: 'rooftop_finale',
        actors: buildAfterDarkCast(['roxy'], 'roxy', { roxy: 'confident' }, { roxy: 'hands_on_hips' }, true),
      },
    ],
  },
];

export const BADDIES_AFTER_DARK_PROGRAMS: AfterDarkProgram[] = [
  ...BADDIES_AFTER_DARK_PROGRAMS_PART_1,
  ...BADDIES_AFTER_DARK_PROGRAMS_PART_2,
];

export const AFTER_DARK_PROGRAM_MAP: Record<string, AfterDarkProgram> =
  BADDIES_AFTER_DARK_PROGRAMS.reduce(
    (acc, prog) => {
      acc[prog.id] = prog;
      return acc;
    },
    {} as Record<string, AfterDarkProgram>
  );

/** Resolves a program's beats taking the player's actual storyline branch choices into account */
export function resolveProgramBeatsForPlayerBranch(
  program: AfterDarkProgram,
  savedCutscene3Choice?: string | null
): AfterDarkBeat[] {
  if (!savedCutscene3Choice || !program.branchOverrides) {
    return program.beats;
  }
  const override = program.branchOverrides[savedCutscene3Choice];
  if (!override) return program.beats;
  return program.beats.map((beat, idx) =>
    idx === override.beatIndex
      ? {
          ...beat,
          text: override.text,
          stageDirection: override.stageDirection || beat.stageDirection,
        }
      : beat
  );
}
