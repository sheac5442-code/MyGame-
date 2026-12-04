import {
  CAST_IDS,
  CAST_ROSTER,
  VOICE_PROFILES,
} from './charactersAndVoices';
import { registerCharacterRigAlias } from '../services/characterRigEngine';
import { sanitizeCharacterPortraitUrl } from '../services/customPortraitStorage';
import {
  BuiltInCharacterId,
  CastMember,
  CharacterId,
  CharacterRelationshipState,
  PersonalityArchetypeId,
  VenueId,
} from '../types/game';

export interface SeasonNewGirlCandidate {
  id: CharacterId;
  seasonNumber: number;
  slotNumber: 1 | 2 | 3 | 4;
  name: string;
  moniker: string;
  handle: string;
  age: number;
  hometown: string;
  personalityId: PersonalityArchetypeId;
  voiceProfileId: string;
  baseRigId: BuiltInCharacterId;
  portraitUrl: string;
  customOutfitTintHex: string | null;
  appearanceLabel: string;
  hairstyleLabel: string;
  outfitStyleLabel: string;
  attitudeSummary: string;
  senseOfHumor: string;
  personalHistory: string;
  motivation: string;
  secret: string;
  strengths: [string, string];
  weaknesses: [string, string];
  entranceQuote: string;
  entranceStyle: string;
  catchphrase: string;
  storylineArc: string;
  dramaticImpact: {
    targetRivalId: CharacterId;
    rivalryReason: string;
    targetAllyId: CharacterId;
    allianceReason: string;
    houseDramaBonus: number;
    popularityBonus: number;
    initialStanceSummary: string;
  };
}

export interface UsedNewGirlsHistory {
  seasonLineups: Record<number, CharacterId[]>;
  enteredHouseIds: CharacterId[];
}

const USED_NEW_GIRLS_STORAGE_KEY = 'b2b_used_new_girls_v1';

/**
 * Original 13 canonical adult female newcomers (each may appear in AT MOST ONE season ever).
 */
const CANONICAL_NEWCOMER_POOL: CharacterId[] = [
  'camille',
  'kory',
  'monae',
  'zora',
  'taliyah',
  'celeste',
  'tashia',
  'skylar',
  'chloe',
  'imani',
  'roxie',
  'raquel',
  'maya',
];

/**
 * Compact blueprint tuple for 100 completely unique, never-before-seen adult female newcomers:
 * [slug, name, moniker, hometown, age, personalityId, voiceProfileId, baseRigId, accentHex, hairstyle, outfit, attitude, secret, catchphrase]
 */
type UniqueNewGirlSeed = readonly [
  slug: string,
  name: string,
  moniker: string,
  hometown: string,
  age: number,
  personalityId: PersonalityArchetypeId,
  voiceProfileId: string,
  baseRigId: BuiltInCharacterId,
  accentHex: string,
  hairstyle: string,
  outfit: string,
  attitude: string,
  secret: string,
  catchphrase: string,
];

