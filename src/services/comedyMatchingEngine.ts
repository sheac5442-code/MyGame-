import { CAST_ROSTER } from '../data/charactersAndVoices';
import { REUNION_COMEDY_ROUTINES } from '../data/comedyStageLibrary';
import {
  ComedyArchiveEntry,
  ComedyBeat,
  ComedyRoutine,
} from '../types/comedy';
import {
  CharacterId,
  CharacterRelationshipState,
  ContinuityDatabase,
  EpisodeChoiceBranch,
  EpisodeData,
} from '../types/game';
import {
  buildDeziLettaDynamicRoast,
  buildLiveNarrativeContext,
} from './masterNarrativeEngine';

const COMEDY_ARCHIVE_STORAGE_KEY = 'bgm_comedy_reunion_archive_v1';

export function loadComedyArchive(): ComedyArchiveEntry[] {
  try {
    const raw = window.localStorage.getItem(COMEDY_ARCHIVE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveComedyArchiveEntry(entry: ComedyArchiveEntry): ComedyArchiveEntry[] {
  const existing = loadComedyArchive();
  const deduped = [
    entry,
    ...existing.filter(
      (item) =>
        !(
          item.routineId === entry.routineId &&
          item.seasonNumber === entry.seasonNumber &&
          item.performedAt === entry.performedAt
        )
    ),
  ].slice(0, 120);

  try {
    window.localStorage.setItem(COMEDY_ARCHIVE_STORAGE_KEY, JSON.stringify(deduped));
  } catch {
    // ignore storage quota errors
  }
  return deduped;
}

/**
 * Checks whether a Reunion comedy script contains zero future-season spoilers
 * relative to the player's currently unlocked / played season & episode progress.
 */
export function verifyComedyRoutineContinuity(
  routine: ComedyRoutine,
  context: {
    activeSeason: number;
    episode?: EpisodeData | null;
  }
): { valid: boolean; reason?: string } {
  const ceilingSeason = context.episode?.season || context.activeSeason || 1;
  if (routine.seasonNumber > ceilingSeason) {
    return {
      valid: false,
      reason: `Spoiler locked until Season ${routine.seasonNumber} Reunion`,
    };
  }
  return { valid: true };
}

/**
 * Selects the unique Season-specific Reunion routine for Dezi & Letta and enriches
 * it cleanly with spoiler-safe live continuity callbacks (established fights, player
 * branch choices, and rival tension) without ever inventing contradicting lore or
 * repeating verbatim callbacks when replayed.
 */
export function selectComedyRoutineForReunion(params: {
  activeSeason: number;
  episode?: EpisodeData | null;
  branch?: EpisodeChoiceBranch | null;
  continuityDb?: ContinuityDatabase;
  relationships?: Partial<Record<CharacterId, CharacterRelationshipState>>;
  archive?: ComedyArchiveEntry[];
}): ComedyRoutine {
  const {
    activeSeason,
    episode,
    branch,
    continuityDb,
    relationships = {} as Partial<Record<CharacterId, CharacterRelationshipState>>,
    archive = loadComedyArchive(),
  } = params;

  const targetSeason = episode?.season || activeSeason || 1;

  // 1. Exact season routine match (fallback strictly <= targetSeason to stay spoiler-free)
  const exactSeasonRoutine =
    REUNION_COMEDY_ROUTINES.find((r) => r.seasonNumber === targetSeason) ||
    REUNION_COMEDY_ROUTINES.filter((r) => r.seasonNumber <= targetSeason).slice(-1)[0] ||
    REUNION_COMEDY_ROUTINES[0];

  const base = exactSeasonRoutine;
  const alreadyPerformedThisSeason = archive.some(
    (a) => a.seasonNumber === targetSeason && a.routineId === base.id
  );

  // 2. Pull strictly spoiler-safe season events from continuityDb
  const seasonContinuityEvents = (continuityDb?.events || []).filter(
    (ev) => ev.season === targetSeason
  );

  // Find hottest established rivalry within this season's cast
  let topRivalName: string | null = null;
  let topRivalScore = -1;
  base.referencedCharacterIds.forEach((cid) => {
    const rel = relationships[cid];
    if (rel && rel.rivalry > topRivalScore && !rel.eliminated) {
      topRivalScore = rel.rivalry;
      topRivalName = CAST_ROSTER[cid]?.name || null;
    }
  });

  const liveBeats: ComedyBeat[] = [...base.beats];
  const dynamicEventsAdded: string[] = [...base.referencedEventSummaries];
  const dynamicCallbacks: string[] = [...base.callbackTags];

  // Add a dynamic two-beat Dezi (LA chaos) + Letta (Sacramento deadpan) live fourth-wall roast
  if (branch?.title || seasonContinuityEvents.length > 0) {
    const liveCtx = buildLiveNarrativeContext({
      seasonNumber: targetSeason,
      relationships,
      continuityDb,
    });
    const dynamicRoast = buildDeziLettaDynamicRoast({
      seasonNumber: targetSeason,
      branch,
      liveCtx: topRivalName
        ? { ...liveCtx, topRivalName }
        : liveCtx,
      alreadyPerformedThisSeason,
    });
    const deziSetupLine = dynamicRoast.deziSetupLine;
    const lettaPunchline = dynamicRoast.lettaPunchline;
    dynamicEventsAdded.push(dynamicRoast.eventSummary);
    dynamicCallbacks.push(dynamicRoast.callbackTag);

    if (deziSetupLine && lettaPunchline) {
      // Insert rapid-fire Dezi -> Letta callback exchange right before the final closing twist beat
      const insertAt = Math.max(1, liveBeats.length - 1);
      liveBeats.splice(
        insertAt,
        0,
        {
          id: `${base.id}_live_cb_dezi_${alreadyPerformedThisSeason ? 'encore' : 'first'}`,
          speakerId: 'dezi_comedian',
          poseId: 'dezi_olive_casual',
          coHostPoseId: 'letta_beige_blazer',
          backdropId: 'duo_comedy_stage',
          beatKind: 'callback',
          bitTitle: 'LA Five-Alarm Live Receipt',
          lines: [deziSetupLine],
          emotion: 'laughing',
          gesture: 'pointing',
          voiceDirection:
            'Fast-talking, animated LA storytelling bursting out with vocal sound effects, July Cancer oversharing, and explosive comedic timing aimed straight at the couch.',
          audienceReaction: 'crowd_laugh',
          audienceCaption: 'Crowd erupts as Dezi turns live season receipts into a frantic LA emergency',
          roastedCharacterIds: base.referencedCharacterIds.slice(0, 2),
          jokeTag: `${base.id}_live_cb_dezi`,
        },
        {
          id: `${base.id}_live_cb_letta_${alreadyPerformedThisSeason ? 'encore' : 'first'}`,
          speakerId: 'letta_comedian',
          poseId: 'letta_gold_sequin',
          coHostPoseId: 'dezi_blue_dress_roast',
          backdropId: 'duo_comedy_stage',
          beatKind: 'punchline',
          bitTitle: 'Sacramento Deadpan Reality Check',
          lines: [lettaPunchline],
          emotion: 'confident',
          gesture: 'clapping_back',
          voiceDirection:
            'Smooth, commanding Sacramento voice with an iconic pause and heavy side-eye—grounding Dezi’s chaos with a brutal grown-woman deadpan punchline.',
          audienceReaction: 'uproar',
          audienceCaption: 'Club roars as Letta drops a surgical Sacramento truth bomb right on the couch',
          roastedCharacterIds: base.referencedCharacterIds.slice(0, 2),
          jokeTag: `${base.id}_live_cb_letta`,
        }
      );
    }
  }

  return {
    ...base,
    beats: liveBeats,
    referencedEventSummaries: Array.from(new Set(dynamicEventsAdded)),
    callbackTags: Array.from(new Set(dynamicCallbacks)),
  };
}

export type DeziLettaBanterContext = 'confessional' | 'comedy_set' | 'mansion_boardroom';

export interface DeziLettaBanterPair {
  context: DeziLettaBanterContext;
  deziLine: string;
  lettaLine: string;
  deziVoiceDirection: string;
  lettaVoiceDirection: string;
}

const DEZI_LETTA_BANTER_BANK: Record<DeziLettaBanterContext, Array<{ dezi: string; letta: string }>> = {
  mansion_boardroom: [
    {
      dezi: 'Hold on, time out! Why nobody told me this boardroom meeting was gonna feel like a parole hearing?! Look at my edges—I’m sweating like I got warrants in three counties! I’m a July Cancer, baby, I will cry, sign the contract, and roast your outfit all in the same breath!',
      letta: 'Let me tell you somethin’ right now—I ain’t scared of none of y’all in this mansion OR this boardroom! You came in here with a three-dollar budget and fifty-dollar audacity. Fix your face before I hurt your feelings for free!',
    },
    {
      dezi: 'WEE-OOO, EMERGENCY IN THE FOYER! One housemate yelling "check my résumé!"—the other yelling "check your credit score!"—meanwhile I’m clutching my purse going *GASP!* somebody lock the snacks before they flip the island!',
      letta: 'Pause right there. Grown women screaming over a marble table while the actual check sits untouched on the counter. Sit down, fold your hands, and let the adults handle the math.',
    },
  ],
  confessional: [
    {
      dezi: 'Wait—is the red light on?! *SKRRRT!* Look, don’t judge me, I’m a July Cancer—yes, I cried in the pantry for four minutes, yes, I ate two shrimp skewers while crying, AND yes, I still remembered every lie they told in the living room!',
      letta: 'Let me tell you somethin’ about confessionals... everybody gets real brave when it’s just them and a tripod. Keep that exact same volume when you step back out into the hallway, sweetheart.',
    },
    {
      dezi: 'OH NO, PRODUCER, ZOOM IN ON MY FACE! Did you see that investor try sliding a shady clause past the table like nobody went to school?! My heart went *BOOM-BOOM-BOOM!*—I almost threw my shoe at the projector!',
      letta: 'Relax, Dezi, keep your shoes on. Shady men always fold the second you stop smiling and ask them to read paragraph four out loud. Watch how quick his throat gets dry.',
    },
  ],
  comedy_set: [
    {
      dezi: 'STOP EVERYTHING! I love this mansion because every "quick brunch" turns into a courtroom drama—*BEEP-BEEP!*—eggs ain’t even hit the plate yet and somebody’s already yelling "pull up the screenshots from last summer!"',
      letta: 'Now hold on... let that marinate. If you gotta bring a binder of screenshots to eat pancakes, baby, you don’t need brunch—you need a nap and some boundaries.',
    },
  ],
};

/**
 * Generates a high-energy LA Dezi setup paired with a commanding Sacramento deadpan Letta reality check
 * for Confessionals, Comedy Sets, or Mansion/Boardroom banter.
 */
export function generateDeziLettaSceneBanter(
  context: DeziLettaBanterContext,
  seedIndex = 0
): DeziLettaBanterPair {
  const pool = DEZI_LETTA_BANTER_BANK[context];
  const entry = pool[Math.abs(seedIndex) % pool.length];
  return {
    context,
    deziLine: entry.dezi,
    lettaLine: entry.letta,
    deziVoiceDirection:
      'Fast-talking, wildly expressive LA storytelling with vocal sound effects, fearless oversharing, and rapid punchlines.',
    lettaVoiceDirection:
      'Smooth, commanding Sacramento deadpan cadence with iconic rhythmic pauses, heavy side-eye, and brutal grown-woman truth bombs.',
  };
}

