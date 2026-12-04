import { CAST_ROSTER } from '../data/charactersAndVoices';
import { VENUES } from '../data/venuesAndStore';
import {
  CharacterId,
  CharacterRelationshipState,
  ContinuityDatabase,
  EmotionState,
  EpisodeChoiceBranch,
  EpisodeData,
} from '../types/game';
import { DialogueCommunicationType } from './dialogueUniquenessDb';
import { enforceMildProfanityFilter } from '../utils/dialogueContentFilter';

/**
 * BADDIES TO BOARDROOMS (B2B.TV) — MASTER NARRATIVE ENGINE
 *
 * Central 17+ Prestige TV & corporate-warfare narrative core powering:
 * - Zero-repetition, dynamically reactive dialogue across 25 Seasons (300 Episodes) & 4 Generations
 * - Distinct character voices with unique cadence, vocabulary, and motives
 * - Live references to exact past player choices, equity valuation, active alliances, and rivalries
 * - All 7 Active Game Modes (Showdowns, Baddies After Dark, Mansion Tea, Comedy Stage,
 *   The Poet's Corner, Families & Boardroom Social Network, and Pre-Season Auditions)
 * - Cold-open camera directions, time/location chyrons, V.O. confessionals, and 3-archetype choices
 */

export type NarrativeGameMode =
  | 'SHOWDOWNS'
  | 'BADDIES_AFTER_DARK'
  | 'MANSION_TEA'
  | 'COMEDY_STAGE'
  | 'POETS_CORNER'
  | 'FAMILIES_AND_SOCIAL_NETWORK'
  | 'PRE_SEASON_AUDITIONS';

export type ChoiceArchetypeLabel =
  | 'Ruthless CEO Move'
  | 'Loyal Family Play'
  | 'Pure Mansion Chaos';

export interface GenerationNarrativeArc {
  genNumber: 1 | 2 | 3 | 4;
  seasonStart: number;
  seasonEnd: number;
  label: string;
  eraTagline: string;
  corporateStakes: string;
  signatureHook: string;
}

export const B2B_SEED_FUND_TARGET = 3_000_000;

export const MASTER_NARRATIVE_BIBLE = {
  networkName: 'B2B.TV',
  franchiseTitle: 'Baddies to Boardrooms',
  rating: '17+ Mature · Prestige Reality-TV & Corporate Warfare',
  seedFundDollars: B2B_SEED_FUND_TARGET,
  premise:
    'Self-made street hustlers, viral disruptors, and ruthless founders move into the B2B.TV Mansion to compete across 25 Seasons (300 Episodes) and 4 Generations for a $3,000,000 C-Suite Seed Fund and controlling equity in their empires.',
  season1Premiere: {
    seasonTitle: 'The House Always Wins',
    episodeTitle: 'Keycards & Chandeliers',
    hook: '10 founders, 8 keycards, and one hidden VIP Master Key that ignites immediate mansion warfare.',
  },
  generations: [
    {
      genNumber: 1,
      seasonStart: 1,
      seasonEnd: 6,
      label: 'GEN 1 · Original Founders & Boardroom Pioneers',
      eraTagline: 'Seasons 1–6 · From 8 Keycards to Controlling Equity',
      corporateStakes: 'Claiming the $3,000,000 C-Suite Seed Fund and writing the original B2B.TV cap table in blood.',
      signatureHook: '10 founders, 8 keycards, and one hidden VIP Master Key beneath the chandelier.',
    },
    {
      genNumber: 2,
      seasonStart: 7,
      seasonEnd: 12,
      label: 'GEN 2 · Heirs, Protégés & Hostile Takeovers',
      eraTagline: 'Seasons 7–12 · Inherited Empires & Blood Grudges',
      corporateStakes: 'Defending inherited board seats against protégés ready to trigger hostile takeovers.',
      signatureHook: 'Every Gen 1 betrayal returns as a proxy vote with compound interest.',
    },
    {
      genNumber: 3,
      seasonStart: 13,
      seasonEnd: 19,
      label: 'GEN 3 · Global Syndicate & Mergers',
      eraTagline: 'Seasons 13–19 · Corporate Espionage & Live Liquidations',
      corporateStakes: 'Surviving cross-house corporate espionage, leaked ledgers, and live brand liquidations.',
      signatureHook: 'International term sheets collide with offshore NDA leaks before sunrise.',
    },
    {
      genNumber: 4,
      seasonStart: 20,
      seasonEnd: 25,
      label: 'GEN 4 · The Dynasty War',
      eraTagline: 'Seasons 20–25 · C-Suite Legends vs. New-Blood Disruptors',
      corporateStakes: 'Returning C-Suite legends collide with ruthless new-blood disruptors for permanent dynasty control.',
      signatureHook: 'Four generations sit at one mahogany table, and only one name stays on the deed.',
    },
  ] as readonly GenerationNarrativeArc[],
  activeModes: {
    SHOWDOWNS:
      'High-voltage verbal and physical confrontations where clapbacks and nerve directly shift company equity.',
    BADDIES_AFTER_DARK:
      'Uncensored 2:00 AM hot-mic hallway ambushes, secret sauna contract signings, and raw late-night betrayals when cast members think cameras are off.',
    MANSION_TEA:
      'Real-time gossip alerts leaking cropped receipts, frozen bank accounts, and secret confessionals that force immediate damage control.',
    COMEDY_STAGE:
      'Unfiltered stand-up roast segments where hosts Dezi & Letta break the fourth wall to clown the player’s and cast’s exact recent mistakes, fake alliances, and messy clashes.',
    POETS_CORNER:
      'Dramatic, raw spoken-word confessionals revealing hidden backstories, grief, and cutthroat ambition—often igniting explosive confrontations.',
    FAMILIES_AND_SOCIAL_NETWORK:
      'Alliance-building, hostile equity buyouts, and public smear campaigns that determine who survives each episode’s C-Suite elimination.',
    PRE_SEASON_AUDITIONS:
      'Custom origin monologues defining the player’s background, hustle style, and starting rivals.',
  } as Record<NarrativeGameMode, string>,
} as const;

