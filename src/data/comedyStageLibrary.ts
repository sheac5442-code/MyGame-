import {
  ComedianId,
  ComedianPoseId,
  ComedianProfileSpec,
  ComedyBackdropId,
  ComedyRoutine,
} from '../types/comedy';
import { EmotionState, GenerationId } from '../types/game';
import { ILLUSTRATED_2D_SPRITES } from './illustratedCharacterSprites';
const imgComedyStageDuoB2B = '/images/backgrounds/comedy_stage_duo_b2b_1795614897830.webp';
const imgComedyStageSoloB2B = '/images/backgrounds/comedy_stage_solo_b2b_1795614899600.webp';

export interface ComedyBackdropMeta {
  id: ComedyBackdropId;
  label: string;
  description: string;
  imageUrl: string;
}

/**
 * Official Comedy Stage Environments (2 Official Stage Views)
 */
export const COMEDY_STAGE_BACKDROPS: Record<ComedyBackdropId, ComedyBackdropMeta> = {
  duo_comedy_stage: {
    id: 'duo_comedy_stage',
    label: 'Two-Mic Club Mainstage',
    description:
      'Red velvet curtains, exposed brick archway, twin left & right comedy club microphones under the glowing neon B2B REUNION sign with candlelit audience tables.',
    imageUrl: imgComedyStageDuoB2B,
  },
  solo_spotlight_stage: {
    id: 'solo_spotlight_stage',
    label: 'Center Spotlight Roast Stage',
    description:
      'Focused overhead spotlights over a single center microphone under the neon B2B REUNION marquee for closer punchlines and solo roast tags.',
    imageUrl: imgComedyStageSoloB2B,
  },
};

/**
 * Official Profiles & Multi-Pose Libraries for Dezi (#1 · LA) & Letta (#2 · Sacramento)
 */
export const COMEDIAN_PROFILES: Record<ComedianId, ComedianProfileSpec> = {
  dezi_comedian: {
    id: 'dezi_comedian',
    name: 'Dezi',
    moniker: 'Official Comedian #1 · July Cancer · LA High-Energy Storyteller',
    archetypeLabel: 'Fast-Talking LA Storyteller & Chaos Comic',
    birthday: 'July',
    zodiac: 'Cancer',
    hometown: 'Los Angeles, CA',
    regionTag: 'Los Angeles · SoCal',
    voiceProfileId: 'voice_comedian_dezi_f',
    comedyStyle:
      'Frantic, high-voltage LA storytelling mixed with fearless, loud, unfiltered oversharing—turns everyday mansion drama and boardroom meetings into hilarious five-alarm emergencies, drops vocal sound effects, acts out both sides of every argument, roasts her own petty July Cancer mood swings, and blindsides the room with wild punchlines.',
    personalitySummary:
      'Born in July (Cancer) and raised in Los Angeles, CA, Dezi talks fast, feels loud, and overshares without a seatbelt. One shady glance in a boardroom has her sweating her edges like a parole hearing—she will cry, sign the contract, and flame your entire outfit in the exact same breath.',
    dynamicWithPartner:
      'Brings chaotic, animated physical and verbal storytelling to the two-mic stage while Sacramento’s Letta cuts straight through her panic with ice-cold, grown-woman deadpan reality checks.',
    fashionIdentity:
      'Sleek straight jet-black hair with baby hairs paired with light-wash sleeveless denim vests over red crop tees, red skinny jeans, white-and-red Jordan sneakers & black-and-crimson sequin stage corsets.',
    signatureCatchphrases: [
      'Hold on, time out! Why nobody told me this boardroom meeting was gonna feel like a parole hearing?!',
      'Look at my edges—I’m sweating like I got warrants in three counties!',
      'I’m a July Cancer, baby—I will cry, sign the contract, and roast your outfit all in the same breath!',
    ],
    poses: [
      {
        id: 'dezi_rust_jumpsuit',
        comedianId: 'dezi_comedian',
        label: 'Signature Denim & Red',
        outfitDescription: 'Light-wash sleeveless denim vest over red crop tee, red skinny jeans & white-and-red Jordan sneakers.',
        stageEnergyTag: 'High-Energy LA Opener & Emergency Storyteller',
        imageUrl: ILLUSTRATED_2D_SPRITES.dezi_comedian,
        rigId: 'dezi_comedian',
      },
      {
        id: 'dezi_blue_dress_roast',
        comedianId: 'dezi_comedian',
        label: 'Denim Roast Gesture',
        outfitDescription: 'Light-wash denim vest, red crop tee, distressed red skinny jeans & white-and-red Jordans in expressive roast gesture.',
        stageEnergyTag: 'Animated Two-Sided Argument Reenactment',
        imageUrl: ILLUSTRATED_2D_SPRITES.dezi_comedian,
        rigId: 'dezi_comedian',
      },
      {
        id: 'dezi_olive_casual',
        comedianId: 'dezi_comedian',
        label: 'Sequin Corset & Headset',
        outfitDescription: 'Black-and-crimson sequin corset, tailored black trousers with gold zip, stilettos & stage headset mic.',
        stageEnergyTag: 'July Cancer Wild Overshare & Twist',
        imageUrl: ILLUSTRATED_2D_SPRITES.dezi_comedian,
        rigId: 'dezi_comedian',
      },
      {
        id: 'dezi_white_crop',
        comedianId: 'dezi_comedian',
        label: 'Red Jeans Street Lounge',
        outfitDescription: 'Light-wash sleeveless denim vest over red crop tee, red skinny jeans & white-and-red Jordan sneakers.',
        stageEnergyTag: 'Rapid-Fire LA Crowd Work & Banter',
        imageUrl: ILLUSTRATED_2D_SPRITES.dezi_comedian,
        rigId: 'dezi_comedian',
      },
    ],
  },
  letta_comedian: {
    id: 'letta_comedian',
    name: 'Letta',
    moniker: 'Official Comedian #2 · April Birthday · Bold Sacramento Truth-Teller',
    archetypeLabel: 'Commanding Sacramento Deadpan Boss',
    birthday: 'April',
    zodiac: 'Aries / Taurus',
    hometown: 'Sacramento, CA',
    regionTag: 'Sacramento · NorCal',
    voiceProfileId: 'voice_comedian_letta_f',
    comedyStyle:
      'Smooth, commanding Sacramento authority mixed with sharp, witty grown-woman reality checks. Delivers brutal, hilarious truth bombs with iconic pauses and heavy side-eye—never sugarcoats anything for housemates or investors, treats messy adults like hard-headed kids, and calls out fake behavior on sight.',
    personalitySummary:
      'Born in April and raised in Sacramento, CA, Letta walks onto every stage completely unbothered and scared of nobody. With rhythmic NorCal pauses and effortless tough-love poise, she humbles three-dollar budgets, fifty-dollar audacity, and messy mansion excuses before anyone finishes blinking.',
    dynamicWithPartner:
      'Grounds Dezi’s frantic LA emergencies with cool, deadpan Sacramento authority—letting Dezi sprint around the stage in panic before dropping one devastating, measured reality check that brings the whole house down.',
    fashionIdentity:
      'Long wavy jet-black hair with side part, hoop earrings & upper-chest floral tattoo paired with black crop tanks, distressed black skinny jeans, purple high-top sneakers, purple sequin blazers & emerald satin gowns.',
    signatureCatchphrases: [
      'Let me tell you somethin’ right now—I ain’t scared of none of y’all in this mansion OR this boardroom!',
      'You came in here with a three-dollar budget and fifty-dollar audacity.',
      'Fix your face before I hurt your feelings for free!',
    ],
    poses: [
      {
        id: 'letta_gold_sequin',
        comedianId: 'letta_comedian',
        label: 'Signature Ripped Denim',
        outfitDescription: 'Black crop tank top, silver-buckle belt, distressed black skinny jeans & black-and-purple high-top sneakers.',
        stageEnergyTag: 'Commanding Sacramento Entrance & Side-Eye',
        imageUrl: ILLUSTRATED_2D_SPRITES.letta_comedian,
        rigId: 'letta_comedian',
      },
      {
        id: 'letta_burgundy_point',
        comedianId: 'letta_comedian',
        label: 'Purple Sequin Headliner',
        outfitDescription: 'Sparkling purple sequin blazer over black corset & tailored black trousers holding vintage gold mic.',
        stageEnergyTag: 'Unapologetic Tough-Love Reality Check',
        imageUrl: ILLUSTRATED_2D_SPRITES.letta_comedian,
        rigId: 'letta_comedian',
      },
      {
        id: 'letta_emerald_mic',
        comedianId: 'letta_comedian',
        label: 'Emerald Satin Callout',
        outfitDescription: 'Off-shoulder emerald satin high-slit gown with layered gold jewelry, strappy heels & expressive storytelling hand.',
        stageEnergyTag: 'Iconic Deadpan Pause & Knockout Closer',
        imageUrl: ILLUSTRATED_2D_SPRITES.letta_comedian,
        rigId: 'letta_comedian',
      },
      {
        id: 'letta_beige_blazer',
        comedianId: 'letta_comedian',
        label: 'Purple Sequin Encore',
        outfitDescription: 'Sparkling purple sequin blazer over black corset & tailored trousers holding vintage gold mic.',
        stageEnergyTag: 'Grown-Woman Truth-Bomb Precision',
        imageUrl: ILLUSTRATED_2D_SPRITES.letta_comedian,
        rigId: 'letta_comedian',
      },
    ],
  },
};

export function findComedianPoseSpec(poseId: ComedianPoseId) {
  for (const profile of Object.values(COMEDIAN_PROFILES)) {
    const found = profile.poses.find((p) => p.id === poseId);
    if (found) return found;
  }
  return COMEDIAN_PROFILES.dezi_comedian.poses[0];
}