const UNIQUE_NEWCOMER_SEEDS: readonly UniqueNewGirlSeed[] = [
  // Seasons 1–5 Expansion & Reserves (20)
  ['alani', 'Alani', 'The Velvet Closer', 'Atlanta, GA', 25, 'the_boss', 'voice_the_boss_f', 'camille', '#e11d48', 'Jet-black waist-length silk press', 'Tailored crimson blazer dress & gold cuffs', 'Walks into every mansion room like she already signed the lease.', 'Holds an unsigned NDA linking a veteran housemate to a rival network.', 'Check the fine print before you check my tone!'],
  ['bria', 'Bria', 'The Crown Breaker', 'Houston, TX', 24, 'the_sassy_girl', 'voice_the_sassy_girl_f', 'kory', '#ec4899', 'Honey-blonde layered blowout', 'Rhinestone denim corset & metallic boots', 'Southern charm on the outside, surgical shade on the mic.', 'Quietly funded a rival pop-up that outsold a house leader last fall.', 'Sweet tea turns icy real quick around fake energy!'],
  ['ciara', 'Ciara', 'The Boardroom Siren', 'Chicago, IL', 27, 'the_hustler', 'voice_the_hustler_f', 'monae', '#7c3aed', 'Sleek bone-straight middle part', 'Emerald satin pantsuit & stiletto mules', 'Counts contracts while everybody else counts followers.', 'Turned down a hosting gig on a competing show just to shake up this house.', 'My receipts come notarized and color-coded!'],
  ['dahlia', 'Dahlia', 'The Midnight Orchid', 'Miami, FL', 23, 'the_drama_queen', 'voice_the_drama_queen_f', 'zora', '#f43f5e', 'Voluminous espresso curls with copper highlights', 'Cutout magenta resort gown & crystal hoops', 'Never whispers when a headline will do.', 'Saved voice notes from a cast member talking reckless at Art Basel.', 'I did not fly first class to sit in the background!'],
  ['elena', 'Elena', 'The Silk Assassin', 'Los Angeles, CA', 26, 'the_sneaky_character', 'voice_the_sneaky_mastermind_f', 'taliyah', '#6366f1', 'Glossy chestnut waves pinned with pearl clips', 'Ivory ruched mini & structured trench', 'Smiles softly while quietly flipping every alliance vote.', 'Already knows who plans to target the house captain in Episode 3.', 'Keep laughing while I quietly move your seat!'],
  ['fiona', 'Fiona', 'The Runway Razor', 'New York, NY', 25, 'the_fashionista', 'voice_the_fashionista_f', 'celeste', '#db2777', 'Sharp chin-length bob with platinum tips', 'Patent leather moto set & chrome sunglasses', 'Judges outfits and loyalty with the exact same icy standard.', 'Walked out of a Paris fitting after catching a stylist copying her look.', 'If the fit is weak, the strategy is weaker!'],
  ['gianna', 'Gianna', 'The Penthouse Spark', 'Newark, NJ', 24, 'the_tough_character', 'voice_the_tough_f', 'camille', '#ea580c', 'High snatched ponytail with baby-hair swirls', 'Black cargo jumpsuit & gold nameplate chain', 'Stands ten toes down the second someone raises their voice.', 'Grew up running her family lounge and never backs down from pressure.', 'Say it to my face or keep it in your drafts!'],
  ['halle', 'Halle', 'The Golden Alibi', 'Charlotte, NC', 26, 'the_chill_character', 'voice_the_chill_f', 'kory', '#0d9488', 'Soft knotless boho braids with gold beads', 'Champagne knit co-ord & strappy sandals', 'Looks relaxed until she drops one calm sentence that ends the argument.', 'Knows the real reason two veterans stopped speaking before filming.', 'Stay calm, stay paid, let them tell on themselves!'],
  ['india', 'India', 'The Velvet Hurricane', 'Memphis, TN', 23, 'the_hood_comedian', 'voice_the_hood_comedian_f', 'monae', '#d97706', 'Burgundy bouncy curls with side sweep', 'Faux-fur trimmed jacket & fitted jumpsuit', 'Turns tense dinners into stand-up comedy without breaking a sweat.', 'Secretly runs a viral recap page that roasted half the mansion last year.', 'Laugh now, cry later—I brought tissues for both!'],
  ['jasmin', 'Jasmin', 'The Diamond Blueprint', 'Dallas, TX', 28, 'the_boss', 'voice_the_boss_f', 'zora', '#2563eb', 'Sculpted low bun with sleek swoop', 'Cobalt structured power suit & diamond studs', 'Treats every house vote like a hostile corporate takeover.', 'Owns minority equity in the luxury boutique featured on the show.', 'I do not chase spotlights—I own the building!'],
  ['kendra', 'Kendra', 'The Velvet Menace', 'Detroit, MI', 25, 'the_tough_character', 'voice_the_tough_f', 'taliyah', '#dc2626', 'Crimson silk wrap ponytail', 'Cropped leather bomber & laced-up heels', 'Zero tolerance for sneaky whispers or double-standard alliances.', 'Has text screenshots proving a veteran tried to ice out newcomers early.', 'Try me once and see how fast the room clears!'],
  ['layla', 'Layla', 'The Sunset Mirage', 'Phoenix, AZ', 24, 'the_flirty_charmer', 'voice_the_flirty_f', 'celeste', '#f59e0b', 'Sun-kissed caramel beach waves', 'Amber silk slip dress & layered gold anklets', 'Charms the whole foyer in thirty seconds flat—then takes the best suite.', 'Dated a celebrity DJ who produced the soundtrack for last season’s reunion.', 'Why argue when I can win the room with one wink?'],
  ['milan', 'Milan', 'The Couture Viper', 'Brooklyn, NY', 26, 'the_fashionista', 'voice_the_fashionista_f', 'camille', '#9333ea', 'Razor-sleek high bun with twin tendrils', 'Monochrome violet tailored trench & thigh-high boots', 'Turns every hallway entrance into front-row Fashion Week.', 'Fired a publicist who leaked cast dinner locations to paparazzi.', 'My shadow has better posture than half this cast!'],
  ['naomi', 'Naomi', 'The Quiet Checkmate', 'Washington, DC', 27, 'the_sneaky_character', 'voice_the_sneaky_mastermind_f', 'kory', '#0284c7', 'Classic French twist with diamond pins', 'Navy double-breasted blazer & tailored shorts', 'Reads legal clauses and body language before anybody finishes talking.', 'Advised a former cast member behind the scenes during a reunion walkout.', 'By the time you hear my move, the vote is over!'],
  ['olivia', 'Olivia', 'The Champagne Riot', 'Beverly Hills, CA', 25, 'the_drama_queen', 'voice_the_drama_queen_f', 'monae', '#ec4899', 'Big Hollywood blowout with honey ribbons', 'Rose-gold sequin mini & feather wrap', 'Loves a luxury toast almost as much as flipping a boring dinner table.', 'Got invited to this mansion specifically to test the reigning queen.', 'Pour the bubbly—things are about to get loud!'],
  ['paris', 'Paris', 'The Midnight Passport', 'New Orleans, LA', 24, 'the_flirty_charmer', 'voice_the_flirty_f', 'zora', '#c026d3', 'Glossy waist-length box braids', 'Satin corset top & wide-leg ivory trousers', 'Smooth, magnetic, and impossible to read until the elimination card flips.', 'Speaks fluent French and caught two rivals scheming in the glam suite.', 'Watch my passport stamps, not my business!'],
  ['quinn', 'Quinn', 'The Pixel Queenpin', 'Seattle, WA', 23, 'the_gamer', 'voice_the_gamer_f', 'taliyah', '#14b8a6', 'Jet-black bob with electric teal under-dye', 'Oversized varsity bomber & platform combat boots', 'Out-thinks the loudest voices in the house like a ranked tournament boss.', 'Built a creator merch empire pulling six figures before turning twenty-three.', 'Play checkers if you want—I am three levels ahead!'],
  ['reign', 'Reign', 'The Crown Collector', 'Baltimore, MD', 26, 'the_neighborhood_og', 'voice_the_og_f', 'celeste', '#b91c1c', 'Regal braided crown updo', 'Gold-trimmed black jumpsuit & velvet heels', 'Commands instant respect the moment her heels hit the marble foyer.', 'Mentored two audition finalists who begged her to step in front of cameras.', 'Heavy is the crown, and my neck never bends!'],
  ['sienna', 'Sienna', 'The Ember Strategist', 'Oakland, CA', 25, 'the_hustler', 'voice_the_hustler_f', 'camille', '#ea580c', 'Copper curly fro with sculpted edges', 'Terracotta knit midi dress & chunky gold bangles', 'Turns every challenge into a brand deal and every rivalry into leverage.', 'Negotiated a higher appearance bonus than two returning veterans.', 'If it does not make dollars or headlines, skip me!'],
  ['tamia', 'Tamia', 'The Confessional Cutthroat', 'Philadelphia, PA', 24, 'the_sassy_girl', 'voice_the_sassy_girl_f', 'kory', '#e11d48', 'Jet-black finger waves with crystal clips', 'Cherry-red faux-leather set & pointed pumps', 'Delivers one-liners so sharp producers replay them twice.', 'Kept an old group-chat screenshot that exposes a fake friendship.', 'Do not hand me a mic if you want polite answers!'],

  // Seasons 6–10 (20)
  ['unique', 'Unique', 'The Unfiltered Icon', 'Bronx, NY', 25, 'the_hood_comedian', 'voice_the_hood_comedian_f', 'monae', '#f97316', 'Two-tone blonde and espresso ponytail', 'Cropped puffer vest & tailored cargo pants', 'Calls out fake accents and fake alliances within five minutes of arrival.', 'Turned down a spin-off pilot to claim the main mansion chair instead.', 'I came with jokes, receipts, and comfortable shoes!'],
  ['vanessa', 'Vanessa', 'The Velvet Verdict', 'San Diego, CA', 28, 'the_boss', 'voice_the_boss_f', 'zora', '#4f46e5', 'Long glossy raven waves', 'Plum tailored jumpsuit & metallic belt', 'Runs every group meeting with crisp executive energy.', 'Former crisis manager who knows how every scandal gets spun.', 'Panic is optional—power is a decision!'],
  ['whitney', 'Whitney', 'The Gold Standard', 'Nashville, TN', 26, 'the_fashionista', 'voice_the_fashionista_f', 'taliyah', '#ca8a04', 'Champagne-blonde silk curls', 'Cream tweed blazer set & pearl stilettos', 'Polished manners paired with a ruthless competitive streak.', 'Left a music-label executive track to build her own lifestyle house.', 'Polite does not mean pushover, sweetheart!'],
  ['xena', 'Xena', 'The Fierce Dynamo', 'Las Vegas, NV', 24, 'the_tough_character', 'voice_the_tough_f', 'celeste', '#dc2626', 'Braided high dragon tail', 'Matte-black sculpted catsuit & ruby heels', 'Headliner energy from the Strip—zero patience for timid play.', 'Bounced back from a betrayal by an ex-partner to launch her own club night.', 'Step in the ring or step out of the spotlight!'],
  ['yasmin', 'Yasmin', 'The Silk Strategist', 'Orlando, FL', 25, 'the_sneaky_character', 'voice_the_sneaky_mastermind_f', 'camille', '#0891b2', 'Deep mahogany waist-length waves', 'Teal satin wrap dress & diamond drop earrings', 'Listens to every side of the story, then weaponizes the truth at voting.', 'Already mapped out the weakest link in every house alliance.', 'Everybody tells me their secrets—I just pick the timing!'],
  ['zariah', 'Zariah', 'The Starlight Disruptor', 'Tampa, FL', 23, 'the_drama_queen', 'voice_the_drama_queen_f', 'kory', '#d946ef', 'Platinum-tipped loose curls', 'Holographic mini dress & silver strappy heels', 'Refuses to share the mirror, the suite, or the season finale.', 'Showed up with six designer trunks and zero plans to unpack quietly.', 'Move the furniture—the main event just walked in!'],
  ['amaya', 'Amaya', 'The Quiet Storm', 'Raleigh, NC', 26, 'the_chill_character', 'voice_the_chill_f', 'monae', '#059669', 'Shoulder-length silk bob', 'Sage linen blazer & crisp tailored trousers', 'Never raises her voice, yet makes the loudest castmates nervous.', 'Graduated top of her business cohort while funding two local salons.', 'Still water runs deeper than all that yelling!'],
  ['bianca', 'Bianca', 'The Mansion Mogul', 'Boston, MA', 29, 'the_boss', 'voice_the_boss_f', 'zora', '#1d4ed8', 'Structured glossy chignon', 'Sapphire cape dress & gold statement cuff', 'Treats reality fame as seed capital for a real estate empire.', 'Secretly toured the mansion with brokers before casting even called.', 'You want camera time—I want the deed!'],
  ['cora', 'Cora', 'The Brass Knuckle Belle', 'Birmingham, AL', 25, 'the_neighborhood_og', 'voice_the_og_f', 'taliyah', '#b45309', 'Honey-caramel twists swept high', 'Bronze satin bomber & fitted denim', 'Warm to loyal friends, brick wall to anyone testing her boundaries.', 'Built a community arts center from scratch and expects real integrity.', 'Respect is free until you make me charge interest!'],
  ['destiny', 'Destiny', 'The Spotlight Magnet', 'Cleveland, OH', 24, 'the_flirty_charmer', 'voice_the_flirty_f', 'celeste', '#ec4899', 'Long chestnut body waves', 'Blush corset midi & crystal slingbacks', 'Every entrance turns heads and scrambles the house pecking order.', 'Was the runner-up in a national pageant before pivoting to television.', 'Cameras find me even when I hide in the kitchen!'],
  ['esme', 'Esme', 'The Midnight Muse', 'San Antonio, TX', 26, 'the_fashionista', 'voice_the_fashionista_f', 'camille', '#be123c', 'Sleek side-parted espresso waves', 'Burgundy velvet blazer & gold chain belt', 'Curates her circle like a private gallery opening.', 'Designed an exclusive capsule collection worn by three reunion hosts.', 'Taste cannot be bought overnight, darling!'],
  ['faith', 'Faith', 'The Fearless Closer', 'St. Louis, MO', 25, 'the_hustler', 'voice_the_hustler_f', 'kory', '#7c3aed', 'Tight spiral curls with caramel tips', 'Structured lavender suit & chrome pumps', 'Never misses a challenge, a deadline, or a chance to flip the scoreboard.', 'Turned a single pop-up booth into a twelve-city beauty tour.', 'Bet against me once and watch the odds flip!'],
  ['gabrielle', 'Gabrielle', 'The Penthouse Prodigy', 'Manhattan, NY', 27, 'the_boss', 'voice_the_boss_f', 'monae', '#0f766e', 'Pin-straight waist-length raven hair', 'Emerald silk blouse & high-waisted leather skirt', 'Speaks in crisp boardroom precision even at pool parties.', 'Left a Wall Street media desk to launch an unscripted talent agency.', 'Emotion fades—leverage lasts all season!'],
  ['heaven', 'Heaven', 'The Sweet Menace', 'Jacksonville, FL', 23, 'the_sassy_girl', 'voice_the_sassy_girl_f', 'zora', '#f43f5e', 'High bubble ponytail with pearl accents', 'Bubblegum satin co-ord & clear heels', 'Looks angelic right up until she exposes your entire plot at brunch.', 'Recorded a tell-all voice memo before stepping out of the SUV.', 'Do not let the lip gloss fool you—I bite back!'],
  ['iris', 'Iris', 'The Lens Queen', 'Portland, OR', 24, 'the_gamer', 'voice_the_gamer_f', 'taliyah', '#6366f1', 'Asymmetrical jet-black bob with violet sheen', 'Techwear cropped jacket & silver cargo trousers', 'Spots edited narratives and hidden alliances like glitches in code.', 'Directed viral music visuals for three underground chart-toppers.', 'I see every angle before the camera even pans!'],
  ['jade', 'Jade', 'The Emerald Edge', 'Sacramento, CA', 26, 'the_chill_character', 'voice_the_chill_f', 'celeste', '#10b981', 'Long glossy dark-green tinted waves', 'Forest-green silk jumpsuit & gold hoops', 'Cool under pressure, lethal when someone crosses her friends.', 'Holds a black belt in kickboxing and never panics in confrontation.', 'Breathe in, breathe out, watch me take first place!'],
  ['kiara', 'Kiara', 'The Velvet Dynamite', 'Richmond, VA', 24, 'the_drama_queen', 'voice_the_drama_queen_f', 'camille', '#e11d48', 'Voluminous auburn curls', 'Scarlet asymmetrical dress & gold stilettos', 'Arrives late on purpose just to see who talks before she enters.', 'Brought a custom seating chart to claim the head of the mansion table.', 'If you wanted peace and quiet, you picked the wrong cast!'],
  ['lauren', 'Lauren', 'The Ivory Strategist', 'Minneapolis, MN', 27, 'the_sneaky_character', 'voice_the_sneaky_mastermind_f', 'kory', '#475569', 'Sleek low ponytail with gold cuff', 'Pearl-white structured vest & tailored trousers', 'Never breaks a sweat while engineering blindside eliminations.', 'Studied every past season finale and brought a full scouting binder.', 'Smile for the camera—you just walked into my plan!'],
  ['mariah', 'Mariah', 'The High-Note Hustler', 'Cincinnati, OH', 25, 'the_hustler', 'voice_the_hustler_f', 'monae', '#db2777', 'Long honey-gold curls with dramatic volume', 'Metallic rose-gold mini & matching trench', 'Commands the room like a sold-out arena encore.', 'Funded her own studio EP strictly through smart brand partnerships.', 'Do not whisper my name unless you are booking me!'],
  ['nadia', 'Nadia', 'The Crown Strategist', 'Toronto, ON', 26, 'the_boss', 'voice_the_boss_f', 'zora', '#2563eb', 'Sleek middle-parted jet-black tresses', 'Cobalt satin blazer & fitted trousers', 'International polish with zero hesitation when votes get cutthroat.', 'Expanded a luxury haircare brand across three countries before age twenty-six.', 'Borders do not slow me down, and neither will this house!'],

  // Seasons 11–15 (20)
  ['opal', 'Opal', 'The Prism Breaker', 'Austin, TX', 24, 'the_fashionista', 'voice_the_fashionista_f', 'taliyah', '#a855f7', 'Iridescent lavender-tinted sleek waves', 'Shimmering lilac blazer dress & crystal boots', 'Refuses to blend in—her wardrobe starts debates before she even speaks.', 'Styled two red-carpet hosts who secretly recommended her for this season.', 'Too bright for dim rooms—grab your shades!'],
  ['paige', 'Paige', 'The Page-Turner', 'Denver, CO', 25, 'the_sneaky_character', 'voice_the_sneaky_mastermind_f', 'celeste', '#0284c7', 'Polished chestnut lob with side flip', 'Tailored slate coat & sleek patent heels', 'Treats every house secret like chapter one of a bestseller.', 'Former entertainment columnist who knows where every rumor starts.', 'Every chapter needs a twist—I brought three!'],
  ['rachel', 'Rachel', 'The Steel Magnolia', 'Savannah, GA', 27, 'the_neighborhood_og', 'voice_the_og_f', 'camille', '#be185d', 'Soft sculpted updo with golden highlights', 'Berry silk wrap suit & vintage gold brooches', 'Polite Southern cadence that stops loud arguments dead in their tracks.', 'Runs three thriving hospitality suites and tolerates zero sloppy behavior.', 'Mind your manners or meet my real voice!'],
  ['serena', 'Serena', 'The Boardroom Queen', 'San Francisco, CA', 28, 'the_boss', 'voice_the_boss_f', 'kory', '#4f46e5', 'Long sleek obsidian blowout', 'Charcoal pinstripe power suit & ruby heels', 'Pitch-deck sharp and unfazed by mansion mind games.', 'Sold her first beauty-tech app before deciding to build a media brand.', 'Bring data to the table, not just volume!'],
  ['tara', 'Tara', 'The Spark Plug', 'Pittsburgh, PA', 23, 'the_hood_comedian', 'voice_the_hood_comedian_f', 'monae', '#f59e0b', 'Bouncy jet-black half-up half-down curls', 'Cropped leather jacket & neon-trimmed sneakers', 'Says the quiet part out loud so fast the whole couch cries laughing.', 'Went viral roasting fake luxury flexes from her kitchen counter.', 'Somebody had to say it—might as well be me!'],
  ['uma', 'Uma', 'The Velvet Enigma', 'Honolulu, HI', 25, 'the_chill_character', 'voice_the_chill_f', 'zora', '#0d9488', 'Waist-length sunlit dark waves', 'Coral draped resort dress & woven gold cuffs', 'Breezy island calm until someone mistakes kindness for weakness.', 'Built a luxury wellness retreat and spots fake vibes on contact.', 'Keep your storm over there—my energy stays sunny!'],
  ['vivian', 'Vivian', 'The Diamond Cut', 'Scottsdale, AZ', 27, 'the_fashionista', 'voice_the_fashionista_f', 'taliyah', '#e11d48', 'High sculpted French roll', 'Ivory satin evening blazer & diamond choker', 'Exudes billionaire brunch energy even during midnight house drama.', 'Turned down three reality franchises until she got executive creative say.', 'Luxury is a standard, not a costume!'],
  ['wendy', 'Wendy', 'The Truth Teller', 'Columbus, OH', 26, 'the_sassy_girl', 'voice_the_sassy_girl_f', 'celeste', '#dc2626', 'Warm auburn stacked bob', 'Mustard structured blazer & dark denim', 'Zero filter, sharp wit, and receipts saved in three cloud folders.', 'Hosted a top-rated local talk segment known for exposing scammers.', 'Ask a fake question, get a real answer!'],
  ['yvette', 'Yvette', 'The Midnight Velvet', 'Baton Rouge, LA', 25, 'the_flirty_charmer', 'voice_the_flirty_f', 'camille', '#9333ea', 'Long burgundy silk curls', 'Plum lace corset & satin wide-leg pants', 'Magnetic smile that disarms rivals right before she takes their ally.', 'Former VIP hospitality director who knows every celebrity secret in town.', 'Sugar on the rim, fire in the glass!'],
  ['zoe', 'Zoe', 'The Neon Rebel', 'Brooklyn, NY', 23, 'the_gamer', 'voice_the_gamer_f', 'kory', '#ec4899', 'Twin braided space buns with magenta streaks', 'Metallic cropped moto jacket & platform boots', 'Fast-talking creative who flips stale house politics upside down.', 'Streams live design battles to half a million loyal subscribers.', 'Press start—the old rules just expired!'],
  ['ariel', 'Ariel', 'The Pearl Siren', 'Charleston, SC', 24, 'the_flirty_charmer', 'voice_the_flirty_f', 'monae', '#0ea5e9', 'Flowing honey-chestnut mermaid waves', 'Seafoam satin slip & pearl drop earrings', 'Glides into the mansion looking serene while sparking instant rivalry.', 'Holds a secret invitation to host the season’s luxury yacht finale.', 'Make waves or get left on the dock!'],
  ['brandy', 'Brandy', 'The Velvet Punch', 'Indianapolis, IN', 26, 'the_tough_character', 'voice_the_tough_f', 'zora', '#b91c1c', 'Tight braided cornrows into high ponytail', 'Burgundy bomber jacket & laced combat heels', 'Loyal to her day-ones, fearless against any clique trying to bully her.', 'Coached youth boxing for five years and never blinks in a stare-down.', 'Talk loud all you want—I only respect action!'],
  ['carmenita', 'Carina', 'The Sunset Crown', 'El Paso, TX', 25, 'the_hustler', 'voice_the_hustler_f', 'taliyah', '#ea580c', 'Glossy jet-black layered blowout', 'Burnt-orange satin corset suit & gold heels', 'Hustles harder than the whole house combined and never hides her ambition.', 'Built a cross-border cosmetics brand out of her mother’s living room.', 'Watch my work ethic outshine every excuse!'],
  ['domino', 'Domino', 'The Wildcard Queen', 'Kansas City, MO', 24, 'the_drama_queen', 'voice_the_drama_queen_f', 'celeste', '#7c3aed', 'Half-platinum half-obsidian sleek bob', 'Checkered tailored mini & patent knee-high boots', 'Drops one rumor at breakfast and watches the whole mansion tip over.', 'Never plays safe—claims she came strictly to break up boring alliances.', 'Knock one piece down and watch the whole board fall!'],
  ['evie', 'Evie', 'The Velvet Spark', 'San Jose, CA', 25, 'the_gamer', 'voice_the_gamer_f', 'camille', '#14b8a6', 'Glossy espresso bob with sleek bangs', 'Emerald cropped blazer & silver pleated skirt', 'Tech-savvy strategist who tracks every alliance shift like a leaderboard.', 'Co-founded a mobile creator studio before jumping onto reality TV.', 'Check the stats—I do not lose tie-breakers!'],
  ['freya', 'Freya', 'The Northern Crown', 'Montreal, QC', 26, 'the_fashionista', 'voice_the_fashionista_f', 'kory', '#6366f1', 'Sleek champagne-silver waves', 'Structured ice-blue trench & white stiletto boots', 'Frosty elegance with devastating one-word dismissals.', 'Walked runways from Milan to Montreal before launching her own atelier.', 'Less noise, better tailoring—try keeping up!'],
  ['genesis', 'Genesis', 'The Fresh Reset', 'New Haven, CT', 24, 'the_boss', 'voice_the_boss_f', 'monae', '#059669', 'Voluminous natural coils with golden cuffs', 'Forest-green tailored jumpsuit & bronze heels', 'Declares day one a clean slate—then quietly rewrites the house hierarchy.', 'Turned a campus podcast into a syndicated culture network.', 'New chapter, new queen, same unstoppable energy!'],
  ['harper', 'Harper', 'The Sharp Quill', 'Madison, WI', 25, 'the_sneaky_character', 'voice_the_sneaky_mastermind_f', 'zora', '#2563eb', 'Polished caramel blowout', 'Tailored navy vest set & gold loafers', 'Takes mental notes on every contradiction and reads them back at reunion.', 'Ghostwrote tell-all essays for two famous reality alums.', 'I remember everything you swore you never said!'],
  ['ivory', 'Ivory', 'The Marble Muse', 'Beverly Hills, CA', 27, 'the_fashionista', 'voice_the_fashionista_f', 'taliyah', '#ca8a04', 'Sculpted honey-blonde updo', 'Cream silk gown & diamond tennis bracelet', 'Unbothered luxury from entrance to finale—never raises her voice twice.', 'Inherited a boutique fragrance house and tripled its revenue in two years.', 'Class whispers while insecurity shouts!'],
  ['janelle', 'Janelle', 'The Rhythm Boss', 'New Orleans, LA', 26, 'the_neighborhood_og', 'voice_the_og_f', 'celeste', '#d97706', 'Long twisted locs with gold wire wraps', 'Gold satin wrap top & tailored black flares', 'Brings soul, warmth, and an iron backbone nobody dares test.', 'Produced block-party festivals that put twenty local businesses on the map.', 'Bring good energy to my table or eat alone!'],

  // Seasons 16–20 (20)
  ['kalia', 'Kalia', 'The Diamond Drift', 'San Diego, CA', 24, 'the_chill_character', 'voice_the_chill_f', 'camille', '#0891b2', 'Long glossy dark-brown waves', 'Turquoise knit cutout set & metallic sandals', 'Easygoing smile that hides a razor-sharp competitive edge in challenges.', 'Won three consecutive creator business pitch contests before casting.', 'No stress, no mess—just clean wins!'],
  ['laila', 'Laila', 'The Crimson Rose', 'Dearborn, MI', 25, 'the_boss', 'voice_the_boss_f', 'kory', '#be123c', 'Thick raven waves swept over one shoulder', 'Ruby satin power blazer & fitted slacks', 'Commands every boardroom debate with poise and undeniable authority.', 'Built a luxury event production agency booking A-list galas.', 'You brought opinions—I brought the whole blueprint!'],
  ['monet', 'Monet', 'The Gallery Siren', 'Harlem, NY', 26, 'the_fashionista', 'voice_the_fashionista_f', 'monae', '#c026d3', 'Sculpted finger-wave crown', 'Fuchsia sculptural dress & chrome cuffs', 'Treats every confessional like an iconic museum portrait.', 'Curated sold-out fashion exhibits across New York and London.', 'I am the masterpiece, not the frame!'],
  ['nina', 'Nina', 'The Velvet Fuse', 'Camden, NJ', 24, 'the_tough_character', 'voice_the_tough_f', 'zora', '#dc2626', 'Sleek jet-black ponytail to her waist', 'Black leather corset & crimson trousers', 'Zero tolerance for slick remarks—addresses tension on the exact second it starts.', 'Walked into casting after turning down a backup role because she only plays lead.', 'Light the match if you want—I own the fire!'],
  ['octavia', 'Octavia', 'The Empire Architect', 'Atlanta, GA', 29, 'the_boss', 'voice_the_boss_f', 'taliyah', '#4338ca', 'Regal high braided bun', 'Royal-indigo cape blazer & diamond earrings', 'Plays the long game like a seasoned media executive.', 'Secretly mentoring two younger castmates on contract ownership.', 'Short-term drama fades—ownership stays forever!'],
  ['penelope', 'Penelope', 'The Sugar & Spice', 'Charleston, SC', 23, 'the_sassy_girl', 'voice_the_sassy_girl_f', 'celeste', '#ec4899', 'Bouncy caramel ringlets with satin ribbon', 'Rose tweed mini set & patent Mary Janes', 'Sweet Southern giggle followed immediately by the boldest read of the night.', 'Ran a viral etiquette-meets-shade channel before joining the cast.', 'Bless your heart—now let us talk facts!'],
  ['ramona', 'Ramona', 'The Penthouse Rebel', 'Miami, FL', 27, 'the_drama_queen', 'voice_the_drama_queen_f', 'camille', '#e11d48', 'Voluminous espresso blowout', 'Leopard-accented silk jumpsuit & gold heels', 'Turns quiet pool afternoons into unforgettable television.', 'Has history with a VIP club promoter who keeps DMing half the house.', 'Boring seasons get canceled—thank me later!'],
  ['sabrina', 'Sabrina', 'The Midnight Spell', 'Salem, MA', 25, 'the_sneaky_character', 'voice_the_sneaky_mastermind_f', 'kory', '#7e22ce', 'Jet-black waist-length waves with velvet headband', 'Plum velvet mini & strappy lace heels', 'Predicts every betrayal two episodes before it happens.', 'Keeps a private coded journal of every alliance promise made in the house.', 'You thought it was luck—I just read the room!'],
  ['talia', 'Talia', 'The Golden Hustle', 'Los Angeles, CA', 24, 'the_hustler', 'voice_the_hustler_f', 'monae', '#d97706', 'Sun-streaked bronze curls', 'Metallic gold cropped suit & strappy stilettos', 'Never clocks out—turns every mansion party into a networking empire.', 'Negotiated three sponsorship deals before even unpacking her luggage.', 'Sleep later—the contract closes tonight!'],
  ['ursula', 'Ursula', 'The Deep Water Boss', 'Norfolk, VA', 28, 'the_neighborhood_og', 'voice_the_og_f', 'zora', '#0f766e', 'Silver-streaked sleek bob', 'Deep-teal structured coat & pearl heels', 'Older-sister wisdom paired with unmistakable boss presence.', 'Built a thriving logistics company and refuses to entertain petty games.', 'Either grow up or get voted out!'],
  ['veronica', 'Veronica', 'The Red-Carpet Razor', 'Hollywood, CA', 26, 'the_drama_queen', 'voice_the_drama_queen_f', 'taliyah', '#be123c', 'Old-Hollywood glossy side waves', 'Crimson velvet slit gown & crystal heels', 'Knows every camera angle and steals every group photo effortlessly.', 'Former entertainment reporter who knows every backstage rumor in town.', 'Get my good side—actually, they all are!'],
  ['willa', 'Willa', 'The Velvet Wit', 'Louisville, KY', 24, 'the_hood_comedian', 'voice_the_hood_comedian_f', 'celeste', '#f97316', 'Chestnut high puff with loose tendrils', 'Warm rust knit set & gold hoop earrings', 'Keeps the confessionals hilarious while clocking every fake alliance.', 'Won three regional comedy showcases before stepping onto reality TV.', 'If I am laughing at your plan, start over!'],
  ['xiomara', 'Xiomara', 'The Salsa Spark', 'Tampa, FL', 25, 'the_flirty_charmer', 'voice_the_flirty_f', 'camille', '#f43f5e', 'Long glossy dark curls with crimson hibiscus clip', 'Coral ruffled silk set & gold stilettos', 'Brings magnetic dance-floor confidence and fearless loyalty.', 'Choreographed tour routines for Latin pop headliners before filming.', 'Keep up with my rhythm or sit the song out!'],
  ['yolanda', 'Yolanda', 'The Iron Velvet', 'Gary, IN', 27, 'the_tough_character', 'voice_the_tough_f', 'kory', '#b91c1c', 'Sleek wrapped top knot', 'Black moto blazer & gold-buckled boots', 'Never starts a fight, but ends every argument in one sentence.', 'Put herself through business school while running a late-night catering crew.', 'Test my patience and find out how short it is!'],
  ['zayna', 'Zayna', 'The Mirage Strategist', 'Scottsdale, AZ', 25, 'the_sneaky_character', 'voice_the_sneaky_mastermind_f', 'monae', '#0284c7', 'Long silk-pressed obsidian hair', 'Sand-gold draped jumpsuit & turquoise cuffs', 'Calm, observant, and three moves ahead of every house coalition.', 'Quietly flipped two rival investors to fund her own skincare launch.', 'While they argue downstairs, I already locked the vote!'],
  ['alessia', 'Alessia', 'The Milanese Flame', 'Hoboken, NJ', 24, 'the_fashionista', 'voice_the_fashionista_f', 'zora', '#db2777', 'Glossy espresso blowout with curtain bangs', 'Tailored rose-pink leather trench & heels', 'Sharp fashion critique and fiery loyalty to her inner circle.', 'Interned under an Italian couture director before opening her own showroom.', 'Good style speaks before you ever open the door!'],
  ['brittany', 'Brittany', 'The Blonde Ambition', 'Fort Worth, TX', 26, 'the_hustler', 'voice_the_hustler_f', 'taliyah', '#ca8a04', 'Honey-platinum voluminous waves', 'Champagne fitted blazer & rhinestone boots', 'Big Texas smile hiding an undefeated deal-making streak.', 'Built a statewide bridal glam empire from a single studio chair.', 'Smile pretty, sign the contract, take the crown!'],
  ['cynthia', 'Cynthia', 'The Executive Whisper', 'Silver Spring, MD', 28, 'the_boss', 'voice_the_boss_f', 'celeste', '#4f46e5', 'Sleek side-parted chestnut bob', 'Midnight-blue silk suit & pearl studs', 'Brings Capitol Hill strategy straight into mansion eliminations.', 'Advised high-profile founders on media pivots before taking center stage.', 'Power never has to yell to be obeyed!'],
  ['daphne', 'Daphne', 'The Velvet Bloom', 'Savannah, GA', 24, 'the_chill_character', 'voice_the_chill_f', 'camille', '#10b981', 'Soft shoulder-grazing honey waves', 'Mint satin slip dress & delicate gold chains', 'Serene presence who unexpectedly becomes the season’s decisive swing vote.', 'Turned a botanical tea bar into a cult-favorite lifestyle brand.', 'Peaceful does not mean asleep at the wheel!'],
  ['erica', 'Erica', 'The Prime-Time Fire', 'Queens, NY', 25, 'the_sassy_girl', 'voice_the_sassy_girl_f', 'kory', '#e11d48', 'High jet-black swoop ponytail', 'Crimson cropped varsity jacket & fitted pants', 'New York pace, razor-sharp clapbacks, zero patience for fake tears.', 'Hosted underground hip-hop panels where nobody escaped tough questions.', 'Save the speech—give me the real story!'],

  // Seasons 21–25 + Deep Reserves (20)
  ['farah', 'Farah', 'The Luminous CEO', 'Anaheim, CA', 27, 'the_boss', 'voice_the_boss_f', 'monae', '#0d9488', 'Glossy dark-chocolate waves', 'Emerald structured cape dress & gold cuffs', 'Next-generation founder who bridges street hustle with executive polish.', 'Secured a national retail rollout while filming her audition tape.', 'We build legacies here—not temporary hype!'],
  ['gisella', 'Gisella', 'The Runway Heir', 'Coral Gables, FL', 25, 'the_fashionista', 'voice_the_fashionista_f', 'zora', '#c026d3', 'Sleek waist-length caramel silk press', 'Orchid satin column dress & crystal sandals', 'Turns every boardroom showcase into a luxury editorial spread.', 'Refused her family’s traditional career path to build an independent fashion label.', 'Elegance is how you win without breaking stride!'],
  ['hannah', 'Hannah', 'The Code Breaker', 'Raleigh, NC', 24, 'the_gamer', 'voice_the_gamer_f', 'taliyah', '#2563eb', 'Curly dark bob with cobalt highlights', 'Cropped silver bomber & structured cargo pants', 'Analyzes house voting math like an undefeated esports analyst.', 'Built an indie creator-analytics tool used by top influencers.', 'Numbers never lie—people do!'],
  ['isabella', 'Isabella', 'The Velvet Crown', 'San Juan, PR', 26, 'the_flirty_charmer', 'voice_the_flirty_f', 'celeste', '#f43f5e', 'Long cascading espresso curls', 'Sunset-coral corset gown & gold hoops', 'Radiant charisma that wins over veterans and newcomers alike.', 'Launched a resort swimwear brand featured on international billboards.', 'Bring warmth to the room and watch every door open!'],
  ['jolene', 'Jolene', 'The Neon Outlaw', 'Austin, TX', 25, 'the_tough_character', 'voice_the_tough_f', 'camille', '#ea580c', 'Copper-red textured waves', 'Fringed black suede jacket & pointed metallic boots', 'Fearless original who refuses to bow to any clique or house hierarchy.', 'Walked away from a bad management deal to own 100% of her masters.', 'No boss above me, no fear behind me!'],
  ['kamilah', 'Kamilah', 'The Crown Strategist', 'Oakland, CA', 27, 'the_neighborhood_og', 'voice_the_og_f', 'kory', '#7c3aed', 'Long sculpted Goddess locs', 'Deep-violet silk kimono blazer & tailored pants', 'Grounded, wise, and razor-sharp whenever someone tries shady politics.', 'Founded a mentorship guild for young women entering entertainment.', 'Stand tall on your principles and the room adjusts!'],
  ['leilani', 'Leilani', 'The Pacific Spark', 'Long Beach, CA', 24, 'the_chill_character', 'voice_the_chill_f', 'monae', '#0ea5e9', 'Waist-length sunlit chestnut waves', 'Aqua draped jumpsuit & shell-gold jewelry', 'Calm coastal vibe that turns laser-focused the moment challenges start.', 'Grew a coastal athleisure line from trunk sales to flagship boutiques.', 'Ride the wave—do not fight the tide!'],
  ['melody', 'Melody', 'The Encore Queen', 'Memphis, TN', 25, 'the_hustler', 'voice_the_hustler_f', 'zora', '#db2777', 'Bouncy honey-brown layered curls', 'Rose-velvet cropped blazer & flared trousers', 'Smooth vocal presence and relentless drive to headline every showcase.', 'Penned hooks for chart-topping R&B artists before stepping into the spotlight.', 'Every scene I enter turns into a hit single!'],
  ['natalia', 'Natalia', 'The Velvet Gambit', 'Chicago, IL', 26, 'the_sneaky_character', 'voice_the_sneaky_mastermind_f', 'taliyah', '#4338ca', 'Razor-sharp black middle-parted bob', 'Obsidian belted trench & stiletto boots', 'Calculated, quiet, and always holding the swing vote when it counts.', 'Studied negotiation theory and treats every dinner as a chess match.', 'Checkmate happens three conversations before you notice!'],
  ['oriana', 'Oriana', 'The Golden Horizon', 'Scottsdale, AZ', 25, 'the_drama_queen', 'voice_the_drama_queen_f', 'celeste', '#f59e0b', 'Glamorous champagne waves', 'Liquid-gold draped mini & matching stilettos', 'Lives for grand entrances, bold speeches, and unforgettable cliffhangers.', 'Arrived via private sprinter with a custom neon sign for her bedroom door.', 'If you are not making headlines, why are you here?'],
  ['paloma', 'Paloma', 'The Dove & Dagger', 'San Antonio, TX', 26, 'the_sassy_girl', 'voice_the_sassy_girl_f', 'camille', '#be185d', 'Glossy jet-black low waves with pearl clip', 'Ivory ruffled blouse & crimson tailored skirt', 'Graceful tone that delivers the sharpest truth bombs in the foyer.', 'Built a bridal couture house while shutting down every copycat online.', 'Soft feathers, sharp claws—pick which side you meet!'],
  ['renata', 'Renata', 'The Velvet Mogul', 'New York, NY', 28, 'the_boss', 'voice_the_boss_f', 'kory', '#1d4ed8', 'Sleek sculpted chignon', 'Royal-blue satin suit & diamond lapel pin', 'Executive poise forged in Manhattan’s toughest media boardrooms.', 'Turned a boutique PR firm into a powerhouse representing top athletes.', 'I do not ask for a seat—I bring my own table!'],
  ['solana', 'Solana', 'The Sunbeam Hustler', 'Los Angeles, CA', 24, 'the_hustler', 'voice_the_hustler_f', 'monae', '#f97316', 'Golden-amber curly halo', 'Tangerine silk co-ord & strappy metallic heels', 'Radiates nonstop creative momentum and turns rivals into collaborators.', 'Launched a viral sun-care line that sold out in twelve hours.', 'Shine so bright they have to squint to hate!'],
  ['trinity', 'Trinity', 'The Triple Threat', 'Atlanta, GA', 25, 'the_tough_character', 'voice_the_tough_f', 'zora', '#dc2626', 'Braided twin-wrap high ponytail', 'Matte-black tailored vest & crimson boots', 'Brains, style, and grit—refuses to let anyone box her into one lane.', 'Mastered styling, directing, and business strategy before turning twenty-five.', 'Three lanes, one queen—try keeping pace!'],
  ['valerie', 'Valerie', 'The Silver Lining', 'Seattle, WA', 26, 'the_chill_character', 'voice_the_chill_f', 'taliyah', '#475569', 'Polished silver-tinted espresso lob', 'Dove-gray cashmere wrap & tailored pants', 'Cool-headed mediator who secretly holds the respect of both sides.', 'Built an independent boutique coffee and pastry brand across the Northwest.', 'Keep your head clear and the crown lands on it!'],
  ['winter', 'Winter', 'The Frost Queen', 'Minneapolis, MN', 24, 'the_fashionista', 'voice_the_fashionista_f', 'celeste', '#0284c7', 'Ice-platinum sleek waist-length hair', 'White faux-shearling cropped coat & metallic pants', 'Cool exterior, killer eye for detail, and zero tolerance for mess.', 'Styled editorial winter lookbooks that went viral across Europe.', 'Stay frosty—drama melts around me!'],
  ['xandra', 'Xandra', 'The Neon Tactician', 'Las Vegas, NV', 25, 'the_gamer', 'voice_the_gamer_f', 'camille', '#9333ea', 'High jet-black ponytail with violet highlights', 'Iridescent plum moto set & platform sneakers', 'Reads house odds like a high-roller table and always cashes out ahead.', 'Organized major creator esports charity tournaments on the Strip.', 'Stack the deck smart and you never need luck!'],
  ['yara', 'Yara', 'The Velvet Visionary', 'Houston, TX', 26, 'the_boss', 'voice_the_boss_f', 'kory', '#059669', 'Glossy waist-length dark curls', 'Emerald double-breasted dress & gold stilettos', 'Turns bold creative visions into sold-out ventures before the season wraps.', 'Scaled an independent architectural staging firm across Texas.', 'Dream big, execute bigger, apologize never!'],
  ['zelda', 'Zelda', 'The Golden Legend', 'New Orleans, LA', 25, 'the_hood_comedian', 'voice_the_hood_comedian_f', 'monae', '#d97706', 'Playful curly bob with gold hair cuffs', 'Mustard satin bomber & fitted denim', 'Quickest wit in the confessional booth and the first to expose a bluff.', 'Turned neighborhood storytelling videos into a sold-out live tour.', 'Come correct or become my next punchline!'],
  ['amira', 'Amira', 'The Sovereign Spark', 'Washington, DC', 27, 'the_neighborhood_og', 'voice_the_og_f', 'zora', '#b45309', 'Regal braided halo with gold thread', 'Bronze draped evening blazer & sleek trousers', 'Walks with quiet royalty and brings real-world gravitas to every episode.', 'Led regional women-in-media summits before stepping into the spotlight.', 'Real queens build bridges and still guard the gate!'],
];