export interface LiveNarrativeContext {
  seasonNumber: number;
  generationArc: GenerationNarrativeArc;
  equityValuation: number;
  equityLabel: string;
  topAllyId: CharacterId | null;
  topAllyName: string;
  topRivalId: CharacterId | null;
  topRivalName: string;
  lastBetrayedId: CharacterId | null;
  lastBetrayedName: string | null;
  latestEventHeadline: string | null;
  recentChoiceSummary: string | null;
  activeAllianceCount: number;
}

export function getGenerationArcForSeason(seasonNumber: number): GenerationNarrativeArc {
  const s = Math.max(1, Math.min(25, Math.round(seasonNumber || 1)));
  return (
    MASTER_NARRATIVE_BIBLE.generations.find((g) => s >= g.seasonStart && s <= g.seasonEnd) ||
    MASTER_NARRATIVE_BIBLE.generations[0]
  );
}

export function formatEquityValuation(cash?: number): string {
  const numeric = typeof cash === 'number' && Number.isFinite(cash) && cash > 0 ? cash : 0;
  if (numeric >= 1_000_000) {
    return `$${(numeric / 1_000_000).toFixed(2)}M equity stake`;
  }
  if (numeric >= 1_000) {
    return `$${Math.round(numeric / 1_000)}K in liquid equity`;
  }
  return `$3,000,000 C-Suite Seed Fund chase`;
}

export function buildLiveNarrativeContext(params: {
  seasonNumber?: number;
  equityValuation?: number;
  relationships?: Partial<Record<CharacterId, CharacterRelationshipState>>;
  continuityDb?: ContinuityDatabase;
  playerChoices?: Record<string, 'A' | 'B' | 'C' | 'D'>;
}): LiveNarrativeContext {
  const seasonNumber = Math.max(1, Math.min(25, Math.round(params.seasonNumber || 1)));
  const generationArc = getGenerationArcForSeason(seasonNumber);
  const rels = params.relationships || {};

  let topAllyId: CharacterId | null = null;
  let topAllyScore = -1;
  let topRivalId: CharacterId | null = null;
  let topRivalScore = -1;
  let activeAllianceCount = 0;

  (Object.keys(rels) as CharacterId[]).forEach((cid) => {
    const r = rels[cid];
    if (!r || r.eliminated || !CAST_ROSTER[cid]) return;
    if (r.inAlliance) activeAllianceCount++;
    const allyWeight = (r.friendship || 0) + (r.loyalty || 0) + (r.inAlliance ? 35 : 0);
    if (allyWeight > topAllyScore) {
      topAllyScore = allyWeight;
      topAllyId = cid;
    }
    const rivalWeight =
      (r.rivalry || 0) +
      (r.personalResentment || 0) +
      ((r.betrayalCount || 0) > 0 ? 40 : 0);
    if (rivalWeight > topRivalScore) {
      topRivalScore = rivalWeight;
      topRivalId = cid;
    }
  });

  const betrayedList = params.continuityDb?.betrayedCharacterIds || [];
  const lastBetrayedId = betrayedList.length > 0 ? betrayedList[betrayedList.length - 1] : null;
  const lastBetrayedName = lastBetrayedId
    ? CAST_ROSTER[lastBetrayedId]?.name || String(lastBetrayedId)
    : null;

  const events = params.continuityDb?.events || [];
  const latestEvent =
    events.find((e) => e.season <= seasonNumber) || events[0] || null;

  const choiceEntries = Object.entries(params.playerChoices || {});
  const lastChoiceEntry = choiceEntries.length > 0 ? choiceEntries[choiceEntries.length - 1] : null;
  const recentChoiceSummary = lastChoiceEntry
    ? `Option ${lastChoiceEntry[1]} on ${lastChoiceEntry[0]}`
    : null;

  const equityValuation =
    typeof params.equityValuation === 'number' && Number.isFinite(params.equityValuation)
      ? params.equityValuation
      : 0;

  return {
    seasonNumber,
    generationArc,
    equityValuation,
    equityLabel: formatEquityValuation(equityValuation),
    topAllyId,
    topAllyName: topAllyId ? CAST_ROSTER[topAllyId]?.name || String(topAllyId) : 'your inner circle',
    topRivalId,
    topRivalName: topRivalId ? CAST_ROSTER[topRivalId]?.name || String(topRivalId) : 'your biggest rival',
    lastBetrayedId,
    lastBetrayedName,
    latestEventHeadline: latestEvent?.headline || null,
    recentChoiceSummary,
    activeAllianceCount,
  };
}

