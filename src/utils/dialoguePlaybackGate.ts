import { useRef } from 'react';
import { audioEngine } from '../services/audioAndVoice';

/**
 * Unified post-line pause duration (350ms natural beat) after a line's reading timer finishes.
 */
export const UNIFIED_POST_SPEECH_PAUSE_MS = 350;

/**
 * Legacy compatibility hook — returns empty refs since all voice synthesis / HTMLAudio TTS playback is removed.
 */
export function useActiveAudioRefs(): {
  activeUtteranceRef: React.MutableRefObject<null>;
  activeAudioRef: React.MutableRefObject<null>;
} {
  const activeUtteranceRef = useRef<null>(null);
  const activeAudioRef = useRef<null>(null);
  return { activeUtteranceRef, activeAudioRef };
}

/**
 * Unified auto-advance gate: waits a crisp natural beat after a line's reading duration finishes
 * and advances cleanly without blocking on voice APIs.
 */
export function scheduleUnifiedPostSpeechAdvance(
  timerRef: React.MutableRefObject<number | null>,
  canStillAdvance: () => boolean,
  advanceFn: () => void,
  pauseMs: number = UNIFIED_POST_SPEECH_PAUSE_MS
): void {
  if (timerRef.current !== null) {
    window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }
  const safePauseMs = Math.max(250, Math.min(500, pauseMs));
  timerRef.current = window.setTimeout(() => {
    timerRef.current = null;
    if (!canStillAdvance()) return;
    if (audioEngine.isCurrentlySpeaking()) return;
    advanceFn();
  }, safePauseMs);
}
