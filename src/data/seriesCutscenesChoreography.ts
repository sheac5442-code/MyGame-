import { ALL_REBOOT_EPISODES, getRebootEpisodesBySeason } from './rebootEpisodes';
import { CAST_ROSTER } from './charactersAndVoices';
import { VENUES } from './venuesAndStore';
import { CharacterId, EmotionState, EpisodeData, GestureState, VenueId } from '../types/game';
import type {
  CinematicCutsceneDefinition,
  CutsceneActorMotion,
  CutsceneBeat,
  CutsceneCameraPreset,
  CutsceneEnvironmentId,
  CutsceneId,
  CutsceneLightingGrade,
  CutsceneStageActor,
  CutsceneTvCameraMove,
} from './cinematicCutscenesData';
import type { CutsceneMusicMood, CutsceneSfxCue } from '../services/cutsceneMusicEngine';

type SeriesMomentKind =
  | 'premiere_arrival'
  | 'midseason_clash'
  | 'elimination_twist'
  | 'season_finale'
  | 'centennial_countdown';

/**
 * Maps an episode's VenueId to the closest 3D WebGL stage fallback environment while
 * the cutscene player renders the exact existing venue backdrop (`VENUES[venueId].backgroundUrl`).
 */
function mapVenueToEnvironment(venueId: VenueId): CutsceneEnvironmentId {
  switch (venueId) {
    case VenueId.BOARDROOM_COURT:
      return 'boardroom';
    case VenueId.GRAND_FOYER:
    case VenueId.MANSION_DRIVEWAY:
      return 'office_lobby';
    case VenueId.VIP_LOUNGE:
    case VenueId.LUXURY_BOUTIQUE:
    case VenueId.GLAM_SUITE:
    case VenueId.PENTHOUSE_APARTMENT:
    case VenueId.GEN1_HERITAGE_STUDY:
    case VenueId.GEN2_MODERN_LOFT:
    case VenueId.GEN3_CREATOR_LOFT:
      return 'company_lounge';
    case VenueId.ROOFTOP_RESTAURANT:
    case VenueId.BEACH_CLUB:
    case VenueId.INTERNATIONAL_YACHT:
    case VenueId.NEIGHBORHOOD_STREET:
    case VenueId.GEN2_FASHION_DISTRICT:
    case VenueId.GEN3_COURTSIDE_PARK:
      return 'rooftop_night';
    case VenueId.CONFESSIONAL_ROOM:
    case VenueId.SOUNDSTAGE_STUDIO:
    case VenueId.POETS_CORNER:
      return 'confessional_studio';
    case VenueId.EXECUTIVE_KITCHEN:
    case VenueId.GEN1_ESTATE_TERRACE:
      return 'upscale_restaurant';
    case VenueId.CITY_NIGHTCLUB:
    case VenueId.AUDITION_STAGE:
    case VenueId.REUNION_STAGE:
      return 'investor_room';
    default:
      return 'company_lounge';
  }
}

/**
 * Normalizes any episode CharacterId into a valid CutsceneStageActor speakerKey
 * (preserving canonical `amara` -> `nylah`, `shea`/`tyshea` -> `monique`).
 */
export function normalizeToCutsceneSpeakerKey(cid: string | undefined): string {
  if (!cid) return 'nylah';
  const key = cid.toLowerCase();
  if (key === 'amara' || key === 'nylah') return 'nylah';
  if (key === 'shea' || key === 'tyshea') return 'monique';
  if (key === 'roxanne') return 'roxy';
  if (key === 'roxie') return 'roxy';
  if (key === 'racquel') return 'raquel';
  return key;
}

function getCharacterDisplayName(speakerKey: string): string {
  if (speakerKey === 'nylah') return 'Nylah';
  if (speakerKey === 'monique') return 'Tyshea';
  if (speakerKey === 'narrator') return 'Narrator';
  const roster = CAST_ROSTER[speakerKey as CharacterId];
  if (roster?.name) return roster.name;
  return speakerKey.charAt(0).toUpperCase() + speakerKey.slice(1);
}

function getCharacterRoleTag(speakerKey: string): string {
  if (speakerKey === 'nylah') return 'The Boss & Dealmaker';
  if (speakerKey === 'monique') return 'Executive Producer · House Founder';
  const roster = CAST_ROSTER[speakerKey as CharacterId];
  return roster?.moniker || 'Featured Cast';
}

function getCharacterAccent(speakerKey: string): string {
  if (speakerKey === 'nylah') return CAST_ROSTER.amara?.accentColor || '#f97316';
  const roster = CAST_ROSTER[speakerKey as CharacterId];
  return roster?.accentColor || '#ec4899';
}