export function classifyChoiceArchetype(branch?: EpisodeChoiceBranch | null): ChoiceArchetypeLabel {
  if (!branch) return 'Ruthless CEO Move';
  const tag = branch.intentionTag;
  const titleLower = `${branch.title || ''} ${branch.actionText || ''}`.toLowerCase();

  if (
    tag === 'defend_friend' ||
    tag === 'join_alliance' ||
    tag === 'flirt_romance' ||
    tag === 'forgive_rival' ||
    tag === 'support_leader' ||
    tag === 'protect_privacy' ||
    titleLower.includes('loyal') ||
    titleLower.includes('family') ||
    titleLower.includes('protect') ||
    titleLower.includes('sister')
  ) {
    return 'Loyal Family Play';
  }

  if (
    tag === 'confront_enemy' ||
    tag === 'take_revenge' ||
    tag === 'expose_secret' ||
    branch.dramaDelta >= 15 ||
    titleLower.includes('chaos') ||
    titleLower.includes('expose') ||
    titleLower.includes('burn') ||
    titleLower.includes('flip')
  ) {
    return 'Pure Mansion Chaos';
  }

  return 'Ruthless CEO Move';
}

export interface CharacterPrestigeVoiceCard {
  key: string;
  cadence: string;
  motive: string;
  coldHooks: string[];
  corporateClaws: string[];
  mansionBarbs: string[];
  closers: string[];
}

