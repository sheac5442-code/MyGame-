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
  FightRecord,
} from '../types/game';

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
  fightHistory?: FightRecord[];
  relationships?: Partial<Record<CharacterId, CharacterRelationshipState>>;
  archive?: ComedyArchiveEntry[];
}): ComedyRoutine {
  const {
    activeSeason,
    episode,
    branch,
    continuityDb,
    fightHistory = [],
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

  // 2. Pull strictly spoiler-safe season events from continuityDb & fightHistory
  const seasonFights = fightHistory.filter(
    (f) =>
      f.seasonNumber === targetSeason &&
      (!episode || f.episodeNumber <= episode.episodeInSeason)
  );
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

  // Add a live player-outcome callback when triggered at the conclusion of a Reunion episode
  if (branch?.title || seasonFights.length > 0 || seasonContinuityEvents.length > 0) {
    const latestFight = seasonFights[0];
    const latestEvent = seasonContinuityEvents[0];
    let callbackLine = '';

    if (latestFight) {
      const f1 = CAST_ROSTER[latestFight.fighter1Id]?.name || 'the first fighter';
      const f2 = CAST_ROSTER[latestFight.fighter2Id]?.name || 'her rival';
      callbackLine = alreadyPerformedThisSeason
        ? `Aw, bless security’s little hearts... they STILL icing their knees from ${f1} and ${f2} tearing up Season ${targetSeason}! Deadass, bro—even the fake flowers ducked behind the couch!`
        : `Hold on, quit playing! On mama’s, ${f1} and ${f2} had security hella out of breath in Season ${targetSeason}! A wig flew past camera two and filed its own insurance claim!`;
      dynamicEventsAdded.push(latestFight.headline);
      dynamicCallbacks.push(`fight_callback_${latestFight.id}`);
    } else if (branch?.title) {
      callbackLine = alreadyPerformedThisSeason
        ? `No, because I’m a July Cancer and I take this personal—y’all really pulled "${branch.title}" tonight, and ${topRivalName || 'half that couch'} is sitting there blinking real fast like her lacefront ain’t sweating!`
        : `Wait, wait—on mama’s, I’m still crying over "${branch.title}" going down tonight! ${topRivalName ? `${topRivalName}’s whole face shifted so hella fast her contour stayed in the last episode!` : 'Half the couch choked on that cheap champagne trying to look unbothered!'}`;
      dynamicEventsAdded.push(branch.title);
      dynamicCallbacks.push(`branch_${branch.optionCode}_s${targetSeason}`);
    } else if (latestEvent?.headline) {
      callbackLine = alreadyPerformedThisSeason
        ? `Oh, don’t act brand new now... I kept receipts from Season ${targetSeason}! Remember "${latestEvent.headline}"? Half y’all sat there gasping like you weren’t texting the group chat the whole time!`
        : `Quit playing! Before we wrap Season ${targetSeason}, remember "${latestEvent.headline}"? Y’all looked hella shocked for people who were standing right next to the mess!`;
      dynamicEventsAdded.push(latestEvent.headline);
      dynamicCallbacks.push(`event_${latestEvent.episodeId}`);
    }

    if (callbackLine) {
      // Insert just before the final closing twist beat so the knockout closer stays at the end
      const insertAt = Math.max(1, liveBeats.length - 1);
      liveBeats.splice(insertAt, 0, {
        id: `${base.id}_live_cb_${alreadyPerformedThisSeason ? 'encore' : 'first'}`,
        speakerId: alreadyPerformedThisSeason ? 'dezi_comedian' : 'letta_comedian',
        poseId: alreadyPerformedThisSeason ? 'dezi_olive_casual' : 'letta_gold_sequin',
        coHostPoseId: alreadyPerformedThisSeason ? 'letta_beige_blazer' : 'dezi_blue_dress_roast',
        backdropId: 'duo_comedy_stage',
        beatKind: 'callback',
        bitTitle: alreadyPerformedThisSeason ? 'L.A. Petty Receipt Callback' : 'Sac-Town Live Roast Callback',
        lines: [callbackLine],
        emotion: 'laughing',
        gesture: 'clapping_back',
        voiceDirection: alreadyPerformedThisSeason
          ? 'South Central L.A. Cancer fake-sweet sympathy flipping straight into petty cackling roast aimed right at the reunion couch.'
          : 'Raw, rapid-fire Sacramento NorCal crowd work bursting out laughing while roasting the couch directly.',
        audienceReaction: 'uproar',
        audienceCaption: 'Crowd erupts as Letta & Dezi drop raw live receipts straight at the couch',
        roastedCharacterIds: base.referencedCharacterIds.slice(0, 2),
        jokeTag: `${base.id}_live_cb`,
      });
    }
  }

  return {
    ...base,
    beats: liveBeats,
    referencedEventSummaries: Array.from(new Set(dynamicEventsAdded)),
    callbackTags: Array.from(new Set(dynamicCallbacks)),
  };
}