interface SeasonSeedConfig {
  seasonNumber: number;
  generation: GenerationId;
  title: string;
  subtitle: string;
  eventFocus: string;
  roster: [string, string, string, string];
  setupLineDezi: string;
  realityCheckLetta: string;
  reenactmentDezi: string;
  toughLoveLetta: string;
  twistDezi: string;
  closerLetta: string;
  reactionCharId: string;
  reactionLine: string;
  reactionEmotion: EmotionState;
  reactionCharId2: string;
  reactionLine2: string;
}

const SEASON_COMEDY_SEEDS: SeasonSeedConfig[] = [
  {
    seasonNumber: 1,
    generation: 1,
    title: 'Parole-Hearing Boardrooms & Three-Dollar Audacity',
    subtitle: 'Season 1 Reunion Roast · LA Chaos vs. Sac Deadpan',
    eventFocus: 'Padded decor invoices, midnight blackout sabotage & Arthur Holloway’s 1995 Founders Covenant',
    roster: ['carmen', 'jayda', 'nyx', 'monique'],
    setupLineDezi:
      'Hold on, time out! Why nobody told me Season One’s boardroom meeting was gonna feel like a parole hearing?! Look at my edges—I’m sweating like I got warrants in three counties! Eight women walked in screaming "luxury," then Carmen read the decor invoice—BEEP-BEEP!—six thousand dollars for TWO throw pillows that still smelled like the Marshalls clearance aisle!',
    realityCheckLetta:
      'Let me tell you somethin’ right now... I ain’t scared of none of y’all in this mansion OR this boardroom. You came in here with a three-dollar budget and fifty-dollar audacity. Fix your face before I hurt your feelings for free—how you flexing billionaire velvet when your receipt got a yellow markdown sticker on the back?',
    reenactmentDezi:
      'WAIT—don’t even get me started on blackout night! The power went *CLICK!*—pitch dark! One half of the couch screaming "Lord take me now!"—other half yelling "WHO TOUCHED MY LASH CASE?!" Meanwhile Carmen popped a flashlight straight onto a ledger like CSI: Petty! I’m a July Cancer, baby—I will cry, sign the contract, and roast your outfit all in the same breath!',
    toughLoveLetta:
      'Sit down and fold your hands, Dezi—you sweating out both our hair appointments. Look at Jayda over there blinking real slow like a hard-headed kid who broke mama’s lamp. Grown women in forty-inch bundles fighting over toaster crumbs... and couldn’t even find the hallway breaker without calling security.',
    twistDezi:
      'SKRRRT! Hold everything! Y’all spent ten whole episodes blaming Mercury in retrograde—then Tyshea and Arthur Holloway slid a 1995 Founders Covenant across the desk older than half the payment plans on Melrose! My soul left my body—*WHOOP!*—went straight to the parking lot and started my car!',
    closerLetta:
      'Now pause right there and let that marinate. Season One taught every hard-headed rookie in this building one grown-woman rule: read the contract before you unpack your cheap lashes... because in this house, the receipts talk louder than your mouth ever will.',
    reactionCharId: 'jayda',
    reactionLine: 'Hold on! Those pillows WERE suspicious day one, and stop looking at my blinking!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'carmen',
    reactionLine2: 'Somebody had to audit the markdown sticker while y’all were posing at valet!',
  },
  {
    seasonNumber: 2,
    generation: 1,
    title: 'Shredded Contracts & Beeping Key Fob Emergencies',
    subtitle: 'Season 2 Reunion Roast · LA Chaos vs. Sac Deadpan',
    eventFocus: 'Brickell Prime 20% bounty ripped up, Keisha’s North Broad gym & missing Key Fob #M-09',
    roster: ['brielle', 'keisha', 'monique', 'skylar'],
    setupLineDezi:
      'WEE-OOO, WEE-OOO! Sound the alarm, LA! Brickell Prime strolled into Season Two waving a twenty-percent check like a broke club promoter at last call—and Brielle didn’t even blink! *RIIIIP!* Shredded that contract right in his face! If somebody waves fake money near a July Cancer, I’m tearing the check AND keeping the pen for emotional damages!',
    realityCheckLetta:
      'Now hold on... look at me. Why do shady men always show up to a boardroom wearing shiny suits and borrowing somebody else’s confidence? Brielle treated that man like a hard-headed kid asking for allowance after failing math. Take your little twenty percent back to Miami and sit in the corner.',
    reenactmentDezi:
      'AND THEN KEY FOB M-09 WENT MISSING! Full five-alarm rooftop emergency! One side screaming "check her clutch!"—Skylar hollering "my bag is designer, don’t touch it!"—champagne flying—*SPLASH!*—straight toward Tyshea’s silk! Meanwhile Keisha cracking her knuckles ready to bench-press a whole foreclosure agent off North Broad Street in full glam!',
    toughLoveLetta:
      'Let me tell you somethin’... nothing exposes a liar faster than a missing piece of plastic. Everybody up on that roof clutched their purse swearing "it wasn’t me, I’m saved." Sweetheart, if you’re saved, why is your clutch beeping *BEEP-BEEP* every time somebody walks past the gate?',
    twistDezi:
      'WAIT A MINUTE! Plot twist so wild I almost pulled my own hamstring! Y’all boxed for ten episodes over valet parking while a 2005 West End deed was sitting right under your stilettos! That’s like crying over a five-dollar Uber surge while sitting on a whole apartment building—I’m sick for y’all!',
    closerLetta:
      'Grown-woman reality check for Season Two: next time Brielle asks to check your purse, hand over Key Fob M-09 nice and quiet... before she checks your credit score in front of the whole reunion.',
    reactionCharId: 'brielle',
    reactionLine: 'Twenty percent wasn’t buying me in Miami and it sure ain’t buying me now!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'keisha',
    reactionLine2: 'Fact! Nobody touches North Broad while these shoulders still work!',
  },
  {
    seasonNumber: 3,
    generation: 1,
    title: 'Rented Yachts, Burner Phones & Melrose Cardio Laps',
    subtitle: 'Season 3 Reunion Roast · LA Chaos vs. Sac Deadpan',
    eventFocus: 'Cayman Venture Syndicate seven-figure bribes, Club Onyx walkouts & burner account leaks',
    roster: ['amara', 'saige', 'malik', 'carmen'],
    setupLineDezi:
      'STOP THE PRESSES! Season Three had me pacing my apartment yelling at the TV! Everybody held hands singing "sisterhood forever"—*SKRRRT!*—until Cayman Venture parked ONE rented yacht at the dock! Suddenly half the couch started whispering "well, my Venus IS in Taurus and I like boats!" Baby, my July Cancer loyalty would NEVER—okay, maybe for a snack, NOT a whole betrayal!',
    realityCheckLetta:
      'Look at y’all sitting up there trying to look innocent. Let me tell you somethin’ right now... if one rented boat makes you forget your sisters, you didn’t have loyalty—you just hadn’t been offered shrimp yet. Grown women acting brand new over a yacht deposit that bounced on Monday.',
    reenactmentDezi:
      'AND THE BURNER PHONES?! Emergency meeting in the foyer! One girl swearing "I don’t even read the blogs!"—*DING!*—her pocket lights up with the exact leak three seconds later! Then Malik stepped up to Carmen—chest out like a security fridge—while actual security in the corner started stretching their calves going "Lord, not on overtime!"',
    toughLoveLetta:
      'Pause right there. You know what cracks me up about messy adults? They’ll storm out of Club Onyx slamming doors like they’re quitting the whole network... then circle right back into escrow forty minutes later because the air conditioning outside broke. Don’t storm out if you ain’t got gas money to leave the block.',
    twistDezi:
      'OH! That wasn’t a reality-TV walkout—that was a brisk Melrose cardio lap! Sweat her edges off, yelled at a valet cone, checked her steps on her watch, and walked right back inside smiling like "hey y’all, what did I miss?!" I would’ve cried in the bushes and STILL showed up for the free catering!',
    closerLetta:
      'Salute Nylah NyNy, Saige, and Carmen for holding the Co-Op down like real bosses. As for those fake Cayman ballers... fix your faces and stay on hold trying to get your boat deposit back.',
    reactionCharId: 'amara',
    reactionLine: 'My escrow math beats a burner phone AND a rented yacht every time!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'saige',
    reactionLine2: 'And half them yacht boys really couldn’t even cover valet!',
  },
  {
    seasonNumber: 4,
    generation: 1,
    title: 'iCloud Panic & 70-Inch Glam-Room Receipts',
    subtitle: 'Season 4 Reunion Roast · LA Chaos vs. Sac Deadpan',
    eventFocus: 'Roxy’s return, unedited cloud drives, glam-room metadata & hidden 2019 letters',
    roster: ['roxy', 'nyx', 'monique', 'jayda'],
    setupLineDezi:
      'HOLD EVERYTHING! Emergency alert in the glam room! Roxy walked back through them front doors holding a 2019 cloud drive—*BOOM!*—and three confessionals lost oxygen at the exact same time! Sweetheart, smashing Delete on your cracked iPhone screen does NOT erase it from Roxy’s hard drive! As a July Cancer, I STILL have screenshots from when somebody stole my stapler in 2017!',
    realityCheckLetta:
      'Let me tell you somethin’ about grown folks who lie on Wi-Fi... you ain’t smooth, you’re just loud and sloppy. One minute y’all acting tough enough to fight a bear, next minute Roxy plugs in a USB cord and everybody’s setting spray turns into rainwater.',
    reenactmentDezi:
      'NO, LET ME ACT HER OUT! Sitting in the glam chair dabbing lip gloss like an angel—"Me? I was upstairs praying for peace!"—*BEEP-BEEP!*—meanwhile Nyx threw the router timestamp onto a seventy-inch flat screen! Three voice notes uploaded in HD while she was STILL holding the edge brush! My jaw hit the marble floor—*CLANK!*',
    toughLoveLetta:
      'Now hold on... look at the couch. Ain’t nobody raising their hand now, huh? You sat there swearing on your whole bloodline while the mansion Wi-Fi snitched on you in alphabetical order. Treat yourself to some silence next time—it’s free and it doesn’t leave timestamps.',
    twistDezi:
      'AND THE FUNNIEST PART?! Everybody cried "betrayal" like it was a prime-time soap opera—tears, dramatic hair flips, trembling voices—then Roxy hit play and half the beef was literally y’all cussing over who left a flat iron plugged in! I screamed so loud my neighbors in LA texted asking if I won the lottery!',
    closerLetta:
      'Sacramento public service announcement before we leave Season Four: turn off cloud backup before you lie in the glam suite... because around here, every messy draft ends up on the big screen.',
    reactionCharId: 'roxy',
    reactionLine: 'I warned y’all—nothing stays deleted when I hold the hard drive!',
    reactionEmotion: 'amused',
    reactionCharId2: 'nyx',
    reactionLine2: 'Metadata doesn’t lie, baby. Only nervous people do!',
  },
  {
    seasonNumber: 5,
    generation: 1,
    title: 'Thrift-Jacket Deeds & Six-Inch Warehouse Audits',
    subtitle: 'Season 5 Reunion Roast · LA Chaos vs. Sac Deadpan',
    eventFocus: '1996 satin jacket outside the Annex Lot, Aunt Denise & Uncle Darnell, Detroit warehouse audits',
    roster: ['nyx', 'keisha', 'carmen', 'saige'],
    setupLineDezi:
      'TIME OUT! How did Season Five start with regular brunch shade and turn into Ancestry.com Live in twenty minutes?! Nyx spotted ONE 1996 satin jacket outside the Annex Lot—*GASP!*—and suddenly Aunt Denise, Uncle Darnell, and twenty years of family secrets fell out the lining! If I check my closet right now I’m only finding expired parking tickets and an old charger!',
    realityCheckLetta:
      'Hold on... pause right there. Half this cast thinks hard labor is carrying a designer tote from valet to the VIP rope. Watching y’all get dragged into a freezing Detroit warehouse audit in six-inch heels was the best tough love television ever gave me.',
    reenactmentDezi:
      'WAIT—LOOK AT THEIR ANKLES! Holding a court injunction in one hand, an eight-dollar iced matcha in the other—*WOBBLE-WOBBLE!*—walking past shipping pallets like newborn baby giraffes on ice! One girl yelled "I’m freezing my extensions off!"—Carmen yelled back "count the boxes or walk home!" I was hyperventilating on my couch!',
    toughLoveLetta:
      'Let me tell you somethin’... don’t cry about the cold when you begged to be the boss. You wanted boardroom money? Well, boardroom money comes with freezing hallways, dusty boxes, and zero glam lighting. Fix your posture and grab a clipboard.',
    twistDezi:
      'OH! And the plot twist that made my July Cancer soul scream?! Turns out TWO founding deeds sat under the exact same mansion roof for twenty years! Y’all boxed for five seasons basically arguing over your own mama’s driveway! We could’ve settled that at a Sunday barbecue with two plates of potato salad!',
    closerLetta:
      'Before y’all donate anything to thrift this week, check the jacket pockets real slow. In this family, the dry cleaner might hand you the deed to the entire West Wing.',
    reactionCharId: 'nyx',
    reactionLine: 'Keep joking—that satin jacket saved the whole Annex Lot deed!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'carmen',
    reactionLine2: 'Two deeds, one roof—and my signature still sits right at the top!',
  },
  {
    seasonNumber: 6,
    generation: 1,
    title: 'Declined Metal Cards & 40-MPH Yacht Wig Alerts',
    subtitle: 'Season 6 Reunion Roast · LA Chaos vs. Sac Deadpan',
    eventFocus: 'Atlantic Commercial Mezzanine five-state freeze, padlocked murals & open yacht negotiations',
    roster: ['amara', 'brielle', 'jayda', 'monique'],
    setupLineDezi:
      'OH BABY, SEASON SIX WAS MY SUPER BOWL! Atlantic Commercial Mezzanine froze accounts across five states—*BEEP! DECLINED!*—and watching fake LA ballers hear "card declined" at bottle service heals my soul faster than therapy! Dudes tapping heavy metal cards six times whispering "the machine must be broken!" Sir, the machine is fine—your account is on life support!',
    realityCheckLetta:
      'Let me tell you somethin’ right now... I don’t care how heavy your credit card sounds when it hits the table. If the waitress comes back walking slow and avoiding eye contact, your bank ain’t glitching—you came in here with a three-dollar balance and fifty-dollar audacity.',
    reenactmentDezi:
      'AND THEN THEY HIT INTERNATIONAL WATERS! Padlocked murals got everybody off the sofa onto open-ocean yachts! Half the cast looking like rich moguls—the other half grabbing their frontals with BOTH hands fighting forty-mile-an-hour wind! *WHOOOOSH!* "Hold the wig! Forget the contract—SAVE THE THIRTY INCHES!" Dolphins almost got a whole silk press out there!',
    toughLoveLetta:
      'Dezi, breathe before you pass out on stage. Look at Jayda clutching her edges just remembering that sea breeze. Meanwhile, notice who DIDN’T panic? The women who actually understood the numbers. You can’t intimidate a boss who brought a backup plan and waterproof glue.',
    twistDezi:
      'WAIT—I gotta give them their flowers for three seconds before my petty side kicks back in! Under max pressure, they flipped five frozen states into debt-free cash without begging ONE shady investor! If someone froze my account for five minutes I’d be crying in a drive-thru negotiating for extra ranch!',
    closerLetta:
      'Next time Mezzanine tries freezing these women’s money, somebody warn the bankers first. They’ll pull up on a boat, secure the bag debt-free, and leave your whole firm sitting in timeout.',
    reactionCharId: 'jayda',
    reactionLine: 'It was forty-mile-an-hour wind on that deck—my edges fought for their life!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'amara',
    reactionLine2: 'Debt-free liquidity, baby! Tell Mezzanine to go freeze somebody else!',
  },
  {
    seasonNumber: 7,
    generation: 1,
    title: 'The $1.84M Envelope & Auntie Shoe-Check Finale',
    subtitle: 'Season 7 Reunion Roast · Gen 1 Finale',
    eventFocus: 'Sudden $1.84M 1995 Founding Tax Assessment, Founding Charter & torch pass to Gen 2',
    roster: ['carmen', 'jayda', 'roxy', 'monique'],
    setupLineDezi:
      'STOP EVERYTHING! Seven seasons of Generation One came down to ONE envelope landing on the foyer rug—*THUD!*—a $1.84 MILLION Founding Tax bill! That number is bigger than every fake BBL payment plan in Los Angeles combined! If I open an envelope and see six zeroes, I’m faking my own amnesia—*WHOOP!*—"Who? Dezi? Never met her, wrong address!"',
    realityCheckLetta:
      'Hold on... look at Carmen’s face when she read that letter. Twelve straight seconds of silent hood math. She wasn’t praying—she was mentally pricing every designer bag in the foyer to see whose closet was paying the deposit first.',
    reenactmentDezi:
      'NO, AND THE FOUNDING CHARTER MEETING?! Seven years of screaming, shade, and thrown drinks—paused for twenty minutes to sign ironclad paperwork—then ONE LAST yelling match right before the ink dried so nobody thought they went soft! One side yelling "sign it!"—other side yelling "I’M SIGNING, STOP BREATHING ON MY PEN!" Peak July Cancer communication right there!',
    toughLoveLetta:
      'And don’t act like Tyshea and Roxy handed Generation Two the keys gently. No ma’am. They stood in the foyer like strict Sacramento aunties inspecting shoes at the door—"don’t scuff my marble with them noisy heels, and turn off the lights when you leave a room."',
    twistDezi:
      'DEADASS THOUGH?! Seven whole seasons, ZERO quitters, nearly two million cleared clean—look how light Carmen’s shoulders look now that the tax man ain’t knocking on her gate! That’s real boss energy—even if I still would’ve cried for four hours before writing the check!',
    closerLetta:
      'Stand up and respect Generation One. They built this house, paid the Crown Tax in full, and left Generation Two big shoes, spotless marble, and absolutely zero excuses.',
    reactionCharId: 'carmen',
    reactionLine: 'Zero excuses! We cleared that $1.84 million bill and never blinked once!',
    reactionEmotion: 'confident',
    reactionCharId2: 'monique',
    reactionLine2: 'Gen Two better keep these marble floors shining—and take off those scuffs!',
  },
  {
    seasonNumber: 8,
    generation: 2,
    title: 'Four-Minute Chaos & Mailbox-Free Audacity',
    subtitle: 'Season 8 Reunion Roast · Generation Two',
    eventFocus: 'Lexi, Tiana, Valentina, Diamond & Khalil taking over, unsigned leases & four-minute chaos',
    roster: ['lexi', 'tiana', 'valentina', 'diamond'],
    setupLineDezi:
      'WEE-OOO! WORLD RECORD EMERGENCY! Generation Two grabbed the mansion keys in Season Eight and broke the franchise speed record! FOUR MINUTES! *DING-DING-DING!* Not four episodes—FOUR MINUTES before double-booked suites and VIP leaks shook the chandelier sideways! I can’t even find parking at Trader Joe’s in four minutes and y’all already started a civil war!',
    realityCheckLetta:
      'Let me tell you somethin’ right now... Diamond didn’t even finish unzipping her garment bag before Valentina informed the foyer that two queens cannot share one bathroom mirror. Look at y’all—hard-headed grown kids fighting over square footage when nobody’s name is even on the mailbox yet.',
    reenactmentDezi:
      'AND KHALIL?! Rolled in with a Harlem styling rack promising "good vibes and peace"—*CRASH!*—his OWN velvet hanger started three fights before appetizers! Meanwhile Tiana and Lexi put on reading glasses squinting at unsigned leases going "clause four says what?!" while somebody upstairs already hung their ring light on the master balcony!',
    toughLoveLetta:
      'Pause right there. Read the lease BEFORE you unpack your lashes, sweetheart. Walking into somebody else’s house claiming the master balcony with an unsigned pen is peak fifty-dollar audacity. Fix your face and move your suitcase down the hall.',
    twistDezi:
      'Okay, as an LA native I gotta admit—the audacity had me crying laughing! Gen Two rolled in loud, camera-ready, and zero scared of the Season One ghosts still hovering on that staircase! If I heard one creak in that hallway I’d be sprinting down the driveway in one slipper!',
    closerLetta:
      'Four minutes from "welcome home" to full security overtime. Somebody give Season Eight a trophy—mostly because the bodyguards earned every penny of hazard pay.',
    reactionCharId: 'diamond',
    reactionLine: 'Excuse me—the master balcony had the ONLY good lighting for my angles!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'lexi',
    reactionLine2: 'Next time read the lease before you hang a ring light, Diamond!',
  },
  {
    seasonNumber: 9,
    generation: 2,
    title: 'Twelve Trunks & The "Mansion123" Hack Excuse',
    subtitle: 'Season 9 Reunion Roast · Generation Two',
    eventFocus: 'Khalil’s twelve tailored trunks, missing logins, forged Brickell signatures & Trey’s yacht clash',
    roster: ['khalil', 'trey', 'valentina', 'tiana'],
    setupLineDezi:
      'STOP EVERYTHING! Season Nine turned into Law and Order: Petty Victims Unit! *DUN-DUN!* Twelve tailored trunks rolled into the penthouse—and right behind them came missing logins and a forged Brickell signature nobody wanted to claim! Twelve trunks?! I bring ONE duffle bag and two lip glosses and STILL forget my toothbrush!',
    realityCheckLetta:
      'Let me tell you somethin’... every time receipts drop in this mansion, somebody clutches their chest and yells "I got hacked!" Look at me. Nobody gets hacked twelve times on the same house Wi-Fi using a password that was probably Mansion123. Quit lying to grown folks.',
    reenactmentDezi:
      'POOR TREY THOUGH! My boy stepped onto that deep-water yacht just trying to cook up hits—and ended up refereeing two women yelling over three forged pages in twenty-knot wind! One yelling "check his blazer!"—other yelling "pull up the router!"—Trey holding a snare drum going "can I please just finish the chorus?!"',
    toughLoveLetta:
      'Now watch what happened when forensic receipts hit the VIP table right before Twelve Arenas. Half that couch sank so far into the leather cushions they found loose change from Season Four. Amazing how quiet people get when the ink matches their handwriting.',
    twistDezi:
      'I swear my July Cancer heart couldn’t take the suspense! Everybody pointing fingers like that spider meme—*POINT! POINT! POINT!*—until the actual signature comparison zoomed in and somebody suddenly developed an "urgent phone call" in the bathroom!',
    closerLetta:
      'Grown-woman advice from Sacramento: turn on two-factor login and stop signing shady papers in the dark. It’ll save your credit score AND keep you off my roast list.',
    reactionCharId: 'khalil',
    reactionLine: 'All twelve trunks arrived steamed and flawless—that is my only statement!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'trey',
    reactionLine2: 'Next season I’m deadbolting the yacht studio doors myself!',
  },
  {
    seasonNumber: 10,
    generation: 2,
    title: 'Velvet Wiretaps & Zoning-Board Head Nods',
    subtitle: 'Season 10 Reunion Roast · Generation Two',
    eventFocus: 'Trey & Malik studio clash, velvet wiretaps & zoning board ambushes',
    roster: ['trey', 'malik', 'diamond', 'lexi'],
    setupLineDezi:
      'WHOA—HOLD ON! Season Ten spoke straight to my LA soul—Compton drums colliding with Brooklyn grit! Before Trey and Malik could drop ONE hook, the house got hit with zoning ambushes AND wiretaps sewn inside the velvet VIP sofa! *GASP!* Who sews a microphone inside a couch cushion?! I be oversharing my whole life story to throw pillows—I’d be doing twenty to life!',
    realityCheckLetta:
      'Now pause right there. Let me tell you somethin’... half these castmates were whispering messy hookup secrets straight into upholstery foam like the sofa was a licensed therapist. If your couch got better Wi-Fi signal than your phone, baby, stop talking.',
    reenactmentDezi:
      'WAIT—ACT OUT THOSE STUDIO NIGHTS! Trey drops one earth-shaking 808—*BOOM-BOOM!*—car alarms go off down the block—two seconds later some stiff suit bangs on the door—*KNOCK-KNOCK-KNOCK!*—waving a noise citation! Meanwhile Malik and Trey paused flexing egos just long enough to realize somebody outside the booth was trying to swipe their equity!',
    toughLoveLetta:
      'Look at how quick men stop arguing when somebody touches the master splits. One minute it’s chest-puffing and loud talk; next minute they’re reading publishing percentages together like honors students. Money cures hard-headedness real fast.',
    twistDezi:
      'AND THE WILDEST PLOT TWIST OF ALL?! Those grumpy zoning inspectors marched in ready to padlock the studio—heard eight bars of Trey’s unreleased hook—and walked back to their van bobbing their heads asking when it drops on streaming! You can’t fine a certified banger!',
    closerLetta:
      'Dezi calls it wiretap chaos; I call it free promotion from city hall. Season Ten proved two things: great music travels fast, and sneaky bugs never outlast real talent.',
    reactionCharId: 'malik',
    reactionLine: 'That beat knocked so hard even the zoning board asked for the link!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'trey',
    reactionLine2: 'Tell ’em, Malik! Compton and Brooklyn run the whole soundstage!',
  },
  {
    seasonNumber: 11,
    generation: 2,
    title: 'Pallet Jacks, Lash Glue & Wide-Load Glam',
    subtitle: 'Season 11 Reunion Roast · Generation Two',
    eventFocus: 'Darius wheeling freight trunks into luxury glam suites, warehouse lockouts & Tokyo graduation',
    roster: ['darius', 'tiana', 'valentina', 'khalil'],
    setupLineDezi:
      'BEEP-BEEP! BACK IT UP! Season Eleven gave us Bed-Stuy logistics colliding head-on with LA glam! Darius literally wheeled industrial freight trunks straight past silk gowns right into the glam suite! Girls are blowing on lash glue—*WHOOSH!*—Darius yelling "WATCH YOUR ANKLES, WIDE LOAD!" next to cashmere drapes! I would’ve dropped my eyeliner AND helped him unload!',
    realityCheckLetta:
      'Let me tell you somethin’... laugh at the pallet jack all you want, but those freight trunks kept the lights on when shady factoring traps tried padlocking the warehouse. Everybody loves luxury until it’s time to lift a heavy box.',
    reenactmentDezi:
      'PUT THESE WOMEN IN THE OLYMPICS! Diamond hurdling pallet jacks in six-inch platforms—*HOP! HOP!*—while Tiana zipped up Tokyo luggage without breaking ONE acrylic nail! If I even look at a heavy crate in heels, my ankle files for early retirement!',
    toughLoveLetta:
      'And look at Darius sitting over there calm as Sunday morning. While everybody else panicked about bootleg mall raids, that man scanned every barcode twice and kept the whole operation moving. That’s what grown-folk business looks like—no drama, just delivery.',
    twistDezi:
      'Wait—not one drop of sweat on his tailored collar! Right in the middle of a global graduation showdown, Darius pulled out a handheld scanner—*BEEP!*—checked inventory, and STILL made the champagne toast on time! Teach my ex-boyfriend how to answer ONE text first!',
    closerLetta:
      'Respect to Darius—the only boss in this franchise who pairs tailored couture with wholesale shipping labels and never lies about the margins.',
    reactionCharId: 'darius',
    reactionLine: 'Freight moves on time or nobody gets caviar! Simple math!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'tiana',
    reactionLine2: 'Just leave me two feet of runway next time for my Tokyo bags, Darius!',
  },
  {
    seasonNumber: 12,
    generation: 2,
    title: 'Pop-Up Uncles & Eight-AM Waffle-Maker Equity',
    subtitle: 'Season 12 Reunion Roast · Generation Two',
    eventFocus: 'Estranged uncles & opportunistic cousins crashing breakfast with buyout mirages & probate claims',
    roster: ['valentina', 'diamond', 'lexi', 'khalil'],
    setupLineDezi:
      'EMERGENCY IN THE BREAKFAST NOOK! Season Twelve taught every woman with a check one sacred LA truth: the second your name hits a headline, broke relatives you haven’t seen since seventh grade materialize right next to the waffle maker! *POOF!* "Hey niece, remember when I gave you two dollars in 2009? Anyway, let’s talk equity!"',
    realityCheckLetta:
      'Hold on... look at me. Estranged uncles knocking on marble doors at eight in the morning holding fake probate folders? Let me tell you somethin’, Unc: the bacon ain’t even crispy yet and you came in here with a three-dollar briefcase and fifty-dollar audacity. Fix your face and step away from the syrup.',
    reenactmentDezi:
      'NO, THE FAKE COUSINS WERE WORSE! Pitching shady buyout mirages while loading up a to-go plate! "We used to play in the yard together!"—WHO?! My July Cancer memory holds grudges back to kindergarten—you didn’t even text me "happy birthday" in 2016 and now you want twenty percent of the brand?! Security, wrap his waffle in foil and escort him out!',
    toughLoveLetta:
      'My favorite part was watching Lexi and Valentina handle those pop-up scammers. Zero yelling, zero wasted breath—just ice-cold silence while security checked IDs and walked them straight past the buffet table. That’s how grown women handle freeloaders.',
    twistDezi:
      'AND RIGHT WHEN THOSE SCAMMERS THOUGHT THEY HAD LEVERAGE—*SPLASH!*—305 swept back from overseas and drowned that whole bluff faster than two drops of rain shut down the 110 freeway in LA! Whole scheme evaporated before the coffee got cold!',
    closerLetta:
      'Sacramento rule for Season Twelve and forever: if you weren’t in the Season Eight group chat when the work was hard, don’t pop up at Season Twelve brunch asking for a seat at the boardroom table.',
    reactionCharId: 'valentina',
    reactionLine: 'Right?! Do NOT ruin my espresso with a fake cousin handshake!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'lexi',
    reactionLine2: 'Bring a notarized seal before you even look at my breakfast table!',
  },
  {
    seasonNumber: 13,
    generation: 2,
    title: 'Prada Subpoenas & Ring-Light Reality Checks',
    subtitle: 'Season 13 Reunion Roast · Generation Two',
    eventFocus: 'Counselor Lexi Cross confronting ring-light clout, leaked scout lists & federal heat',
    roster: ['lexi', 'diamond', 'malik', 'darius'],
    setupLineDezi:
      'STAND UP FOR COUNSELOR LEXI CROSS! She walked back into Season Thirteen rocking Prada AND real courtroom credentials—and every fake LA ring-light influencer immediately dimmed their brightness down to zero! *CLICK!* Suddenly nobody wanted to film a "Get Ready With Me" while catching a subpoena!',
    realityCheckLetta:
      'Let me tell you somethin’ right now... watching clout-chasers try to spin leaked scout lists in front of an actual attorney is like watching a hard-headed kid bring a plastic spoon to dig through concrete. Sit down before Counselor Cross bills you by the minute.',
    reenactmentDezi:
      'WAIT—THE INFLUENCER FACE WHEN THEY HEARD "FEDERAL GAVEL"! Two seconds earlier they’re pouting into a selfie light—"Hey besties, haters stay mad!"—then Lexi slid ONE crisp envelope across the cocktail table—*SLIDE!*—and suddenly everybody got a migraine, an urgent dentist appointment, AND forgot their own government name!',
    toughLoveLetta:
      'Now pause right there. Those penthouse investor traps almost had two rookies singing like church choirs until Lexi walked in and reminded everybody what real leverage looks like. No beauty filter on earth can smooth out federal paperwork, sweetheart.',
    twistDezi:
      'I swear my edges started curling just watching that cross-examination from home! She didn’t even raise her voice—just adjusted her Prada, smiled real polite, and dismantled six months of viral gossip in ninety seconds! If Lexi ever calls my name I’m confessing to things I didn’t even do!',
    closerLetta:
      'Salute Counselor Cross. Brains, tailored heels, and notarized receipts will stomp fake ring-light clout every single day of the week.',
    reactionCharId: 'lexi',
    reactionLine: 'Substance over ring lights, ladies! Objections are free at the door!',
    reactionEmotion: 'amused',
    reactionCharId2: 'diamond',
    reactionLine2: 'Okay, she won the case—just leave my ring-light glow out of it!',
  },
  {
    seasonNumber: 14,
    generation: 2,
    title: 'Matte-Black Envelopes & Indoors-Shades Seriousness',
    subtitle: 'Season 14 Reunion Roast · Gen 2 Finale',
    eventFocus: 'Poison envelopes exposing 8 years of ghost receipts, Carmen & Saige meeting Gen 2 to seal Clause 15-C',
    roster: ['darius', 'malik', 'khalil', 'lexi'],
    setupLineDezi:
      'HOLD ON, TIME OUT! Season Fourteen closed Generation Two in matte-black poison envelopes! *SLAP!* Eight years of ghost receipts hit the table right in front of Darius, Malik, and Khalil—and baby, my LA heart was pounding like I owed back taxes! Nobody even breathed for thirty seconds!',
    realityCheckLetta:
      'Let me tell you somethin’... you know a boardroom meeting is serious when Gen One OGs Carmen and Saige walk through the door and Carmen keeps her sunglasses ON indoors. Darius held his breath so long he turned into a statue.',
    reenactmentDezi:
      'OKAY, BUT GIVE GEN TWO THEIR FLOWERS! Nobody folded, nobody blamed their rising sign, nobody fake-fainted! Gen One and Gen Two sat elbow-to-elbow auditing eight years of ghost invoices—*FLIP! STAMP! LOCK!*—and sealed Clause 15-C tighter than my Tupperware lid after Thanksgiving!',
    toughLoveLetta:
      'Handing the keys to Generation Three looked real classy on camera... right after eight straight episodes of side-eyes sharp enough to slice brisket. That’s real family right there: argue behind closed doors, show up unified when the papers need signing.',
    twistDezi:
      'Eight whole years of loyalty tests and not ONE matte-black envelope cracked the foundation! That’s how you close an era with your crown straight—even if I STILL would’ve peeked inside every single envelope just to be nosey!',
    closerLetta:
      'Clap it up for Generation Two! Keys handed over spotless... though let’s be honest, I guarantee Darius still got two spare copies taped underneath his freight desk.',
    reactionCharId: 'khalil',
    reactionLine: 'Every key accounted for! And matte-black dossiers match my entire closet!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'lexi',
    reactionLine2: 'Clause 15-C ratified, signed, and delivered clean to Gen Three!',
  },
  {
    seasonNumber: 15,
    generation: 3,
    title: '4K Concrete Lighting & Unedited Boom-Mic Snitching',
    subtitle: 'Season 15 Reunion Roast · Generation Three',
    eventFocus: 'Zuri Monroe, Chanel, Priya, Zena & Julian clashing over raw documentary truth vs curated clout',
    roster: ['zuri', 'chanel', 'priya', 'zena'],
    setupLineDezi:
      'EMERGENCY ALERT FOR GENERATION THREE! Zuri Monroe, Chanel, Priya, Zena, and Julian stepped into Season Fifteen and learned LA’s cruelest lesson: real 4K documentary lenses do NOT come with a beauty filter! *ZOOM!* Every pore, every whisper, every nervous swallow—broadcast in cinema quality!',
    realityCheckLetta:
      'Now hold on... my favorite comedy on television is watching grown folks scream "that’s out of context!" on a documentary they literally signed a release form to film. Sweetheart, the red recording light was blinking two inches from your nose.',
    reenactmentDezi:
      'AND ZENA?! Oh, Zena got honorary July Cancer papers from me! Watched two cliques performing for clout—didn’t yell once—just calmly zoomed the lens in—*BZZZT!*—and aired BOTH sides unedited before anybody touched dessert! Chanel and Priya debating Parisian angles while Zuri’s boom mic caught every shady whisper in surround sound!',
    toughLoveLetta:
      'Let me tell you somethin’... if you gotta rehearse your "authentic" personality in the bathroom mirror, it ain’t authentic. They swore the cameras exaggerated everything—then watched raw playback and realized they sounded WORSE when they thought the mic was off.',
    twistDezi:
      'I would’ve been finished in episode one! You put a hot mic on me in a hallway and the whole network gets forty minutes of me arguing with myself about what to order for dinner and roasting everybody’s shoes!',
    closerLetta:
      'Sacramento rule for Generation Three: if Zuri’s camera light is blinking, either tell the truth or learn sign language... because that lens ain’t lying for nobody.',
    reactionCharId: 'zuri',
    reactionLine: 'I just hold the lens steady! Y’all supply every single plot twist!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'chanel',
    reactionLine2: 'Even under raw concrete lighting, the Chanel heiress glow still hits!',
  },
  {
    seasonNumber: 16,
    generation: 3,
    title: 'Sunburned Billionaires & Parcel 404 Rejections',
    subtitle: 'Season 16 Reunion Roast · Generation Three',
    eventFocus: 'Priya in Paris, Julian welcoming Zari & Kenya, Hollis Sterling trying to buy Parcel 404',
    roster: ['julian', 'zari', 'kenya', 'zuri'],
    setupLineDezi:
      'HOLD ON, TIME OUT! Season Sixteen traded poolside cocktails for a seven-figure land war! While Priya was conquering Paris, Julian welcomed Zari and Kenya straight into Hollis Sterling’s Parcel 404 ambush! Sir, who walks onto a Salvador yacht waving a weak buyout like this mansion didn’t already dog-walk four corporate sharks?!',
    realityCheckLetta:
      'Let me tell you somethin’ about Hollis Sterling... that man strutted in with a sunburn and a bluff thinking rookies would fold on sight. Go watch Season Six, sweetheart. You came onto this boat with weak terms and fifty-dollar audacity—fix your face and swim back to shore.',
    reenactmentDezi:
      'AND LOOK AT ZARI AND KENYA! Day-one rookies didn’t flinch ONCE! Hollis slamming his briefcase—*BAM!*—"Final offer!"—Zari didn’t even put down her glass, just looked at Kenya like "who let this tourist past the rope?" Meanwhile Julian poured cocktails in crisp resort linen while politely tearing a seven-figure bluff right down the seam!',
    toughLoveLetta:
      'Not a single drop spilled on Julian’s loafers. That’s real hospitality: smiling warmly while telling a greedy billionaire his pen isn’t welcome at the table. Take notes, hard-headed folks—you don’t have to holler to shut a scam down.',
    twistDezi:
      'POOR HOLLIS! Flew international trying to snatch Parcel 404 right out from under their heels—and flew home with a peeling forehead, zero signatures, and didn’t even get to touch the shrimp skewers! My Cancer heart almost felt bad for half a second... psyche, NO I DIDN’T!',
    closerLetta:
      'Every season some flashy shark shows up flexing a bigger checkbook, and every season this family reminds him Parcel 404 is permanently NOT FOR SALE.',
    reactionCharId: 'zari',
    reactionLine: 'Buy Parcel 404? Please—we didn’t even let him touch the appetizers!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'julian',
    reactionLine2: 'True hospitality means declining weak bids with a spotless smile!',
  },
  {
    seasonNumber: 17,
    generation: 3,
    title: 'Bolt Cutters, Padlocks & "Office Stationery" Lies',
    subtitle: 'Season 17 Reunion Roast · Generation Three',
    eventFocus: 'Nasir’s unsealed NJ-14B manifests, Crate #AB-SEC2 & Veronica Sterling’s cartel paperwork',
    roster: ['nasir', 'kenya', 'chanel', 'zena'],
    setupLineDezi:
      'SOUND THE SIRENS! Newark heavyweight Nasir rolled up to Elm Street in Season Seventeen dragging unsealed NJ-14B manifests AND Crate AB-SEC2 straight into broad daylight! *CLANG!* Popped those padlocks open and Veronica Sterling’s dirty paperwork flew out like club confetti! Villains started sweating straight through two layers of foundation!',
    realityCheckLetta:
      'Now hold on... somebody on Stage Four really looked grown folks in the eye and called a padlocked maritime crate "office stationery." Let me tell you somethin’: Post-it notes do not require customs clearance, a steel chain, and a guilty heartbeat.',
    reenactmentDezi:
      'AND CHANEL AND KENYA GUARDING THAT VAULT DOOR?! Strict TSA energy! "Step back! Empty your pockets! Keep it moving!"—while Zena grabbed the PA mic reading serial numbers out loud like bingo night! *B-14! NJ-14B! WE GOT A LIAR IN ROW TWO!* I was screaming in my living room!',
    toughLoveLetta:
      'Watch how fast smug schemers turn ghostly when somebody brings real tools instead of empty threats. Nasir didn’t argue with a padlock—he brought bolt cutters and let the receipts introduce themselves.',
    twistDezi:
      'Best rush of the entire season? Watching stolen birthrights snap right back into the rightful families’ hands before the credits could even roll! My petty LA heart did a whole victory lap around the sofa!',
    closerLetta:
      'Simple truth from Season Seventeen: never slap rusty locks on dirty secrets when Newark keeps bolt cutters in the trunk.',
    reactionCharId: 'nasir',
    reactionLine: 'Newark reads every manifest line by line—nobody hides dirt near me!',
    reactionEmotion: 'confident',
    reactionCharId2: 'zena',
    reactionLine2: 'Every single serial number scanned and broadcast in crystal HD!',
  },
  {
    seasonNumber: 18,
    generation: 3,
    title: 'Paris Customs, Leather Binders & Swept Boards',
    subtitle: 'Season 18 Reunion Roast · Generation Three',
    eventFocus: 'Priya returning from Paris with regulatory receipts, shredding maritime traps & cutaway lies',
    roster: ['priya', 'zuri', 'zari', 'julian'],
    setupLineDezi:
      'WHOA—CLEAR THE RUNWAY! Nobody clears customs like Priya! She stepped off a Paris flight in Season Eighteen holding European regulatory receipts—*SNAP!*—took the velvet gloves straight off, and didn’t even unpack her macarons before torching every maritime extortion plot in the building!',
    realityCheckLetta:
      'Let me tell you somethin’... folks spent all summer whispering shady cutaway lies on beach clubs thinking cute confessional winks would erase two-faced gossip. Then Priya sat down, opened a leather binder, and read compliance clauses like she was disciplining third-graders.',
    reenactmentDezi:
      'EIGHT LEADERS MOVING IN FORMATION LIKE THE AVENGERS IN STILETTOS! *CLICK-CLACK-CLICK-CLACK!* Everybody who talked tough in July sat in row one clapping real soft—*pat, pat, pat*—praying Priya skipped their page! If I see Priya coming through airport baggage claim with a binder, I’m confessing to speeding in 2021 right at Gate B!',
    toughLoveLetta:
      'Not one silk sleeve wrinkled. Not one voice raised above indoor level. That’s grown-woman power: fly international, sweep twelve episodes clean, and leave messy plotters sitting quietly with their hands folded.',
    twistDezi:
      'I swear she made international law look like a fashion show! Meanwhile if I travel with one carry-on I lose my boarding pass twice, cry at TSA, and end up buying a $19 neck pillow I don’t even need!',
    closerLetta:
      'Public notice from Sacramento: if Priya steps out of arrivals carrying a leather binder, quit acting brand new—confess before she even grabs her luggage.',
    reactionCharId: 'priya',
    reactionLine: 'Paris taught me patience, but regulatory receipts teach manners!',
    reactionEmotion: 'amused',
    reactionCharId2: 'zari',
    reactionLine2: 'Swept the entire Season Eighteen board without breaking a single heel!',
  },
  {
    seasonNumber: 19,
    generation: 3,
    title: 'Three Eras, Zero Small Egos & Six-Hour Commas',
    subtitle: 'Season 19 Reunion Roast · Generation Three',
    eventFocus: 'Carmen (Gen 1), Lexi Cross (Gen 2) & Zuri (Gen 3) ratifying the permanent Mansion Constitution',
    roster: ['carmen', 'lexi', 'zuri', 'priya'],
    setupLineDezi:
      'CALL FIRE RESCUE! Three whole eras walked behind twin mahogany doors in Season Nineteen! Carmen from Gen One, Counselor Lexi Cross from Gen Two, and Zuri from Gen Three—ONE table, twenty years of receipts, and ZERO small egos! Just trying to pick a lunch order for that summit probably required two mediators and a notary!',
    realityCheckLetta:
      'Pause right there. Picture Carmen raising ONE eyebrow, Lexi citing clause four without blinking, and Zuri zooming a camera straight into both their souls. That wasn’t a casual meeting—that was three generations of grown women daring anybody to blink first.',
    reenactmentDezi:
      'SIX HOURS ARGUING OVER COMMAS! One saying "put the semicolon HERE!"—other saying "no, move the clause!"—then five minutes later they’re hugging and arguing over who really saved Season Four! Peak family chaos! My July Cancer self would’ve cried twice, ordered extra fries, and accidentally ratified the lunch menu!',
    toughLoveLetta:
      'Let me tell you somethin’... every messy blogger in town bet money those doors would burst open with chairs flying. Instead, three generations stood ten toes down and carved permanent bylaws straight into granite.',
    twistDezi:
      'Everybody waited for a fistfight and got an unbreakable Mansion Constitution that makes every shady fixer break out in hives! Now THAT is how you plot-twist the haters!',
    closerLetta:
      'Three eras, one table, zero folding. Argue like real sisters behind closed doors—win like an unstoppable empire when you step back out.',
    reactionCharId: 'carmen',
    reactionLine: 'Three generations, one Constitution—nobody folded once behind those doors!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'zuri',
    reactionLine2: 'And I backed up every historic signature on two memory cards!',
  },
  {
    seasonNumber: 20,
    generation: 3,
    title: 'Stage 240: From Marshalls Pillows to a Creator Complex',
    subtitle: 'Season 20 Reunion Roast · Trilogy Finale',
    eventFocus: 'Founder Tyshea, three eras smashing carriage blackouts, opening Permanent Creator Complex & endowment',
    roster: ['monique', 'carmen', 'lexi', 'zuri'],
    setupLineDezi:
      'TWENTY SEASONS! TWO HUNDRED FORTY EPISODES! Founder Tyshea marched onto Stage 240 with three entire generations and smashed every carriage blackout straight into powder! *BOOM!* Look at the glow-up—y’all went from fighting over Season One keycards and Marshalls pillows to opening a Permanent Creator Complex with an actual endowment!',
    realityCheckLetta:
      'Now hold on... don’t let the happy tears fool everybody. While half the alumni were crying proud under the ribbon banner, the other half was quietly checking the overhead lighting to make sure their contour looked right on camera. I see EVERYTHING from up here.',
    reenactmentDezi:
      'AND DON’T ACT BRAND NEW—my LA eyes spotted somebody STILL sneaking VIP crab cakes into a designer clutch during Tyshea’s closing speech! *ZIP!* Looking left, looking right, stuffing napkins like nobody noticed! Look, I ain’t even mad—I’m a July Cancer, if catering is good I’m packing lunch for Tuesday too!',
    toughLoveLetta:
      'Dezi, leave the buffet alone and focus—that was probably your own cousin in row six. Look at what really happened across two hundred forty episodes: not one blackout, shady lender, fake wig crisis, or cartel crate outlasted these women.',
    twistDezi:
      'Two hundred forty episodes and ZERO quitters! Every time somebody tried turning off the broadcast lights, Tyshea and three eras just built a bigger power plant and turned the neon up brighter!',
    closerLetta:
      'Stand on your feet for twenty seasons of grit and glory. Three eras united, Creator Complex open—the Mansion STILL stands, and the House ALWAYS wins.',
    reactionCharId: 'monique',
    reactionLine: 'Two hundred forty episodes and nobody left standing empty-handed!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'carmen',
    reactionLine2: 'From keycards to the Creator Complex—clap it up for the dynasty!',
  },
  {
    seasonNumber: 21,
    generation: 4,
    title: 'Parcel 404 Labs & The Brisket-Seasoning Husbands',
    subtitle: 'Season 21 Reunion Roast · Generation Four',
    eventFocus: 'Gen 4 youth cohort (Simone, Devon, Phoenix, Jordan, Nia, Cayla, Miles), Parcel 404 labs & husband brotherhoods',
    roster: ['cayla', 'miles', 'jordan', 'simone'],
    setupLineDezi:
      'WELCOME TO GENERATION FOUR! Season Twenty-One dropped the youth cohort into Parcel 404 Creator Labs—brilliant, sharp, driven—and somehow they STILL cooked up fresh mansion drama before orientation handouts even cooled off! Meanwhile independent fellows Cayla and Miles walked in without a famous last name and ran the loudest mic in the lab!',
    realityCheckLetta:
      'Hold on... give credit to the loyal husbands too. Those men showed up just trying to season brisket in peace, mind their business, and keep their grills clean—and accidentally built the funniest brotherhood on reality television.',
    reenactmentDezi:
      'WATCHING SIMONE, DEVON, PHOENIX, JORDAN, AND NIA OUT-DEBATE GROWN FOLKS?! *OHHH!* Pulling citations off laptops while keeping their sneakers spotless! One adult tried pulling the "respect your elders" card—and these kids pulled out a spreadsheet with color-coded receipts! I sat back eating popcorn like "drag ’em, babies!"',
    toughLoveLetta:
      'Let me tell you somethin’... it is humbling when teenagers and devoted husbands run cleaner boardrooms than half the adults who spent three seasons fighting over valet tickets. Grown folks in the back, take notes and fix your binders.',
    twistDezi:
      'Nobody on Melrose saw that coming! Youth brought real research, husbands brought championship ribs, and for once nobody threw a drink across a conference table—okay, barely!',
    closerLetta:
      'Generation Four pulled up with laptops, sharp comebacks, and zero fake clout. Season Twenty-One passed the Sacramento reality check with flying colors.',
    reactionCharId: 'cayla',
    reactionLine: 'Independent fellows stood ten toes down in Parcel 404 from day one!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'miles',
    reactionLine2: 'Clean audio, sharp research, zero messy shortcuts!',
  },
  {
    seasonNumber: 22,
    generation: 4,
    title: 'Couture Auditors & The $150K Backfire',
    subtitle: 'Season 22 Reunion Roast · Generation Four',
    eventFocus: 'Adults Camille, Kory, Monae, Zora, Taliyah & Celeste tracing G2-S12 leaks & launching $150K Youth Grant',
    roster: ['camille', 'kory', 'monae', 'zora'],
    setupLineDezi:
      'BEEP-BEEP! SKELETON IN THE CLOSET ALERT! Season Twenty-Two dragged out Ghost Invoice G2-S12—and whoever leaked it thought they were starting a whole bloodline war! Bad move, buddy! Camille, Kory, Monae, Zora, Taliyah, and Celeste pulled up in full couture ready to audit every single penny down to the tax stub!',
    realityCheckLetta:
      'Let me tell you somethin’... never try to scam six grown women who know both fashion AND spreadsheets. They tracked every decimal so fast the coward who leaked G2-S12 deleted his whole account before lunch.',
    reenactmentDezi:
      'PICTURE IT! Four bosses snapping leather binders shut at the exact same second—*CLAP!*—protecting every indie youth beat and couture design from shady promoters—then dropping a $150,000 Autonomous Youth Grant straight onto the mahogany table! *THUD!* My July Cancer self teared up AND started googling how to apply even though I’m twenty-nine!',
    toughLoveLetta:
      'Now pause and appreciate the irony. Some jealous hater leaked a dusty ghost invoice trying to tear the house apart... and accidentally inspired a hundred-fifty-thousand-dollar fellowship for the kids. Stay mad, hater—you just sponsored tuition.',
    twistDezi:
      'That’s the ultimate LA flex right there: turn somebody else’s petty sabotage into a giant check with their least favorite people’s names on the banner!',
    closerLetta:
      'Next time a scammer leaks a ghost invoice, don’t even raise your blood pressure—just smile, trace the decimal, and deposit it straight into the Youth Grant.',
    reactionCharId: 'camille',
    reactionLine: 'Trace every decimal clean—that is how you shut a leak down!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'zora',
    reactionLine2: '$150K straight to the youth cohort and zero stolen credits!',
  },
  {
    seasonNumber: 23,
    generation: 4,
    title: 'Monsoon Laptops, Brass Capsules & Senior Discounts',
    subtitle: 'Season 23 Reunion Roast · Generation Four',
    eventFocus: '5-for-5 gold showcases, Detroit 200-Laptop Rain Clinic, Harlem Zero-Waste Couture & Co-Chairs Cayla & Jordan',
    roster: ['cayla', 'jordan', 'phoenix', 'devon'],
    setupLineDezi:
      'FIVE-FOR-FIVE GOLD SWEEP! Season Twenty-Three had Generation Four conquering Nationals Debate, Harlem Zero-Waste Couture, Zine-Sound Fest, AND Detroit’s 200-Laptop Rain Clinic—in the middle of a literal monsoon! *CRASH! THUNDER!* Two hundred laptops stayed bone dry while my umbrella flips inside-out if somebody sneezes near Burbank!',
    realityCheckLetta:
      'Hold on... look at the adults backstage during that rainstorm. Kids kept two hundred laptops completely dry in pouring rain, while grown folks under a tent couldn’t keep one lacefront glued down. Honestly, we should apologize to the youth.',
    reenactmentDezi:
      'WAIT—SPEAK FOR YOURSELF, SACRAMENTO, MY EDGES STAYED LAID! Watching Cayla and Jordan get elected Co-Chairs and seal that Brass Time Capsule like mini-CEOs? Half the founding cast cried proud tears—and the other half suddenly checked their knees realizing they almost qualify for senior movie tickets!',
    toughLoveLetta:
      'Let me tell you somethin’... five massive showcases back-to-back, not ONE missing power cord, not ONE fake apology video. Hard-headed adults could learn a whole semester from watching these kids run a checklist.',
    twistDezi:
      'Five gold medals without a single screaming match in the hallway?! Wait—check their birth charts, there cannot be a single July Cancer on that logistics committee or somebody would’ve cried over the tape dispenser!',
    closerLetta:
      'Salute Co-Chairs Cayla and Jordan. Generation Four didn’t wait around begging for a crown—they engineered five gold wins right underneath it.',
    reactionCharId: 'jordan',
    reactionLine: '200 laptops delivered dry, Nationals won, Co-Chair keys locked!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'phoenix',
    reactionLine2: 'Five-for-five clean sweeps—even a monsoon couldn’t slow us down!',
  },
  {
    seasonNumber: 24,
    generation: 4,
    title: 'Off-Key Yacht Choirs & Married Thermostat Wars',
    subtitle: 'Season 24 Reunion Roast · Married Life',
    eventFocus: 'Married adult couples, 50/50 Melrose–Harlem Flagship, Superyacht brotherhood, husbands’ tribute song & vows',
    roster: ['taliyah', 'celeste', 'monae', 'carmen'],
    setupLineDezi:
      'STOP EVERYTHING—MARRIED LIFE IN SEASON TWENTY-FOUR! Eight powerhouse couples plus Carmen and Marcus balancing the 50/50 Melrose-to-Harlem Flagship! You think corporate mergers are intense? Try watching two married bosses negotiate the bedroom thermostat at two in the morning! *CLICK—68! CLICK—73!* Full domestic standoff!',
    realityCheckLetta:
      'Forget the thermostat for ten seconds, Dezi. Look at the men in row two—because we ARE roasting that husbands’ tribute song on the superyacht. Grown men standing on open water harmonizing completely off-key with full church-choir conviction.',
    reenactmentDezi:
      'OH LORD, I AM CRYING! Hands on their chests, eyes squeezed shut, hitting notes that ain’t even on the piano—*AAAAH-OOOOH!*—while security bit their lips staring at the floor praying they didn’t lose their jobs laughing! And Marcus giving pocket-square pep talks backstage like it was the Super Bowl! Bless their sweet hearts—I’d STILL cry and record the whole thing!',
    toughLoveLetta:
      'Let me tell you somethin’... half the wives laughed so hard their mascara ran before they even reached stage vow renewals. Gentlemen, we love your loyalty, we respect your marriages... and we are begging you to keep your day jobs.',
    twistDezi:
      'Wildest plot twist of Season Twenty-Four? Multi-million-dollar flagship deals signed in ten minutes—meanwhile who left the thermostat on seventy-four started a three-day cold war!',
    closerLetta:
      'Raise a glass to eight real marriages and the boldest off-key husband choir in television history. Never sing on a boat again—but keep booking anniversaries.',
    reactionCharId: 'taliyah',
    reactionLine: 'Wait till you hear them rehearse that chorus in the shower—pure comedy!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'celeste',
    reactionLine2: 'Melrose to Harlem 50/50 AND stage vows—we earned every single laugh!',
  },
  {
    seasonNumber: 25,
    generation: 4,
    title: 'Centennial Stage 300: LA Chaos & Sac-Town Crown',
    subtitle: 'Season 25 Reunion Roast · Centennial Finale',
    eventFocus: 'Four generations united, Brass Vault unsealed, permanent 50/50 Legacy Charter, Parcel 404 sealed on Stage 300',
    roster: ['carmen', 'lexi', 'zuri', 'cayla'],
    setupLineDezi:
      'THREE HUNDRED EPISODES! FOUR FULL GENERATIONS! Eight verified families, loyal husbands, and torchbearers Cayla and Miles standing tall under Centennial Stage 300! Hold on—don’t look at my eyes, I’m a July Cancer, I TOLD y’all I’ll tear up, sign the legacy charter, and STILL roast everybody’s shoes from Season One in the same breath!',
    realityCheckLetta:
      'Don’t start crying on my good blazer yet, LA. Pause and look at this room. Tonight they unsealed the Brass Vault and locked the permanent 50/50 Legacy Charter—even Season One rivals are sharing appetizers without flipping a single table. That right there is growth.',
    reenactmentDezi:
      'DON’T LET THE CHAMPAGNE FOOL YOU! Think about the chaos it took to reach Stage 300! Six-thousand-dollar Marshalls pillows! Beeping Key Fob M-09! Forty-mile-an-hour yacht wigs! Bolt cutters! Off-key husbands! We survived TWENTY-FIVE SEASONS of pure five-alarm television!',
    toughLoveLetta:
      'Let me tell you somethin’ from the heart—no sugarcoating, just truth. From Generation One’s grit to Generation Four sealing Parcel 404 forever, nobody handed this family a single brick. Every era fought for it, earned it, and kept their dignity.',
    twistDezi:
      'And look at the four of us under the BADDIES TO BOARDROOMS neon! Ty and Mary moved your souls from Compton to Costa Mesa—and me and Letta brought LA chaos and Sacramento truth straight to the finish line!',
    closerLetta:
      'Stand up and give yourselves a standing ovation for twenty-five seasons and three hundred unforgettable episodes! Goodnight Mansion—the Legacy Lives On, and the House STILL Wins!',
    reactionCharId: 'carmen',
    reactionLine: 'From Episode One to Stage Three Hundred—nobody built an empire like ours!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'simone',
    reactionLine2: 'Four eras strong, Brass Vault unsealed, legacy forever locked!',
  },
];