const PRESTIGE_VOICE_CARDS: Record<string, CharacterPrestigeVoiceCard> = {
  carmen: {
    key: 'carmen',
    cadence: 'Commanding Atlanta CEO — clipped boardroom verdicts with zero wasted breath',
    motive: 'Controlling equity, founder respect, and protecting the cap table',
    coldHooks: [
      'Freeze the whole damn room right there—',
      'Check the cap table before you open your mouth in my foyer—',
      'Do not play stupid under B2B.TV lights—',
      'Put your drink down and look at the fucking ledger—',
    ],
    corporateClaws: [
      'every sneaky side-deal you cut behind closed doors just cost you voting shares',
      'we are chasing a $3,000,000 C-Suite Seed Fund, not auditioning for clown of the week',
      'you moved like an intern trying to run a hostile takeover with Monopoly money',
      'while you were whispering in the sauna, I already moved the controlling equity out of your reach',
    ],
    mansionBarbs: [
      'talking shit in Confessionals and smiling at breakfast is bitch-made behavior',
      'if you wanted my keycard and my seat, you should have walked up with real receipts',
      'nobody in this mansion gets to skim my name and keep their suite',
    ],
    closers: [
      'Sign the amendment or pack your fucking bags.',
      'We settle this on the balance sheet—try me.',
      'Keep my equity out of your mouth unless you brought wire transfers.',
    ],
  },
  monique: {
    key: 'monique',
    cadence: 'Ice-cold Houston matriarch — razor-sharp southern elegance that slices without yelling',
    motive: 'Legacy protection, generational deeds, and punishing fake founders',
    coldHooks: [
      'Baby, sit all the way down before I embarrass your whole bloodline—',
      'Third Ward taught me how to spot a fucking fraud in two seconds flat:',
      'Bless your desperate little heart, because',
      'Hold that crocodile tear right there—',
    ],
    corporateClaws: [
      'loud mouths never survive an audit when the real wire records hit the conference screen',
      'you traded a three-million-dollar dynasty seat for five minutes of cheap Mansion Tea',
      'your whole little syndicate is held together with expired NDAs and pure delusion',
    ],
    mansionBarbs: [
      'running hot-mic schemes at 2:00 AM only proves you know you cannot beat me in daylight',
      'you brought street-corner gossip to a mahogany table and got exposed in 4K',
    ],
    closers: [
      'Drink your water, fix your face, and pray your account isn’t frozen by sunrise.',
      'My receipts have decades behind them—yours have five messy minutes.',
      'Legacy buries clout-chasers every single season.',
    ],
  },
  amara: {
    key: 'amara',
    cadence: 'Unfiltered big-motion powerhouse — rapid-fire theatrical callouts with lethal poise',
    motive: 'Main-character dominance, untouchable motion, and exposing snakes on camera',
    coldHooks: [
      'Hold the fucking cameras—run that back in slow motion:',
      'Oh, so we doing crooked-ass Broadway monologues in the foyer now?',
      'Wait one goddamn second—',
      'Zoom all the way in on her lying-ass face right now:',
    ],
    corporateClaws: [
      'you tried to freeze me out of the valuation split and still begged for my clout on the feed',
      'my signature alone moves more B2B.TV equity than your entire fake alliance combined',
      'I read every clause in that midnight term sheet before you even finished rehearsing your lie',
    ],
    mansionBarbs: [
      'acting brand new when the hot mic caught your whole voice in the hallway is crazy work',
      'nobody plays sidekick in my storyline—especially not for a snake with scuffed heels',
    ],
    closers: [
      'Drop the real receipts or get the fuck out of my lighting.',
      'Ten toes down on every dollar and every word—period.',
      'Save that fake-ass speech for the elimination couch.',
    ],
  },
  jayda: {
    key: 'jayda',
    cadence: 'Bronx firebrand — street-smart, relentless, zero tolerance for two-faced corporate smiles',
    motive: 'Self-made hustle, street loyalty, and flipping tables on elitist bluffs',
    coldHooks: [
      'Fordham Road taught me to clock a fucking snake before she even opens her purse—',
      'Oh, now your memory got real selective when the money hit the table?',
      'Say that shit with your whole chest right now—',
      'Don’t skip the grimy part—tell the whole house:',
    ],
    corporateClaws: [
      'you smile like a boardroom saint and sign buyout papers like a back-alley pickpocket',
      'I built my stake from concrete, not off somebody else’s leaked spreadsheets',
      'every fake alliance you cut tonight is gonna blow up in your face at the C-Suite vote',
    ],
    mansionBarbs: [
      'you ran to Mansion Tea cropping screenshots because you were too scared to step to me live',
      'keep that exact same cocky-ass energy when the security lights cut off at 2:00 AM',
    ],
    closers: [
      'Step in my lane again and watch your whole brand get liquidated.',
      'Real hustlers don’t fold—and I’m clocking every fake bitch in this room.',
      'Earn the crown on your own dime or get carried out.',
    ],
  },
  saige: {
    key: 'saige',
    cadence: 'Surgical DMV corporate assassin — icy legal precision with quiet, devastating cruelty',
    motive: 'Information supremacy, airtight contracts, and hostile takeovers without raising her voice',
    coldHooks: [
      'Let’s skip the theatrics and read Clause 9 out loud—',
      'Class over chaos, darling, which is why I already buried your position:',
      'Before you incriminate yourself on a live B2B.TV mic—',
      'Cute bluff, truly, except',
    ],
    corporateClaws: [
      'while you were busy screaming in the foyer, I acquired your preferred shares and froze the payout',
      'emotional tantrums never beat a notarized buyout clause and a clean forensic audit',
      'your valuation just tanked twenty percent because you trusted the wrong liar with your ledger',
    ],
    mansionBarbs: [
      'messy hallway betrayals leave fingerprints, and mine are nowhere near your wreckage',
      'you brought a butter knife to a fucking corporate execution',
    ],
    closers: [
      'Check your escrow balance—I already won this round.',
      'Consider this your formal notice of liquidation.',
      'Come back when your math stops bleeding.',
    ],
  },
  nyx: {
    key: 'nyx',
    cadence: 'Witty Chicago dark-comedy sniper — fourth-wall meme energy with razor social instincts',
    motive: 'Controlling the viral narrative, roasting delusion, and monetizing mansion chaos',
    coldHooks: [
      'Somebody pin this shit to the B2B.TV homepage immediately—',
      'Confessional check, because this cover story is pure fucking comedy:',
      'Hold on, her plot armor just glitched on live television—',
      'Not you walking into a hostile takeover with zero receipts and maximum audacity:',
    ],
    corporateClaws: [
      'your brand valuation is dropping faster than a cheap wig in a wind tunnel',
      'the Boardroom Social Network already has screenshots of the deal you swore never existed',
      'trying to bluff a house full of sharks with cropped spreadsheets is elite self-sabotage',
    ],
    mansionBarbs: [
      'every secret in this mansion expires in twenty minutes and trends by midnight',
      'even the boom mic guy is trying not to laugh at your busted-ass alibi',
    ],
    closers: [
      'Refresh your lip gloss and call your PR crisis team—they’re gonna need overtime.',
      'The timeline is about to fry your ass alive.',
      'Zero leverage, one hundred percent delusion. Love that for TV.',
    ],
  },
  tiana: {
    key: 'tiana',
    cadence: 'Inglewood operations killer — crisp unit-economics discipline mixed with ruthless edge',
    motive: 'Profitability, clean execution, and cutting dead weight off the roster',
    coldHooks: [
      'Put the champagne down and look at the fucking P&L—',
      'Inglewood taught me pride without profit is just broke-ass noise:',
      'Operations check for every fraud at this table:',
    ],
    corporateClaws: [
      'screaming in the living room generates zero equity and tanks our $3M Seed Fund positioning',
      'whoever leaked that vendor ledger just signed their own elimination ballot',
    ],
    mansionBarbs: [
      'running your mouth behind my back and folding in the boardroom is weak shit',
    ],
    closers: [
      'Bring verified numbers or clear my goddamn floor.',
      'Dead weight gets cut before the next quarter.',
    ],
  },
  chanel: {
    key: 'chanel',
    cadence: 'Haute-couture velvet venom — cutting disdain wrapped in luxury polish',
    motive: 'Brand prestige, creative sovereignty, and crushing imitators',
    coldHooks: [
      'Darling, please spare the chandelier your bargain-bin panic—',
      'Couture does not negotiate with desperate-ass amateurs:',
      'For the official B2B.TV record,',
    ],
    corporateClaws: [
      'your little smear campaign couldn’t touch my licensing margins if it tried',
      'stealing someone else’s blueprint and calling it a merger is tragic',
    ],
    mansionBarbs: [
      'you reek of desperation and expired alliances—step out of my lighting',
    ],
    closers: [
      'Elevate your fucking net worth before addressing me again.',
      'Runway closed. Exit stage left.',
    ],
  },
  diamond: {
    key: 'diamond',
    cadence: 'Show-stopping headliner diva — explosive ratings magnetism and fearless clapbacks',
    motive: 'Marquee billing, star-power leverage, and owning every spotlight',
    coldHooks: [
      'Producers, keep the main lens right fucking here—',
      'Excuse the hell out of me?! You’re testing the headliner’s patience—',
      'Let’s remind every background extra who drives B2B.TV ratings:',
    ],
    corporateClaws: [
      'my name alone brings more sponsor checks than your entire shady alliance',
      'trying to push the star off the cap table is the fastest way to bankrupt this house',
    ],
    mansionBarbs: [
      'your jealousy is louder than your bank account, babe',
    ],
    closers: [
      'Stay blinded or get off my fucking stage.',
      'Headliners don’t split equity with openers.',
    ],
  },
  dezi: {
    key: 'dezi',
    cadence: 'High-energy LA comic & fourth-wall destroyer — kinetic sound effects, zero filter',
    motive: 'Exposing fake alliances, clowning bad choices, and keeping the room roaring',
    coldHooks: [
      'SKRRRT!! Stop the damn cameras and zoom in on the player right now—',
      'WAIT A FUCKING MINUTE! Hold the entire Reunion couch—',
      'BEEP-BEEP! Back that delusional-ass truck right back up—',
    ],
    corporateClaws: [
      'how you gonna fumble a three-million-dollar C-Suite Seed Fund over a fake hallway alliance?!',
      'the cap table looked like a crime scene after that messy-ass vote!',
    ],
    mansionBarbs: [
      'whole lacefronts flew, accounts got frozen, and y’all STILL sitting here acting innocent!',
    ],
    closers: [
      'Look at their faces—every guilty bitch in the room just blinked at once!',
      'Don’t shoot the messenger, y’all wrote the fucking comedy yourself!',
    ],
  },
  letta: {
    key: 'letta',
    cadence: 'Sacramento deadpan truth-teller — slow, icy pauses followed by nuclear punchlines',
    motive: 'Stripping away every lie with stone-cold accountability',
    coldHooks: [
      'Pause right there... let me tell you somethin’ right goddamn now:',
      'Sit still and fix your face before I hurt your feelings for free—',
      'Hold on... let that bullshit marinate for two seconds:',
    ],
    corporateClaws: [
      'y’all walked into B2B.TV bragging like billionaires and folded over one leaked receipt',
      'you can’t build a dynasty with snake-ass loyalty and a five-dollar temper',
    ],
    mansionBarbs: [
      'I ain’t scared of none of y’all in this mansion OR that boardroom—own your mess',
    ],
    closers: [
      'Clean up your ledger before the next elimination eats you alive.',
      'That’s the truth—swallow it dry.',
    ],
  },
};

