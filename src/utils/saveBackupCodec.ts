import { CharacterId } from '../types/game';
import { sanitizeCurrency } from './qaFailsafes';

export interface SaveBackupPayload {
  v: 1;
  exportedAt: number;
  activeSeason: number;
  currentEpisodeId: number;
  activeReelIndex: number;
  completedEpisodes: number[];
  watchedShowdowns: string[];
  unlockedSeasons: number[];
  purchasedEpisodes: number[];
  hasSeasonPass: boolean;
  hasCastingPass: boolean;
  hasFranchisePass: boolean;
  hasVipPass?: boolean;
  hasBehindTheScenes?: boolean;
  adFreeUnlocked?: boolean;
  cash: number;
  shadeTokens?: number;
  teaTokens?: number;
  dramaMeter: number;
  popularityMeter: number;
  influenceMeter: number;
  unlockedUpgrades: string[];
  seasonNewGirlChoices: Record<number, CharacterId>;
  lockedNewGirlSeasons: Record<number, boolean>;
  seasonNewGirlEntrancePlayed: Record<number, boolean>;
  eliminatedCastIds: CharacterId[];
  playerChoices?: Record<string, 'A' | 'B' | 'C' | 'D'>;
  relationshipsSummary?: Record<
    string,
    {
      friendship: number;
      rivalry: number;
      trust: number;
      respect: number;
      inAlliance: boolean;
      eliminated: boolean;
      activeOutfitId?: string;
    }
  >;
}

const DEFAULT_FREE_EPISODE_IDS: number[] = Array.from({ length: 36 }, (_, idx) => idx + 1);
const DEFAULT_FREE_SEASONS: number[] = [1, 2, 3];

const SAVE_PREFIX = 'BGM1';

/**
 * Deterministic 32-bit FNV-1a checksum in base36 to catch truncated,
 * mis-copied, or manually tampered save strings before touching game state.
 */
function computeChecksum(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36).padStart(7, '0');
}

