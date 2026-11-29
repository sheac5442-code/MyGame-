/**
 * Persistent browser audio blob cache (IndexedDB primary, Cache API fallback)
 * for generated TTS PCM audio. Allows scene replays, episode restarts, and return
 * visits to reuse previously generated voice blobs without calling the TTS API again.
 */

const IDB_NAME = 'btb_tts_audio_blob_cache_v1';
const IDB_VERSION = 1;
const IDB_STORE_NAME = 'audio_blobs';
const IDB_LAST_USED_INDEX = 'by_lastUsedAt';
const CACHE_API_NAME = 'btb-tts-audio-blobs-v1';

const MAX_CACHED_BLOBS = 4000;
const MAX_CACHED_BYTES = 240 * 1024 * 1024; // 240 MB soft cap
const EVICT_CHECK_INTERVAL = 20;
const IDB_READ_TIMEOUT_MS = 500;

interface StoredAudioBlobEntry {
  key: string;
  blob: Blob;
  byteLength: number;
  createdAt: number;
  lastUsedAt: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
let idbUnavailable = false;
let writesSincePrune = 0;

function hasIndexedDb(): boolean {
  return (
    !idbUnavailable &&
    typeof window !== 'undefined' &&
    typeof window.indexedDB !== 'undefined' &&
    window.indexedDB !== null
  );
}

function hasCacheApi(): boolean {
  return typeof window !== 'undefined' && 'caches' in window && typeof window.caches?.open === 'function';
}

function hashCacheKeyForUrl(key: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + ((i & 0xff) << 3);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}-${(h2 >>> 0).toString(16).padStart(8, '0')}-${key.length}`;
}

function buildCacheApiUrl(key: string): string {
  const origin =
    typeof window !== 'undefined' &&
    window.location?.origin &&
    window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://btb-audio-cache.local';
  return `${origin}/__btb_audio_blob_cache__/v1/${hashCacheKeyForUrl(key)}`;
}

function openAudioBlobDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      if (!db) {
        dbPromise = null;
      }
      resolve(db);
    };

    const timer = window.setTimeout(() => finish(null), IDB_READ_TIMEOUT_MS);

    try {
      const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
            const store = db.createObjectStore(IDB_STORE_NAME, { keyPath: 'key' });
            store.createIndex(IDB_LAST_USED_INDEX, 'lastUsedAt', { unique: false });
          }
        } catch {
          // ignore schema upgrade error
        }
      };
      req.onsuccess = () => {
        window.clearTimeout(timer);
        const db = req.result;
        db.onversionchange = () => {
          try {
            db.close();
          } catch {
            // ignore
          }
          dbPromise = null;
        };
        finish(db);
      };
      req.onerror = () => {
        window.clearTimeout(timer);
        idbUnavailable = true;
        finish(null);
      };
      req.onblocked = () => {
        window.clearTimeout(timer);
        finish(null);
      };
    } catch {
      window.clearTimeout(timer);
      idbUnavailable = true;
      finish(null);
    }
  });

  return dbPromise;
}

async function decodeBlobToInt16(blob: Blob): Promise<Int16Array | null> {
  try {
    const buf = await blob.arrayBuffer();
    const usableLen = buf.byteLength & ~1;
    if (usableLen < 1200) return null;
    return new Int16Array(buf, 0, usableLen / 2);
  } catch {
    return null;
  }
}

function encodeInt16ToBlob(samples: Int16Array): Blob {
  const view = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return new Blob([copy], { type: 'audio/pcm' });
}

function evictOldestIdbEntries(
  db: IDBDatabase,
  forceFraction?: number
): Promise<void> {
  return new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(IDB_STORE_NAME);
      const index = store.index(IDB_LAST_USED_INDEX);

      const entries: Array<{ key: string; byteLength: number }> = [];
      let totalBytes = 0;

      const cursorReq = index.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          const val = cursor.value as StoredAudioBlobEntry;
          const bytes = typeof val?.byteLength === 'number' ? val.byteLength : val?.blob?.size || 0;
          entries.push({ key: val.key, byteLength: bytes });
          totalBytes += bytes;
          cursor.continue();
          return;
        }

        const targetDropCount =
          typeof forceFraction === 'number'
            ? Math.max(1, Math.ceil(entries.length * forceFraction))
            : 0;

        let count = entries.length;
        let bytesLeft = totalBytes;
        let dropped = 0;

        for (const item of entries) {
          const overBudget =
            count > MAX_CACHED_BLOBS ||
            bytesLeft > MAX_CACHED_BYTES ||
            dropped < targetDropCount;
          if (!overBudget) break;
          store.delete(item.key);
          count -= 1;
          bytesLeft -= item.byteLength;
          dropped += 1;
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function loadFromCacheApi(key: string): Promise<Int16Array | null> {
  if (!hasCacheApi()) return null;
  try {
    const cache = await window.caches.open(CACHE_API_NAME);
    const match = await cache.match(buildCacheApiUrl(key));
    if (!match) return null;
    const blob = await match.blob();
    return await decodeBlobToInt16(blob);
  } catch {
    return null;
  }
}

async function saveToCacheApi(key: string, blob: Blob): Promise<void> {
  if (!hasCacheApi()) return;
  try {
    const cache = await window.caches.open(CACHE_API_NAME);
    await cache.put(
      buildCacheApiUrl(key),
      new Response(blob, {
        headers: {
          'Content-Type': 'audio/pcm',
          'X-Audio-Cache-Key-Len': String(key.length),
        },
      })
    );
  } catch {
    // ignore storage quota or sandbox errors
  }
}

/**
 * Loads a previously generated TTS audio blob from IndexedDB (or Cache API fallback).
 * Never throws and enforces a short read timeout so playback never stalls.
 */
export async function loadPcmBlobFromPersistentCache(key: string): Promise<Int16Array | null> {
  if (!key) return null;

  const db = await openAudioBlobDb();
  if (!db) {
    return loadFromCacheApi(key);
  }

  const record = await new Promise<StoredAudioBlobEntry | null>((resolve) => {
    let settled = false;
    const finish = (val: StoredAudioBlobEntry | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };

    const timer = window.setTimeout(() => finish(null), IDB_READ_TIMEOUT_MS);

    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        window.clearTimeout(timer);
        finish((req.result as StoredAudioBlobEntry | undefined) ?? null);
      };
      req.onerror = () => {
        window.clearTimeout(timer);
        finish(null);
      };
    } catch {
      window.clearTimeout(timer);
      finish(null);
    }
  });

  if (!record || !(record.blob instanceof Blob)) {
    return loadFromCacheApi(key);
  }

  const pcm = await decodeBlobToInt16(record.blob);
  if (!pcm) return null;

  // Touch lastUsedAt asynchronously in the background for accurate LRU retention
  try {
    const touchTx = db.transaction(IDB_STORE_NAME, 'readwrite');
    touchTx.objectStore(IDB_STORE_NAME).put({
      ...record,
      lastUsedAt: Date.now(),
    });
  } catch {
    // non-fatal
  }

  return pcm;
}

/**
 * Saves a generated TTS PCM audio clip as a Blob in IndexedDB (or Cache API fallback)
 * so replays and episode restarts reuse the local blob instead of calling the API again.
 */
export async function savePcmBlobToPersistentCache(
  key: string,
  samples: Int16Array
): Promise<void> {
  if (!key || !samples || samples.length < 600) return;

  const blob = encodeInt16ToBlob(samples);
  const db = await openAudioBlobDb();
  if (!db) {
    await saveToCacheApi(key, blob);
    return;
  }

  const now = Date.now();
  const entry: StoredAudioBlobEntry = {
    key,
    blob,
    byteLength: blob.size,
    createdAt: now,
    lastUsedAt: now,
  };

  const putEntry = (database: IDBDatabase): Promise<'ok' | 'quota' | 'error'> =>
    new Promise((resolve) => {
      try {
        const tx = database.transaction(IDB_STORE_NAME, 'readwrite');
        tx.objectStore(IDB_STORE_NAME).put(entry);
        tx.oncomplete = () => resolve('ok');
        tx.onerror = () => {
          const name = tx.error?.name || '';
          resolve(name === 'QuotaExceededError' ? 'quota' : 'error');
        };
        tx.onabort = () => {
          const name = tx.error?.name || '';
          resolve(name === 'QuotaExceededError' ? 'quota' : 'error');
        };
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        resolve(name === 'QuotaExceededError' ? 'quota' : 'error');
      }
    });

  const result = await putEntry(db);
  if (result === 'quota') {
    await evictOldestIdbEntries(db, 0.25);
    await putEntry(db);
    return;
  }
  if (result === 'error') {
    await saveToCacheApi(key, blob);
    return;
  }

  writesSincePrune += 1;
  if (writesSincePrune >= EVICT_CHECK_INTERVAL) {
    writesSincePrune = 0;
    void evictOldestIdbEntries(db);
  }
}

/**
 * Deletes a cached TTS PCM blob from IndexedDB and Cache API so manual Replay / Retry
 * always performs a fresh fetch from Gemini.
 */
export async function deletePcmBlobFromPersistentCache(key: string): Promise<void> {
  if (!key) return;
  try {
    const db = await openAudioBlobDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
          tx.objectStore(IDB_STORE_NAME).delete(key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
          tx.onabort = () => resolve();
        } catch {
          resolve();
        }
      });
    }
  } catch {
    // non-fatal
  }
  if (hasCacheApi()) {
    try {
      const cache = await window.caches.open(CACHE_API_NAME);
      await cache.delete(buildCacheApiUrl(key));
    } catch {
      // non-fatal
    }
  }
}