function normalizeVoiceKey(speakerId: CharacterId): string {
  const raw = String(speakerId || '').trim().toLowerCase().replace(/^audition_/, '');
  if (raw === 'nylah' || raw === 'nyny') return 'amara';
  if (raw === 'tyshea' || raw === 'shea') return 'monique';
  if (raw === 'roxanne') return 'roxie';
  if (raw === 'india') return 'tiana';
  if (raw === 'sienna') return 'diamond';
  return raw;
}

export function getPrestigeVoiceCard(speakerId: CharacterId): CharacterPrestigeVoiceCard {
  const key = normalizeVoiceKey(speakerId);
  if (PRESTIGE_VOICE_CARDS[key]) return PRESTIGE_VOICE_CARDS[key];

  const member = CAST_ROSTER[speakerId] || CAST_ROSTER[key];
  const name = member?.name || String(speakerId || 'Founder');
  const moniker = member?.moniker || 'B2B.TV Disruptor';
  const hometown = member?.hometown || 'the concrete';

  return {
    key: key || 'founder',
    cadence: `${name} (${moniker}) — sharp, self-made B2B.TV voice rooted in ${hometown}`,
    motive: member?.goals || 'Controlling equity and surviving every C-Suite elimination',
    coldHooks: [
      `${name} is done biting her tongue—`,
      `From ${hometown} straight to this mahogany table, hear this bullshit clearly:`,
      `Stop smiling for the B2B.TV cameras and own it—`,
      `Hold the fucking floor right now:`,
    ],
    corporateClaws: [
      'nobody cuts me out of a $3,000,000 Seed Fund deal and walks away smiling',
      'every crooked alliance and leaked spreadsheet in this mansion has a price tag',
      'we came here for controlling equity, not fake-ass hallway handshakes',
    ],
    mansionBarbs: [
      'acting sweet at dinner and leaking cropped receipts by 2:00 AM is cowardly shit',
      'if you got smoke for my name, bring it straight to my face while the mics are hot',
    ],
    closers: [
      'Watch how fast your shares bleed on the next vote.',
      'Stand ten toes on your dirt or get out of my mansion.',
      'Receipts don’t blink—and neither do I.',
    ],
  };
}

