import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Console-Grade QA Failsafes, Debounce Locks, Watchdogs & Resilient Storage Utilities
 * ----------------------------------------------------------------------------------
 * Prevents:
 *  - Rapid button-mashing / double-submissions (duplicate cash grants, skipped episodes, duplicate purchases)
 *  - Soft-locks / hung audio / hung animations via 10-second emergency watchdog recovery
 *  - Corrupted localStorage or QuotaExceededError crashes
 *  - Infinite hanging network requests (AbortController timeouts)
 */

/**
 * React hook providing a synchronous ref-based click-lock / debounce guard.
 * Guaranteed immune to React render batching delays during rapid spam-tapping.
 */
export function useActionLock(cooldownMs = 350): {
  runLocked: <T>(fn: () => T, customCooldownMs?: number) => T | undefined;
  isLocked: () => boolean;
  resetLock: () => void;
} {
  const lockedUntilRef = useRef<number>(0);

  const isLocked = useCallback(() => Date.now() < lockedUntilRef.current, []);

  const resetLock = useCallback(() => {
    lockedUntilRef.current = 0;
  }, []);

  const runLocked = useCallback(
    <T,>(fn: () => T, customCooldownMs?: number): T | undefined => {
      const now = Date.now();
      if (now < lockedUntilRef.current) {
        return undefined;
      }
      lockedUntilRef.current = now + (customCooldownMs ?? cooldownMs);
      return fn();
    },
    [cooldownMs]
  );

  return { runLocked, isLocked, resetLock };
}

/**
 * 10-Second Emergency Soft-Lock Watchdog Hook.
 * Monitors any active scene/step key (e.g. `${phase}:${beatIndex}`).
 * If the active key does not advance within `timeoutMs` (default 10,000 ms),
 * `stalled` flips to `true` and optional `onStall` fires once so UI can
 * automatically unlock controls and present a guaranteed "Force Advance" exit path.
 */
export function useStageWatchdog(
  activeKey: string | number | null | undefined,
  enabled: boolean,
  timeoutMs = 10000,
  onStall?: () => void
): { stalled: boolean; resetWatchdog: () => void } {
  const [stalled, setStalled] = useState(false);
  const [resetNonce, setResetNonce] = useState(0);
  const onStallRef = useRef(onStall);
  onStallRef.current = onStall;

  const resetWatchdog = useCallback(() => {
    setStalled(false);
    setResetNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    setStalled(false);
    if (!enabled || activeKey === null || activeKey === undefined) {
      return;
    }
    const timer = window.setTimeout(() => {
      setStalled(true);
      try {
        onStallRef.current?.();
      } catch {
        // Never allow watchdog callback to throw
      }
    }, timeoutMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [activeKey, enabled, timeoutMs, resetNonce]);

  return { stalled, resetWatchdog };
}

/**
 * Safe JSON reader from localStorage. Never throws on missing storage,
 * disabled cookies/private mode, or corrupted partial JSON.
 */
export function safeStorageReadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed !== null && parsed !== undefined ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Safe string reader from localStorage.
 */
export function safeStorageGetItem(key: string, fallback = ''): string {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

/**
 * Safe localStorage writer wrapped in try/catch. Returns true on success.
 */
export function safeStorageSetItem(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safe JSON writer to localStorage.
 */
export function safeStorageWriteJSON(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Safe non-negative integer/number sanitizer for currency balances & meters.
 * Ensures currency balances can NEVER become negative, NaN, or Infinity.
 */
export function sanitizeCurrency(value: unknown, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return Math.max(0, Math.round(fallback));
  return Math.max(0, Math.round(num));
}

/**
 * Fetch wrapper with AbortController timeout so payment/AI/chat requests
 * can never hang a button in loading state forever.
 */
export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 12000
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return res;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Request timed out. Please check your connection and try again.');
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