const SEASON_FEATURED_CAST_EXCLUSIONS: Record<number, CharacterId[]> = {
  1: ['carmen', 'jayda', 'saige', 'amara', 'nyx', 'tatiana', 'roxy', 'keisha', 'monique'],
  2: ['brielle', 'carmen', 'amara', 'saige', 'keisha', 'roxy', 'jayda', 'nyx', 'monique'],
  3: ['carmen', 'amara', 'brielle', 'jayda', 'keisha', 'saige', 'nyx', 'monique', 'tatiana', 'roxy'],
  4: ['roxy', 'brielle', 'carmen', 'monique', 'amara', 'keisha', 'saige', 'jayda', 'tatiana'],
  5: ['nyx', 'carmen', 'jayda', 'monique', 'amara', 'saige', 'keisha', 'tatiana', 'roxy'],
  6: ['saige', 'keisha', 'roxy', 'carmen', 'jayda', 'nyx', 'monique', 'amara'],
  7: ['amara', 'carmen', 'jayda', 'saige', 'roxy', 'nyx', 'monique', 'keisha'],
  8: ['lexi', 'tiana', 'valentina', 'diamond', 'saige', 'khalil', 'monique'],
  9: ['khalil', 'lexi', 'tiana', 'valentina', 'trey', 'carmen', 'monique'],
  10: ['trey', 'lexi', 'tiana', 'khalil', 'monique', 'malik'],
  11: ['darius', 'khalil', 'tiana', 'malik', 'trey', 'monique', 'diamond'],
  12: ['diamond', 'darius', 'trey', 'malik', 'khalil', 'monique', 'valentina'],
  13: ['lexi', 'valentina', 'darius', 'khalil', 'trey', 'malik', 'monique'],
  14: ['lexi', 'darius', 'malik', 'khalil', 'carmen', 'saige', 'trey', 'monique', 'zuri'],
  15: ['zuri', 'chanel', 'priya', 'zena', 'monique', 'julian'],
  16: ['zuri', 'julian', 'kenya', 'gisele', 'zari', 'chanel', 'zena', 'monique', 'nasir'],
  17: ['nasir', 'sasha', 'zuri', 'chanel', 'zari', 'kenya', 'monique', 'julian', 'zena', 'priya'],
  18: ['zuri', 'priya', 'chanel', 'nasir', 'kenya', 'zari', 'julian', 'monique', 'zena'],
  19: ['monique', 'carmen', 'lexi', 'zuri', 'saige', 'diamond', 'kenya', 'nasir', 'darius', 'chanel', 'priya', 'julian', 'zena'],
  20: ['monique', 'zuri', 'priya', 'zena', 'chanel', 'carmen', 'saige', 'nasir', 'julian', 'darius', 'lexi', 'diamond', 'keisha', 'gisele', 'zari', 'sasha', 'kenya', 'roxy'],
  21: ['raquel', 'maya', 'carmen', 'amara', 'nyx', 'saige', 'priya'],
  22: ['raquel', 'maya', 'carmen', 'amara', 'nyx', 'saige', 'priya'],
  23: ['raquel', 'maya', 'carmen', 'amara', 'nyx', 'saige', 'priya'],
  24: ['raquel', 'maya', 'carmen', 'amara', 'nyx', 'saige', 'priya'],
  25: ['raquel', 'maya', 'carmen', 'amara', 'nyx', 'saige', 'priya'],
};