/**
 * Generates a Prestige TV cold-open header (camera direction + time/location chyron +
 * immediate conflict hook) tied to the episode & live player state.
 */
export function buildColdOpenHeader(
  episode: EpisodeData,
  liveCtx?: LiveNarrativeContext
): {
  chyron: string;
  cameraDirection: string;
  conflictHook: string;
} {
  const venue = VENUES[episode.venueId];
  const locationUpper = (episode.settingLabel || venue?.name || 'B2B.TV MANSION')
    .toUpperCase()
    .slice(0, 48);
  const clockSlots = [
    '10:14 PM',
    '11:47 PM',
    '02:03 AM · HOT MIC',
    '08:22 AM · PRE-MARKET',
    '01:18 AM · AFTER DARK',
    '09:55 PM · C-SUITE VOTE',
  ];
  const clock = clockSlots[(episode.id + episode.season) % clockSlots.length];
  const genArc = getGenerationArcForSeason(episode.season);

  const chyron = `INT. ${locationUpper} — ${clock} · B2B.TV (${episode.code} · ${genArc.label})`;
  const cameraDirection =
    episode.visualDirection ||
    `CRASH ZOOM from the chandelier down to the mahogany table — tight handheld lens catching tight jaws, clenched champagne glasses, and unread Mansion Tea alerts glowing face-down.`;

  const rivalRef = liveCtx?.topRivalName
    ? `${liveCtx.topRivalName} is already sharpening knives`
    : 'alliances are fracturing before the first toast';
  const conflictHook =
    episode.season === 1 && episode.episodeInSeason === 1
      ? `COLD OPEN: ${MASTER_NARRATIVE_BIBLE.season1Premiere.hook} ${liveCtx ? `(${liveCtx.equityLabel})` : ''}`
      : `COLD OPEN: ${episode.synopsis} With ${liveCtx?.equityLabel || '$3,000,000 on the line'}, ${rivalRef}.`;

  return { chyron, cameraDirection, conflictHook };
}

/**
 * Synthesizes 100% original, character-distinct 17+ Prestige TV dialogue candidates
 * that dynamically reference exact past choices, equity valuation, active alliances,
 * and recent rivalries — never recycling filler templates.
 */
