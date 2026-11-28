import {
  ComedianId,
  ComedianPoseId,
  ComedianProfileSpec,
  ComedyBackdropId,
  ComedyRoutine,
} from '../types/comedy';
import { EmotionState, GenerationId } from '../types/game';
import { ILLUSTRATED_2D_SPRITES } from './illustratedCharacterSprites';
import imgComedyStageDuoB2B from '../assets/images/comedy_stage_duo_b2b_1795614897830.webp';
import imgComedyStageSoloB2B from '../assets/images/comedy_stage_solo_b2b_1795614899600.webp';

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
 * Official Profiles & Uploaded Multi-Pose Libraries for Dezi (#1 · L.A.) & Letta (#2 · Sac-Town)
 */
export const COMEDIAN_PROFILES: Record<ComedianId, ComedianProfileSpec> = {
  dezi_comedian: {
    id: 'dezi_comedian',
    name: 'Dezi',
    moniker: 'Official Comedian #1 · July Cancer · L.A. Baby',
    archetypeLabel: 'South Central L.A. Petty Receipt Queen',
    birthday: 'July',
    zodiac: 'Cancer',
    hometown: 'Los Angeles, CA',
    regionTag: 'South Central · SoCal',
    voiceProfileId: 'voice_comedian_dezi_f',
    comedyStyle:
      'Observational South Central L.A. culture roasts—fake BBLs, leased luxury whips, clout-chasers, astrology excuses, and messy mansion hookups—flipping from fake-sweet sympathy to ruthless cackling roasts in two seconds flat.',
    personalitySummary:
      'Born in July and raised in Los Angeles, CA, Dezi brings pure South Central L.A. energy and classic Cancer emotional-petty chaos. She smiles softly like she’s about to defend you, pulls a receipt from two seasons ago, and takes every tiny shade personally in the funniest way.',
    dynamicWithPartner:
      'Clashes with Sacramento’s Letta in an ongoing NorCal vs. SoCal rivalry—clowning Letta every time she says "hella" before teaming up to tag-team roast the entire reunion couch.',
    fashionIdentity:
      'Sleek straight jet-black hair with baby hairs paired with light-wash sleeveless denim vests over red crop tees, red skinny jeans, white-and-red Jordan sneakers & black-and-crimson sequin stage corsets.',
    signatureCatchphrases: [
      'Aw, bless her little heart... now pull up that receipt from two seasons ago!',
      'Deadass, bro? You leased that G-Wagon for four hours and still parked in guest overflow!',
      'Don’t blame Mercury in retrograde, sweetheart—you’re just messy!',
    ],
    poses: [
      {
        id: 'dezi_rust_jumpsuit',
        comedianId: 'dezi_comedian',
        label: 'Signature Denim & Red',
        outfitDescription: 'Light-wash sleeveless denim vest over red crop tee, red skinny jeans & white-and-red Jordan sneakers.',
        stageEnergyTag: 'L.A. Mainstage Opener & Roast Control',
        imageUrl: ILLUSTRATED_2D_SPRITES.dezi_comedian,
        rigId: 'dezi_comedian',
      },
      {
        id: 'dezi_blue_dress_roast',
        comedianId: 'dezi_comedian',
        label: 'Denim Roast Gesture',
        outfitDescription: 'Light-wash denim vest, red crop tee, distressed red skinny jeans & white-and-red Jordans in expressive roast gesture.',
        stageEnergyTag: 'Cancer Petty Receipt Punchline',
        imageUrl: ILLUSTRATED_2D_SPRITES.dezi_comedian,
        rigId: 'dezi_comedian',
      },
      {
        id: 'dezi_olive_casual',
        comedianId: 'dezi_comedian',
        label: 'Sequin Corset & Headset',
        outfitDescription: 'Black-and-crimson sequin corset, tailored black trousers with gold zip, stilettos & stage headset mic.',
        stageEnergyTag: 'Headliner Mic & Callback Control',
        imageUrl: ILLUSTRATED_2D_SPRITES.dezi_comedian,
        rigId: 'dezi_comedian',
      },
      {
        id: 'dezi_white_crop',
        comedianId: 'dezi_comedian',
        label: 'Red Jeans Street Lounge',
        outfitDescription: 'Light-wash sleeveless denim vest over red crop tee, red skinny jeans & white-and-red Jordan sneakers.',
        stageEnergyTag: 'SoCal Crowd Work & Banter',
        imageUrl: ILLUSTRATED_2D_SPRITES.dezi_comedian,
        rigId: 'dezi_comedian',
      },
    ],
  },
  letta_comedian: {
    id: 'letta_comedian',
    name: 'Letta',
    moniker: 'Official Comedian #2 · April Aries/Taurus · Sac-Town',
    archetypeLabel: 'Sacramento NorCal Raw Roast Menace',
    birthday: 'April',
    zodiac: 'Aries / Taurus',
    hometown: 'Sacramento, CA',
    regionTag: 'Sac-Town · NorCal',
    voiceProfileId: 'voice_comedian_letta_f',
    comedyStyle:
      'Raw, unfiltered Sacramento street-smart humor—high-energy physical storytelling, calling out fake clout, roasting lifting lacefronts and cheap fits, broke dudes pretending to ball, and contrasting real 916 grit against fake bougie TV behavior.',
    personalitySummary:
      'Born in April with fearless Aries-Taurus energy and raised in Sacramento, CA, Letta does not sugarcoat a single syllable. She naturally drops "hella," "on mama’s," and "quit playing" while firing off brutally honest roasts that have the whole room howling.',
    dynamicWithPartner:
      'Goes toe-to-toe with L.A. native Dezi—clowning SoCal fake bougie habits and leased whips before interrupting mid-setup to act out the cast’s messiest moments live.',
    fashionIdentity:
      'Long wavy jet-black hair with side part, hoop earrings & upper-chest floral tattoo paired with black crop tanks, distressed black skinny jeans, purple high-top sneakers, purple sequin blazers & emerald satin gowns.',
    signatureCatchphrases: [
      'On mama’s, quit playing with me right now!',
      'Y’all acting hella bougie for people who split an Uber to the audition!',
      'Wait, Dezi—let me act out how her lacefront slid back during that fight!',
    ],
    poses: [
      {
        id: 'letta_gold_sequin',
        comedianId: 'letta_comedian',
        label: 'Signature Ripped Denim',
        outfitDescription: 'Black crop tank top, silver-buckle belt, distressed black skinny jeans & black-and-purple high-top sneakers.',
        stageEnergyTag: 'Sac-Town Street Spotlight Look',
        imageUrl: ILLUSTRATED_2D_SPRITES.letta_comedian,
        rigId: 'letta_comedian',
      },
      {
        id: 'letta_burgundy_point',
        comedianId: 'letta_comedian',
        label: 'Purple Sequin Headliner',
        outfitDescription: 'Sparkling purple sequin blazer over black corset & tailored black trousers holding vintage gold mic.',
        stageEnergyTag: 'Rapid-Fire Roast & Mic Stealer',
        imageUrl: ILLUSTRATED_2D_SPRITES.letta_comedian,
        rigId: 'letta_comedian',
      },
      {
        id: 'letta_emerald_mic',
        comedianId: 'letta_comedian',
        label: 'Emerald Satin Callout',
        outfitDescription: 'Off-shoulder emerald satin high-slit gown with layered gold jewelry, strappy heels & expressive storytelling hand.',
        stageEnergyTag: 'Direct Couch Callout & Closer',
        imageUrl: ILLUSTRATED_2D_SPRITES.letta_comedian,
        rigId: 'letta_comedian',
      },
      {
        id: 'letta_beige_blazer',
        comedianId: 'letta_comedian',
        label: 'Purple Sequin Encore',
        outfitDescription: 'Sparkling purple sequin blazer over black corset & tailored trousers holding vintage gold mic.',
        stageEnergyTag: 'High-Energy Physical Reenactment',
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
  interruptionLetta: string;
  bickerDezi: string;
  reenactmentLetta: string;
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
    title: 'Fake Bougie Pillows & Blackout Lacefronts',
    subtitle: 'Season 1 Reunion Roast · NorCal vs. SoCal',
    eventFocus: 'Padded decor invoices, midnight blackout sabotage & Arthur Holloway’s 1995 Founders Covenant',
    roster: ['carmen', 'jayda', 'nyx', 'monique'],
    setupLineDezi:
      'Aw, Season One... bless y’all’s little hearts! Eight women pulled up in rented G-Wagons acting like Beverly Hills billionaires—till Carmen checked the decor invoice and saw somebody billed six grand for two throw pillows from Marshalls!',
    interruptionLetta:
      'Quit playing, Dezi! On mama’s, don’t skip the blackout night! The lights cut off for three seconds and half the mansion screamed like ghosts—while Carmen clicked a flashlight straight onto a receipt like an IRS vampire!',
    bickerDezi:
      'Bro, first of all, stop saying hella loud stuff over my punchline! I’m a July Cancer, I take interruptions personal—and Jayda STILL looks guilty about who flipped that hallway breaker!',
    reenactmentLetta:
      'Oh, you mad? Sit down, L.A.! Let me act out morning coffee! Grown women in forty-inch bundles arguing over toaster crumbs—wig glue lifting, lashes sideways, yelling like we at a Sacramento swap meet!',
    twistDezi:
      'No, deadass—y’all spent ten episodes blaming each other’s zodiac signs, then Tyshea and Arthur Holloway dropped a 1995 Founders Covenant older than half the BBLs in this audience!',
    closerLetta:
      'Moral of Season One, on mama’s: read the stipend before you unpack your cheap lashes—because in this mansion, the house stays petty and the receipts stay hella loud!',
    reactionCharId: 'jayda',
    reactionLine: 'Hold on! Those pillows WERE suspicious day one, and leave my edges out of it!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'carmen',
    reactionLine2: 'Somebody had to read the invoice while y’all were posing by the rented valet!',
  },
  {
    seasonNumber: 2,
    generation: 1,
    title: 'Brickell Poachers & The Missing Key Fob',
    subtitle: 'Season 2 Reunion Roast · NorCal vs. SoCal',
    eventFocus: 'Brickell Prime 20% bounty ripped up, Keisha’s North Broad gym & missing Key Fob #M-09',
    roster: ['brielle', 'keisha', 'monique', 'skylar'],
    setupLineDezi:
      'Oh, I love Season Two... it felt just like South Central on a Friday! Brickell Prime rolled up waving a fake twenty-percent check like a broke club promoter—and Brielle ripped that contract in half before he could even finish lying!',
    interruptionLetta:
      'On mama’s, Brielle shredded paper like a human woodchipper! And Keisha? She was hella ready to bench-press that whole foreclosure agent right off North Broad Street in full glam!',
    bickerDezi:
      'Wait, bro—you just blew right past Key Fob M-09! How did ONE little piece of plastic turn a rooftop dinner into a whole L.A. parking-lot brawl with champagne flying over Tyshea’s silk?',
    reenactmentLetta:
      'Quit playing! Look at Skylar flinging bubbly like she ain’t got a dry-cleaning bill! Everybody clutched their fake designer purses yelling "it wasn’t me"—girl, your clutch is beeping at the gate right now!',
    twistDezi:
      'Aw, and the sweetest part? A 2005 West End deed was sitting under their noses the whole time! Y’all fought ten episodes over valet parking while sitting on generational real estate—deadass hilarious!',
    closerLetta:
      'Listen, if Brielle asks to check your purse tonight, don’t act bougie—hand over key fob M-09 before she checks your credit score next!',
    reactionCharId: 'brielle',
    reactionLine: 'Twenty percent wasn’t buying me in Miami and it sure ain’t buying me now!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'keisha',
    reactionLine2: 'Say that again! Nobody touching North Broad while these shoulders work!',
  },
  {
    seasonNumber: 3,
    generation: 1,
    title: 'Burner Phones, Broke Flexes & Club Onyx',
    subtitle: 'Season 3 Reunion Roast · NorCal vs. SoCal',
    eventFocus: 'Cayman Venture Syndicate seven-figure bribes, Club Onyx walkouts & burner account leaks',
    roster: ['amara', 'saige', 'malik', 'carmen'],
    setupLineDezi:
      'Season Three had me cackling! Everybody screamed "sisterhood forever"—until the Cayman Venture Syndicate parked one rented yacht at the dock and suddenly half the couch started whispering "well, my Venus IS in Taurus..."',
    interruptionLetta:
      'Ayy, quit playing with the astrology excuses! On mama’s, those girls were hella quick to forget loyalty! One whiff of seven figures and they traded sisterhood faster than a broke dude switching banks on rent day!',
    bickerDezi:
      'Hold up, Sac-Town—don’t forget the burner phones! Every castmate swore "I don’t even check the blogs," yet everybody’s secrets hit the timeline three seconds after cocktails. I kept screenshots from two seasons ago, don’t play with me!',
    reenactmentLetta:
      'Wait, Dezi, let me do Malik stepping up to Carmen in the foyer! Chest puffed hella wide, Chicago glare locked in, talking about captain energy while security started stretching their knees in the corner!',
    twistDezi:
      'And Club Onyx?! Calling a dramatic reality-TV walkout just to loop right back into escrow forty minutes later—sweetheart, that wasn’t a walkout, that was a brisk Melrose cardio lap!',
    closerLetta:
      'Big shoutout to Nylah NyNy, Saige, and Carmen for holding the Co-Op down—while them fake Cayman ballers are still sitting on hold trying to refund the yacht deposit!',
    reactionCharId: 'amara',
    reactionLine: 'My escrow math beats a burner phone AND a rented yacht every time!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'saige',
    reactionLine2: 'And half them yacht boys couldn’t even cover valet!',
  },
  {
    seasonNumber: 4,
    generation: 1,
    title: 'Cloud Sync Receipts & Glam-Room Lies',
    subtitle: 'Season 4 Reunion Roast · NorCal vs. SoCal',
    eventFocus: 'Roxy’s return, unedited cloud drives, glam-room metadata & hidden 2019 letters',
    roster: ['roxy', 'nyx', 'monique', 'jayda'],
    setupLineDezi:
      'Aw, Season Four was made for a July Cancer like me—because Roxy walked back in with receipts from 2019! Sweetheart, tapping Delete on your cracked iPhone does NOT erase it from Roxy’s cloud drive!',
    interruptionLetta:
      'On mama’s, when Roxy hit them front doors, the air left three confessionals at once! Ladies went from acting hella tough to sweating straight through their setting spray!',
    bickerDezi:
      'Deadass, bro! And that glam-room metadata? Somebody sat there fixing her lip liner swearing she was upstairs praying—while her Wi-Fi login uploaded three messy voice notes in real time!',
    reenactmentLetta:
      'Quit playing, let me act her out! Holding an edge brush in one hand, lying on her whole bloodline with the other, while Nyx projected the timestamp onto a seventy-inch flat screen!',
    twistDezi:
      'You know what killed me? Everybody cried "betrayal" like it was a soap opera—then Roxy hit play and half the beef was really just y’all cussing over who left a flat iron plugged in!',
    closerLetta:
      'Sac-Town public service announcement: turn off iCloud backup before you cap in the glam suite—because Season Four dragged EVERY messy draft onto this reunion stage!',
    reactionCharId: 'roxy',
    reactionLine: 'I told y’all—nothing stays deleted when I hold the hard drive!',
    reactionEmotion: 'amused',
    reactionCharId2: 'nyx',
    reactionLine2: 'Metadata doesn’t cap, baby. People do!',
  },
  {
    seasonNumber: 5,
    generation: 1,
    title: 'The 1996 Satin Jacket & Family Tree Chaos',
    subtitle: 'Season 5 Reunion Roast · NorCal vs. SoCal',
    eventFocus: '1996 satin jacket outside the Annex Lot, Aunt Denise & Uncle Darnell, Detroit warehouse audits',
    roster: ['nyx', 'keisha', 'carmen', 'saige'],
    setupLineDezi:
      'Season Five looked like regular mansion mess—till Nyx spotted one 1996 satin jacket outside the Annex Lot and cracked open twenty years of family secrets! Suddenly everybody’s auntie had a story!',
    interruptionLetta:
      'Hella fast, Dezi! We went from throwing drinks at brunch to Aunt Denise, Uncle Darnell, and a whole ancestry chart before anybody finished their mimosas!',
    bickerDezi:
      'And bro, don’t skip the Detroit warehouse audit! Half this cast thinks manual labor is carrying a Chanel tote from valet to VIP—now they’re counting pallets in freezing hallways in six-inch heels!',
    reenactmentLetta:
      'On mama’s, I cried laughing! Holding an injunction notice in one hand and a seven-dollar iced matcha in the other—looking hella confused, mascara running, ankles wobbling like baby giraffes!',
    twistDezi:
      'Aw, bless their hearts... turns out two founding deeds sat under ONE mansion roof the whole time! Y’all boxed for five seasons basically arguing over your own mama’s driveway!',
    closerLetta:
      'Check the lining of your thrift jackets tonight, ladies—around here, the dry cleaner might hand you the deed to the whole West Wing!',
    reactionCharId: 'nyx',
    reactionLine: 'Keep laughing, that satin jacket saved the Annex Lot deed!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'carmen',
    reactionLine2: 'Two deeds, one roof—and my signature still sits at the top!',
  },
  {
    seasonNumber: 6,
    generation: 1,
    title: 'Declined Cards & Yacht Wig Emergencies',
    subtitle: 'Season 6 Reunion Roast · NorCal vs. SoCal',
    eventFocus: 'Atlantic Commercial Mezzanine five-state freeze, padlocked murals & open yacht negotiations',
    roster: ['amara', 'brielle', 'jayda', 'monique'],
    setupLineDezi:
      'Season Six exposed EVERY fake baller in one night! Atlantic Commercial Mezzanine froze accounts across five states—and deadass, watching bougie folks hear "card declined" at bottle service is my favorite L.A. sport!',
    interruptionLetta:
      'Quit playing! On mama’s, dudes were tapping their metal cards six times whispering "my bank must be tripping"—bro, your bank ain’t tripping, you hella broke!',
    bickerDezi:
      'Stop roasting the promoters for two seconds, Letta—talk about the padlocked murals! That’s what finally got the ladies off the velvet sofa and out onto open international waters!',
    reenactmentLetta:
      'Oh, those yachts?! Half the house looked like rich moguls, and the other half was gripping their frontal wigs with both hands praying one ocean gust didn’t send thirty inches of Peruvian hair to the dolphins!',
    twistDezi:
      'No, because I have to give them flowers—for two seconds anyway! Under max pressure, they flipped five frozen states into debt-free cash without begging one shady L.A. investor!',
    closerLetta:
      'Next time Mezzanine tries freezing these women’s money, somebody warn them—they’ll just pull up on a boat, secure the bag, and leave your banker hella salty!',
    reactionCharId: 'jayda',
    reactionLine: 'It was forty-mile-an-hour wind on that deck, my edges fought for their life!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'amara',
    reactionLine2: 'Debt-free liquidity, baby! Tell Mezzanine to freeze somebody else!',
  },
  {
    seasonNumber: 7,
    generation: 1,
    title: 'The $1.84M Tax Bill & Gen One Clout Check',
    subtitle: 'Season 7 Reunion Roast · Gen 1 Finale',
    eventFocus: 'Sudden $1.84M 1995 Founding Tax Assessment, Founding Charter & torch pass to Gen 2',
    roster: ['carmen', 'jayda', 'roxy', 'monique'],
    setupLineDezi:
      'Seven seasons of Generation One came down to one $1.84 million Founding Tax bill landing dead center on the foyer rug—bigger than every fake BBL payment plan on Melrose combined!',
    interruptionLetta:
      'On mama’s, Carmen stared at that envelope for twelve straight seconds doing hood math—calculating whose Birkin bags she could pawn first to cover the deposit!',
    bickerDezi:
      'Aw, give them a break, Sac-Town! They paused seven years of petty fighting to sign an ironclad Founding Charter... right after one last screaming match so nobody thought they went soft!',
    reenactmentLetta:
      'Quit playing! You KNOW Tyshea and Roxy couldn’t hand Generation Two the keys without checking their shoes at the door like strict aunties—talking about "don’t scuff my marble with them cheap heels!"',
    twistDezi:
      'Deadass, though? Seven seasons, zero quitters, nearly two million cleared clean—and look how light Carmen’s shoulders are now that the tax man ain’t knocking on her front door!',
    closerLetta:
      'Stand up for Generation One! They built the house, paid the Crown Tax, and left Generation Two hella big shoes and zero excuses!',
    reactionCharId: 'carmen',
    reactionLine: 'Zero excuses! We cleared that $1.84 million bill and never blinked!',
    reactionEmotion: 'confident',
    reactionCharId2: 'monique',
    reactionLine2: 'Gen Two better keep these marble floors shining!',
  },
  {
    seasonNumber: 8,
    generation: 2,
    title: 'Four Minutes to Chaos & Double-Booked Ego',
    subtitle: 'Season 8 Reunion Roast · Generation Two',
    eventFocus: 'Lexi, Tiana, Valentina, Diamond & Khalil taking over, unsigned leases & four-minute chaos',
    roster: ['lexi', 'tiana', 'valentina', 'diamond'],
    setupLineDezi:
      'Generation Two grabbed the mansion keys in Season Eight and broke the franchise speed record! Four minutes—deadass FOUR MINUTES—before double-booked suites and VIP leaks blew the chandelier sideways!',
    interruptionLetta:
      'Four minutes?! On mama’s, Diamond didn’t even unzip her Fashion Nova—oops, I mean designer—garment bag before Valentina said two queens can’t share one bathroom mirror!',
    bickerDezi:
      'Hey! Don’t disrespect the glam! And leave Khalil out of it—wait, actually roast Khalil too! He rolled in with a Harlem styling rack promising peace, and HIS velvet hanger started three fights before dinner!',
    reenactmentLetta:
      'Quit playing! Tiana and Lexi reading unsigned leases with reading glasses while somebody else already claimed the master balcony! Girl, you claiming square footage and your name ain’t even on the mailbox!',
    twistDezi:
      'You know what? As an L.A. baby, I respect the audacity! Gen Two showed up loud, camera-ready, and zero scared of the Season One ghosts still haunting that staircase!',
    closerLetta:
      'Four minutes from peace to full-blown chaos—somebody give Season Eight a medal just for making security earn hella overtime!',
    reactionCharId: 'diamond',
    reactionLine: 'Excuse me—the master balcony had the best lighting for my angles!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'lexi',
    reactionLine2: 'Read the lease before you unpack your lashes, Diamond!',
  },
  {
    seasonNumber: 9,
    generation: 2,
    title: 'Twelve Trunks & Fake Hacked Passwords',
    subtitle: 'Season 9 Reunion Roast · Generation Two',
    eventFocus: 'Khalil’s twelve tailored trunks, missing logins, forged Brickell signatures & Trey’s yacht clash',
    roster: ['khalil', 'trey', 'valentina', 'tiana'],
    setupLineDezi:
      'Season Nine turned into Law and Order: Petty Unit! Twelve tailored trunks rolled into the penthouse—and right behind them came missing logins and a forged Brickell signature nobody wanted to claim!',
    interruptionLetta:
      'On mama’s, everybody always screams "I got hacked!" when the receipts drop! Nobody gets hacked twelve times on the same house Wi-Fi, quit playing with me!',
    bickerDezi:
      'Aw, poor Trey though... my boy walked onto that deep-water yacht trying to make hits and ended up playing referee between three forged pages and two women hollering over the ocean breeze!',
    reenactmentLetta:
      'Let me do Valentina and Tiana pointing fingers! "Wasn’t my pen! Check his blazer pocket! Pull up the router history!" Looking hella stressed over a password that was probably Mansion123!',
    twistDezi:
      'Then right before Twelve Arenas, forensic receipts dropped—and half the VIP table sank so deep into the leather couch they found loose change from Season Four!',
    closerLetta:
      'Sac-Town life tip for Season Nine: turn on two-factor login and stop signing shady contracts in the dark—on mama’s, it’ll save your whole friendship!',
    reactionCharId: 'khalil',
    reactionLine: 'All twelve trunks arrived steamed and flawless—that’s my only statement!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'trey',
    reactionLine2: 'Next season I’m deadbolting the yacht doors myself!',
  },
  {
    seasonNumber: 10,
    generation: 2,
    title: 'Couch Wiretaps & Compton-to-Brooklyn Heat',
    subtitle: 'Season 10 Reunion Roast · Generation Two',
    eventFocus: 'Trey & Malik studio clash, velvet wiretaps & zoning board ambushes',
    roster: ['trey', 'malik', 'diamond', 'lexi'],
    setupLineDezi:
      'Now Season Ten spoke my language—Compton beats colliding with Brooklyn grit! Before Trey and Malik could even drop one chorus, the house got hit with zoning ambushes AND wiretaps sewn inside the VIP sofa!',
    interruptionLetta:
      'Who puts a bug inside a velvet cushion?! On mama’s, half these castmates were whispering messy hookup secrets straight into upholstery foam like it was a confessional priest!',
    bickerDezi:
      'Deadass, bro! At least Malik and Trey stopped flexing egos long enough to clock that somebody outside the booth was trying to pocket their studio equity!',
    reenactmentLetta:
      'Wait, let me act out the studio nights! Trey drops one heavy 808—boom!—and two seconds later some suit bangs on the door waving a zoning ticket like a Sacramento parking cop!',
    twistDezi:
      'Funniest twist of the whole season? The zoning inspectors pulled up ready to kill the noise—and walked out nodding their heads humming Trey’s unreleased hook!',
    closerLetta:
      'Dezi calls it wiretap drama, I call it hella free promotion! Season Ten proved beats and mansion mess always share the same studio lease!',
    reactionCharId: 'malik',
    reactionLine: 'That beat knocked so hard even the zoning board asked for the link!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'trey',
    reactionLine2: 'Tell ’em, Malik! Compton and Brooklyn run the soundstage!',
  },
  {
    seasonNumber: 11,
    generation: 2,
    title: 'Pallet Jacks in the Glam Suite',
    subtitle: 'Season 11 Reunion Roast · Generation Two',
    eventFocus: 'Darius wheeling freight trunks into luxury glam suites, warehouse lockouts & Tokyo graduation',
    roster: ['darius', 'tiana', 'valentina', 'khalil'],
    setupLineDezi:
      'Season Eleven gave us peak Bed-Stuy hustle colliding with L.A. bougie glam! Darius literally wheeled industrial freight trunks straight past silk gowns right into the glam suite!',
    interruptionLetta:
      'On mama’s, I screamed! Girls were blowing on lash glue while Darius yelled "watch your ankles, wide load!" next to cashmere curtains! Real gritty NorCal energy—I loved it!',
    bickerDezi:
      'Okay, Sac-Town, laugh at the forklift—but those freight trunks paid the bills when bootleg mall raids and shady factoring traps tried padlocking the warehouse!',
    reenactmentLetta:
      'True, true! Watching Diamond dodge pallet jacks in six-inch platforms while Tiana zipped up Tokyo luggage? Quit playing, put these women in the Olympics!',
    twistDezi:
      'And Darius didn’t crack one drop of sweat! Even in the middle of a global graduation showdown, that man still scanned every single barcode twice like a true boss!',
    closerLetta:
      'Shoutout Darius! Only dude in Badgirls history who pulls off tailored couture AND wholesale shipping labels without capping once!',
    reactionCharId: 'darius',
    reactionLine: 'Freight moves on time or nobody gets caviar! Simple math!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'tiana',
    reactionLine2: 'Just give me two feet of runway next time for my Tokyo bags, Darius!',
  },
  {
    seasonNumber: 12,
    generation: 2,
    title: 'Pop-Up Uncles at the Waffle Maker',
    subtitle: 'Season 12 Reunion Roast · Generation Two',
    eventFocus: 'Estranged uncles & opportunistic cousins crashing breakfast with buyout mirages & probate claims',
    roster: ['valentina', 'diamond', 'lexi', 'khalil'],
    setupLineDezi:
      'Season Twelve taught every woman in L.A. and beyond one sacred truth: the minute your name hits a headline, broke relatives you haven’t seen since seventh grade spawn right next to the waffle maker!',
    interruptionLetta:
      'On mama’s, estranged uncles knocking on marble doors at eight in the morning holding fake probate folders?! Unc, quit playing—the bacon ain’t even done and you asking for percentages!',
    bickerDezi:
      'No, the fake cousins were worse! Claiming "we used to play in the yard together" while pitching shady buyout mirages nobody asked for! As a Cancer, I remember who didn’t show up to my birthday in 2016!',
    reenactmentLetta:
      'Let me do Lexi and Valentina staring those pop-up relatives down! Zero yelling, just hella cold silence while security checked IDs and walked them straight past the buffet!',
    twistDezi:
      'And right when those scammers thought they had leverage, 305 swept back from overseas and drowned that whole bluff faster than an L.A. rainstorm floods the 110!',
    closerLetta:
      'Public warning from Sac-Town: if you weren’t in the Season Eight group chat, don’t pop up at Season Twelve brunch asking for equity!',
    reactionCharId: 'valentina',
    reactionLine: 'Right?! Don’t ruin my espresso with a fake cousin handshake!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'lexi',
    reactionLine2: 'Bring a notarized seal before you sit at my breakfast table!',
  },
  {
    seasonNumber: 13,
    generation: 2,
    title: 'Prada, Subpoenas & Dimmed Ring Lights',
    subtitle: 'Season 13 Reunion Roast · Generation Two',
    eventFocus: 'Counselor Lexi Cross confronting ring-light clout, leaked scout lists & federal heat',
    roster: ['lexi', 'diamond', 'malik', 'darius'],
    setupLineDezi:
      'Stand up for Counselor Lexi Cross! She stepped back into Season Thirteen rocking Prada AND real courtroom credentials—and every fake L.A. ring-light influencer immediately dimmed their brightness to zero!',
    interruptionLetta:
      'On mama’s! Watching clout chasers try spinning leaked scout lists in front of an actual lawyer? Girl, that’s like bringing a plastic fork to a Sacramento barbecue!',
    bickerDezi:
      'Hold on—those penthouse investor traps almost got two rookies singing like birds until Lexi slid one crisp subpoena across the cocktail table with a sweet smile!',
    reenactmentLetta:
      'Let me do the influencer face! Talking hella spicy into a selfie ring light—then they hear "federal gavel" and suddenly everybody got an emergency root canal!',
    twistDezi:
      'Deadass, sweetheart, no beauty filter on earth can smooth out federal heat—I don’t care how good your beach-club lighting looks!',
    closerLetta:
      'Bow down to Counselor Cross! Brains, sharp heels, and real receipts stomp fake viral clout every single day of the week!',
    reactionCharId: 'lexi',
    reactionLine: 'Substance over ring lights, ladies! Objections are free at the door!',
    reactionEmotion: 'amused',
    reactionCharId2: 'diamond',
    reactionLine2: 'Okay, she won the case—just stop roasting my ring light glow!',
  },
  {
    seasonNumber: 14,
    generation: 2,
    title: 'Black Envelopes & The Clause 15-C Lock',
    subtitle: 'Season 14 Reunion Roast · Gen 2 Finale',
    eventFocus: 'Poison envelopes exposing 8 years of ghost receipts, Carmen & Saige meeting Gen 2 to seal Clause 15-C',
    roster: ['darius', 'malik', 'khalil', 'lexi'],
    setupLineDezi:
      'Season Fourteen closed Generation Two in matte-black poison envelopes! Eight years of ghost receipts slapped across the table right in front of Darius, Malik, and Khalil—and baby, I lived for every gasp!',
    interruptionLetta:
      'On mama’s, Darius held his breath when Gen One OGs Carmen and Saige walked in! You know it’s hella serious when Carmen keeps her shades on indoors!',
    bickerDezi:
      'Hey, give Gen Two their flowers! Nobody folded, nobody blamed their rising sign—Gen One and Gen Two audited every ghost invoice and locked Clause 15-C down tight!',
    reenactmentLetta:
      'Handing the keys to Generation Three looked hella classy on camera... right after eight straight episodes of side-eyes sharp enough to slice brisket!',
    twistDezi:
      'Eight whole years of loyalty tests, and not one poison envelope cracked the real foundation! That’s how you close an era without begging for clout!',
    closerLetta:
      'Clap it up for Generation Two! Keys handed over clean—though on mama’s, I bet Darius still got two spare keys taped under his freight desk!',
    reactionCharId: 'khalil',
    reactionLine: 'Every key accounted for! And black dossiers match my whole closet!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'lexi',
    reactionLine2: 'Clause 15-C ratified, signed, and delivered to Gen Three!',
  },
  {
    seasonNumber: 15,
    generation: 3,
    title: 'No Beauty Filter on Raw Concrete',
    subtitle: 'Season 15 Reunion Roast · Generation Three',
    eventFocus: 'Zuri Monroe, Chanel, Priya, Zena & Julian clashing over raw documentary truth vs curated clout',
    roster: ['zuri', 'chanel', 'priya', 'zena'],
    setupLineDezi:
      'Generation Three kicked off Season Fifteen behind Zuri Monroe, Chanel, Priya, Zena, and Julian—and learned L.A.’s hardest lesson: real documentary lenses do NOT come with beauty filters!',
    interruptionLetta:
      'On mama’s, Chanel and Priya arguing over Parisian angles while Zuri’s boom mic caught EVERY shady whisper?! That was hella better than any scripted drama!',
    bickerDezi:
      'Speak on Zena though! Zena watched two cliques perform for clout, calmly zoomed that lens in, and aired BOTH sides unedited before anybody touched dessert! True Cancer energy—I love her!',
    reenactmentLetta:
      'Quit playing! My favorite TV moment is when somebody yells "that’s out of context!" on a documentary they literally signed a release form to film!',
    twistDezi:
      'Deadass! They swore cameras exaggerated everything—then watched the raw playback and realized they actually said WORSE when they thought the red light was off!',
    closerLetta:
      'Note to Generation Three from Sac-Town: if Zuri’s camera light is blinking, either keep it real or learn sign language—because the lens ain’t lying!',
    reactionCharId: 'zuri',
    reactionLine: 'I just hold the lens steady! Y’all supply the plots!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'chanel',
    reactionLine2: 'Even under raw concrete lighting, the Chanel heiress glow still hits!',
  },
  {
    seasonNumber: 16,
    generation: 3,
    title: 'Sunburned Billionaires & Parcel 404',
    subtitle: 'Season 16 Reunion Roast · Generation Three',
    eventFocus: 'Priya in Paris, Julian welcoming Zari & Kenya, Hollis Sterling trying to buy Parcel 404',
    roster: ['julian', 'zari', 'kenya', 'zuri'],
    setupLineDezi:
      'Season Sixteen swapped poolside drinks for a seven-figure land war! While Priya conquered Paris, Julian welcomed Zari and Kenya straight into Hollis Sterling’s Parcel 404 buyout ambush!',
    interruptionLetta:
      'Hold on, quit playing! Hollis Sterling strutted onto a Salvador yacht waving fake-tough bluffs like this house didn’t already dog-walk four corporate sharks! Sir, go watch Season Six!',
    bickerDezi:
      'Give Zari and Kenya their respect, Letta! Rookies stepped in day one and didn’t blink at a boardroom bluff OR a sunset side-eye! South Central approves!',
    reenactmentLetta:
      'And Julian pouring cocktails in crisp resort linen while politely tearing a seven-figure offer in half? Hella smooth—didn’t even spill a drop on his loafers!',
    twistDezi:
      'Aw, poor Hollis... tried buying Parcel 404 out from under their heels and flew home with a peeling sunburn and zero signatures!',
    closerLetta:
      'Every season some dude shows up flexing a bigger checkbook, and every season this mansion reminds him Parcel 404 is hella NOT FOR SALE!',
    reactionCharId: 'zari',
    reactionLine: 'Buy Parcel 404? Boy, we didn’t even let him touch the appetizers!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'julian',
    reactionLine2: 'Hospitality means shutting down weak bids with a smile!',
  },
  {
    seasonNumber: 17,
    generation: 3,
    title: 'Bolt Cutters & Crate #AB-SEC2',
    subtitle: 'Season 17 Reunion Roast · Generation Three',
    eventFocus: 'Nasir’s unsealed NJ-14B manifests, Crate #AB-SEC2 & Veronica Sterling’s cartel paperwork',
    roster: ['nasir', 'kenya', 'chanel', 'zena'],
    setupLineDezi:
      'Season Seventeen brought Newark heavyweight Nasir straight to Elm Street—dragging unsealed NJ-14B manifests AND Crate AB-SEC2 right into the daylight! Baby, the villains started sweating through their foundation!',
    interruptionLetta:
      'On mama’s, I never saw smug schemers turn ghostly faster than when Nasir popped those padlocks! Veronica Sterling’s dirty receipts flew out like club confetti!',
    bickerDezi:
      'Deadass, somebody on Stage Four really tried claiming it was just "office stationery"! Sweetheart, Post-it notes don’t require maritime customs clearance and a steel padlock!',
    reenactmentLetta:
      'Meanwhile Chanel and Kenya guarded that vault door like strict TSA agents while Zena read serial numbers over the PA system! Hella petty, hella effective!',
    twistDezi:
      'Best feeling all season? Watching stolen birthrights snap right back into the rightful families’ hands before the credits could even roll!',
    closerLetta:
      'Lesson of Season Seventeen: never slap rusty locks on dirty secrets when Nasir keeps bolt cutters in the trunk!',
    reactionCharId: 'nasir',
    reactionLine: 'Newark reads every manifest line by line—nobody hiding dirt near me!',
    reactionEmotion: 'confident',
    reactionCharId2: 'zena',
    reactionLine2: 'Every single serial number scanned in crystal HD!',
  },
  {
    seasonNumber: 18,
    generation: 3,
    title: 'Paris Receipts & Velvet Gloves Off',
    subtitle: 'Season 18 Reunion Roast · Generation Three',
    eventFocus: 'Priya returning from Paris with regulatory receipts, shredding maritime traps & cutaway lies',
    roster: ['priya', 'zuri', 'zari', 'julian'],
    setupLineDezi:
      'Nobody clears customs quite like Priya! She touched down from Paris in Season Eighteen holding European regulatory receipts—and took the velvet gloves straight off!',
    interruptionLetta:
      'On mama’s, she didn’t even unpack her macarons before torching every maritime extortion plot in sight! Eight cast leaders moved in formation like the Avengers in stilettos!',
    bickerDezi:
      'And don’t skip those shady cutaway lies! Somebody thought cute confessional winks would erase two-faced gossip until Priya read compliance clauses out loud like a bedtime story!',
    reenactmentLetta:
      'That reunion sweep was hella brutal! Folks who spent all summer plotting on beach clubs sat in row one clapping real soft praying nobody called their name!',
    twistDezi:
      'She flew international, didn’t wrinkle one silk sleeve, and swept twelve episodes clean—L.A. girls taking notes!',
    closerLetta:
      'If Priya walks out of any airport holding a leather binder, quit playing—confess before she even grabs her luggage!',
    reactionCharId: 'priya',
    reactionLine: 'Paris taught me patience, but regulatory receipts teach manners!',
    reactionEmotion: 'amused',
    reactionCharId2: 'zari',
    reactionLine2: 'Swept the whole Season Eighteen board without breaking a heel!',
  },
  {
    seasonNumber: 19,
    generation: 3,
    title: 'Three Eras, One Room & Zero Small Egos',
    subtitle: 'Season 19 Reunion Roast · Generation Three',
    eventFocus: 'Carmen (Gen 1), Lexi Cross (Gen 2) & Zuri (Gen 3) ratifying the permanent Mansion Constitution',
    roster: ['carmen', 'lexi', 'zuri', 'priya'],
    setupLineDezi:
      'Three whole eras walked behind twin mahogany doors in Season Nineteen! Carmen from Gen One, Counselor Lexi Cross from Gen Two, and Zuri from Gen Three—one table, twenty years of receipts, and ZERO small egos!',
    interruptionLetta:
      'Can you imagine the group chat just trying to order lunch for THAT summit?! On mama’s, somebody probably threw shade over salad dressing before they even ratified the Constitution!',
    bickerDezi:
      'Quit exaggerating the lunch order, Sac-Town! Talk about the actual debate—three generations arguing over commas for six hours, then hugging over who really saved Season Four!',
    reenactmentLetta:
      'Picture Carmen raising one eyebrow, Lexi citing clause four, and Zuri zooming in on both of them! Hella chaotic, hella legendary—best headache on television!',
    twistDezi:
      'Everybody in L.A. bet money that summit would end with chairs flying—instead they locked down an unbreakable Constitution every shady fixer hates!',
    closerLetta:
      'Three eras stood ten toes down and carved bylaws in granite! Argue like real sisters, win like an unstoppable empire!',
    reactionCharId: 'carmen',
    reactionLine: 'Three generations, one Constitution—nobody folded once behind those doors!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'zuri',
    reactionLine2: 'Backed up every historic signature on two memory cards!',
  },
  {
    seasonNumber: 20,
    generation: 3,
    title: 'Stage 240: From Throw Pillows to an Empire',
    subtitle: 'Season 20 Reunion Roast · Trilogy Finale',
    eventFocus: 'Founder Tyshea, three eras smashing carriage blackouts, opening Permanent Creator Complex & endowment',
    roster: ['monique', 'carmen', 'lexi', 'zuri'],
    setupLineDezi:
      'Twenty seasons! Two hundred forty episodes! Founder Tyshea walked onto Stage 240 with three whole generations to smash every carriage blackout straight into dust!',
    interruptionLetta:
      'On mama’s, think about the glow-up! They went from fighting over Season One keycards and cheap throw pillows to opening a Permanent Creator Complex with a real endowment! Hella iconic!',
    bickerDezi:
      'And don’t act too sentimental yet—my Cancer eyes saw somebody STILL trying to sneak VIP appetizers into a designer purse during Tyshea’s closing speech! I got names!',
    reenactmentLetta:
      'Quit playing, Dezi—that was probably YOUR cousin from Inglewood! Half the alumni were crying happy tears while the other half checked mirror lighting under the ribbon banner!',
    twistDezi:
      'Biggest plot twist across two hundred forty episodes? Not one blackout, shady lender, fake wig crisis, or cartel crate outlasted these women!',
    closerLetta:
      'Stand up and make hella noise for three eras united! Twenty seasons deep, the Mansion STILL stands and the House ALWAYS wins!',
    reactionCharId: 'monique',
    reactionLine: 'Two hundred forty episodes and nobody left standing empty-handed!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'carmen',
    reactionLine2: 'From keycards to the Creator Complex—clap it up for the dynasty!',
  },
  {
    seasonNumber: 21,
    generation: 4,
    title: 'Creator Labs & The Grill-Master Husbands',
    subtitle: 'Season 21 Reunion Roast · Generation Four',
    eventFocus: 'Gen 4 youth cohort (Simone, Devon, Phoenix, Jordan, Nia, Cayla, Miles), Parcel 404 labs & husband brotherhoods',
    roster: ['cayla', 'miles', 'jordan', 'simone'],
    setupLineDezi:
      'Welcome to Generation Four, Season Twenty-One! The youth cohort rolled into Parcel 404 Creator Labs sharp, brilliant—and somehow still cooked up fresh mansion drama before orientation even wrapped!',
    interruptionLetta:
      'Wait, Dezi, shout out the loyal husbands! On mama’s, those men showed up just trying to season brisket in peace and accidentally built the funniest brotherhood on reality TV!',
    bickerDezi:
      'Deadass! Meanwhile independent fellows Cayla and Miles walked in proving you don’t need a famous last name or a leased Bentley to run the loudest mic in the lab!',
    reenactmentLetta:
      'Watching Simone, Devon, Phoenix, Jordan, and Nia out-debate grown folks while keeping their sneakers hella spotless? Quit playing, these kids embarrass half of Gen One!',
    twistDezi:
      'Nobody on Melrose expected teenagers and devoted husbands to run cleaner boardrooms than half the adults who argued over valet tickets!',
    closerLetta:
      'Generation Four pulled up with laptops, sharp comebacks, and zero fake clout—Season Twenty-One passed the Sac-Town vibe check!',
    reactionCharId: 'cayla',
    reactionLine: 'Independent fellows stood ten toes down in Parcel 404 from day one!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'miles',
    reactionLine2: 'Clean audio, sharp research, zero messy shortcuts!',
  },
  {
    seasonNumber: 22,
    generation: 4,
    title: 'Ghost Invoice G2-S12 & Couture Auditors',
    subtitle: 'Season 22 Reunion Roast · Generation Four',
    eventFocus: 'Adults Camille, Kory, Monae, Zora, Taliyah & Celeste tracing G2-S12 leaks & launching $150K Youth Grant',
    roster: ['camille', 'kory', 'monae', 'zora'],
    setupLineDezi:
      'Season Twenty-Two dragged another skeleton out of the closet—Ghost Invoice G2-S12! Good thing Camille, Kory, Monae, Zora, Taliyah, and Celeste pulled up ready to audit every last penny!',
    interruptionLetta:
      'Auditors in full couture! Whoever leaked G2-S12 thought they were starting bloodline beef—instead these six tracked every decimal so hella fast the scammer deleted his whole account!',
    bickerDezi:
      'And give the music and couture protection squads their flowers! Nobody was letting indie youth beats or designs get jacked by fake promoters on their watch!',
    reenactmentLetta:
      'Picture four bosses snapping binders shut at the exact same second—boom!—and dropping a 150-thousand-dollar Autonomous Youth Grant straight onto the mahogany table!',
    twistDezi:
      'Aw, bless that leak’s little heart... tried starting a civil war and accidentally ended up funding an entire youth fellowship!',
    closerLetta:
      'Next time some hater leaks a ghost invoice, don’t even stress—just say "thank you" and deposit it straight into the Youth Grant!',
    reactionCharId: 'camille',
    reactionLine: 'Trace every decimal clean—that’s how you shut a leak down!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'zora',
    reactionLine2: '$150K straight to the youth cohort and zero stolen credits!',
  },
  {
    seasonNumber: 23,
    generation: 4,
    title: 'Dry Laptops, Pouring Rain & Co-Chair Keys',
    subtitle: 'Season 23 Reunion Roast · Generation Four',
    eventFocus: '5-for-5 gold showcases, Detroit 200-Laptop Rain Clinic, Harlem Zero-Waste Couture & Co-Chairs Cayla & Jordan',
    roster: ['cayla', 'jordan', 'phoenix', 'devon'],
    setupLineDezi:
      'Five-for-five gold showcases in Season Twenty-Three! Generation Four swept Nationals Debate AND Detroit’s 200-Laptop Rain Clinic—in the middle of a literal monsoon!',
    interruptionLetta:
      'Hold on, Dezi! Two hundred laptops stayed bone dry in pouring rain while grown adults backstage couldn’t keep umbrella lacefronts glued down?! Hella embarrassing for us old heads!',
    bickerDezi:
      'Speak for yourself, Sac-Town, my edges stayed laid! And don’t skip Harlem Zero-Waste Couture, Zine-Sound Fest, or electing Cayla and Jordan as Co-Chairs smoother than an L.A. sunset!',
    reenactmentLetta:
      'Watching them seal the Brass Time Capsule like mini-CEOs? Half the founding cast cried proud tears, and the other half realized they officially qualify for senior discounts!',
    twistDezi:
      'Realest plot twist of all? Youth ran five huge showcases back-to-back without ONE missing power cord or one fake apology video!',
    closerLetta:
      'Salute Co-Chairs Cayla and Jordan! Generation Four didn’t wait for a crown—they engineered five gold medals right underneath it!',
    reactionCharId: 'jordan',
    reactionLine: '200 laptops delivered dry, Nationals won, Co-Chair keys locked!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'phoenix',
    reactionLine2: 'Five-for-five clean sweeps—even the rain couldn’t slow us!',
  },
  {
    seasonNumber: 24,
    generation: 4,
    title: 'Superyacht Off-Key Husbands & Thermostat Wars',
    subtitle: 'Season 24 Reunion Roast · Married Life',
    eventFocus: 'Married adult couples, 50/50 Melrose–Harlem Flagship, Superyacht brotherhood, husbands’ tribute song & vows',
    roster: ['taliyah', 'celeste', 'monae', 'carmen'],
    setupLineDezi:
      'Season Twenty-Four stepped into Married Life! Eight powerhouse couples plus Carmen and Marcus balancing the 50/50 Melrose-to-Harlem Flagship—and domestic comedy sharper than any mansion brawl!',
    interruptionLetta:
      'Forget the flagship for ten seconds, Dezi—ON MAMA’S, WE HAVE TO ROAST THE HUSBANDS’ TRIBUTE SONG! Grown men on a superyacht harmonizing hella off-key with full church-choir passion!',
    bickerDezi:
      'Stop, I’m crying! Those husbands stood on deck pouring their whole souls into flat notes while security bit their lips trying not to laugh! Aw, bless their sweet hearts—I still loved it!',
    reenactmentLetta:
      'And Marcus leading pocket-square pep talks backstage?! Quit playing! Half the wives laughed so hard their mascara ran before they even renewed their stage vows!',
    twistDezi:
      'Deadass, the wildest twist of Season Twenty-Four? Arguing over the bedroom thermostat caused more smoke than a multi-million-dollar Melrose merger!',
    closerLetta:
      'Cheers to eight real marriages and the funniest off-key husband choir in TV history! Gentlemen, keep your day jobs—but keep booking anniversaries!',
    reactionCharId: 'taliyah',
    reactionLine: 'Wait till you hear them rehearse that chorus in the shower—pure comedy!',
    reactionEmotion: 'laughing',
    reactionCharId2: 'celeste',
    reactionLine2: 'Melrose to Harlem 50/50 AND stage vows—we earned every laugh!',
  },
  {
    seasonNumber: 25,
    generation: 4,
    title: 'Centennial Stage 300: NorCal & SoCal Final Roast',
    subtitle: 'Season 25 Reunion Roast · Centennial Finale',
    eventFocus: 'Four generations united, Brass Vault unsealed, permanent 50/50 Legacy Charter, Parcel 404 sealed on Stage 300',
    roster: ['carmen', 'lexi', 'zuri', 'cayla'],
    setupLineDezi:
      'Three hundred episodes! Four full generations! Eight verified families, loyal husbands, and torchbearers Cayla and Miles standing tall under Centennial Stage 300—even a petty July Cancer has to get misty-eyed!',
    interruptionLetta:
      'Aw, don’t cry now, L.A.! On mama’s, they unsealed the Brass Vault and locked the permanent 50/50 Legacy Charter tonight—even Season One rivals are sharing appetizers without throwing drinks!',
    bickerDezi:
      'Don’t let the champagne fool you, Sac-Town! Remember how many shady receipts, stolen fobs, fake BBL flexes, and flying heels it took just to reach Stage 300!',
    reenactmentLetta:
      'Never forgetting! From Marshalls throw pillows and key fob M-09 to Zuri’s raw lens and Cayla and Jordan locking Parcel 404 forever—every hella chaotic era earned this finale!',
    twistDezi:
      'And look at Ty, Mary, you, and me right under the BADGIRLS REUNION neon! Compton and Costa Mesa blessed your souls—now South Central and Sac-Town brought the house down!',
    closerLetta:
      'Standing ovation for twenty-five seasons and three hundred unfiltered episodes! Goodnight Mansion—the Legacy Lives On, and the House STILL Wins!',
    reactionCharId: 'carmen',
    reactionLine: 'From Episode One to Stage Three Hundred—nobody built a house like ours!',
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
    hostHandoffLine: `Give it up for Ty and Mary for moving the entire room! Now dry those eyes and tighten your lacefronts—because South Central L.A.’s Dezi and Sacramento’s own Letta are taking over the Season ${s} Reunion stage right now!`,
    duoIntroLine: `Season ${s}, quit playing and sit all the way back! Ty and Mary already blessed your souls—now Sac-Town and L.A. are about to roast EVERY fake flex in this mansion!`,
    beats: [
      {
        id: `${prefix}_b1`,
        speakerId: 'dezi_comedian',
        poseId: 'dezi_rust_jumpsuit',
        coHostPoseId: 'letta_gold_sequin',
        backdropId: 'duo_comedy_stage',
        beatKind: 'setup',
        bitTitle: 'L.A. Cancer Opening Roast',
        lines: [seed.setupLineDezi],
        emotion: 'amused',
        gesture: 'pointing',
        voiceDirection:
          'Slick South Central L.A. opening—fake-sweet sympathy flipping into ruthless observational roast with a sharp knowing cackle.',
        audienceReaction: 'crowd_laugh',
        audienceCaption: 'Crowd erupts across candlelit tables as Dezi drops L.A. shade on the opener',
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
        bitTitle: 'Sac-Town Jump-In',
        lines: [seed.interruptionLetta],
        emotion: 'laughing',
        gesture: 'clapping_back',
        voiceDirection:
          'Raw, unfiltered Sacramento NorCal interruption—rapid-fire brutally honest punchlines with fearless April Aries-Taurus energy.',
        audienceReaction: 'uproar',
        audienceCaption: 'Audience howls as Letta cuts in with raw Sac-Town realness aimed at row one',
        roastedCharacterIds: [seed.roster[1], seed.roster[2]],
        jokeTag: `${prefix}_interrupt`,
      },
      {
        id: `${prefix}_b3`,
        speakerId: 'dezi_comedian',
        poseId: 'dezi_blue_dress_roast',
        coHostPoseId: 'letta_beige_blazer',
        backdropId: 'duo_comedy_stage',
        beatKind: 'banter_dispute',
        bitTitle: 'SoCal vs. NorCal Banter',
        lines: [seed.bickerDezi],
        emotion: 'suspicious',
        gesture: 'hands_on_hips',
        voiceDirection:
          'Dramatic, hilariously petty July Cancer comeback roasting Letta’s NorCal slang before snapping straight back at the couch.',
        audienceReaction: 'ohhh_roast',
        audienceCaption: 'Crowd drops a loud OHHH!! as Dezi claps back at Letta and pulls old receipts',
        roastedCharacterIds: [seed.roster[2]],
        jokeTag: `${prefix}_bicker`,
      },
      {
        id: `${prefix}_b4`,
        speakerId: 'letta_comedian',
        poseId: 'letta_beige_blazer',
        coHostPoseId: 'dezi_olive_casual',
        backdropId: 'duo_comedy_stage',
        beatKind: 'reenactment',
        bitTitle: 'High-Energy Physical Roast',
        lines: [seed.reenactmentLetta],
        emotion: 'laughing',
        gesture: 'hair_flip',
        voiceDirection:
          'Animated high-energy Sacramento physical storytelling—acting out the cast’s wild chaos with booming club laughs.',
        audienceReaction: 'uproar',
        audienceCaption: 'Audience bangs on the tables laughing at Letta’s unfiltered reenactment',
        roastedCharacterIds: [seed.roster[0], seed.roster[3]],
        jokeTag: `${prefix}_reenactment`,
      },
      {
        id: `${prefix}_b5`,
        speakerId: 'dezi_comedian',
        poseId: 'dezi_blue_dress_roast',
        coHostPoseId: 'letta_emerald_mic',
        backdropId: 'solo_spotlight_stage',
        beatKind: 'callback',
        bitTitle: 'Center Mic L.A. Receipt Twist',
        lines: [seed.twistDezi],
        emotion: 'confident',
        gesture: 'leaning_in',
        voiceDirection:
          'Step into center spotlight with slick South Central poise, infectious cackling, and a razor-sharp twist punchline.',
        audienceReaction: 'ohhh_roast',
        audienceCaption: 'Spotlight narrows as the crowd gasps and roars at Dezi’s receipt drop',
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
        bitTitle: 'Sac-Town Knockout Closer',
        lines: [seed.closerLetta],
        emotion: 'laughing',
        gesture: 'clapping_back',
        voiceDirection:
          'Fearless, loud room-shaking Sacramento closer turning into a standing-ovation knockout punchline.',
        audienceReaction: 'standing_ovation',
        audienceCaption: 'Full comedy club standing ovation under the neon BADGIRLS REUNION sign',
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
    closingTagLine: `Make some noise one more time for Ty, Mary, Dezi from L.A., and Letta from Sac-Town! Stay right here as the Season ${s} Reunion closes out!`,
    continuityNote: `Season ${s} Canon Verified: ${seed.eventFocus}`,
  };
}

export const REUNION_COMEDY_ROUTINES: ComedyRoutine[] = SEASON_COMEDY_SEEDS.map(
  buildRoutineFromSeed
);