const VALID_SEASONS: number[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
  11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  21, 22, 23, 24, 25,
];

const UNIQUE_SEED_BY_ID: Record<string, UniqueNewGirlSeed> = {};
const UNIQUE_NEWCOMER_IDS: CharacterId[] = UNIQUE_NEWCOMER_SEEDS.map((seed) => {
  const cid = `newgirl_${seed[0]}` as CharacterId;
  UNIQUE_SEED_BY_ID[cid] = seed;
  return cid;
});

/**
 * Master pool of 113 completely distinct adult female newcomer IDs:
 * 13 canonical newcomers + 100 brand-new unique newcomers = 113 total (zero repeats across all 25 seasons + 13 reserves).
 */
const MASTER_NEWCOMER_POOL: CharacterId[] = [
  ...CANONICAL_NEWCOMER_POOL,
  ...UNIQUE_NEWCOMER_IDS,
];

const MASTER_NEWCOMER_SET = new Set<CharacterId>(MASTER_NEWCOMER_POOL);

const SEASON_RIVALS: Record<number, CharacterId[]> = {
  1: ['carmen', 'saige', 'nyx', 'keisha'],
  2: ['tiana', 'lexi', 'diamond', 'valentina'],
  3: ['chanel', 'priya', 'zena', 'zuri'],
  4: ['celeste', 'raquel', 'carmen', 'saige'],
};

