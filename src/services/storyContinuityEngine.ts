import { CAST_ROSTER } from '../data/charactersAndVoices';
import {
  CharacterId,
  CharacterRelationshipState,
  ContinuityDatabase,
  DialogueBeat,
  EmotionState,
  EpisodeData,
} from '../types/game';
import {
  DialogueCommunicationType,
  usedDialogueRegistry,
} from './dialogueUniquenessDb';

export { usedDialogueRegistry };

export interface CharacterVoiceProfile {
  speakerKey: string;
  openers: string[];
  perspectives: string[];
  closers: string[];
}

export interface EnsureUniqueDialogueInput {
  slotKey: string;
  speakerId: CharacterId;
  text: string;
  episodeCode: string;
  communicationType: DialogueCommunicationType;
  sceneLabel?: string;
  situation?: string;
  targetName?: string;
  topic?: string;
  emotion?: EmotionState;
  memorySnippet?: string;
  isRival?: boolean;
}

/**
 * STORY CONTINUITY & ANTI-REPETITION ENGINE
 *
 * Tracks behind the scenes across all 25 seasons and 300 episodes:
 * 1. Every dialogue line already used (fingerprint registry).
 * 2. Every character's unique dialect, personality, attitude, and slang quirks.
 * 3. Every player's previous choices (Stage 1, 2, 3 options).
 * 4. Every major storyline event (alliances, blindsides, contracts, fights).
 * 5. Every relationship change (trust, friendship, rivalry, resentment, loyalty).
 * 6. Every secret and betrayal.
 * 7. Every unresolved storyline thread.
 */

export interface SpokenLineRecord {
  id: string;
  episodeCode: string;
  speakerId: CharacterId;
  normalizedText: string;
  timestamp: number;
}

export interface CharacterStoryMemory {
  characterId: CharacterId;
  targetId: CharacterId;
  nature: 'betrayal' | 'alliance' | 'embarrassment' | 'debt' | 'protection' | 'secret';
  episodeCode: string;
  summary: string;
  resolved: boolean;
}

export interface UnresolvedStorylineThread {
  id: string;
  seasonNumber: number;
  originEpisodeCode: string;
  headline: string;
  involvedCharacters: CharacterId[];
  stakesDescription: string;
  resolved: boolean;
}

const STORAGE_KEY_SPOKEN_REGISTRY = 'bgm_spoken_dialogue_registry_v1';
const STORAGE_KEY_CHARACTER_MEMORIES = 'bgm_character_story_memories_v1';
const STORAGE_KEY_UNRESOLVED_THREADS = 'bgm_unresolved_storylines_v1';

class StoryContinuityEngine {
  private spokenLinesRegistry: Map<string, SpokenLineRecord> = new Map();
  private characterMemories: CharacterStoryMemory[] = [];
  private unresolvedThreads: UnresolvedStorylineThread[] = [];

  constructor() {
    this.hydrateFromStorage();
  }

  private hydrateFromStorage() {
    try {
      const rawLines = localStorage.getItem(STORAGE_KEY_SPOKEN_REGISTRY);
      if (rawLines) {
        const arr = JSON.parse(rawLines);
        if (Array.isArray(arr)) {
          arr.forEach((rec: SpokenLineRecord) => {
            if (rec && typeof rec.normalizedText === 'string') {
              this.spokenLinesRegistry.set(rec.normalizedText, rec);
            }
          });
        }
      }
      const rawMem = localStorage.getItem(STORAGE_KEY_CHARACTER_MEMORIES);
      if (rawMem) {
        const parsedMem = JSON.parse(rawMem);
        this.characterMemories = Array.isArray(parsedMem) ? parsedMem : [];
      }
      const rawThreads = localStorage.getItem(STORAGE_KEY_UNRESOLVED_THREADS);
      if (rawThreads) {
        const parsedThreads = JSON.parse(rawThreads);
        if (Array.isArray(parsedThreads)) {
          this.unresolvedThreads = parsedThreads;
        } else {
          this.initializeDefaultUniverseThreads();
        }
      } else {
        this.initializeDefaultUniverseThreads();
      }
    } catch {
      // LocalStorage fallback for sandbox
      this.initializeDefaultUniverseThreads();
    }
  }

  private saveToStorage() {
    try {
      const linesArray = Array.from(this.spokenLinesRegistry.values()).slice(-500);
      localStorage.setItem(STORAGE_KEY_SPOKEN_REGISTRY, JSON.stringify(linesArray));
      localStorage.setItem(
        STORAGE_KEY_CHARACTER_MEMORIES,
        JSON.stringify(this.characterMemories.slice(-200))
      );
      localStorage.setItem(
        STORAGE_KEY_UNRESOLVED_THREADS,
        JSON.stringify(this.unresolvedThreads.slice(-50))
      );
    } catch {
      // ignore storage quota errors
    }
  }

  private initializeDefaultUniverseThreads() {
    this.unresolvedThreads = [
      {
        id: 'thread_atlanta_rider',
        seasonNumber: 1,
        originEpisodeCode: 'S01E01',
        headline: 'Unsigned Rider D Payment Split',
        involvedCharacters: ['carmen', 'monique', 'tatiana'],
        stakesDescription: 'Disputed $12,500 contract stipend difference from the Atlanta opening night',
        resolved: false,
      },
      {
        id: 'thread_master_bedroom_key',
        seasonNumber: 1,
        originEpisodeCode: 'S01E02',
        headline: 'Master Suite Keycard Possession',
        involvedCharacters: ['carmen', 'jayda'],
        stakesDescription: 'Changed locks and disputed closet square footage',
        resolved: false,
      },
      {
        id: 'thread_chicago_showcase',
        seasonNumber: 3,
        originEpisodeCode: 'S03E01',
        headline: 'Cayman Syndicate Buyout & Comedy Showcase Tension',
        involvedCharacters: ['carmen', 'amara', 'brielle', 'jayda'],
        stakesDescription: 'Seven-figure rival buyout contracts slipped into the foyer right before housemate loyalties lock',
        resolved: false,
      },
      {
        id: 'thread_paris_cape_theft',
        seasonNumber: 7,
        originEpisodeCode: 'S07E03',
        headline: 'Paris Haute Couture Cape Theft',
        involvedCharacters: ['chanel', 'diamond'],
        stakesDescription: 'Bespoke silk garment taken from dressing rack moments before runway show',
        resolved: false,
      },
      {
        id: 'thread_paternity_hearth',
        seasonNumber: 11,
        originEpisodeCode: 'S11E05',
        headline: 'Sealed Paternity Envelope In Foyer Fireplace',
        involvedCharacters: ['tashia', 'skylar'],
        stakesDescription: 'Genetic clinic documents incinerated on live network stream',
        resolved: false,
      },
    ];
  }

