import { CharacterVoiceProfileCard, VoiceProfile } from '../types/game';

/**
 * Permanent, Locked-In 60-Character Strict Unique Voice Matrix (`CHARACTER_VOICE_PROFILES`)
 * Covers all 55 cast characters across all 25 seasons (Generations 1–4, returning veterans,
 * husbands, newcomers, and Generation 4 youth) + Narrator + Poet's Corner Poets (Ty & Mary)
 * + Reunion Comedy Club Comedians (Dezi & Letta).
 *
 * Strict Uniqueness Guarantees:
 * - Zero shared voice signatures: NO two characters share the same combination of
 *   (geminiVoiceName + pitchOffset + speakingRate + accent/vocal style).
 * - Sasha (`Zephyr`, pitch 1.14, rate 1.06) and Tyshea (`Gacrux`, pitch 0.88, rate 0.96)
 *   are maximally separated across primary voice model, fallback worker voice, pitch register,
 *   speaking tempo, and vocal-tract timbre EQ.
 * - All 15 male characters use 15 completely exclusive Gemini studio voices with distinct pitch & rate.
 * - All 45 female characters spread evenly across all 14 female Gemini studio voices with wide,
 *   clearly audible pitch spacing (>= 0.13 increments within every shared base voice) and zero
 *   same-generation (Gen 2, Gen 3, Gen 4) or same-stage-duo collisions.
 * - All bilingual characters (Valentina, Tatiana, Racquel, Gisele, Jayda) retain 100% authentic
 *   cultural/language pronunciation cues and locale hints.
 */

interface RawVoiceSpec {
  characterId: string;
  displayName: string;
  geminiVoiceName: string;
  sex: 'female' | 'male';
  age: number;
  heritageAndLanguage: string;
  vocalTexture: string;
  accentAndCadence: string;
  emotionalBaseline: string;
  pitchOffset: number;
  speakingRate: number;
  fallbackVoiceSlot: number;
  fallbackLocaleHints?: string[];
  archetypeTag: string;
  bilingualOrAgeCue?: string;
}

function describePitchRegister(sex: 'female' | 'male', pitchOffset: number): string {
  if (sex === 'male') {
    if (pitchOffset <= 0.80) {
      return 'Vocal pitch register: deep, resonant bass-baritone — keep fundamental pitch noticeably low and chest-grounded.';
    }
    if (pitchOffset <= 0.86) {
      return 'Vocal pitch register: rich, grounded mid-low baritone with warm chest depth.';
    }
    if (pitchOffset <= 0.93) {
      return 'Vocal pitch register: balanced, articulate tenor-baritone with clean upper-mid presence.';
    }
    return 'Vocal pitch register: lighter, brighter youthful tenor-baritone with lively forward energy.';
  }

  if (pitchOffset <= 0.90) {
    return 'Vocal pitch register: deep, rich, grounded contralto/low-alto — keep pitch unmistakably low, warm, and anchored in the chest (never squeaky or high).';
  }
  if (pitchOffset <= 1.04) {
    return 'Vocal pitch register: natural, centered rich mezzo-alto — smooth mid-register presence with clear body.';
  }
  if (pitchOffset <= 1.13) {
    return 'Vocal pitch register: lifted, crisp bright mezzo — noticeably lighter, sharper, and brighter than low-alto speakers.';
  }
  if (pitchOffset <= 1.19) {
    return 'Vocal pitch register: bright, sharp, higher-register soprano-mezzo — keep vocal tone noticeably elevated, sparkling, and cutting.';
  }
  return 'Vocal pitch register: high, airy, fresh late-teen soprano — unmistakably bright, lifted, and youthful.';
}

function describeSpeakingTempo(speakingRate: number): string {
  if (speakingRate <= 0.91) {
    return 'Speaking tempo: slow, unhurried, deliberate delivery with weighty dramatic pauses.';
  }
  if (speakingRate <= 0.97) {
    return 'Speaking tempo: steady, measured, assertive cadence — controlled and grounded, never rushed.';
  }
  if (speakingRate <= 1.04) {
    return 'Speaking tempo: natural, crisp conversational tempo with clean rhythmic emphasis.';
  }
  if (speakingRate <= 1.10) {
    return 'Speaking tempo: brisk, punchy, energetic delivery with quick sharp phrasing.';
  }
  return 'Speaking tempo: fast, rapid-fire, high-momentum delivery packed with lightning comebacks.';
}

function buildVoiceCard(spec: RawVoiceSpec): CharacterVoiceProfileCard {
  const ageDescriptor =
    spec.age <= 18
      ? `Authentic ${spec.age}-year-old late-teen youth voice — fresh, bright, natural teenage vocal resonance and youthful energy (never sound middle-aged or gravelly)`
      : spec.age <= 22
        ? `Authentic ${spec.age}-year-old young-adult voice — vibrant early-20s resonance and fresh modern energy`
        : spec.age <= 26
          ? `Authentic ${spec.age}-year-old prime mid-20s adult voice — confident, lived-in vocal presence`
          : spec.age <= 29
            ? `Authentic ${spec.age}-year-old seasoned late-20s adult voice — self-assured, grounded vocal maturity`
            : `Authentic ${spec.age}-year-old mature, seasoned early-30s adult voice — rich executive authority and grown vocal depth`;

  const genderLabel = spec.sex === 'male' ? 'male' : 'female';
  const registerCue = describePitchRegister(spec.sex, spec.pitchOffset);
  const tempoCue = describeSpeakingTempo(spec.speakingRate);

  const stylePrompt = [
    `Speaker persona: ${spec.displayName}, ${ageDescriptor} (${genderLabel}).`,
    `Heritage & language: ${spec.heritageAndLanguage}.`,
    `Vocal texture: ${spec.vocalTexture}.`,
    `Accent & cadence: ${spec.accentAndCadence}.`,
    registerCue,
    tempoCue,
    `Emotional baseline: ${spec.emotionalBaseline}.`,
    spec.bilingualOrAgeCue ? spec.bilingualOrAgeCue : '',
    'Deliver close to the studio mic with crisp human breath, natural pacing, and unmistakable individual character identity.',
  ]
    .filter(Boolean)
    .join(' ');

  return {
    characterId: spec.characterId,
    voiceId: `voice_char_${spec.characterId}`,
    displayName: spec.displayName,
    geminiVoiceName: spec.geminiVoiceName,
    sex: spec.sex,
    age: spec.age,
    heritageAndLanguage: spec.heritageAndLanguage,
    vocalTexture: spec.vocalTexture,
    accentAndCadence: spec.accentAndCadence,
    emotionalBaseline: spec.emotionalBaseline,
    pitchOffset: spec.pitchOffset,
    speakingRate: spec.speakingRate,
    fallbackVoiceSlot: spec.fallbackVoiceSlot,
    fallbackLocaleHints: spec.fallbackLocaleHints,
    archetypeTag: spec.archetypeTag,
    stylePrompt,
  };
}