const SEASON_ALLIES: Record<number, CharacterId[]> = {
  1: ['jayda', 'amara', 'keisha', 'monique'],
  2: ['lexi', 'valentina', 'diamond', 'saige'],
  3: ['zuri', 'priya', 'zena', 'chanel'],
  4: ['simone', 'nia', 'phoenix', 'jordan'],
};

function getEraBucket(seasonNumber: number): 1 | 2 | 3 | 4 {
  if (seasonNumber <= 7) return 1;
  if (seasonNumber <= 14) return 2;
  if (seasonNumber <= 20) return 3;
  return 4;
}

function normalizeSeasonNumber(seasonNumber: number): number {
  const normalized =
    seasonNumber >= 31 && seasonNumber <= 35 ? seasonNumber - 10 : seasonNumber;
  return VALID_SEASONS.includes(normalized)
    ? normalized
    : Math.min(25, Math.max(1, normalized));
}

function buildCanonicalCandidateForSeason(
  charId: CharacterId,
  seasonNumber: number,
  slotNumber: 1 | 2 | 3 | 4
): SeasonNewGirlCandidate {
  const member = CAST_ROSTER[charId] || CAST_ROSTER.camille;
  const era = getEraBucket(seasonNumber);
  const targetRivalId: CharacterId =
    member.initialEnemies[0] || SEASON_RIVALS[era][(slotNumber - 1) % 4];
  const targetAllyId: CharacterId =
    member.initialFriends[0] || SEASON_ALLIES[era][(slotNumber - 1) % 4];

  const seasonLabel =
    seasonNumber >= 21
      ? `The Next Chapter · Season ${seasonNumber}`
      : `Season ${seasonNumber}`;

  const rivalName = CAST_ROSTER[targetRivalId]?.name || 'the frontrunner';
  const allyName = CAST_ROSTER[targetAllyId]?.name || 'her day-one allies';

  return {
    id: member.id,
    seasonNumber,
    slotNumber,
    name: member.name,
    moniker: member.moniker,
    handle: member.handle,
    age: member.age,
    hometown: member.hometown,
    personalityId: member.personalityId,
    voiceProfileId: member.voiceProfileId,
    baseRigId: (member.baseRigId || member.id) as BuiltInCharacterId,
    portraitUrl: member.portraitUrl,
    customOutfitTintHex: null,
    appearanceLabel: member.appearanceSummary,
    hairstyleLabel: member.hairstyle,
    outfitStyleLabel: member.fashionIdentity,
    attitudeSummary: member.attitudeSummary,
    senseOfHumor: member.senseOfHumor,
    personalHistory: member.personalHistory,
    motivation: member.goals,
    secret: member.secrets[0] || `${member.name} arrived with receipts nobody saw coming.`,
    strengths: [
      member.strengths[0] || 'Unshakeable presence',
      member.strengths[1] || 'Sharp strategic instincts',
    ],
    weaknesses: [
      member.weaknesses[0] || 'Refuses to take a back seat',
      member.weaknesses[1] || 'Tests boundaries early',
    ],
    entranceQuote: (() => {
      const rawLine =
        member.auditionConfessionalText ||
        member.catchphrases?.[0] ||
        "I'm here to stand on real business!";
      return rawLine.toLowerCase().includes(member.name.toLowerCase())
        ? rawLine
        : `What's up everybody! I'm ${member.name} from ${member.hometown}, and ${seasonLabel} just leveled up. ${rawLine}`;
    })(),
    entranceStyle:
      member.entranceStyle ||
      `Steps into the Grand Foyer in ${member.fashionIdentity.split('—')[0].trim()} claiming center frame.`,
    catchphrase:
      member.catchphrases?.[0] || `Remember the name ${member.name} when the finale rolls!`,
    storylineArc:
      seasonNumber >= 21
        ? `Joins ${seasonLabel} as a grounded alumni strategist and mentor, clashing early with ${rivalName} while backing ${allyName}.`
        : `Shakes up ${seasonLabel} on arrival by testing ${rivalName} and locking arms with ${allyName} for key votes.`,
    dramaticImpact: {
      targetRivalId,
      rivalryReason: `Sparks immediate friction with ${rivalName} over leadership and house direction.`,
      targetAllyId,
      allianceReason: `Builds an immediate bond with ${allyName} grounded in mutual respect.`,
      houseDramaBonus: 18 + ((seasonNumber + slotNumber) % 7),
      popularityBonus: 18 + ((seasonNumber + slotNumber) % 6),
      initialStanceSummary: `${member.name} (${member.moniker}) brings her signature energy straight into ${seasonLabel}.`,
    },
  };
}