  private normalizeText(text: string): string {
    return text
      .toLowerCase()
      .replace(/<[^>]+>/g, '') // remove sound tags like <laugh>, <gasp>
      .replace(/[^a-z0-9 ]/g, '')
      .trim()
      .replace(/\s+/g, ' ');
  }

  /**
   * Checks if a line has already been spoken.
   */
  public isLineRepeated(text: string): boolean {
    const norm = this.normalizeText(text);
    if (!norm || norm.length < 15) return false;
    return this.spokenLinesRegistry.has(norm);
  }

  /**
   * Registers a spoken dialogue beat into universe memory.
   */
  public recordSpokenBeat(
    episodeCode: string,
    speakerId: CharacterId,
    text: string
  ): void {
    const norm = this.normalizeText(text);
    if (!norm || norm.length < 10) return;
    const rec: SpokenLineRecord = {
      id: `line_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      episodeCode,
      speakerId,
      normalizedText: norm,
      timestamp: Date.now(),
    };
    this.spokenLinesRegistry.set(norm, rec);
    this.saveToStorage();
  }

  /**
   * Log an organic character-to-character continuity memory.
   */
  public recordCharacterMemory(memory: CharacterStoryMemory): void {
    this.characterMemories.unshift(memory);
    if (this.characterMemories.length > 300) {
      this.characterMemories = this.characterMemories.slice(0, 300);
    }
    this.saveToStorage();
  }

  /**
   * Fetches active memories for a given character pair.
   */
  public getMemoriesBetween(
    charA: CharacterId,
    charB: CharacterId
  ): CharacterStoryMemory[] {
    return this.characterMemories.filter(
      (m) =>
        (m.characterId === charA && m.targetId === charB) ||
        (m.characterId === charB && m.targetId === charA)
    );
  }

  /**
   * Returns unresolved storyline threads that can be referenced in arguments.
   */
  public getUnresolvedPlotlines(seasonNum?: number): UnresolvedStorylineThread[] {
    if (seasonNum) {
      return this.unresolvedThreads.filter(
        (t) => !t.resolved && (t.seasonNumber === seasonNum || t.seasonNumber <= seasonNum)
      );
    }
    return this.unresolvedThreads.filter((t) => !t.resolved);
  }

  private normalizeSpeakerVoiceKey(speakerId: CharacterId): string {
    const raw = String(speakerId || '').trim().toLowerCase().replace(/^audition_/, '');
    if (raw === 'nylah' || raw === 'nyny') return 'amara';
    if (raw === 'tyshea' || raw === 'shea') return 'monique';
    if (raw === 'roxanne') return 'roxie';
    if (raw === 'india') return 'tiana';
    if (raw === 'sienna') return 'diamond';
    return raw;
  }

  /**
   * Returns a character-specific personality & cadence profile across G1–G4 so every regenerated
   * line sounds authentic to that individual cast member rather than generic filler.
   */
  public getCharacterVoiceProfile(speakerId: CharacterId): CharacterVoiceProfile {
    const key = this.normalizeSpeakerVoiceKey(speakerId);
    const profiles: Record<string, CharacterVoiceProfile> = {
      carmen: {
        speakerKey: 'carmen',
        openers: [
          'Hold the room right there—',
          'Check your ledger before you step to me—',
          'Executive notice for everybody listening:',
          'Stop playing coy for the cameras,',
          'I built this standard from day one, so hear me clearly:',
        ],
        perspectives: [
          'we run empires on loyalty and clean numbers, not whisper campaigns behind closed doors',
          'I never needed anybody else to validate my crown or sign off on my next move',
          'if you had smoke for my name, you should have brought it straight to the main table',
          'switching energy the second the lens zooms in tells the entire mansion who is bluffing',
          'respect is earned through real receipts, never through rehearsed hallways theatrics',
        ],
        closers: [
          'Stand ten toes on it or clear my floor.',
          'Now fix your posture before the next call sheet drops.',
          'We settle this like CEOs, not background extras.',
          'Keep my name clean unless you brought the paperwork.',
        ],
      },
      monique: {
        speakerKey: 'monique',
        openers: [
          'Honey, take a breath and listen close—',
          'Third Ward taught me how to read a room in three seconds:',
          'Sweetheart, volume is not leverage,',
          'Let a real veteran translate what just happened:',
          'God grant me grace today because',
        ],
        perspectives: [
          'folks who shout the loudest usually have the thinnest receipts sitting in their folder',
          'legacy outlasts every loud headline and every desperate five-minute stunt',
          'I have managed real crises long before anybody here learned how to angle a ring light',
          'trying to spin the table only exposes who was nervous before the cameras even rolled',
          'grown women handle conflict face-to-face without hiding behind group text whispers',
        ],
        closers: [
          'Sip your water and take free notes.',
          'Let the facts breathe and watch who folds first.',
          'Bring real accountability or keep it out of my ear.',
          'My receipts have decades behind them—yours have five minutes.',
        ],
      },
      amara: {
        speakerKey: 'amara',
        openers: [
          'Wait a whole second—',
          'Nylah is not about to sit quiet while',
          'Hold on, run that back for me:',
          'Look at the Broadway audition happening right now—',
          'Let’s get one thing crystal clear right now:',
        ],
        perspectives: [
          'I move on real motion and big energy, not recycled mansion gossip',
          'nobody in this zip code gets to rewrite what I saw with my own two eyes',
          'if you thought I was playing sidekick in anybody’s storyline, you misread the entire season',
          'you can keep the rehearsed speech because the timestamps already told the truth',
          'we handle pressure in designer heels without ever losing our cool or our bag',
        ],
        closers: [
          'Drop real proof or drop my name immediately.',
          'Ten toes down every single episode, period.',
          'Save the act for somebody who didn’t watch the whole play.',
          'My suite stays peaceful—take that chaos downstairs.',
        ],
      },
      jayda: {
        speakerKey: 'jayda',
        openers: [
          'Fordham Road taught me better than to fall for that—',
          'Oh, we really doing selective memory tonight?',
          'Hold up, don’t skip past the main part:',
          'Say it with your chest right now,',
          'I came into this house on my own dime, so',
        ],
        perspectives: [
          'watch how quick people switch up the moment real money hits the conference table',
          'I don’t need a fake alliance to hold my spot or carry this storyline',
          'acting brand new on camera when you were plotting ten minutes ago is wild work',
          'nobody voted anybody house president, so stop barking orders across the room',
          'real ones move direct and never sneak behind a friend’s back for clout',
        ],
        closers: [
          'Keep that same energy when the lights cut off.',
          'Read the room before you step in my lane again.',
          'I’m clocking every fake smile from here on out.',
          'Earn the crown through hustle, not cheap stunts.',
        ],
      },
      saige: {
        speakerKey: 'saige',
        openers: [
          'Let’s stay strictly factual for a moment—',
          'Class over chaos, always, which is why',
          'Before anybody embarrasses themselves further:',
          'Read the fine print before speaking:',
          'Strategically speaking,',
        ],
        perspectives: [
          'emotional outbursts never override a signed clause or a clean paper trail',
          'while everybody else burns energy yelling, I already secured the better position',
          'calm delivery does not mean I won’t dismantle a sloppy accusation in two sentences',
          'the numbers tell a much sharper story than whoever talks fastest in the lounge',
          'every hasty move made tonight becomes tomorrow’s leverage on my desk',
        ],
        closers: [
          'Check your own clauses before auditing mine.',
          'Contracts outlast drama every single time.',
          'Come back when your math actually reconciles.',
          'Consider this your only polite warning.',
        ],
      },
      nyx: {
        speakerKey: 'nyx',
        openers: [
          'Oh, somebody roll the instant replay—',
          'Confessional alert because this is pure comedy:',
          'Wait, pause the whole livestream—',
          'Not the plot armor glitching in real time:',
          'The math on that excuse just crashed the server—',
        ],
        perspectives: [
          'walking in like the final boss with zero receipts is peak reality-TV comedy',
          'the audience at home is already making reaction memes out of that cover story',
          'you can’t dodge accountability when three different cameras caught the exact smirk',
          'trying to bluff a house full of strategists is bold, messy, and wildly entertaining',
          'every secret in this mansion has a shelf life shorter than iced coffee in July',
        ],
        closers: [
          'Refresh your lip gloss and try a better alibi.',
          'The timeline is about to eat this up.',
          'Zero percent shield, one hundred percent audacity.',
          'Popcorn is ready—keep talking.',
        ],
      },
      priya: {
        speakerKey: 'priya',
        openers: [
          'Let’s elevate the conversation for five seconds—',
          'I’ve been watching the angles all night, and',
          'No disrespect, just precision:',
          'Look at the bigger board instead of the noise—',
          'Every move in this room leaves a footprint, so',
        ],
        perspectives: [
          'quiet observation always catches what loud arguments try to cover up',
          'I’m here to build a global brand, not babysit fragile egos on prime time',
          'if somebody is moving shady behind the velvet rope, the truth surfaces fast',
          'elegance and sharp instincts beat frantic panic every single round',
          'we can turn this chaos into leverage the second everybody stops bluffing',
        ],
        closers: [
          'Stay sharp and watch who blinks first.',
          'Real bosses pivot while rivals panic.',
          'My focus stays on the empire, period.',
          'Don’t mistake composure for hesitation.',
        ],
      },
      zena: {
        speakerKey: 'zena',
        openers: [
          'Yo, hold up—don’t skate past what just happened:',
          'Nah, keep it real with me right now—',
          'You really thought nobody clocked that move?',
          'Let’s cut the fake polish for a second:',
          'Real talk from somebody who actually watches the floor:',
        ],
        perspectives: [
          'acting sweet in the hallway and flipping the script on video is weak energy',
          'I roll through drama on my own terms without letting anybody box me in',
          'you can dress a lie in designer labels and it still wobbles on the pavement',
          'my crew rides on loyalty, not whoever trends for fifteen minutes tonight',
          'if you got a problem with how I move, say it straight instead of throwing subtweets',
        ],
        closers: [
          'No fake love, just straight facts.',
          'Stay in your lane before you wipe out.',
          'I said what I said—run the tape back.',
          'Keep it authentic or keep walking.',
        ],
      },
      chanel: {
        speakerKey: 'chanel',
        openers: [
          'Darling, please spare the foyer—',
          'High fashion does not negotiate with cheap theatrics:',
          'Let’s keep the standards above basement level—',
          'Honestly, the desperation in the air is loud:',
          'For the official record,',
        ],
        perspectives: [
          'couture whispers and clears the room while amateurs scream for attention',
          'I do not RSVP to petty squabbles that don’t add zeros to my brand',
          'imitation is flattering until somebody tries to steal my spotlight without the pedigree',
          'poise is knowing when to walk away while the cameras stay glued to your exit',
          'tasteless rumors never survive contact with real luxury and real receipts',
        ],
        closers: [
          'Step out of my lighting, sweetie.',
          'Elevate your approach or exit the runway.',
          'Taste cannot be faked under studio lights.',
          'Consider the matter closed in silk.',
        ],
      },
      maya: {
        speakerKey: 'maya',
        openers: [
          'Hold everything—let’s talk real clarity:',
          'Don’t get it twisted just because I keep it chic—',
          'I stayed quiet long enough, now listen:',
          'Everybody sees the glam, nobody clocks the strategy:',
          'Let’s put the whole card on the velvet table:',
        ],
        perspectives: [
          'I protect my inner circle fiercely and I never forget who tried to test my trust',
          'soft glamour hides steel boundaries, and somebody just crossed every line',
          'playing innocent after starting the fire is the oldest trick in this mansion',
          'we can either build together like icons or watch the house split in half tonight',
          'real loyalty shows up when the cameras aren’t handing out bonus points',
        ],
        closers: [
          'Don’t test my warmth—it turns ice cold fast.',
          'Show me action, not hollow apologies.',
          'I know my worth and I guard my peace.',
          'Watch how I answer on the next move.',
        ],
      },
      diamond: {
        speakerKey: 'diamond',
        openers: [
          'Producers, zoom all the way in right now—',
          'Excuse me?! You’re testing the headliner’s peace—',
          'Main-character check for the whole room:',
          'Let’s not forget who brings the ratings:',
          'Sparkle doesn’t dim for anybody, so',
        ],
        perspectives: [
          'the audience tunes in for star power, not recycled jealousy from the sidelines',
          'I shine under pressure because I earned every spotlight on this stage',
          'throwing shade from the cheap seats won’t put your name on the marquee',
          'if somebody tries to dim my moment, I turn the wattage all the way up',
          'glamour and grit built my name long before tonight’s little ambush',
        ],
        closers: [
          'Stay dazzled or step off my stage.',
          'Headliners don’t argue with openers.',
          'Check the scoreboard—I’m still shining.',
          'Keep watching, the best part hasn’t even dropped.',
        ],
      },
      brielle: {
        speakerKey: 'brielle',
        openers: [
          'Wait—don’t blink because you’re about to miss the real pivot:',
          'New generation, sharper rules:',
          'Let’s skip the old playbook for one second—',
          'You thought the rookie wouldn’t clock the setup?',
          'Hear me loud and clear:',
        ],
        perspectives: [
          'I studied every move before I even unpacked my bags in this house',
          'we’re not repeating last season’s sloppy mistakes just to please old grudges',
          'if somebody wants to test my composure, they’re about to learn I come prepared',
          'loyalty goes both ways—cross me once and I adjust the whole board',
          'this next chapter belongs to whoever stays fearless when the room gets loud',
        ],
        closers: [
          'Don’t underestimate the new blueprint.',
          'I’m already three moves ahead.',
          'Take notes—the pace just changed.',
          'Watch what happens when I take the mic.',
        ],
      },
      dezi: {
        speakerKey: 'dezi',
        openers: [
          'Hold on, let’s keep it 1000% unfiltered—',
          'Nah, we’re not letting that slide under the rug:',
          'Say less, I already peeped the whole play—',
          'Don’t act shocked now that the receipts hit the light:',
          'Let me break this down clean:',
        ],
        perspectives: [
          'I read body language faster than anybody reads a text thread',
          'fake energy sticks out instantly when real pressure hits the room',
          'you can’t play chess with checkers moves and expect nobody to notice',
          'I back my day-ones without flinching, and I call out cap on sight',
          'everybody wants the crown until it’s time to answer for what they whispered',
        ],
        closers: [
          'No cap, no filter, no retreat.',
          'Keep that exact tone face-to-face.',
          'We see right through the smoke.',
          'Run it straight or stay seated.',
        ],
      },
      letta: {
        speakerKey: 'letta',
        openers: [
          'Oh, we’re finally telling the truth in here?',
          'Hold my purse—let me clear this up real quick:',
          'Don’t try to finesse me with half the story—',
          'I’ve been patient, now it’s my turn to speak:',
          'Clock the timeline before you point fingers:',
        ],
        perspectives: [
          'every word I drop comes with a timestamp and a witness standing right beside me',
          'I don’t chase drama, but I finish every single test that walks up to my door',
          'trying to pin the fallout on me won’t erase who actually lit the fuse',
          'real presence speaks louder than a hundred shaky alibis',
          'if we’re laying cards down, let’s show the whole hand—not just the pretty ones',
        ],
        closers: [
          'Truth always catches up to the loudest liar.',
          'Put some respect on how I move.',
          'Try again when your story actually matches.',
          'That’s the final word from my corner.',
        ],
      },
      tiana: {
        speakerKey: 'tiana',
        openers: [
          'Let’s look at the actual unit economics here—',
          'Inglewood taught me pride without profit is just static:',
          'Put the theatrics aside and check the bottom line:',
          'Operations check for everybody in the room:',
        ],
        perspectives: [
          'screaming across the room generates zero equity and ruins real deals',
          'I run businesses, not disorganized soap operas without an agenda',
          'whoever signed off on this mess needs to own the balance sheet right now',
          'discipline beats impulse every single quarter in this mansion',
        ],
        closers: [
          'Bring numbers or take a seat.',
          'Accountability starts right now.',
          'Let’s execute like real founders.',
        ],
      },
      keisha: {
        speakerKey: 'keisha',
        openers: [
          'I don’t do backroom whisper games—',
          'North Philly never blinks under pressure, so listen:',
          'Check your tone right now—',
          'Nobody bullies my circle while I’m on the call sheet:',
        ],
        perspectives: [
          'if you had an issue with me, you should have walked straight up before dinner',
          'stand ten toes down on every word you put out there or apologize to the whole room',
          'acting bold behind a screen and quiet in person never flies with me',
          'real respect is direct, loyal, and never two-faced',
        ],
        closers: [
          'Say it to my face next time.',
          'We settle disrespect right here, right now.',
          'Don’t confuse kindness for weakness.',
        ],
      },
      tashia: {
        speakerKey: 'tashia',
        openers: [
          'Don’t flip the narrative on me now—',
          'Check the voice memos because',
          'Producers, pull the hallway footage—',
          'You really thought the mics missed that?',
        ],
        perspectives: [
          'I keep timestamped receipts on every sneaky promise made in this house',
          'smiling in my face at breakfast and plotting by sunset is exposed now',
          'the audacity to play victim after starting the whole mess is unreal',
          'nobody rewrites my storyline while I’m still holding the proof',
        ],
        closers: [
          'Roll the tape and watch who sweats.',
          'Receipts never lie.',
          'Own it right now.',
        ],
      },
      skylar: {
        speakerKey: 'skylar',
        openers: [
          'Chile, the shade in here is thick enough to slice—',
          'Pass the tea cup because',
          'The camera crew is fighting back laughs right now:',
          'Don’t look at me for rescue—',
        ],
        perspectives: [
          'you jumped off the porch without sneakers and now you gotta run the whole block',
          'watching somebody sweat through their contour after getting caught is peak TV',
          'if you can’t take the clapback, don’t step into the kitchen when it’s hot',
          'she really just read herself in front of the whole cast without realizing it',
        ],
        closers: [
          'Sit down before I make change.',
          'Peak comedy, ten out of ten.',
          'Lights on, receipts out!',
        ],
      },
    };

    if (profiles[key]) return profiles[key];

    const member = CAST_ROSTER[speakerId] || CAST_ROSTER[key];
    const displayName = member?.name || String(speakerId || 'Cast Member');
    const moniker = member?.moniker || 'Mansion Boss';
    return {
      speakerKey: key || 'cast',
      openers: [
        `${displayName} isn’t letting that pass—`,
        `Hold on, as ${moniker}, hear this straight:`,
        `Let’s stop pretending nobody noticed:`,
        `Put it on the record right now—`,
        `Wait a second, let’s get honest here:`,
      ],
      perspectives: [
        'every sneaky play in this house eventually hits the big screen in full HD',
        'I came to build my name and protect my people, not tolerate two-faced setups',
        'you can’t toss stones in the group chat and hide your hands when we face off',
        'loyalty means standing solid even when the room gets uncomfortable',
        'the truth always outlasts whoever tried to spin the loudest rumor first',
      ],
      closers: [
        'Stand on your words and face the room.',
        'Watch how fast the tables turn next.',
        'My eyes are wide open now.',
        'Bring real proof or move aside.',
      ],
    };
  }

  /**
   * Core Zero-Repeat Dialogue Engine (Episodes, Phone Calls, Dual Calls, Group Video/FaceTime, DMs, Social):
   * - Memoizes by slotKey so React re-renders never falsely rewrite an active beat.
   * - Checks persistent usedDialogueRegistry (exact match, structural name-swapped clone, & Jaccard >= 0.72).
   * - Rejects duplicates/near-duplicates and synthesizes a character-authentic, context-aware replacement.
   */
  public ensureUniqueDialogueLine(
    input: EnsureUniqueDialogueInput
  ): { text: string; wasRewritten: boolean } {
    const rawText = (input.text || '').trim();
    if (!rawText) return { text: '', wasRewritten: false };

    // 1. Slot memoization: if this exact beat/call slot was already resolved, return it stably
    if (input.slotKey) {
      const memoized = usedDialogueRegistry.getResolvedForSlot(input.slotKey);
      if (memoized) {
        return { text: memoized, wasRewritten: memoized !== rawText };
      }
    }

    // Short exclamations / narrator stage tags pass cleanly without false collisions
    const wordCount = rawText.replace(/<[^>]+>/g, '').trim().split(/\s+/).filter(Boolean).length;
    if (wordCount < 5 || input.speakerId === 'narrator') {
      if (input.slotKey) {
        usedDialogueRegistry.setResolvedForSlot(input.slotKey, rawText);
      }
      usedDialogueRegistry.registerDialogue({
        conversationId: input.slotKey || `line_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: rawText,
        characterId: String(input.speakerId),
        episodeCode: input.episodeCode || 'LIVE',
        sceneLabel: input.sceneLabel || input.slotKey || 'scene',
        communicationType: input.communicationType,
        situation: input.situation || input.topic || 'dialogue',
      });
      return { text: rawText, wasRewritten: false };
    }

    // 2. Originality check against persistent cross-session registry
    const check = usedDialogueRegistry.checkOriginality(rawText, {
      nearDuplicateThreshold: 0.72,
      ignoreShortUnderWords: 5,
    });

    if (check.isUnique && !this.isLineRepeated(rawText)) {
      if (input.slotKey) {
        usedDialogueRegistry.setResolvedForSlot(input.slotKey, rawText);
      }
      this.recordSpokenBeat(input.episodeCode || 'LIVE', input.speakerId, rawText);
      usedDialogueRegistry.registerDialogue({
        conversationId: input.slotKey || `uniq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: rawText,
        characterId: String(input.speakerId),
        episodeCode: input.episodeCode || 'LIVE',
        sceneLabel: input.sceneLabel || input.slotKey || 'scene',
        communicationType: input.communicationType,
        situation: input.situation || input.topic || 'dialogue',
      });
      return { text: rawText, wasRewritten: false };
    }

    // 3. Duplicate or near-duplicate detected! Regenerate in character's authentic voice & context
    const profile = this.getCharacterVoiceProfile(input.speakerId);
    const speakerName =
      CAST_ROSTER[input.speakerId]?.name ||
      CAST_ROSTER[profile.speakerKey]?.name ||
      String(input.speakerId);
    const targetName = input.targetName || 'everybody';
    const topicClean = (input.topic || input.situation || input.episodeCode || 'tonight')
      .replace(/["'“”]/g, '')
      .trim()
      .slice(0, 48);

    const channelFlavorMap: Record<DialogueCommunicationType, string[]> = {
      group_call: [
        `on this live group video with ${targetName}`,
        `while every camera tile is locked on us`,
        `on FaceTime in front of the whole house`,
      ],
      dual_call: [
        `on this split-screen call with ${targetName}`,
        `while we’re live face-to-face on video`,
        `before anybody hits record on this call`,
      ],
      phone_call: [
        `on this private line right before cameras roll`,
        `while I’ve actually got you on the phone`,
        `between you and me on this call`,
      ],
      voicemail: [
        `leaving this voicemail so you don’t walk in blind`,
        `since you sent me straight to voicemail`,
        `call me back after you hear this message`,
      ],
      group_chat: [
        `in the mansion group chat where everybody can screenshot`,
        `right here in front of the whole thread`,
        `before somebody leaks these texts`,
      ],
      private_dm: [
        `in your private DMs so nobody else clocks it`,
        `strictly between us off the main feed`,
        `before the rest of the cast hears about ${topicClean}`,
      ],
      social_post: [
        `all over the Mansion Tea timeline`,
        `for everybody refreshing the feed right now`,
        `while ${topicClean} is already trending`,
      ],
      text_message: [
        `over text before we meet downstairs`,
        `before this thread blows up the house`,
        `about ${topicClean}`,
      ],
      main_episode: [
        `right here in ${input.episodeCode || 'this room'}`,
        `over ${topicClean}`,
        `in front of ${targetName} and these crew mics`,
      ],
      confessional: [
        `here in Confessional with the truth out`,
        `off the floor where I can speak freely about ${topicClean}`,
        `looking straight into the Confessional lens`,
      ],
      reunion: [
        `on the Reunion stage under every spotlight`,
        `with the whole season’s receipts on this couch`,
        `facing ${targetName} on Reunion night`,
      ],
      cutscene: [
        `right here while the cameras are rolling`,
        `about ${topicClean}`,
        `in front of ${targetName}`,
      ],
      narration: [`during ${topicClean}`],
      bonus: [`after hours over ${topicClean}`],
      behind_the_scenes: [`backstage while the mics are still hot`],
    };

    const channelFlavors = channelFlavorMap[input.communicationType] || [
      `over ${topicClean}`,
      `in front of ${targetName}`,
    ];

    const dialectCandidates = this.generateCharacterDialectVariations(
      input.speakerId,
      speakerName,
      targetName,
      rawText,
      input.memorySnippet || '',
      Boolean(input.isRival)
    );

    const dynamicCandidates: string[] = [];
    const hashSeed = Array.from(`${input.slotKey}|${input.speakerId}|${input.episodeCode}|${rawText}`).reduce(
      (acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0,
      7
    );

    for (let attempt = 0; attempt < 24; attempt++) {
      const oi = (hashSeed + attempt) % profile.openers.length;
      const pi = (hashSeed + attempt * 3 + 1) % profile.perspectives.length;
      const ci = (hashSeed + attempt * 5 + 2) % profile.closers.length;
      const fi = (hashSeed + attempt * 2) % channelFlavors.length;
      const opener = profile.openers[oi];
      const perspective = profile.perspectives[pi];
      const closer = profile.closers[ci];
      const flavor = channelFlavors[fi];

      const variant =
        attempt % 3 === 0
          ? `${opener} ${targetName}, ${perspective} — especially ${flavor}. ${closer}`
          : attempt % 3 === 1
            ? `${opener} regarding ${topicClean} (${flavor}), ${perspective}. ${closer}`
            : `${targetName}, listen closely ${flavor}: ${perspective}. ${closer}`;
      dynamicCandidates.push(variant);
    }

    const allCandidates = [...dynamicCandidates, ...dialectCandidates];
    let chosenText = '';
    for (const candidate of allCandidates) {
      const candCheck = usedDialogueRegistry.checkOriginality(candidate, {
        nearDuplicateThreshold: 0.72,
        ignoreShortUnderWords: 5,
      });
      if (candCheck.isUnique && !this.isLineRepeated(candidate)) {
        chosenText = candidate;
        break;
      }
    }

    if (!chosenText) {
      const saltTag = `${input.episodeCode || 'LIVE'} · ${topicClean}`;
      chosenText = `${profile.openers[hashSeed % profile.openers.length]} ${targetName}, ${profile.perspectives[(hashSeed + 2) % profile.perspectives.length]} (${saltTag}). ${profile.closers[(hashSeed + 1) % profile.closers.length]}`;
    }

    if (input.slotKey) {
      usedDialogueRegistry.setResolvedForSlot(input.slotKey, chosenText);
    }
    this.recordSpokenBeat(input.episodeCode || 'LIVE', input.speakerId, chosenText);
    usedDialogueRegistry.registerDialogue({
      conversationId: input.slotKey || `rewritten_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: chosenText,
      characterId: String(input.speakerId),
      episodeCode: input.episodeCode || 'LIVE',
      sceneLabel: input.sceneLabel || input.slotKey || 'scene',
      communicationType: input.communicationType,
      situation: input.situation || topicClean,
    });

    return { text: chosenText, wasRewritten: true };
  }

  /**
   * Anti-Repetition Rewriter for Episode Dialogue Beats:
   * Enforces persistent cross-session uniqueness via usedDialogueRegistry and regenerates
   * any duplicate or near-duplicate beat in the speaker's authentic G1–G4 character voice.
   */
  public ensureUniqueBeat(
    beat: DialogueBeat,
    episodeCode: string,
    relationships: Record<CharacterId, CharacterRelationshipState>,
    continuityDb?: ContinuityDatabase
  ): { beat: DialogueBeat; wasRewritten: boolean } {
    const targetId = beat.targetCharacterId;
    const targetMember =
      targetId && targetId !== 'player' && targetId !== 'narrator'
        ? CAST_ROSTER[targetId]
        : undefined;
    const speakerRel = relationships?.[beat.speakerId];
    const isRival = Boolean(
      (speakerRel && speakerRel.rivalry >= 45) ||
        (targetId && continuityDb?.betrayedCharacterIds?.includes(targetId))
    );
    const memories =
      targetId && targetId !== 'player' && targetId !== 'narrator'
        ? this.getMemoriesBetween(beat.speakerId, targetId)
        : [];
    const memorySnippet = memories[0]?.summary || '';

    const slotKey = `ep_beat::${episodeCode}::${beat.id}::${beat.speakerId}`;
    const commType: DialogueCommunicationType = beat.isConfessional
      ? 'confessional'
      : 'main_episode';

    const res = this.ensureUniqueDialogueLine({
      slotKey,
      speakerId: beat.speakerId,
      text: beat.text,
      episodeCode,
      communicationType: commType,
      sceneLabel: beat.id,
      situation: beat.emotion || 'episode_scene',
      targetName: targetMember?.name || 'everybody',
      topic: episodeCode,
      emotion: beat.emotion,
      memorySnippet,
      isRival,
    });

    if (res.wasRewritten) {
      return {
        beat: { ...beat, text: res.text },
        wasRewritten: true,
      };
    }
    return { beat, wasRewritten: false };
  }

  /**
   * Generates authentic, dialect-rich variants for individual characters.
   */
  private generateCharacterDialectVariations(
    speakerId: CharacterId,
    speakerName: string,
    targetName: string,
    originalText: string,
    memorySnippet: string,
    isRival: boolean
  ): string[] {
    const cleanOrig = originalText.replace(/<[^>]+>/g, '').trim();
    const voiceKey = this.normalizeSpeakerVoiceKey(speakerId);

    switch (voiceKey) {
      case 'carmen':
        return [
          `Hold that thought right there, ${targetName}! Carmen doesn't play both sides of the fence—if you came with a point to prove, look me in the eye and state your real intention!`,
          `<gasp> Excuse me?! Don't check me before you balance your own business, ${targetName}! We built this house on real standards, and I'm not letting anybody play dumb for the cameras!`,
          `Lower that octave, ${targetName}! ${memorySnippet ? `After what went down with ${memorySnippet}, you` : 'You'} got a whole lot of nerve trying to lecture me in front of these crew mics!`,
          `I gave you respect as an equal, ${targetName}, but you mistake poise for weakness. Don't push a boss into executive discipline mode!`,
        ];

      case 'monique':
        return [
          `<laugh> Honey, take two deep breaths before you embarrass yourself. I've been managing crises in the Third Ward before you even learned how to blend your foundation—let's deal in facts, not volume.`,
          `Sweetheart, you're doing a whole lot of loud talking for somebody with zero collateral, ${targetName}.`,
          `God grant me patience today... ${targetName}, throwing tantrums across the dining table doesn't put a single dollar into the account. Let's talk solutions like grown women.`,
          `When I speak, it comes with thirty years of community receipts. Sit down, sip your water, and take free notes on how real legacy operates.`,
        ];

      case 'amara':
        return [
          `Hold on, ${targetName}! Nylah didn't come to this mansion to play sidekick in your movie! We make big motion and handle business on ten toes!`,
          `<laugh> Look at her putting on a Broadway performance! Girl, your heels are scuffed and your story has more holes than Swiss cheese! Drop the receipts or drop the topic!`,
          `Somebody call my team because if ${targetName} interrupts me one more time with this tired script, this entire mansion is getting a real reality check!`,
          `I don't do parking-lot shouting matches, darling. Either we talk real business or you keep your comments outside my suite.`,
        ];

      case 'tashia':
        return [
          `Don't try to flip the narrative on me, ${targetName}! I keep timestamped voice memos on every single conversation that happens in this hallway!`,
          `You thought the cameras were off when you said that, ${targetName}? Too bad I don't forget a single slight.`,
          `<laugh> The audacity is astronomical! You're really standing there acting innocent when the whole house knows who lit the match?!`,
          `Check the footage, producers! Because ${targetName} was smiling in my face yesterday morning and plotting behind the counter by sunset!`,
        ];

      case 'skylar':
        return [
          `<laugh> Chile, the shade is so thick in here you could butter toast with it! ${targetName}, please sit your five-dollar self down before I make change!`,
          `I am sipping my tea in Confessional, watching ${targetName} sweat through her contour! She made her bed, now she gotta lay in it with the lights on!`,
          `Don't look at me for backup! You jumped off the porch without your sneakers, now you gotta run the whole block yourself!`,
          `The camera crew is laughing behind the monitors and she doesn't even realize she just read herself! Peak comedy right here!`,
        ];

      case 'jayda':
        return [
          `Fordham Road taught me one thing: watch what people do when money gets brought to the table! ${targetName}, don't act like your hands are clean!`,
          `<laugh> Y'all hear this?! ${targetName} thinks she's the CEO of Baddies to Boardrooms! Sis, nobody voted for you—go sit down and read the room!`,
          `Keep that exact same fiery energy when tomorrow's call sheet drops, because I'm not doing no favors for nobody who moved shady!`,
          `I came here ten toes on my own dime and my own name. You want a piece of the crown, you gotta earn it through work, not tantrums!`,
        ];

      case 'nyx':
        return [
          `<laugh> Oh, this is peak comedy! ${targetName} is out here auditioning for an Emmy when the rent is past due on her credibility!`,
          `Diary room check! ${targetName} just walked into the living room like the final boss, but her shields are at zero percent!`,
          `Not you trying to press me over ${cleanOrig.slice(0, 36)}... Girl, go refresh your lip gloss and try that approach one more time!`,
          `Somebody hit the instant replay because the math on her excuse is not adding up to anything in the universe!`,
        ];

      case 'saige':
        return [
          `Let's be completely transparent: while you burn energy screaming, ${targetName}, I already locked the contract and secured the master rights.`,
          `Class over chaos, always. But don't mistake my calm demeanor for someone who won't legally dismantle your whole position.`,
          `Interesting posture. Just remember that contracts don't care about your feelings—and my signature is the only one that clears the bank.`,
          `I don't argue with people who haven't read their own clauses. Review page four of the house charter and come back to me tomorrow.`,
        ];

      case 'chanel':
        return [
          `Darling, high fashion doesn't negotiate with cheap theatrics. If you have an actual point to make, deliver it without the octave spikes.`,
          `<laugh> The desperate need for validation in this foyer is truly exhausting. ${targetName}, let the adults handle the runway.`,
          `For the record: I don't attend arguments I'm not being paid to win, ${targetName}.`,
          `Couture doesn't scream, sweetie—it whispers and clears the room. Now adjust your posture or step away from my light.`,
        ];

      case 'diamond':
        return [
          `<gasp> Excuse me?! Producers, please zoom in because ${targetName} is really testing my peace right before camera call!`,
          `I am the franchise star power in this mansion! You don't tell the headliner where to stand on the stage!`,
          `<laugh> Girl, your shade is as synthetic as that lace front! Try coming for me when your portfolio has more than two flyers!`,
          `The spotlight stays on Diamond because the audience wants glamour, not kitchen counter squabbling!`,
        ];

      case 'tiana':
        return [
          `Let's look at the actual unit economics of this house dispute: screaming yields zero equity, ${targetName}. Bring me numbers or step back.`,
          `Inglewood taught me that pride without profitability is just loud noise. What's the bottom line here, ${targetName}?`,
          `<laugh> You're trying to start a board meeting without an agenda. I run operations, not emotional soap operas.`,
          `Put the mood boards away and let's talk real accountability. Who signed off on this decision?`,
        ];

      case 'keisha':
        return [
          `I don't do backroom whisper games, ${targetName}! If you had an issue with me, you should've stepped to me before the house meeting started!`,
          `Nobody bullies this house while I'm on the call sheet. Stand ten toes down on what you said or apologize to the room!`,
          `<gasp> You really thought I was going to let that slide?! Check your tone before I show you how North Philly settles disrespect!`,
        ];

      default:
        return [
          `${speakerName} isn't letting that slide, ${targetName}! You can't drop ${isRival ? 'shady energy' : 'that bombshell'} on the table and expect everybody to act like it's normal!`,
          `Keep that same energy when the votes get tallied tonight, ${targetName}, because Baddies to Boardrooms never forgets a single betrayal!`,
          `The entire house has been watching you move in the shadows, ${targetName}. Time to bring everything into the daylight!`,
        ];
    }
  }

  /**
   * Generates a fully-formatted, cinematic movie script representation
   * for any episode in the franchise.
   */
  public generateCinematicScript(episode: EpisodeData): {
    title: string;
    setting: string;
    cast: string[];
    screenplayText: string;
  } {
    const castNames = episode.activeCharacters
      .map((id) => CAST_ROSTER[id]?.name || id)
      .join(', ');

    const openingScene = episode.openingBeats
      .map((b) => {
        const char = CAST_ROSTER[b.speakerId]?.name || b.speakerId.toUpperCase();
        const emotion = b.emotion ? ` (${b.emotion.toUpperCase()})` : '';
        const direction = b.voiceDirection ? `\n   [Direction: ${b.voiceDirection}]` : '';
        return `${char}${emotion}:${direction}\n   "${b.text}"`;
      })
      .join('\n\n');

    const choicesText = [
      episode.choiceA && `[CHOICE A] ${episode.choiceA.title}\n→ Action: ${episode.choiceA.actionText}`,
      episode.choiceB && `[CHOICE B] ${episode.choiceB.title}\n→ Action: ${episode.choiceB.actionText}`,
      episode.choiceC && `[CHOICE C] ${episode.choiceC.title}\n→ Action: ${episode.choiceC.actionText}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const screenplayText = `========================================================================
EPISODE: ${episode.code} — "${episode.title.toUpperCase()}"
========================================================================
SETTING: ${episode.settingLabel}
ACTIVE CAST: ${castNames}
STRUCTURE: ${episode.structureType.toUpperCase()}
AUDIO SCORE: ${episode.audioTrackDescription}

SCENE 1: OPENING STAKES & ATMOSPHERE
------------------------------------------------------------------------
${episode.synopsis}

[CAMERA CUT: LIVING STAGE · WIDE GROUP SHOT]
${episode.visualDirection}

${openingScene}

SCENE 2: INTERACTIVE REALITY DECISION POINT
------------------------------------------------------------------------
THE CAST LOOKS TO YOU FOR THE FINAL VERDICT:

${choicesText}

CLIFFHANGER:
------------------------------------------------------------------------
${episode.seasonCliffhangerText || 'A sudden knock on the front doors changes everything for tomorrow!'}
========================================================================`;

    return {
      title: `${episode.code}: ${episode.title}`,
      setting: episode.settingLabel,
      cast: episode.activeCharacters.map((id) => CAST_ROSTER[id]?.name || id),
      screenplayText,
    };
  }
}

export const storyContinuityEngine = new StoryContinuityEngine();