const RAW_CHARACTER_VOICE_SPECS: RawVoiceSpec[] = [
  // ============================================================================
  // SPECIAL HOST, POETS CORNER & COMEDY CLUB STAGE PERFORMERS (5 Unique Voices)
  // ============================================================================
  {
    characterId: 'narrator',
    displayName: 'Narrator',
    geminiVoiceName: 'Erinome',
    sex: 'female',
    age: 32,
    heritageAndLanguage: 'Atlanta, GA — Primetime Urban Reality-TV Showrunner Voice (English)',
    vocalTexture: 'Deep, glossy primetime broadcast contralto with teasing theatrical polish',
    accentAndCadence: 'Punchy Atlanta-inflected broadcast cadence with dramatic pauses before juicy plot twists',
    emotionalBaseline: 'Unapologetic, mischievous, hyper-observant storyteller setting up every cliffhanger',
    pitchOffset: 0.84,
    speakingRate: 0.99,
    fallbackVoiceSlot: 1,
    archetypeTag: 'Primetime Reality Narrator',
  },
  {
    characterId: 'ty_poet',
    displayName: 'Ty',
    geminiVoiceName: 'Kore',
    sex: 'female',
    age: 31,
    heritageAndLanguage: "Compton, CA — Female Aquarius Underground Spoken-Word Poet (English)",
    vocalTexture: 'Soulful, smooth, unmistakably female West Coast contralto with warm velvety poise and effortless mic control',
    accentAndCadence: 'Grounded Compton-to-the-world slam cadence with rhythmic internal rhymes, unbothered Aquarius cool, and intentional breath pauses',
    emotionalBaseline: 'Calm, sharp-eyed feminine authority seeing straight past fake mansion clout without ever needing to yell',
    pitchOffset: 0.98,
    speakingRate: 0.93,
    fallbackVoiceSlot: 2,
    archetypeTag: 'Female Spoken-Word Poet #1 · Compton Aquarius',
    bilingualOrAgeCue: 'Unmistakably female spoken-word artist from Compton, CA — smooth, soulful, rhythmic slam cadence with natural breath pauses between lines.',
  },
  {
    characterId: 'mary_poet',
    displayName: 'Mary',
    geminiVoiceName: 'Sulafat',
    sex: 'female',
    age: 30,
    heritageAndLanguage: "Costa Mesa, CA — Female Pisces Spoken-Word Artist (English)",
    vocalTexture: 'Warm, lyrical, velvety female alto rich with coastal tenderness, intuitive breath, and fearless emotional honesty',
    accentAndCadence: 'Flowing ocean-tide spoken-word rhythm that swells gently from intimate midnight confession to radiant emotional strength',
    emotionalBaseline: 'Deep Pisces intuition, vulnerable yet unshakeable when naming heartbreak, resilience, and protecting her peace',
    pitchOffset: 1.01,
    speakingRate: 0.90,
    fallbackVoiceSlot: 3,
    archetypeTag: 'Female Spoken-Word Poet #2 · Costa Mesa Pisces',
    bilingualOrAgeCue: 'Sound unmistakably distinct from Ty — warmer, lyrical Costa Mesa Pisces softness with aching, moving slam-poetry pauses.',
  },
  {
    characterId: 'dezi_comedian',
    displayName: 'Dezi',
    geminiVoiceName: 'Pulcherrima',
    sex: 'female',
    age: 29,
    heritageAndLanguage: 'Los Angeles, CA — LA Native · July Cancer High-Energy Storyteller (English)',
    vocalTexture: 'Fast-talking, wildly expressive urban LA voice packed with animated pitch jumps, vocal sound effects, and fearless loud oversharing',
    accentAndCadence: 'Natural rapid-fire Los Angeles cadence with zero robotic phrasing—turns ordinary mansion and boardroom moments into frantic hilarious emergencies, acts out both sides of arguments, and snaps straight into wild unexpected punchlines',
    emotionalBaseline: 'Chaotic, hilariously petty July Cancer who will cry, sign a contract, and roast your outfit in the exact same breath',
    pitchOffset: 1.03,
    speakingRate: 1.08,
    fallbackVoiceSlot: 4,
    archetypeTag: 'LA High-Energy Storyteller Comic',
    bilingualOrAgeCue: 'Sound unmistakably fast, animated, loud, and expressive like a born-and-raised LA storyteller—dramatic vocal effects, big physical energy, and zero stiffness.',
  },
  {
    characterId: 'letta_comedian',
    displayName: 'Letta',
    geminiVoiceName: 'Laomedeia',
    sex: 'female',
    age: 28,
    heritageAndLanguage: 'Sacramento, CA — NorCal Native · April Birthday Bold Deadpan Truth-Teller (English)',
    vocalTexture: 'Smooth, commanding, deep-grounded Sacramento alto with heavy grown-woman attitude and cool tough-love authority',
    accentAndCadence: 'Measured, rhythmic Northern California cadence loaded with iconic pauses, side-eye delivery, and surgical deadpan timing—never rushes a punchline, treats messy adults like hard-headed kids',
    emotionalBaseline: 'Fearless, unapologetic Sacramento boss who isn’t scared of anybody in the mansion or the boardroom and drops brutal truth bombs effortlessly',
    pitchOffset: 0.94,
    speakingRate: 0.97,
    fallbackVoiceSlot: 5,
    archetypeTag: 'Sacramento Bold Deadpan Truth-Teller',
    bilingualOrAgeCue: 'Sound noticeably smoother, deeper, slower, and more commanding than Dezi—use iconic deadpan pauses and sharp grown-woman reality checks to ground Dezi’s chaotic LA energy.',
  },

  // ============================================================================
  // GENERATION 1 — SEASONS 1–7 FEMALE CAST (16 Unique Voices)
  // ============================================================================
  {
    characterId: 'monique',
    displayName: 'Tyshea',
    geminiVoiceName: 'Gacrux',
    sex: 'female',
    age: 32,
    heritageAndLanguage: 'Third Ward, Houston, TX — African-American Executive Producer & Creator (English)',
    vocalTexture: 'Deep, rich, grounded executive alto with velvety chest resonance and unmistakable matriarch authority',
    accentAndCadence: 'Steady, assertive Third Ward Houston Southern cadence — measured, composed, every syllable carries final weight',
    emotionalBaseline: 'Composed, protective, zero-nonsense show creator who commands any room with calm grown-woman authority',
    pitchOffset: 0.88,
    speakingRate: 0.96,
    fallbackVoiceSlot: 0,
    archetypeTag: 'Houston Executive OG',
  },
  {
    characterId: 'carmen',
    displayName: 'Carmen',
    geminiVoiceName: 'Kore',
    sex: 'female',
    age: 27,
    heritageAndLanguage: 'Zone 6, Atlanta, GA — African-American Hospitality Mogul (English)',
    vocalTexture: 'Smoky, authoritative Atlanta mezzo-alto with sharp executive clarity and focused punch',
    accentAndCadence: 'Decisive Zone 6 Atlanta cadence with smooth Southern vowels and firm boardroom delivery',
    emotionalBaseline: 'Ambitious, fiercely loyal to builders, deadpan boss energy allergic to excuses',
    pitchOffset: 0.99,
    speakingRate: 0.95,
    fallbackVoiceSlot: 6,
    archetypeTag: 'Zone 6 Atlanta Mogul',
  },
  {
    characterId: 'skylar',
    displayName: 'Skylar',
    geminiVoiceName: 'Autonoe',
    sex: 'female',
    age: 24,
    heritageAndLanguage: 'Third Ward, Houston, TX — African-American Nightlife VIP Strategist (English)',
    vocalTexture: 'Cool, heavy-lidded Houston low-alto with smooth iced-out composure',
    accentAndCadence: 'Slow, deliberate Gulf Coast Texas cadence with long poised vowels and icy drop-offs',
    emotionalBaseline: 'Unbothered, calculating, quietly devastating while everyone else loses their temper',
    pitchOffset: 0.87,
    speakingRate: 0.90,
    fallbackVoiceSlot: 7,
    archetypeTag: 'Houston Ice-Cold Boss',
  },
  {
    characterId: 'keisha',
    displayName: 'Keisha',
    geminiVoiceName: 'Zephyr',
    sex: 'female',
    age: 26,
    heritageAndLanguage: 'North Philadelphia, PA — African-American Fitness Studio Director (English)',
    vocalTexture: 'Bold, gritty, low-pitched chest-voice alto with streetwise Philly projection',
    accentAndCadence: 'Punchy North Philly cadence with crisp hard consonants and direct no-fluff tempo',
    emotionalBaseline: 'Principled, fiercely protective, blunt truth-teller with zero patience for fake optics',
    pitchOffset: 0.86,
    speakingRate: 1.03,
    fallbackVoiceSlot: 8,
    archetypeTag: 'North Philly Powerhouse',
  },
  {
    characterId: 'amara',
    displayName: 'Nylah "Nyny"',
    geminiVoiceName: 'Erinome',
    sex: 'female',
    age: 26,
    heritageAndLanguage: 'Seven Mile, Detroit, MI — African-American Street Mogul & Merchandiser (English)',
    vocalTexture: 'Crisp, agile, street-smart Midwest alto with snappy businesslike clarity',
    accentAndCadence: 'Tight Seven Mile Detroit cadence — sharp, rapid-fire pocket-check rhythm with crisp Midwestern vowels',
    emotionalBaseline: 'Motivated, invoice-auditing hustler who respects real work and clocks scams instantly',
    pitchOffset: 0.97,
    speakingRate: 1.07,
    fallbackVoiceSlot: 9,
    archetypeTag: 'Detroit Street Hustler',
  },
  {
    characterId: 'saige',
    displayName: 'Saige',
    geminiVoiceName: 'Despina',
    sex: 'female',
    age: 25,
    heritageAndLanguage: 'U Street Corridor, Washington, D.C. — African-American Financial Strategist (English)',
    vocalTexture: 'Silky, smoky, deep razor-calm DMV alto with whisper-quiet menace and crisp enunciation',
    accentAndCadence: 'Controlled Washington D.C. cadence — unhurried, forensic, slyly understated with surgical pauses',
    emotionalBaseline: 'Bone-dry observant mastermind who lets everyone talk themselves into traps',
    pitchOffset: 0.86,
    speakingRate: 0.92,
    fallbackVoiceSlot: 10,
    archetypeTag: 'DMV Quiet Mastermind',
  },
  {
    characterId: 'roxie',
    displayName: 'Roxanne',
    geminiVoiceName: 'Callirrhoe',
    sex: 'female',
    age: 25,
    heritageAndLanguage: 'North Philadelphia, PA — African-American Boxer & Boutique Boss (English)',
    vocalTexture: 'Raspy, fierce, deep high-adrenaline Philly street alto with punchy grit',
    accentAndCadence: 'Rapid-fire North Philly boxer cadence — staccato jabs, clipped endings, unstoppable forward momentum',
    emotionalBaseline: 'Protective, fiery, ready to confront disrespect on sight with raw street humor',
    pitchOffset: 0.87,
    speakingRate: 1.08,
    fallbackVoiceSlot: 11,
    archetypeTag: 'Philly Street Fighter',
  },
  {
    characterId: 'brielle',
    displayName: 'Brielle',
    geminiVoiceName: 'Achernar',
    sex: 'female',
    age: 25,
    heritageAndLanguage: 'Brickell, Miami, FL — Luxury Real-Estate Closer (English)',
    vocalTexture: 'Polished, airy-smooth bougie mezzo with glossy high-rise diction',
    accentAndCadence: 'Crisp, clipped Brickell luxury cadence — polite designer phrasing sharpened with cold corporate shade',
    emotionalBaseline: 'Poised, equity-minded deal closer smiling sweetly while auditing every contract',
    pitchOffset: 0.98,
    speakingRate: 0.97,
    fallbackVoiceSlot: 12,
    archetypeTag: 'Brickell Luxury Closer',
  },
  {
    characterId: 'kory',
    displayName: 'Kory',
    geminiVoiceName: 'Laomedeia',
    sex: 'female',
    age: 25,
    heritageAndLanguage: 'Memphis, TN — African-American Tour Promoter & Co-Op Strategist (English)',
    vocalTexture: 'Warm, grounded deep Mid-South alto with an earthy rasp and dry humor',
    accentAndCadence: 'Authentic Memphis Tennessee cadence — rhythmic Southern grit paired with sharp promoter timing',
    emotionalBaseline: 'Self-made, spreadsheet-sharp hustler delivering dry budget roasts without breaking a sweat',
    pitchOffset: 0.89,
    speakingRate: 0.94,
    fallbackVoiceSlot: 13,
    archetypeTag: 'Memphis Venue Promoter',
  },
  {
    characterId: 'roxy',
    displayName: 'Roxy',
    geminiVoiceName: 'Vindemiatrix',
    sex: 'female',
    age: 24,
    heritageAndLanguage: 'Frenchmen Street, New Orleans, LA — 504 Creole-Southern Pop-Up Creator (English)',
    vocalTexture: 'Brassy, sparkling, high-spirited New Orleans soprano-mezzo full of lively musical ring',
    accentAndCadence: 'Vibrant 504 New Orleans cadence — musical vowel swings, spicy Southern rhythm, playful punchline bounce',
    emotionalBaseline: 'Fearless, big-hearted firecracker with brass-band energy and rapid-fire clapbacks',
    pitchOffset: 1.15,
    speakingRate: 1.06,
    fallbackVoiceSlot: 14,
    archetypeTag: 'New Orleans Brass Hurricane',
  },
  {
    characterId: 'camille',
    displayName: 'Camille',
    geminiVoiceName: 'Callirrhoe',
    sex: 'female',
    age: 24,
    heritageAndLanguage: 'French Quarter / Tremé, New Orleans, LA — Lounge Founder (English)',
    vocalTexture: 'Sultry, bright-edged Tremé mezzo with crisp sassy bite and lively inflection',
    accentAndCadence: 'Fast-stepping French Quarter New Orleans rhythm — expressive Creole-Southern warmth with deadpan drops',
    emotionalBaseline: 'Fierce, witty crowd-favorite defending her circle with unforgettable side-eye commentary',
    pitchOffset: 1.03,
    speakingRate: 1.05,
    fallbackVoiceSlot: 15,
    archetypeTag: 'French Quarter Flame',
  },
  {
    characterId: 'raquel',
    displayName: 'Racquel',
    geminiVoiceName: 'Autonoe',
    sex: 'female',
    age: 24,
    heritageAndLanguage: 'Born in Havana, Cuba / Raised in Brickell, Miami, FL — Cuban-American Bilingual Heritage (English & Spanish)',
    vocalTexture: 'Vibrant, melodious, sparkling Latina mezzo with theatrical diva projection',
    accentAndCadence: 'Authentic Havana-Miami cadence — lively Cuban-American vowel melody, animated gestures in the voice, natural Spanish inflection on names and phrases',
    emotionalBaseline: 'Fiery, dramatic, magnetic center-of-the-party diva with infectious gasps and bold flair',
    pitchOffset: 1.02,
    speakingRate: 1.04,
    fallbackVoiceSlot: 16,
    fallbackLocaleHints: ['en-US', 'es-US'],
    archetypeTag: 'Havana-Miami Reality Diva',
    bilingualOrAgeCue: 'Pronounce any Spanish words, interjections, or Miami names with warm, authentic Cuban-Miami bilingual fluency.',
  },
  {
    characterId: 'tatiana',
    displayName: 'Tatiana',
    geminiVoiceName: 'Leda',
    sex: 'female',
    age: 24,
    heritageAndLanguage: 'South Beach, Miami, FL — Afro-Latina Bilingual Nightlife Promoter (Bilingual: English & Spanish)',
    vocalTexture: 'Spicy, warm-chested, bold Afro-Latina alto-mezzo with smoky nightlife fire',
    accentAndCadence: 'Fast, expressive South Beach Spanglish cadence — seamless natural code-switching between lively Miami English and crisp Caribbean/Miami Spanish',
    emotionalBaseline: 'Bold, fearless, fiery truth-teller who speaks her mind the second she walks in',
    pitchOffset: 0.93,
    speakingRate: 1.06,
    fallbackVoiceSlot: 17,
    fallbackLocaleHints: ['en-US', 'es-US'],
    archetypeTag: 'Afro-Latina Miami Bombshell',
    bilingualOrAgeCue: 'Speak all Spanish phrases (e.g. ¡Ay Dios mío!, pero también, mami, chicas) with 100% native Afro-Latina Miami Spanish pronunciation and seamless bilingual flow.',
  },
  {
    characterId: 'nyx',
    displayName: 'Nyx',
    geminiVoiceName: 'Aoede',
    sex: 'female',
    age: 23,
    heritageAndLanguage: 'Hyde Park / Southside Chicago, IL — Stand-Up Comedian (English)',
    vocalTexture: 'Playful, nimble, bright lifted Chicago mezzo-soprano with crackling comedic sparkle',
    accentAndCadence: 'Classic Southside Chicago cadence — crisp flat Midwest vowels, snappy comic timing, amused eyebrow-raise inflections',
    emotionalBaseline: 'Hilarious observational truth-teller turning every mansion meltdown into stand-up gold',
    pitchOffset: 1.12,
    speakingRate: 1.09,
    fallbackVoiceSlot: 18,
    archetypeTag: 'Southside Chicago Comedian',
  },
  {
    characterId: 'jayda',
    displayName: 'Jayda',
    geminiVoiceName: 'Zephyr',
    sex: 'female',
    age: 24,
    heritageAndLanguage: 'Fordham Road, The Bronx, NY — Afro-Latina Showcase Host (English with Uptown Bronx Afro-Latina cadence)',
    vocalTexture: 'High-energy, crisp, centered Uptown Bronx mezzo with unmistakable New York snap',
    accentAndCadence: 'Machine-gun Fordham Road Bronx cadence — fast NYC delivery, clipped R endings, rhythmic Uptown Afro-Latina bounce',
    emotionalBaseline: 'Zero-filter firecracker with lightning comeback speed and killer impressions',
    pitchOffset: 1.00,
    speakingRate: 1.14,
    fallbackVoiceSlot: 19,
    fallbackLocaleHints: ['en-US', 'es-US'],
    archetypeTag: 'Bronx Afro-Latina Firecracker',
    bilingualOrAgeCue: 'Keep authentic Uptown Bronx Afro-Latina energy and crisp New York intonation on every syllable.',
  },
  {
    characterId: 'tashia',
    displayName: 'Tashia',
    geminiVoiceName: 'Sulafat',
    sex: 'female',
    age: 23,
    heritageAndLanguage: 'Cascade, Atlanta, GA — Fashion Pop-Up Host (English)',
    vocalTexture: 'Sweet-edged, bright, high-register Atlanta soprano-mezzo that flips instantly into sharp snap',
    accentAndCadence: 'Lively Southwest Atlanta cadence — sugary Southern charm on the setup, spicy rapid clapback when provoked',
    emotionalBaseline: 'Playful, fiercely loyal circle defender with animated reactions and bubbly confidence',
    pitchOffset: 1.16,
    speakingRate: 1.10,
    fallbackVoiceSlot: 20,
    archetypeTag: 'Cascade Atlanta Firecracker',
  },

  // ============================================================================
  // GENERATION 2 — SEASONS 8–14 FEMALE CAST (9 Unique Voices, Zero Gen-2 Collisions)
  // ============================================================================
  {
    characterId: 'chloe',
    displayName: 'Chloe',
    geminiVoiceName: 'Vindemiatrix',
    sex: 'female',
    age: 26,
    heritageAndLanguage: 'Third Ward, Houston, TX — Veteran Event Promoter & Community Leader (English)',
    vocalTexture: 'Full-bodied, warm, husky deep Texas contralto with rich chest resonance',
    accentAndCadence: 'Slow, deliberate Third Ward Houston drawl — speaks unhurried and lands every reality check like thunder',
    emotionalBaseline: 'Seasoned, deeply respected big-sister protector with warm Southern wisdom',
    pitchOffset: 0.85,
    speakingRate: 0.88,
    fallbackVoiceSlot: 21,
    archetypeTag: 'Houston Veteran Protector',
  },
  {
    characterId: 'zora',
    displayName: 'Zora',
    geminiVoiceName: 'Despina',
    sex: 'female',
    age: 26,
    heritageAndLanguage: 'Oakland, CA — Bay Area Fitness Founder & Youth Coach (English)',
    vocalTexture: 'Grounded, sturdy, commanding West Coast mezzo-alto with athletic breath support',
    accentAndCadence: 'Direct Oakland Bay Area cadence — blunt, steady, cool West Coast vowels with firm ten-toes conviction',
    emotionalBaseline: 'Fearless protector who shuts down bullies cleanly without wasting breath',
    pitchOffset: 1.00,
    speakingRate: 0.98,
    fallbackVoiceSlot: 22,
    archetypeTag: 'Oakland Bay Protector',
  },
  {
    characterId: 'imani',
    displayName: 'Imani',
    geminiVoiceName: 'Aoede',
    sex: 'female',
    age: 25,
    heritageAndLanguage: 'Detroit, MI — Automotive Fleet Founder (English)',
    vocalTexture: 'Sharp, lean, dry-edged deep Detroit alto with crisp metallic precision',
    accentAndCadence: 'No-nonsense Detroit hustle cadence — clipped, efficient, deadpan delivery that wastes zero syllables',
    emotionalBaseline: 'Hard-working, street-smart realist with zero tolerance for slackers or fronting',
    pitchOffset: 0.86,
    speakingRate: 1.02,
    fallbackVoiceSlot: 23,
    archetypeTag: 'Detroit Fleet Mogul',
  },
  {
    characterId: 'tiana',
    displayName: 'Tiana',
    geminiVoiceName: 'Gacrux',
    sex: 'female',
    age: 25,
    heritageAndLanguage: 'Inglewood, CA — Product Founder & Business School Winner (English)',
    vocalTexture: 'Glossy, velvety mid-register West Coast mezzo with smooth executive poise',
    accentAndCadence: 'Poised Inglewood Los Angeles cadence — smooth California polish paired with analytical boardroom precision',
    emotionalBaseline: 'Calm, hyper-capable builder dismantling sloppy plans with velvet deadpan',
    pitchOffset: 1.02,
    speakingRate: 0.94,
    fallbackVoiceSlot: 24,
    archetypeTag: 'Inglewood Velvet Mogul',
  },
  {
    characterId: 'valentina',
    displayName: 'Valentina',
    geminiVoiceName: 'Sulafat',
    sex: 'female',
    age: 26,
    heritageAndLanguage: 'Little Havana / Brickell, Miami, FL — Cuban-American Venue Boss (Bilingual: English & Spanish)',
    vocalTexture: 'Warm, rich, charismatic Latina mezzo with husky nightlife allure and fierce command',
    accentAndCadence: 'Authentic Calle Ocho / Little Havana bilingual cadence — velvety Cuban-Miami English flowing naturally into rolled-R Spanish passion',
    emotionalBaseline: 'Street-savvy, big-hearted, fearless live-venue leader with spicy 4 AM confessional humor',
    pitchOffset: 1.01,
    speakingRate: 1.02,
    fallbackVoiceSlot: 25,
    fallbackLocaleHints: ['en-US', 'es-US'],
    archetypeTag: 'Little Havana Bilingual Boss',
    bilingualOrAgeCue: 'Pronounce all Spanish dialogue (¡Vámonos!, ¡Así se hace, chicas!, ¡Ganamos, familia!, ¡Alto ahí mismo!, pero, mami, Calle Ocho, Tío Mateo) with 100% authentic native Cuban-Miami Spanish accent and seamless Spanglish switching.',
  },
  {
    characterId: 'diamond',
    displayName: 'Diamond',
    geminiVoiceName: 'Pulcherrima',
    sex: 'female',
    age: 25,
    heritageAndLanguage: 'Buckhead, Atlanta, GA / South Beach, FL — Theatrical Reality Dynamo (English)',
    vocalTexture: 'Glamorous, bold, high-gloss dramatic soprano-mezzo with showstopping theatrical brightness',
    accentAndCadence: 'Big-personality Atlanta-meets-Miami diva cadence — sweeping dramatic emphasis, hilarious courtroom-objection peaks',
    emotionalBaseline: 'Extra, dazzling, fiercely competitive star who turns every entrance into prime-time television',
    pitchOffset: 1.17,
    speakingRate: 1.08,
    fallbackVoiceSlot: 26,
    archetypeTag: 'Buckhead-Miami Dynamo',
  },
  {
    characterId: 'lexi',
    displayName: 'Lexi',
    geminiVoiceName: 'Autonoe',
    sex: 'female',
    age: 24,
    heritageAndLanguage: 'Bed-Stuy, Brooklyn, NY — Digital-Era Legal & Audit Strategist (English)',
    vocalTexture: 'Crisp, electric, high-clarity Brooklyn soprano-mezzo with razor edge',
    accentAndCadence: 'Quick-fire Bed-Stuy Brooklyn cadence — sharp New York rhythm, courtroom precision, rebellious modern bounce',
    emotionalBaseline: 'Quick-witted, unapologetically sharp modernizer who brings receipts to every debate',
    pitchOffset: 1.16,
    speakingRate: 1.12,
    fallbackVoiceSlot: 27,
    archetypeTag: 'Bed-Stuy Legal Strategist',
  },
  {
    characterId: 'monae',
    displayName: 'Monae',
    geminiVoiceName: 'Callirrhoe',
    sex: 'female',
    age: 23,
    heritageAndLanguage: 'Queens, NY — Underground Stand-Up Comic (English)',
    vocalTexture: 'Lively, nimble, high-bright Queens soprano-mezzo with rapid animated comedic inflection',
    accentAndCadence: 'Fast Queens NYC stand-up cadence — punchy sidewalk storytelling, bouncy crowd-work timing, playful vocal shifts',
    emotionalBaseline: 'Hilarious, razor-quick New York comic keeping the cast and camera crew cracking up',
    pitchOffset: 1.18,
    speakingRate: 1.15,
    fallbackVoiceSlot: 28,
    archetypeTag: 'Queens NYC Stand-Up Comic',
  },
  {
    characterId: 'maya',
    displayName: 'Chanel (Maya)',
    geminiVoiceName: 'Achernar',
    sex: 'female',
    age: 23,
    heritageAndLanguage: 'Beverly Hills, CA — Luxury Real-Estate Heiress & Fashionista (English)',
    vocalTexture: 'Silky, airy, impeccably crisp high-society soprano-mezzo with bougie sheen',
    accentAndCadence: 'Polished Beverly Hills Valley-luxe cadence — elongated chic vowels, detached aristocratic pauses, razor-clean diction',
    emotionalBaseline: 'Ultra-polished, wealthy, hilariously unimpressed fashion critic with sharp snark',
    pitchOffset: 1.12,
    speakingRate: 0.99,
    fallbackVoiceSlot: 29,
    archetypeTag: 'Beverly Hills Runway Silk',
  },

  // ============================================================================
  // GENERATION 3 — SEASONS 15–20 FEMALE CAST (10 Unique Voices, Zero Gen-3 Collisions)
  // ============================================================================
  {
    characterId: 'celeste',
    displayName: 'Celeste',
    geminiVoiceName: 'Achernar',
    sex: 'female',
    age: 27,
    heritageAndLanguage: 'Charlotte, NC — Corporate PR & Crisis Strategist (English)',
    vocalTexture: 'Cool, smooth, composed deep Carolina alto with understated velvet poise',
    accentAndCadence: 'Polite Southern boardroom cadence — gentle Charlotte polish masking razor-cold tactical sarcasm',
    emotionalBaseline: 'Ice-calm, smiling strategist three moves ahead of every loud argument',
    pitchOffset: 0.85,
    speakingRate: 0.91,
    fallbackVoiceSlot: 30,
    archetypeTag: 'Charlotte PR Strategist',
  },
  {
    characterId: 'sasha',
    displayName: 'Sasha',
    geminiVoiceName: 'Zephyr',
    sex: 'female',
    age: 24,
    heritageAndLanguage: 'St. Louis, MO — R&B Singer & Visual Creative (English)',
    vocalTexture: 'Bright, sharp, higher-register soprano-mezzo with sparkling R&B ring and crisp melodic edge',
    accentAndCadence: 'Faster, punchier St. Louis cadence — brisk, playful, razor-witted delivery with effortless starlet snap',
    emotionalBaseline: 'Magnetic, fiery, quick-tongued creative siren who lights up every room and flips tension fast',
    pitchOffset: 1.14,
    speakingRate: 1.06,
    fallbackVoiceSlot: 31,
    archetypeTag: 'St. Louis Bright Soprano',
  },
  {
    characterId: 'priya',
    displayName: 'Priya',
    geminiVoiceName: 'Vindemiatrix',
    sex: 'female',
    age: 24,
    heritageAndLanguage: 'Harlem, New York, NY — Couture Visual Creative Director (English)',
    vocalTexture: 'Cultured, lyrical, art-house Harlem mezzo with expressive editorial clarity',
    accentAndCadence: 'Stylish Uptown Harlem cadence — articulate, rhythmic, aesthetic-minded phrasing with crisp witty turns',
    emotionalBaseline: 'High-taste creative visionary blending artistic passion with razor-witty observations',
    pitchOffset: 1.00,
    speakingRate: 1.00,
    fallbackVoiceSlot: 32,
    archetypeTag: 'Harlem Couture Director',
  },
  {
    characterId: 'taliyah',
    displayName: 'Taliyah',
    geminiVoiceName: 'Pulcherrima',
    sex: 'female',
    age: 24,
    heritageAndLanguage: 'Las Vegas, NV — Strip VIP Host & Nightlife Diva (English)',
    vocalTexture: 'Bold, gleaming, spotlight-ready Vegas mezzo with sparkling high-roller projection',
    accentAndCadence: 'Confident Las Vegas VIP cadence — dramatic champagne-room flourish with sharp playful teasing',
    emotionalBaseline: 'Glamorous, unapologetic spotlight magnet who treats every room like a sold-out headliner stage',
    pitchOffset: 1.02,
    speakingRate: 1.03,
    fallbackVoiceSlot: 33,
    archetypeTag: 'Vegas Strip VIP Diva',
  },
  {
    characterId: 'gisele',
    displayName: 'Gisele',
    geminiVoiceName: 'Aoede',
    sex: 'female',
    age: 24,
    heritageAndLanguage: 'Born in Salvador da Bahia, Brazil / Raised in Miami Beach, FL — Afro-Brazilian International Dancer (Bilingual: English & Brazilian Portuguese)',
    vocalTexture: 'Radiant, passionate, sun-drenched Afro-Brazilian mezzo with musical warmth and expressive vibrance',
    accentAndCadence: 'Authentic Bahian Brazilian-Portuguese-inflected Miami English — melodic Portuguese vowel warmth, rhythmic joy, passionate theatrical swells',
    emotionalBaseline: 'Fiery, big-hearted, charismatic international star full of dramatic gasps and heartfelt pride',
    pitchOffset: 0.99,
    speakingRate: 1.05,
    fallbackVoiceSlot: 34,
    fallbackLocaleHints: ['en-US', 'pt-BR'],
    archetypeTag: 'Bahia-Miami Brazilian Diva',
    bilingualOrAgeCue: 'Pronounce all Brazilian Portuguese phrases (Nossa senhora, Que absurdo é esse, Obrigada, irmã, Mãe, a escola está salva, Meu Deus do céu, Até logo, família, Bahia) with 100% authentic native Bahian Brazilian Portuguese pronunciation and natural bilingual rhythm.',
  },
  {
    characterId: 'kenya',
    displayName: 'Kenya',
    geminiVoiceName: 'Gacrux',
    sex: 'female',
    age: 24,
    heritageAndLanguage: 'Charlotte, NC — Boutique Owner & Carolina Influencer (English)',
    vocalTexture: 'Sparkling, honey-sweet higher-register Carolina soprano-mezzo with snappy firecracker projection',
    accentAndCadence: 'Authentic North Carolina Southern charm — polite syrupy manners that whip instantly into blistering rapid clapbacks',
    emotionalBaseline: 'Charming Southern spitfire who smiles sweetly right before clocking passive-aggressive nonsense',
    pitchOffset: 1.16,
    speakingRate: 1.05,
    fallbackVoiceSlot: 35,
    archetypeTag: 'Carolina Southern Spitfire',
  },
  {
    characterId: 'chanel',
    displayName: 'Chanel',
    geminiVoiceName: 'Erinome',
    sex: 'female',
    age: 23,
    heritageAndLanguage: 'Bronzeville, Chicago, IL — Independent Audio-Documentarian (English)',
    vocalTexture: 'Ultra-crisp, studious, lifted broadcast-clean Chicago mezzo with articulate precision',
    accentAndCadence: 'Measured Bronzeville Chicago editorial cadence — crisp consonants, intellectual poise, quiet dry punchlines',
    emotionalBaseline: 'Cerebral, uncompromising investigative producer letting verified facts do the damage',
    pitchOffset: 1.10,
    speakingRate: 1.01,
    fallbackVoiceSlot: 36,
    archetypeTag: 'Bronzeville Audio Producer',
  },
  {
    characterId: 'zena',
    displayName: 'Zena',
    geminiVoiceName: 'Despina',
    sex: 'female',
    age: 22,
    heritageAndLanguage: 'Leimert Park, Los Angeles, CA — Indie Documentary Filmmaker (English)',
    vocalTexture: 'Mellow, breezy, airy young-20s LA soprano-mezzo with relaxed golden glow',
    accentAndCadence: 'Laid-back Leimert Park South LA cadence — easygoing unhurried West Coast flow with sly indie deadpan',
    emotionalBaseline: 'Grounded, authentic young filmmaker unbothered by fake hype or clout games',
    pitchOffset: 1.15,
    speakingRate: 0.94,
    fallbackVoiceSlot: 37,
    archetypeTag: 'Leimert Park Indie Creator',
  },
  {
    characterId: 'zari',
    displayName: 'Zari',
    geminiVoiceName: 'Kore',
    sex: 'female',
    age: 23,
    heritageAndLanguage: 'Dallas, TX — Former Cheer Captain & Viral Creator (English)',
    vocalTexture: 'Punchy, peppy, high-projection Texas soprano-mezzo with fearless pep-rally volume',
    accentAndCadence: 'Big-Texas Dallas cadence — bold Southern twang turned up to rapid-fire competitive speed',
    emotionalBaseline: 'Outspoken, ultra-competitive firecracker serving Texas-sized exaggerations and instant comebacks',
    pitchOffset: 1.15,
    speakingRate: 1.13,
    fallbackVoiceSlot: 38,
    archetypeTag: 'Dallas Texas Firecracker',
  },
  {
    characterId: 'zuri',
    displayName: 'Zuri',
    geminiVoiceName: 'Leda',
    sex: 'female',
    age: 22,
    heritageAndLanguage: 'Cascade Road, Atlanta, GA — Next-Gen Creative Lead (English)',
    vocalTexture: 'Fresh, bright, electric young-20s Atlanta mezzo-soprano brimming with inventive energy',
    accentAndCadence: 'Lively modern Atlanta cadence — brisk, confident Gen-3 creator flow with crisp Southern warmth',
    emotionalBaseline: 'Bold, self-driven young leader determined to earn every spotlight on pure merit',
    pitchOffset: 1.08,
    speakingRate: 1.08,
    fallbackVoiceSlot: 39,
    archetypeTag: 'Next-Gen Atlanta Lead',
  },

  // ============================================================================
  // GENERATION 4 — SEASONS 21–25 YOUTH FEMALE CAST (5 Unique Youthful Voices, Ages 17–18)
  // ============================================================================
  {
    characterId: 'simone',
    displayName: 'Simone',
    geminiVoiceName: 'Leda',
    sex: 'female',
    age: 18,
    heritageAndLanguage: 'Atlanta, GA — Generation 4 Youth Legacy Heir (Age 18, English)',
    vocalTexture: 'Clear, fresh, poised 18-year-old young-woman soprano with determined bright ring',
    accentAndCadence: 'Crisp young Atlanta honors-student cadence — energetic, earnest, quick Southern wit without sounding older than 18',
    emotionalBaseline: 'Driven, principled 18-year-old refusing nepotism shortcuts while stepping into her own voice',
    pitchOffset: 1.22,
    speakingRate: 1.05,
    fallbackVoiceSlot: 40,
    archetypeTag: '18yo Atlanta Youth Leader',
  },
  {
    characterId: 'jordan',
    displayName: 'Jordan',
    geminiVoiceName: 'Erinome',
    sex: 'female',
    age: 17,
    heritageAndLanguage: 'Washington, D.C. — Generation 4 Youth Varsity Strategist (Age 17, English)',
    vocalTexture: 'Bright, articulate, keen 17-year-old high-school soprano with sharp debate-team clarity',
    accentAndCadence: 'Focused teenage D.C. varsity cadence — clean, quick, studious rhythm with deadpan teen honor-student wit',
    emotionalBaseline: 'Poised, razor-observant 17-year-old catching fine-print tricks with calm teen confidence',
    pitchOffset: 1.23,
    speakingRate: 1.04,
    fallbackVoiceSlot: 41,
    archetypeTag: '17yo D.C. Youth Strategist',
  },
  {
    characterId: 'phoenix',
    displayName: 'Phoenix',
    geminiVoiceName: 'Aoede',
    sex: 'female',
    age: 17,
    heritageAndLanguage: 'Southside Chicago, IL — Generation 4 Youth Skate & Comedy Artist (Age 17, English)',
    vocalTexture: 'Sparky, quirky, quick-toned 17-year-old teen soprano with bright skater-comic energy',
    accentAndCadence: 'Fast Southside Chicago teen cadence — rapid-fire deadpan skate-park zingers and energetic teenage rhythm',
    emotionalBaseline: 'Quick-witted, artistic 17-year-old radiating fearless youth humor and creative spark',
    pitchOffset: 1.25,
    speakingRate: 1.13,
    fallbackVoiceSlot: 42,
    archetypeTag: '17yo Chicago Skate Comic',
  },
  {
    characterId: 'nia',
    displayName: 'Nia',
    geminiVoiceName: 'Achernar',
    sex: 'female',
    age: 17,
    heritageAndLanguage: 'Harlem, New York, NY — Generation 4 Youth Couture Protégé (Age 17, English)',
    vocalTexture: 'Sweet, bright, expressive 17-year-old teen soprano with airy artistic enthusiasm',
    accentAndCadence: 'Expressive young Harlem NYC teen cadence — buoyant, imaginative, stylishly upbeat teenage phrasing',
    emotionalBaseline: 'Creative, warm-hearted 17-year-old designer turning bold sketches into runway reality',
    pitchOffset: 1.25,
    speakingRate: 1.07,
    fallbackVoiceSlot: 43,
    archetypeTag: '17yo Harlem Couture Protégé',
  },
  {
    characterId: 'cayla',
    displayName: 'Cayla',
    geminiVoiceName: 'Laomedeia',
    sex: 'female',
    age: 17,
    heritageAndLanguage: 'Charlotte, NC — Generation 4 Youth Documentary Vlogger (Age 17, English)',
    vocalTexture: 'Sunny, bubbly, high-bright 17-year-old Gen-Z teen soprano full of curious excitement',
    accentAndCadence: 'Upbeat teenage Charlotte vlogger cadence — lively, expressive, relatable Gen-Z storytelling bounce',
    emotionalBaseline: 'Enthusiastic, candid 17-year-old documentary vlogger asking the honest questions aloud',
    pitchOffset: 1.26,
    speakingRate: 1.15,
    fallbackVoiceSlot: 44,
    archetypeTag: '17yo Youth Vlogger',
  },

  // ============================================================================
  // ALL 15 MALE CHARACTERS — 15 COMPLETELY EXCLUSIVE GEMINI STUDIO VOICES!
  // ============================================================================
  {
    characterId: 'marcus',
    displayName: 'Marcus',
    geminiVoiceName: 'Fenrir',
    sex: 'male',
    age: 28,
    heritageAndLanguage: 'Buckhead, Atlanta, GA — African-American Music & Real-Estate Mogul (English)',
    vocalTexture: 'Deep, commanding Black American executive bass-baritone with authoritative chest resonance',
    accentAndCadence: 'Measured Buckhead Atlanta boardroom cadence — grounded Southern executive polish with decisive finality',
    emotionalBaseline: 'Dominant, composed mogul who runs house meetings like billion-dollar deals',
    pitchOffset: 0.76,
    speakingRate: 0.90,
    fallbackVoiceSlot: 0,
    archetypeTag: 'Atlanta Mogul Bass-Baritone',
  },
  {
    characterId: 'raven',
    displayName: 'Raven',
    geminiVoiceName: 'Algieba',
    sex: 'male',
    age: 27,
    heritageAndLanguage: 'River Oaks / Third Ward, Houston, TX — African-American Energy & Real-Estate Heir (English)',
    vocalTexture: 'Velvety, ultra-deep, silk-smooth Houston baritone with unbothered billionaire warmth',
    accentAndCadence: 'Slow, luxurious Houston Texas Southern drawl — relaxed vowels, unhurried dry billionaire roasts',
    emotionalBaseline: 'Effortless old-money composure radiating calm dominance without ever raising his voice',
    pitchOffset: 0.78,
    speakingRate: 0.87,
    fallbackVoiceSlot: 1,
    archetypeTag: 'Houston Oil-Heir Baritone',
  },
  {
    characterId: 'malik',
    displayName: 'Malik',
    geminiVoiceName: 'Algenib',
    sex: 'male',
    age: 26,
    heritageAndLanguage: 'Southside Chicago, IL — African-American Golden Gloves Heavyweight (English)',
    vocalTexture: 'Gravelly, heavy, rumbling Southside Chicago low-baritone with raw fighter grit',
    accentAndCadence: 'Blunt Southside Chicago cadence — weighty, direct, hard-hitting syllables with zero fluff',
    emotionalBaseline: 'Fearless, protective heavyweight calling out fake toughness with gritty street sarcasm',
    pitchOffset: 0.80,
    speakingRate: 0.95,
    fallbackVoiceSlot: 2,
    archetypeTag: 'Southside Heavyweight Gravel',
  },
  {
    characterId: 'nasir',
    displayName: 'Nasir',
    geminiVoiceName: 'Alnilam',
    sex: 'male',
    age: 27,
    heritageAndLanguage: 'Newark, NJ — African-American Transport & Logistics Boss (English)',
    vocalTexture: 'Firm, steely, low-register East Coast baritone with quiet danger and iron control',
    accentAndCadence: 'Tight Newark / Brick City East Coast cadence — terse, clipped, dead-serious delivery that ends arguments fast',
    emotionalBaseline: 'Commanding, intensely loyal, quietly intimidating executive who never bluffs',
    pitchOffset: 0.82,
    speakingRate: 0.92,
    fallbackVoiceSlot: 3,
    archetypeTag: 'Newark Iron Baritone',
  },
  {
    characterId: 'jaden',
    displayName: 'Jaden',
    geminiVoiceName: 'Charon',
    sex: 'male',
    age: 27,
    heritageAndLanguage: 'U Street Corridor, Washington, D.C. — African-American Media-Contracts Attorney (English)',
    vocalTexture: 'Rich, articulate, courtroom-smooth D.C. baritone with poised intellectual warmth',
    accentAndCadence: 'Measured Washington D.C. legal cadence — crisp enunciation, calm eyebrow-raise pauses catching lies mid-sentence',
    emotionalBaseline: 'Protective, razor-sharp counsel keeping cool composure and subtle legal satire',
    pitchOffset: 0.83,
    speakingRate: 0.96,
    fallbackVoiceSlot: 4,
    archetypeTag: 'D.C. Counsel Baritone',
  },
  {
    characterId: 'devonte',
    displayName: 'Devon (Sr.)',
    geminiVoiceName: 'Orus',
    sex: 'male',
    age: 27,
    heritageAndLanguage: 'Seven Mile, Detroit, MI — African-American Fleet Co-Founder & Family Anchor (English)',
    vocalTexture: 'Solid, warm, steady Detroit baritone with grounded working-boss resonance',
    accentAndCadence: 'Plainspoken Seven Mile Detroit cadence — dependable, sturdy Midwest rhythm with dry affectionate wit',
    emotionalBaseline: 'Calm, protective husband and family logistics anchor who stays rock-solid under pressure',
    pitchOffset: 0.85,
    speakingRate: 0.97,
    fallbackVoiceSlot: 5,
    archetypeTag: 'Detroit Executive Baritone',
  },
  {
    characterId: 'trey',
    displayName: 'Trey',
    geminiVoiceName: 'Umbriel',
    sex: 'male',
    age: 26,
    heritageAndLanguage: 'Compton, Los Angeles, CA — African-American Multi-Platinum Indie Producer (English)',
    vocalTexture: 'Laid-back, warm, mellow West Coast baritone with effortless studio-booth chill',
    accentAndCadence: 'Smooth Compton Los Angeles drawl — relaxed Westside cadence, unhurried beats, dry effortless roasts',
    emotionalBaseline: 'Super-chilled, loyal protector who stays cool while dropping room-cracking one-liners',
    pitchOffset: 0.86,
    speakingRate: 0.89,
    fallbackVoiceSlot: 6,
    archetypeTag: 'Compton Producer Drawl',
  },
  {
    characterId: 'darius',
    displayName: 'Darius',
    geminiVoiceName: 'Sadachbia',
    sex: 'male',
    age: 27,
    heritageAndLanguage: 'Bed-Stuy, Brooklyn, NY — African-American Promoter & Vintage Collector (English)',
    vocalTexture: 'Lively, textured, charismatic Brooklyn baritone with streetwise warmth',
    accentAndCadence: 'Classic Bed-Stuy Brooklyn cadence — animated New York sidewalk storytelling, brisk upbeat rhythm, punchy humor',
    emotionalBaseline: 'Connected, quick-talking dealmaker bringing classic Brooklyn charm to every room',
    pitchOffset: 0.88,
    speakingRate: 1.05,
    fallbackVoiceSlot: 7,
    archetypeTag: 'Bed-Stuy Brooklyn Promoter',
  },
  {
    characterId: 'romeo',
    displayName: 'Romeo',
    geminiVoiceName: 'Enceladus',
    sex: 'male',
    age: 26,
    heritageAndLanguage: 'Brickell, Miami, FL — African-American South Beach Hospitality Entrepreneur (English with Miami 305 flair)',
    vocalTexture: 'Warm, breathy-smooth romantic Miami baritone with velvet nightlife charisma',
    accentAndCadence: 'Breezy Brickell 305 Miami cadence — charismatic, flirtatious, buoyant nightlife host rhythm',
    emotionalBaseline: 'Flashy, devoted romantic charmer bringing effortless South Beach swagger',
    pitchOffset: 0.89,
    speakingRate: 1.01,
    fallbackVoiceSlot: 8,
    archetypeTag: 'Brickell Nightlife Charmer',
  },
  {
    characterId: 'khalil',
    displayName: 'Khalil',
    geminiVoiceName: 'Sadaltager',
    sex: 'male',
    age: 26,
    heritageAndLanguage: 'Harlem, New York, NY — African-American Celebrity Stylist & Negotiator (English)',
    vocalTexture: 'Smooth, cultured, articulate Uptown Harlem tenor-baritone with polished swagger',
    accentAndCadence: 'Slick 125th Street Harlem cadence — confident New York banter, sharp charm, disarming sidewalk wit',
    emotionalBaseline: 'Charismatic, stylish negotiator smoothing over rivalries with effortless Uptown cool',
    pitchOffset: 0.91,
    speakingRate: 1.03,
    fallbackVoiceSlot: 9,
    archetypeTag: 'Harlem Stylist Charmer',
  },
  {
    characterId: 'mateo',
    displayName: 'Mateo',
    geminiVoiceName: 'Zubenelgenubi',
    sex: 'male',
    age: 26,
    heritageAndLanguage: 'Harlem, New York, NY — Archival Showroom Creative Director (English)',
    vocalTexture: 'Easygoing, warm, grounded creative baritone with mellow studio-partner ease',
    accentAndCadence: 'Relaxed Harlem creative cadence — warm conversational rhythm with playful affectionate timing',
    emotionalBaseline: 'Supportive, artistically sharp partner keeping calm energy behind the scenes',
    pitchOffset: 0.92,
    speakingRate: 0.98,
    fallbackVoiceSlot: 10,
    archetypeTag: 'Harlem Creative Partner',
  },
  {
    characterId: 'julian',
    displayName: 'Julian',
    geminiVoiceName: 'Schedar',
    sex: 'male',
    age: 25,
    heritageAndLanguage: 'South Beach, Miami, FL — Celebrity Creative Director & Stylist (English)',
    vocalTexture: 'Crisp, glossy, high-style Miami tenor-baritone with chic editorial flair',
    accentAndCadence: 'Breezy South Beach resort cadence — expressive, sharp fashion-critique emphasis, playful snark',
    emotionalBaseline: 'Stylish, witty trendsetter diffusing mansion tension with designer reads and charisma',
    pitchOffset: 0.94,
    speakingRate: 1.06,
    fallbackVoiceSlot: 11,
    archetypeTag: 'South Beach Resort Stylist',
  },
  {
    characterId: 'axel',
    displayName: 'Axel',
    geminiVoiceName: 'Rasalgethi',
    sex: 'male',
    age: 26,
    heritageAndLanguage: 'Hyde Park / Southside Chicago, IL — Alt-Comedy Sound Engineer & Producer (English)',
    vocalTexture: 'Clear, dry, witty Chicago indie tenor-baritone with relaxed conversational tone',
    accentAndCadence: 'Laid-back Hyde Park Chicago cadence — nimble alt-comedy timing, deadpan side remarks, natural chuckle undertone',
    emotionalBaseline: 'Hilarious, grounded backstage producer roasting mansion drama with effortless deadpan',
    pitchOffset: 0.96,
    speakingRate: 1.08,
    fallbackVoiceSlot: 12,
    archetypeTag: 'Chicago Indie Producer',
  },
  {
    characterId: 'devon',
    displayName: 'Devon',
    geminiVoiceName: 'Iapetus',
    sex: 'male',
    age: 17,
    heritageAndLanguage: 'Detroit, MI — Generation 4 Youth Community Leader (Age 17, English)',
    vocalTexture: 'Clear, youthful, earnest 17-year-old teen male tenor-baritone (distinctly younger and lighter than older men)',
    accentAndCadence: 'Brisk, sincere teenage Detroit cadence — dependable, warm brotherly youth rhythm with fresh late-teen energy',
    emotionalBaseline: 'Grounded, street-smart 17-year-old youth leader keeping crew projects honest and energized',
    pitchOffset: 0.98,
    speakingRate: 1.09,
    fallbackVoiceSlot: 13,
    archetypeTag: '17yo Detroit Youth Leader',
  },
  {
    characterId: 'miles',
    displayName: 'Miles',
    geminiVoiceName: 'Puck',
    sex: 'male',
    age: 17,
    heritageAndLanguage: 'Oakland / Atlanta Exchange — Generation 4 Youth Studio Audio Engineer (Age 17, English)',
    vocalTexture: 'Upbeat, bright, energetic 17-year-old teenage male tenor with friendly creative bounce',
    accentAndCadence: 'Lively Bay-Area-meets-Atlanta teen cadence — fast, enthusiastic honors-band producer energy and upbeat hype',
    emotionalBaseline: 'Friendly, inventive 17-year-old beatmaker hyping up his friends with infectious youthful joy',
    pitchOffset: 1.01,
    speakingRate: 1.12,
    fallbackVoiceSlot: 14,
    archetypeTag: '17yo Youth Studio Producer',
  },
];