function buildSeededNewGirlCandidate(
  charId: CharacterId,
  seed: UniqueNewGirlSeed,
  seasonNumber: number,
  slotNumber: 1 | 2 | 3 | 4
): SeasonNewGirlCandidate {
  const [
    slug,
    name,
    moniker,
    hometown,
    age,
    personalityId,
    voiceProfileId,
    baseRigId,
    accentHex,
    hairstyle,
    outfit,
    attitude,
    secret,
    catchphrase,
  ] = seed;

  const rigSource = CAST_ROSTER[baseRigId] || CAST_ROSTER.camille;
  const era = getEraBucket(seasonNumber);
  const targetRivalId = SEASON_RIVALS[era][(seasonNumber + slotNumber - 1) % 4];
  const targetAllyId = SEASON_ALLIES[era][(seasonNumber + slotNumber) % 4];
  const rivalName = CAST_ROSTER[targetRivalId]?.name || 'the frontrunner';
  const allyName = CAST_ROSTER[targetAllyId]?.name || 'her day-one allies';
  const seasonLabel =
    seasonNumber >= 21
      ? `The Next Chapter · Season ${seasonNumber}`
      : `Season ${seasonNumber}`;

  // Ensure the rig engine immediately knows this unique newcomer's visual rig alias
  registerCharacterRigAlias(charId, baseRigId);

  const portraitUrl = sanitizeCharacterPortraitUrl(
    charId,
    rigSource.portraitUrl,
    baseRigId,
    name
  );

  return {
    id: charId,
    seasonNumber,
    slotNumber,
    name,
    moniker,
    handle: `@${slug}_b2b`,
    age,
    hometown,
    personalityId,
    voiceProfileId,
    baseRigId,
    portraitUrl,
    customOutfitTintHex: accentHex,
    appearanceLabel: `Glamorous ${hometown} standout wearing ${outfit} with ${hairstyle.toLowerCase()}.`,
    hairstyleLabel: hairstyle,
    outfitStyleLabel: outfit,
    attitudeSummary: attitude,
    senseOfHumor: 'Quick-witted, confident, and never misses a punchline in confessionals.',
    personalHistory: `Born and raised in ${hometown}, ${name} built her own momentum before arriving at ${seasonLabel} ready to shake up the mansion hierarchy.`,
    motivation: `Claim the breakout crown of ${seasonLabel}, lock down major brand leverage, and prove newcomers run the boardroom.`,
    secret,
    strengths: ['Commanding first impression', 'Fearless under spotlight pressure'],
    weaknesses: ['Refuses to play second fiddle', 'Calls out fake alliances immediately'],
    entranceQuote: `What's good everybody! I'm ${name} straight out of ${hometown}, and ${seasonLabel} just got way more interesting. ${catchphrase}`,
    entranceStyle: `Strides through the Grand Foyer doors in ${outfit}, pausing under the chandelier to lock eyes with the entire cast.`,
    catchphrase,
    storylineArc:
      seasonNumber >= 21
        ? `Arrives in ${seasonLabel} as a fresh boardroom force, going toe-to-toe with ${rivalName} while forming a powerhouse partnership with ${allyName}.`
        : `Shakes up ${seasonLabel} on day one by challenging ${rivalName} for house control while teaming up with ${allyName}.`,
    dramaticImpact: {
      targetRivalId,
      rivalryReason: `Challenges ${rivalName} right away for leadership and spotlight control.`,
      targetAllyId,
      allianceReason: `Clicks early with ${allyName} over shared ambition and straight-up loyalty.`,
      houseDramaBonus: 19 + ((seasonNumber + slotNumber) % 7),
      popularityBonus: 18 + ((seasonNumber + slotNumber) % 6),
      initialStanceSummary: `${name} (${moniker}) makes her debut in ${seasonLabel} with zero prior baggage and everything to prove.`,
    },
  };
}