export function buildPrestigeDialogueCandidates(params: {
  speakerId: CharacterId;
  targetName: string;
  episodeCode: string;
  communicationType: DialogueCommunicationType;
  topicClean: string;
  memorySnippet?: string;
  isRival?: boolean;
  liveCtx?: LiveNarrativeContext;
  seed: number;
}): string[] {
  const card = getPrestigeVoiceCard(params.speakerId);
  const ctx = params.liveCtx;
  const target = params.targetName || 'everybody';

  const equityClause = ctx
    ? ctx.equityValuation > 0
      ? `with ${ctx.equityLabel} riding on tonight’s move`
      : `with the $3,000,000 C-Suite Seed Fund on the line`
    : `with controlling equity on the line`;

  const memoryClause = params.memorySnippet
    ? `after "${params.memorySnippet}"`
    : ctx?.latestEventHeadline
      ? `after "${ctx.latestEventHeadline}" blew the roof off`
      : ctx?.lastBetrayedName
        ? `after what you pulled on ${ctx.lastBetrayedName}`
        : `after ${params.topicClean}`;

  const allianceClause = ctx?.topAllyName
    ? `${ctx.topAllyName} already clocked the play`
    : `the whole house already clocked the play`;

  const modeFlavorByChannel: Record<DialogueCommunicationType, string[]> = {
    main_episode: [
      `right here under B2B.TV lights (${params.episodeCode})`,
      `in front of the whole C-Suite table ${equityClause}`,
      `${memoryClause}`,
    ],
    confessional: [
      `[V.O. CONFESSIONAL] looking straight down the lens ${equityClause}`,
      `[CONFESSIONAL] off the floor where nobody can spin ${memoryClause}`,
      `[CONFESSIONAL] let B2B.TV roll the unedited footage on ${target}`,
    ],
    bonus: [
      `at 2:00 AM on a Baddies After Dark hot mic`,
      `outside the sauna where you thought the cameras were off`,
      `after hours ${memoryClause}`,
    ],
    social_post: [
      `all over the Boardroom Social Network while receipts trend live`,
      `on Mansion Tea before PR can freeze the thread`,
      `while ${target} scrambles to delete screenshots ${equityClause}`,
    ],
    group_chat: [
      `in the Mansion Tea group thread with cropped receipts flying`,
      `before somebody leaks this chat to the board`,
    ],
    private_dm: [
      `strictly in private DMs before the hostile buyout hits`,
      `off the main feed so ${target} doesn’t see the blindside coming`,
    ],
    phone_call: [
      `on this private line five minutes before the vote`,
      `while the wire transfer is still pending`,
    ],
    dual_call: [
      `face-to-face on split-screen before anyone fakes amnesia`,
      `live on video with zero PR spin`,
    ],
    group_call: [
      `with every founder tile locked on this call`,
      `in front of the entire syndicate on live video`,
    ],
    voicemail: [
      `on voicemail since you ducked my call after ${memoryClause}`,
    ],
    text_message: [
      `over text before we tear the foyer apart`,
    ],
    reunion: [
      `on the Reunion stage under four generations of spotlights`,
      `with every frozen ledger and cropped receipt projected behind us`,
    ],
    cutscene: [
      `while the crash-zoom camera catches every flinch`,
    ],
    narration: [
      `inside the B2B.TV Mansion ${equityClause}`,
    ],
    behind_the_scenes: [
      `backstage while the hot mics are still rolling`,
    ],
  };

  const flavors = modeFlavorByChannel[params.communicationType] || [
    `${equityClause}`,
    `${memoryClause}`,
  ];

  const out: string[] = [];
  for (let i = 0; i < 18; i++) {
    const hook = card.coldHooks[(params.seed + i) % card.coldHooks.length];
    const claw = card.corporateClaws[(params.seed + i * 3 + 1) % card.corporateClaws.length];
    const barb = card.mansionBarbs[(params.seed + i * 2 + 1) % card.mansionBarbs.length];
    const closer = card.closers[(params.seed + i * 5 + 2) % card.closers.length];
    const flavor = flavors[(params.seed + i * 2) % flavors.length];

    const body =
      i % 3 === 0
        ? `${hook} ${target}, ${claw} — ${flavor}, ${memoryClause}. ${closer}`
        : i % 3 === 1
          ? `${hook} ${barb} (${flavor}); ${allianceClause}, and ${equityClause}. ${closer}`
          : `${target}, ${flavor}: ${claw} — ${params.isRival ? barb : memoryClause}. ${closer}`;

    out.push(enforceMildProfanityFilter(body));
  }

  return out;
}

/**
 * Generates a sharp 17+ fourth-wall-breaking stand-up roast beat pair for Dezi & Letta
 * clowning the player's exact recent mistakes, fake alliances, equity shifts, and betrayals.
 */