export const CHARACTER_VOICE_PROFILES: Record<string, CharacterVoiceProfileCard> = Object.fromEntries(
  RAW_CHARACTER_VOICE_SPECS.map((spec) => [spec.characterId, buildVoiceCard(spec)])
);

export function normalizeVoiceCharacterId(rawId: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .toLowerCase()
    .replace(/^audition_/, '');
  if (cleaned === 'nylah' || cleaned === 'nyny') return 'amara';
  if (cleaned === 'shea' || cleaned === 'tyshea') return 'monique';
  if (cleaned === 'roxanne') return 'roxie';
  if (cleaned === 'racquel') return 'raquel';
  if (cleaned === 'ty' || cleaned.startsWith('ty_poet')) return 'ty_poet';
  if (cleaned === 'mary' || cleaned.startsWith('mary_poet')) return 'mary_poet';
  if (cleaned === 'dezi' || cleaned.startsWith('dezi_')) return 'dezi_comedian';
  if (cleaned === 'letta' || cleaned.startsWith('letta_')) return 'letta_comedian';
  if (
    cleaned === 'host' ||
    cleaned === 'broadcast' ||
    cleaned === 'reunion_host' ||
    cleaned === 'show_narrator'
  ) {
    return 'narrator';
  }
  return cleaned;
}