function buildCandidateById(
  charId: CharacterId,
  seasonNumber: number,
  slotNumber: 1 | 2 | 3 | 4
): SeasonNewGirlCandidate {
  const seed = UNIQUE_SEED_BY_ID[charId];
  if (seed) {
    return buildSeededNewGirlCandidate(charId, seed, seasonNumber, slotNumber);
  }
  return buildCanonicalCandidateForSeason(charId, seasonNumber, slotNumber);
}

/**
 * Static disjoint baseline: 25 seasons × 4 slots = 100 completely unique, never-repeating newcomers.
 * Every ID appears in AT MOST ONE season across all 25 seasons.
 */
export const SEASON_NEW_GIRL_CANDIDATES: Record<number, SeasonNewGirlCandidate[]> = {};

(() => {
  const globallyAssigned = new Set<CharacterId>();
  VALID_SEASONS.forEach((seasonNum) => {
    const excluded = new Set<CharacterId>(SEASON_FEATURED_CAST_EXCLUSIONS[seasonNum] || []);
    const picks: CharacterId[] = [];
    for (const cid of MASTER_NEWCOMER_POOL) {
      if (picks.length >= 4) break;
      if (globallyAssigned.has(cid) || excluded.has(cid)) continue;
      picks.push(cid);
      globallyAssigned.add(cid);
    }
    SEASON_NEW_GIRL_CANDIDATES[seasonNum] = picks.map((cid, slotIdx) =>
      buildCandidateById(cid, seasonNum, (slotIdx + 1) as 1 | 2 | 3 | 4)
    );
  });
})();

// ============================================================================
// PERSISTENT usedNewGirls HISTORY (prevents any seasonal newcomer from ever repeating)
// ============================================================================

export function loadUsedNewGirlsHistory(): UsedNewGirlsHistory {
  const empty: UsedNewGirlsHistory = { seasonLineups: {}, enteredHouseIds: [] };
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return empty;
  }
  try {
    const raw = localStorage.getItem(USED_NEW_GIRLS_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return empty;

    const seasonLineups: Record<number, CharacterId[]> = {};
    if (parsed.seasonLineups && typeof parsed.seasonLineups === 'object') {
      Object.entries(parsed.seasonLineups as Record<string, unknown>).forEach(([k, v]) => {
        const sNum = Number(k);
        if (!Number.isFinite(sNum) || !Array.isArray(v)) return;
        const cleaned = Array.from(
          new Set(
            v.filter(
              (id): id is CharacterId =>
                typeof id === 'string' && id.length > 0 && MASTER_NEWCOMER_SET.has(id as CharacterId)
            )
          )
        );
        if (cleaned.length > 0) {
          seasonLineups[sNum] = cleaned.slice(0, 4);
        }
      });
    }

    const enteredHouseIds: CharacterId[] = Array.isArray(parsed.enteredHouseIds)
      ? Array.from(
          new Set(
            parsed.enteredHouseIds.filter(
              (id: unknown): id is CharacterId => typeof id === 'string' && id.length > 0
            )
          )
        )
      : [];

    return { seasonLineups, enteredHouseIds };
  } catch {
    return empty;
  }
}

