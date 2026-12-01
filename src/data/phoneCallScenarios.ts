import { CharacterId, EmotionState } from '../types/game';

export interface CallScenarioContext {
  callerName: string;
  rivalName: string;
  thirdName: string;
  fourthName: string;
  epCode: string;
  epTitle: string;
  branchTitle: string;
  cashPerk: number;
}

export interface PlayerCallScenarioTemplate {
  id: string;
  situation: string;
  subtitleTag: string;
  isShady: boolean;
  voicemailDuration: string;
  build: (ctx: CallScenarioContext) => {
    topic: string;
    openingLine: string;
    voicemailTranscript: string;
    choices: Array<{
      id: string;
      label: string;
      tone: 'supportive' | 'shady' | 'boss';
      playerLine: string;
      callerFollowUp: string;
      friendshipDelta: number;
      rivalryDelta: number;
      cloutDelta: number;
      dramaDelta: number;
      cashDelta?: number;
      reputationDelta?: number;
      bonusPerkLabel?: string;
      memoryNote: string;
    }>;
  };
}

export interface DualCallScenarioTemplate {
  id: string;
  situation: string;
  voicemailDuration: string;
  build: (ctx: CallScenarioContext) => {
    topic: string;
    voicemailTranscript: string;
    exchanges: [string, string, string, string];
    choices: Array<{
      id: string;
      label: string;
      tone: 'back_top' | 'back_bottom' | 'stir_both';
      playerLine: string;
      topReaction: string;
      bottomReaction: string;
      topFriendshipDelta: number;
      topRivalryDelta: number;
      bottomFriendshipDelta: number;
      bottomRivalryDelta: number;
      cloutDelta: number;
      dramaDelta: number;
      cashDelta?: number;
      reputationDelta?: number;
      memoryNote: string;
    }>;
  };
}

export interface GroupVideoScenarioTemplate {
  id: string;
  situation: string;
  tag: string;
  voicemailDuration: string;
  build: (ctx: CallScenarioContext) => {
    topic: string;
    voicemailTranscript: string;
    emotions: [EmotionState, EmotionState, EmotionState, EmotionState];
    exchanges: [string, string, string, string];
    choices: Array<{
      id: string;
      label: string;
      tone: 'alliance' | 'expose' | 'boss_deal';
      playerLine: string;
      reactions: Array<{ slot: 0 | 1 | 2 | 3; emotion: EmotionState; text: string }>;
      cloutDelta: number;
      dramaDelta: number;
      cashDelta?: number;
      reputationDelta?: number;
      memoryNote: string;
    }>;
  };
}