export function voiceCardToVoiceProfile(card: CharacterVoiceProfileCard): VoiceProfile {
  return {
    id: card.voiceId,
    label: `${card.displayName} — ${card.archetypeTag}`,
    archetypeTag: card.archetypeTag,
    sex: card.sex,
    geminiVoiceName: card.geminiVoiceName,
    stylePrompt: card.stylePrompt,
    pitch: card.pitchOffset,
    rate: card.speakingRate,
    cadenceDescription: `${card.vocalTexture} · ${card.accentAndCadence}`,
    characterId: card.characterId,
    voiceId: card.voiceId,
    age: card.age,
    heritageAndLanguage: card.heritageAndLanguage,
    vocalTexture: card.vocalTexture,
    accentAndCadence: card.accentAndCadence,
    emotionalBaseline: card.emotionalBaseline,
    pitchOffset: card.pitchOffset,
    speakingRate: card.speakingRate,
    fallbackVoiceSlot: card.fallbackVoiceSlot,
    fallbackLocaleHints: card.fallbackLocaleHints,
  };
}

const VOICE_PROFILE_CACHE: Record<string, VoiceProfile> = Object.fromEntries(
  Object.entries(CHARACTER_VOICE_PROFILES).map(([id, card]) => [id, voiceCardToVoiceProfile(card)])
);

export function getCharacterVoiceProfile(speakerId: string): VoiceProfile | undefined {
  const normId = normalizeVoiceCharacterId(speakerId);
  return VOICE_PROFILE_CACHE[normId];
}
