import {
  PoemPiece,
  PoetBackdropAngle,
  PoetProfileSpec,
  PoetryCategory,
} from '../types/poets';
import { ILLUSTRATED_2D_SPRITES } from './illustratedCharacterSprites';

export interface PoetBackdropMeta {
  id: PoetBackdropAngle;
  label: string;
  subtitle: string;
  imageUrl: string;
  accentHex: string;
  spotlightClass: string;
}

export const POETS_CORNER_BACKDROPS: Record<PoetBackdropAngle, PoetBackdropMeta> = {
  center_stage: {
    id: 'center_stage',
    label: 'Main Velvet Stage',
    subtitle: 'Symmetrical gold mic & burgundy drapes under The Poet’s Corner neon',
    imageUrl: '/assets/aistudio/image_6a0a110e_a90488fc.webp',
    accentHex: '#eab308',
    spotlightClass: 'from-amber-400/20 via-rose-950/35 to-[#08040c]',
  },
  warm_lounge: {
    id: 'warm_lounge',
    label: 'Lounge & Spiral Stairs',
    subtitle: 'Wide warm-gold showroom seating beneath velvet curtains',
    imageUrl: '/assets/aistudio/image_88c69801_eb4dd147.webp',
    accentHex: '#f59e0b',
    spotlightClass: 'from-amber-500/20 via-[#1f1024]/45 to-[#08040c]',
  },
  blue_spotlight: {
    id: 'blue_spotlight',
    label: 'Blue Emotional Spotlight',
    subtitle: 'Deep indigo beams for Mary’s confessional spoken-word sets',
    imageUrl: '/assets/aistudio/image_6eeb2992_2ba9ca74.webp',
    accentHex: '#38bdf8',
    spotlightClass: 'from-sky-500/20 via-indigo-950/45 to-[#070612]',
  },
  purple_confrontation: {
    id: 'purple_confrontation',
    label: 'Crimson & Violet Confrontation',
    subtitle: 'Dual confrontation beams for Ty’s unfiltered indictments & duets',
    imageUrl: '/assets/aistudio/image_7c2940e0_002696f0.webp',
    accentHex: '#c084fc',
    spotlightClass: 'from-fuchsia-500/20 via-rose-950/40 to-[#08040d]',
  },
  backstage_entrance: {
    id: 'backstage_entrance',
    label: 'Backstage Green Room',
    subtitle: 'Hollywood vanity mirrors, satin gowns & curtain stage entrance',
    imageUrl: '/assets/aistudio/image_ef0aa453_9ccab169.webp',
    accentHex: '#fbbf24',
    spotlightClass: 'from-amber-300/15 via-[#1c0f1d]/45 to-[#09050c]',
  },
  daytime_soundcheck: {
    id: 'daytime_soundcheck',
    label: 'Daytime Soundcheck',
    subtitle: 'Sunlit rehearsal curtains before the reunion cameras lock in',
    imageUrl: '/assets/aistudio/image_af76624d_8f602c4e.webp',
    accentHex: '#fcd34d',
    spotlightClass: 'from-amber-200/15 via-[#251722]/35 to-[#0a060e]',
  },
  mic_audience_pov: {
    id: 'mic_audience_pov',
    label: 'Behind the Gold Mic (Cast POV)',
    subtitle: 'Looking out past the brass microphone over velvet audience seats',
    imageUrl: '/assets/aistudio/image_cb9557b6_2bfe6352.webp',
    accentHex: '#eab308',
    spotlightClass: 'from-amber-400/20 via-purple-950/45 to-[#08050d]',
  },
};

export const POET_PROFILES: Record<'ty_poet' | 'mary_poet', PoetProfileSpec> = {
  ty_poet: {
    id: 'ty_poet',
    name: 'Ty',
    gender: 'Female',
    pronouns: 'She / Her',
    zodiac: 'Aquarius',
    hometown: 'Compton, CA',
    moniker: 'The Unfiltered Truth · Compton Aquarius',
    archetypeLabel: 'Female Poet #1 · Compton Spoken-Word Authority',
    voiceProfileId: 'voice_poet_ty_f',
    signatureSummary:
      'Born and raised in Compton, CA, Ty brings grounded street wisdom, unbothered Aquarius poise, sharp social observation, and effortless cool—speaking on loyalty, real womanhood, surviving chaos, and seeing right past fake mansion clout.',
    styleDescription:
      'Rhythmic internal rhyme, vivid Compton-to-the-world imagery, soulful smooth cadence, and calm feminine authority that commands the whole room without ever needing to raise her voice.',
    performanceStyle:
      'Steps unhurried behind the vintage brass mic under dimmed red light, letting intentional breath pauses and rhythmic finger snaps carry every truth straight to the couches.',
    fashionIdentity:
      'Signature crimson tailored blazers, plunging black velvet jumpsuit with brass waist hardware, white cropped blazer over leather cargos, and maroon satin corset.',
    defaultPoseId: 'ty_red_blazer',
    signaturePoemId: 'poem_ty_what_they_see',
    poses: [
      {
        id: 'ty_red_blazer',
        poetId: 'ty_poet',
        label: 'Signature Crimson Blazer',
        outfitDescription:
          'Tailored red blazer with satin black lapels, black V-neck, fitted black trousers, red stilettos & gold pendant',
        moodTag: 'Compton Poise',
        imageUrl: ILLUSTRATED_2D_SPRITES.ty_poet,
        rigId: 'ty_poet',
      },
      {
        id: 'ty_stage_mic',
        poetId: 'ty_poet',
        label: 'Gold Mic Command',
        outfitDescription:
          'Plunging black velvet jumpsuit, brushed gold waist belt, layered gold chains, gripping the brass vintage mic',
        moodTag: 'Underground Slam',
        imageUrl: ILLUSTRATED_2D_SPRITES.ty_poet,
        rigId: 'ty_poet',
      },
      {
        id: 'ty_white_blazer',
        poetId: 'ty_poet',
        label: 'Aquarius Verdict',
        outfitDescription:
          'Crisp white cropped blazer over black bralette, leather cargo trousers & spiked boots with heavy gold cuffs',
        moodTag: 'Unbothered Cool',
        imageUrl: ILLUSTRATED_2D_SPRITES.ty_poet,
        rigId: 'ty_poet',
      },
      {
        id: 'ty_maroon_corset',
        poetId: 'ty_poet',
        label: 'Midnight Climax Delivery',
        outfitDescription:
          'Maroon satin bustier corset & tailored wide-leg black slacks in mid-verse lyrical command',
        moodTag: 'Spoken-Word Fire',
        imageUrl: ILLUSTRATED_2D_SPRITES.ty_poet,
        rigId: 'ty_poet',
      },
    ],
  },
  mary_poet: {
    id: 'mary_poet',
    name: 'Mary',
    gender: 'Female',
    pronouns: 'She / Her',
    zodiac: 'Pisces',
    hometown: 'Costa Mesa, CA',
    moniker: 'The Emotional Truth · Costa Mesa Pisces',
    archetypeLabel: 'Female Poet #2 · Coastal Lyrical Confessional',
    voiceProfileId: 'voice_poet_mary_f',
    signatureSummary:
      'Born in Costa Mesa, CA, Mary brings deep Pisces intuition, coastal Orange County imagery—ocean tides, late-night drives down the 55, hidden struggle behind California sunshine—and fearless emotional honesty about heartbreak, resilience, and protecting her peace.',
    styleDescription:
      'Lyrical, vivid, breath-driven spoken word that glides from soft midnight vulnerability into deeply moving emotional strength where even rivals lower their armor.',
    performanceStyle:
      'Steps from green-room reflection with her worn leather journal into deep indigo spotlight stillness, drawing hushed sighs and slow finger snaps across the dark room.',
    fashionIdentity:
      'Emerald satin floor-length gown, champagne silk robe with porcelain teacup, cream cable-knit sweater dress with brown leather journal, and all-black moto jacket.',
    defaultPoseId: 'mary_emerald_gown',
    signaturePoemId: 'poem_mary_conflict_within',
    poses: [
      {
        id: 'mary_emerald_gown',
        poetId: 'mary_poet',
        label: 'Emerald Satin Gown',
        outfitDescription:
          'Floor-length emerald satin cowl gown with hand pressed over heart & side-swept waves',
        moodTag: 'Coastal Soul',
        imageUrl: ILLUSTRATED_2D_SPRITES.mary_poet,
        rigId: 'mary_poet',
      },
      {
        id: 'mary_gold_robe',
        poetId: 'mary_poet',
        label: 'Green-Room Satin & Tea',
        outfitDescription:
          'Champagne-gold satin robe & loungewear over black lace cami holding a warm teacup backstage',
        moodTag: 'Midnight Reflection',
        imageUrl: ILLUSTRATED_2D_SPRITES.mary_poet,
        rigId: 'mary_poet',
      },
      {
        id: 'mary_knit_journal',
        poetId: 'mary_poet',
        label: 'Leather Journal Confession',
        outfitDescription:
          'Off-shoulder cream cable-knit dress, tan boots & glistening tears holding open her brown leather journal',
        moodTag: 'Pisces Intuition',
        imageUrl: ILLUSTRATED_2D_SPRITES.mary_poet,
        rigId: 'mary_poet',
      },
      {
        id: 'mary_black_leather',
        poetId: 'mary_poet',
        label: 'All-Black Reckoning',
        outfitDescription:
          'Fitted black leather moto jacket, black jeans & stilettos when protecting her peace turns fearless',
        moodTag: 'Protecting Peace',
        imageUrl: ILLUSTRATED_2D_SPRITES.mary_poet,
        rigId: 'mary_poet',
      },
    ],
  },
};