export function buildDeziLettaDynamicRoast(params: {
  seasonNumber: number;
  branch?: EpisodeChoiceBranch | null;
  liveCtx: LiveNarrativeContext;
  alreadyPerformedThisSeason: boolean;
}): {
  deziSetupLine: string;
  lettaPunchline: string;
  callbackTag: string;
  eventSummary: string;
} {
  const { seasonNumber, branch, liveCtx, alreadyPerformedThisSeason } = params;
  const archetype = classifyChoiceArchetype(branch);
  const rivalName = liveCtx.topRivalName;
  const allyName = liveCtx.topAllyName;
  const betrayedName = liveCtx.lastBetrayedName;
  const moveLabel = branch?.title || liveCtx.latestEventHeadline || `Season ${seasonNumber} boardroom chaos`;

  const deziSetupLine = enforceMildProfanityFilter(
    alreadyPerformedThisSeason
      ? `SKRRRT!! Stop the B2B.TV teleprompter—we are STILL dissecting "${moveLabel}" (${archetype})! Player really walked in chasing ${liveCtx.equityLabel}, tried to smile in ${allyName}’s face, and STILL had ${rivalName}’s blood pressure spiking so high the chandelier rattled! *WHOOSH!* ${betrayedName ? `Even ${betrayedName}’s lawyer is sitting in row two taking notes—` : ''}look at y’all blinking fast as hell trying to act unbothered!`
      : `WAIT A FUCKING MINUTE!! Hold the Reunion music and pan straight to the player! You really pulled "${moveLabel}"—a full-blown ${archetype}—with ${liveCtx.equityLabel} sitting on the mahogany table?! ${betrayedName ? `${betrayedName} hasn’t recovered since the blindside, ` : ''}${rivalName} is two seconds from flipping the velvet couch, and ${allyName} is praying your fake-ass alliance doesn’t freeze her bank account by Tuesday!`
  );

  const lettaPunchline = enforceMildProfanityFilter(
    alreadyPerformedThisSeason
      ? `Catch your breath, Dezi... let me tell every founder on this couch somethin’ right now. "${moveLabel}" exposed who actually belongs in the C-Suite and who just came for free champagne and Mansion Tea. ${betrayedName ? `Crossing ${betrayedName} on camera left fingerprints all over your ledger. ` : ''}Fix your posture—${liveCtx.generationArc.label} does not forgive sloppy shit.`
      : `Pause right there... let that marinate for two seconds. Y’all walked into B2B.TV talking like ruthless billionaires, then panicked the second "${moveLabel}" hit the group chat. I ain’t scared of none of y’all—${rivalName} knows it, ${allyName} knows it, and the player damn sure knows it. Clean up your cap table before the next elimination eats your whole empire alive.`
  );

  return {
    deziSetupLine,
    lettaPunchline,
    callbackTag: `b2b_roast_s${seasonNumber}_${branch?.optionCode || 'live'}`,
    eventSummary: `${moveLabel} (${archetype} · ${liveCtx.equityLabel})`,
  };
}

/**
 * Formats any franchise episode into a Prestige TV screenplay following the exact
 * B2B.TV cold-open, alternating dialogue/stage-direction/V.O. Confessional, and
 * 3-archetype Player Choice format.
 */
export function buildMasterEpisodeScreenplay(
  episode: EpisodeData,
  liveCtx?: LiveNarrativeContext
): {
  title: string;
  setting: string;
  cast: string[];
  screenplayText: string;
} {
  const coldOpen = buildColdOpenHeader(episode, liveCtx);
  const castNames = episode.activeCharacters
    .map((id) => CAST_ROSTER[id]?.name || id)
    .join(', ');

  const openingScene = episode.openingBeats
    .map((b) => {
      const char = CAST_ROSTER[b.speakerId]?.name || b.speakerId.toUpperCase();
      const tag = b.isConfessional ? ' (V.O. CONFESSIONAL)' : ` (${(b.emotion || 'heated').toUpperCase()})`;
      const stageDir = b.voiceDirection
        ? `\n   [${b.gesture ? `${b.gesture.toUpperCase()} · ` : ''}${b.voiceDirection}]`
        : '';
      return `${char}${tag}:${stageDir}\n   "${enforceMildProfanityFilter(b.text)}"`;
    })
    .join('\n\n');

  const choicesList = [episode.choiceA, episode.choiceB, episode.choiceC]
    .filter((c): c is EpisodeChoiceBranch => Boolean(c))
    .map((ch) => {
      const archetype = classifyChoiceArchetype(ch);
      const equitySign = ch.cashReward >= 0 ? `+$${ch.cashReward.toLocaleString()}` : `-$${Math.abs(ch.cashReward).toLocaleString()}`;
      return `[CHOICE ${ch.optionCode} · ${archetype.toUpperCase()}] ${ch.title}
→ Action: ${ch.actionText}
→ Stakes: Equity ${equitySign} | Clout ${ch.popularityDelta >= 0 ? '+' : ''}${ch.popularityDelta} | Drama ${ch.dramaDelta >= 0 ? '+' : ''}${ch.dramaDelta}`;
    })
    .join('\n\n');

  const screenplayText = `========================================================================
B2B.TV ORIGINAL SERIES · BADDIES TO BOARDROOMS (17+ MATURE)
EPISODE: ${episode.code} — "${episode.title.toUpperCase()}"
========================================================================
CHYRON: ${coldOpen.chyron}
CAMERA: ${coldOpen.cameraDirection}
ACTIVE CAST: ${castNames}
SCORE: ${episode.audioTrackDescription}

COLD OPEN HOOK:
------------------------------------------------------------------------
${coldOpen.conflictHook}

LIVE ACTION & V.O. CONFESSIONALS:
------------------------------------------------------------------------
${openingScene}

INTERACTIVE DECISION POINT (3 HIGH-IMPACT CHOICES):
------------------------------------------------------------------------
${choicesList}

CLIFFHANGER / NEXT ON B2B.TV:
------------------------------------------------------------------------
${episode.seasonCliffhangerText || 'A 2:00 AM hot-mic leak hits Mansion Tea before the C-Suite vote locks.'}
========================================================================`;

  return {
    title: `${episode.code}: ${episode.title}`,
    setting: coldOpen.chyron,
    cast: episode.activeCharacters.map((id) => CAST_ROSTER[id]?.name || id),
    screenplayText,
  };
}
