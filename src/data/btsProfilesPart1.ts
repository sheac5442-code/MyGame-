import { BtsCharacterDossier } from '../types/behindTheScenes';

/**
 * BEHIND THE SCENES: THE UNTOLD STORIES — CHARACTER DOSSIERS (PART 1)
 * Covers all 7 Featured Group Women (Nylah, Zena, Jayda, Nyx, Luna, Priya, Saige)
 * plus Founding Generation 1 Icons (Carmen, Tyshea, Keisha, Roxy, Brielle, Tatiana).
 *
 * Canon Discipline: Established game facts are explicitly listed under `establishedCanonFacts`.
 * Supplemental documentary insights expand psychology without contradicting any season 1-25 canon.
 */
export const BTS_DOSSIERS_PART_1: BtsCharacterDossier[] = [
  {
    characterId: 'amara',
    displayName: 'Nylah "Nyny"',
    moniker: 'The Deal Table Hustler',
    generation: 1,
    eraLabel: 'Featured Group Lead · Gen 1 Legend · Family 1 Matriarch',
    hometown: 'Seven Mile, Detroit, MI',
    featuredGroupMember: true,
    establishedCanonFacts: [
      'Generation 1 founding dealmaker from Seven Mile, Detroit who turned tight Season 1 budgets into sponsorships and ownership.',
      'Married to Detroit fleet co-founder Devon (Family 1 · The Trendsetters); devoted mother to Amiyah and Tyler.',
      'Leads the 7-woman Empire Project coalition in Cutscenes 1–6 alongside Zena, Jayda, Nyx, Luna, Priya, and Saige.',
      'Mentors Detroit Next-Chapter protégé Devon Jr. in Seasons 21–25.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Nylah’s established Detroit canon.',
    lifeBeforeGame:
      'Before any camera ever caught her orange puffer in a crystal foyer, Nylah ran pop-up vendor booths and freight contracts off Seven Mile with two cracked phones and a notebook held together by hair ties. She learned how to price a room by watching landlords raise rent on her aunts’ salons overnight.',
    upbringingAndChildhood:
      'Raised in a loud, resourceful Detroit household where bills got paid first and excuses got laughed out of the kitchen. Watching adults hustle double shifts taught her early that charm opens a door, but paperwork keeps your name on the lease.',
    familyRelationships:
      'Devon is her calm anchor—the only person who can tell her to put the phone face-down at 11 PM without catching smoke. Raising Amiyah and Tyler changed every business risk she takes; she refuses to build an empire her kids only see from across a velvet rope.',
    personality:
      'Direct, magnetic, protective, and allergic to fake urgency. She speaks like a boss who still remembers the exact price of gas when her tank was on E.',
    insecurities:
      'Quietly wonders if moving into glass towers made her too guarded to enjoy a win without waiting for the audit or betrayal right behind it.',
    biggestFears:
      'Signing a deal that looks glamorous on television while quietly handing somebody else control over her family’s future.',
    ambitions:
      'Turning Baddies to Boardrooms ownership into generational Detroit logistics, fashion, and real estate equity that outlives every trend cycle.',
    emotionalStruggles:
      'Carrying the weight of keeping seven strong-willed women aligned in the boardroom while absorbing heat from people who mistake her standards for bossiness.',
    strengths: ['Contract intuition', 'Crisis composure', 'Fierce loyalty to her circle', 'Turning chaos into revenue'],
    weaknesses: ['Over-controlling when stressed', 'Slow to forgive hidden agendas', 'Hides exhaustion behind bravado'],
    personalBoundaries:
      'Never bring her children into house drama, never negotiate behind her back while eating at her table, and never mistake politeness for weakness.',
    trustIssues:
      'Rooted in watching early Detroit partners disappear when invoices got heavy—then hardened permanently after Nyx’s secret phone call shook the Empire Project.',
    friendships:
      'Day-one bond with Carmen and Tyshea; big-sister respect with Priya and Saige; stormy-but-real affection for Jayda’s honesty.',
    rivalries:
      'Clashes hard with anyone who flashes empty clout or tries to lowball the house—especially predatory outside bidders and sneaky insiders.',
    whatMakesThemAngry:
      'People talking big in group meetings and disappearing when it is time to deliver receipts.',
    whatMakesThemEmotional:
      'Hearing Amiyah and Tyler brag about their mom at school, or seeing young Detroit girls realize they belong in boardrooms too.',
    whatMakesThemLaugh:
      'Jayda refusing to attend any meeting without hot food, and Devon impersonating her “boardroom voice” at home.',
    whatTheyHide:
      'She still keeps a laminated copy of her very first bounced vendor check inside her designer tote so she never forgets what desperation feels like.',
    whatTheyRegret:
      'Snapping at Luna during the first week before realizing how hard Luna had fought just to reach the elevator.',
    whatTheyWishPeopleUnderstood:
      'Being tough at the table isn’t about ego—it’s the armor that kept seven women from getting robbed in daylight.',
    howExperiencesShapeDecisions:
      'Every contract clause she demands is named after a lesson she already paid for the hard way in Detroit.',
    howTheyChangeAcrossSeasons:
      'Evolves from a street-sharp solo hustler guarding her corner into a patient matriarch who delegates power to the Next Chapter without losing her edge.',
    confessionalTitle: 'The Weight of the Orange Puffer',
    confessionalSeasonRef: 'After Season 1 · Cutscene 5 & Season 7 Finale',
    confessionalQuotePreview:
      '"Everybody loves the clip of me walking out the SUV. Nobody saw me throwing up in the parking garage ten minutes earlier."',
    confessionalBeats: [
      {
        id: 'bts_conf_amara_1',
        speakerId: 'amara',
        speakerDisplayName: 'Nylah "Nyny"',
        text: 'Let’s be real since the red light is already on. Everybody loves the slow-motion clip of me stepping out that black SUV looking like a million bucks.',
        cameraDirection: 'TIGHT CONFESSIONAL MEDIUM — Warm rim light catches Nylah leaning forward.',
        characterAction: 'Nylah adjusts her orange blazer cuff and looks dead into the lens.',
        facialExpression: 'Dry half-smile mixed with real candor.',
        emotion: 'confident',
        gesture: 'leaning_in',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'luxury',
        backgroundSound: 'Quiet studio room tone, distant air conditioning hum.',
      },
      {
        id: 'bts_conf_amara_2',
        speakerId: 'amara',
        speakerDisplayName: 'Nylah "Nyny"',
        text: 'What they didn’t film was me sitting in the back seat two blocks away, hands shaking so bad I couldn’t open my water bottle, praying Devon didn’t notice.',
        cameraDirection: 'SLOW PUSH-IN — Tightens toward Nylah’s eyes.',
        characterAction: 'She drops the boss posture and clasps both hands together.',
        facialExpression: 'Unfiltered vulnerability breaking through.',
        emotion: 'suspicious',
        gesture: 'idle',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'emotional',
      },
      {
        id: 'bts_conf_amara_3',
        speakerId: 'amara',
        speakerDisplayName: 'Nylah "Nyny"',
        text: 'And when I found out somebody at our own table was taking midnight calls behind closed doors? Baby, that didn’t just hurt my pride. That threatened my kids’ future.',
        cameraDirection: 'HOLD TIGHT — Dramatic shadow shift across studio wall.',
        characterAction: 'Nylah taps the arm of the velvet chair sharply.',
        facialExpression: 'Steel-jawed intensity.',
        emotion: 'angry',
        gesture: 'clapping_back',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'tension',
      },
      {
        id: 'bts_conf_amara_4',
        speakerId: 'amara',
        speakerDisplayName: 'Nylah "Nyny"',
        text: 'Do I trust everybody in this room today? Hell no. Do I love Jayda’s loud mouth, Zena’s eye, and Carmen’s spine anyway? Yeah. Just don’t ask me to sign blind.',
        cameraDirection: 'PULL BACK — Nylah smirks as camera widens.',
        characterAction: 'She leans back comfortably with a sharp Detroit smirk.',
        facialExpression: 'Amused, unshaken executive calm.',
        emotion: 'amused',
        gesture: 'hands_on_hips',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'triumph',
        sceneTransition: 'SMASH CUT TO ARCHIVE STAMP',
      },
    ],
    confessionalEndingRevelation:
      'Nylah quietly paid off the deposit for the Empire Project’s backup studio out of her own Detroit freight savings before the investors ever offered a dime.',
  },
  {
    characterId: 'zena',
    displayName: 'Zena',
    moniker: 'The Human-First Luxury Visionary',
    generation: 3,
    eraLabel: 'Featured Group Visionary · Family 2 Matriarch · Gen 3 Heart',
    hometown: 'Leimert Park, Los Angeles, CA / Harlem, NY',
    featuredGroupMember: true,
    establishedCanonFacts: [
      'Featured in the 7-woman Empire Project cutscenes advocating luxury beauty, lifestyle margins, and elevated branding.',
      'Clashed with Luna in Cutscene 3 over luxury vs. disruptive positioning.',
      'Married to Harlem showroom partner Mateo (Family 2 · The Creative Spirits); mother to daughter Zayla.',
      'Key Generation 3 filmmaker and creative voice across Seasons 15–20 and 24–25.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Zena’s established Leimert Park and Harlem canon.',
    lifeBeforeGame:
      'Zena grew up styling editorial lookbooks on borrowed studio time between Leimert Park and Harlem, sleeping on garment bags between showroom drops while rich clients took credit for her mood boards.',
    upbringingAndChildhood:
      'Raised around artists, tailors, and fiercely proud West Coast creatives who taught her that presentation is never shallow—it is how the world decides whether to respect your invoice.',
    familyRelationships:
      'Mateo is her creative mirror and peaceful harbor; together they raise Zayla to believe beauty and intellect live in the same sentence.',
    personality:
      'Poised, razor-sharp, aesthetically obsessive, and unexpectedly witty once you get past her immaculate composure.',
    insecurities:
      'Hates being dismissed as “just the pretty glam girl” when she actually reads profit margins faster than half the investors.',
    biggestFears:
      'Building a brand that looks cheap or rushed just to chase viral noise.',
    ambitions:
      'Establishing a Black-owned luxury lifestyle and documentary house that commands Paris and Melrose prices on its own terms.',
    emotionalStruggles:
      'Balancing perfectionism with grace when teammates want to move fast and break things.',
    strengths: ['Visual authority', 'Brand valuation', 'Calm under fire', 'Protective loyalty once earned'],
    weaknesses: ['Can sound condescending when irritated', 'Holds onto first impressions too long', 'Struggles to admit when she misjudged someone'],
    personalBoundaries:
      'Never talk over her mid-sentence, never touch her lookbook samples without asking, and never call luxury “frivolous.”',
    trustIssues:
      'Burned by a former showroom backer who copied her olive couture capsule line verbatim and left her name off the press release.',
    friendships:
      'Deep creative shorthand with Priya and Chanel; warm sisterhood with Nylah; surprisingly genuine respect for Luna after their clash.',
    rivalries:
      'Early philosophical sparks with Luna in the boardroom; zero patience for sloppy copycats or fake influencers.',
    whatMakesThemAngry:
      'Being interrupted by people who didn’t do the homework—and Jayda eating crunchy snacks next to white silk.',
    whatMakesThemEmotional:
      'Seeing Zayla sketch outfits at the kitchen island next to Mateo.',
    whatMakesThemLaugh:
      'Jayda’s unfiltered facial expressions during boring corporate pitches.',
    whatTheyHide:
      'She secretly re-wrote Luna’s disruptive pitch deck at 2 AM the night after their argument so Luna wouldn’t get embarrassed in front of the investors.',
    whatTheyRegret:
      'Letting pride turn a smart business debate with Luna into a cold standoff in front of the whole table.',
    whatTheyWishPeopleUnderstood:
      'High standards are a form of self-respect, not snobbery.',
    howExperiencesShapeDecisions:
      'Refuses to shrink her price tag after seeing how fast the industry exploits women who discount themselves.',
    howTheyChangeAcrossSeasons:
      'Softens her perfectionist armor into true mentorship—learning that raw human storytelling beats sterile polish every time.',
    confessionalTitle: 'Expensive Doesn’t Mean Soft',
    confessionalSeasonRef: 'After Cutscene 3 & Season 18',
    confessionalQuotePreview:
      '"I didn’t fight Luna because I hated her idea. I fought her because the investors would have eaten it alive without a luxury wrapper."',
    confessionalBeats: [
      {
        id: 'bts_conf_zena_1',
        speakerId: 'zena',
        speakerDisplayName: 'Zena',
        text: 'Let’s clear the air about me checking my lip gloss in the mirror before walking into that tower. Yes, I looked good. No, that doesn’t mean I wasn’t calculating gross margins in my head.',
        cameraDirection: 'CRISP MEDIUM CLOSE-UP — Olive couture pops against dark velvet.',
        characterAction: 'Zena tilts her chin slightly with cool precision.',
        facialExpression: 'Poised, slyly amused.',
        emotion: 'confident',
        gesture: 'hair_flip',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'luxury',
        backgroundSound: 'Soft studio ambience, faint camera shutter click.',
      },
      {
        id: 'bts_conf_zena_2',
        speakerId: 'zena',
        speakerDisplayName: 'Zena',
        text: 'Everybody thought I went at Luna out of ego. Truth? I liked her disruption angle. What scared me was watching a brilliant Black woman walk into a venture room without numbers bulletproof enough to survive three skeptical suits.',
        cameraDirection: 'SLOW PUSH-IN — Softens the framing.',
        characterAction: 'Zena uncrosses her arms and speaks softly.',
        facialExpression: 'Honest, reflective warmth.',
        emotion: 'suspicious',
        gesture: 'leaning_in',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'emotional',
      },
      {
        id: 'bts_conf_zena_3',
        speakerId: 'zena',
        speakerDisplayName: 'Zena',
        text: 'And Jayda? Love her to death, swear I do—but if she asks me if we’re “auditioning for a divorce” one more time during a valuation meeting, I’m confiscating her breakfast plate myself.',
        cameraDirection: 'HOLD MEDIUM — Zena breaks into a genuine laugh.',
        characterAction: 'She shakes her head laughing, breaking her stoic pose.',
        facialExpression: 'Warm, infectious laughter.',
        emotion: 'laughing',
        gesture: 'idle',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'triumph',
        sceneTransition: 'FADE TO BLACK',
      },
    ],
    confessionalEndingRevelation:
      'Zena stayed up until 2:30 AM combining her luxury margins with Luna’s disruptive pitch before the Investor Showdown—and never asked for credit.',
  },
  {
    characterId: 'jayda',
    displayName: 'Jayda',
    moniker: 'The Unfiltered Truth-Teller',
    generation: 1,
    eraLabel: 'Featured Group Wildcard · Gen 1 Original · Family 8 Matriarch',
    hometown: 'The Bronx, NY',
    featuredGroupMember: true,
    establishedCanonFacts: [
      'Generation 1 original known for distressed Bronx denim, razor-fast comedic timing, and calling out fake corporate talk on sight.',
      'Featured in Cutscenes 1–6 delivering the most quotable reality checks (“Can we build something that pays weekly?”).',
      'Anchors Family 8 (The Classic Tight-Knit Crew) with practical love and quick wit.',
      'Stands shoulder to shoulder with Carmen, Nylah, Saige, Nyx, and Keisha across Seasons 1–7.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Jayda’s established Bronx canon.',
    lifeBeforeGame:
      'Grew up in a bustling Bronx apartment where if you didn’t speak fast, you didn’t get heard—and if you couldn’t spot a scam in thirty seconds, you lost your rent money.',
    upbringingAndChildhood:
      'Learned humor as both shield and radar. Making the room laugh was how she broke tension before fights went too far—until someone genuinely crossed the line.',
    familyRelationships:
      'Fiercely protective of Family 8; her love language is showing up unannounced with hot trays of food and brutally honest advice.',
    personality:
      'Hilarious, impatient with nonsense, secretly observant, and the first woman to check on a crying friend once the cameras cut.',
    insecurities:
      'Worries people treat her like comic relief and underestimate how sharply she reads every contract and every liar in the room.',
    biggestFears:
      'Putting her heart into a sisterhood that folds the second real money hits the table.',
    ambitions:
      'Building a cash-flowing hospitality and media brand that pays real people every Friday—no fake “exposure” checks.',
    emotionalStruggles:
      'Using sarcasm to hide how deeply it hurts when people she vouched for move shady behind her back.',
    strengths: ['Instant BS detector', 'Unmatched comedic timing', 'Zero-hesitation loyalty', 'Keeps egos grounded'],
    weaknesses: ['Interrupts when hungry or bored', 'Escalates fast when disrespected', 'Dodges serious emotional talks with jokes'],
    personalBoundaries:
      'Don’t waste her morning without catering, don’t lie to her face when she saw the timestamp, and don’t test her family.',
    trustIssues:
      'Trusts actions, never speeches—which is why she caught Nyx’s weird hallway energy before half the boardroom did.',
    friendships:
      'Ride-or-die banter with Nyx and Roxy; deep mutual love with Nylah and Carmen; secretly soft spot for Saige and Luna.',
    rivalries:
      'Clashes playfully with Zena’s perfectionism and seriously with any executive or cast member who talks down to women from the block.',
    whatMakesThemAngry:
      'Two-hour meetings that could have been a text, fake accents, and unpaid labor.',
    whatMakesThemEmotional:
      'Realizing the women she started out arguing with actually became the sisters who showed up when life got dark.',
    whatMakesThemLaugh:
      'Watching billionaires panic when seven women ask to read the fine print.',
    whatTheyHide:
      'She quietly sent grocery and rent wires to two laid-off production crew members during the Season 6 freeze and told them to tell nobody.',
    whatTheyRegret:
      'Joking through a moment in Season 4 when Keisha actually needed her to sit quiet and listen.',
    whatTheyWishPeopleUnderstood:
      'Just because I’m cracking a joke doesn’t mean I’m not paying attention to every single word.',
    howExperiencesShapeDecisions:
      'Always asks “who gets paid and when?” before falling for shiny lights.',
    howTheyChangeAcrossSeasons:
      'Grows from the house skeptic expecting betrayal into a fierce community builder who still keeps the funniest commentary on television.',
    confessionalTitle: 'No Food, No Filter, All Receipts',
    confessionalSeasonRef: 'Season 1 Premiere & Cutscene 2',
    confessionalQuotePreview:
      '"I asked if it paid weekly and everybody laughed. Six months later, who was the one who caught the missing payroll wire? Me."',
    confessionalBeats: [
      {
        id: 'bts_conf_jayda_1',
        speakerId: 'jayda',
        speakerDisplayName: 'Jayda',
        text: 'First of all, why do y’all always schedule these interviews before I eat? Look at me—running on iced coffee and Bronx adrenaline.',
        cameraDirection: 'MEDIUM SHOT — Jayda gestures directly at the producer off-camera.',
        characterAction: 'Jayda leans sideways on the velvet chair, grinning.',
        facialExpression: 'Playful disbelief.',
        emotion: 'amused',
        gesture: 'shrugging',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'luxury',
        backgroundSound: 'Off-camera producer chuckle, soft studio hum.',
      },
      {
        id: 'bts_conf_jayda_2',
        speakerId: 'jayda',
        speakerDisplayName: 'Jayda',
        text: 'Everybody laughed when I asked if this Empire Project paid weekly. Cute joke, right? Except when people skip over weekly payroll, somebody at the top is usually skimming.',
        cameraDirection: 'TIGHT CLOSE-UP — Comedic mask drops into razor focus.',
        characterAction: 'Jayda taps her temple twice.',
        facialExpression: 'Dead serious Bronx street-smarts.',
        emotion: 'suspicious',
        gesture: 'leaning_in',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'suspense',
      },
      {
        id: 'bts_conf_jayda_3',
        speakerId: 'jayda',
        speakerDisplayName: 'Jayda',
        text: 'I roast Zena, I roast Nylah, I roast Nyx—because if I didn’t love ’em, I wouldn’t even waste my breath. The day I stop joking with you? That’s when you need to pack your bags.',
        cameraDirection: 'HOLD TIGHT — Warmth peeks behind the smirk.',
        characterAction: 'Jayda points gently at the lens, then smiles.',
        facialExpression: 'Fiercely loyal affection.',
        emotion: 'confident',
        gesture: 'clapping_back',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'triumph',
        sceneTransition: 'HARD CUT TO ARCHIVE',
      },
    ],
    confessionalEndingRevelation:
      'Jayda brought a full hidden cooler of bacon-egg-and-cheese sandwiches into the tower basement for the whole crew after Cutscene 2.',
  },
  {
    characterId: 'nyx',
    displayName: 'Nyx',
    moniker: 'The House Comedian & Calculating Wildcard',
    generation: 1,
    eraLabel: 'Featured Group Wildcard · Gen 1 Stand-Up Star · Family 4 Matriarch',
    hometown: 'Hyde Park / Southside Chicago, IL',
    featuredGroupMember: true,
    establishedCanonFacts: [
      'Pink-haired Southside Chicago stand-up comedian who roasts mansion tension and headlines the Talent Division.',
      'Caught taking a mysterious late-night call from the Unknown Caller in Cutscene 4 while Priya walks out of the elevator.',
      'Married to Chicago punk-rock producer Axel (Family 4 · Nyx & Axel Household); mother to Phoenix and Sky.',
      'Central to Season 5’s 1996 satin jacket bloodline reveal and Season 25’s Four-Era Comedy Showcase.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Nyx’s established Chicago and Cutscene 4 canon.',
    lifeBeforeGame:
      'Cut her teeth doing midnight stand-up sets in freezing Chicago basements where hecklers threw ice if your punchline missed. Comedy taught her how to read a room’s secrets before anyone spoke.',
    upbringingAndChildhood:
      'Southside grit paired with Hyde Park sharpness—raised to protect her own people fiercely and never show outsiders when you’re cornered.',
    familyRelationships:
      'Axel is her ride-or-die partner in punk energy and parenting; raising Phoenix and Sky turned her chaotic streak into fiercely protected family joy.',
    personality:
      'Electric, unpredictable, wickedly funny, and ten steps deeper into chess than anyone expects from the woman cracking jokes.',
    insecurities:
      'Terrified that once people learn she plays back-channel angles to protect her leverage, they’ll forget she actually cares about them.',
    biggestFears:
      'Getting outmaneuvered in a room where she thought she held the trump card.',
    ambitions:
      'Running a touring comedy and live-entertainment powerhouse that gives Chicago misfits a national stage.',
    emotionalStruggles:
      'Living with the fallout of Cutscene 4—knowing that even when you take a secret call to gather intel, secrecy still feels like betrayal to friends.',
    strengths: ['Stage presence', 'Psychological reading', 'Fearless nerve', 'Turns panic into punchlines'],
    weaknesses: ['Plays too close to the fire', 'Keeps secrets until the last second', 'Defensive when cornered'],
    personalBoundaries:
      'Never bring Axel, Phoenix, or Sky into a business bluff, and never corner her in a hallway expecting an apology on command.',
    trustIssues:
      'Believes everybody at a million-dollar table has a side angle—so she checks the exits before sitting down.',
    friendships:
      'Laugh-till-you-cry duo with Jayda and Monae; deep protective respect for Carmen and Nylah even through tension.',
    rivalries:
      'Tense cat-and-mouse with Priya after the elevator confrontation; locks horns with anyone who acts holier-than-thou.',
    whatMakesThemAngry:
      'Hypocrites pretending they’ve never made a backroom call when their own inbox is full of secret offers.',
    whatMakesThemEmotional:
      'Watching Phoenix pick up a pink guitar and command a room without fear.',
    whatMakesThemLaugh:
      'Axel trying to look serious at formal galas and Jayda’s side-eye.',
    whatTheyHide:
      'She recorded the Unknown Caller on a second phone in her jacket pocket during Cutscene 4 so she’d have leverage if the syndicate tried to double-cross the girls.',
    whatTheyRegret:
      'Not telling Priya the truth right there in the dark hallway instead of stonewalling her.',
    whatTheyWishPeopleUnderstood:
      'Sometimes the person who looks shadiest in the hallway is the one figuring out who’s actually trying to rob the building.',
    howExperiencesShapeDecisions:
      'Always keeps a backup recording, a punchline, and an exit plan.',
    howTheyChangeAcrossSeasons:
      'Grows from a lone-wolf wildcard guarding secret plays into a proud mother, mentor, and comedic heartbeat of four eras.',
    confessionalTitle: 'The Hallway Call Nobody Understood',
    confessionalSeasonRef: 'Immediately After Cutscene 4 · Season 1',
    confessionalQuotePreview:
      '"Yeah, Priya caught me on the phone at midnight. Did I look guilty? One hundred percent. Was I selling the girls out? Watch the tape again."',
    confessionalBeats: [
      {
        id: 'bts_conf_nyx_1',
        speakerId: 'nyx',
        speakerDisplayName: 'Nyx',
        text: 'Oh, so we’re jumping straight to the hallway phone call? No warm-up, no “Nyx how’s your hair looking so good”? Cool. Classic television.',
        cameraDirection: 'TIGHT CONFESSIONAL — Pink hair illuminated by magenta backlight.',
        characterAction: 'Nyx rolls her eyes dramatically and smirks.',
        facialExpression: 'Sarcastic stand-up timing.',
        emotion: 'amused',
        gesture: 'hair_flip',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'suspense',
        backgroundSound: 'Low studio buzz, subtle bass pulse.',
      },
      {
        id: 'bts_conf_nyx_2',
        speakerId: 'nyx',
        speakerDisplayName: 'Nyx',
        text: 'Yes, an outside syndicate broker called my line asking for our valuation numbers. And yes, I stayed on the phone instead of hanging up—because if somebody’s fishing for our weakness, I want to know who gave them my number!',
        cameraDirection: 'QUICK PUSH-IN — Tighter framing as Nyx leans forward.',
        characterAction: 'Nyx gestures sharply with both hands.',
        facialExpression: 'Fierce, unapologetic conviction.',
        emotion: 'angry',
        gesture: 'clapping_back',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'tension',
      },
      {
        id: 'bts_conf_nyx_3',
        speakerId: 'nyx',
        speakerDisplayName: 'Nyx',
        text: 'When those elevator doors slid open and Priya stared at me like I’d stabbed the whole team? That actually stung. Because Priya’s one of the only people in this tower whose respect I genuinely wanted.',
        cameraDirection: 'HOLD CLOSE — The armor drops for two quiet beats.',
        characterAction: 'Nyx glances down, softening her tone.',
        facialExpression: 'Unexpected quiet hurt.',
        emotion: 'suspicious',
        gesture: 'idle',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'emotional',
        sceneTransition: 'SLOW FADE TO BLACK',
      },
    ],
    confessionalEndingRevelation:
      'Nyx secretly recorded the Unknown Caller’s voice and handed the audio file to Saige two nights before the Season 1 Reunion.',
  },
  {
    characterId: 'luna',
    displayName: 'Luna',
    moniker: 'The Self-Made Disruptor',
    generation: 1,
    eraLabel: 'Featured Group Visionary · Empire Project Co-Architect',
    hometown: 'New York / Jersey City, NJ',
    featuredGroupMember: true,
    establishedCanonFacts: [
      'Featured member of the 7-woman Empire Project cast in Cutscenes 1–6.',
      'Challenged Zena in Cutscene 3 to build something disruptive rather than another generic beauty line.',
      'Stepped out of the glass tower elevator determined to earn her seat through pure merit without legacy favors.',
      'Player choice in Cutscene 3 directly shapes Luna’s relationship score and investor pitch momentum.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Luna’s established Cutscene 1–6 canon.',
    lifeBeforeGame:
      'Built two boutique tech-and-culture startups from her Jersey City apartment while working night-shift hospitality to avoid taking predatory angel checks.',
    upbringingAndChildhood:
      'Afro-Latina eldest daughter who translated leases and medical bills at twelve years old—giving her an eerie calm in intimidating boardrooms.',
    familyRelationships:
      'Deeply devoted to her younger siblings and mother, whom she keeps completely off television so fame never touches their peace.',
    personality:
      'Silky, composed, quietly lethal with logic, and allergic to performative drama.',
    insecurities:
      'Feels like the outsider stepping into a house of loud personalities who already know each other’s histories.',
    biggestFears:
      'Playing it too safe and watching another mediocre idea take the funding slot she spent five years preparing for.',
    ambitions:
      'Building a scalable, disruptive consumer platform owned 100% by the seven women at the table.',
    emotionalStruggles:
      'Staying calm when people mistake her quiet voice for weakness or coldness.',
    strengths: ['Strategic clarity', 'Unflappable composure', 'Original thinking', 'Investor-grade discipline'],
    weaknesses: ['Too blunt during creative debates', 'Slow to let people see her personal life', 'Can isolate herself under pressure'],
    personalBoundaries:
      'Debate the idea, never her work ethic; don’t raise your voice to replace an argument.',
    trustIssues:
      'Watched a male co-founder try to cut her equity in half right before a seed round—swore she’d never sit at a table without written vesting again.',
    friendships:
      'Earned real respect from Nylah, Priya, and—eventually—Zena; secretly loves Jayda’s blunt honesty.',
    rivalries:
      'Sparked instant intellectual heat with Zena in Cutscene 3 and kept a cold eye on Nyx’s hallway secrecy.',
    whatMakesThemAngry:
      'Seeing brilliant women waste a million-dollar window fighting over petty optics.',
    whatMakesThemEmotional:
      'When someone who initially doubted her publicly backs her vision in front of the investors.',
    whatMakesThemLaugh:
      'Nyx’s deadpan impressions of venture capitalists.',
    whatTheyHide:
      'She turned down a solo $250K buyout offer the morning of Cutscene 5 because she wanted the whole coalition to win together.',
    whatTheyRegret:
      'Calling Zena’s beauty concept “what everybody is doing” instead of showing how their two visions fit together.',
    whatTheyWishPeopleUnderstood:
      'Quiet doesn’t mean timid—it means I’m already three moves ahead.',
    howExperiencesShapeDecisions:
      'Tests every room for ownership structure before sharing her sharpest ideas.',
    howTheyChangeAcrossSeasons:
      'Learns that building an empire with sisters requires emotional trust just as much as spreadsheets.',
    confessionalTitle: 'Why I Didn’t Take the Solo Check',
    confessionalSeasonRef: 'Between Cutscenes 3 & 5',
    confessionalQuotePreview:
      '"They thought I walked out that elevator looking for a spotlight. I walked out looking for seven women brave enough to break the mold."',
    confessionalBeats: [
      {
        id: 'bts_conf_luna_1',
        speakerId: 'luna',
        speakerDisplayName: 'Luna',
        text: 'When I stepped out of that elevator on day one, I heard the whispers. “Who is the quiet one?” “Why isn’t she yelling yet?” Because yelling doesn’t close Series A.',
        cameraDirection: 'CLEAN EDITORIAL CLOSE-UP — Cool silver-indigo key light.',
        characterAction: 'Luna sits straight, fingers steepled calmly.',
        facialExpression: 'Composed, subtly amused confidence.',
        emotion: 'confident',
        gesture: 'leaning_in',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'luxury',
        backgroundSound: 'Crisp documentary room tone.',
      },
      {
        id: 'bts_conf_luna_2',
        speakerId: 'luna',
        speakerDisplayName: 'Luna',
        text: 'Me and Zena went head-to-head in the lounge, and I don’t regret pushing her—I regret my tone. I was so used to fighting male founders to be heard that I brought war energy to a sister who was actually trying to protect our brand.',
        cameraDirection: 'SLOW PUSH-IN — Softens edge lighting.',
        characterAction: 'Luna exhales gently and drops her shoulders.',
        facialExpression: 'Sincere self-awareness.',
        emotion: 'suspicious',
        gesture: 'idle',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'emotional',
      },
      {
        id: 'bts_conf_luna_3',
        speakerId: 'luna',
        speakerDisplayName: 'Luna',
        text: 'Here’s the tea nobody got on camera: one of those investors DM’d me a solo term sheet the night before the showdown. I deleted it. Either all seven of us walk through that glass door, or nobody does.',
        cameraDirection: 'HOLD TIGHT — Eyes locked unwaveringly on lens.',
        characterAction: 'Luna gives one decisive nod.',
        facialExpression: 'Unshakeable quiet power.',
        emotion: 'confident',
        gesture: 'clapping_back',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'triumph',
        sceneTransition: 'CUT TO BLACK',
      },
    ],
    confessionalEndingRevelation:
      'Luna deleted a private $250,000 solo investor offer the night before Cutscene 5 to keep the 7-woman coalition intact.',
  },
  {
    characterId: 'priya',
    displayName: 'Priya',
    moniker: 'The Global Creative Director & Research Lead',
    generation: 3,
    eraLabel: 'Featured Group Strategist · Family 7 Matriarch · Gen 3 Creative Lead',
    hometown: 'Harlem, New York, NY',
    featuredGroupMember: true,
    establishedCanonFacts: [
      'Featured in Cutscenes 1–6 as Strategy & Research Lead; caught Nyx on the secret midnight hallway phone call in Cutscene 4.',
      'Married to Peter (Family 7 · Priya & Peter Household); devoted mother to daughter Praise.',
      'Global Creative Director of Generation 3 (Seasons 15–20), driving Creator House pilots and Paris collaborations.',
      'Mentors Harlem sustainable fashion prodigy Nia across Seasons 21–25.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Priya’s established Harlem and Cutscene 4 canon.',
    lifeBeforeGame:
      'Spent five years directing midnight creative decks for Madison Avenue agencies that billed clients six figures for her ideas while paying her junior wages.',
    upbringingAndChildhood:
      'Raised in Harlem with disciplined athletic routines and library cards—taught that talent without research is just loud guessing.',
    familyRelationships:
      'Peter grounds her relentless drive; cheering on Praise while mentoring Nia keeps her connected to why creativity matters.',
    personality:
      'Laser-focused, elegant, quietly fierce, and the woman who notices the tiny detail in the corner of the room everyone else walked past.',
    insecurities:
      'Worries that being the meticulous planner makes her look rigid when she is actually terrified of letting the team fail in public.',
    biggestFears:
      'Pouring months of research into a partnership only to get blindsided by an insider leak.',
    ambitions:
      'Scaling Harlem-born fashion and creative direction onto global runways without surrendering independent IP.',
    emotionalStruggles:
      'Holding the secret of what she overheard Nyx say in Cutscene 4 without tearing the group apart before the investor pitch.',
    strengths: ['Forensic preparation', 'Art direction', 'Emotional intelligence', 'Calm crisis leadership'],
    weaknesses: ['Overthinks betrayal scenarios', 'Suppresses anger until it boils over', 'Takes responsibility for other people’s mess'],
    personalBoundaries:
      'Don’t steal credit for her team’s work, don’t lie in the hallway when she heard the call, and never rush the final proof.',
    trustIssues:
      'Scarred by corporate agency politics before the show, then rattled deeply by Cutscene 4’s midnight elevator moment.',
    friendships:
      'Sisterly creative alliance with Zena, Chanel, and Nylah; proud mentor to Nia.',
    rivalries:
      'Icy standoff with Nyx after Cutscene 4; sharp clashes with manipulative producers in Season 18.',
    whatMakesThemAngry:
      'Sloppy work passed off as “vibes,” and people lying right to her face.',
    whatMakesThemEmotional:
      'Seeing Nia walk her first solo sustainable runway in Season 23 while Praise claps from the front row.',
    whatMakesThemLaugh:
      'Peter trying to memorize fashion terminology before her Harlem shows.',
    whatTheyHide:
      'She actually heard more of Nyx’s hallway call than she let on—including the moment Nyx refused to hand over the team’s numbers.',
    whatTheyRegret:
      'Not pulling Nyx into an empty conference room the very next morning to hash it out face-to-face.',
    whatTheyWishPeopleUnderstood:
      'Checking the details isn’t distrust—it’s how I protect everyone I care about.',
    howExperiencesShapeDecisions:
      'Always brings two backup plans and a stamped creative brief.',
    howTheyChangeAcrossSeasons:
      'Evolves from cautious corporate survivor into an international creative mogul who builds doors wide enough for the next generation.',
    confessionalTitle: 'What I Really Heard When the Elevator Opened',
    confessionalSeasonRef: 'After Cutscene 4 & Season 18',
    confessionalQuotePreview:
      '"When those elevator doors opened and Nyx froze? I saw the panic in her eyes. What nobody knows is what I heard two seconds before."',
    confessionalBeats: [
      {
        id: 'bts_conf_priya_1',
        speakerId: 'priya',
        speakerDisplayName: 'Priya',
        text: 'I don’t sneak around buildings. I was coming back upstairs because I left our pitch deck thumb drive in the boardroom. Then the elevator opened—and there was Nyx whispering into a burner phone.',
        cameraDirection: 'MEDIUM CLOSE-UP — Sharp studio lighting.',
        characterAction: 'Priya folds her hands cleanly in her lap.',
        facialExpression: 'Calm, investigative precision.',
        emotion: 'suspicious',
        gesture: 'leaning_in',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'suspense',
        backgroundSound: 'Quiet studio tone, faint clock tick.',
      },
      {
        id: 'bts_conf_priya_2',
        speakerId: 'priya',
        speakerDisplayName: 'Priya',
        text: 'Here’s the part I never told anybody until tonight: right before the doors dinged, I heard her say “Not yet.” That could mean she was stalling them—or waiting for a higher price. Try sleeping peacefully with that in your head before a million-dollar pitch.',
        cameraDirection: 'PUSH IN TIGHT — Eyes glistening with guarded intensity.',
        characterAction: 'Priya leans closer to the lens.',
        facialExpression: 'Conflict between loyalty and vigilance.',
        emotion: 'angry',
        gesture: 'idle',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'tension',
      },
      {
        id: 'bts_conf_priya_3',
        speakerId: 'priya',
        speakerDisplayName: 'Priya',
        text: 'Looking back from Harlem and Paris? I’m glad I didn’t blow up the group on instinct. Wait for proof, protect the brand, and let the real snake expose themselves.',
        cameraDirection: 'PULL BACK — Composed executive smile.',
        characterAction: 'Priya sits tall with serene confidence.',
        facialExpression: 'Poised, seasoned authority.',
        emotion: 'confident',
        gesture: 'hair_flip',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'triumph',
        sceneTransition: 'FADE OUT',
      },
    ],
    confessionalEndingRevelation:
      'Priya quietly backed up the entire Empire Project pitch deck to an encrypted Harlem server that same night just in case.',
  },
  {
    characterId: 'saige',
    displayName: 'Saige',
    moniker: 'The Financial Mastermind & Street Strategist',
    generation: 1,
    eraLabel: 'Featured Group Strategist · Gen 1 Legend · Family 3 Matriarch',
    hometown: 'Washington, D.C. (U Street Corridor)',
    featuredGroupMember: true,
    establishedCanonFacts: [
      'Generation 1 mastermind who changed Baddies to Boardrooms forever by pulling out her financial binder to expose predatory terms.',
      'Featured in Cutscenes 1–6 rolling in with effortless street-meets-boardroom confidence.',
      'Married to D.C. legal strategist Jaden (Family 3 · Saige & Jaden Household); mother to daughter Nova.',
      'Mentors Generation 3 deal architect Chanel and Next-Chapter debate lead Jordan across Seasons 15–25.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Saige’s established D.C. canon.',
    lifeBeforeGame:
      'Worked forensic accounting contracts in Washington, D.C. by day and skated U Street at dusk to clear her head—learning how politicians and developers hide theft inside footnote three.',
    upbringingAndChildhood:
      'Raised in a sharp D.C. neighborhood where dinner table conversations sounded like appellate court arguments.',
    familyRelationships:
      'She and Jaden are the ultimate legal-and-financial tag team; daughter Nova already negotiates bedtime like a federal litigator.',
    personality:
      'Cool, wickedly observant, unbothered on the outside, surgical on paper, and quietly hilarious when someone tries to bluff her.',
    insecurities:
      'Sometimes worries she lives so far inside spreadsheets and contingencies that she forgets to just breathe in the moment.',
    biggestFears:
      'Missing one tiny clause in a contract that costs her sisters their freedom.',
    ambitions:
      'Institutionalizing the Mansion Constitution and youth contract-literacy fellowships across every city the cast comes from.',
    emotionalStruggles:
      'During the Season 6 five-state freeze, carrying everybody’s panic silently while working 20-hour nights with Jaden to unfreeze the accounts.',
    strengths: ['Forensic finance', 'Unshakeable poise', 'Loyal mentorship', 'Sees three seasons ahead'],
    weaknesses: ['Emotionally guarded in conflict', 'Can sound icy when delivering hard math', 'Rarely asks for help'],
    personalBoundaries:
      'Never sign without letting her read page fourteen, and never confuse her calm tone for passivity.',
    trustIssues:
      'Trusts verified bank statements first and human promises second.',
    friendships:
      'Ironclad trust with Carmen, Nylah, and Tyshea; proud mentor bond with Chanel and Jordan.',
    rivalries:
      'Destroys Arthur Holloway, fake scouts, and every predatory investor who underestimates women in streetwear.',
    whatMakesThemAngry:
      'Fine-print traps designed specifically to exploit first-generation creators.',
    whatMakesThemEmotional:
      'Handing her original Season 1 financial binder to Jordan and Chanel as a symbol that nobody gets robbed again.',
    whatMakesThemLaugh:
      'Watching smug lawyers realize she already highlighted their shady clause in pink ink.',
    whatTheyHide:
      'She kept a handwritten apology letter to her younger self tucked inside the back pocket of that famous Season 1 binder.',
    whatTheyRegret:
      'Not speaking up sooner in Season 1 Episode 2 when the $50K brunch shortfall first showed up.',
    whatTheyWishPeopleUnderstood:
      'Numbers aren’t cold—numbers are how you keep people you love safe.',
    howExperiencesShapeDecisions:
      'Audits the foundation before celebrating the chandelier.',
    howTheyChangeAcrossSeasons:
      'Moves from silent observer with a binder to the constitutional architect of a 25-season empire.',
    confessionalTitle: 'Inside the Famous Season 1 Binder',
    confessionalSeasonRef: 'Season 1 & Season 6 Freeze',
    confessionalQuotePreview:
      '"People think the binder was just spreadsheets. Half of it was receipts I collected after everyone else went to sleep."',
    confessionalBeats: [
      {
        id: 'bts_conf_saige_1',
        speakerId: 'saige',
        speakerDisplayName: 'Saige',
        text: 'Everybody asks what was really inside that binder I slammed on the table in Season 1. Three things: the 1995 Founders Covenant, a five-year revenue projection, and proof that somebody had been underpaying the house fifty grand at a time.',
        cameraDirection: 'CRISP MEDIUM — Saige speaks with effortless D.C. poise.',
        characterAction: 'Saige counts the three points on her fingers.',
        facialExpression: 'Sly, razor-sharp satisfaction.',
        emotion: 'confident',
        gesture: 'leaning_in',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'luxury',
        backgroundSound: 'Soft studio tone.',
      },
      {
        id: 'bts_conf_saige_2',
        speakerId: 'saige',
        speakerDisplayName: 'Saige',
        text: 'In Season 6 when five states froze overnight, Jaden found me asleep on our kitchen floor surrounded by bank filings. I didn’t tell the girls how close we came to losing the mural block—because if I panicked, the whole house would’ve spiraled.',
        cameraDirection: 'SLOW PUSH-IN — Rare glimpse beneath Saige’s armor.',
        characterAction: 'Saige pauses, looking genuinely moved.',
        facialExpression: 'Quiet exhaustion giving way to pride.',
        emotion: 'suspicious',
        gesture: 'idle',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'emotional',
      },
      {
        id: 'bts_conf_saige_3',
        speakerId: 'saige',
        speakerDisplayName: 'Saige',
        text: 'Now? Watching Jordan debate contracts and Chanel shred predatory clauses on camera? Worth every single sleepless night.',
        cameraDirection: 'WARM PULL BACK — Genuine radiant smile.',
        characterAction: 'Saige nods warmly to camera.',
        facialExpression: 'Deep, earned pride.',
        emotion: 'amused',
        gesture: 'hands_on_hips',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'triumph',
        sceneTransition: 'FADE TO BLACK',
      },
    ],
    confessionalEndingRevelation:
      'Saige secretly funded the D.C. youth contract-literacy fellowship out of her first Season 7 boardroom dividend.',
  },
  {
    characterId: 'carmen',
    displayName: 'Carmen Carter',
    moniker: 'The Atlanta Founding Queen',
    generation: 1,
    eraLabel: 'Gen 1 Founding Queen · Atlanta Legacy Matriarch',
    hometown: 'Buckhead / Cascade Road, Atlanta, GA',
    establishedCanonFacts: [
      'Generation 1 founding queen who walked into the Grand Foyer in Season 1 Episode 1 and anchored the Mansion Co-Op through Season 7.',
      'Married to Atlanta mogul Marcus Carter; mother to Next-Chapter torchbearer Simone.',
      'Older cousin to Generation 3 showrunner Zuri.',
      'Co-authored the permanent Mansion Constitution in Season 19 and led the Centennial Finale in Season 25.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Carmen’s established Atlanta canon.',
    lifeBeforeGame:
      'Built Atlanta hospitality and real estate credibility from Cascade Road to Buckhead while fighting developers who assumed a young Black woman wouldn’t check county deed records.',
    upbringingAndChildhood:
      'Raised in a proud Atlanta legacy family where Sunday dinner meant business strategy, grace under pressure, and protecting your last name.',
    familyRelationships:
      'Marcus is her equal in ambition and her sanctuary at home; watching Simone earn her own leadership without leaning on the Carter name is Carmen’s proudest chapter.',
    personality:
      'Commanding, regal, fiercely protective, quick to check disrespect, and unexpectedly tender behind closed doors.',
    insecurities:
      'Carries quiet guilt over how many dinners with Marcus and Simone she missed while fighting lawsuits from Season 2 through Season 7.',
    biggestFears:
      'Seeing the sisterhood she bled for turn into the exact cold corporate machine they fought to replace.',
    ambitions:
      'Securing the Permanent Creator Complex so young women never have to beg predatory networks for a seat.',
    emotionalStruggles:
      'Knowing when to hold the gavel and when to step back so Zuri and Simone can lead without standing in her shadow.',
    strengths: ['Natural matriarch authority', 'Negotiation backbone', 'Unwavering courage', 'Visionary legacy building'],
    weaknesses: ['Stubborn pride', 'Takes betrayal personally for years', 'Hard time letting others fight her battles'],
    personalBoundaries:
      'Respect the house, honor your word, and never mistake Southern grace for softness.',
    trustIssues:
      'Tested repeatedly by buyout bluffs, leaked cloud files, and fake allies trying to use her name.',
    friendships:
      'Unbreakable foundation with Tyshea, Nylah, Saige, Jayda, and Keisha.',
    rivalries:
      'Legendary clashes with Brielle in Season 2, Arthur Holloway across Gen 1, and anyone threatening the founders’ covenant.',
    whatMakesThemAngry:
      'Disloyalty dressed up as “just business.”',
    whatMakesThemEmotional:
      'Seeing Zuri and Simone stand together at Stage 300 as self-made leaders.',
    whatMakesThemLaugh:
      'Marcus losing the Season 24 kitchen cook-off while swearing the smoke alarm was rigged.',
    whatTheyHide:
      'She nearly walked away from the entire franchise after Season 4’s Cloud Bomb—until Marcus reminded her who was watching.',
    whatTheyRegret:
      'Being too harsh on Brielle in Season 2 before realizing how much family pressure Brielle was carrying from Miami.',
    whatTheyWishPeopleUnderstood:
      'Wearing the crown mostly means taking the arrows first so everybody behind you can walk through clean.',
    howExperiencesShapeDecisions:
      'Always weighs today’s win against what it will look like twenty-five seasons from now.',
    howTheyChangeAcrossSeasons:
      'Transforms from a fierce mansion boss defending her turf into a generational stateswoman who passes the keys with open hands.',
    confessionalTitle: 'The Night I Almost Walked Out',
    confessionalSeasonRef: 'Season 4 Aftermath & Season 25 Reflection',
    confessionalQuotePreview:
      '"In Season 4, I had my suitcase by the foyer door at 3 AM. One conversation with Marcus changed twenty-five seasons."',
    confessionalBeats: [
      {
        id: 'bts_conf_carmen_1',
        speakerId: 'carmen',
        speakerDisplayName: 'Carmen',
        text: 'People look at twenty-five seasons and think I never flinched. Let me tell you the truth: the night the Season 4 Cloud Bomb dropped, I packed two bags, left my keycard on the marble island, and called Marcus crying.',
        cameraDirection: 'DRAMATIC MEDIUM CLOSE-UP — Warm gold backlight.',
        characterAction: 'Carmen speaks slowly, letting every word land.',
        facialExpression: 'Regal honesty, eyes shining.',
        emotion: 'suspicious',
        gesture: 'leaning_in',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'emotional',
        backgroundSound: 'Quiet studio silence.',
      },
      {
        id: 'bts_conf_carmen_2',
        speakerId: 'carmen',
        speakerDisplayName: 'Carmen',
        text: 'I told him, “Baby, they want to turn sisterhood into a circus.” And Marcus said, “Then don’t hand the ringmaster your keys.” I unpacked my suitcase before sunrise.',
        cameraDirection: 'PUSH IN — Chin lifts with classic Atlanta fire.',
        characterAction: 'Carmen sits tall, reclaiming the frame.',
        facialExpression: 'Fierce resolve.',
        emotion: 'confident',
        gesture: 'clapping_back',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'triumph',
      },
      {
        id: 'bts_conf_carmen_3',
        speakerId: 'carmen',
        speakerDisplayName: 'Carmen',
        text: 'And watching Zuri refuse my favors and Simone build her own path? That proved the crown was never mine to hoard. It was mine to protect until they were ready.',
        cameraDirection: 'PULL BACK — Warm documentary glow.',
        characterAction: 'Carmen places a hand over her heart.',
        facialExpression: 'Deep, peaceful pride.',
        emotion: 'amused',
        gesture: 'idle',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'luxury',
        sceneTransition: 'SLOW FADE',
      },
    ],
    confessionalEndingRevelation:
      'Carmen kept that original Season 1 keycard and placed it inside the Season 23 Brass Time Capsule for Simone and Zuri.',
  },
  {
    characterId: 'monique',
    displayName: 'Tyshea',
    moniker: 'The Creator & Executive Producer',
    generation: 1,
    eraLabel: 'Franchise Creator · Executive Producer · All 4 Eras',
    hometown: 'Third Ward, Houston, TX',
    establishedCanonFacts: [
      'Creator and Executive Producer of Baddies to Boardrooms across all 25 seasons and 4 generations.',
      'Commanded production summits, called the Season 10 shift, and united all eras through the Centennial Finale.',
      'Built the franchise from scratch to turn raw reality-TV energy into genuine boardroom ownership.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Tyshea’s established creator canon.',
    lifeBeforeGame:
      'Started out carrying cables and pitching unscripted pilots out of Third Ward Houston while network executives told her audiences only wanted to watch women fight—never build companies.',
    upbringingAndChildhood:
      'Raised in Houston by strong community matriarchs who demanded excellence, humility, and owning the building instead of renting the stage.',
    familyRelationships:
      'Treats every generation of cast and crew like extended family—firm when rules break, unshakeable when the outside world attacks.',
    personality:
      'Commanding, wise, warm-hearted with an iron backbone, and capable of quieting a chaotic room with one raised eyebrow.',
    insecurities:
      'Always weighs the fine line between capturing raw, real human drama and protecting the women’s long-term legacies.',
    biggestFears:
      'Letting outside corporate networks water down the soul of the show she risked everything to create.',
    ambitions:
      'Making Baddies to Boardrooms the first 100% creator-owned television universe that actually turns cast members into moguls.',
    emotionalStruggles:
      'Staying neutral as Executive Producer when cast members she loves like sisters clash in front of cameras.',
    strengths: ['Unmatched leadership', 'Long-game instinct', 'Protects her crew', 'Sees diamond potential in everyone'],
    weaknesses: ['Carries every crisis on her own shoulders', 'Rarely takes a day off', 'Hates asking for sympathy'],
    personalBoundaries:
      'Never endanger the crew, never sabotage another woman’s real-world livelihood, and always own your truth.',
    trustIssues:
      'Burned by early TV distributors who tried to claim ownership of her master tapes—which inspired the entire Seasons 19–20 sovereignty arc.',
    friendships:
      'Deep sisterhood with Carmen, Nylah, Saige, and Lexi across eras.',
    rivalries:
      'Every carriage blackout executive, predatory syndicator, and fake scout who underestimated Third Ward.',
    whatMakesThemAngry:
      'Networks trying to edit Black women into one-dimensional caricatures.',
    whatMakesThemEmotional:
      'Watching four generations stand together on Stage 300 owning every single master reel.',
    whatMakesThemLaugh:
      'Uncut reunion bloopers with Monae, Nyx, Dezi, and Letta.',
    whatTheyHide:
      'She mortgaged her first Houston duplex to keep Season 1 lighting and sound paid when the original financier pulled out overnight.',
    whatTheyRegret:
      'Not filming more of the quiet 2 AM sisterhood moments in the early seasons—which is the exact reason she opened this Behind The Scenes vault.',
    whatTheyWishPeopleUnderstood:
      'Behind every viral showdown was a room full of women fighting to change their families’ tax brackets.',
    howExperiencesShapeDecisions:
      'Never signs away master rights—ever.',
    howTheyChangeAcrossSeasons:
      'Rises from scrappy independent showrunner fighting for air time to the sovereign matriarch of a cultural empire.',
    confessionalTitle: 'Why I Opened the Vault',
    confessionalSeasonRef: '25-Season Producer Retrospective',
    confessionalQuotePreview:
      '"Networks wanted 42 minutes of table flips. I kept the other ten hours of tape locked in my Houston safe—until now."',
    confessionalBeats: [
      {
        id: 'bts_conf_monique_1',
        speakerId: 'monique',
        speakerDisplayName: 'Tyshea',
        text: 'When I pitched Baddies to Boardrooms in Houston, three executives laughed in my face. They said, “Pick one—either they’re baddies or they’re executives.” I told them they clearly never met women like us.',
        cameraDirection: 'AUTHORITATIVE MEDIUM — Executive Producer chair, studio monitors softly glowing behind.',
        characterAction: 'Tyshea sits forward with commanding Houston poise.',
        facialExpression: 'Confident, knowing smile.',
        emotion: 'confident',
        gesture: 'leaning_in',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'luxury',
        backgroundSound: 'Low control-room ambience.',
      },
      {
        id: 'bts_conf_monique_2',
        speakerId: 'monique',
        speakerDisplayName: 'Tyshea',
        text: 'For twenty-five seasons, viewers saw the fireworks. What stayed in my private vault were the 3 AM apologies, the quiet tears before big pitches, and the secret phone calls that almost broke us.',
        cameraDirection: 'SLOW PUSH-IN — Warm documentary lighting.',
        characterAction: 'Tyshea gestures toward the camera.',
        facialExpression: 'Deep pride and emotion.',
        emotion: 'amused',
        gesture: 'idle',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'emotional',
      },
      {
        id: 'bts_conf_monique_3',
        speakerId: 'monique',
        speakerDisplayName: 'Tyshea',
        text: 'The main show is what everybody saw. What you’re about to watch? That’s what everybody missed. Roll the vault.',
        cameraDirection: 'HOLD TIGHT — Crisp cinema focus.',
        characterAction: 'Tyshea snaps once with executive finality.',
        facialExpression: 'Unstoppable matriarch energy.',
        emotion: 'confident',
        gesture: 'clapping_back',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'triumph',
        sceneTransition: 'CUT TO VAULT ARCHIVE',
      },
    ],
    confessionalEndingRevelation:
      'Tyshea personally preserved every single uncut hard drive from Seasons 1 through 25 under the Mansion Constitution so cast members own their own history.',
  },
  {
    characterId: 'keisha',
    displayName: 'Keisha',
    moniker: 'The Backbone of the Block',
    generation: 1,
    eraLabel: 'Gen 1 Powerhouse · Twin Sister to Imani',
    hometown: 'North Philadelphia, PA',
    establishedCanonFacts: [
      'North Philly powerhouse of Generation 1 who fought short checks, defended production crew, and picked up a hammer during the Mansion Rebuild.',
      'Twin sister to Detroit entrepreneur Imani—an unbreakable day-one twin bond.',
      'Anchored the Season 2 North Broad foreclosure fight and Season 6’s debt-free Broad Street comeback.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Keisha’s established North Philly canon.',
    lifeBeforeGame:
      'Grew up renovating rowhouses and organizing block drives on North Broad while protecting her twin Imani from every neighborhood bully.',
    upbringingAndChildhood:
      'Philly toughness with a massive heart—taught never to cross a picket line and never to let a friend get ambushed alone.',
    familyRelationships:
      'Her twin bond with Imani is telepathic; one five-second glance across a room tells them everything.',
    personality:
      'Ten-toes-down loyal, blunt, fearless, deeply practical, and the first woman with work boots on when something actually needs fixing.',
    insecurities:
      'Sometimes feels out of place at ultra-glam galas when her soul feels most honest in sneakers on Broad Street.',
    biggestFears:
      'Losing the neighborhood blocks that raised her to outside gentrification.',
    ambitions:
      'Turning foreclosed Philly properties into debt-free community housing and Black-owned storefronts.',
    emotionalStruggles:
      'Being everyone’s protector while rarely letting anyone see when she’s worn down.',
    strengths: ['Fearless loyalty', 'Hands-on builder', 'Protects the underdog', 'Unbreakable grit'],
    weaknesses: ['Short fuse when people act fake', 'Too stubborn to rest', 'Struggles with subtle politics'],
    personalBoundaries:
      'Never mess with Imani, never shortchange working crew, and never talk behind her back.',
    trustIssues:
      'Judges people strictly by who shows up when the lights get shut off.',
    friendships:
      'Unshakeable bond with Imani, Carmen, Roxy, and Jayda.',
    rivalries:
      'Clashed fiercely with predatory lenders, foreclosure sharks, and Brielle’s early Brickell takeover play.',
    whatMakesThemAngry:
      'People acting rich while owing money to the people who built their stage.',
    whatMakesThemEmotional:
      'Cutting the padlock off the North Broad mural in Season 6.',
    whatMakesThemLaugh:
      'Roxy’s Bourbon Street trash talk and watching high-heel castmates step onto a construction site.',
    whatTheyHide:
      'She secretly paid her old high school’s utility bill before Season 2 even wrapped.',
    whatTheyRegret:
      'Almost throwing hands in Season 2 before letting Saige destroy the developer legally.',
    whatTheyWishPeopleUnderstood:
      'My bark is loud because I’ve watched quiet people get run over their whole lives.',
    howExperiencesShapeDecisions:
      'Always asks how the deal helps the block back home.',
    howTheyChangeAcrossSeasons:
      'Channels raw street defense into permanent neighborhood real estate ownership.',
    confessionalTitle: 'Real Loyalty Wears Work Boots',
    confessionalSeasonRef: 'Season 2 & Season 6 Broad Street',
    confessionalQuotePreview:
      '"Everybody loves posing by the chandelier. Try holding a flashlight in a flooded basement—that’s when you learn who your sisters really are."',
    confessionalBeats: [
      {
        id: 'bts_conf_keisha_1',
        speakerId: 'keisha',
        speakerDisplayName: 'Keisha',
        text: 'Let’s keep it a bean: half the folks who smile in the Grand Foyer wouldn’t last twelve minutes on North Broad when the bank puts a padlock on your mural.',
        cameraDirection: 'MEDIUM SHOT — Keisha leans forward with Philly steel.',
        characterAction: 'Keisha gestures firmly.',
        facialExpression: 'Direct, zero-filter honesty.',
        emotion: 'angry',
        gesture: 'clapping_back',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'tension',
      },
      {
        id: 'bts_conf_keisha_2',
        speakerId: 'keisha',
        speakerDisplayName: 'Keisha',
        text: 'When Imani called me crying during the five-state freeze, I swore on everything nobody was taking our blocks. And when Carmen, Roxy, and Saige pulled up in sneakers to help? That cemented us for life.',
        cameraDirection: 'SLOW PUSH-IN — Softens lighting.',
        characterAction: 'Keisha nods with quiet pride.',
        facialExpression: 'Fierce gratitude.',
        emotion: 'confident',
        gesture: 'leaning_in',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'triumph',
        sceneTransition: 'FADE OUT',
      },
    ],
    confessionalEndingRevelation:
      'Keisha framed the bolt cutters from Season 6 Episode 2 and hung them right inside the North Broad community center.',
  },
  {
    characterId: 'roxy',
    displayName: 'Roxy',
    moniker: 'The Bourbon Street Hurricane',
    generation: 1,
    eraLabel: 'Gen 1 Firecracker · 504 Legend',
    hometown: 'Tremé, New Orleans, LA',
    establishedCanonFacts: [
      'Arrived in Season 1 Episode 3 (“The Bourbon Street Hurricane Drops Bags”) with fearless 504 energy and zero filter.',
      'Tight-knit New Orleans family cheering from Tremé every Sunday.',
      'Anchored Season 4’s “The Unedited Cloud” investigation and stood strong through Season 7’s Gen 1 Finale.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Roxy’s established New Orleans canon.',
    lifeBeforeGame:
      'Promoted brass-band pop-ups and late-night hospitality events across New Orleans, turning storm setbacks into sold-out nights.',
    upbringingAndChildhood:
      'Raised in Tremé surrounded by music, gumbo pots, and grandmothers who taught her to speak truth louder than thunder.',
    familyRelationships:
      'Sunday watch parties at her family’s Tremé porch are legendary—nobody misses a single episode.',
    personality:
      'Explosive, hilarious, fiercely loyal, impossible to intimidate, and the life of every off-camera afterparty.',
    insecurities:
      'Hates when people mistake her volume for recklessness—she actually remembers every detail of every argument.',
    biggestFears:
      'Being silenced or edited to look like the villain when she was only exposing a lie.',
    ambitions:
      'Bringing New Orleans culture, hospitality, and ownership straight into the B2B empire.',
    emotionalStruggles:
      'Watching Season 4’s cloud leak nearly fracture friendships she swore would last forever.',
    strengths: ['Zero fear', 'Infectious 504 warmth', 'Exposes fake energy instantly', 'Unstoppable resilience'],
    weaknesses: ['Zero indoor voice when mad', 'Leaps before checking the exits', 'Holds grudges until apologized to properly'],
    personalBoundaries:
      'Never insult New Orleans, never touch her bags, and never whisper behind her back.',
    trustIssues:
      'Learns quickly who only likes her when she’s entertaining versus who rides with her in a storm.',
    friendships:
      'Loud-laughing loyalty with Jayda, Keisha, Camille, and Nyx.',
    rivalries:
      'Early fireworks with Brielle and Tatiana; ruthless against cloud-leakers and manipulators.',
    whatMakesThemAngry:
      'Sneaky edits, secret recordings, and people playing victim after throwing the first rock.',
    whatMakesThemEmotional:
      'Hearing her Tremé family cheer on FaceTime after Season 7’s victory.',
    whatMakesThemLaugh:
      'Watching bougie rivals jump whenever she drops her suitcases on marble.',
    whatTheyHide:
      'She cooked a massive pot of seafood gumbo at 3 AM in the Executive Kitchen after Season 4’s worst blowup just to get everyone sitting at one table again.',
    whatTheyRegret:
      'Throwing shade at Brielle before learning Brielle was fighting her own Miami family pressure.',
    whatTheyWishPeopleUnderstood:
      'A hurricane clears out the fake stuff so real growth can happen.',
    howExperiencesShapeDecisions:
      'Refuses to tiptoe around truth when directness saves time.',
    howTheyChangeAcrossSeasons:
      'Channels wild Bourbon Street fireworks into seasoned New Orleans hospitality leadership.',
    confessionalTitle: 'Drop the Bags, Roll the Truth',
    confessionalSeasonRef: 'Season 1 Episode 3 & Season 4',
    confessionalQuotePreview:
      '"They heard my suitcases hit that marble in Episode 3 and thought I came to wreck the house. Baby, I came to wake it up."',
    confessionalBeats: [
      {
        id: 'bts_conf_roxy_1',
        speakerId: 'roxy',
        speakerDisplayName: 'Roxy',
        text: 'Let’s talk about Season 1 Episode 3! Everybody froze when I dropped them bags on the foyer marble like I threw a grenade. Listen—in New Orleans, if you walk into a quiet room, you bring the brass band with you!',
        cameraDirection: 'DYNAMIC MEDIUM — Roxy laughs brightly into lens.',
        characterAction: 'Roxy snaps and leans in with huge 504 charisma.',
        facialExpression: 'Radiant, fearless humor.',
        emotion: 'laughing',
        gesture: 'clapping_back',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'triumph',
      },
      {
        id: 'bts_conf_roxy_2',
        speakerId: 'roxy',
        speakerDisplayName: 'Roxy',
        text: 'And during the Season 4 Cloud Bomb? Yeah, I raised hell—because somebody tried to weaponize private moments to break our sisterhood. You can test my temper all day, just don’t test my people.',
        cameraDirection: 'PUSH IN TIGHT — Fire in her eyes.',
        characterAction: 'Roxy points firmly once.',
        facialExpression: 'Protective fury turned pride.',
        emotion: 'confident',
        gesture: 'hands_on_hips',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'tension',
        sceneTransition: 'FADE OUT',
      },
    ],
    confessionalEndingRevelation:
      'Roxy’s 3 AM peace-offering gumbo became an unspoken cast tradition after every Season 4–7 reunion.',
  },
  {
    characterId: 'brielle',
    displayName: 'Brielle',
    moniker: 'The Brickell Broker',
    generation: 1,
    eraLabel: 'Gen 1 Rival-Turned-Dealmaker · Miami Real Estate Shark',
    hometown: 'Brickell, Miami, FL',
    establishedCanonFacts: [
      'Daughter of Miami hospitality developers who stormed into Season 2 Episode 1 (“Brickell Drops the Keys”) with Brickell Prime.',
      'Clashed fiercely with Carmen and Keisha over deeds, co-op charters, and seven-figure buyout offers in Seasons 2–4.',
      'Proved her negotiation sharpness under pressure during the Season 4 audits.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Brielle’s established Miami canon.',
    lifeBeforeGame:
      'Grew up in glass Brickell sales offices where her father measured love in closed commercial leases—pushing her to treat every room like an acquisition.',
    upbringingAndChildhood:
      'Raised in luxury that came with relentless performance pressure; never praised for being soft, only for closing first.',
    familyRelationships:
      'Complicated pride with her Miami developer parents—entering Baddies to Boardrooms was her attempt to prove she could build without their shadow.',
    personality:
      'Sharp-tongued, glossy, hyper-competitive, secretly hungry for genuine sisterhood she never had in cutthroat real estate.',
    insecurities:
      'Terrified that if she isn’t the richest person in the room, nobody will value her at all.',
    biggestFears:
      'Becoming as cold and transactional as the developers who taught her.',
    ambitions:
      'Co-owning luxury hospitality properties built on fair charters instead of foreclosure traps.',
    emotionalStruggles:
      'Realizing in Season 2 that winning a building while losing everyone’s respect feels completely empty.',
    strengths: ['Real estate mastery', 'Ice-cold negotiation', 'Unapologetic poise', 'Quick adaptation'],
    weaknesses: ['Leads with intimidation', 'Hides guilt behind sarcasm', 'Overvalues money over trust early on'],
    personalBoundaries:
      'Never call her a daddy’s girl, never touch her escrow portfolio, and always negotiate in daylight.',
    trustIssues:
      'Raised to assume every handshake hides a side letter.',
    friendships:
      'Earned begrudging-turned-real respect with Carmen, Saige, and Valentina.',
    rivalries:
      'Explosive Season 2–3 clashes with Carmen, Keisha, and Roxy.',
    whatMakesThemAngry:
      'People assuming she was handed her licenses without working eighty-hour weeks.',
    whatMakesThemEmotional:
      'The first time Carmen offered her a seat at the table as an equal instead of an enemy.',
    whatMakesThemLaugh:
      'Jayda roasting Brickell condo HOA fees.',
    whatTheyHide:
      'She secretly tipped off Saige to a hidden lien in the Season 3 escrow redline so the house wouldn’t lose the property.',
    whatTheyRegret:
      'Walking into Season 2 waving foreclosure leverage like a weapon.',
    whatTheyWishPeopleUnderstood:
      'I came in swinging because Miami taught me if you blink first, you lose the building.',
    howExperiencesShapeDecisions:
      'Learned to pair Brickell shark instincts with real sisterhood ethics.',
    howTheyChangeAcrossSeasons:
      'Evolves from ruthless corporate antagonist into a respected luxury dealmaker who chooses integrity.',
    confessionalTitle: 'Why I Dropped the Keys on Marble',
    confessionalSeasonRef: 'Season 2 Finale Aftermath',
    confessionalQuotePreview:
      '"I walked into Season 2 acting like I owned the air. Truth? My own father bet me I’d quit before week three."',
    confessionalBeats: [
      {
        id: 'bts_conf_brielle_1',
        speakerId: 'brielle',
        speakerDisplayName: 'Brielle',
        text: 'Let’s be brutally honest: I walked into Season 2 like a Brickell hurricane in designer heels. Did I ruffle Carmen’s feathers on purpose? Oh, absolutely.',
        cameraDirection: 'SHARP MEDIUM — Glossy studio rim lighting.',
        characterAction: 'Brielle crosses her legs with poised Miami flair.',
        facialExpression: 'Confident smirk.',
        emotion: 'amused',
        gesture: 'hair_flip',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'luxury',
      },
      {
        id: 'bts_conf_brielle_2',
        speakerId: 'brielle',
        speakerDisplayName: 'Brielle',
        text: 'What nobody knew was that my own family told me these women would chew me up if I didn’t come in holding leverage. It took getting checked by Carmen and Keisha to realize leverage isn’t loyalty.',
        cameraDirection: 'SLOW PUSH-IN — Armor cracks subtly.',
        characterAction: 'Brielle exhales softly, looking genuine.',
        facialExpression: 'Honest, grounded humility.',
        emotion: 'suspicious',
        gesture: 'leaning_in',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'emotional',
        sceneTransition: 'FADE TO BLACK',
      },
    ],
    confessionalEndingRevelation:
      'Brielle quietly sent Saige an anonymous fax flagging the Season 3 escrow loophole—saving the Co-Op before the penthouse vote.',
  },
  {
    characterId: 'tatiana',
    displayName: 'Tatiana',
    moniker: 'The Miami Bombshell',
    generation: 1,
    eraLabel: 'Gen 1 Wildcard · South Beach Firecracker',
    hometown: 'South Beach, Miami, FL',
    establishedCanonFacts: [
      'South Beach firecracker raised by a close-knit Miami music and hospitality family.',
      'Put her retainer on the marble in Season 1 Episode 8 (“Tatiana’s Retainer on the Marble”) and brought heat across Seasons 1, 3, 4, and 5.',
      'Refuses to be played or underestimated in any room.',
    ],
    supplementalDisclaimer:
      'Private reflections below are supplemental documentary expansions honoring Tatiana’s established Miami canon.',
    lifeBeforeGame:
      'Managed VIP club bookings and Latin-urban music showcases on South Beach while dodging shady promoters twice her age.',
    upbringingAndChildhood:
      'Grew up surrounded by loud Miami music, late-night studio rehearsals, and fierce family pride.',
    familyRelationships:
      'Calls her mother in Miami every single morning before stepping onto set.',
    personality:
      'Fiery, glamorous, razor-fast with comebacks, and fiercely protective of her self-respect.',
    insecurities:
      'Hates when people judge her South Beach glam before hearing her business pitch.',
    biggestFears:
      'Getting used as a pawn in somebody else’s house war.',
    ambitions:
      'Owning a flagship South Beach music-and-hospitality lounge on her own deed.',
    emotionalStruggles:
      'Learning when to walk away from bait instead of lighting every match handed to her.',
    strengths: ['Magnetism', 'Fearless confrontation', 'Nightlife dealmaking', 'Zero fake smiles'],
    weaknesses: ['Quick temper', 'Takes bait fast', 'Suspicious of quiet rooms'],
    personalBoundaries:
      'Never play with her money or her name in front of cameras.',
    trustIssues:
      'Saw too many VIP “friends” disappear the second the bottle sparklers went out.',
    friendships:
      'Sparkling Miami bond with Valentina and Racquel; real respect for Jayda and Nylah.',
    rivalries:
      'Heated early house standoffs in Seasons 1 and 3 over retainers and group chats.',
    whatMakesThemAngry:
      'Two-faced smiles followed by secret group chats.',
    whatMakesThemEmotional:
      'When her family watches her prove she is more than just drama.',
    whatMakesThemLaugh:
      'Nyx’s impressions of Miami bottle promoters.',
    whatTheyHide:
      'She paid her younger brother’s music engineering tuition out of her Season 1 retainer.',
    whatTheyRegret:
      'Letting a rumored screenshot trick her into going off on the wrong sister in Season 3.',
    whatTheyWishPeopleUnderstood:
      'I bring heat because I refuse to let anybody dim my light.',
    howExperiencesShapeDecisions:
      'Verifies screenshots before swinging.',
    howTheyChangeAcrossSeasons:
      'Sharpens her South Beach fire into strategic hospitality power.',
    confessionalTitle: 'My Retainer, My Rules',
    confessionalSeasonRef: 'Season 1 Episode 8 & Season 3',
    confessionalQuotePreview:
      '"Everybody gasped when I slammed that retainer on the marble. Honey, if you don’t value yourself in Miami, nobody will."',
    confessionalBeats: [
      {
        id: 'bts_conf_tatiana_1',
        speakerId: 'tatiana',
        speakerDisplayName: 'Tatiana',
        text: 'Season 1 Episode 8? Yeah, I put my retainer straight on the marble. Everybody acted shocked like women aren’t supposed to negotiate loud!',
        cameraDirection: 'GLAM MEDIUM CLOSE-UP — Warm amber and rose studio glow.',
        characterAction: 'Tatiana tosses her hair with unapologetic Miami fire.',
        facialExpression: 'Fierce, dazzling confidence.',
        emotion: 'confident',
        gesture: 'hair_flip',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'luxury',
      },
      {
        id: 'bts_conf_tatiana_2',
        speakerId: 'tatiana',
        speakerDisplayName: 'Tatiana',
        text: 'Do I wish I’d double-checked that Season 3 group chat before popping off? Maybe. Did I make sure nobody ever tried to play me cheap again? One hundred percent.',
        cameraDirection: 'HOLD TIGHT — Winks sharply at camera.',
        characterAction: 'Tatiana laughs warmly, owning her arc.',
        facialExpression: 'Playful, fearless candor.',
        emotion: 'amused',
        gesture: 'clapping_back',
        cameraPreset: 'confessional_tight',
        isConfessional: true,
        targetCharacterId: 'player',
        musicCue: 'triumph',
        sceneTransition: 'FADE OUT',
      },
    ],
    confessionalEndingRevelation:
      'Tatiana’s famous Season 1 retainer paid for her little brother’s full Miami audio-engineering degree.',
  },
];