function cleanExcerpt(text: string | undefined, maxLen = 175): string {
  if (!text) return '';
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  const slice = cleaned.slice(0, maxLen);
  const lastBreak = Math.max(
    slice.lastIndexOf('.'),
    slice.lastIndexOf('!'),
    slice.lastIndexOf('?')
  );
  if (lastBreak >= Math.floor(maxLen * 0.55)) {
    return slice.slice(0, lastBreak + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(' ');
  return `${slice.slice(0, lastSpace > 40 ? lastSpace : maxLen).trim()}...`;
}

function getDistinctCastKeys(ep: EpisodeData): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  const pushKey = (raw: string | undefined) => {
    if (!raw || raw === 'narrator' || raw === 'player' || raw === 'confessional') return;
    const norm = normalizeToCutsceneSpeakerKey(raw);
    if (!seen.has(norm)) {
      seen.add(norm);
      ordered.push(norm);
    }
  };

  for (const cid of ep.activeCharacters || []) pushKey(cid);
  for (const beat of ep.openingBeats || []) pushKey(beat.speakerId);
  for (const cp of ep.decisionCheckpoints || []) {
    for (const lb of cp.leadBeats || []) pushKey(lb.speakerId);
  }
  if (ordered.length === 0) {
    ordered.push('nylah', 'carmen', 'jayda', 'saige');
  }
  while (ordered.length < 3) {
    for (const fallback of ['carmen', 'jayda', 'nylah', 'saige', 'monique']) {
      if (!seen.has(fallback)) {
        seen.add(fallback);
        ordered.push(fallback);
      }
      if (ordered.length >= 3) break;
    }
  }
  return ordered.slice(0, 5);
}

function extractDialogueLine(
  ep: EpisodeData,
  preferredSpeaker: string,
  section: 'opening' | 'cp2' | 'cp3' | 'any'
): string | null {
  const pools: Array<Array<{ speakerId: string; text: string }>> = [];
  if (section === 'opening') {
    pools.push(ep.openingBeats || []);
  } else if (section === 'cp2') {
    pools.push(ep.decisionCheckpoints?.[1]?.leadBeats || []);
    pools.push(ep.openingBeats || []);
  } else if (section === 'cp3') {
    pools.push(ep.decisionCheckpoints?.[2]?.leadBeats || []);
    pools.push(ep.decisionCheckpoints?.[1]?.leadBeats || []);
    pools.push(ep.openingBeats || []);
  } else {
    pools.push(ep.openingBeats || []);
    pools.push(ep.decisionCheckpoints?.[1]?.leadBeats || []);
    pools.push(ep.decisionCheckpoints?.[2]?.leadBeats || []);
  }

  for (const pool of pools) {
    for (const beat of pool) {
      if (
        beat?.text &&
        beat.speakerId !== 'narrator' &&
        normalizeToCutsceneSpeakerKey(beat.speakerId) === preferredSpeaker
      ) {
        return cleanExcerpt(beat.text, 165);
      }
    }
  }
  return null;
}

function stageLineup(
  keys: string[],
  activeKey: string | null,
  opts?: {
    motions?: Partial<Record<string, CutsceneActorMotion>>;
    emotions?: Partial<Record<string, EmotionState>>;
    gestures?: Partial<Record<string, GestureState>>;
    closeupFocus?: boolean;
  }
): CutsceneStageActor[] {
  const subset = keys.slice(0, 4);
  const count = subset.length;
  return subset.map((speakerKey, idx) => {
    const slotX =
      count === 1
        ? 0
        : count === 2
          ? idx === 0
            ? -0.44
            : 0.44
          : Number((-0.68 + (idx / (count - 1)) * 1.36).toFixed(2));
    const isActive = activeKey === speakerKey;
    const defaultMotion: CutsceneActorMotion =
      isActive && opts?.closeupFocus ? 'closeup_focus' : isActive ? 'step_forward' : 'idle';
    return {
      speakerKey,
      slotX,
      scale: isActive ? (count <= 2 ? 1.08 : 1.02) : count <= 2 ? 0.96 : 0.92,
      groundOffsetPct: 0,
      motion: opts?.motions?.[speakerKey] || defaultMotion,
      emotion: opts?.emotions?.[speakerKey] || (isActive ? 'confident' : 'suspicious'),
      gesture: opts?.gestures?.[speakerKey] || (isActive ? 'pointing' : 'idle'),
    };
  });
}

function buildMomentBeats(params: {
  cutsceneId: CutsceneId;
  ep: EpisodeData;
  kind: SeriesMomentKind;
}): CutsceneBeat[] {
  const { cutsceneId, ep, kind } = params;
  const envId = mapVenueToEnvironment(ep.venueId);
  const venueMeta = VENUES[ep.venueId];
  const cast = getDistinctCastKeys(ep);
  const leadA = cast[0];
  const leadB = cast[1] || 'carmen';
  const leadC = cast[2] || 'saige';
  const leadD = cast[3] || leadA;

  const nameA = getCharacterDisplayName(leadA);
  const nameB = getCharacterDisplayName(leadB);
  const nameC = getCharacterDisplayName(leadC);
  const cp1Banner = ep.decisionCheckpoints?.[0]?.promptBanner?.replace(/^CHECKPOINT \d+\s*[·-]\s*/i, '') || ep.title;
  const cp2Banner = ep.decisionCheckpoints?.[1]?.promptBanner?.replace(/^CHECKPOINT \d+\s*[·-]\s*/i, '') || ep.title;
  const cp3Banner = ep.decisionCheckpoints?.[2]?.promptBanner?.replace(/^CHECKPOINT \d+\s*[·-]\s*/i, '') || ep.title;

  const lineAOpen = extractDialogueLine(ep, leadA, 'opening');
  const lineBOpen = extractDialogueLine(ep, leadB, 'opening');
  const lineACp2 = extractDialogueLine(ep, leadA, 'cp2');
  const lineBCp2 = extractDialogueLine(ep, leadB, 'cp2');
  const lineCCp2 = extractDialogueLine(ep, leadC, 'cp2');
  const lineACp3 = extractDialogueLine(ep, leadA, 'cp3');
  const lineBCp3 = extractDialogueLine(ep, leadB, 'cp3');
  const lineCCp3 = extractDialogueLine(ep, leadC, 'cp3');

  const synopsisHook = cleanExcerpt(ep.synopsis, 168);
  const visualDir = cleanExcerpt(ep.visualDirection, 140);
  const venueName = venueMeta?.name || ep.settingLabel;

  const makeBeat = (
    idx: number,
    fields: Omit<CutsceneBeat, 'id' | 'environmentId' | 'cameraPreset'> & {
      cameraPreset?: CutsceneCameraPreset;
    }
  ): CutsceneBeat => ({
    id: `${cutsceneId}_b${idx}`,
    environmentId: envId,
    cameraPreset: fields.cameraPreset || 'boardroom_wide',
    pauseBeforeMs: idx === 1 ? 260 : 140,
    pauseAfterMs: 280,
    ...fields,
  });

  if (kind === 'premiere_arrival') {
    return [
      makeBeat(1, {
        sceneHeader: `Season ${ep.season} Premiere · ${venueName}`,
        speakerKey: 'narrator',
        speakerLabel: 'Narrator',
        text: `Season ${ep.season} begins at ${venueName}. ${synopsisHook}`,
        stageDirection: visualDir || `Golden-hour wide establishing sweep across ${venueName} as cameras lock onto the arriving cast.`,
        cameraPreset: 'aerial_sunrise',
        cameraMove: 'wide_establish',
        lightingGrade: 'golden_hour',
        musicMood: 'hiphop_empire',
        sfxCue: 'bass_drop',
        actors: [],
      }),
      makeBeat(2, {
        sceneHeader: `Grand Arrival · ${nameA} Steps In`,
        speakerKey: leadA,
        speakerLabel: nameA,
        text:
          lineAOpen ||
          `Season ${ep.season} belongs to whoever moves smartest under these lights—and I didn't unpack all this couture to sit quiet.`,
        stageDirection: `Paparazzi flashbulbs pop as ${nameA} enters from stage left with full premiere energy.`,
        cameraPreset: 'lobby_walk_nyx',
        cameraMove: 'whip_pan_left',
        lightingGrade: 'flashbulbs',
        musicMood: 'hiphop_empire',
        sfxCue: 'elevator_ding',
        actors: stageLineup([leadA, leadB], leadA, {
          motions: { [leadA]: 'walk_in_left', [leadB]: 'idle' },
          emotions: { [leadA]: 'confident', [leadB]: 'suspicious' },
          gestures: { [leadA]: 'hands_on_hips', [leadB]: 'leaning_in' },
        }),
      }),
      makeBeat(3, {
        sceneHeader: `First Spark · ${nameB} Claps Back`,
        speakerKey: leadB,
        speakerLabel: nameB,
        text:
          lineBOpen ||
          `Relax, ${nameA}—everybody talks big at the front doors until the real house receipts hit the table.`,
        stageDirection: `Camera whip-pans across ${venueName} onto ${nameB} as tension ignites before the luggage even settles.`,
        cameraPreset: 'boardroom_speaker_right',
        cameraMove: 'whip_pan_right',
        lightingGrade: 'golden_hour',
        musicMood: 'hiphop_empire',
        actors: stageLineup([leadA, leadB, leadC], leadB, {
          motions: { [leadB]: 'walk_in_right', [leadC]: 'step_forward' },
          emotions: { [leadA]: 'amused', [leadB]: 'angry', [leadC]: 'shocked' },
          gestures: { [leadB]: 'clapping_back', [leadA]: 'hair_flip' },
        }),
      }),
      makeBeat(4, {
        sceneHeader: `Split-Screen Tension · ${nameA} vs. ${nameB}`,
        speakerKey: leadC,
        speakerLabel: nameC,
        text: `Hold up—nobody's even claimed a suite yet and ${nameA} and ${nameB} are already locked in for "${ep.title}"!`,
        stageDirection: `Split-screen tension locks ${nameA} and ${nameB} face-to-face as the Season ${ep.season} premiere explodes live.`,
        cameraPreset: 'restaurant_faceoff',
        cameraMove: 'split_screen',
        splitScreenActors: [leadA, leadB],
        lightingGrade: 'crimson_clash',
        musicMood: 'boardroom_tension',
        sfxCue: 'suspense_hit',
        actors: stageLineup([leadA, leadB], leadA, {
          emotions: { [leadA]: 'confident', [leadB]: 'angry' },
          gestures: { [leadA]: 'pointing', [leadB]: 'clapping_back' },
        }),
      }),
      makeBeat(5, {
        sceneHeader: `Season ${ep.season} · Episode 1`,
        speakerKey: 'title_card',
        speakerLabel: 'Baddies to Boardrooms',
        text: `SEASON ${ep.season} PREMIERE — ${ep.title.toUpperCase()}`,
        stageDirection: `Cut to black as the Season ${ep.season} premiere title card hits.`,
        cameraPreset: 'boardroom_wide',
        cameraMove: 'slow_push_in',
        lightingGrade: 'velvet_glam',
        musicMood: 'hiphop_empire',
        sfxCue: 'bass_drop',
        cutToBlack: true,
        titleCardLines: [`SEASON ${ep.season} · PREMIERE`, ep.title.toUpperCase()],
        pauseAfterMs: 1800,
        actors: [],
      }),
    ];
  }

  if (kind === 'midseason_clash') {
    const clashAlert =
      ep.structureType === 'mole_alliance' || ep.structureType === 'bombshell_twist'
        ? 'SECRET ALLIANCE & TWIST EXPOSED'
        : 'EXPLOSIVE HOUSE CONFRONTATION';

    return [
      makeBeat(1, {
        sceneHeader: `${ep.code} · ${clashAlert}`,
        speakerKey: 'narrator',
        speakerLabel: 'Narrator',
        text: `Moments after ${cp1Banner.toLowerCase()}, the air inside ${venueName} shifts cold—and every secret in "${ep.title}" steps into the spotlight.`,
        stageDirection: `Cool tension shadows sweep across ${venueName} as cameras close in on the confrontation.`,
        cameraPreset: 'boardroom_wide',
        cameraMove: 'wide_establish',
        lightingGrade: 'cool_tension',
        musicMood: 'boardroom_tension',
        sfxCue: 'suspense_hit',
        actors: stageLineup([leadA, leadB, leadC], null, {
          emotions: { [leadA]: 'suspicious', [leadB]: 'scheming', [leadC]: 'shocked' },
        }),
      }),
      makeBeat(2, {
        sceneHeader: `Confrontation · ${nameA} Calls It Out`,
        speakerKey: leadA,
        speakerLabel: nameA,
        text:
          lineACp2 ||
          `Don't switch up now, ${nameB}! Everybody in this room saw the receipts—say it straight to my face while the cameras are rolling!`,
        stageDirection: `Rapid whip-pan snaps onto ${nameA} stepping forward with handheld camera shake amplifying the heat.`,
        cameraPreset: 'boardroom_speaker_left',
        cameraMove: 'whip_pan_left',
        lightingGrade: 'crimson_clash',
        musicMood: 'boardroom_tension',
        actors: stageLineup([leadA, leadB, leadC], leadA, {
          emotions: { [leadA]: 'angry', [leadB]: 'shocked', [leadC]: 'suspicious' },
          gestures: { [leadA]: 'pointing', [leadB]: 'shrugging' },
        }),
      }),
      makeBeat(3, {
        sceneHeader: `Split-Screen Showdown · ${nameA} vs. ${nameB}`,
        speakerKey: leadB,
        speakerLabel: nameB,
        text:
          lineBCp2 ||
          `You want smoke on camera, ${nameA}? Careful whose secrets you pull into daylight—because my ledger has your name on page one too!`,
        stageDirection: `Split-screen tension shot locks ${nameA} and ${nameB} eye-to-eye as voices collide.`,
        cameraPreset: 'restaurant_faceoff',
        cameraMove: 'split_screen',
        splitScreenActors: [leadA, leadB],
        lightingGrade: 'crimson_clash',
        musicMood: 'boardroom_tension',
        sfxCue: 'bass_drop',
        actors: stageLineup([leadA, leadB], leadB, {
          emotions: { [leadA]: 'angry', [leadB]: 'angry' },
          gestures: { [leadA]: 'pointing', [leadB]: 'clapping_back' },
        }),
      }),
      makeBeat(4, {
        sceneHeader: `Heated Fallout · Handheld Cam`,
        speakerKey: leadC,
        speakerLabel: nameC,
        text:
          lineCCp2 ||
          `Whoa—everybody freeze! If this blows up right here in ${venueName}, the entire house alliance splits down the middle before Act Two!`,
        stageDirection: `Handheld documentary shake tracks ${nameC} stepping between both camps as shock ripples across the room.`,
        cameraPreset: 'table_reaction_pan',
        cameraMove: 'handheld_shake',
        lightingGrade: 'crimson_clash',
        musicMood: 'night_suspense',
        actors: stageLineup([leadA, leadC, leadB], leadC, {
          emotions: { [leadA]: 'angry', [leadC]: 'shocked', [leadB]: 'scheming' },
          gestures: { [leadC]: 'clapping_back', [leadB]: 'leaning_in' },
        }),
      }),
      makeBeat(5, {
        sceneHeader: `Private Confessional · ${nameA}`,
        speakerKey: leadA,
        speakerLabel: nameA,
        text: `Believe what you want—after tonight's turning point in "${ep.title}", nobody in Season ${ep.season} plays by the old rules anymore.`,
        stageDirection: `Slow dramatic push-in inside the confessional lens as ${nameA}'s eyes narrow.`,
        cameraPreset: 'confessional_closeup',
        cameraMove: 'slow_push_in',
        lightingGrade: 'cool_tension',
        musicMood: 'night_suspense',
        confessionalBanner: {
          name: nameA,
          role: getCharacterRoleTag(leadA),
          accentHex: getCharacterAccent(leadA),
        },
        actors: stageLineup([leadA], leadA, {
          closeupFocus: true,
          emotions: { [leadA]: 'scheming' },
          gestures: { [leadA]: 'leaning_in' },
        }),
      }),
    ];
  }

  if (kind === 'elimination_twist') {
    const isElim = Boolean(
      ep.isEliminationEpisode ||
        ep.structureType === 'elimination_night' ||
        (ep.graduatingCharacters && ep.graduatingCharacters.length > 0)
    );
    const departingKey = ep.graduatingCharacters?.[0]?.characterId
      ? normalizeToCutsceneSpeakerKey(ep.graduatingCharacters[0].characterId)
      : leadB;
    const departingName = getCharacterDisplayName(departingKey);
    const stageHeadline = isElim ? 'ELIMINATION & HOUSE VERDICT' : 'HIGH-STAKES TURNING POINT';

    return [
      makeBeat(1, {
        sceneHeader: `${ep.code} · ${stageHeadline}`,
        speakerKey: 'narrator',
        speakerLabel: 'Narrator',
        text: isElim
          ? `The lights dim across ${venueName}. After ${cp2Banner.toLowerCase()}, the Season ${ep.season} verdict is sealed—and somebody's keycard is on the line.`
          : `Inside ${venueName}, the fallout from ${cp2Banner.toLowerCase()} triggers the twist nobody saw coming in "${ep.title}".`,
        stageDirection: `Noir shadows tighten across ${venueName} as every castmate holds their breath.`,
        cameraPreset: 'investor_wide',
        cameraMove: 'wide_establish',
        lightingGrade: 'noir_shadow',
        musicMood: 'night_suspense',
        sfxCue: 'suspense_hit',
        actors: stageLineup([leadA, departingKey, leadC], null, {
          emotions: { [leadA]: 'suspicious', [departingKey]: 'shocked', [leadC]: 'shocked' },
        }),
      }),
      makeBeat(2, {
        sceneHeader: `Shock Reaction · Slow Push-In`,
        speakerKey: leadA,
        speakerLabel: nameA,
        text:
          lineACp3 ||
          `We laid every receipt on the marble, ${departingName}—there's no hiding behind side chats anymore. It's time to face the final vote.`,
        stageDirection: `Slow dramatic push-in holds tightly on ${nameA} delivering the decisive verdict.`,
        cameraPreset: 'nyx_freeze_zoom',
        cameraMove: 'slow_push_in',
        lightingGrade: 'cool_tension',
        musicMood: 'night_suspense',
        actors: stageLineup([leadA], leadA, {
          closeupFocus: true,
          emotions: { [leadA]: 'confident' },
          gestures: { [leadA]: 'pointing' },
        }),
      }),
      makeBeat(3, {
        sceneHeader: `Split-Screen Verdict · ${nameA} vs. ${departingName}`,
        speakerKey: departingKey,
        speakerLabel: departingName,
        text:
          lineBCp3 ||
          `You think pushing me out of this room ends the story?! Keep watching the headlines—I'm walking out with my crown straight!`,
        stageDirection: `Split-screen tension captures ${nameA}'s icy stare against ${departingName}'s stunned defiance.`,
        cameraPreset: 'marcus_desk_faceoff',
        cameraMove: 'split_screen',
        splitScreenActors: [leadA, departingKey],
        lightingGrade: 'crimson_clash',
        musicMood: 'boardroom_tension',
        sfxCue: 'bass_drop',
        actors: stageLineup([leadA, departingKey], departingKey, {
          emotions: { [leadA]: 'confident', [departingKey]: 'angry' },
          gestures: { [departingKey]: 'clapping_back' },
        }),
      }),
      makeBeat(4, {
        sceneHeader: isElim ? `The Walk-Out · ${departingName}` : `The Aftershock · ${nameC}`,
        speakerKey: leadC,
        speakerLabel: nameC,
        text:
          lineCCp3 ||
          `My jaw is literally on the floor. After what just happened in "${ep.title}", the finale is about to shake the whole franchise!`,
        stageDirection: isElim
          ? `${departingName} steps away toward the exit doors as ${nameC} and ${nameA} react in stunned silence.`
          : `Handheld camera captures ${nameC}'s shocked reaction as the room braces for Act Three.`,
        cameraPreset: 'hallway_night_nyx',
        cameraMove: 'handheld_shake',
        lightingGrade: 'noir_shadow',
        musicMood: 'night_suspense',
        actors: stageLineup([leadC, leadA, departingKey], leadC, {
          motions: { [departingKey]: 'walk_away', [leadC]: 'step_forward' },
          emotions: { [leadC]: 'shocked', [leadA]: 'suspicious', [departingKey]: 'angry' },
          gestures: { [leadC]: 'shrugging' },
        }),
      }),
    ];
  }

  if (kind === 'centennial_countdown') {
    return [
      makeBeat(1, {
        sceneHeader: `Season 25 · Centennial Eve`,
        speakerKey: 'narrator',
        speakerLabel: 'Narrator',
        text: `Two hundred and ninety-nine episodes of alliances, betrayals, and boardroom crowns have led to one final night above the skyline.`,
        stageDirection: `Wide golden-hour skyline sweep across ${venueName} as four generations assemble for the Centennial Countdown.`,
        cameraPreset: 'rooftop_skyline',
        cameraMove: 'wide_establish',
        lightingGrade: 'golden_hour',
        musicMood: 'rooftop_finale',
        sfxCue: 'bass_drop',
        actors: stageLineup([leadA, leadB, leadC, leadD], null, {
          emotions: { [leadA]: 'confident', [leadB]: 'confident', [leadC]: 'amused', [leadD]: 'confident' },
        }),
      }),
      makeBeat(2, {
        sceneHeader: `Founders' Skyline Summit`,
        speakerKey: leadA,
        speakerLabel: nameA,
        text:
          lineACp3 ||
          `Look around this terrace—every scar, every audit, and every victory built a house nobody can ever foreclose on again.`,
        stageDirection: `Slow cinematic push-in on ${nameA} bathed in warm sunset gold as flashbulbs ignite across the balcony.`,
        cameraPreset: 'rooftop_skyline',
        cameraMove: 'slow_push_in',
        lightingGrade: 'flashbulbs',
        musicMood: 'rooftop_finale',
        actors: stageLineup([leadA, leadB, leadC], leadA, {
          emotions: { [leadA]: 'confident', [leadB]: 'laughing', [leadC]: 'confident' },
          gestures: { [leadA]: 'hands_on_hips' },
        }),
      }),
      makeBeat(3, {
        sceneHeader: `One Stage Left`,
        speakerKey: leadB,
        speakerLabel: nameB,
        text:
          lineBCp3 ||
          `Tomorrow night is Episode 300—Stage 300. Every era steps onto one stage, and the whole world watches how queens seal a legacy.`,
        stageDirection: `Whip-pan lands on ${nameB} raising a toast as the city lights blaze in velvet glam.`,
        cameraPreset: 'rooftop_helicopter_pullback',
        cameraMove: 'whip_pan_right',
        lightingGrade: 'velvet_glam',
        musicMood: 'rooftop_finale',
        showHelicopter: true,
        sfxCue: 'helicopter_pass',
        actors: stageLineup([leadA, leadB, leadC], leadB, {
          emotions: { [leadA]: 'confident', [leadB]: 'confident', [leadC]: 'laughing' },
          gestures: { [leadB]: 'pointing' },
        }),
      }),
      makeBeat(4, {
        sceneHeader: `Next · Grand Series Finale`,
        speakerKey: 'title_card',
        speakerLabel: 'Baddies to Boardrooms',
        text: `NEXT EPISODE — EPISODE 300: STAGE 300 GRAND SERIES FINALE`,
        stageDirection: `Cut to black as the Episode 300 Centennial title card illuminates.`,
        cameraPreset: 'rooftop_helicopter_pullback',
        cameraMove: 'slow_push_in',
        lightingGrade: 'velvet_glam',
        musicMood: 'rooftop_finale',
        sfxCue: 'bass_drop',
        cutToBlack: true,
        titleCardLines: ['CENTENNIAL COUNTDOWN', 'NEXT: EPISODE 300 · STAGE 300'],
        pauseAfterMs: 2100,
        actors: [],
      }),
    ];
  }

  // Default: 'season_finale' (Seasons 2–24 Finale / Reunion Cliffhanger)
  const cliffhangerLine =
    cleanExcerpt(ep.seasonCliffhangerText, 175) ||
    `Season ${ep.season} closes in fire—and Season ${ep.season + 1} is already knocking at the mansion gates.`;

  return [
    makeBeat(1, {
      sceneHeader: `Season ${ep.season} Finale · ${venueName}`,
      speakerKey: 'narrator',
      speakerLabel: 'Narrator',
      text: `The lights blaze across ${venueName} as Season ${ep.season} reaches its unforgettable final curtain: "${ep.title}".`,
      stageDirection: `Grand wide establishing shot with red-carpet paparazzi flashbulbs sweeping across the Season ${ep.season} finale stage.`,
      cameraPreset: 'rooftop_skyline',
      cameraMove: 'wide_establish',
      lightingGrade: 'flashbulbs',
      musicMood: 'rooftop_finale',
      sfxCue: 'bass_drop',
      actors: stageLineup([leadA, leadB, leadC, leadD], null, {
        emotions: { [leadA]: 'confident', [leadB]: 'amused', [leadC]: 'confident', [leadD]: 'scheming' },
      }),
    }),
    makeBeat(2, {
      sceneHeader: `Final Word · ${nameA}`,
      speakerKey: leadA,
      speakerLabel: nameA,
      text:
        lineACp3 ||
        `We walked into Season ${ep.season} with targets on our backs—and we're walking off this finale stage owning the whole damn boardroom.`,
      stageDirection: `Velvet-glam spotlights sweep onto ${nameA} as cameras push smoothly in.`,
      cameraPreset: 'boardroom_speaker_left',
      cameraMove: 'slow_push_in',
      lightingGrade: 'velvet_glam',
      musicMood: 'rooftop_finale',
      actors: stageLineup([leadA, leadB, leadC], leadA, {
        emotions: { [leadA]: 'confident', [leadB]: 'confident', [leadC]: 'laughing' },
        gestures: { [leadA]: 'hands_on_hips' },
      }),
    }),
    makeBeat(3, {
      sceneHeader: `Split-Screen Finale Tension · ${nameA} & ${nameB}`,
      speakerKey: leadB,
      speakerLabel: nameB,
      text:
        lineBCp3 ||
        `Celebrate tonight if you want, ${nameA}—because the ink on ${cp3Banner.toLowerCase()} isn't even dry, and next season changes everything.`,
      stageDirection: `Split-screen tension locks ${nameA} and ${nameB} as one final bombshell lands before the season closes.`,
      cameraPreset: 'restaurant_faceoff',
      cameraMove: 'split_screen',
      splitScreenActors: [leadA, leadB],
      lightingGrade: 'crimson_clash',
      musicMood: 'night_suspense',
      sfxCue: 'suspense_hit',
      actors: stageLineup([leadA, leadB], leadB, {
        emotions: { [leadA]: 'shocked', [leadB]: 'scheming' },
        gestures: { [leadB]: 'leaning_in' },
      }),
    }),
    makeBeat(4, {
      sceneHeader: `Season ${ep.season} Cliffhanger`,
      speakerKey: 'narrator',
      speakerLabel: 'Narrator',
      text: cliffhangerLine,
      stageDirection: `Slow dramatic push-in through midnight velvet shadows as the Season ${ep.season + 1} teaser locks in.`,
      cameraPreset: 'contract_signature_zoom',
      cameraMove: 'slow_push_in',
      lightingGrade: 'cool_tension',
      musicMood: 'night_suspense',
      sfxCue: 'suspense_hit',
      actors: stageLineup([leadC, leadA], leadC, {
        emotions: { [leadC]: 'shocked', [leadA]: 'confident' },
      }),
    }),
    makeBeat(5, {
      sceneHeader: `End of Season ${ep.season}`,
      speakerKey: 'title_card',
      speakerLabel: 'Baddies to Boardrooms',
      text: `END OF SEASON ${ep.season} — SEASON ${ep.season + 1} BEGINS NEXT`,
      stageDirection: `Cut to black as the Season ${ep.season} finale card resolves into the next chapter.`,
      cameraPreset: 'rooftop_helicopter_pullback',
      cameraMove: 'slow_push_in',
      lightingGrade: 'velvet_glam',
      musicMood: 'rooftop_finale',
      sfxCue: 'bass_drop',
      cutToBlack: true,
      titleCardLines: [
        `SEASON ${ep.season} FINALE COMPLETE`,
        `NEXT CHAPTER: SEASON ${ep.season + 1}`,
      ],
      pauseAfterMs: 2000,
      actors: [],
    }),
  ];
}

function pickBestMidSeasonEpisode(seasonEps: EpisodeData[], seasonNum: number): EpisodeData {
  // Season 1: Ep 4 (after Ep 2/3 existing Cutscene #2) + Ep 7 Basement Vault are handled explicitly
  const candidates = seasonEps.filter((e) => e.episodeInSeason >= 4 && e.episodeInSeason <= 7);
  const preferred = candidates.find(
    (e) =>
      e.structureType === 'bombshell_twist' ||
      e.structureType === 'feud_expose' ||
      e.structureType === 'mole_alliance'
  );
  if (preferred) return preferred;
  return seasonEps[seasonNum % 2 === 0 ? 5 : 4] || seasonEps[5];
}

function pickBestEliminationOrTwistEpisode(
  seasonEps: EpisodeData[],
  excludeId: number
): EpisodeData {
  const candidates = seasonEps.filter(
    (e) => e.episodeInSeason >= 8 && e.episodeInSeason <= 11 && e.id !== excludeId
  );
  const elim = candidates.find(
    (e) =>
      e.isEliminationEpisode ||
      e.structureType === 'elimination_night' ||
      (e.graduatingCharacters && e.graduatingCharacters.length > 0)
  );
  if (elim) return elim;
  const feud = candidates.find(
    (e) => e.structureType === 'feud_expose' || e.structureType === 'bombshell_twist'
  );
  return feud || candidates[candidates.length - 2] || seasonEps[9];
}

/**
 * Builds all lightweight, code-driven TV-series cutscenes starting after the 4 original
 * cutscenes (starting at Cutscene #5) and continuing across every season through the finale.
 * Zero heavy video/GIF/image bloat: reuses existing venues, sprites, expressions, and audio.
 */
export function buildAllSeriesCutscenes(): CinematicCutsceneDefinition[] {
  const generated: CinematicCutsceneDefinition[] = [];
  let nextOrder = 5;

  const pushCutscene = (params: {
    ep: EpisodeData;
    kind: SeriesMomentKind;
    triggerSlot: 'before' | 'after_act1' | 'after_act2' | 'after';
    customTitle?: string;
    customSubtitle?: string;
  }) => {
    const { ep, kind, triggerSlot, customTitle, customSubtitle } = params;
    // Skip Order 6 & Order 86 numbers so they never visually collide with existing CUTSCENE 06 / SERIES FINALE
    if (nextOrder === 6) nextOrder = 7;
    if (nextOrder === 86) nextOrder = 87;
    const order = nextOrder++;
    const padded = String(order).padStart(2, '0');
    const id = `series_cs_${padded}_s${String(ep.season).padStart(2, '0')}e${String(
      ep.episodeInSeason
    ).padStart(2, '0')}` as CutsceneId;

    const venueMeta = VENUES[ep.venueId];
    const kindLabel =
      kind === 'premiere_arrival'
        ? `Season ${ep.season} Premiere Arrival`
        : kind === 'midseason_clash'
          ? 'Explosive Mid-Season Showdown'
          : kind === 'elimination_twist'
            ? ep.isEliminationEpisode || ep.structureType === 'elimination_night'
              ? 'Elimination Verdict & Aftershock'
              : 'High-Stakes Plot Twist'
            : kind === 'centennial_countdown'
              ? 'Centennial Eve · Stage 300 Countdown'
              : `Season ${ep.season} Finale Cliffhanger`;

    const autoTriggerLabel =
      triggerSlot === 'before'
        ? `Plays at Season ${ep.season} · Episode ${ep.episodeInSeason} Opening`
        : triggerSlot === 'after_act1'
          ? `Plays Mid-Episode in Season ${ep.season} · Episode ${ep.episodeInSeason} (After Act 1)`
          : triggerSlot === 'after_act2'
            ? `Plays Mid-Episode in Season ${ep.season} · Episode ${ep.episodeInSeason} (After Act 2)`
            : `Plays After Season ${ep.season} · Episode ${ep.episodeInSeason}`;

    const def: CinematicCutsceneDefinition = {
      id,
      order,
      code: `CUTSCENE ${padded}`,
      title: customTitle || `${ep.code}: ${ep.title}`,
      subtitle: customSubtitle || `${kindLabel} · ${cleanExcerpt(ep.synopsis, 110)}`,
      durationLabel: '~35 sec',
      locationLabel: `${venueMeta?.name || ep.settingLabel} · Season ${ep.season}`,
      autoTriggerLabel,
      seasonNumber: ep.season,
      episodeId: ep.id,
      venueBackgroundUrl: venueMeta?.backgroundUrl,
      triggerBeforeEpisodeId: triggerSlot === 'before' ? ep.id : undefined,
      triggerAfterAct1EpisodeId: triggerSlot === 'after_act1' ? ep.id : undefined,
      triggerAfterAct2EpisodeId: triggerSlot === 'after_act2' ? ep.id : undefined,
      triggerAfterEpisodeId: triggerSlot === 'after' ? ep.id : undefined,
      beats: buildMomentBeats({ cutsceneId: id, ep, kind }),
    };

    generated.push(def);
  };

  for (let season = 1; season <= 25; season++) {
    const seasonEps = getRebootEpisodesBySeason(season);
    if (!seasonEps || seasonEps.length === 0) continue;

    const ep1 = seasonEps[0];
    const ep12 = seasonEps[seasonEps.length - 1];

    if (season === 1) {
      // Season 1 ALREADY has existing Cutscene 1 (Ep 1 Pre), Cutscene 2 (Ep 2 Post / Ep 3 Pre), and Cutscene 6 (Ep 12 Post).
      // Add lightweight TV-series cutscenes cleanly AFTER Ep 2 without touching any existing cutscene!
      const s1Mid = seasonEps[3]; // S1E04
      const s1Vault = seasonEps[6]; // S1E07 "The Basement Filing Drawer"
      const s1Elim = pickBestEliminationOrTwistEpisode(seasonEps, s1Vault.id);
      if (s1Mid) {
        pushCutscene({
          ep: s1Mid,
          kind: 'midseason_clash',
          triggerSlot: 'after_act1',
        });
      }
      if (s1Vault) {
        pushCutscene({
          ep: s1Vault,
          kind: 'midseason_clash',
          triggerSlot: 'after_act1',
          customTitle: `S01E07: ${s1Vault.title}`,
        });
      }
      if (s1Elim) {
        pushCutscene({
          ep: s1Elim,
          kind: 'elimination_twist',
          triggerSlot: 'after_act2',
        });
      }
      continue;
    }

    // Seasons 2–25: Premiere Arrival
    if (ep1) {
      pushCutscene({
        ep: ep1,
        kind: 'premiere_arrival',
        triggerSlot: 'before',
      });
    }

    // Seasons 2–25: Mid-Season Explosive Confrontation / Secret Alliance / Twist
    const midEp = pickBestMidSeasonEpisode(seasonEps, season);
    if (midEp) {
      pushCutscene({
        ep: midEp,
        kind: 'midseason_clash',
        triggerSlot: 'after_act1',
      });
    }

    // Seasons 2–25: Elimination / Eviction / Turning Point
    const elimEp = pickBestEliminationOrTwistEpisode(seasonEps, midEp?.id ?? -1);
    if (elimEp) {
      pushCutscene({
        ep: elimEp,
        kind: 'elimination_twist',
        triggerSlot: 'after_act2',
      });
    }

    // Seasons 2–24: Season Finale Cliffhanger (after Ep 12)
    // Season 25: Ep 299 Penultimate Centennial Countdown (Ep 300 keeps existing Cutscene #4 Stage 300 Eternal Crown!)
    if (season < 25 && ep12) {
      pushCutscene({
        ep: ep12,
        kind: 'season_finale',
        triggerSlot: 'after',
      });
    } else if (season === 25) {
      const ep299 = seasonEps[10]; // S25E11 (Global ID 299)
      if (ep299) {
        pushCutscene({
          ep: ep299,
          kind: 'centennial_countdown',
          triggerSlot: 'after',
          customTitle: `S25E11: Centennial Eve Countdown`,
        });
      }
    }
  }

  return generated;
}

// Sanity export for total episode coverage verification
export const SERIES_TOTAL_EPISODES_INDEXED = ALL_REBOOT_EPISODES.length;
