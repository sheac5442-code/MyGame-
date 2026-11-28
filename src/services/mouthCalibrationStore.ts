/**
 * Persistent developer calibration store for exact per-character mouth coordinates.
 * Stores normalized (0..1) coordinates relative to each character's cropped rig canvas
 * so calibrated mouth positions stay pixel-exact across all screen sizes, zoom levels, and scenes.
 */

export interface MouthCalibrationEntry {
  normX: number;
  normY: number;
  updatedAt: number;
}

const STORAGE_KEY = 'bgm_mouth_calibration_v1';

const listeners = new Set<() => void>();
let cachedMap: Record<string, MouthCalibrationEntry> | null = null;

export function normalizeMouthCalibrationKey(id: string | null | undefined): string {
  if (!id) return '';
  const stripped = String(id).trim().toLowerCase().replace(/^audition_/, '');
  if (stripped === 'nylah') return 'amara';
  if (stripped === 'shea' || stripped === 'tyshea') return 'monique';
  if (stripped === 'roxanne') return 'roxie';
  if (stripped === 'india') return 'tiana';
  if (stripped === 'sienna') return 'diamond';
  if (stripped === 'racquel') return 'raquel';
  return stripped;
}

function loadStore(): Record<string, MouthCalibrationEntry> {
  if (cachedMap !== null) return cachedMap;
  const result: Record<string, MouthCalibrationEntry> = {};
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          Object.entries(parsed).forEach(([key, val]) => {
            if (
              val &&
              typeof val === 'object' &&
              typeof (val as MouthCalibrationEntry).normX === 'number' &&
              typeof (val as MouthCalibrationEntry).normY === 'number' &&
              Number.isFinite((val as MouthCalibrationEntry).normX) &&
              Number.isFinite((val as MouthCalibrationEntry).normY)
            ) {
              const normKey = normalizeMouthCalibrationKey(key);
              if (normKey) {
                result[normKey] = {
                  normX: Math.max(0.05, Math.min(0.95, (val as MouthCalibrationEntry).normX)),
                  normY: Math.max(0.02, Math.min(0.55, (val as MouthCalibrationEntry).normY)),
                  updatedAt:
                    typeof (val as MouthCalibrationEntry).updatedAt === 'number'
                      ? (val as MouthCalibrationEntry).updatedAt
                      : Date.now(),
                };
              }
            }
          });
        }
      }
    }
  } catch {
    // Ignore storage read errors and fall back to empty map
  }
  cachedMap = result;
  return cachedMap;
}

function persistStore(map: Record<string, MouthCalibrationEntry>): void {
  cachedMap = map;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage quota/privacy errors
  }
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function getMouthCalibration(
  characterId: string,
  resolvedRigId?: string | null
): MouthCalibrationEntry | null {
  const store = loadStore();
  const primaryKey = normalizeMouthCalibrationKey(characterId);
  if (primaryKey && store[primaryKey]) {
    return store[primaryKey];
  }
  if (resolvedRigId) {
    const rigKey = normalizeMouthCalibrationKey(resolvedRigId);
    if (rigKey && store[rigKey]) {
      return store[rigKey];
    }
  }
  return null;
}

export function getAllMouthCalibrations(): Record<string, MouthCalibrationEntry> {
  return { ...loadStore() };
}

export function saveMouthCalibration(
  characterId: string,
  normX: number,
  normY: number
): MouthCalibrationEntry {
  const key = normalizeMouthCalibrationKey(characterId);
  const clampedX = Math.max(0.05, Math.min(0.95, Number(normX.toFixed(5))));
  const clampedY = Math.max(0.02, Math.min(0.55, Number(normY.toFixed(5))));
  const entry: MouthCalibrationEntry = {
    normX: clampedX,
    normY: clampedY,
    updatedAt: Date.now(),
  };
  if (!key) return entry;
  const next = { ...loadStore(), [key]: entry };
  persistStore(next);
  return entry;
}

export function resetMouthCalibration(characterId: string): void {
  const key = normalizeMouthCalibrationKey(characterId);
  if (!key) return;
  const current = loadStore();
  if (!(key in current)) return;
  const next = { ...current };
  delete next[key];
  persistStore(next);
}

export function resetAllMouthCalibrations(): void {
  persistStore({});
}

export function subscribeMouthCalibration(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