export const POETS_CORNER_POEMS: PoemPiece[] = [
  // =========================================================================
  // 1–2. CREATOR SIGNATURE POEMS (Exact Verbatim Slots — Never Fabricated)
  // =========================================================================
  {
    id: 'poem_ty_what_they_see',
    title: 'WHAT THEY SEE',
    isCreatorSignature: true,
    creatorVerbatimPending: false,
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'The Untold Story',
    secondaryCategories: [
      'The Real Me',
      'The Truth',
      'Survival',
      'Hidden Pain',
      'Motherhood',
      'Self-Worth',
      'Strength',
    ],
    backdropAngle: 'center_stage',
    ambienceMood: 'ty_unfiltered',
    relatedCharacterIds: ['carmen', 'amara', 'nyx', 'monique'],
    triggerType: 'signature_showcase',
    hostAnnouncement:
      'Dim the house lights and drop your phones—straight out of Compton, California, Ty steps to the brass mic with her signature spoken-word manifesto, “WHAT THEY SEE.”',
    poetIntroLine:
      'Take a slow breath, y’all… before anybody judges the woman standing in these heels tonight, listen past the surface to everything they skip.',
    turns: [
      {
        id: 'ty_what_they_see_1',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Stanza I · First Glance',
        lines: [
          "When looked at, I've wondered.",
          'What they see.',
          'Maybe they see me, but do',
          'They see the story.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection:
          'Measured, unblinking stillness behind the mic with weighted pauses between each question.',
      },
      {
        id: 'ty_what_they_see_2',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Stanza II · The Silhouette',
        lines: [
          'A girl with almond shaped kcatteryez,',
          'Chocolate skin, with the shape',
          'Of a coke bottle',
          'Sassy but classy.',
        ],
        emotion: 'confident',
        gesture: 'hands_on_hips',
        voiceDirection:
          'Poised, proud rhythmic cadence—letting "Sassy but classy" land with warm command.',
      },
      {
        id: 'ty_what_they_see_3',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Stanza III · Behind Closed Doors',
        lines: [
          'Striving to survive, in time',
          'That flys.',
          'Keeping to her self, the shame she had.',
        ],
        emotion: 'suspicious',
        gesture: 'leaning_in',
        voiceDirection:
          'Voice softens slightly with quiet gravity, pulling the room inward.',
      },
      {
        id: 'ty_what_they_see_4',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Stanza IV · Beneath the Armor',
        lines: [
          'The body glove she owns',
          'Is amazingly beautiful.',
          "Can't see the scars, and very few flaws.",
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection:
          'Steady, reflective truth spoken calmly over a silent crowd.',
      },
      {
        id: 'ty_what_they_see_5',
        poetId: 'ty_poet',
        poseId: 'ty_white_blazer',
        stanzaLabel: 'Stanza V · The Invitation',
        lines: ['To know her story open your heart.'],
        emotion: 'suspicious',
        gesture: 'leaning_in',
        voiceDirection:
          'Single deliberate beat—direct, unhurried, and resonant.',
      },
      {
        id: 'ty_what_they_see_6',
        poetId: 'ty_poet',
        poseId: 'ty_white_blazer',
        stanzaLabel: 'Stanza VI · From the Core',
        lines: [
          'Let me tell you bout me',
          'Might not be what you see',
          "But I'm me.",
          'Beauty with a twist, natural and bliss.',
          "I'm real from the core, a survivor of the worst",
          'Still, I stand.',
          'Been thru the sewer, street-level now.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection:
          'Rising conviction and chest-voice resonance; "Still, I stand." delivered with grounded power.',
        crowdCue: 'Steady finger-snaps swell across the dim lounge · "Still, I stand! Speak, sis!"',
      },
      {
        id: 'ty_what_they_see_7',
        poetId: 'ty_poet',
        poseId: 'ty_maroon_corset',
        stanzaLabel: 'Stanza VII · Through the Fire',
        lines: [
          'Been touched by demons',
          'No one concerned to see me burn',
          'Is just so wrong',
          'So I turn to the maker',
          'Whose glove was worn',
          'To heal the burn',
          'I felt so long.',
        ],
        emotion: 'shocked',
        gesture: 'leaning_in',
        voiceDirection:
          'Deeply felt ache shifting into spiritual resolve and reverence.',
      },
      {
        id: 'ty_what_they_see_8',
        poetId: 'ty_poet',
        poseId: 'ty_maroon_corset',
        stanzaLabel: 'Stanza VIII · Unashamed Rise',
        lines: [
          'From the sewers',
          'To the jungle streets',
          'She rise high',
          'Unashamed of all the hurt,',
          'Rape, molestation, sodimized, torture',
          'Never mased, but wasted.',
        ],
        emotion: 'angry',
        gesture: 'clapping_back',
        voiceDirection:
          'Unflinching, raw, fearless spoken-word confrontation—no rushing, every word given full weight.',
      },
      {
        id: 'ty_what_they_see_9',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Stanza IX · The Mirror Question',
        lines: ['Do they see me', 'Or just my body glove?'],
        emotion: 'suspicious',
        gesture: 'idle',
        voiceDirection:
          'Hushed, piercing stillness right into the microphone.',
      },
      {
        id: 'ty_what_they_see_10',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Stanza X · Young Motherhood',
        lines: [
          'A lad born to me',
          'Such a gift to receive',
          'So young in age',
          "Should've been at a parade",
          'But im in this bed breast out baby to be fed.',
        ],
        emotion: 'shocked',
        gesture: 'leaning_in',
        voiceDirection:
          'Tender, bittersweet honesty—balancing the gift of motherhood with the weight of growing up too fast.',
      },
      {
        id: 'ty_what_they_see_11',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Stanza XI · Rain & Thunder',
        lines: [
          'Happy and content',
          'Sorrow from the past',
          'Joy and pain',
          'Beautiful flaws',
          'Rain on walks',
          'Thunder striking',
          'What do they see?',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection:
          'Full-circle poise and emotional clarity, hanging softly on the closing question.',
        crowdCue: 'Hushed awe, then rolling finger-snaps fill the room · "Mmm…"',
      },
    ],
    reactionShots: [
      {
        characterId: 'amara',
        emotion: 'shocked',
        reactionLine:
          'Mmm… speak, sis! Nobody in this room has a word left to say after that—every scar she named just silenced the cameras.',
        triggerAfterTurnIndex: 7,
      },
      {
        characterId: 'monique',
        emotion: 'confident',
        reactionLine:
          'Snaps all the way up for Ty… that Compton honesty right there is why we built The Poet’s Corner.',
        triggerAfterTurnIndex: 10,
      },
    ],
    closingLine: 'What do they see?',
    continuityNote:
      'Creator-verbatim signature poem "WHAT THEY SEE" locked word-for-word for Ty — The Unfiltered Truth.',
  },
  {
    id: 'poem_mary_conflict_within',
    title: 'The Conflict Within',
    isCreatorSignature: true,
    creatorVerbatimPending: false,
    hideTitleInsidePerformanceBody: true,
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'Emotional Conflict',
    secondaryCategories: [
      'Hidden Pain',
      'The Unspoken',
      'Faith and Redemption',
      'Revenge',
      'Forgiveness',
      'Strength',
    ],
    backdropAngle: 'blue_spotlight',
    ambienceMood: 'mary_emotional',
    relatedCharacterIds: ['carmen', 'zena', 'maya', 'simone'],
    triggerType: 'signature_showcase',
    hostAnnouncement:
      'Hush the velvet couches—straight out of Costa Mesa, Mary steps under the indigo beam with her leather journal wide open.',
    poetIntroLine:
      'I didn’t drive up from the coast to win applause… I write for the storm nobody hears once the mansion doors lock.',
    turns: [
      {
        id: 'mary_conflict_within_1',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza I · Light & Hostility',
        lines: [
          'They say moths are attracted to light',
          'Do I stay on the straight and narrow or to be hostile and fight',
          'Wait',
          'Is that what’s causing the confusion in my heart?',
        ],
        emotion: 'suspicious',
        gesture: 'idle',
        voiceDirection:
          'Quiet, aching introspection—pausing cleanly on "Wait" before asking the final question softly.',
      },
      {
        id: 'mary_conflict_within_2',
        poetId: 'mary_poet',
        poseId: 'mary_gold_robe',
        stanzaLabel: 'Stanza II · Familiar Cycle',
        lines: ['Here we go again'],
        emotion: 'suspicious',
        gesture: 'leaning_in',
        voiceDirection: 'Low exhale, weary recognition.',
      },
      {
        id: 'mary_conflict_within_3',
        poetId: 'mary_poet',
        poseId: 'mary_gold_robe',
        stanzaLabel: 'Stanza III · Inner State',
        lines: ['Conflicted mind'],
        emotion: 'suspicious',
        gesture: 'idle',
        voiceDirection: 'Still, heavy whisper under the blue beam.',
      },
      {
        id: 'mary_conflict_within_4',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza IV · Biting My Tongue',
        lines: [
          'It’s hard to keep being polite',
          'Having to keep biting my tongue to the point I won’t have one!',
          'How much more am I to hold up just for people to keep beating me down',
        ],
        emotion: 'angry',
        gesture: 'leaning_in',
        voiceDirection:
          'Tight, strained restraint bursting into hurt disbelief on the exclamation and descending into exhaustion.',
        crowdCue: 'Quiet murmurs from the front couches · "Mmm… felt that, Mary."',
      },
      {
        id: 'mary_conflict_within_5',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza V · Crossed Line',
        lines: ['Morals compromised'],
        emotion: 'shocked',
        gesture: 'idle',
        voiceDirection: 'Sober, deliberate two-word confession.',
      },
      {
        id: 'mary_conflict_within_6',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza VI · Check Yourself',
        lines: ['But wait'],
        emotion: 'suspicious',
        gesture: 'pointing',
        voiceDirection: 'Sharp inward pivot, catching her own thoughts.',
      },
      {
        id: 'mary_conflict_within_7',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza VII · Accountability',
        lines: ['To keep it real', 'I let it get there'],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Sober honesty, owning her own threshold.',
      },
      {
        id: 'mary_conflict_within_8',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza VIII · Identity',
        lines: ['I am me'],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Grounded, firm declaration.',
      },
      {
        id: 'mary_conflict_within_9',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza IX · The Paradox (Part 1)',
        lines: ['But that’s the problem'],
        emotion: 'suspicious',
        gesture: 'shrugging',
        voiceDirection: 'Wry, conflicted honesty.',
      },
      {
        id: 'mary_conflict_within_10',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza X · The Paradox (Part 2)',
        lines: ['But the solution at the same time'],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Clear, knowing counterweight.',
      },
      {
        id: 'mary_conflict_within_11',
        poetId: 'mary_poet',
        poseId: 'mary_black_leather',
        stanzaLabel: 'Stanza XI · The Breaking Point',
        lines: [
          'You can’t speak to me or treat me no way and expect for me not to do nothing!!',
        ],
        emotion: 'angry',
        gesture: 'clapping_back',
        voiceDirection:
          'Sudden volcanic eruption of raw emotion—voice rising with unmistakable force.',
      },
      {
        id: 'mary_conflict_within_12',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza XII · Temporary Relief',
        lines: [
          'But then what',
          'What had then been accomplished but a mere temporary feeling of relief',
          'I’ll be ok is what I foolishly believe',
        ],
        emotion: 'suspicious',
        gesture: 'leaning_in',
        voiceDirection:
          'Pulling back from the outburst into quiet, sorrowful self-reflection.',
      },
      {
        id: 'mary_conflict_within_13',
        poetId: 'mary_poet',
        poseId: 'mary_black_leather',
        stanzaLabel: 'Stanza XIII · Triggered Again',
        lines: [
          'But the name thought picture popped up again and now I’m mad all over again',
        ],
        emotion: 'angry',
        gesture: 'pointing',
        voiceDirection:
          'Fast, heated agitation surging straight back to the surface.',
      },
      {
        id: 'mary_conflict_within_14',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza XIV · The Maze',
        lines: ['I feel like it’s a never ending maze'],
        emotion: 'shocked',
        gesture: 'idle',
        voiceDirection: 'Trapped, breathless exhaustion.',
      },
      {
        id: 'mary_conflict_within_15',
        poetId: 'mary_poet',
        poseId: 'mary_black_leather',
        stanzaLabel: 'Stanza XV · The Scrutiny',
        lines: [
          'The beat downs !! back lashes !!rumors !! The scrutinizing of my name!!!!!!',
        ],
        emotion: 'angry',
        gesture: 'clapping_back',
        voiceDirection:
          'Sharp, staccato punches on every phrase building to a thunderous peak on "my name".',
      },
      {
        id: 'mary_conflict_within_16',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza XVI · Angels & Static',
        lines: [
          'Angels combating for me to come back to common ground',
          'But truth be told I feel like they should’ve left me where I was found',
          'But the sound',
          'Echoing and screaming so loud',
        ],
        emotion: 'shocked',
        gesture: 'leaning_in',
        voiceDirection:
          'Torn spiritual ache climbing in intensity toward the ringing echo.',
      },
      {
        id: 'mary_conflict_within_17',
        poetId: 'mary_poet',
        poseId: 'mary_black_leather',
        stanzaLabel: 'Stanza XVII · The Echo',
        lines: ['REVENGE REVENGE REVENGE'],
        emotion: 'angry',
        gesture: 'clapping_back',
        voiceDirection:
          'Three pounding, echoing declarations ringing across the entire room.',
      },
      {
        id: 'mary_conflict_within_18',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza XVIII · Heaven Pleading',
        lines: [
          'It’s leaving the Heavens so cringe',
          'Praying worshiping sending guides to try to make the amends',
          'Trying to save me from an offense',
          'Trying desperately to get me to repent',
        ],
        emotion: 'shocked',
        gesture: 'idle',
        voiceDirection:
          'Vulnerable, tearful spiritual tension—every "Trying" weighted with deep remorse and struggle.',
      },
      {
        id: 'mary_conflict_within_19',
        poetId: 'mary_poet',
        poseId: 'mary_black_leather',
        stanzaLabel: 'Stanza XIX · Open Season',
        lines: [
          'I’m feel like I’m going off the deep end',
          'Stuck in the darkness of what seems to be the opposite of godsend',
          'It was open season for offense',
          'That wasn’t taken lightly',
          'And you expect me to walk away quiet and politely',
        ],
        emotion: 'angry',
        gesture: 'leaning_in',
        voiceDirection:
          'Starting at the edge of breaking, then locking eyes dead-on with ice-cold defiance on the final line.',
        crowdCue: 'Breathless silence, then emphatic finger-snaps · "Speak, sis!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'zena',
        emotion: 'shocked',
        reactionLine:
          'When Mary opens that leather journal, nobody even breathes in the front row. Every word cut straight through.',
        triggerAfterTurnIndex: 16,
      },
      {
        characterId: 'carmen',
        emotion: 'suspicious',
        reactionLine:
          'You could hear a pin drop on this stage… nobody is walking away pretending they didn’t feel that.',
        triggerAfterTurnIndex: 18,
      },
    ],
    closingLine: 'And you expect me to walk away quiet and politely',
    continuityNote:
      'Creator-verbatim signature poem for Mary — The Emotional Truth ("The Conflict Within" metadata only, kept strictly out of the spoken body).',
  },

  // =========================================================================
  // 2B. MARY — PEOPLE COME AND PEOPLE GO (Official Verbatim Creator Poem)
  // =========================================================================
  {
    id: 'poem_mary_people_come_and_people_go',
    title: 'PEOPLE COME AND PEOPLE GO',
    isCreatorSignature: true,
    creatorVerbatimPending: false,
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'Broken Trust',
    secondaryCategories: [
      'Hidden Pain',
      'Emotional Conflict',
      'Fake Friends',
      'Forgiveness',
      'Lost Love',
      'Lessons Learned',
      'Strength',
    ],
    backdropAngle: 'blue_spotlight',
    ambienceMood: 'mary_emotional',
    relatedCharacterIds: ['carmen', 'jayda', 'amara', 'zena', 'saige', 'maya', 'valentina'],
    triggerType: 'betrayal',
    secondaryTriggerTypes: ['friendship_broken', 'elimination_tribute', 'reunion_finale'],
    themeKeywords: [
      'betray',
      'broken trust',
      'unforgivable',
      'forgiv',
      'abuse',
      'emotional',
      'walk away',
      'goodbye',
      'leave',
      'fake',
      'fallout',
      'fracture',
      'backstab',
      'hurt',
      'scar',
      'regret',
      'heal',
      'tired',
      'exhaust',
    ],
    originalPoemText: [
      'People come and people go',
      'It seems the way it’s meant to be in My Show',
      'The one I thought was amendable turned out to be unforgivable',
      'Why slash me with the whip when my back was already torn',
      'Tired from the emotional abuse and fading from being outworn',
      'You make your mark to walk slowly away',
      'But to me',
      'that’s just another day',
    ].join('\n'),
    emotionalContext:
      'Reflective, aching spoken-word testimony on betrayal, emotional exhaustion, broken trust, and surviving people who wound you and walk away.',
    hostAnnouncement:
      'Drop the spotlight low—Costa Mesa’s own Pisces truth-teller, Mary, steps to the brass mic with “PEOPLE COME AND PEOPLE GO.”',
    poetIntroLine:
      'Some people leave footprints the tide washes clean… and some slash straight across a back that was already torn.',
    turns: [
      {
        id: 'mary_people_come_go_1',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza I · In My Show',
        lines: [
          'People come and people go',
          'It seems the way it’s meant to be in My Show',
        ],
        emotion: 'suspicious',
        gesture: 'idle',
        voiceDirection:
          'Soft, reflective spoken-word stillness—warm, composed, and quietly resigned under the blue beam.',
      },
      {
        id: 'mary_people_come_go_2',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza II · Torn & Outworn',
        lines: [
          'The one I thought was amendable turned out to be unforgivable',
          'Why slash me with the whip when my back was already torn',
          'Tired from the emotional abuse and fading from being outworn',
        ],
        emotion: 'shocked',
        gesture: 'leaning_in',
        voiceDirection:
          'Deeply emotional, trembling sincerity—letting every word of betrayal and exhaustion land with aching clarity.',
      },
      {
        id: 'mary_people_come_go_3',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza III · Just Another Day',
        lines: [
          'You make your mark to walk slowly away',
          'But to me',
          'that’s just another day',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection:
          'Quiet, dignified stillness—pausing softly after "But to me" before closing with calm, weathered resilience.',
        crowdCue: 'Soft, resonant snaps in the blue spotlight · "Mmm…"',
      },
    ],
    reactionShots: [
      {
        characterId: 'zena',
        emotion: 'shocked',
        reactionLine:
          'She said that so softly and it still hit louder than every argument we had all season.',
        triggerAfterTurnIndex: 1,
      },
      {
        characterId: 'carmen',
        emotion: 'suspicious',
        reactionLine:
          'Everybody on these couches knows what it feels like when somebody leaves their mark and just walks off.',
        triggerAfterTurnIndex: 2,
      },
    ],
    closingLine: 'that’s just another day',
    continuityNote:
      'Official verbatim creator poem "PEOPLE COME AND PEOPLE GO" assigned exclusively to Mary — The Emotional Truth.',
  },

  // =========================================================================
  // 2C. TY — REMEMBER YOUR WORTH (+ Companion Section — Official Verbatim Creator Poem)
  // =========================================================================
  {
    id: 'poem_ty_remember_your_worth',
    title: 'REMEMBER YOUR WORTH',
    isCreatorSignature: true,
    creatorVerbatimPending: false,
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'Self-Worth',
    secondaryCategories: [
      'Growth and Transformation',
      'Strength',
      'Faith and Redemption',
      'Sisterhood',
      'Broken Trust',
      'Lessons Learned',
      'Forgiveness',
      'The Comeback',
    ],
    backdropAngle: 'center_stage',
    ambienceMood: 'ty_unfiltered',
    relatedCharacterIds: ['amara', 'carmen', 'jayda', 'saige', 'nyx', 'monique', 'priya', 'simone'],
    triggerType: 'comeback_redemption',
    secondaryTriggerTypes: ['friendship_broken', 'family_revelation', 'reunion_finale'],
    themeKeywords: [
      'worth',
      'growth',
      'crown',
      'queen',
      'king',
      'sister',
      'family',
      'mistake',
      'fail',
      'bold',
      'fear',
      'faith',
      'god',
      'creator',
      'melanin',
      'regret',
      'temporary',
      'boundar',
      'heal',
      'rise',
      'forgiv',
      'strength',
      'identity',
      'self-worth',
      'comeback',
      'redeem',
    ],
    originalPoemText: [
      'Remember your worth',
      "Sometimes we don't get the life we may have WANTED",
      "That doesn't mean life stops",
      'We move on and work with what we have.',
      'God gave us all our own individuality and',
      'Life with own our purposes',
      'Tricky trick life can be',
      'Trails and tribulations come to all.',
      'Learning from your mistakes is key.',
      'Trust yourself and your instincts',
      'Dare to be bold and stand out',
      'Fail, because in life you will. Fail but Fail fast.',
      "Let's not be afraid of whatever the fear.",
      "Embrace yourself Melanin QUEEN'S",
      'The darker the berry the sweeter the juice',
      'Beautiful mohagany',
      'Sexy Sandy Beige',
      'Bronze beauty',
      'Chestnut glossy flaunt it',
      'Sexcii Chocolate',
      'That smooth Coffee',
      'Much more.',
      "Not forgetting about our King's.",
      'Remember who you were................',
      'We are still Kings and Queens.',
    ].join('\n'),
    additionalSections: [
      {
        id: 'ty_remember_your_worth_companion_sequels',
        title: 'Additional Section · Learned Sequels & Sisterhood',
        themeContext:
          'Temporary people, broken sisterhood, boundaries without deadlines, questioning the Creator through pain, and regret after deep love.',
        lines: [
          'Temporary people are what make for learned sequels',
          'Just because they’re there doesn’t mean they’re your equal',
          'The bruises you left behind',
          'In me created a hiatus',
          'But you never cared',
          'While finding myself selfishly questioning The Creator',
          'Your boundaries had no deadlines',
          'Look at what you created',
          'I’ve always loved you but you know',
          'Life really never fair',
          'Down tried and true',
          'The love I carried for you',
          'Sisters are never to grow apart',
          'Tied together forever in heart',
          'But instead I’m regretting we even had a start',
        ],
        text: [
          'Temporary people are what make for learned sequels',
          'Just because they’re there doesn’t mean they’re your equal',
          'The bruises you left behind',
          'In me created a hiatus',
          'But you never cared',
          'While finding myself selfishly questioning The Creator',
          'Your boundaries had no deadlines',
          'Look at what you created',
          'I’ve always loved you but you know',
          'Life really never fair',
          'Down tried and true',
          'The love I carried for you',
          'Sisters are never to grow apart',
          'Tied together forever in heart',
          'But instead I’m regretting we even had a start',
        ].join('\n'),
      },
    ],
    emotionalContext:
      'Bold, passionate spoken-word anthem on self-worth, purpose, Melanin royalty, resilience through trials, and a raw companion reckoning with temporary people and broken sisterhood.',
    hostAnnouncement:
      'Snap your fingers and hold the noise—Compton’s own Aquarius truth-speaker, Ty, steps straight to the brass mic with her anthem, “REMEMBER YOUR WORTH.”',
    poetIntroLine:
      'Before anybody in this house forgets who she is—or lets temporary people rewrite her crown—let this breathe in your chest.',
    turns: [
      {
        id: 'ty_remember_worth_1',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Part I · Remember Your Worth (I)',
        lines: [
          'Remember your worth',
          "Sometimes we don't get the life we may have WANTED",
          "That doesn't mean life stops",
          'We move on and work with what we have.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection:
          'Grounded, commanding spoken-word opening—clear chest resonance with bold emphasis on "WANTED".',
      },
      {
        id: 'ty_remember_worth_2',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Part I · Remember Your Worth (II)',
        lines: [
          'God gave us all our own individuality and',
          'Life with own our purposes',
          'Tricky trick life can be',
          'Trails and tribulations come to all.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection:
          'Passionate, steady rhythmic authority—honoring faith, individuality, and resilience.',
      },
      {
        id: 'ty_remember_worth_3',
        poetId: 'ty_poet',
        poseId: 'ty_white_blazer',
        stanzaLabel: 'Part I · Dare To Be Bold (III)',
        lines: [
          'Learning from your mistakes is key.',
          'Trust yourself and your instincts',
          'Dare to be bold and stand out',
          'Fail, because in life you will. Fail but Fail fast.',
          "Let's not be afraid of whatever the fear.",
        ],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection:
          'Crisp, motivational fire—punching "Fail but Fail fast" with fearless conviction.',
      },
      {
        id: 'ty_remember_worth_4',
        poetId: 'ty_poet',
        poseId: 'ty_maroon_corset',
        stanzaLabel: 'Part I · Melanin Royalty (IV)',
        lines: [
          "Embrace yourself Melanin QUEEN'S",
          'The darker the berry the sweeter the juice',
          'Beautiful mohagany',
          'Sexy Sandy Beige',
          'Bronze beauty',
          'Chestnut glossy flaunt it',
          'Sexcii Chocolate',
          'That smooth Coffee',
          'Much more.',
        ],
        emotion: 'amused',
        gesture: 'hands_on_hips',
        voiceDirection:
          'Radiant, proud, celebratory spoken-word cadence lifting the entire room with unapologetic warmth and swagger.',
      },
      {
        id: 'ty_remember_worth_5',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Part I · Kings & Queens (V)',
        lines: [
          "Not forgetting about our King's.",
          'Remember who you were................',
          'We are still Kings and Queens.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection:
          'Regal, resonant pause on "Remember who you were" before declaring "We are still Kings and Queens." with crowning pride.',
        crowdCue: 'Full-room rhythmic snaps erupt · "Yes, Ty! Kings and Queens!"',
      },
      {
        id: 'ty_remember_worth_6',
        poetId: 'ty_poet',
        poseId: 'ty_white_blazer',
        stanzaLabel: 'Part II · Companion Section — Learned Sequels (I)',
        lines: [
          'Temporary people are what make for learned sequels',
          'Just because they’re there doesn’t mean they’re your equal',
          'The bruises you left behind',
          'In me created a hiatus',
          'But you never cared',
          'While finding myself selfishly questioning The Creator',
        ],
        emotion: 'angry',
        gesture: 'leaning_in',
        voiceDirection:
          'Shifting from royal pride into razor-sharp, heartfelt truth—direct, raw, and unblinking.',
      },
      {
        id: 'ty_remember_worth_7',
        poetId: 'ty_poet',
        poseId: 'ty_maroon_corset',
        stanzaLabel: 'Part II · Companion Section — Boundaries & Love (II)',
        lines: [
          'Your boundaries had no deadlines',
          'Look at what you created',
          'I’ve always loved you but you know',
          'Life really never fair',
          'Down tried and true',
          'The love I carried for you',
        ],
        emotion: 'shocked',
        gesture: 'pointing',
        voiceDirection:
          'Passionate hurt colliding with deep loyalty—voice thick with genuine love and hard truth.',
      },
      {
        id: 'ty_remember_worth_8',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Part II · Companion Section — Sisters Forever (III)',
        lines: [
          'Sisters are never to grow apart',
          'Tied together forever in heart',
          'But instead I’m regretting we even had a start',
        ],
        emotion: 'suspicious',
        gesture: 'idle',
        voiceDirection:
          'Holding steady eye contact with the room—delivering the heartbreaking sisterhood turn with unforgettable honesty.',
        crowdCue: 'Deep, heavy stillness—then slow warm snaps · "Mmm… speak, sis."',
      },
    ],
    reactionShots: [
      {
        characterId: 'amara',
        emotion: 'confident',
        reactionLine:
          'Say that louder for the whole mansion!! Every shade, every crown—we are STILL Kings and Queens!',
        triggerAfterTurnIndex: 4,
      },
      {
        characterId: 'jayda',
        emotion: 'shocked',
        reactionLine:
          'That sisterhood verse just quieted the entire stage… temporary people really do teach the hardest sequels.',
        triggerAfterTurnIndex: 7,
      },
    ],
    closingLine: 'We are still Kings and Queens.',
    continuityNote:
      'Official verbatim creator poem "REMEMBER YOUR WORTH" plus preserved companion section assigned exclusively to Ty — The Unfiltered Truth.',
  },

  // =========================================================================
  // 3. BEHIND THE BEAUTY — Valentina & Diamond (Gen 1–2)
  // =========================================================================
  {
    id: 'poem_behind_the_beauty_valentina_diamond',
    title: 'Silk Armor & Cracked Mirrors',
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'Behind the Beauty',
    secondaryCategories: ['Hidden Pain', 'Self-Worth'],
    backdropAngle: 'backstage_entrance',
    ambienceMood: 'mary_emotional',
    subjectCharacterId: 'valentina',
    addressedCharacterId: 'diamond',
    relatedCharacterIds: ['valentina', 'diamond', 'lexi'],
    generationFocus: 1,
    minSeason: 1,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Dim the vanity bulbs… Costa Mesa’s own Mary steps into the low amber beam for every woman who wears silk like armor.',
    poetIntroLine:
      'Y’all stare at the lashes, the satin, the flashbulbs… but you never ask how heavy the crown gets after midnight.',
    turns: [
      {
        id: 'bb_t1',
        poetId: 'mary_poet',
        poseId: 'mary_gold_robe',
        stanzaLabel: 'Stanza I · Green Room Glass',
        lines: [
          'Two hours in the vanity chair… just to look untouchable,',
          'Contour hiding every bruise left by women who swore they were loyal.',
          'Back home in Costa Mesa, folks look at California sunshine and forget the riptide underneath—',
          'Same way they look at Valentina smoothing silk, or Diamond checking her angle before a single tear can breathe.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Warm, coastal Pisces spoken-word intimacy with aching pauses.',
        crowdCue: 'Quiet finger-snaps ripple across the room… · "Mmm…"',
      },
      {
        id: 'bb_t2',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza II · Past the Flashbulbs',
        lines: [
          'Pretty turns into a prison… when the world only claps if you never crack.',
          'When softening for one breath gets clipped and aired as weakness by morning.',
          'So tonight, sis—unclasp the diamonds… wash the war paint off your cheekbones.',
          'Your soul was sacred long before a spotlight ever learned how to spell your name.',
        ],
        emotion: 'shocked',
        gesture: 'leaning_in',
        voiceDirection: 'Deeply tender closing crescendo holding quiet tears in her voice.',
        crowdCue: 'Soft hush, then steady warm snaps · "Speak, sis!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'valentina',
        emotion: 'shocked',
        reactionLine: 'Don’t pan the camera on me right now… Mary just read my whole dressing room wall.',
        triggerAfterTurnIndex: 0,
      },
      {
        characterId: 'diamond',
        emotion: 'confident',
        reactionLine: 'Finally somebody said the glam takes twice the stamina nobody ever claps for.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Take off the armor before you forget the woman underneath it.',
    continuityNote: 'Honors Valentina and Diamond’s high-glam pressure without altering their rivalries or friendships.',
  },

  // =========================================================================
  // 4. THE REAL ME — Nylah "Nyny" (amara) & Devon (devonte)
  // =========================================================================
  {
    id: 'poem_the_real_me_nylah',
    title: 'More Than the Trendsetter Tag',
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'The Real Me',
    secondaryCategories: ['Strength', 'Motherhood'],
    backdropAngle: 'warm_lounge',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'amara',
    addressedCharacterId: 'devonte',
    relatedCharacterIds: ['amara', 'devonte'],
    generationFocus: 1,
    minSeason: 1,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Amber spotlight warms up—Compton’s own Ty steps to the brass mic with an unbothered Aquarius word for Nylah “Nyny.”',
    poetIntroLine:
      'They copy your silhouette, quote your walk… and still try to fold a whole woman into a wardrobe tag. Let’s clear the air.',
    turns: [
      {
        id: 'rm_t1',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Stanza I · First Impression vs Spine',
        lines: [
          'Where I’m from in Compton, you read posture before you ever read a price tag—',
          'So I clocked Nylah Day One: steel behind the shades, never shook by a loud brag.',
          'Amiyah watches how her mama commands space without begging for volume;',
          'Tyler watches Devon stand ten toes steady beside a storm—never trying to dim her shine.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Smooth, unbothered Compton Aquarius female spoken-word cadence with crisp internal rhyme.',
        crowdCue: 'Rhythmic finger-snaps on the beat… · "Talk to ’em, Ty!"',
      },
      {
        id: 'rm_t2',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Stanza II · Unedited',
        lines: [
          'Trends expire by Tuesday… clout fades the second the Wi-Fi drops.',
          'What stays is real womanhood—guarding your babies, checking a lie at the door, standing tall when the room goes cold.',
          'Call her Nyny when it’s family… call her Nylah when the contract hits the glass—',
          'Either way, stop mistaking polish for soft.',
        ],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection: 'Calm authority with a resonant punch on the final line.',
        crowdCue: 'Deep crowd murmurs and loud snaps · "Mmm! Facts, sis."',
      },
    ],
    reactionShots: [
      {
        characterId: 'amara',
        emotion: 'confident',
        reactionLine: 'Word for word. Put that on the season highlight reel and leave it untouched.',
        triggerAfterTurnIndex: 1,
      },
      {
        characterId: 'devonte',
        emotion: 'amused',
        reactionLine: 'Ty didn’t miss a single syllable about my wife or our kids.',
        triggerAfterTurnIndex: 0,
      },
    ],
    closingLine: 'Stop mistaking polish for soft.',
    continuityNote: 'Aligned with Family 1 canonical names: Nylah ("Nyny"), husband Devon, daughter Amiyah, son Tyler.',
  },

  // =========================================================================
  // 5. BROKEN TRUST — Jayda & Nyx (Two-Woman Call-and-Response)
  // =========================================================================
  {
    id: 'poem_broken_trust_jayda_nyx',
    title: 'Fine Print at the Foyer Table',
    poetId: 'both',
    performanceFormat: 'two_perspectives',
    category: 'Broken Trust',
    secondaryCategories: ['Accountability', 'Emotional Conflict'],
    backdropAngle: 'purple_confrontation',
    ambienceMood: 'duet_legacy',
    subjectCharacterId: 'jayda',
    addressedCharacterId: 'nyx',
    relatedCharacterIds: ['jayda', 'nyx', 'carmen'],
    generationFocus: 1,
    minSeason: 2,
    triggerType: 'betrayal',
    hostAnnouncement:
      'Dual spotlights ignite—Compton cool meets Costa Mesa heart. Ty and Mary take the mic together for Two Perspectives on Broken Trust.',
    poetIntroLine:
      'Two founders at the same table, one handshake turned sideways… tonight you hear both the blade and the bruise.',
    turns: [
      {
        id: 'bt_t1',
        poetId: 'ty_poet',
        poseId: 'ty_white_blazer',
        stanzaLabel: 'Ty · The Street Ledger',
        lines: [
          'You swore we ate off the same blueprint—then slid clauses past midnight,',
          'Shook Jayda’s hand under chandeliers, then moved funny out of sight.',
          'Back on Rosecrans we call a spade a spade, never wrap a snake in ribbon—',
          'You only call it “just business” when your own back isn’t the one bleeding.',
        ],
        emotion: 'angry',
        gesture: 'pointing',
        voiceDirection: 'Cool-headed, sharp Compton Aquarius indictment—smooth, unshaken, razor clear.',
        crowdCue: 'Sharp snaps across the dark lounge · "Ooh… speak on it!"',
      },
      {
        id: 'bt_t2',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Mary · The Quiet Fracture',
        lines: [
          'And yet… nobody cries over the money first.',
          'You cry because your intuition whispered “watch her”—and your loyal heart told your gut to hush.',
          'You replay every kitchen laugh in the dark like headlights down the 55 at two a.m.,',
          'Looking for the exact mile marker where sisterhood turned into fine print.',
        ],
        emotion: 'suspicious',
        gesture: 'idle',
        voiceDirection: 'Aching, lyrical Costa Mesa Pisces empathy softening the room after Ty’s steel.',
        crowdCue: 'Hushed murmurs · "Mmm… felt that in my chest."',
      },
      {
        id: 'bt_t3',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Ty · Call Back',
        lines: [
          'Look—Nyx guards a throne carved out of caution; Jayda guards a word carved out of stone.',
          'I respect a woman protecting her empire… I just don’t respect a mask at the table.',
          'If we’re rivals, say it with your chest—don’t pour my wine with a crooked wrist.',
        ],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection: 'Steady, rhythmic call-and-response snap with calm authority.',
        crowdCue: 'Fast double-snaps in the front row · "Tell the truth, sis!"',
      },
      {
        id: 'bt_t4',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Mary · The Closing Tide',
        lines: [
          'Because broken trust doesn’t just split a contract—',
          'It turns two builders into ghosts sharing the same hallway…',
          'And once the water turns bitter, even an apology needs proof before you drink again.',
        ],
        emotion: 'shocked',
        gesture: 'leaning_in',
        voiceDirection: 'Hushed, unforgettable lyrical landing.',
        crowdCue: 'Long, respectful silence—then rolling finger-snaps · "Mmm…"',
      },
    ],
    reactionShots: [
      {
        characterId: 'nyx',
        emotion: 'confident',
        reactionLine: 'Survival at this level isn’t pretty… even when Ty and Mary both hit the nerve.',
        triggerAfterTurnIndex: 0,
      },
      {
        characterId: 'jayda',
        emotion: 'angry',
        reactionLine: 'Ty put the street truth in four bars—and Mary just named why it still aches.',
        triggerAfterTurnIndex: 3,
      },
    ],
    closingLine: 'Once a handshake fractures, even truth needs witnesses.',
    continuityNote: 'Highlights recurring Season 1–3 tension between Jayda and Nyx without rewriting episode branches.',
  },

  // =========================================================================
  // 6. FAKE FRIENDS — Tatiana & Roxie (Roxanne)
  // =========================================================================
  {
    id: 'poem_fake_friends_tatiana_roxie',
    title: 'Front Row Clapping, Backstage Plotting',
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'Fake Friends',
    secondaryCategories: ['Jealousy and Envy', 'The Truth'],
    backdropAngle: 'mic_audience_pov',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'tatiana',
    addressedCharacterId: 'roxie',
    relatedCharacterIds: ['tatiana', 'roxie', 'tiana'],
    generationFocus: 1,
    minSeason: 1,
    triggerType: 'friendship_broken',
    hostAnnouncement:
      'Turn the lens behind the brass mic—Ty steps up with that Compton intuition, reading every smile that expires once the door clicks shut.',
    poetIntroLine:
      'If she only loves you when your wings are clipped… stop calling her your sister.',
    turns: [
      {
        id: 'ff_t1',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Stanza I · Group Chat Echoes',
        lines: [
          'Loudest one cheering when your champagne glass goes up,',
          'Fastest one screenshotting your stumble to pass down the hall.',
          'Calling you “sis” on Monday… testifying against your name by Thursday night—',
          'That ain’t miscommunication, baby… that’s a part-time conscience with full-time envy.',
        ],
        emotion: 'angry',
        gesture: 'clapping_back',
        voiceDirection: 'Effortless cool, snapping internal rhyme, deliberate pauses on punchlines.',
        crowdCue: 'Room reacts with sharp snaps · "Ooh! Speak, sis!"',
      },
      {
        id: 'ff_t2',
        poetId: 'ty_poet',
        poseId: 'ty_maroon_corset',
        stanzaLabel: 'Stanza II · Clean Cut',
        lines: [
          'An Aquarius doesn’t beg fake energy to stay—I just close the door and keep my peace intact.',
          'Keep your circle small enough to fit inside an honest room,',
          'And let the fake friends watch your glow from the cheap seats behind the velvet rope.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Unbothered, poised female authority landing clean.',
        crowdCue: 'Steady snaps across the lounge · "Mmm… period."',
      },
    ],
    reactionShots: [
      {
        characterId: 'roxie',
        emotion: 'amused',
        reactionLine: 'Look around these couches—half the room just uncrossed their legs.',
        triggerAfterTurnIndex: 0,
      },
      {
        characterId: 'tatiana',
        emotion: 'suspicious',
        reactionLine: 'Keep names out your throat unless you’re ready for the reply, Ty.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'A crooked smile never survived a straight spotlight.',
    continuityNote: 'Captures mansion clique betrayal beats accurately.',
  },

  // =========================================================================
  // 7. FAMILY SECRETS — Carmen, Zuri & Marcus (Gen 1 Founders Covenant)
  // =========================================================================
  {
    id: 'poem_family_secrets_carmen_zuri',
    title: 'Bloodlines Behind the Velvet Rope',
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'Family Secrets',
    secondaryCategories: ['Family Loyalty', 'The Untold Story'],
    backdropAngle: 'center_stage',
    ambienceMood: 'mary_emotional',
    subjectCharacterId: 'carmen',
    addressedCharacterId: 'zuri',
    relatedCharacterIds: ['carmen', 'zuri', 'marcus', 'simone'],
    generationFocus: 1,
    minSeason: 3,
    triggerType: 'family_revelation',
    hostAnnouncement:
      'Lower the lights—Mary opens her leather journal for the cousins, the locked drawers, and the heavy deeds passed quietly down the bloodline.',
    poetIntroLine:
      'Every family hides a key beneath the floorboards… praying the children never have to unlock it.',
    turns: [
      {
        id: 'fs_t1',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza I · Locked Deeds',
        lines: [
          'Carmen holds the mansion key like she was born gripping iron,',
          'Zuri walks behind her holding every unspoken ledger page between cousins.',
          'Nobody asks Marcus why he checks every deadbolt twice before midnight—',
          'Because when legacy is under siege… even silence becomes a family secret.',
        ],
        emotion: 'suspicious',
        gesture: 'idle',
        voiceDirection: 'Hushed Pisces storyteller cadence pulling the whole audience closer.',
        crowdCue: 'Low crowd murmur… · "Mmm… listen to her."',
      },
      {
        id: 'fs_t2',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza II · What Simone Inherits',
        lines: [
          'Secrets are like coastal fog—you think they’re hiding you, until nobody can see the road ahead.',
          'Tell the truth while the ones who survived it can still sit in the same chair.',
          'Because buried things don’t stay asleep—they wait until your daughter grows tall enough to read the deed.',
        ],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection: 'Resonant, loving warning anchored in emotional honesty.',
        crowdCue: 'Warm, slow finger-snaps · "Speak, Mary."',
      },
    ],
    reactionShots: [
      {
        characterId: 'zuri',
        emotion: 'shocked',
        reactionLine: 'Me and Carmen carried weight nobody outside this bloodline could ever fathom.',
        triggerAfterTurnIndex: 0,
      },
      {
        characterId: 'carmen',
        emotion: 'confident',
        reactionLine: 'Simone deserves the clean truth—not whispers coming out of somebody else’s mouth.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Truth told in love heals what secrecy only delays.',
    continuityNote: 'Canonically ties Carmen, cousin Zuri, husband Marcus, and daughter Simone.',
  },

  // =========================================================================
  // 8. MOTHERHOOD — Ty & Mary Two-Woman Duet for the 8 Mansion Mothers
  // =========================================================================
  {
    id: 'poem_motherhood_mansion_mothers_duet',
    title: 'Crowns Built Before Dawn',
    poetId: 'both',
    performanceFormat: 'ty_mary_duet',
    category: 'Motherhood',
    secondaryCategories: ['Sacrifice', 'Strength'],
    backdropAngle: 'warm_lounge',
    ambienceMood: 'duet_legacy',
    subjectCharacterId: 'amara',
    relatedCharacterIds: ['amara', 'zena', 'saige', 'nyx', 'maya', 'raquel', 'priya', 'jayda', 'carmen'],
    generationFocus: 4,
    minSeason: 1,
    triggerType: 'reunion_finale',
    hostAnnouncement:
      'Both women step into the gold glow—Ty and Mary unite in spoken-word duet for every mother holding down an empire beyond the cameras.',
    poetIntroLine:
      'Before the studio lights ever clicked on, these women were braiding hair, packing lunches, and praying over sleeping rooms.',
    turns: [
      {
        id: 'mom_t1',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Mary · Before the Dawn',
        lines: [
          'Before the heels touch marble… before the world demands a show,',
          'Nylah fixes Amiyah’s collar and checks Tyler’s laces by the stairs.',
          'Zena braids stillness into Zayla’s hair while Chanel smooths Maya and Kai’s collars clean,',
          'And Racquel makes sure little Racquel knows her crown was born inside her laugh.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Luminous, tender Pisces warmth glowing softly over the room.',
        crowdCue: 'Gentle snaps and warm sighs · "Aw… mmm."',
      },
      {
        id: 'mom_t2',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Ty · Fierce Coverage',
        lines: [
          'Now let somebody disrespect their roof—and watch tenderness turn to lightning.',
          'Saige teaches Nova to never take a backseat; Nyx teaches Phoenix and Sky how to own the table.',
          'Priya anchors Praise in faith, Jayda shields Jada and Josh, and Carmen raises Simone to stand ten feet tall—',
          'Debate their tempers all season… just never question their coverage as mothers.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Grounded, proud Compton rhythm lifting the entire lounge.',
        crowdCue: 'Louder snaps breaking out · "Say that, Ty! Speak, sis!"',
      },
      {
        id: 'mom_t3',
        poetId: 'mary_poet',
        poseId: 'mary_gold_robe',
        stanzaLabel: 'Mary · The Quiet Tide',
        lines: [
          'They carry ocean-deep exhaustion behind a camera-ready smile,',
          'Wiping their own eyes in the car before walking back inside so their babies only see steady ground.',
        ],
        emotion: 'shocked',
        gesture: 'leaning_in',
        voiceDirection: 'Intimate, heartfelt bridge.',
        crowdCue: 'Soft, reverent murmurs · "Mmm…"',
      },
      {
        id: 'mom_t4',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Ty · The Crown',
        lines: [
          'Real womanhood ain’t loud for clout—it’s showing up at six a.m. after surviving chaos at midnight.',
          'So raise a hand for the mothers of Badgirls Mansion…',
          'Every empire under this chandelier was rocked in a mother’s arms first.',
        ],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection: 'Warm, victorious female spoken-word finish.',
        crowdCue: 'Full-room snaps and cheers · "Yes, sis!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'maya',
        emotion: 'confident',
        reactionLine: 'Maya and Kai watching their mom stand tall makes every sleepless night worth it.',
        triggerAfterTurnIndex: 0,
      },
      {
        characterId: 'saige',
        emotion: 'amused',
        reactionLine: 'Look at me tearing up on TV—don’t play with my baby Nova’s name like that.',
        triggerAfterTurnIndex: 3,
      },
    ],
    closingLine: 'Every empire in this house was rocked in a mother’s arms first.',
    continuityNote: 'Canonically names all verified Mothers & Kids across the 8 families without plot holes.',
  },

  // =========================================================================
  // 9. FATHERHOOD — Loyal Husbands & Fathers Anchoring the 8 Families
  // =========================================================================
  {
    id: 'poem_fatherhood_steady_men',
    title: 'Men Who Never Needed Applause',
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'Fatherhood',
    secondaryCategories: ['Loyalty', 'Family Loyalty'],
    backdropAngle: 'warm_lounge',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'devonte',
    relatedCharacterIds: ['devonte', 'mateo', 'jaden', 'axel', 'raven', 'romeo', 'marcus'],
    generationFocus: 4,
    minSeason: 1,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Give the steady men in the front row their flowers—Ty steps up to the brass mic with Compton respect for the husbands and fathers holding down home.',
    poetIntroLine:
      'Reality TV loves loud chaos. Tonight, let’s honor the rare men who build quiet peace.',
    turns: [
      {
        id: 'dad_t1',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Stanza I · Grounded Roots',
        lines: [
          'Coming up in Compton, you learn quick the difference between a loud talker and a protector.',
          'Devon never chased a camera just to prove he ran his home;',
          'Mateo brings Zena and Zayla morning warmth before the noise wakes up;',
          'Jaden backs Nova’s fearless streak while Axel stands like stone beside Nyx, Phoenix, and Sky.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Warm, grounded female spoken-word cadence with genuine respect.',
        crowdCue: 'Respectful finger-snaps · "Give ’em their flowers, Ty."',
      },
      {
        id: 'dad_t2',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Stanza II · Ten Toes Home',
        lines: [
          'Raven scans every room so Chanel, Maya, and Kai walk free of ambush,',
          'Romeo protects Racquel’s peace… and Marcus stood behind Carmen long before the deed was signed.',
          'A father’s strength isn’t how loud he threatens a table—',
          'It’s how safely his family sleeps under his watch.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Clear, soulful closing authority on the mic.',
        crowdCue: 'Steady snaps across the room · "Mmm… real talk."',
      },
    ],
    reactionShots: [
      {
        characterId: 'axel',
        emotion: 'confident',
        reactionLine: 'Family first, cameras second. Always been the code.',
        triggerAfterTurnIndex: 0,
      },
      {
        characterId: 'mateo',
        emotion: 'amused',
        reactionLine: 'Finally somebody gave the dads a verse instead of a mugshot.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'How safe your house sleeps is the realest scorecard.',
    continuityNote: 'Canonically aligns all verified husbands/fathers: Devon, Mateo, Jaden, Axel, Raven, Romeo, Marcus.',
  },

  // =========================================================================
  // 10. CHILDHOOD WOUNDS — Keisha & Imani
  // =========================================================================
  {
    id: 'poem_childhood_wounds_keisha_imani',
    title: 'Two Halves of the Same Hallway',
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'Childhood Wounds',
    secondaryCategories: ['Sisterhood', 'Forgiveness'],
    backdropAngle: 'blue_spotlight',
    ambienceMood: 'mary_emotional',
    subjectCharacterId: 'keisha',
    addressedCharacterId: 'audition_imani',
    relatedCharacterIds: ['keisha', 'audition_imani'],
    generationFocus: 1,
    minSeason: 2,
    triggerType: 'family_revelation',
    hostAnnouncement:
      'Indigo beam drops low—Mary leans into the mic for the twin reflection nobody saw before audition day.',
    poetIntroLine:
      'Sometimes the loudest armor in an adult house belongs to a little girl who swore nobody would compare her again.',
    turns: [
      {
        id: 'cw_t1',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza I · Split Mirrors',
        lines: [
          'Growing up split down the middle—shared birthdays, shared halls, shared shadows,',
          'Learning way too young how fast praise for your twin can sound like erasure to you.',
          'Keisha laced up toughness past her ankles so nobody could catch her flinch,',
          'While Imani carried questions nobody answered… until both sisters hit the same stage.',
        ],
        emotion: 'suspicious',
        gesture: 'idle',
        voiceDirection: 'Intimate, tear-edged Pisces confessional rhythm.',
        crowdCue: 'Quiet, heavy stillness… · "Ooh, Mary…"',
      },
      {
        id: 'cw_t2',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza II · Still Blood',
        lines: [
          'A Pisces knows what it is to feel a wave before it breaks—',
          'And the little girls inside you both never wanted a crown over the other.',
          'They just wanted to be held, and seen… without fighting over one mirror.',
        ],
        emotion: 'shocked',
        gesture: 'leaning_in',
        voiceDirection: 'Soft, healing cadence leaving space for breath.',
        crowdCue: 'Soft finger-snaps · "Mmm… heal that, sis."',
      },
    ],
    reactionShots: [
      {
        characterId: 'keisha',
        emotion: 'shocked',
        reactionLine: 'Mary… how did you know what me and my twin never even said on mic?',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Two separate crowns never require breaking the same bloodline.',
    continuityNote: 'Honors Keisha and twin sister Imani’s twin dynamic cleanly.',
  },

  // =========================================================================
  // 11. LOVE AND BETRAYAL — Darius, Roxy & Kory (Two-Woman Call-and-Response)
  // =========================================================================
  {
    id: 'poem_love_and_betrayal_darius_kory',
    title: 'Champagne Toasts Over Alibis',
    poetId: 'both',
    performanceFormat: 'two_perspectives',
    category: 'Love and Betrayal',
    secondaryCategories: ['Lost Love', 'Accountability'],
    backdropAngle: 'purple_confrontation',
    ambienceMood: 'duet_legacy',
    subjectCharacterId: 'kory',
    addressedCharacterId: 'darius',
    relatedCharacterIds: ['kory', 'darius', 'roxy'],
    generationFocus: 2,
    minSeason: 8,
    triggerType: 'betrayal',
    hostAnnouncement:
      'Crimson meets midnight blue—Ty and Mary step up side by side to unpack romance, receipts, and protecting your peace.',
    poetIntroLine:
      'He wanted loyalty without honesty. She gave grace… until the receipts hit the light.',
    turns: [
      {
        id: 'lb_t1',
        poetId: 'ty_poet',
        poseId: 'ty_maroon_corset',
        stanzaLabel: 'Ty · The Receipt Drop',
        lines: [
          'Whispering forever between camera takes… texting backdoors before the wrap truck rolled.',
          'Thought charm could outrun time stamps when the whole house watched your shadow fold.',
          'Don’t dress dishonesty up in velvet and call it confusion—',
          'Real love is plain and steady; only games need an illusion.',
        ],
        emotion: 'angry',
        gesture: 'clapping_back',
        voiceDirection: 'Crisp Compton Aquarius spoken-word flow, rhythmic and sharp.',
        crowdCue: 'Sharp snaps across the couches · "Read him, Ty!"',
      },
      {
        id: 'lb_t2',
        poetId: 'mary_poet',
        poseId: 'mary_black_leather',
        stanzaLabel: 'Mary · Midnight Down the 55',
        lines: [
          'And what aches most isn’t even who else got your midnight,',
          'It’s driving home with the windows cracked, ocean air stinging your cheeks,',
          'Remembering every night you defended his name… when your own intuition already knew.',
        ],
        emotion: 'shocked',
        gesture: 'idle',
        voiceDirection: 'Raw, lyrical Costa Mesa heartbreak—slow, resonant, fearless.',
        crowdCue: 'Collective hush · "Mmm… felt every word."',
      },
      {
        id: 'lb_t3',
        poetId: 'ty_poet',
        poseId: 'ty_white_blazer',
        stanzaLabel: 'Ty · Unbothered Exit',
        lines: [
          'So pack his excuses right back in his pocket, sis—no sequel, no debate.',
          'When somebody shows you their ceiling, stop knocking on a locked gate.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Cool, liberating Aquarius clarity.',
        crowdCue: 'Crisp snaps · "Speak, sis!"',
      },
      {
        id: 'lb_t4',
        poetId: 'mary_poet',
        poseId: 'mary_black_leather',
        stanzaLabel: 'Mary · Protecting Peace',
        lines: [
          'Healing doesn’t start when he finally says he’s sorry…',
          'It starts the quiet morning you stop translating his lies and choose your own peace.',
        ],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection: 'Steely, radiant resolve closing out the duet.',
        crowdCue: 'Warm wave of finger-snaps · "Yes, Mary!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'darius',
        emotion: 'shocked',
        reactionLine: 'Alright… both poets just aired out the whole penthouse.',
        triggerAfterTurnIndex: 0,
      },
      {
        characterId: 'kory',
        emotion: 'confident',
        reactionLine: 'Stop translating lies and choose peace. Frame that line and hang it in the suite.',
        triggerAfterTurnIndex: 3,
      },
    ],
    closingLine: 'Real love never requires hidden passwords.',
    continuityNote: 'Gen 2 Season 8+ storyline alignment with Darius, Kory, and Roxy.',
  },

  // =========================================================================
  // 12. SURVIVAL — Nyx & Phoenix (Powerhouse Family)
  // =========================================================================
  {
    id: 'poem_survival_nyx_phoenix',
    title: 'Built From Winters Nobody Clapped For',
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'Survival',
    secondaryCategories: ['Strength', 'Family Loyalty'],
    backdropAngle: 'center_stage',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'nyx',
    addressedCharacterId: 'phoenix',
    relatedCharacterIds: ['nyx', 'axel', 'phoenix'],
    generationFocus: 2,
    minSeason: 1,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Powerhouse spotlight—Ty steps into the warm beam to honor Nyx and Phoenix for outlasting every storm built to break them.',
    poetIntroLine:
      'You don’t learn how to read a room this sharp from easy summers.',
    turns: [
      {
        id: 'surv_t1',
        poetId: 'ty_poet',
        poseId: 'ty_white_blazer',
        stanzaLabel: 'Stanza I · Outlasting the Freeze',
        lines: [
          'Concrete raises flowers nobody bothered to water—that’s Compton gospel, and I see it in Nyx.',
          'Walked through boardrooms built to starve her out… left owning the table and the chairs.',
          'Handed that spine straight to Phoenix—no shrinking for polite company—',
          'And raised Sky sharp enough to hear a trap before the floorboard even creaks.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Poised, rhythmic Compton spoken-word tribute.',
        crowdCue: 'Steady snaps · "Mmm… talk about it, Ty."',
      },
      {
        id: 'surv_t2',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Stanza II · Still Standing',
        lines: [
          'They sat back waiting for the Powerhouse name to fold under heat—',
          'Instead, we watched survival turn into dynasty.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Smooth, authoritative mic finish.',
        crowdCue: 'Warm snaps and nods · "Dynasty!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'phoenix',
        emotion: 'confident',
        reactionLine: 'My mom taught me—never blink first when the room gets cold.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Survival isn’t luck—it’s posture under fire.',
    continuityNote: 'Family 4 canonical members: Nyx, Axel, Phoenix, Sky.',
  },

  // =========================================================================
  // 13. STREET LIFE — Saige & Chanel (Bronzeville Mentorship)
  // =========================================================================
  {
    id: 'poem_street_life_saige_chanel',
    title: 'Concrete Grammar to Marble Floors',
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'Street Life',
    secondaryCategories: ['Growth and Transformation', 'Loyalty'],
    backdropAngle: 'purple_confrontation',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'saige',
    addressedCharacterId: 'chanel',
    relatedCharacterIds: ['saige', 'jaden', 'chanel'],
    generationFocus: 2,
    minSeason: 8,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'From the block to the marble foyer—Compton’s own Ty delivers “Concrete Grammar to Marble Floors” for Saige and Chanel.',
    poetIntroLine:
      'Everybody loves borrowing street flavor for a clip… until real street code asks you to stand on your word.',
    turns: [
      {
        id: 'sl_t1',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Stanza I · Earned Stripes',
        lines: [
          'From Compton palms to Bronzeville concrete, the code translates the same:',
          'Watch hands, watch tone, never trade your name for shiny clout that melts in the rain.',
          'Saige never watered down where she walked from to make fragile rooms feel safe—',
          'She saw Chanel’s hunger on the block and handed her keys, not a lecture.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Soulful, grounded female street-poet cadence with tight internal rhyme.',
        crowdCue: 'Rhythmic snaps · "Speak, sis! Real code."',
      },
      {
        id: 'sl_t2',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Stanza II · Marble Proof',
        lines: [
          'Now watch Chanel turn street instinct into executive ink,',
          'While Saige and Jaden raise Nova to walk tall in every zip code—',
          'Never ashamed of her roots, never small in a ballroom.',
        ],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection: 'Proud, unbothered upward finish.',
        crowdCue: 'Loud snaps across the lounge · "Mmm… respect."',
      },
    ],
    reactionShots: [
      {
        characterId: 'chanel',
        emotion: 'confident',
        reactionLine: 'Saige put me on when doors were bolted. Respect forever.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Real street code doesn’t fold when the zip code changes.',
    continuityNote: 'Honors Saige’s canon Bronzeville mentorship of Gen 2 Chanel, plus Jaden & Nova.',
  },

  // =========================================================================
  // 14. FAITH AND REDEMPTION — Priya & Camille
  // =========================================================================
  {
    id: 'poem_faith_and_redemption_priya_camille',
    title: 'Grace That Outlived the Wreckage',
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'Faith and Redemption',
    secondaryCategories: ['Second Chances', 'Forgiveness'],
    backdropAngle: 'daytime_soundcheck',
    ambienceMood: 'mary_emotional',
    subjectCharacterId: 'priya',
    addressedCharacterId: 'camille',
    relatedCharacterIds: ['priya', 'camille', 'zena'],
    generationFocus: 2,
    minSeason: 8,
    triggerType: 'comeback_redemption',
    hostAnnouncement:
      'Soft daylight slips through the velvet drapes—Mary offers a quiet Costa Mesa meditation on grace, prayer, and rising clean.',
    poetIntroLine:
      'Anybody can clap when your sky is clear. Grace finds you in the wreckage… and still calls you worthy.',
    turns: [
      {
        id: 'fr_t1',
        poetId: 'mary_poet',
        poseId: 'mary_gold_robe',
        stanzaLabel: 'Stanza I · Early Morning Prayer',
        lines: [
          'Before the tea cools in the cup, Priya whispers a blessing over Praise’s name,',
          'Holding faith like a lighthouse when fog rolls heavy over gossip and panic.',
          'And Camille knows how brutal it feels to stumble in front of a million eyes—',
          'Only to find mercy waiting louder than the shame.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Warm, restorative Pisces gentleness with unhurried pauses.',
        crowdCue: 'Quiet murmurs… · "Mmm… amen, sis."',
      },
      {
        id: 'fr_t2',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza II · Clean Slate',
        lines: [
          'Even the tide pulls back before it comes home stronger.',
          'Your worst chapter is not your final address—',
          'Stand back up, sis… even cracked clay still carries living water.',
        ],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection: 'Luminous, calming closing breath.',
        crowdCue: 'Slow, soulful snaps · "Speak, Mary."',
      },
    ],
    reactionShots: [
      {
        characterId: 'priya',
        emotion: 'confident',
        reactionLine: 'Amen to every word. Grace carried me through every hard season.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Your worst chapter is never your final address.',
    continuityNote: 'Canonically ties Priya (husband Peter, daughter Praise) and Camille.',
  },

  // =========================================================================
  // 15. JEALOUSY AND ENVY — Diamond & Tiana
  // =========================================================================
  {
    id: 'poem_jealousy_and_envy_diamond_tiana',
    title: 'Counting Somebody Else’s Spotlight',
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'Jealousy and Envy',
    secondaryCategories: ['Fake Friends', 'The Villain'],
    backdropAngle: 'purple_confrontation',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'tiana',
    addressedCharacterId: 'diamond',
    relatedCharacterIds: ['tiana', 'diamond', 'valentina'],
    generationFocus: 2,
    minSeason: 8,
    triggerType: 'friendship_broken',
    hostAnnouncement:
      'Violet spotlight locks in—Ty cuts straight through quiet envy before it disguises itself as “concern.”',
    poetIntroLine:
      'Envy never announces itself loud… it whispers “must be nice” while measuring your shine.',
    turns: [
      {
        id: 'je_t1',
        poetId: 'ty_poet',
        poseId: 'ty_white_blazer',
        stanzaLabel: 'Stanza I · Side-Eye Ledger',
        lines: [
          'You weren’t mad she broke a house rule—you were mad the lens lingered two beats longer on her face.',
          'Tiana felt the chill down the hallway; Diamond clocked every stiff smile across the bar.',
          'Nothing ages a woman faster than staring into someone else’s plate while hers goes cold.',
        ],
        emotion: 'suspicious',
        gesture: 'pointing',
        voiceDirection: 'Unbothered Aquarius wit, smooth rhythmic cadence.',
        crowdCue: 'Knowing laughs and snaps · "Ooh… clocked it!"',
      },
      {
        id: 'je_t2',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Stanza II · Run Your Own Lane',
        lines: [
          'Her glow didn’t steal your wattage—check your own wiring, sis.',
          'Jealousy is just ambition too scared to put in clean work.',
        ],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection: 'Crisp, calm verdict landing right on the beat.',
        crowdCue: 'Loud snaps · "Say that twice, Ty!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'tiana',
        emotion: 'amused',
        reactionLine: '“Ambition too scared to put in clean work”—oooh, write that down twice!',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Check your own wattage before blaming the stage lights.',
    continuityNote: 'Gen 2 high-stakes spotlight tension between Tiana and Diamond.',
  },

  // =========================================================================
  // 16. THE VILLAIN — Ty's "The Final Word" on Reality Editing
  // =========================================================================
  {
    id: 'poem_the_villain_final_word',
    title: 'Who Wrote the Villain’s Script?',
    poetId: 'ty_poet',
    performanceFormat: 'final_word',
    category: 'The Villain',
    secondaryCategories: ['The Truth', 'Accountability'],
    backdropAngle: 'center_stage',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'lexi',
    relatedCharacterIds: ['lexi', 'tatiana', 'roxie', 'monique'],
    generationFocus: 2,
    minSeason: 8,
    triggerType: 'reunion_finale',
    hostAnnouncement:
      'Hold the applause—Ty steps into center light for The Final Word, speaking up for every woman the edit painted dark.',
    poetIntroLine:
      'Every season needs a scapegoat so the quiet manipulators look angelic. Let’s audit the cast list.',
    turns: [
      {
        id: 'vil_t1',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'The Final Word · Stanza I',
        lines: [
          'Half the time the “villain” was simply the one woman brave enough to answer out loud',
          'To what twenty sweet smiles whispered behind closed doors.',
          'Sure—own every spark you threw when your temper lit the drapes…',
          'Just don’t let cowards hide their matches in your pocket when the reunion tapes.',
        ],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection: 'Commanding, smooth female spoken-word sermon with crisp internal rhyme.',
        crowdCue: 'Room erupts in snaps · "Mmm! Speak on it, Ty!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'lexi',
        emotion: 'amused',
        reactionLine: 'Somebody finally said half y’all threw rocks and hid your hands!',
        triggerAfterTurnIndex: 0,
      },
    ],
    closingLine: 'Own your spark—and return everybody else’s matches.',
    continuityNote: 'Reunion closer format: final_word featuring Ty.',
  },

  // =========================================================================
  // 17. THE MISUNDERSTOOD — Phoenix & Monae
  // =========================================================================
  {
    id: 'poem_the_misunderstood_phoenix_monae',
    title: 'Quiet Face, Thunder Inside',
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'The Misunderstood',
    secondaryCategories: ['Emotional Conflict', 'Self-Worth'],
    backdropAngle: 'blue_spotlight',
    ambienceMood: 'mary_emotional',
    subjectCharacterId: 'phoenix',
    addressedCharacterId: 'monae',
    relatedCharacterIds: ['phoenix', 'monae', 'nyx'],
    generationFocus: 2,
    minSeason: 10,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Quiet down—Mary steps into the blue spotlight for every woman mislabeled cold just for guarding her breath.',
    poetIntroLine:
      'People mistake stillness for arrogance when they’ve never heard how loud survival sounds inside an overthinking mind.',
    turns: [
      {
        id: 'mis_t1',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza I · Misread Silence',
        lines: [
          'Phoenix sits straight-backed while ten loud voices misread her calm as cold;',
          'Monae laughs half a beat late so nobody catches how deep the last slight cut.',
          'Like the Pacific at dusk—glassy on the surface, carrying whole currents underneath.',
          'When you’ve been misquoted twice before noon… distance isn’t cruelty, it’s self-preservation.',
        ],
        emotion: 'suspicious',
        gesture: 'idle',
        voiceDirection: 'Gentle, deeply intuitive March-19 Pisces empathy.',
        crowdCue: 'Quiet murmurs and soft snaps · "Mmm… I felt that."',
      },
      {
        id: 'mis_t2',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza II · Seen Clearly',
        lines: [
          'You don’t have to turn yourself inside out to prove you have a heart.',
          'The right people sit still long enough to hear your tenderness without translation.',
        ],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection: 'Warm reassurance closing out softly.',
        crowdCue: 'Tender snaps · "Thank you, sis."',
      },
    ],
    reactionShots: [
      {
        characterId: 'monae',
        emotion: 'shocked',
        reactionLine: 'Thank you, Mary. Being quiet in a loud house gets twisted every single week.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Distance built for safety is not cruelty.',
    continuityNote: 'Canonically aligns Phoenix and Monae.',
  },

  // =========================================================================
  // 18. THE COMEBACK — Brielle & Zora
  // =========================================================================
  {
    id: 'poem_the_comeback_brielle_zora',
    title: 'Back Through the Same Front Doors',
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'The Comeback',
    secondaryCategories: ['Strength', 'Second Chances'],
    backdropAngle: 'center_stage',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'brielle',
    addressedCharacterId: 'zora',
    relatedCharacterIds: ['brielle', 'zora', 'roxy'],
    generationFocus: 2,
    minSeason: 8,
    triggerType: 'comeback_redemption',
    hostAnnouncement:
      'Heels echoing on marble—Ty welcomes back every woman they wrote off too soon with “Back Through the Same Front Doors.”',
    poetIntroLine:
      'They threw a farewell party before checking if you still held the spare key.',
    turns: [
      {
        id: 'cb_t1',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Stanza I · Counting Them Out',
        lines: [
          '“Pack your bags,” they cheered—“Brielle’s era is finished, Zora’s mic is unplugged.”',
          'Yet every time tension hits the foyer, they’re still quoting how you handled the smoke.',
          'Where I’m from, a setback ain’t a funeral—it’s intermission while you tailor a sharper fit.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Effortless Compton poise with victorious spoken-word bounce.',
        crowdCue: 'Upbeat finger-snaps · "Ooh! Talk to ’em, Ty!"',
      },
      {
        id: 'cb_t2',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Stanza II · Return Energy',
        lines: [
          'Don’t whisper when you step back in—let your heels announce you from the gate.',
          'You didn’t survive the storm just to shrink in the doorway.',
        ],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection: 'Punchy, crowd-rousing female slam finish.',
        crowdCue: 'Loud snaps and cheers · "Speak, sis!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'zora',
        emotion: 'confident',
        reactionLine: 'Intermission is officially over.',
        triggerAfterTurnIndex: 0,
      },
      {
        characterId: 'brielle',
        emotion: 'amused',
        reactionLine: 'Let them hear the heels from the gate! Ty never misses.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'A setback is just intermission before a cleaner entrance.',
    continuityNote: 'Celebrates Brielle & Zora return energy.',
  },

  // =========================================================================
  // 19. THE TRUTH — Tyshea (monique) & Ty Reunion Confrontation
  // =========================================================================
  {
    id: 'poem_the_truth_reunion_check',
    title: 'Purple Lights Don’t Lie',
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'The Truth',
    secondaryCategories: ['Accountability', 'The Untold Story'],
    backdropAngle: 'purple_confrontation',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'monique',
    relatedCharacterIds: ['monique', 'carmen', 'jayda', 'amara'],
    generationFocus: 1,
    minSeason: 1,
    triggerType: 'reunion_finale',
    hostAnnouncement:
      'Every camera locks on the reunion couches—Ty steps forward with calm Compton authority for “Purple Lights Don’t Lie.”',
    poetIntroLine:
      'All season long y’all hid behind edit excuses and fake mansion clout. No clipboards on this stage—just truth.',
    turns: [
      {
        id: 'tr_t1',
        poetId: 'ty_poet',
        poseId: 'ty_maroon_corset',
        stanzaLabel: 'Stanza I · Strip the Excuses',
        lines: [
          'Tyshea hung that purple beam over these couches for one reason:',
          'To see who stands on what she whispered once the whole room goes dead quiet.',
          'Cameras didn’t put venom on your tongue; edits didn’t sign your name to betrayal.',
          'Fake clout buys applause for a weekend—real character holds the floor for decades.',
        ],
        emotion: 'angry',
        gesture: 'pointing',
        voiceDirection: 'Calm, devastating Compton Aquarius truth bomb with crisp breath pauses.',
        crowdCue: 'Sharp snaps in the quiet · "Mmm… preach, Ty!"',
      },
      {
        id: 'tr_t2',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Stanza II · Clean Air',
        lines: [
          'Say it plain tonight… so next season stands on solid ground.',
          'Truth stings for five minutes—a lie rots the whole house for years.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Firm, soulful closing authority.',
        crowdCue: 'Deep, steady snaps · "Word."',
      },
    ],
    reactionShots: [
      {
        characterId: 'monique',
        emotion: 'confident',
        reactionLine: 'Five minutes of truth beats five seasons of rot. Stand on it, ladies.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Truth stings for five minutes; a lie rots the house for years.',
    continuityNote: 'Canonical Executive Producer name: Tyshea (characterId monique).',
  },

  // =========================================================================
  // 20. REVENGE — Lexi & Trey (Two-Woman Call-and-Response)
  // =========================================================================
  {
    id: 'poem_revenge_lexi_trey',
    title: 'Cold Receipts & Warm Ashes',
    poetId: 'both',
    performanceFormat: 'two_perspectives',
    category: 'Revenge',
    secondaryCategories: ['Broken Trust', 'Emotional Conflict'],
    backdropAngle: 'purple_confrontation',
    ambienceMood: 'duet_legacy',
    subjectCharacterId: 'lexi',
    addressedCharacterId: 'trey',
    relatedCharacterIds: ['lexi', 'trey', 'khalil'],
    generationFocus: 2,
    minSeason: 9,
    triggerType: 'betrayal',
    hostAnnouncement:
      'Crimson meets indigo—Compton’s Ty speaks the cold balance of payback while Costa Mesa’s Mary weighs the smoke left behind.',
    poetIntroLine:
      'Everybody cheers when the boomerang hits… until they sit in the quiet room afterward.',
    turns: [
      {
        id: 'rev_t1',
        poetId: 'ty_poet',
        poseId: 'ty_white_blazer',
        stanzaLabel: 'Ty · Restoring Market Value',
        lines: [
          'They swore Lexi would swallow disrespect like lukewarm tea and smile for the brand deal,',
          'Until she waited cool as Aquarius air… and let Trey’s own ego seal his appeal.',
          'Call it petty if you weren’t the woman ambushed in broad light—',
          'Where I’m from, we just call that setting the scale back right.',
        ],
        emotion: 'amused',
        gesture: 'clapping_back',
        voiceDirection: 'Dry, smooth Compton spoken-word poise with crisp rhyme.',
        crowdCue: 'Sharp snaps and knowing laughs · "Talk to ’em, Ty!"',
      },
      {
        id: 'rev_t2',
        poetId: 'mary_poet',
        poseId: 'mary_black_leather',
        stanzaLabel: 'Mary · After the Payback Clears',
        lines: [
          'Balance feels electric… for one Friday night.',
          'Then Sunday rolls in off the coast, salt in the wind, quiet in the sheets,',
          'Asking who you had to become just to out-play someone who played dirty first.',
        ],
        emotion: 'suspicious',
        gesture: 'idle',
        voiceDirection: 'Sober, aching Pisces emotional counterbalance.',
        crowdCue: 'Quiet, thoughtful murmurs · "Mmm… hold on now."',
      },
      {
        id: 'rev_t3',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Ty · Know When to Walk',
        lines: [
          'Fair enough, sis—take your receipt, clear your name, never let a clown rewrite your story.',
          'Just don’t unpack your suitcase inside somebody else’s mess.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Grounded sister-to-sister wisdom with smooth authority.',
        crowdCue: 'Steady snaps · "Facts!"',
      },
      {
        id: 'rev_t4',
        poetId: 'mary_poet',
        poseId: 'mary_black_leather',
        stanzaLabel: 'Mary · Drop the Match',
        lines: [
          'Take your victory clean…',
          'And drop the match before the smoke starts smelling like your own peace.',
        ],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection: 'Tender, unforgettable slam closing beat.',
        crowdCue: 'Warm rolling finger-snaps · "Speak, sis!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'lexi',
        emotion: 'confident',
        reactionLine: 'Ty and Mary both got me—take the balance, then walk away before it owns you.',
        triggerAfterTurnIndex: 3,
      },
    ],
    closingLine: 'Even sweet payback leaves smoke if you hold the match too long.',
    continuityNote: 'Gen 2 Lexi & Trey accountability arc.',
  },

  // =========================================================================
  // 21. FORGIVENESS — Simone & Carmen Generational Grace
  // =========================================================================
  {
    id: 'poem_forgiveness_carmen_simone',
    title: 'Putting Down the Heavy Suitcase',
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'Forgiveness',
    secondaryCategories: ['Second Chances', 'Family Loyalty'],
    backdropAngle: 'blue_spotlight',
    ambienceMood: 'mary_emotional',
    subjectCharacterId: 'simone',
    addressedCharacterId: 'carmen',
    relatedCharacterIds: ['simone', 'carmen', 'marcus'],
    generationFocus: 4,
    minSeason: 31,
    triggerType: 'reunion_finale',
    hostAnnouncement:
      'Indigo light wraps the stage—Mary opens her heart for Carmen, Marcus, and next-gen daughter Simone.',
    poetIntroLine:
      'Forgiveness isn’t pretending the storm never hit… it’s refusing to drag yesterday’s flood into tomorrow’s home.',
    turns: [
      {
        id: 'forg_t1',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza I · Inherited Weight',
        lines: [
          'Simone grew up hearing the echoes of Season One thunder through living-room walls,',
          'Wondering if wearing her mother’s crown meant carrying every old grudge down the hall.',
          'Forgiveness doesn’t erase Carmen’s scars—or Marcus’s watchful nights—',
          'It simply sets their daughter free to step into her own tide without old storms pulling her ankles.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Gentle, deeply moving Costa Mesa Pisces maternal grace.',
        crowdCue: 'Hushed reverence… · "Mmm… beautiful."',
      },
      {
        id: 'forg_t2',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza II · Open Hands',
        lines: [
          'Set the heavy suitcase down by the front door tonight.',
          'You cannot hold your future… with fists clenched tight around old glass.',
        ],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection: 'Soft, resonant breath on the release.',
        crowdCue: 'Slow, soulful snaps · "Ooh, Mary…"',
      },
    ],
    reactionShots: [
      {
        characterId: 'simone',
        emotion: 'shocked',
        reactionLine: 'Hearing that with my parents sitting right here… thank you, Mary.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Open hands hold grace better than fists holding old glass.',
    continuityNote: 'Gen 4 storyline with Carmen, Marcus, and daughter Simone.',
  },

  // =========================================================================
  // 22. STRENGTH — Zena & Mateo (Family 2: The Creative Spirits)
  // =========================================================================
  {
    id: 'poem_strength_zena_mateo',
    title: 'Quiet Canvas, Unbendable Frame',
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'Strength',
    secondaryCategories: ['Family Loyalty', 'Motherhood'],
    backdropAngle: 'warm_lounge',
    ambienceMood: 'mary_emotional',
    subjectCharacterId: 'zena',
    addressedCharacterId: 'mateo',
    relatedCharacterIds: ['zena', 'mateo'],
    generationFocus: 1,
    minSeason: 1,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Warm gold lights—Mary honors Zena and Mateo of Family 2 for proving soft never meant breakable.',
    poetIntroLine:
      'Loud rooms always underestimate the artist… until they realize her calm is what held the whole frame together.',
    turns: [
      {
        id: 'str_t1',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza I · Soft Voice, Iron Center',
        lines: [
          'Zena listens while everybody else shouts straight past the truth,',
          'Turns tension into color, guards Zayla’s wonder from cynical noise,',
          'While Mateo anchors the family table so warmth stays louder than the studio boom.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Graceful, steady Pisces admiration.',
        crowdCue: 'Gentle snaps · "Mmm… love that."',
      },
      {
        id: 'str_t2',
        poetId: 'mary_poet',
        poseId: 'mary_gold_robe',
        stanzaLabel: 'Stanza II · Stillness Is Power',
        lines: [
          'I grew up near the Pacific, so trust me—',
          'Water looks soft right up until it carves straight through canyon stone.',
          'That’s Zena’s strength… gentle enough to heal, firm enough to move walls.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Poised, coastal closing breath.',
        crowdCue: 'Warm finger-snaps · "Speak, sis!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'zena',
        emotion: 'confident',
        reactionLine: 'Gentle doesn’t mean breakable—and Zayla knows both sides of me.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Calm water still carves through stone.',
    continuityNote: 'Family 2 canonical members: Zena, Mateo, daughter Zayla.',
  },

  // =========================================================================
  // 23. LOYALTY — Cayla & Miles (Gen 4 Independent Fellows)
  // =========================================================================
  {
    id: 'poem_loyalty_cayla_miles',
    title: 'Names Spoken the Same in Empty Rooms',
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'Loyalty',
    secondaryCategories: ['Brotherhood', 'Sisterhood'],
    backdropAngle: 'center_stage',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'cayla',
    addressedCharacterId: 'miles',
    relatedCharacterIds: ['cayla', 'miles', 'nia'],
    generationFocus: 4,
    minSeason: 31,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Next Chapter spotlight—Ty steps into the amber light to honor real loyalty in a season crowded with temporary deals.',
    poetIntroLine:
      'Loyalty ain’t clapping when your friend trends… loyalty is defending her name when she isn’t in the building.',
    turns: [
      {
        id: 'loy_t1',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Stanza I · Unbought Fellows',
        lines: [
          'Cayla and Miles walked into Season Twenty-One with zero legacy handouts to lean on—',
          'Nothing in their pockets but sharp minds, Compton-level grit, and each other’s backs.',
          'When mansion clout dangled shortcuts wrapped in betrayal, neither one even blinked.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Crisp, admiring Compton Aquarius cadence.',
        crowdCue: 'Crisp snaps · "Solid! Speak, Ty."',
      },
      {
        id: 'loy_t2',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Stanza II · Ten-Toes Test',
        lines: [
          'Ask yourself who spoke your name clean once the cameras powered down—',
          'That shortlist is the only circle worth keeping.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Grounded, effortless final cadence.',
        crowdCue: 'Deep murmurs and snaps · "Mmm… facts."',
      },
    ],
    reactionShots: [
      {
        characterId: 'miles',
        emotion: 'confident',
        reactionLine: 'Me and Cayla stood solid from day one. Wouldn’t change a play.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Real loyalty speaks your name identically in empty rooms.',
    continuityNote: 'Gen 4 Season 21–25 independent fellows Cayla & Miles.',
  },

  // =========================================================================
  // 24. SISTERHOOD — Gen 1–3 Two-Woman Reunion Duet (Carmen, Zuri, Keisha, Saige)
  // =========================================================================
  {
    id: 'poem_sisterhood_reunion_duet',
    title: 'Ten Years Later, Still Same Table',
    poetId: 'both',
    performanceFormat: 'ty_mary_duet',
    category: 'Sisterhood',
    secondaryCategories: ['Loyalty', 'Strength'],
    backdropAngle: 'center_stage',
    ambienceMood: 'duet_legacy',
    subjectCharacterId: 'carmen',
    addressedCharacterId: 'zuri',
    relatedCharacterIds: ['carmen', 'zuri', 'keisha', 'saige', 'jayda'],
    generationFocus: 1,
    minSeason: 1,
    triggerType: 'reunion_finale',
    hostAnnouncement:
      'Reunion spotlight rises—two women, two California coastlines, one truth. Ty and Mary take the brass mic together for Sisterhood.',
    poetIntroLine:
      'The world tried to package your arguments into clips… and forgot how many times you women pulled each other off the ledge.',
    turns: [
      {
        id: 'sis_t1',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Ty · Built Under Heat',
        lines: [
          'Yeah—we argued across marble, slammed suite doors, checked every flaw in HD.',
          'Yet the second an outsider came testing Carmen, Zuri, Jayda, or Saige—',
          'Watch how fast every house beef parked outside while the sisters locked arms at the gate.',
        ],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection: 'Proud, rhythmic Compton spoken-word fire lifting the reunion stage.',
        crowdCue: 'Fast, electric snaps · "Yes! Lock arms, sis!"',
      },
      {
        id: 'sis_t2',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Mary · What Cameras Missed',
        lines: [
          'The highlight reel missed the ice packs… the three a.m. kitchen confessions… the quiet prayers before hard days.',
          'Missed how Keisha and her circle proved iron sharpens iron without shattering blood.',
          'Because real women know how to hold each other’s tears when the makeup comes off.',
        ],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection: 'Deep, glowing Costa Mesa Pisces tenderness unifying the couches.',
        crowdCue: 'Warm murmurs and steady snaps · "Mmm… felt that."',
      },
      {
        id: 'sis_t3',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Ty · Call Back',
        lines: [
          'Compton taught me loyalty ain’t pretty—it’s showing up uninvited when the storm hits your sister’s roof.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Warm, grounded call-and-response punch.',
        crowdCue: 'Sharp snaps · "Speak, Ty!"',
      },
      {
        id: 'sis_t4',
        poetId: 'mary_poet',
        poseId: 'mary_gold_robe',
        stanzaLabel: 'Mary · Same Table',
        lines: [
          'And Costa Mesa taught me tides always return to shore.',
          'Sisterhood isn’t never clashing—',
          'It’s never abandoning each other when the stage lights shut off.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Radiant, emotional closing duet harmony.',
        crowdCue: 'Rolling snaps across the whole room · "Sisterhood!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'carmen',
        emotion: 'amused',
        reactionLine: 'Look at the whole couch nodding—that’s the real Badgirls Mansion legacy right there.',
        triggerAfterTurnIndex: 3,
      },
    ],
    closingLine: 'Sisterhood isn’t never clashing—it’s never abandoning when lights shut off.',
    continuityNote: 'Gen 1 Reunion flagship duet.',
  },

  // =========================================================================
  // 25. BROTHERHOOD — Khalil, Malik, Julian, Nasir, Devon (Gen 2–4)
  // =========================================================================
  {
    id: 'poem_brotherhood_iron_circle',
    title: 'Checks Paid Without Broadcasting',
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'Brotherhood',
    secondaryCategories: ['Loyalty', 'Accountability'],
    backdropAngle: 'warm_lounge',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'khalil',
    addressedCharacterId: 'malik',
    relatedCharacterIds: ['khalil', 'malik', 'julian', 'nasir', 'devon'],
    generationFocus: 3,
    minSeason: 8,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Ty steps center stage—cool, poised, and direct—putting the spotlight on brotherhood: Khalil, Malik, Julian, Nasir, and young Devon.',
    poetIntroLine:
      'Real brotherhood corrects you behind closed doors and protects you in open rooms—never flipped.',
    turns: [
      {
        id: 'bro_t1',
        poetId: 'ty_poet',
        poseId: 'ty_white_blazer',
        stanzaLabel: 'Stanza I · Private Check, Public Shield',
        lines: [
          'Khalil and Malik learned fast—ego sinks deals faster than competition ever could.',
          'Julian kept Nasir sharp when gatekeepers waved shiny chains over real ownership,',
          'And Devon steps into Generation Four knowing a real brother pulls your coat when your play looks crooked.',
          'No clout chasing, no gossip—just iron keeping iron sharp.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Smooth, crisp Compton female authority with effortless cool.',
        crowdCue: 'Respectful finger-snaps · "Law! Speak on it, Ty."',
      },
    ],
    reactionShots: [
      {
        characterId: 'khalil',
        emotion: 'confident',
        reactionLine: 'Correct in private, protect in public. That’s law.',
        triggerAfterTurnIndex: 0,
      },
      {
        characterId: 'julian',
        emotion: 'amused',
        reactionLine: 'Ty spoke straight facts on our whole table.',
        triggerAfterTurnIndex: 0,
      },
    ],
    closingLine: 'Correct your brother in private; stand beside him in public.',
    continuityNote: 'Canonically connects Gen 2–4 male cast without plot holes.',
  },

  // =========================================================================
  // 26. THE UNSPOKEN — Gisele, Celeste & Sasha (Gen 3)
  // =========================================================================
  {
    id: 'poem_the_unspoken_gisele_celeste',
    title: 'Between the Lines They Didn’t Air',
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'The Unspoken',
    secondaryCategories: ['Emotional Conflict', 'Hidden Pain'],
    backdropAngle: 'blue_spotlight',
    ambienceMood: 'mary_emotional',
    subjectCharacterId: 'gisele',
    addressedCharacterId: 'celeste',
    relatedCharacterIds: ['gisele', 'celeste', 'sasha'],
    generationFocus: 3,
    minSeason: 15,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Blue light softens over the lounge—Mary opens her leather journal for everything Gisele, Celeste, and Sasha swallowed whole.',
    poetIntroLine:
      'The heaviest sentences in this mansion were never spoken into a boom mic.',
    turns: [
      {
        id: 'uns_t1',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza I · Margins',
        lines: [
          'Gisele folded her hurt into tidy timelines so nobody caught her hands shaking;',
          'Celeste mapped ten angles of fallout before letting one feeling cross behind her frames;',
          'Sasha smiled bright for the lens while grieving what pressure stole from her midnight sleep.',
          'What goes unspoken never disappears, sis… it just waits in your ribs for a safer room.',
        ],
        emotion: 'shocked',
        gesture: 'idle',
        voiceDirection: 'Whisper-close Pisces intimacy holding the entire audience still.',
        crowdCue: 'Dead quiet, then soft snaps · "Mmm… she sees us."',
      },
    ],
    reactionShots: [
      {
        characterId: 'celeste',
        emotion: 'shocked',
        reactionLine: 'Mary just named the quietest room inside my head.',
        triggerAfterTurnIndex: 0,
      },
    ],
    closingLine: 'What goes unspoken waits patiently for a safe mic.',
    continuityNote: 'Canonically aligns Gen 3 cast Gisele, Celeste, and Sasha.',
  },

  // =========================================================================
  // 27. LESSONS LEARNED — Chloe & Kenya (Two-Woman Call-and-Response)
  // =========================================================================
  {
    id: 'poem_lessons_learned_chloe_kenya',
    title: 'Tuition Paid in Public',
    poetId: 'both',
    performanceFormat: 'ty_mary_duet',
    category: 'Lessons Learned',
    secondaryCategories: ['Growth and Transformation', 'Accountability'],
    backdropAngle: 'daytime_soundcheck',
    ambienceMood: 'duet_legacy',
    subjectCharacterId: 'chloe',
    addressedCharacterId: 'kenya',
    relatedCharacterIds: ['chloe', 'kenya', 'camille'],
    generationFocus: 3,
    minSeason: 12,
    triggerType: 'reunion_finale',
    hostAnnouncement:
      'Amber light fills the soundcheck—Ty and Mary trade verses on “Tuition Paid in Public,” honoring every hard-won lesson.',
    poetIntroLine:
      'Either you listen the first time life taps your shoulder… or you pay tuition twice with cameras rolling.',
    turns: [
      {
        id: 'll_t1',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Ty · Street Syllabus',
        lines: [
          'Lesson one—never trade self-respect for comfort when respect ain’t printed on page one.',
          'Lesson two—Chloe and Kenya both learned quick: not everybody clinking mimosas at brunch wants you fed by sundown.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Sharp, playful Compton wisdom with rhythmic bounce.',
        crowdCue: 'Crisp snaps and chuckles · "Ooh, take notes!"',
      },
      {
        id: 'll_t2',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Mary · Soft Boundaries',
        lines: [
          'And lesson three—my Pisces truth—is learning to forgive your younger self for believing the sunshine.',
          'Every scar left sharper intuition behind… softer in tone, firmer at the gate.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Warm, lyrical Costa Mesa reflection.',
        crowdCue: 'Warm snaps · "Mmm… speak, Mary."',
      },
      {
        id: 'll_t3',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Ty · Keep the Degree',
        lines: [
          'You survived the chaos, read past the fake clout, and walked out wiser than you walked in—',
          'Never be ashamed of the tuition if you kept the degree.',
        ],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection: 'Effortless cool affirmation.',
        crowdCue: 'Snaps across the stage · "Keep the degree!"',
      },
      {
        id: 'll_t4',
        poetId: 'mary_poet',
        poseId: 'mary_gold_robe',
        stanzaLabel: 'Mary · Thank the Storm',
        lines: [
          'Thank the storm once your feet hit dry sand…',
          'It showed you which roofs actually hold when the rain comes sideways.',
        ],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection: 'Hopeful, shimmering duet close.',
        crowdCue: 'Full-room finger-snaps · "Mmm… yes, sis!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'kenya',
        emotion: 'confident',
        reactionLine: 'Paid every cent of that tuition—and kept the degree.',
        triggerAfterTurnIndex: 3,
      },
    ],
    closingLine: 'Keep the wisdom; leave the bitterness outside.',
    continuityNote: 'Captures Chloe & Kenya cross-generation growth.',
  },

  // =========================================================================
  // 28. GROWTH AND TRANSFORMATION — Jordan & Nia (Gen 4)
  // =========================================================================
  {
    id: 'poem_growth_transformation_jordan_nia',
    title: 'Outgrowing the Cage They Built for You',
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'Growth and Transformation',
    secondaryCategories: ['Self-Worth', 'The Comeback'],
    backdropAngle: 'warm_lounge',
    ambienceMood: 'mary_emotional',
    subjectCharacterId: 'jordan',
    addressedCharacterId: 'nia',
    relatedCharacterIds: ['jordan', 'nia', 'simone', 'devon'],
    generationFocus: 4,
    minSeason: 31,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Next Chapter glow—Mary traces how Generation Four outgrew old noise and stepped into real peace.',
    poetIntroLine:
      'Real growth rarely trends on day one… it shows up quietly in who can no longer rattle your spirit.',
    turns: [
      {
        id: 'gt_t1',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza I · New Altitude',
        lines: [
          'Jordan used to answer every bark down the hall just to prove she wasn’t rattled;',
          'Nia used to fold her own blueprint small so fragile allies stayed comfortable.',
          'Now watch them glide straight past the bait—unbothered, hydrated, crowns level.',
          'That’s real transformation… when your peace finally outgrows the drama they expected you to feed.',
        ],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection: 'Warm, uplifting Costa Mesa spoken-word glow.',
        crowdCue: 'Steady, joyful snaps · "Ooh! Protect that peace!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'nia',
        emotion: 'confident',
        reactionLine: 'Not answering every bark is the greatest glow-up in this house.',
        triggerAfterTurnIndex: 0,
      },
    ],
    closingLine: 'Outgrowing old noise is its own quiet applause.',
    continuityNote: 'Gen 4 Jordan & Nia evolution.',
  },

  // =========================================================================
  // 29. HIDDEN PAIN — Chanel (maya ID, Family 5) & Raven
  // =========================================================================
  {
    id: 'poem_hidden_pain_chanel_raven',
    title: 'Pearls Over a Heavy Chest',
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'Hidden Pain',
    secondaryCategories: ['Behind the Beauty', 'Emotional Conflict'],
    backdropAngle: 'blue_spotlight',
    ambienceMood: 'mary_emotional',
    subjectCharacterId: 'maya',
    addressedCharacterId: 'raven',
    relatedCharacterIds: ['maya', 'raven'],
    generationFocus: 1,
    minSeason: 1,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Blue light softens over Family 5—Mary shares “Pearls Over a Heavy Chest” for Chanel and Raven.',
    poetIntroLine:
      'Poise can fool an entire season into thinking nothing ever ached behind your eyes.',
    turns: [
      {
        id: 'hp_t1',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza I · Legacy Weight',
        lines: [
          'Chanel glides through every foyer looking museum-composed,',
          'Generation One grace resting across her collarbone like heirloom silk.',
          'Only Raven hears the long exhale once their bedroom latch clicks shut—',
          'Shielding nine-year-old Maya’s poise and seven-year-old Kai’s joy from every storm she took to the chest first.',
        ],
        emotion: 'shocked',
        gesture: 'idle',
        voiceDirection: 'Deeply empathetic, shimmering March-19 Pisces tenderness.',
        crowdCue: 'Hushed room… · "Mmm… felt that deeply."',
      },
      {
        id: 'hp_t2',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza II · Safe Harbor',
        lines: [
          'Even the strongest coast needs a quiet harbor, sis.',
          'Set the poise down inside the arms that love you—',
          'Grace never asked you to pretend nothing hurts.',
        ],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection: 'Tender, reassuring exhale.',
        crowdCue: 'Gentle finger-snaps · "Speak, Mary."',
      },
    ],
    reactionShots: [
      {
        characterId: 'maya',
        emotion: 'shocked',
        reactionLine: 'Raven squeezed my hand when Mary said that… felt like someone finally saw past the silk.',
        triggerAfterTurnIndex: 1,
      },
    ],
    closingLine: 'Grace doesn’t require pretending nothing ever hurt.',
    continuityNote: 'Family 5 canonical names: Mom Chanel (ID maya), husband Raven, daughter Maya (age 9), son Kai (age 7).',
  },

  // =========================================================================
  // 30. SELF-WORTH — Taliyah & Priya
  // =========================================================================
  {
    id: 'poem_self_worth_taliyah',
    title: 'Never Shrink to Fit Small Tables',
    poetId: 'ty_poet',
    performanceFormat: 'ty_solo',
    category: 'Self-Worth',
    secondaryCategories: ['Strength', 'The Real Me'],
    backdropAngle: 'center_stage',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'taliyah',
    relatedCharacterIds: ['taliyah', 'priya', 'nia'],
    generationFocus: 3,
    minSeason: 15,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Center spotlight—Compton’s Ty steps up tall with “Never Shrink to Fit Small Tables” for Taliyah and every woman questioning her seat.',
    poetIntroLine:
      'If a room asks you to trim pieces off your brilliance just to stay invited… decline the menu.',
    turns: [
      {
        id: 'sw_t1',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Stanza I · Unapologetic Measure',
        lines: [
          'Taliyah didn’t grind across three eras just to whisper for permission at her own table.',
          'Know your numbers before shaky negotiators slide discounted offers across the glass.',
          'Where I’m from, you walk in knowing your weight—unbothered, poised, never on sale.',
          'Once you know who built your spine… empty mansion applause loses all leverage over you.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Crisp, empowering Compton Aquarius boss cadence.',
        crowdCue: 'Loud rhythmic snaps · "Decline the menu! Speak, sis!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'taliyah',
        emotion: 'confident',
        reactionLine: 'Decline the menu! Say that louder for the back row, Ty.',
        triggerAfterTurnIndex: 0,
      },
    ],
    closingLine: 'Never fold yourself small to make a weak room feel taller.',
    continuityNote: 'Gen 3 Taliyah Creator Complex self-worth arc.',
  },

  // =========================================================================
  // 31. ACCOUNTABILITY — Elimination & Fallout Check
  // =========================================================================
  {
    id: 'poem_accountability_elimination_check',
    title: 'Stand On the Ink You Signed',
    poetId: 'ty_poet',
    performanceFormat: 'final_word',
    category: 'Accountability',
    secondaryCategories: ['The Truth', 'Broken Trust'],
    backdropAngle: 'purple_confrontation',
    ambienceMood: 'ty_unfiltered',
    subjectCharacterId: 'monique',
    relatedCharacterIds: ['monique', 'nyx', 'lexi', 'tiana'],
    generationFocus: 2,
    minSeason: 4,
    triggerType: 'elimination_tribute',
    hostAnnouncement:
      'Before tonight’s elimination verdict locks, Ty steps into the violet beam with The Final Word on accountability.',
    poetIntroLine:
      'Consequences always look unfair to the one who swore she’d never get caught.',
    turns: [
      {
        id: 'acc_t1',
        poetId: 'ty_poet',
        poseId: 'ty_white_blazer',
        stanzaLabel: 'The Final Word · Zero Alibis',
        lines: [
          'Every time a suitcase rolls down those foyer stairs, somebody yells “I was set up!”',
          'No, sis—you walked straight past three warnings, brushed off two loyal friends, and bet on loud clout over real character.',
          'Stand on the choices that brought you to the podium… learn from the smoke… and walk out tall.',
        ],
        emotion: 'angry',
        gesture: 'pointing',
        voiceDirection: 'Direct, calm, unblinking female closing judgment.',
        crowdCue: 'Sharp snaps across the quiet room · "Mmm… zero alibis."',
      },
    ],
    reactionShots: [
      {
        characterId: 'tiana',
        emotion: 'confident',
        reactionLine: 'Zero alibis when the suitcase hits the marble.',
        triggerAfterTurnIndex: 0,
      },
    ],
    closingLine: 'Walk out tall enough to own every signature you put in the vault.',
    continuityNote: 'Designed for elimination & high-accountability milestones.',
  },

  // =========================================================================
  // 32. SECOND CHANCES — Racquel (raquel ID, Family 6) & Romeo
  // =========================================================================
  {
    id: 'poem_second_chances_racquel_romeo',
    title: 'Morning Sun Over Miami Glass',
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'Second Chances',
    secondaryCategories: ['Forgiveness', 'Family Loyalty'],
    backdropAngle: 'warm_lounge',
    ambienceMood: 'mary_emotional',
    subjectCharacterId: 'raquel',
    addressedCharacterId: 'romeo',
    relatedCharacterIds: ['raquel', 'romeo'],
    generationFocus: 1,
    minSeason: 5,
    triggerType: 'comeback_redemption',
    hostAnnouncement:
      'Golden light returns—Mary dedicates “Morning Sun Over Miami Glass” to Racquel and Romeo.',
    poetIntroLine:
      'A second chance isn’t free… it’s built sunrise by sunrise with steadier hands than the first time.',
    turns: [
      {
        id: 'sc_t1',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Stanza I · Rebuilt Clean',
        lines: [
          'Racquel never begged for amnesia—she asked for space to prove growth with action.',
          'Romeo stood beside her through quiet mornings while seven-year-old Racquel filled their home with laughter.',
          'From Costa Mesa cliffs to Miami glass, every coast knows the same mercy:',
          'Second chances bloom only where pride steps aside… and consistency shows up every dawn.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Warm, sunlit Costa Mesa sincerity.',
        crowdCue: 'Warm finger-snaps · "Aw… mmm, real love."',
      },
    ],
    reactionShots: [
      {
        characterId: 'raquel',
        emotion: 'confident',
        reactionLine: 'Action over amnesia every day of the week. Love you for that, Mary.',
        triggerAfterTurnIndex: 0,
      },
    ],
    closingLine: 'Consistency turns forgiveness into home.',
    continuityNote: 'Family 6 canonical names: Mom Racquel (ID raquel), husband Romeo, daughter Racquel (age 7).',
  },

  // =========================================================================
  // 33. SACRIFICE — Tyshea & Carmen (Two-Woman Duet on Building the Mansion)
  // =========================================================================
  {
    id: 'poem_sacrifice_builders_price',
    title: 'Receipts Nobody Ever Saw',
    poetId: 'both',
    performanceFormat: 'ty_mary_duet',
    category: 'Sacrifice',
    secondaryCategories: ['The Untold Story', 'Strength'],
    backdropAngle: 'backstage_entrance',
    ambienceMood: 'duet_legacy',
    subjectCharacterId: 'monique',
    addressedCharacterId: 'carmen',
    relatedCharacterIds: ['monique', 'carmen', 'jayda', 'amara'],
    generationFocus: 3,
    minSeason: 15,
    triggerType: 'reunion_finale',
    hostAnnouncement:
      'Velvet curtains part—Ty and Mary step past the chandeliers to honor the unseen price Tyshea, Carmen, and the founders paid.',
    poetIntroLine:
      'Folks love walking into empires they never endured the frostbite to build.',
    turns: [
      {
        id: 'sac_t1',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Ty · Unpaid Nights',
        lines: [
          'New faces stroll across marble acting like these chandeliers hung themselves.',
          'Ask Tyshea and Carmen about the doors slammed shut, the skipped sleep, the contracts fought line by line—',
          'Nobody posted those nights for clout, because builders don’t have time to pose.',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Crisp, grounded Compton defense of founders’ grit.',
        crowdCue: 'Sharp snaps · "Tell ’em, Ty!"',
      },
      {
        id: 'sac_t2',
        poetId: 'mary_poet',
        poseId: 'mary_gold_robe',
        stanzaLabel: 'Mary · Quiet Cost',
        lines: [
          'They traded easy evenings for midnight spreadsheets and silent tears,',
          'So a whole new wave of women could walk in creating without begging gatekeepers for air.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Deep, reverent Pisces gratitude.',
        crowdCue: 'Soft, emotional murmurs · "Mmm…"',
      },
      {
        id: 'sac_t3',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Ty · Respect the Foundation',
        lines: [
          'Before you talk loud in the foyer, check whose shoulders are holding up the floor.',
        ],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection: 'Calm, undeniable mic drop.',
        crowdCue: 'Loud double-snaps · "Speak, sis!"',
      },
      {
        id: 'sac_t4',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Mary · First Light',
        lines: [
          'These chandeliers shine so bright tonight…',
          'Only because somebody stood alone in the dark first.',
        ],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection: 'Luminous, grateful closing note.',
        crowdCue: 'Rolling finger-snaps across the room · "Respect!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'monique',
        emotion: 'shocked',
        reactionLine: 'Every late night, every fight for the Creator Complex—hearing Ty and Mary say that made it worth it.',
        triggerAfterTurnIndex: 3,
      },
    ],
    closingLine: 'These chandeliers shine because founders stood in the dark first.',
    continuityNote: 'Creator Complex & Founders Covenant continuity accurate.',
  },

  // =========================================================================
  // 34. LOST LOVE — Zari & Julian (Gen 3)
  // =========================================================================
  {
    id: 'poem_lost_love_zari_julian',
    title: 'Two Voices Missing the Same Tempo',
    poetId: 'mary_poet',
    performanceFormat: 'mary_solo',
    category: 'Lost Love',
    secondaryCategories: ['Emotional Conflict', 'The Unspoken'],
    backdropAngle: 'blue_spotlight',
    ambienceMood: 'mary_emotional',
    subjectCharacterId: 'zari',
    addressedCharacterId: 'julian',
    relatedCharacterIds: ['zari', 'julian'],
    generationFocus: 3,
    minSeason: 15,
    triggerType: 'cast_portrait',
    hostAnnouncement:
      'Indigo beam dims low—Costa Mesa’s Mary opens her journal to a tender ache between two creative hearts.',
    poetIntroLine:
      'Not every love shatters in betrayal. Some just outgrow the room they first met in… and still echo.',
    turns: [
      {
        id: 'lost_t1',
        poetId: 'mary_poet',
        poseId: 'mary_knit_journal',
        stanzaLabel: 'Stanza I · Unsent Drafts',
        lines: [
          'Zari and Julian still catch themselves reaching for old inside jokes in crowded studios,',
          'Before remembering the season split their calendars onto opposite coasts.',
          'Nothing cruel broke it—just two big dreams pulling harder than tired hands could hold,',
          'Like watching a sunset sink past the pier knowing you can’t ask it to stay.',
          'Sometimes… the hardest heartbreak has nobody left to blame.',
        ],
        emotion: 'shocked',
        gesture: 'idle',
        voiceDirection: 'Aching, gentle, breathless March-19 Pisces sincerity.',
        crowdCue: 'Quiet sighs across the dark room… · "Ooh, Mary…"',
      },
    ],
    reactionShots: [
      {
        characterId: 'zari',
        emotion: 'shocked',
        reactionLine: 'Having nobody to blame really is the hardest part.',
        triggerAfterTurnIndex: 0,
      },
    ],
    closingLine: 'Some echoes stay tender long after the song ends.',
    continuityNote: 'Gen 3 Zari & Julian poignant arc.',
  },

  // =========================================================================
  // 35. FAMILY LOYALTY — 8-Family Centennial Finale Two-Woman Duet (Gen 4)
  // =========================================================================
  {
    id: 'poem_family_loyalty_centennial_reunion',
    title: 'Eight Tables, One Unbroken Roof',
    poetId: 'both',
    performanceFormat: 'ty_mary_duet',
    category: 'Family Loyalty',
    secondaryCategories: ['Sisterhood', 'Motherhood', 'Fatherhood'],
    backdropAngle: 'center_stage',
    ambienceMood: 'duet_legacy',
    subjectCharacterId: 'simone',
    relatedCharacterIds: [
      'amara',
      'devonte',
      'zena',
      'mateo',
      'saige',
      'jaden',
      'nyx',
      'axel',
      'maya',
      'raven',
      'raquel',
      'romeo',
      'priya',
      'jayda',
      'carmen',
      'marcus',
      'simone',
      'phoenix',
    ],
    generationFocus: 4,
    minSeason: 31,
    triggerType: 'reunion_finale',
    hostAnnouncement:
      'The Centennial Reunion lights rise over all eight families—Compton’s Ty and Costa Mesa’s Mary share the grand finale spotlight together!',
    poetIntroLine:
      'Four generations, eight families, decades of storm and laughter—standing under one roof that never bowed.',
    turns: [
      {
        id: 'fam_t1',
        poetId: 'ty_poet',
        poseId: 'ty_stage_mic',
        stanzaLabel: 'Ty · Unbroken Roll Call',
        lines: [
          'From Nylah and Devon raising Amiyah and Tyler with fire and grace,',
          'To Zena, Mateo, and Zayla; Saige, Jaden, and Nova; Nyx, Axel, Phoenix, and Sky holding their space—',
          'Chanel and Raven shielding Maya and Kai, Racquel and Romeo guiding little Racquel clean,',
          'Priya and Peter with Praise, Jayda and John with Jada and Josh, Carmen and Marcus standing tall beside Simone!',
        ],
        emotion: 'confident',
        gesture: 'pointing',
        voiceDirection: 'Electric, joyful Compton spoken-word roll-call ringing across the auditorium.',
        crowdCue: 'Whole room snapping on rhythm · "Roll call! Speak, Ty!"',
      },
      {
        id: 'fam_t2',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Mary · Beyond the Cameras',
        lines: [
          'Cameras power down, trending feeds scroll away, seasons turn their final page…',
          'Yet family loyalty stays standing long after the last velvet curtain drops.',
        ],
        emotion: 'confident',
        gesture: 'idle',
        voiceDirection: 'Luminous, tear-warm Costa Mesa reflection.',
        crowdCue: 'Warm murmurs and soft snaps · "Mmm…"',
      },
      {
        id: 'fam_t3',
        poetId: 'ty_poet',
        poseId: 'ty_red_blazer',
        stanzaLabel: 'Ty · The Legacy Truth',
        lines: [
          'Clout comes and goes like bad weather—',
          'What lasts is who sits at your table when the lights go off and the real life starts.',
        ],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection: 'Soulful, poised Aquarius tribute.',
        crowdCue: 'Steady snaps · "Real talk, sis!"',
      },
      {
        id: 'fam_t4',
        poetId: 'mary_poet',
        poseId: 'mary_emerald_gown',
        stanzaLabel: 'Mary · Forever Home',
        lines: [
          'So hold each other close tonight…',
          'Badgirls Mansion was never built out of marble after all.',
          'It was always built out of you.',
        ],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection: 'Unforgettable, tender finale benediction.',
        crowdCue: 'Standing ovation and rolling finger-snaps · "Speak, queens!"',
      },
    ],
    reactionShots: [
      {
        characterId: 'amara',
        emotion: 'amused',
        reactionLine: 'Couldn’t script a cleaner finale if Tyshea wrote it herself!',
        triggerAfterTurnIndex: 0,
      },
      {
        characterId: 'carmen',
        emotion: 'confident',
        reactionLine: 'Eight families, four generations, one house forever.',
        triggerAfterTurnIndex: 3,
      },
    ],
    closingLine: 'Badgirls Mansion was never marble—it was always you.',
    continuityNote: 'Unites all 8 canonical families & Next Chapter Gen 4 cast with 100% continuity accuracy.',
  },
];

export const ALL_POETRY_CATEGORIES_COVERED: PoetryCategory[] = Array.from(
  new Set(POETS_CORNER_POEMS.map((p) => p.category))
);