function buildRoutineFromSeed(seed: SeasonSeedConfig): ComedyRoutine {
  const s = seed.seasonNumber;
  const prefix = `comedy_s${String(s).padStart(2, '0')}`;
  return {
    id: `${prefix}_reunion`,
    seasonNumber: s,
    generation: seed.generation,
    title: seed.title,
    subtitle: seed.subtitle,
    backdropId: 'duo_comedy_stage',
    ambienceMood: 'comedy_club',
    referencedCharacterIds: [...seed.roster],
    referencedEventSummaries: [seed.eventFocus],
    callbackTags: [`season_${s}_reunion`, `gen_${seed.generation}`, seed.title],
    hostHandoffLine: `Give it up for Ty and Mary for moving the entire room! Now dry your eyes and fix your faces—because LA’s high-energy storyteller Dezi and Sacramento’s bold deadpan truth-teller Letta are taking over the Season ${s} Reunion stage right now!`,
    duoIntroLine: `Let me tell you somethin’ right now, Season ${s}—I ain’t scared of none of y’all in this mansion OR this boardroom! Ty and Mary already healed your souls; now Dezi and I are about to hand out some grown-woman reality checks for free!`,
    beats: [
      {
        id: `${prefix}_b1`,
        speakerId: 'dezi_comedian',
        poseId: 'dezi_rust_jumpsuit',
        coHostPoseId: 'letta_gold_sequin',
        backdropId: 'duo_comedy_stage',
        beatKind: 'setup',
        bitTitle: 'LA Five-Alarm Opening Story',
        lines: [seed.setupLineDezi],
        emotion: 'amused',
        gesture: 'pointing',
        voiceDirection:
          'Fast-talking, animated LA storytelling bursting out at high energy—turning mansion and boardroom drama into a hilarious exaggerated emergency with vocal sound effects and bold oversharing.',
        audienceReaction: 'crowd_laugh',
        audienceCaption: 'Crowd erupts across candlelit tables as Dezi turns Season drama into a hilarious LA emergency',
        roastedCharacterIds: [seed.roster[0], seed.roster[1]],
        jokeTag: `${prefix}_setup`,
      },
      {
        id: `${prefix}_b2`,
        speakerId: 'letta_comedian',
        poseId: 'letta_burgundy_point',
        coHostPoseId: 'dezi_rust_jumpsuit',
        backdropId: 'duo_comedy_stage',
        beatKind: 'interruption',
        bitTitle: 'Sacramento Deadpan Reality Check',
        lines: [seed.realityCheckLetta],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection:
          'Smooth, commanding Sacramento voice with iconic rhythmic pauses and heavy side-eye attitude—zero sugarcoating, tough-love authority dropping a brutal deadpan truth bomb.',
        audienceReaction: 'uproar',
        audienceCaption: 'Audience howls as Letta silences the room with an ice-cold Sacramento reality check',
        roastedCharacterIds: [seed.roster[1], seed.roster[2]],
        jokeTag: `${prefix}_interrupt`,
      },
      {
        id: `${prefix}_b3`,
        speakerId: 'dezi_comedian',
        poseId: 'dezi_blue_dress_roast',
        coHostPoseId: 'letta_beige_blazer',
        backdropId: 'duo_comedy_stage',
        beatKind: 'reenactment',
        bitTitle: 'Two-Sided Chaos & July Cancer Reenactment',
        lines: [seed.reenactmentDezi],
        emotion: 'laughing',
        gesture: 'hands_on_hips',
        voiceDirection:
          'Frantic, hilarious LA physical reenactment acting out both sides of the argument with loud sound effects, fearless oversharing, and self-roasting her petty July Cancer mood swings.',
        audienceReaction: 'ohhh_roast',
        audienceCaption: 'Crowd roars as Dezi acts out both sides with wild sound effects and July Cancer chaos',
        roastedCharacterIds: [seed.roster[2]],
        jokeTag: `${prefix}_bicker`,
      },
      {
        id: `${prefix}_b4`,
        speakerId: 'letta_comedian',
        poseId: 'letta_beige_blazer',
        coHostPoseId: 'dezi_olive_casual',
        backdropId: 'duo_comedy_stage',
        beatKind: 'banter_dispute',
        bitTitle: 'Tough-Love Grounding & Side-Eye Roast',
        lines: [seed.toughLoveLetta],
        emotion: 'suspicious',
        gesture: 'hair_flip',
        voiceDirection:
          'Cool, unapologetic Sacramento tough-love authority—grounding Dezi’s frantic energy while treating messy housemates and shady investors like hard-headed kids.',
        audienceReaction: 'uproar',
        audienceCaption: 'Audience bangs on tables as Letta grounds Dezi’s panic with savage grown-woman wit',
        roastedCharacterIds: [seed.roster[0], seed.roster[3]],
        jokeTag: `${prefix}_reenactment`,
      },
      {
        id: `${prefix}_b5`,
        speakerId: 'dezi_comedian',
        poseId: 'dezi_olive_casual',
        coHostPoseId: 'letta_emerald_mic',
        backdropId: 'solo_spotlight_stage',
        beatKind: 'callback',
        bitTitle: 'Center Mic Wild LA Twist',
        lines: [seed.twistDezi],
        emotion: 'laughing',
        gesture: 'leaning_in',
        voiceDirection:
          'High-speed center-spotlight LA storytelling building frantic suspense before snapping into a wild, unexpected punchline that blindsides the room.',
        audienceReaction: 'ohhh_roast',
        audienceCaption: 'Spotlight tightens as Dezi blindsides the entire club with an explosive left-field punchline',
        roastedCharacterIds: [seed.roster[1], seed.roster[3]],
        jokeTag: `${prefix}_callback`,
      },
      {
        id: `${prefix}_b6`,
        speakerId: 'letta_comedian',
        poseId: 'letta_emerald_mic',
        coHostPoseId: 'dezi_white_crop',
        backdropId: 'duo_comedy_stage',
        beatKind: 'unexpected_twist',
        bitTitle: 'Iconic Sacramento Knockout Closer',
        lines: [seed.closerLetta],
        emotion: 'confident',
        gesture: 'clapping_back',
        voiceDirection:
          'Smooth, commanding Sacramento closer—slow rhythmic pause, fearless grown-woman authority, and a deadpan knockout truth bomb that brings the crowd to its feet.',
        audienceReaction: 'standing_ovation',
        audienceCaption: 'Full comedy club standing ovation under the neon BADDIES TO BOARDROOMS sign',
        roastedCharacterIds: [...seed.roster],
        jokeTag: `${prefix}_closer`,
      },
    ],
    reactionShots: [
      {
        characterId: seed.reactionCharId,
        emotion: seed.reactionEmotion,
        reactionLine: seed.reactionLine,
        triggerAfterBeatIndex: 1,
      },
      {
        characterId: seed.reactionCharId2,
        emotion: 'amused',
        reactionLine: seed.reactionLine2,
        triggerAfterBeatIndex: 4,
      },
    ],
    closingTagLine: `Make some noise one more time for Ty, Mary, LA’s own Dezi, and Sacramento’s own Letta! Stay right here as the Season ${s} Reunion closes out!`,
    continuityNote: `Season ${s} Canon Verified: ${seed.eventFocus}`,
  };
}

export const REUNION_COMEDY_ROUTINES: ComedyRoutine[] = SEASON_COMEDY_SEEDS.map(
  buildRoutineFromSeed
);