export const PLAYER_CALL_SCENARIOS: PlayerCallScenarioTemplate[] = [
  {
    id: 'pcall_wrong_butt_dial',
    situation: 'Accidental pocket dial catches castmate venting',
    subtitleTag: 'Mobile · Pocket Dial?',
    isShady: true,
    voicemailDuration: '0:27',
    build: (c) => ({
      topic: `${c.callerName} — Suspicious Open Line`,
      openingLine: `*muffled heels clicking* ...I swear if ${c.rivalName} thinks I’m splitting my percentage after "${c.branchTitle}", she lost her whole mind—WAIT, why is my screen lit up?! Hello?! How long you been on this line?!`,
      voicemailTranscript: `*muffled fabric rustling* "...nobody even noticed I swapped the seating chart before ${c.epTitle}..." *gasp* "...oh shit, I butt-dialed her! Hang up, hang up!" *line cuts*`,
      choices: [
        {
          id: 'pc_ally',
          label: 'Play dumb & laugh it off',
          tone: 'supportive',
          playerLine: `Relax, ${c.callerName}, all I heard was your heels clicking. You good? Sounded stressed.`,
          callerFollowUp: `*long exhale* Lord, thank you. Look, since I got you, my stylist hooked up a $${c.cashPerk.toLocaleString()} pop-up slot—want half?`,
          friendshipDelta: 9, rivalryDelta: -5, cloutDelta: 4, dramaDelta: 2, cashDelta: c.cashPerk, reputationDelta: 3,
          bonusPerkLabel: `Quiet Favor + $${c.cashPerk.toLocaleString()}`,
          memoryNote: `Covered for ${c.callerName}'s accidental pocket dial during ${c.epCode}`,
        },
        {
          id: 'pc_shady',
          label: 'Quote her exact words back',
          tone: 'shady',
          playerLine: `Oh I heard EVERY syllable about percentages, baby. Careful who you butt-dial in this house.`,
          callerFollowUp: `Wow. Eavesdropping like a hall monitor? Fine—keep my name warm, I’ll see you downstairs. *click*`,
          friendshipDelta: -7, rivalryDelta: 11, cloutDelta: 8, dramaDelta: 9, reputationDelta: -1,
          memoryNote: `Busted ${c.callerName} on a pocket dial during ${c.epCode}`,
        },
        {
          id: 'pc_boss',
          label: 'Trade silence for leverage',
          tone: 'boss',
          playerLine: `I didn’t hear a thing—so long as you tell me what ${c.rivalName} is planning before ${c.epTitle} wraps.`,
          callerFollowUp: `*nervous laugh* Cold-blooded. Alright, check your texts in two minutes, I’m sending the real roster.`,
          friendshipDelta: 5, rivalryDelta: -2, cloutDelta: 9, dramaDelta: 6, cashDelta: c.cashPerk + 1500, reputationDelta: 4,
          bonusPerkLabel: `Blackmail Intel + $${(c.cashPerk + 1500).toLocaleString()}`,
          memoryNote: `Turned ${c.callerName}'s pocket dial into insider intel during ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'pcall_bathroom_whisper',
    situation: 'Urgent whispered warning from locked glam bathroom',
    subtitleTag: 'Private · Low Voice',
    isShady: true,
    voicemailDuration: '0:34',
    build: (c) => ({
      topic: `${c.callerName} — Urgent Locked-Door Warning`,
      openingLine: `*faucet running in background* Shhh, don’t put me on speaker! I’m locked in the glam bathroom. ${c.rivalName} is downstairs telling producers "${c.branchTitle}" broke house rules—are you near the stairs?!`,
      voicemailTranscript: `*whispering over running water* "Pick up your damn phone! ${c.rivalName} just pulled ${c.thirdName} into the pantry with a folder of screenshots from ${c.epTitle}. Do NOT walk down there empty-handed!"`,
      choices: [
        {
          id: 'pc_ally',
          label: 'Thank her & coordinate entrance',
          tone: 'supportive',
          playerLine: `You just saved me a headache. Stay right there two minutes—we walk into that room side by side.`,
          callerFollowUp: `Locked in. I’m touching up my lip gloss now—let’s watch ${c.rivalName} choke on her own script.`,
          friendshipDelta: 11, rivalryDelta: -6, cloutDelta: 6, dramaDelta: 4, cashDelta: c.cashPerk, reputationDelta: 4,
          bonusPerkLabel: `Unified Front + $${c.cashPerk.toLocaleString()}`,
          memoryNote: `Coordinated a counter-entrance with ${c.callerName} during ${c.epCode}`,
        },
        {
          id: 'pc_shady',
          label: 'Question why she hid in the bathroom',
          tone: 'shady',
          playerLine: `Wait—you ran to the bathroom instead of checking her to her face? Don’t whisper to me if you scared.`,
          callerFollowUp: `Excuse me?! I risked my neck tipping you off and you got smoke for ME? Handle it solo then!`,
          friendshipDelta: -8, rivalryDelta: 10, cloutDelta: 7, dramaDelta: 9, reputationDelta: -2,
          memoryNote: `Pressed ${c.callerName} for hiding during her warning call in ${c.epCode}`,
        },
        {
          id: 'pc_boss',
          label: 'Tell her to record it',
          tone: 'boss',
          playerLine: `Crack the door an inch and hit voice memo. Let ${c.rivalName} lie on tape—I’ll pay your brand bonus out of my own deal.`,
          callerFollowUp: `*quiet smirk* Oh you play dirty-clean. Red light is already blinking—see you at the table.`,
          friendshipDelta: 7, rivalryDelta: -3, cloutDelta: 10, dramaDelta: 7, cashDelta: c.cashPerk + 2000, reputationDelta: 5,
          bonusPerkLabel: `Secret Audio Receipt + $${(c.cashPerk + 2000).toLocaleString()}`,
          memoryNote: `Had ${c.callerName} secretly record ${c.rivalName} during ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'pcall_crying_laughing_kitchen',
    situation: 'Hilarious chaotic friend call about a kitchen disaster',
    subtitleTag: 'FaceTime Audio · Laughing',
    isShady: false,
    voicemailDuration: '0:29',
    build: (c) => ({
      topic: `${c.callerName} — Dying Laughing Call`,
      openingLine: `*wheezing laughter, smoke alarm chirping once* I CANNOT BREATHE—${c.rivalName} tried to storm out dramatic after "${c.branchTitle}", tripped over a champagne bucket, and blamed the marble floor! Please tell me you got two seconds!`,
      voicemailTranscript: `*uncontrollable giggling* "Girl call me back right now! ${c.thirdName} just burnt garlic bread trying to eavesdrop and ${c.rivalName} is waving a silk robe at the smoke detector like it’s a club fan!"`,
      choices: [
        {
          id: 'pc_ally',
          label: 'Crack up & bring snacks',
          tone: 'supportive',
          playerLine: `No way she fought the marble floor AND lost! Hold the kitchen—I’m bringing cold glasses and we’re rating her form out of ten.`,
          callerFollowUp: `HAHAHA hurry up before security sweeps the ice! Oh—and my promoter texted, they wanna book us both for a $${c.cashPerk.toLocaleString()} host drop!`,
          friendshipDelta: 12, rivalryDelta: -5, cloutDelta: 5, dramaDelta: 1, cashDelta: c.cashPerk, reputationDelta: 4,
          bonusPerkLabel: `Bestie Host Booking + $${c.cashPerk.toLocaleString()}`,
          memoryNote: `Laughed off the tension with ${c.callerName} during ${c.epCode}`,
        },
        {
          id: 'pc_shady',
          label: 'Ask if she filmed the fall',
          tone: 'shady',
          playerLine: `Tell me you caught that slip in 4K. If ${c.rivalName} wants to talk slick in ${c.epTitle}, let the internet see her balance.`,
          callerFollowUp: `Girl you are EVIL—and yes, it’s sitting in my Favorites folder waiting on your signal.`,
          friendshipDelta: 4, rivalryDelta: 4, cloutDelta: 9, dramaDelta: 8, reputationDelta: -1,
          memoryNote: `Plotted a viral clip leak with ${c.callerName} during ${c.epCode}`,
        },
        {
          id: 'pc_boss',
          label: 'Turn comedy into a distraction',
          tone: 'boss',
          playerLine: `Keep everybody laughing in the kitchen for five minutes—while ${c.rivalName} is embarrassed, I’m locking the sponsor contract upstairs.`,
          callerFollowUp: `Look at you thinking three chess moves ahead while I’m over here wheezing. Say less, I’ll stall ‘em!`,
          friendshipDelta: 8, rivalryDelta: -3, cloutDelta: 8, dramaDelta: 3, cashDelta: c.cashPerk + 2500, reputationDelta: 5,
          bonusPerkLabel: `Distraction Play + $${(c.cashPerk + 2500).toLocaleString()}`,
          memoryNote: `Used ${c.callerName}'s kitchen distraction to secure a deal in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'pcall_late_night_apology',
    situation: 'Vulnerable real talk and unexpected apology',
    subtitleTag: 'Mobile · Quiet Night',
    isShady: false,
    voicemailDuration: '0:41',
    build: (c) => ({
      topic: `${c.callerName} — Real Talk After Dark`,
      openingLine: `*soft sigh, crickets outside* Hey... I know it’s late and I probably looked crazy in ${c.epTitle}. Watching "${c.branchTitle}" hit a nerve because back home nobody ever backed me when it counted. I owe you an apology.`,
      voicemailTranscript: `*long pause* "Hey, it’s ${c.callerName}. No drama, no cameras. I hated how I came at you earlier. My mom watched last season and told me I was fighting people who weren’t even my enemy. Just wanted you to hear that."`,
      choices: [
        {
          id: 'pc_ally',
          label: 'Accept & open up back',
          tone: 'supportive',
          playerLine: `Takes a real woman to pick up the phone and say that, ${c.callerName}. We’re good—leave that old tension in yesterday.`,
          callerFollowUp: `*voice softens* Thank you. Seriously. I got a $${c.cashPerk.toLocaleString()} panel invite tomorrow and I’m putting your name on the flyer with mine.`,
          friendshipDelta: 13, rivalryDelta: -9, cloutDelta: 5, dramaDelta: -3, cashDelta: c.cashPerk, reputationDelta: 6,
          bonusPerkLabel: `Peace Pact + $${c.cashPerk.toLocaleString()}`,
          memoryNote: `Squashed beef and bonded honestly with ${c.callerName} during ${c.epCode}`,
        },
        {
          id: 'pc_shady',
          label: 'Call it fake damage control',
          tone: 'shady',
          playerLine: `Cute speech, ${c.callerName}, but save the violins. You only apologize when the votes start shifting.`,
          callerFollowUp: `*cold silence* ...Alright. Glad I found out where your heart is before I trusted you again. Goodnight.`,
          friendshipDelta: -9, rivalryDelta: 12, cloutDelta: 6, dramaDelta: 8, reputationDelta: -3,
          memoryNote: `Rejected ${c.callerName}'s sincere late-night apology in ${c.epCode}`,
        },
        {
          id: 'pc_boss',
          label: 'Accept with clear boundaries',
          tone: 'boss',
          playerLine: `I respect you calling. No fake hugs—just show me loyalty when ${c.rivalName} tries to spin the room tomorrow.`,
          callerFollowUp: `Fair. Actions over talk—you’ll see where I stand the second we sit down.`,
          friendshipDelta: 8, rivalryDelta: -5, cloutDelta: 7, dramaDelta: 0, cashDelta: c.cashPerk + 1000, reputationDelta: 5,
          bonusPerkLabel: `Earned Respect + $${(c.cashPerk + 1000).toLocaleString()}`,
          memoryNote: `Set firm executive boundaries on ${c.callerName}'s apology call in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'pcall_driver_backseat_tea',
    situation: 'Call from black SUV while traffic honks outside',
    subtitleTag: 'Car Bluetooth · Traffic',
    isShady: true,
    voicemailDuration: '0:33',
    build: (c) => ({
      topic: `${c.callerName} — Black SUV Backseat Tip`,
      openingLine: `*car horn honks, turn signal clicking* Yo! I’m in the Sprinter ten minutes out and the driver just spilled something wild—${c.rivalName} booked a private meeting right after "${c.branchTitle}" with an outside publicist!`,
      voicemailTranscript: `*road noise, bass thumping low* "Yo pick up! We just passed ${c.rivalName} stepping out of a tinted Maybach with some blogger from the blogs. She’s planting a story before ${c.epTitle} even finishes!"`,
      choices: [
        {
          id: 'pc_ally',
          label: 'Meet her at the gate',
          tone: 'supportive',
          playerLine: `Text me when you pull through the iron gates—we’re greeting her together before she even takes her heels off.`,
          callerFollowUp: `Bet! Driver, step on it—and grab my tote, I brought a $${c.cashPerk.toLocaleString()} brand check for both of us!`,
          friendshipDelta: 10, rivalryDelta: -4, cloutDelta: 6, dramaDelta: 5, cashDelta: c.cashPerk, reputationDelta: 3,
          bonusPerkLabel: `Gate Ambush + $${c.cashPerk.toLocaleString()}`,
          memoryNote: `Partnered with ${c.callerName} at the mansion gate during ${c.epCode}`,
        },
        {
          id: 'pc_shady',
          label: 'Accuse her of tracking castmates',
          tone: 'shady',
          playerLine: `Hold on—why are YOU keeping tabs on everybody’s driver? Sounds like you doing blogger work yourself.`,
          callerFollowUp: `Oh my God, I try to give you a heads-up and you act like I’m the ops! Next time get blindsided! *click*`,
          friendshipDelta: -7, rivalryDelta: 10, cloutDelta: 6, dramaDelta: 8, reputationDelta: -1,
          memoryNote: `Accused ${c.callerName} of playing blogger during ${c.epCode}`,
        },
        {
          id: 'pc_boss',
          label: 'Call the publicist first',
          tone: 'boss',
          playerLine: `Get me that publicist’s agency name before you pull up. By the time ${c.rivalName} hits the foyer, I’ll already own the headline.`,
          callerFollowUp: `*whistles low* Now THAT is boardroom cold. Sending the contact card right now.`,
          friendshipDelta: 7, rivalryDelta: -3, cloutDelta: 10, dramaDelta: 6, cashDelta: c.cashPerk + 2500, reputationDelta: 6,
          bonusPerkLabel: `PR Hijack + $${(c.cashPerk + 2500).toLocaleString()}`,
          memoryNote: `Intercepted ${c.rivalName}'s PR play using ${c.callerName}'s SUV tip in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'pcall_interrupted_knock',
    situation: 'Call interrupted mid-sentence by someone walking in',
    subtitleTag: 'Mobile · Interrupted',
    isShady: true,
    voicemailDuration: '0:26',
    build: (c) => ({
      topic: `${c.callerName} — Cut-Off Secret Call`,
      openingLine: `Listen fast—before somebody walks past my door. The person who actually started the rumor during "${c.branchTitle}" wasn’t ${c.rivalName}, it was—*sharp door knock*—OH hey! No, I’m just ordering sushi! ...Are you still there?!`,
      voicemailTranscript: `*door slams softly* "Okay I have ten seconds before ${c.thirdName} comes back for her charger. Stop trusting the quietest girl at the table in ${c.epTitle}—she’s playing both bedrooms!" *beep*`,
      choices: [
        {
          id: 'pc_ally',
          label: 'Play along with the sushi cover',
          tone: 'supportive',
          playerLine: `Yeah girl, make sure you get spicy tuna and extra ginger—we’ll finish our order upstairs in ten.`,
          callerFollowUp: `*suppressing a laugh* Perfect, extra ginger it is. Appreciate you catching the code—check your inbox.`,
          friendshipDelta: 10, rivalryDelta: -5, cloutDelta: 6, dramaDelta: 4, cashDelta: c.cashPerk, reputationDelta: 4,
          bonusPerkLabel: `Coded Alliance + $${c.cashPerk.toLocaleString()}`,
          memoryNote: `Played along with ${c.callerName}'s coded interrupted call in ${c.epCode}`,
        },
        {
          id: 'pc_shady',
          label: 'Yell through the receiver',
          tone: 'shady',
          playerLine: `SUSHI?! Tell whoever just walked in your room to get on the phone since everybody got secrets!`,
          callerFollowUp: `*panicked gasp* ARE YOU CRAZY?! You just blew my whole cover!! *call drops*`,
          friendshipDelta: -9, rivalryDelta: 12, cloutDelta: 9, dramaDelta: 12, reputationDelta: -2,
          memoryNote: `Blew ${c.callerName}'s cover over speaker during ${c.epCode}`,
        },
        {
          id: 'pc_boss',
          label: 'Stay silent & listen to the room',
          tone: 'boss',
          playerLine: `Don’t hang up—set your phone face-down on the vanity. I want to hear how she talks when she thinks nobody’s listening.`,
          callerFollowUp: `*phone clicks against marble* ...Copy that. Stay muted and take notes.`,
          friendshipDelta: 6, rivalryDelta: -2, cloutDelta: 9, dramaDelta: 7, cashDelta: c.cashPerk + 2000, reputationDelta: 4,
          bonusPerkLabel: `Live Wiretap + $${(c.cashPerk + 2000).toLocaleString()}`,
          memoryNote: `Listened in on a live vanity hot-mic with ${c.callerName} in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'pcall_glam_emergency_comedy',
    situation: 'Chaotic glam-room crisis right before cameras roll',
    subtitleTag: 'Glam Line · Panic',
    isShady: false,
    voicemailDuration: '0:28',
    build: (c) => ({
      topic: `${c.callerName} — Glam Emergency SOS`,
      openingLine: `*blow dryer roaring, then clicks off* Emergency! Code red! Somebody hid my spare lashes right after "${c.branchTitle}" and my zipper just jammed halfway up my back—if you walk past my suite with safety pins I owe you my life!`,
      voicemailTranscript: `*zipper struggling* "Girl if you hear this, bring fashion tape! ${c.rivalName} walked past my room smirking with a whole manicure kit and suddenly my gown zipper won’t budge!"`,
      choices: [
        {
          id: 'pc_ally',
          label: 'Slide through with backup kit',
          tone: 'supportive',
          playerLine: `Don’t move—I’ve got mink lashes and double-sided tape in my clutch. Nobody walks out looking busted on my watch.`,
          callerFollowUp: `YOU ARE AN ANGEL!! Swear on everything, I’m splitting my $${c.cashPerk.toLocaleString()} glam-brand promo with you tonight!`,
          friendshipDelta: 12, rivalryDelta: -6, cloutDelta: 5, dramaDelta: 1, cashDelta: c.cashPerk, reputationDelta: 5,
          bonusPerkLabel: `Sisterhood Save + $${c.cashPerk.toLocaleString()}`,
          memoryNote: `Rescued ${c.callerName}'s wardrobe emergency before cameras rolled in ${c.epCode}`,
        },
        {
          id: 'pc_shady',
          label: 'Roast her outfit choice',
          tone: 'shady',
          playerLine: `Maybe that zipper is trying to save you from wearing the same silhouette twice, sis.`,
          callerFollowUp: `OH, you got jokes now?! Watch how fast I remember that when it’s time to vote!`,
          friendshipDelta: -7, rivalryDelta: 10, cloutDelta: 7, dramaDelta: 7, reputationDelta: -1,
          memoryNote: `Roasted ${c.callerName} during her wardrobe SOS in ${c.epCode}`,
        },
        {
          id: 'pc_boss',
          label: 'Help her & inspect who touched her rack',
          tone: 'boss',
          playerLine: `I’ll zip you up—and while we’re at it, check the hallway camera timestamp. Sabotaging wardrobe is amateur hour.`,
          callerFollowUp: `YES! If ${c.rivalName} touched my rack, I’m sending her the tailoring bill live on camera.`,
          friendshipDelta: 9, rivalryDelta: -4, cloutDelta: 8, dramaDelta: 5, cashDelta: c.cashPerk + 1500, reputationDelta: 4,
          bonusPerkLabel: `Wardrobe Audit + $${(c.cashPerk + 1500).toLocaleString()}`,
          memoryNote: `Helped ${c.callerName} and traced wardrobe sabotage during ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'pcall_hometown_reality_check',
    situation: 'Grounded pep talk connecting streets to boardroom',
    subtitleTag: 'Mobile · Real Check-In',
    isShady: false,
    voicemailDuration: '0:36',
    build: (c) => ({
      topic: `${c.callerName} — Keep Your Eyes on the Bag`,
      openingLine: `*ice clinking in a glass* Yo, breathe for two seconds. I watched you handle "${c.branchTitle}" and I’m proud of you—just don’t let ${c.rivalName} bait you into losing your cool over pocket change when there’s real equity on the table.`,
      voicemailTranscript: `*steady voice* "Hey, just checking your temperature after ${c.epTitle}. Remember why we signed these contracts—not to scream for free clips, to leave with ownership. Call me when you clear your head."`,
      choices: [
        {
          id: 'pc_ally',
          label: 'Match her focus & toast',
          tone: 'supportive',
          playerLine: `Needed that reminder, ${c.callerName}. Half this house chases five-minute clips—we’re leaving with titles and checks.`,
          callerFollowUp: `That’s my partner right there! My accountant just cleared our $${c.cashPerk.toLocaleString()} appearance split—let’s eat.`,
          friendshipDelta: 11, rivalryDelta: -5, cloutDelta: 6, dramaDelta: -2, cashDelta: c.cashPerk, reputationDelta: 6,
          bonusPerkLabel: `Executive Focus + $${c.cashPerk.toLocaleString()}`,
          memoryNote: `Locked into long-game business focus with ${c.callerName} during ${c.epCode}`,
        },
        {
          id: 'pc_shady',
          label: 'Tell her don’t lecture you',
          tone: 'shady',
          playerLine: `Save the TED Talk, ${c.callerName}. I can handle ${c.rivalName} AND cash my checks without a babysitter.`,
          callerFollowUp: `Alright, big boss—don’t say I didn’t warn you when she pushes your buttons in front of the investors.`,
          friendshipDelta: -6, rivalryDelta: 8, cloutDelta: 6, dramaDelta: 6, reputationDelta: -1,
          memoryNote: `Brushed off ${c.callerName}'s business advice call in ${c.epCode}`,
        },
        {
          id: 'pc_boss',
          label: 'Pitch a joint venture right now',
          tone: 'boss',
          playerLine: `Since you talking equity—stop waiting on the show’s stipend. Pool our names tonight and pitch the sponsor directly.`,
          callerFollowUp: `*laughs admiringly* Okay, now you speaking my exact language! Drafting the one-pager right now.`,
          friendshipDelta: 9, rivalryDelta: -4, cloutDelta: 9, dramaDelta: 2, cashDelta: c.cashPerk + 3000, reputationDelta: 7,
          bonusPerkLabel: `Joint Venture + $${(c.cashPerk + 3000).toLocaleString()}`,
          memoryNote: `Launched a joint sponsor pitch with ${c.callerName} during ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'pcall_heated_callout',
    situation: 'Instant furious call right after feeling disrespected',
    subtitleTag: 'Mobile · Heated',
    isShady: true,
    voicemailDuration: '0:32',
    build: (c) => ({
      topic: `${c.callerName} — Direct Smoke Call`,
      openingLine: `Don’t even say hello! You really stood there during "${c.branchTitle}" and let ${c.rivalName} smirk at my expense?! We got a problem or you just forgot who had your back week one?!`,
      voicemailTranscript: `*pacing footsteps* "Oh so you sending me to voicemail now?! Cute! Keep ducking my calls—when we hit the floor in ${c.epTitle}, I’m saying EVERYTHING in front of every camera in the building!"`,
      choices: [
        {
          id: 'pc_ally',
          label: 'De-escalate with real respect',
          tone: 'supportive',
          playerLine: `Lower your blood pressure, ${c.callerName}. I didn’t take her side—I let her talk herself into a trap so you wouldn’t catch a fine.`,
          callerFollowUp: `*deep breath* ...Wait. You serious? Okay, fine, maybe I jumped the gun. Still—warn me next time before I pop off!`,
          friendshipDelta: 8, rivalryDelta: -6, cloutDelta: 4, dramaDelta: -1, cashDelta: c.cashPerk, reputationDelta: 4,
          bonusPerkLabel: `Cooled Beef + $${c.cashPerk.toLocaleString()}`,
          memoryNote: `Talked ${c.callerName} down from an explosive phone call in ${c.epCode}`,
        },
        {
          id: 'pc_shady',
          label: 'Match her volume tenfold',
          tone: 'shady',
          playerLine: `Fix your tone before I hang up in your ear! I don’t answer to you, ${c.callerName}, and if you want smoke, bring it downstairs!`,
          callerFollowUp: `OH BET!! Don’t even sit down—I’m putting my hoops on right now!! *line slams shut*`,
          friendshipDelta: -10, rivalryDelta: 14, cloutDelta: 10, dramaDelta: 12, reputationDelta: -2,
          memoryNote: `Went nuclear on ${c.callerName} over the phone during ${c.epCode}`,
        },
        {
          id: 'pc_boss',
          label: 'Redirect her fire onto rival',
          tone: 'boss',
          playerLine: `You’re yelling at the wrong phone. ${c.rivalName} wanted us arguing while she steals the spotlight—flip that fire on her and we both cash out.`,
          callerFollowUp: `*short pause* ...Damn. She really DID smirk right when I walked off. Alright, truce—let’s ruin her night.`,
          friendshipDelta: 7, rivalryDelta: -4, cloutDelta: 8, dramaDelta: 7, cashDelta: c.cashPerk + 1500, reputationDelta: 4,
          bonusPerkLabel: `Redirected Smoke + $${(c.cashPerk + 1500).toLocaleString()}`,
          memoryNote: `Redirected ${c.callerName}'s anger back at ${c.rivalName} in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'pcall_vip_afterparty_invite',
    situation: 'Glamorous VIP promoter invite with strings attached',
    subtitleTag: 'VIP Line · Club Bass',
    isShady: false,
    voicemailDuration: '0:30',
    build: (c) => ({
      topic: `${c.callerName} — Velvet Rope VIP Call`,
      openingLine: `*muffled bass from downstairs* Yo, the promoter just texted—they want TWO faces from ${c.epTitle} on the velvet-rope flyer tonight for $${c.cashPerk.toLocaleString()} cash, no drama clause. You riding with me or staying in the house?`,
      voicemailTranscript: `*club music fading in* "Girl, where you at?! Velvet rope table is waiting and they’re paying $${c.cashPerk.toLocaleString()} just to toast on camera. If you sleep on this, ${c.rivalName} is gonna beg for your wristband!"`,
      choices: [
        {
          id: 'pc_ally',
          label: 'Lock the VIP section together',
          tone: 'supportive',
          playerLine: `Hold my wristband—I’m grabbing my heels now. Let’s show the city who really owns the night.`,
          callerFollowUp: `YESSIR!! Bottle parade with our names on the LED board—pull up in five!`,
          friendshipDelta: 11, rivalryDelta: -5, cloutDelta: 8, dramaDelta: 2, cashDelta: c.cashPerk, reputationDelta: 4,
          bonusPerkLabel: `VIP Appearance + $${c.cashPerk.toLocaleString()}`,
          memoryNote: `Hit the VIP appearance with ${c.callerName} during ${c.epCode}`,
        },
        {
          id: 'pc_shady',
          label: 'Ask who else is on the guest list',
          tone: 'shady',
          playerLine: `Before I get dressed—did you invite ${c.rivalName} too? Because I’m not sharing a booth with fake smiles.`,
          callerFollowUp: `Relax, her name got crossed off at the door! Though now you got me wondering why she’s living rent-free in your head.`,
          friendshipDelta: -3, rivalryDelta: 5, cloutDelta: 6, dramaDelta: 6, reputationDelta: 0,
          memoryNote: `Checked the VIP guest list with ${c.callerName} during ${c.epCode}`,
        },
        {
          id: 'pc_boss',
          label: 'Negotiate double the host fee',
          tone: 'boss',
          playerLine: `Tell the promoter our trending numbers after "${c.branchTitle}" just doubled the door—make it $${(c.cashPerk + 2500).toLocaleString()} or we stay booked elsewhere.`,
          callerFollowUp: `*cackles* He literally texted "DONE" in four seconds!! Remind me never to negotiate against you!`,
          friendshipDelta: 8, rivalryDelta: -3, cloutDelta: 10, dramaDelta: 3, cashDelta: c.cashPerk + 2500, reputationDelta: 6,
          bonusPerkLabel: `Negotiated Double Fee + $${(c.cashPerk + 2500).toLocaleString()}`,
          memoryNote: `Doubled the VIP host fee on ${c.callerName}'s call in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'pcall_laugh_turns_serious',
    situation: 'Call starts playful then suddenly exposes a real betrayal',
    subtitleTag: 'Mobile · Plot Twist',
    isShady: true,
    voicemailDuration: '0:38',
    build: (c) => ({
      topic: `${c.callerName} — Joke That Turns Dead Serious`,
      openingLine: `*laughing* Girl tell me why ${c.thirdName} wore sunglasses indoors during "${c.branchTitle}" like she’s in witness—hold on, wait a second... why is my email pinging? Yo, stop laughing. Somebody just altered our call sheet for ${c.epTitle}.`,
      voicemailTranscript: `*starts chuckling, then voice drops flat* "I was calling to clown ${c.thirdName}’s shades, and then my manager forwarded a revised sponsor sheet with YOUR name mysteriously wiped off. Call me immediately—this ain’t funny anymore."`,
      choices: [
        {
          id: 'pc_ally',
          label: 'Investigate the email together',
          tone: 'supportive',
          playerLine: `Forward me that PDF right now. Whoever thinks they’re erasing people off paper picked the wrong two to test.`,
          callerFollowUp: `Sent! Look at the metadata author—it’s signed from the penthouse tablet. We got ‘em dead to rights.`,
          friendshipDelta: 11, rivalryDelta: -5, cloutDelta: 7, dramaDelta: 6, cashDelta: c.cashPerk, reputationDelta: 5,
          bonusPerkLabel: `Metadata Receipt + $${c.cashPerk.toLocaleString()}`,
          memoryNote: `Uncovered altered paperwork with ${c.callerName} during ${c.epCode}`,
        },
        {
          id: 'pc_shady',
          label: 'Suspect she tampered with it herself',
          tone: 'shady',
          playerLine: `Funny how YOU got the altered sheet before anybody else. Sure you didn’t edit it and call to look innocent?`,
          callerFollowUp: `Excuse the hell out of me?! I’m looking at your name scratched out trying to help you and you accusing ME?! Good luck!`,
          friendshipDelta: -9, rivalryDelta: 12, cloutDelta: 7, dramaDelta: 10, reputationDelta: -2,
          memoryNote: `Accused ${c.callerName} of forging the sponsor sheet in ${c.epCode}`,
        },
        {
          id: 'pc_boss',
          label: 'CC the executive producers immediately',
          tone: 'boss',
          playerLine: `Don’t confront anybody yet—reply-all to the sponsor and CC legal. Watch whoever forged it sweat in real time.`,
          callerFollowUp: `*slow clap over the line* Ohhh that’s ruthless. Hitting send right now—grab popcorn.`,
          friendshipDelta: 8, rivalryDelta: -3, cloutDelta: 10, dramaDelta: 8, cashDelta: c.cashPerk + 2500, reputationDelta: 6,
          bonusPerkLabel: `Boardroom Check + $${(c.cashPerk + 2500).toLocaleString()}`,
          memoryNote: `Exposed altered paperwork via legal CC with ${c.callerName} in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'pcall_catering_tea_spill',
    situation: 'Production assistant overheard secret alliance by craft services',
    subtitleTag: 'Mobile · Backstage Tea',
    isShady: true,
    voicemailDuration: '0:29',
    build: (c) => ({
      topic: `${c.callerName} — Craft Services Leak`,
      openingLine: `*crunching ice softly* You didn’t hear this from me, okay? I was grabbing sparkling water behind the curtain after "${c.branchTitle}" and heard ${c.rivalName} offering ${c.thirdName} immunity if they both freeze you out.`,
      voicemailTranscript: `*whispering near clinking plates* "Pick up! ${c.rivalName} is literally brokering a side-deal by the catering table right now. She promised ${c.thirdName} top billing in ${c.epTitle} if she flips on you!"`,
      choices: [
        {
          id: 'pc_ally',
          label: 'Thank her & lock votes',
          tone: 'supportive',
          playerLine: `Good looking out, ${c.callerName}. Stay close to ${c.thirdName}—if she even thinks about flipping, we’ll know before dessert.`,
          callerFollowUp: `Already on it. And hey, my agent cleared a $${c.cashPerk.toLocaleString()} cameo bonus for keeping our duo intact.`,
          friendshipDelta: 10, rivalryDelta: -5, cloutDelta: 6, dramaDelta: 5, cashDelta: c.cashPerk, reputationDelta: 4,
          bonusPerkLabel: `Vote Shield + $${c.cashPerk.toLocaleString()}`,
          memoryNote: `Blocked a backstage freeze-out with ${c.callerName} in ${c.epCode}`,
        },
        {
          id: 'pc_shady',
          label: 'Tell her stop being messy',
          tone: 'shady',
          playerLine: `You always lurking behind curtains, ${c.callerName}. If ${c.rivalName} wants a war, she knows where to find me.`,
          callerFollowUp: `Calling ME messy when I’m saving your seat? Alright tough girl, handle two against one by yourself.`,
          friendshipDelta: -6, rivalryDelta: 9, cloutDelta: 7, dramaDelta: 8, reputationDelta: -1,
          memoryNote: `Dismissed ${c.callerName}'s backstage tip during ${c.epCode}`,
        },
        {
          id: 'pc_boss',
          label: 'Outbid rival for third castmate',
          tone: 'boss',
          playerLine: `Walk right up to ${c.thirdName} and tell her I’ll double whatever ${c.rivalName} promised—on paper, not whispers.`,
          callerFollowUp: `*laughs* Watch ${c.rivalName}’s jaw hit the carpet when ${c.thirdName} walks over to our table!`,
          friendshipDelta: 8, rivalryDelta: -3, cloutDelta: 9, dramaDelta: 7, cashDelta: c.cashPerk + 2000, reputationDelta: 5,
          bonusPerkLabel: `Counter-Offer Flip + $${(c.cashPerk + 2000).toLocaleString()}`,
          memoryNote: `Outbid ${c.rivalName}'s backstage deal via ${c.callerName} in ${c.epCode}`,
        },
      ],
    }),
  },
];

export const DUAL_CALL_SCENARIOS: DualCallScenarioTemplate[] = [
  {
    id: 'dcall_missing_designer_heels',
    situation: 'Chaotic accusation over borrowed designer heels before shoot',
    voicemailDuration: '0:39',
    build: (c) => ({
      topic: `${c.callerName} vs. ${c.rivalName} — Missing Heels Blowup`,
      voicemailTranscript: `[AUTO-VOICEMAIL] ${c.callerName}: "Tell her she better check the glam closet!" ${c.rivalName}: "I don’t wear your size, ${c.callerName}! And stop calling three-way trying to recruit backup after '${c.branchTitle}'!" *beep*`,
      exchanges: [
        `Don’t smile on this camera, ${c.rivalName}! My red bottoms walked out of my suite ten minutes after "${c.branchTitle}" and guess who was lurking in my hallway?!`,
        `Girl, first of all, your feet are two sizes bigger than mine—don’t flatter yourself! You’re just salty everybody’s talking about ${c.epTitle} instead of your outfit!`,
        `Keep running your mouth! Security is pulling the hallway footage right now and if I see your satin robe near my doorknob, we’re cancelling dinner!`,
        `Pull it then!! Wait—hold up, why does it say a third line just connected?! Who’s sitting here watching us argue for free?!`,
      ],
      choices: [
        {
          id: 'dci_top',
          label: `Back ${c.callerName}`,
          tone: 'back_top',
          playerLine: `It’s me—and honestly, touching somebody’s wardrobe is corny as hell. Open your closet on camera, ${c.rivalName}, end it right now.`,
          topReaction: `THANK YOU!! Flip that camera around right now if you’re so innocent!`,
          bottomReaction: `Oh y’all ganging up on me over ugly heels?! Watch how icy this house gets next scene!`,
          topFriendshipDelta: 12, topRivalryDelta: -6, bottomFriendshipDelta: -9, bottomRivalryDelta: 13,
          cloutDelta: 8, dramaDelta: 9, cashDelta: 3500, reputationDelta: 2,
          memoryNote: `Backed ${c.callerName} during the designer heels blowup in ${c.epCode}`,
        },
        {
          id: 'dci_bottom',
          label: `Back ${c.rivalName}`,
          tone: 'back_bottom',
          playerLine: `Chill, ${c.callerName}—your assistant moved your shoe bags downstairs during "${c.branchTitle}". Don’t accuse ${c.rivalName} without receipts.`,
          topReaction: `Wait—you’re defending HER on MY call?! Unbelievable!`,
          bottomReaction: `Finally somebody with common sense! Appreciate you shutting down that fake accusation!`,
          topFriendshipDelta: -9, topRivalryDelta: 12, bottomFriendshipDelta: 12, bottomRivalryDelta: -6,
          cloutDelta: 8, dramaDelta: 8, cashDelta: 3500, reputationDelta: 3,
          memoryNote: `Defended ${c.rivalName} against ${c.callerName}'s heels accusation in ${c.epCode}`,
        },
        {
          id: 'dci_stir',
          label: 'Point out BOTH are stalling',
          tone: 'stir_both',
          playerLine: `Y’all screaming over shoes while ${c.thirdName} is downstairs charming the sponsor in ${c.epTitle}. Keep arguing—more screen time for me.`,
          topReaction: `WAIT—${c.thirdName} is downstairs with the sponsor RIGHT NOW?!`,
          bottomReaction: `You are diabolical for letting us yell for three minutes first!! *hangs up*`,
          topFriendshipDelta: -3, topRivalryDelta: 7, bottomFriendshipDelta: -3, bottomRivalryDelta: 7,
          cloutDelta: 13, dramaDelta: 12, cashDelta: 6500, reputationDelta: 4,
          memoryNote: `Outsmarted both ${c.callerName} & ${c.rivalName} on their heels call in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'dcall_leaked_voice_note',
    situation: 'Explosive split-screen confrontation over a leaked voice note',
    voicemailDuration: '0:44',
    build: (c) => ({
      topic: `${c.callerName} vs. ${c.rivalName} — Leaked Voice Note Clash`,
      voicemailTranscript: `[AUTO-VOICEMAIL] ${c.callerName}: "Play the rest of the clip, ${c.rivalName}!" ${c.rivalName}: "Why didn’t she pick up?! She knows damn well what was on that 2 a.m. voice note!" *static*`,
      exchanges: [
        `You got real bold forwarding a cut-up voice note to the group chat after "${c.branchTitle}", ${c.rivalName}! Why didn’t you play the first thirty seconds?!`,
        `Because the last ten seconds told everybody all they needed to hear! You were literally laughing about flipping on the whole house!`,
        `I was joking about the catering budget, you messy snake! You spliced that audio like a shady YouTube editor and you know it!`,
        `Say it louder—wait, who just merged onto our call?! Don’t tell me you’ve been listening to this whole meltdown!`,
      ],
      choices: [
        {
          id: 'dci_top',
          label: `Back ${c.callerName}`,
          tone: 'back_top',
          playerLine: `Drop the full unedited audio, ${c.rivalName}. Cropped receipts only expose the person who clipped them.`,
          topReaction: `PERIOD!! Tell her again—play the whole two minutes or delete your post!`,
          bottomReaction: `Oh so you’re her lawyer now?! Keep that same energy when the full tape drops!`,
          topFriendshipDelta: 12, topRivalryDelta: -6, bottomFriendshipDelta: -9, bottomRivalryDelta: 13,
          cloutDelta: 9, dramaDelta: 10, cashDelta: 4000, reputationDelta: 3,
          memoryNote: `Demanded unedited receipts to back ${c.callerName} in ${c.epCode}`,
        },
        {
          id: 'dci_bottom',
          label: `Back ${c.rivalName}`,
          tone: 'back_bottom',
          playerLine: `Nah, ${c.callerName}, that was your voice on the track. Don’t blame editing because you got caught talking slick.`,
          topReaction: `Excuse me?! You cosigning a spliced clip against me?! Watch your back!`,
          bottomReaction: `THANK YOU!! At least somebody in ${c.epTitle} knows how to use their ears!`,
          topFriendshipDelta: -10, topRivalryDelta: 13, bottomFriendshipDelta: 12, bottomRivalryDelta: -6,
          cloutDelta: 9, dramaDelta: 10, cashDelta: 4000, reputationDelta: 2,
          memoryNote: `Backed ${c.rivalName}'s leaked audio receipt in ${c.epCode}`,
        },
        {
          id: 'dci_stir',
          label: 'Reveal you have BOTH voice notes',
          tone: 'stir_both',
          playerLine: `Cute argument—except I’ve got voice notes from BOTH of y’all from last Tuesday. Keep yelling and I’ll drop a double album.`,
          topReaction: `HOLD ON—who gave you my Tuesday texts?!`,
          bottomReaction: `You are straight up terrifying!! Put the phone down!!`,
          topFriendshipDelta: -4, topRivalryDelta: 8, bottomFriendshipDelta: -4, bottomRivalryDelta: 8,
          cloutDelta: 14, dramaDelta: 13, cashDelta: 6500, reputationDelta: 3,
          memoryNote: `Checked both ${c.callerName} and ${c.rivalName} with double receipts in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'dcall_dinner_seating_war',
    situation: 'Petty pre-dinner seating chart war escalates fast',
    voicemailDuration: '0:36',
    build: (c) => ({
      topic: `${c.callerName} vs. ${c.rivalName} — Head-of-Table War`,
      voicemailTranscript: `[AUTO-VOICEMAIL] ${c.callerName}: "Move my place card one more time!" ${c.rivalName}: "Nobody crowned you CEO of the dining room! Tell the boss to call us back before dinner turns into a food fight!"`,
      exchanges: [
        `Why is my name card sitting by the kitchen swinging door after "${c.branchTitle}"?! You really tried to demote me at dinner, ${c.rivalName}?!`,
        `Oh please, you’re lucky you even got a chair near the chandelier! The investors sit next to people who deliver numbers, not tantrums!`,
        `Numbers?! Honey, my name carries half the promo reel for ${c.epTitle}—touch my place card again and I’m flipping the centerpiece!`,
        `Flip it and see who pays the deposit—wait, why is the call timer blinking green?! Somebody else is listening on this line!`,
      ],
      choices: [
        {
          id: 'dci_top',
          label: `Give ${c.callerName} the VIP seat`,
          tone: 'back_top',
          playerLine: `Put ${c.callerName} right beside me at the head of the table. She earned her chair—stop playing petty hostess, ${c.rivalName}.`,
          topReaction: `YES MA’AM!! Now go polish my champagne flute, ${c.rivalName}!`,
          bottomReaction: `Wow, favoritism live on video! Don’t cry when the table flips on you tonight!`,
          topFriendshipDelta: 12, topRivalryDelta: -6, bottomFriendshipDelta: -9, bottomRivalryDelta: 13,
          cloutDelta: 8, dramaDelta: 9, cashDelta: 3500, reputationDelta: 2,
          memoryNote: `Seated ${c.callerName} at the head of the table during ${c.epCode}`,
        },
        {
          id: 'dci_bottom',
          label: `Back ${c.rivalName}'s seating plan`,
          tone: 'back_bottom',
          playerLine: `Stop whining over a paper card, ${c.callerName}. ${c.rivalName} arranged the investor seating for business, not ego.`,
          topReaction: `Business?! Oh so we’re pretending she wasn’t being shady?! Bet!`,
          bottomReaction: `Period!! Real executives understand optics—see you at the front of the table!`,
          topFriendshipDelta: -9, topRivalryDelta: 13, bottomFriendshipDelta: 12, bottomRivalryDelta: -6,
          cloutDelta: 8, dramaDelta: 9, cashDelta: 3500, reputationDelta: 3,
          memoryNote: `Backed ${c.rivalName}'s dinner seating chart in ${c.epCode}`,
        },
        {
          id: 'dci_stir',
          label: 'Claim BOTH head chairs for yourself',
          tone: 'stir_both',
          playerLine: `Actually, I already texted the maître d’. Neither one of y’all sits at the head tonight—my investors and I do. Enjoy the view from the middle.`,
          topReaction: `WAIT WHAT?! You redid the whole chart behind our backs?!`,
          bottomReaction: `Cold as hell!! I’m mad AND impressed at the same time!`,
          topFriendshipDelta: -3, topRivalryDelta: 7, bottomFriendshipDelta: -3, bottomRivalryDelta: 7,
          cloutDelta: 13, dramaDelta: 11, cashDelta: 6500, reputationDelta: 5,
          memoryNote: `Overrode both castmates and claimed the head table in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'dcall_sponsor_steal_clash',
    situation: 'Two castmates catch each other pitching the exact same brand',
    voicemailDuration: '0:41',
    build: (c) => ({
      topic: `${c.callerName} vs. ${c.rivalName} — Brand Deal Ambush`,
      voicemailTranscript: `[AUTO-VOICEMAIL] ${c.callerName}: "You emailed MY skincare sponsor?!" ${c.rivalName}: "They emailed ME first! Pick up the phone—somebody’s about to get dropped from this campaign!"`,
      exchanges: [
        `The brand rep literally just CC’d me by mistake, ${c.rivalName}! You pitched yourself for MY glow-serum campaign two hours after "${c.branchTitle}"?!`,
        `First of all, nobody owns a brand until the ink dries! They asked who’s actually driving engagement in ${c.epTitle} and I sent my analytics!`,
        `That’s snake behavior and you know it! We stood in the same glam room smiling while you were sliding into my sponsor’s inbox!`,
        `Welcome to the boardroom, sweetheart—hold up, who just bridged onto this FaceTime?! Speak up!`,
      ],
      choices: [
        {
          id: 'dci_top',
          label: `Back ${c.callerName}'s campaign`,
          tone: 'back_top',
          playerLine: `Undercutting a housemate’s deal is low, ${c.rivalName}. ${c.callerName} brought that brand to the table—back off her contract.`,
          topReaction: `REAL ONE!! Tell her how loyalty works around here!`,
          bottomReaction: `Oh so y’all running a charity now? Fine—let’s see who the brand actually signs!`,
          topFriendshipDelta: 12, topRivalryDelta: -6, bottomFriendshipDelta: -9, bottomRivalryDelta: 13,
          cloutDelta: 8, dramaDelta: 10, cashDelta: 4000, reputationDelta: 3,
          memoryNote: `Defended ${c.callerName}'s brand deal from ${c.rivalName} in ${c.epCode}`,
        },
        {
          id: 'dci_bottom',
          label: `Side with ${c.rivalName}'s hustle`,
          tone: 'back_bottom',
          playerLine: `It’s called Baddies to Boardrooms, ${c.callerName}, not dibs on the playground. If ${c.rivalName} closed faster, respect the hustle.`,
          topReaction: `You’re really co-signing a snake?! Don’t ask me for one favor all season!`,
          bottomReaction: `BOOM!! That’s executive talk right there—let’s split a bonus campaign next!`,
          topFriendshipDelta: -10, topRivalryDelta: 13, bottomFriendshipDelta: 12, bottomRivalryDelta: -6,
          cloutDelta: 8, dramaDelta: 10, cashDelta: 4500, reputationDelta: 2,
          memoryNote: `Backed ${c.rivalName}'s aggressive brand pitch in ${c.epCode}`,
        },
        {
          id: 'dci_stir',
          label: 'Pitch a 3-way deal with you as lead',
          tone: 'stir_both',
          playerLine: `Stop fighting over scraps—the brand rep called ME ten minutes ago asking who can unite the cast. Cut me in as lead and we all triple the check.`,
          topReaction: `Wait... they called YOU?! Okay, hold on, how much we talking?!`,
          bottomReaction: `Of course you swooped in and became the boss of our argument! Let’s talk numbers!`,
          topFriendshipDelta: 3, topRivalryDelta: 3, bottomFriendshipDelta: 3, bottomRivalryDelta: 3,
          cloutDelta: 14, dramaDelta: 9, cashDelta: 7500, reputationDelta: 6,
          memoryNote: `Hijacked a brand feud and became campaign lead in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'dcall_fake_crying_accusal',
    situation: 'Argument starts funny then explodes over crocodile tears',
    voicemailDuration: '0:37',
    build: (c) => ({
      topic: `${c.callerName} vs. ${c.rivalName} — Crocodile Tears Fight`,
      voicemailTranscript: `[AUTO-VOICEMAIL] ${c.callerName}: "Zero actual tears! Dry mascara!" ${c.rivalName}: "You’re heartless! Call us back—she’s literally mocking me on video!"`,
      exchanges: [
        `HAHAHA stop dabbing under your eyes with a dry tissue, ${c.rivalName}! Not a single drop of mascara moved after "${c.branchTitle}"!`,
        `You think it’s funny watching somebody get ganged up on in ${c.epTitle}?! Not everybody has ice water in their veins like you, ${c.callerName}!`,
        `Oh please! Five minutes ago you were cracking jokes about throwing somebody’s luggage in the pool—now cameras turn on and you want an Oscar!`,
        `Keep mocking me—WAIT, why is there a third box blinking at the top of my screen?! Who’s eavesdropping?!`,
      ],
      choices: [
        {
          id: 'dci_top',
          label: `Agree with ${c.callerName}`,
          tone: 'back_top',
          playerLine: `I gotta be honest, ${c.rivalName}—you can’t throw rocks all episode then cry when the boomerang comes back.`,
          topReaction: `HAHAHAHA BOOMERANG!! Tell her again!!`,
          bottomReaction: `Both of y’all are cold as hell! Remember that when it’s your turn in the hot seat!`,
          topFriendshipDelta: 11, topRivalryDelta: -5, bottomFriendshipDelta: -9, bottomRivalryDelta: 13,
          cloutDelta: 9, dramaDelta: 10, cashDelta: 3500, reputationDelta: 2,
          memoryNote: `Called out ${c.rivalName}'s crocodile tears with ${c.callerName} in ${c.epCode}`,
        },
        {
          id: 'dci_bottom',
          label: `Check ${c.callerName} for piling on`,
          tone: 'back_bottom',
          playerLine: `Ease up, ${c.callerName}. You already made your point—mocking somebody when they’re rattled makes YOU look pressed.`,
          topReaction: `Pressed?! Oh so now I’m the villain for keeping it real?! Whatever!`,
          bottomReaction: `Thank you... seriously. At least somebody here still acts human.`,
          topFriendshipDelta: -8, topRivalryDelta: 12, bottomFriendshipDelta: 12, bottomRivalryDelta: -7,
          cloutDelta: 7, dramaDelta: 7, cashDelta: 3500, reputationDelta: 5,
          memoryNote: `Stood up for ${c.rivalName} during a harsh dual call in ${c.epCode}`,
        },
        {
          id: 'dci_stir',
          label: 'Remind them cameras record everything',
          tone: 'stir_both',
          playerLine: `Just a friendly reminder—this call auto-logs to Mansion Tea. Keep auditioning for daytime soap operas, the fans love free memes.`,
          topReaction: `WAIT—delete the tissue joke before my mom sees it!`,
          bottomReaction: `You are messy as hell for waiting till NOW to say that!!`,
          topFriendshipDelta: -3, topRivalryDelta: 7, bottomFriendshipDelta: -3, bottomRivalryDelta: 7,
          cloutDelta: 13, dramaDelta: 12, cashDelta: 6000, reputationDelta: 3,
          memoryNote: `Put both feuding castmates on viral notice during ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'dcall_secret_guest_arrival',
    situation: 'Panic call after spotting an unexpected visitor at the gate',
    voicemailDuration: '0:35',
    build: (c) => ({
      topic: `${c.callerName} vs. ${c.rivalName} — Mystery Visitor Panic`,
      voicemailTranscript: `[AUTO-VOICEMAIL] ${c.callerName}: "Who invited an outside guest to the driveway?!" ${c.rivalName}: "It wasn’t me! Answer your phone—the whole script for ${c.epTitle} just went sideways!"`,
      exchanges: [
        `Look out the balcony window right now, ${c.rivalName}! Did YOU invite that surprise guest rolling up the driveway right after "${c.branchTitle}"?!`,
        `Why does everybody blame me when security opens the gate?! Check your own text history—maybe one of YOUR ex-allies came to collect!`,
        `My ex-allies don’t pull up in black SUVs with camera crews trailing behind them! You’ve been smirking since breakfast!`,
        `Oh, I’m smirking because YOU look terrified—wait, hold on, somebody just tapped into our video line!`,
      ],
      choices: [
        {
          id: 'dci_top',
          label: `Back ${c.callerName} & check the gate`,
          tone: 'back_top',
          playerLine: `Stop bickering—${c.callerName} is right, somebody leaked the gate code. Let’s meet them at the foyer before they hijack ${c.epTitle}.`,
          topReaction: `YES! Grab your heels, we’re locking the front doors with our own narrative!`,
          bottomReaction: `Fine, run downstairs together—don’t blame me when the guest exposes YOU!`,
          topFriendshipDelta: 11, topRivalryDelta: -6, bottomFriendshipDelta: -8, bottomRivalryDelta: 11,
          cloutDelta: 9, dramaDelta: 9, cashDelta: 4000, reputationDelta: 3,
          memoryNote: `Teamed up with ${c.callerName} to intercept the driveway guest in ${c.epCode}`,
        },
        {
          id: 'dci_bottom',
          label: `Back ${c.rivalName} & stay cool`,
          tone: 'back_bottom',
          playerLine: `Relax, ${c.callerName}—${c.rivalName} didn’t call anybody. Only guilty people panic when a new SUV pulls up.`,
          topReaction: `Guilty?! Excuse me?! Watch who you throw dirt on!`,
          bottomReaction: `THANK YOU!! Look at her sweating on HD video!!`,
          topFriendshipDelta: -9, topRivalryDelta: 12, bottomFriendshipDelta: 11, bottomRivalryDelta: -6,
          cloutDelta: 9, dramaDelta: 9, cashDelta: 4000, reputationDelta: 3,
          memoryNote: `Backed ${c.rivalName} during the mystery visitor call in ${c.epCode}`,
        },
        {
          id: 'dci_stir',
          label: 'Drop bomb: YOU invited them',
          tone: 'stir_both',
          playerLine: `Relax, detectives—I’m the one who approved that gate pass. Figured ${c.epTitle} needed a real plot twist. Go fix your edges.`,
          topReaction: `WHAT?! You brought them HERE?!`,
          bottomReaction: `Oh shit... okay, you really DO run this show!!`,
          topFriendshipDelta: -2, topRivalryDelta: 6, bottomFriendshipDelta: 2, bottomRivalryDelta: 5,
          cloutDelta: 15, dramaDelta: 14, cashDelta: 7000, reputationDelta: 4,
          memoryNote: `Claimed mastermind credit for the surprise visitor in ${c.epCode}`,
        },
      ],
    }),
  },
];

export const GROUP_VIDEO_SCENARIOS: GroupVideoScenarioTemplate[] = [
  {
    id: 'gv_midnight_vote_flip',
    situation: 'Emergency midnight FaceTime when somebody flips the house vote',
    tag: 'MIDNIGHT VOTE EMERGENCY',
    voicemailDuration: '0:49',
    build: (c) => ({
      topic: `${c.epTitle} · Midnight Vote Flip Video Call`,
      voicemailTranscript: `[GROUP VOICEMAIL] ${c.callerName}: "Where the hell is she?!" ${c.rivalName}: "Somebody flipped their vote after '${c.branchTitle}' and nobody’s owning up!" ${c.thirdName}: "Call us back before sunrise or the alliance is dead!"`,
      emotions: ['angry', 'shocked', 'scheming', 'confident'],
      exchanges: [
        `Don’t mute your mics! Somebody in this grid swore they were solid after "${c.branchTitle}" and now the vote tally is short by ONE!`,
        `Why are you squinting straight into my square, ${c.callerName}?! I was literally taking my wig off when ${c.thirdName} texted the group panic!`,
        `*sipping tea calmly* Funny how the loudest person on FaceTime always forgets they had a twenty-minute hallway whisper with ${c.fourthName}.`,
        `Leave me out of the finger-pointing—the real decider just joined the grid. Tell us who’s safe and who’s packing, boss!`,
      ],
      choices: [
        {
          id: 'gvc_alliance',
          label: `Lock ${c.callerName} & ${c.thirdName} together`,
          tone: 'alliance',
          playerLine: `Everybody stop sweating—we lock the numbers right here on video. Nobody flips, nobody talks to outsiders, everybody makes finals.`,
          reactions: [
            { slot: 0, emotion: 'confident', text: `THANK GOD—finally some order in this crazy house! I’m locked in!` },
            { slot: 1, emotion: 'suspicious', text: `Cool, just make sure everybody keeps that promise when the lights go up.` },
            { slot: 2, emotion: 'laughing', text: `Smart move. Screenshot the pact—nobody breaks this circle.` },
            { slot: 3, emotion: 'confident', text: `Clean leadership. That’s how you lock a season.` },
          ],
          cloutDelta: 8, dramaDelta: 5, cashDelta: 4000, reputationDelta: 5,
          memoryNote: `Stabilized the midnight vote pact on Group FaceTime during ${c.epCode}`,
        },
        {
          id: 'gvc_expose',
          label: 'Put the whisperer on blast',
          tone: 'expose',
          playerLine: `Actually, ${c.thirdName} just told on herself—how did YOU know the tally was short before producers announced it?`,
          reactions: [
            { slot: 0, emotion: 'shocked', text: `WAIT A DAMN MINUTE!! Answer that right now, ${c.thirdName}!!` },
            { slot: 1, emotion: 'laughing', text: `OHHH CLOCKED HER!! I knew I wasn’t crazy!!` },
            { slot: 2, emotion: 'angry', text: `Oh so we jumping ME on video?! Watch how fast I flip the whole house now!!` },
            { slot: 3, emotion: 'shocked', text: `Welp—there goes the polite alliance! Grab popcorn!` },
          ],
          cloutDelta: 13, dramaDelta: 14, cashDelta: 3000, reputationDelta: 3,
          memoryNote: `Exposed ${c.thirdName} live on midnight Group FaceTime during ${c.epCode}`,
        },
        {
          id: 'gvc_cash',
          label: 'Flip the grid for $10,000 buyout',
          tone: 'boss_deal',
          playerLine: `Forget free loyalty—whoever puts up the $10,000 syndicate sponsor bonus gets my vote locked in writing tonight.`,
          reactions: [
            { slot: 0, emotion: 'shocked', text: `Ten bands on FaceTime?! You really treat this mansion like Wall Street!` },
            { slot: 1, emotion: 'angry', text: `Cold-blooded as hell!! I can’t even lie, respect the nerve!` },
            { slot: 2, emotion: 'scheming', text: `Wire’s already queued—glad somebody here speaks cash instead of feelings.` },
            { slot: 3, emotion: 'confident', text: `Boom. Deal signed before midnight.` },
          ],
          cloutDelta: 11, dramaDelta: 11, cashDelta: 10000, reputationDelta: 2,
          memoryNote: `Collected a $10,000 vote buyout on Group FaceTime during ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'gv_glam_roast_escalates',
    situation: 'Group video starts as hilarious outfit roast then turns spicy',
    tag: 'GLAM SUITE GROUP VIDEO',
    voicemailDuration: '0:45',
    build: (c) => ({
      topic: `${c.epTitle} · Glam Roast Turned Chaos`,
      voicemailTranscript: `[GROUP VOICEMAIL] ${c.callerName}: "We started out laughing and now ${c.rivalName} is throwing makeup brushes at her ring light!" ${c.thirdName}: "Pick up before somebody breaks a mirror!"`,
      emotions: ['laughing', 'angry', 'confident', 'shocked'],
      exchanges: [
        `*cracking up* Yo, I only dialed everybody to rate looks after "${c.branchTitle}"—why did ${c.rivalName} bring a full ballgown to a casual brunch?!`,
        `Keep laughing, ${c.callerName}! At least my stylist didn’t dress me like a velvet couch cushion from 2004!`,
        `WHOA—not the velvet couch!! Wait, ${c.rivalName}, didn’t you borrow ${c.callerName}’s purse two episodes ago?!`,
        `Hold everything—the boss just popped onto the video! Settle this before somebody throws a curling iron through the screen!`,
      ],
      choices: [
        {
          id: 'gvc_alliance',
          label: 'Hype the squad & laugh it off',
          tone: 'alliance',
          playerLine: `Y’all are hilarious—nobody in this grid looks bad, we’re just all extra as hell. Save the shade for the rival house.`,
          reactions: [
            { slot: 0, emotion: 'laughing', text: `Okay fair, I’m crying laughing—truce till dinner!` },
            { slot: 1, emotion: 'confident', text: `Fine, I’ll put the brush down. Still keeping my ballgown though.` },
            { slot: 2, emotion: 'laughing', text: `Sisterhood restored in thirty seconds flat! Love that!` },
            { slot: 3, emotion: 'confident', text: `Now THAT is how you keep the cast locked in.` },
          ],
          cloutDelta: 7, dramaDelta: 2, cashDelta: 4500, reputationDelta: 6,
          memoryNote: `Turned a spicy glam roast into squad bonding during ${c.epCode}`,
        },
        {
          id: 'gvc_expose',
          label: 'Roast ALL of them equally',
          tone: 'expose',
          playerLine: `Since we being honest—${c.callerName}’s lace is lifting, ${c.rivalName}’s tag is still hanging, and ${c.thirdName} is filming on 2% battery. Next topic!`,
          reactions: [
            { slot: 0, emotion: 'shocked', text: `*grabs edges* WAIT MY LACE IS LIFTING?!` },
            { slot: 1, emotion: 'shocked', text: `HOW DID YOU EVEN SEE THAT TAG ON FACETIME?!` },
            { slot: 2, emotion: 'laughing', text: `HAHAHA NOT MY BATTERY!! You just cleared the whole grid!!` },
            { slot: 3, emotion: 'laughing', text: `Flawless victory—nobody survived that read!` },
          ],
          cloutDelta: 14, dramaDelta: 10, cashDelta: 4000, reputationDelta: 3,
          memoryNote: `Cleared the entire Group FaceTime with comedy reads in ${c.epCode}`,
        },
        {
          id: 'gvc_cash',
          label: 'Turn roast into paid fashion promo',
          tone: 'boss_deal',
          playerLine: `Stop giving away free comedy—my boutique sponsor will pay $10,000 if we tag our fits from this exact call.`,
          reactions: [
            { slot: 0, emotion: 'laughing', text: `Wait—we get PAID to argue over outfits?! Tag me right now!` },
            { slot: 1, emotion: 'confident', text: `Okay genius, send the promo code—my ballgown just became a write-off!` },
            { slot: 2, emotion: 'scheming', text: `Monetizing our own mess is peak Baddies to Boardrooms.` },
            { slot: 3, emotion: 'confident', text: `Checks cleared—everybody strike a pose!` },
          ],
          cloutDelta: 11, dramaDelta: 6, cashDelta: 10000, reputationDelta: 5,
          memoryNote: `Monetized a group glam roast into a $10,000 promo in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'gv_leak_hunt_tribunal',
    situation: 'Full-house interrogation over who leaked boardroom financials',
    tag: 'BOARDROOM LEAK TRIBUNAL',
    voicemailDuration: '0:52',
    build: (c) => ({
      topic: `${c.epTitle} · Boardroom Leak Emergency Grid`,
      voicemailTranscript: `[GROUP VOICEMAIL] ${c.callerName}: "The sponsor budget just hit the blogs!" ${c.rivalName}: "Nobody hangs up till we find the rat!" ${c.thirdName}: "Pick up ASAP—legal is calling the house phone!"`,
      emotions: ['angry', 'suspicious', 'shocked', 'scheming'],
      exchanges: [
        `Don’t blink! The exact budget sheet from "${c.branchTitle}" just hit a gossip page five minutes ago—only FOUR people had that link!`,
        `Check my phone records if you want! Meanwhile ${c.thirdName} disappeared to the balcony right after the meeting with her phone glued to her face!`,
        `I was calling my mom about her doctor’s appointment, you paranoid clown! Maybe check who’s been cozy with bloggers since day one!`,
        `Everybody breathe—the boss just joined the grid. Either we lock the story right now or producers pull our bonus pool!`,
      ],
      choices: [
        {
          id: 'gvc_alliance',
          label: 'Unite the room & lock PR response',
          tone: 'alliance',
          playerLine: `Nobody points fingers on camera—we release one united statement calling the leak an outdated draft. Protect the bag first, hunt the rat privately.`,
          reactions: [
            { slot: 0, emotion: 'confident', text: `Smart. Kill the story before the sponsors flinch—I’m with it.` },
            { slot: 1, emotion: 'suspicious', text: `Fine, I’ll post the statement, but I’m still watching everybody.` },
            { slot: 2, emotion: 'laughing', text: `Thank you for using your brain instead of yelling over my mom’s call.` },
            { slot: 3, emotion: 'confident', text: `Crisis contained—that’s executive poise.` },
          ],
          cloutDelta: 9, dramaDelta: 4, cashDelta: 5000, reputationDelta: 7,
          memoryNote: `Contained the boardroom leak with a unified PR plan in ${c.epCode}`,
        },
        {
          id: 'gvc_expose',
          label: 'Spring a watermark trap live',
          tone: 'expose',
          playerLine: `Funny thing—I put a different typo on everybody’s copy of that sheet. The leaked blog post says "Budjet"—and that was ONLY on ${c.rivalName}’s PDF.`,
          reactions: [
            { slot: 0, emotion: 'shocked', text: `NO WAY!! ${c.rivalName}, YOU LEAKED IT?!` },
            { slot: 1, emotion: 'angry', text: `WAIT—somebody must’ve photographed my laptop!! Stop looking at me like that!!` },
            { slot: 2, emotion: 'laughing', text: `OH MY GOD, THAT TRAP WAS GENIUS!! Apologize to my mom right now, ${c.rivalName}!!` },
            { slot: 3, emotion: 'confident', text: `Case closed in ten seconds. Never play chess with the boss.` },
          ],
          cloutDelta: 15, dramaDelta: 14, cashDelta: 4500, reputationDelta: 6,
          memoryNote: `Trapped ${c.rivalName} as the boardroom leaker on Group FaceTime in ${c.epCode}`,
        },
        {
          id: 'gvc_cash',
          label: 'Sell an exclusive rebuttal for $10,000',
          tone: 'boss_deal',
          playerLine: `If the blogs want our numbers, let them pay for the real interview. I’m selling our exclusive reaction right now for $10,000 cash.`,
          reactions: [
            { slot: 0, emotion: 'confident', text: `Flipping a leak into a ten-thousand-dollar payday?! Sign me up!` },
            { slot: 1, emotion: 'laughing', text: `Thank God—let’s get paid instead of arguing for free!` },
            { slot: 2, emotion: 'scheming', text: `Every scandal becomes revenue when you run the table.` },
            { slot: 3, emotion: 'confident', text: `Wire confirmed. Best crisis pivot of the season.` },
          ],
          cloutDelta: 12, dramaDelta: 10, cashDelta: 10000, reputationDelta: 4,
          memoryNote: `Flipped a boardroom leak into a $10,000 exclusive on Group FaceTime in ${c.epCode}`,
        },
      ],
    }),
  },
  {
    id: 'gv_reunion_backstage_war',
    situation: 'Pre-stage backstage FaceTime right before facing the host',
    tag: 'BACKSTAGE SHOWDOWN VIDEO',
    voicemailDuration: '0:47',
    build: (c) => ({
      topic: `${c.epTitle} · Backstage Showdown Grid`,
      voicemailTranscript: `[GROUP VOICEMAIL] ${c.callerName}: "Five minutes to curtain and ${c.rivalName} brought a binder!" ${c.thirdName}: "Pick up! We need our story straight before the host rolls clips!"`,
      emotions: ['confident', 'scheming', 'angry', 'shocked'],
      exchanges: [
        `Five minutes till mics go hot after "${c.branchTitle}"—and ${c.rivalName} just walked past dressing room B holding a literal tabbed binder!`,
        `Damn right I brought tabs, color-coded and laminated! Nobody’s rewriting history on my couch tonight!`,
        `Put the kindergarten binder away, ${c.rivalName}—everybody already saw you stuttering when the cameras zoomed in during ${c.epTitle}!`,
        `Yo, stage manager is knocking on our doors—boss, call the play right now before we walk into that spotlight!`,
      ],
      choices: [
        {
          id: 'gvc_alliance',
          label: 'Coordinate who speaks first',
          tone: 'alliance',
          playerLine: `Stay calm—let ${c.rivalName} swing first so she looks bitter, then we drop facts one by one. Nobody talks over each other.`,
          reactions: [
            { slot: 0, emotion: 'confident', text: `Clean playbook. I’ll hold my fire until you give the nod.` },
            { slot: 1, emotion: 'suspicious', text: `Try whatever playbook you want—my binder speaks for itself.` },
            { slot: 2, emotion: 'laughing', text: `Locked and loaded. Watch how smooth we own this couch.` },
            { slot: 3, emotion: 'confident', text: `Curtain’s up—let’s make television history.` },
          ],
          cloutDelta: 9, dramaDelta: 7, cashDelta: 4500, reputationDelta: 5,
          memoryNote: `Choreographed the backstage reunion strategy on FaceTime in ${c.epCode}`,
        },
        {
          id: 'gvc_expose',
          label: 'Challenge the binder right now',
          tone: 'expose',
          playerLine: `Open tab one right now on video, ${c.rivalName}. If your receipts are real, don’t wait for the host—show the grid.`,
          reactions: [
            { slot: 0, emotion: 'laughing', text: `OOH YES!! Open the binder right now, stop bluffing!!` },
            { slot: 1, emotion: 'angry', text: `Oh I’ll open it onstage when the whole world is watching—just don’t blink!!` },
            { slot: 2, emotion: 'shocked', text: `She’s shaking!! Half those pages are blank printer paper!!` },
            { slot: 3, emotion: 'laughing', text: `Ratings just broke the ceiling before we even sat down!` },
          ],
          cloutDelta: 14, dramaDelta: 13, cashDelta: 4000, reputationDelta: 3,
          memoryNote: `Called out ${c.rivalName}'s laminated binder backstage in ${c.epCode}`,
        },
        {
          id: 'gvc_cash',
          label: 'Demand producer overtime bonus',
          tone: 'boss_deal',
          playerLine: `Hold the curtain—tell producers if they want this binder war on camera, they clear a $10,000 cast bonus right now.`,
          reactions: [
            { slot: 0, emotion: 'laughing', text: `WAIT A MINUTE!! Now THAT’S union-boss energy!!` },
            { slot: 1, emotion: 'confident', text: `Even I can’t argue with that—we’re holding the couch till the check clears!` },
            { slot: 2, emotion: 'laughing', text: `Producers just nodded YES!! Ten bands before we even sit down!!` },
            { slot: 3, emotion: 'confident', text: `Greatest boss move of the entire season!` },
          ],
          cloutDelta: 12, dramaDelta: 8, cashDelta: 10000, reputationDelta: 6,
          memoryNote: `Negotiated a $10,000 backstage cast bonus before going onstage in ${c.epCode}`,
        },
      ],
    }),
  },
];