function saveUsedNewGirlsHistory(history: UsedNewGirlsHistory): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(USED_NEW_GIRLS_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetUsedNewGirlsHistory(): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(USED_NEW_GIRLS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Permanently records a New Girl (and optionally her season's 4-girl lineup) into
 * persistent history so she can never appear again in any future season's newcomer pool.
 */
export function recordSeasonNewGirlEntered(
  seasonNumber: number,
  candidateId: CharacterId,
  lineupIds?: CharacterId[]
): void {
  const s = normalizeSeasonNumber(seasonNumber);
  const history = loadUsedNewGirlsHistory();
  if (candidateId && !history.enteredHouseIds.includes(candidateId)) {
    history.enteredHouseIds.push(candidateId);
  }
  if (lineupIds && lineupIds.length > 0) {
    history.seasonLineups[s] = Array.from(new Set(lineupIds)).slice(0, 4);
  } else if (history.seasonLineups[s] && candidateId && !history.seasonLineups[s].includes(candidateId)) {
    history.seasonLineups[s] = [candidateId, ...history.seasonLineups[s]].slice(0, 4);
  }
  saveUsedNewGirlsHistory(history);
}

/**
 * Looks up any seasonal newcomer candidate by ID across the full 113-girl master pool
 * (for save hydration, episode adaptation, and entrance scenes).
 */
export function findSeasonNewGirlCandidateById(
  candidateId: CharacterId,
  preferredSeasonNumber = 1
): SeasonNewGirlCandidate | undefined {
  if (!candidateId) return undefined;
  const s = normalizeSeasonNumber(preferredSeasonNumber);
  const seasonList = SEASON_NEW_GIRL_CANDIDATES[s] || [];
  const exactInSeason = seasonList.find((c) => c.id === candidateId);
  if (exactInSeason) return exactInSeason;

  for (const sNum of VALID_SEASONS) {
    const match = SEASON_NEW_GIRL_CANDIDATES[sNum]?.find((c) => c.id === candidateId);
    if (match) {
      return preferredSeasonNumber !== match.seasonNumber
        ? buildCandidateById(candidateId, s, match.slotNumber)
        : match;
    }
  }

  if (MASTER_NEWCOMER_SET.has(candidateId)) {
    return buildCandidateById(candidateId, s, 1);
  }

  return undefined;
}

const LEGACY_NEWGIRL_ID_REMAP: Record<string, CharacterId> = {
  newgirl_s01_kamille: 'camille',
  newgirl_s01_breezy: 'kory',
  newgirl_s01_jazmine: 'monae',
  newgirl_s02_india: 'zora',
  newgirl_s02_sienna: 'taliyah',
  newgirl_s02_kendra: 'celeste',
};

/**
 * Resolves any saved Season New Girl ID (including legacy pre-deduplication IDs)
 * cleanly to her permanent unique character identity.
 */
export function resolveCanonicalNewGirlId(rawId?: CharacterId | null): CharacterId | undefined {
  if (!rawId) return undefined;
  if (CAST_ROSTER[rawId]) return rawId;
  if (MASTER_NEWCOMER_SET.has(rawId)) return rawId;
  if (LEGACY_NEWGIRL_ID_REMAP[rawId]) return LEGACY_NEWGIRL_ID_REMAP[rawId];
  if (rawId.startsWith('newgirl_')) {
    const tokens = rawId.split('_');
    const seasonMatch = tokens[1]?.match(/^s(\d+)$/);
    const slotNum = seasonMatch ? Number(seasonMatch[1]) : 1;
    const pool = getSeasonNewGirlCandidates(slotNum);
    return pool[0]?.id || 'camille';
  }
  return rawId;
}

/**
 * Retrieves 4 brand-new, unique candidates for any season (1..25), permanently excluding
 * every character who has already entered the lineup or house in any other season.
 */
export function getSeasonNewGirlCandidates(
  seasonNumber: number,
  pastCastIds?: Iterable<CharacterId>,
  selectedForThisSeasonId?: CharacterId
): SeasonNewGirlCandidate[] {
  const s = normalizeSeasonNumber(seasonNumber);
  const history = loadUsedNewGirlsHistory();

  // Build exclusion set: featured cast for this season + any girl used/seen in OTHER seasons + pastCastIds
  const excluded = new Set<CharacterId>(SEASON_FEATURED_CAST_EXCLUSIONS[s] || []);
  if (pastCastIds) {
    for (const id of pastCastIds) {
      if (id && id !== selectedForThisSeasonId) {
        excluded.add(id);
      }
    }
  }
  Object.entries(history.seasonLineups).forEach(([otherSeasonKey, lineup]) => {
    const otherSeason = Number(otherSeasonKey);
    if (otherSeason !== s) {
      lineup.forEach((cid) => {
        if (cid !== selectedForThisSeasonId) excluded.add(cid);
      });
    }
  });
  history.enteredHouseIds.forEach((cid) => {
    const alreadyInThisSeason =
      cid === selectedForThisSeasonId || history.seasonLineups[s]?.includes(cid);
    if (!alreadyInThisSeason) {
      excluded.add(cid);
    }
  });

  // 1. Reuse this season's already-committed 4-girl lineup if valid & non-colliding
  const savedLineup = history.seasonLineups[s];
  if (
    savedLineup &&
    savedLineup.length === 4 &&
    new Set(savedLineup).size === 4 &&
    savedLineup.every((cid) => MASTER_NEWCOMER_SET.has(cid) && !excluded.has(cid))
  ) {
    return savedLineup.map((cid, idx) =>
      buildCandidateById(cid, s, (idx + 1) as 1 | 2 | 3 | 4)
    );
  }

  // 2. Otherwise start with this season's dedicated disjoint 4-girl slice, preserving any already-selected girl for this season
  const picks: CharacterId[] = [];
  if (selectedForThisSeasonId && MASTER_NEWCOMER_SET.has(selectedForThisSeasonId)) {
    picks.push(selectedForThisSeasonId);
  }

  const staticSlice = (SEASON_NEW_GIRL_CANDIDATES[s] || []).map((c) => c.id);
  for (const cid of staticSlice) {
    if (picks.length >= 4) break;
    if (!excluded.has(cid) && !picks.includes(cid)) {
      picks.push(cid);
    }
  }

  // 3. Fill any remaining slots from the 113-girl master pool (starting with unallocated reserves first)
  if (picks.length < 4) {
    const reservedStartIdx = 100;
    const searchOrder = [
      ...MASTER_NEWCOMER_POOL.slice(reservedStartIdx),
      ...MASTER_NEWCOMER_POOL.slice(0, reservedStartIdx),
    ];
    for (const cid of searchOrder) {
      if (picks.length >= 4) break;
      if (!excluded.has(cid) && !picks.includes(cid)) {
        picks.push(cid);
      }
    }
  }

  // Persist this season's 4-girl lineup so these 4 girls are permanently excluded from all other seasons
  if (picks.length === 4) {
    history.seasonLineups[s] = [...picks];
    saveUsedNewGirlsHistory(history);
  }

  return picks.map((cid, idx) =>
    buildCandidateById(cid, s, (idx + 1) as 1 | 2 | 3 | 4)
  );
}

/**
 * Ensures the selected Season Newcomer candidate exists on CAST_ROSTER without creating
 * a duplicate character identity or overriding an existing permanent face.
 */
export function registerSeasonNewGirl(candidate: SeasonNewGirlCandidate): CastMember {
  const existing = CAST_ROSTER[candidate.id];
  if (existing) {
    if (!existing.featuredSeasons.includes(candidate.seasonNumber)) {
      existing.featuredSeasons = Array.from(
        new Set([...existing.featuredSeasons, candidate.seasonNumber])
      ).sort((a, b) => a - b);
    }
    return existing;
  }

  const resolvedBaseRigId = candidate.baseRigId;
  const resolvedPortraitUrl = sanitizeCharacterPortraitUrl(
    candidate.id,
    candidate.portraitUrl,
    resolvedBaseRigId,
    candidate.name
  );

  registerCharacterRigAlias(candidate.id, resolvedBaseRigId);

  const vp = VOICE_PROFILES[candidate.voiceProfileId] || VOICE_PROFILES.voice_the_boss_f;

  const member: CastMember = {
    id: candidate.id,
    name: candidate.name,
    handle: candidate.handle,
    moniker: candidate.moniker,
    sex: 'female',
    role: 'contestant',
    generation:
      candidate.seasonNumber <= 7
        ? 1
        : candidate.seasonNumber <= 14
          ? 2
          : candidate.seasonNumber <= 20
            ? 3
            : 4,
    debutSeason: candidate.seasonNumber,
    featuredSeasons: [candidate.seasonNumber],
    age: candidate.age,
    hometown: candidate.hometown,
    languages: 'English',
    appearanceSummary: candidate.appearanceLabel,
    skinTone: 'Warm radiant caramel',
    bodyType: 'Curvy glam hourglass',
    hairstyle: candidate.hairstyleLabel,
    fashionIdentity: candidate.outfitStyleLabel,
    attitudeSummary: candidate.attitudeSummary,
    senseOfHumor: candidate.senseOfHumor,
    voiceIdentityLabel: vp.label,
    personalHistory: candidate.personalHistory,
    strengths: [...candidate.strengths],
    weaknesses: [...candidate.weaknesses],
    secrets: [candidate.secret],
    romanticHistory: 'Keeps her private life strictly separate from camera games.',
    catchphrases: [candidate.catchphrase, candidate.entranceQuote],
    initialFriends: [candidate.dramaticImpact.targetAllyId],
    initialEnemies: [candidate.dramaticImpact.targetRivalId],
    portraitUrl: resolvedPortraitUrl,
    accentColor: candidate.customOutfitTintHex || '#ec4899',
    defaultVenue: VenueId.GRAND_FOYER,
    bio: `${candidate.moniker} from ${candidate.hometown}. ${candidate.attitudeSummary}`,
    goals: candidate.motivation,
    likes: ['Loyalty', 'Respect', 'Winning', 'Clean style', 'Good food'],
    dislikes: ['Fake friends', 'Sneaky votes', 'Cold tea', 'Excuses'],
    personalityId: candidate.personalityId,
    voiceProfileId: candidate.voiceProfileId,
    baseFriendship: 55,
    baseRivalry: 35,
    baseTrust: 55,
    baseRespect: 68,
    baseLoyalty: 62,
    baseBusiness: 66,
    baseReputation: 74,
    isCustomCreated: false,
    baseRigId: resolvedBaseRigId,
    customOutfitTintHex: candidate.customOutfitTintHex,
    entranceStyle: candidate.entranceStyle,
    auditionConfessionalText: candidate.entranceQuote,
    auditionShadeText: candidate.secret,
  };

  CAST_ROSTER[candidate.id] = member;
  if (!CAST_IDS.includes(candidate.id)) {
    CAST_IDS.push(candidate.id);
  }

  return member;
}

/**
 * Creates initial relationship state for the selected entrant.
 */
export function buildRelationshipStateForNewGirl(
  candidate: SeasonNewGirlCandidate
): CharacterRelationshipState {
  const existing = CAST_ROSTER[candidate.id];
  return {
    friendship: existing?.baseFriendship ?? 56,
    rivalry: existing?.baseRivalry ?? 32,
    trust: existing?.baseTrust ?? 56,
    respect: existing?.baseRespect ?? 68,
    loyalty: existing?.baseLoyalty ?? 64,
    jealousy: 25,
    romanticInterest: 15,
    businessPartnership: existing?.baseBusiness ?? 64,
    personalResentment: 18,
    familyBond: 20,
    professionalReputation: existing?.baseReputation ?? 72,
    inAlliance: false,
    eliminated: false,
    voiceProfileId: candidate.voiceProfileId,
    personalityId: candidate.personalityId,
    unlockedOutfits: [`fit_${candidate.id}`],
    activeOutfitId: `fit_${candidate.id}`,
  };
}
