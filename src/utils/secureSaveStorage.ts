/**
 * Client-side save integrity & obfuscation utility for localStorage game progress.
 * Encodes serialized save payloads and attaches a key-bound 64-bit checksum so
 * casual editing or console tampering in browser DevTools is detected and rejected.
 */

const ENVELOPE_PREFIX = 'B2BS1';
const INTEGRITY_SALT = 'B2B_2026_TysheaCarter_SaveIntegrity_v1';
const SEALED_SENTINEL_KEY = 'b2b_save_guard_v1';

export const PROTECTED_SAVE_KEYS: readonly string[] = [
  'badgirls_mansion_reboot_20s_240e_v1',
  'badgirls_mansion_freemium_v5',
  'bgm_progress_checkpoint_v1',
  'bgm_stripe_entitlements_v1',
  'bgm_eliminated_cast_ids_v1',
  'bgm_fight_history_v1',
  'b2b_story_progression_v2',
  'b2b_cinematic_cutscenes_v1',
  'b2b_seen_cutscenes',
  'b2b_baddies_after_dark_v1',
  'b2b_character_comms_v1',
  'b2b_behind_the_scenes_v1',
  'bgm_badgirls_social_network_v1',
];

function computeKeyedDigest64(key: string, payload: string): string {
  const input = `${INTEGRITY_SALT}::${key}::${payload}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((i & 0xff) << 3);
    h2 = Math.imul(h2, 0x85ebca6b);
    h2 ^= h2 >>> 13;
  }
  // Avalanche finalization
  h1 ^= h1 >>> 16;
  h1 = Math.imul(h1, 0x85ebca6b);
  h1 ^= h1 >>> 13;
  h2 ^= h2 >>> 16;
  h2 = Math.imul(h2, 0xc2b2ae35);
  h2 ^= h2 >>> 16;

  return (
    (h1 >>> 0).toString(16).padStart(8, '0') +
    (h2 >>> 0).toString(16).padStart(8, '0')
  );
}

function xorBytesWithKeystream(bytes: Uint8Array, key: string): Uint8Array {
  const seedStr = `${INTEGRITY_SALT}::mask::${key}`;
  let state = 0x6c078965;
  for (let i = 0; i < seedStr.length; i++) {
    state ^= seedStr.charCodeAt(i);
    state = Math.imul(state, 0x01000193);
  }
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    // xorshift32 keystream
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    out[i] = bytes[i] ^ (state & 0xff);
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  const CHUNK_SIZE = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK_SIZE, bytes.length));
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64Url: string): Uint8Array {
  const padded = b64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes a raw JSON string into a checksum-protected, obfuscated envelope bound to `key`.
 */
export function sealSaveString(key: string, rawJson: string): string {
  const utf8 = new TextEncoder().encode(rawJson);
  const masked = xorBytesWithKeystream(utf8, key);
  const encoded = bytesToBase64Url(masked);
  const digest = computeKeyedDigest64(key, encoded);
  return `${ENVELOPE_PREFIX}.${digest}.${encoded}`;
}

function isSentinelSealed(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    const raw = window.localStorage.getItem(SEALED_SENTINEL_KEY);
    if (!raw || !raw.startsWith(`${ENVELOPE_PREFIX}.`)) return false;
    const parts = raw.split('.');
    if (parts.length !== 3) return false;
    const expected = computeKeyedDigest64(SEALED_SENTINEL_KEY, parts[2]);
    return parts[1] === expected;
  } catch {
    return false;
  }
}

/**
 * Verifies checksum and decodes a sealed localStorage value.
 * Rejects tampered checksums, swapped keys, and unsealed raw console edits once sealed.
 */
export function unsealSaveString(key: string, storedValue: string | null): string | null {
  if (!storedValue || typeof storedValue !== 'string') return null;

  if (storedValue.startsWith(`${ENVELOPE_PREFIX}.`)) {
    const parts = storedValue.split('.');
    if (parts.length !== 3) return null;
    const [, providedDigest, encodedPayload] = parts;
    if (!providedDigest || !encodedPayload) return null;

    const expectedDigest = computeKeyedDigest64(key, encodedPayload);
    if (providedDigest !== expectedDigest) {
      return null;
    }

    try {
      const maskedBytes = base64UrlToBytes(encodedPayload);
      const utf8Bytes = xorBytesWithKeystream(maskedBytes, key);
      return new TextDecoder().decode(utf8Bytes);
    } catch {
      return null;
    }
  }

  // Once the browser's saves have been migrated/sealed, reject raw plaintext JSON edits
  if (isSentinelSealed()) {
    return null;
  }

  // Pre-migration legacy plaintext save (only before initial boot migration runs)
  return storedValue;
}

/**
 * Reads and verifies a protected localStorage key. Returns null if missing or tampered.
 */
export function readProtectedStorage(key: string): string | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(key);
    return unsealSaveString(key, raw);
  } catch {
    return null;
  }
}

/**
 * Encodes and writes a protected value to localStorage with an integrity checksum.
 */
export function writeProtectedStorage(key: string, rawJson: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const sealed = sealSaveString(key, rawJson);
  window.localStorage.setItem(key, sealed);
}

/**
 * One-time startup migration: upgrades any pre-existing unencoded saves from earlier
 * versions into checksum-protected envelopes and activates strict tamper rejection.
 */
export function migrateExistingProtectedSaves(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const alreadySealed = isSentinelSealed();
    if (!alreadySealed) {
      for (const key of PROTECTED_SAVE_KEYS) {
        try {
          const raw = window.localStorage.getItem(key);
          if (!raw || raw.startsWith(`${ENVELOPE_PREFIX}.`)) continue;
          // Only migrate valid JSON strings
          JSON.parse(raw);
          window.localStorage.setItem(key, sealSaveString(key, raw));
        } catch {
          // Skip invalid/corrupt legacy entries
        }
      }
      window.localStorage.setItem(
        SEALED_SENTINEL_KEY,
        sealSaveString(SEALED_SENTINEL_KEY, JSON.stringify({ v: 1, sealedAt: Date.now() }))
      );
    }
  } catch {
    // Ignore restricted storage sandboxes
  }
}