function utf8ToBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(b64Url: string): string {
  const padded = b64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Encodes the player's critical progress into a portable, checksum-protected save code.
 */
export function encodeSaveCode(payload: Omit<SaveBackupPayload, 'v' | 'exportedAt'>): string {
  const fullPayload: SaveBackupPayload = {
    v: 1,
    exportedAt: Date.now(),
    activeSeason: Math.max(1, Math.min(25, Math.round(payload.activeSeason || 1))),
    currentEpisodeId: Math.max(1, Math.min(300, Math.round(payload.currentEpisodeId || 1))),
    activeReelIndex: Math.max(0, Math.round(payload.activeReelIndex || 0)),
    completedEpisodes: Array.from(
      new Set(
        (payload.completedEpisodes || []).filter(
          (n) => typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 300
        )
      )
    ),
    watchedShowdowns: Array.from(
      new Set((payload.watchedShowdowns || []).filter((s) => typeof s === 'string'))
    ),
    unlockedSeasons: Array.from(
      new Set([
        ...DEFAULT_FREE_SEASONS,
        ...(payload.unlockedSeasons || DEFAULT_FREE_SEASONS).filter(
          (n) => typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 25
        ),
      ])
    ),
    purchasedEpisodes: Array.from(
      new Set(
        (payload.purchasedEpisodes || []).filter(
          (n) => typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 300
        )
      )
    ),
    hasSeasonPass: Boolean(payload.hasSeasonPass),
    hasCastingPass: Boolean(payload.hasCastingPass),
    hasFranchisePass: Boolean(payload.hasFranchisePass),
    hasVipPass: Boolean(payload.hasVipPass),
    hasBehindTheScenes: Boolean(payload.hasBehindTheScenes),
    adFreeUnlocked: Boolean(payload.adFreeUnlocked || payload.hasVipPass || payload.hasFranchisePass),
    cash: sanitizeCurrency(payload.cash, 0),
    shadeTokens: sanitizeCurrency(payload.shadeTokens, 0),
    teaTokens: sanitizeCurrency(payload.teaTokens, 0),
    dramaMeter: Math.min(100, Math.max(0, Math.round(payload.dramaMeter ?? 0))),
    popularityMeter: Math.min(100, Math.max(0, Math.round(payload.popularityMeter ?? 0))),
    influenceMeter: Math.min(100, Math.max(0, Math.round(payload.influenceMeter ?? 0))),
    unlockedUpgrades: Array.from(
      new Set((payload.unlockedUpgrades || []).filter((u) => typeof u === 'string'))
    ),
    seasonNewGirlChoices: payload.seasonNewGirlChoices || {},
    lockedNewGirlSeasons: payload.lockedNewGirlSeasons || {},
    seasonNewGirlEntrancePlayed: payload.seasonNewGirlEntrancePlayed || {},
    eliminatedCastIds: Array.from(
      new Set((payload.eliminatedCastIds || []).filter((id) => typeof id === 'string'))
    ) as CharacterId[],
    playerChoices: payload.playerChoices || undefined,
    relationshipsSummary: payload.relationshipsSummary || undefined,
  };

  const json = JSON.stringify(fullPayload);
  const encoded = utf8ToBase64Url(json);
  const checksum = computeChecksum(encoded);
  return `${SAVE_PREFIX}-${checksum}-${encoded}`;
}

/**
 * Strictly validates checksum, format, and field bounds before returning restored save data.
 */
export function decodeAndValidateSaveCode(
  rawCode: string
): { ok: true; data: SaveBackupPayload } | { ok: false; error: string } {
  const trimmed = rawCode.trim().replace(/\s+/g, '');
  if (!trimmed) {
    return { ok: false, error: 'Please paste a save code before restoring.' };
  }

  const parts = trimmed.split('-');
  if (parts.length < 3 || parts[0] !== SAVE_PREFIX) {
    return {
      ok: false,
      error: 'Invalid save code format. Codes must start with "BGM1-".',
    };
  }

  const providedChecksum = parts[1];
  const encodedBody = parts.slice(2).join('-');
  if (!providedChecksum || !encodedBody) {
    return {
      ok: false,
      error: 'Save code looks incomplete. Please copy the entire code and try again.',
    };
  }

  const expectedChecksum = computeChecksum(encodedBody);
  if (providedChecksum !== expectedChecksum) {
    return {
      ok: false,
      error:
        'Save code verification failed (checksum mismatch). Make sure no characters were cut off when copying.',
    };
  }

  try {
    const json = base64UrlToUtf8(encodedBody);
    const parsed = JSON.parse(json) as Partial<SaveBackupPayload>;
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 1) {
      return {
        ok: false,
        error: 'Unrecognized save code version. Please export a fresh code from Settings.',
      };
    }

    const cleanSeasonRecord = <T extends string | boolean>(
      rec: unknown,
      valType: 'string' | 'boolean'
    ): Record<number, T> => {
      const out: Record<number, T> = {};
      if (rec && typeof rec === 'object') {
        for (const [k, v] of Object.entries(rec as Record<string, unknown>)) {
          const sNum = Number(k);
          if (
            Number.isFinite(sNum) &&
            sNum >= 1 &&
            sNum <= 25 &&
            typeof v === valType
          ) {
            out[sNum] = v as T;
          }
        }
      }
      return out;
    };

    const validated: SaveBackupPayload = {
      v: 1,
      exportedAt: typeof parsed.exportedAt === 'number' ? parsed.exportedAt : Date.now(),
      activeSeason:
        typeof parsed.activeSeason === 'number' &&
        Number.isFinite(parsed.activeSeason) &&
        parsed.activeSeason >= 1 &&
        parsed.activeSeason <= 25
          ? Math.round(parsed.activeSeason)
          : 1,
      currentEpisodeId:
        typeof parsed.currentEpisodeId === 'number' &&
        Number.isFinite(parsed.currentEpisodeId) &&
        parsed.currentEpisodeId >= 1 &&
        parsed.currentEpisodeId <= 300
          ? Math.round(parsed.currentEpisodeId)
          : 1,
      activeReelIndex:
        typeof parsed.activeReelIndex === 'number' &&
        Number.isFinite(parsed.activeReelIndex) &&
        parsed.activeReelIndex >= 0
          ? Math.round(parsed.activeReelIndex)
          : 0,
      completedEpisodes: Array.isArray(parsed.completedEpisodes)
        ? Array.from(
            new Set(
              parsed.completedEpisodes.filter(
                (n): n is number =>
                  typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 300
              )
            )
          )
        : [],
      watchedShowdowns: Array.isArray(parsed.watchedShowdowns)
        ? Array.from(
            new Set(parsed.watchedShowdowns.filter((s): s is string => typeof s === 'string'))
          )
        : [],
      unlockedSeasons: Array.isArray(parsed.unlockedSeasons)
        ? Array.from(
            new Set([
              ...DEFAULT_FREE_SEASONS,
              ...parsed.unlockedSeasons.filter(
                (n): n is number =>
                  typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 25
              ),
            ])
          )
        : [...DEFAULT_FREE_SEASONS],
      purchasedEpisodes: Array.isArray(parsed.purchasedEpisodes)
        ? Array.from(
            new Set([
              ...DEFAULT_FREE_EPISODE_IDS,
              ...parsed.purchasedEpisodes.filter(
                (n): n is number =>
                  typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 300
              ),
            ])
          )
        : [...DEFAULT_FREE_EPISODE_IDS],
      hasSeasonPass: Boolean(parsed.hasSeasonPass),
      hasCastingPass: Boolean(parsed.hasCastingPass),
      hasFranchisePass: Boolean(parsed.hasFranchisePass),
      hasVipPass: Boolean(parsed.hasVipPass),
      hasBehindTheScenes: Boolean(parsed.hasBehindTheScenes),
      adFreeUnlocked: Boolean(
        parsed.adFreeUnlocked || parsed.hasVipPass || parsed.hasFranchisePass
      ),
      cash: sanitizeCurrency(parsed.cash, 35000),
      shadeTokens: sanitizeCurrency(parsed.shadeTokens, 5),
      teaTokens: sanitizeCurrency(parsed.teaTokens, 5),
      dramaMeter:
        typeof parsed.dramaMeter === 'number' && Number.isFinite(parsed.dramaMeter)
          ? Math.min(100, Math.max(0, Math.round(parsed.dramaMeter)))
          : 45,
      popularityMeter:
        typeof parsed.popularityMeter === 'number' && Number.isFinite(parsed.popularityMeter)
          ? Math.min(100, Math.max(0, Math.round(parsed.popularityMeter)))
          : 55,
      influenceMeter:
        typeof parsed.influenceMeter === 'number' && Number.isFinite(parsed.influenceMeter)
          ? Math.min(100, Math.max(0, Math.round(parsed.influenceMeter)))
          : 50,
      unlockedUpgrades: Array.isArray(parsed.unlockedUpgrades)
        ? Array.from(
            new Set(parsed.unlockedUpgrades.filter((u): u is string => typeof u === 'string'))
          )
        : [],
      seasonNewGirlChoices: cleanSeasonRecord<CharacterId>(
        parsed.seasonNewGirlChoices,
        'string'
      ),
      lockedNewGirlSeasons: cleanSeasonRecord<boolean>(
        parsed.lockedNewGirlSeasons,
        'boolean'
      ),
      seasonNewGirlEntrancePlayed: cleanSeasonRecord<boolean>(
        parsed.seasonNewGirlEntrancePlayed,
        'boolean'
      ),
      eliminatedCastIds: Array.isArray(parsed.eliminatedCastIds)
        ? (Array.from(
            new Set(parsed.eliminatedCastIds.filter((id): id is string => typeof id === 'string'))
          ) as CharacterId[])
        : [],
      playerChoices:
        parsed.playerChoices && typeof parsed.playerChoices === 'object'
          ? Object.fromEntries(
              Object.entries(parsed.playerChoices).filter(
                ([k, v]) => typeof k === 'string' && (v === 'A' || v === 'B' || v === 'C' || v === 'D')
              )
            ) as Record<string, 'A' | 'B' | 'C' | 'D'>
          : undefined,
      relationshipsSummary:
        parsed.relationshipsSummary && typeof parsed.relationshipsSummary === 'object'
          ? (Object.fromEntries(
              Object.entries(parsed.relationshipsSummary)
                .filter(([, v]) => Boolean(v && typeof v === 'object'))
                .map(([k, v]) => {
                  const rec = v as Record<string, unknown>;
                  const clampStat = (n: unknown, def: number) =>
                    typeof n === 'number' && Number.isFinite(n)
                      ? Math.min(100, Math.max(0, Math.round(n)))
                      : def;
                  return [
                    k,
                    {
                      friendship: clampStat(rec.friendship, 50),
                      rivalry: clampStat(rec.rivalry, 25),
                      trust: clampStat(rec.trust, 50),
                      respect: clampStat(rec.respect, 55),
                      inAlliance: Boolean(rec.inAlliance),
                      eliminated: Boolean(rec.eliminated),
                      ...(typeof rec.activeOutfitId === 'string'
                        ? { activeOutfitId: rec.activeOutfitId }
                        : {}),
                    },
                  ];
                })
            ) as SaveBackupPayload['relationshipsSummary'])
          : undefined,
    };

    return { ok: true, data: validated };
  } catch {
    return {
      ok: false,
      error: 'Could not read save data from that code. Please copy a fresh code from Settings.',
    };
  }
}
