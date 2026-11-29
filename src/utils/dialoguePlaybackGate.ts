import { useEffect, useRef } from 'react';
import { audioEngine } from '../services/audioAndVoice';

/**
 * Unified post-speech pause duration (300ms-500ms natural dramatic beat)
 * shared by BOTH the Narrator and all character speakers after audio `onended` fires.
 */
export const UNIFIED_POST_SPEECH_PAUSE_MS = 400;

/**
 * Keeps active SpeechSynthesisUtterance and HTMLAudioElement references pinned inside
 * persistent React `useRef`s for the lifetime of any dialogue/cutscene player so the
 * browser never garbage-collects long narrator paragraphs or character lines mid-sentence.
 */
export function useActiveAudioRefs(): {
  activeUtteranceRef: React.MutableRefObject<SpeechSynthesisUtterance | null>;
  activeAudioRef: React.MutableRefObject<HTMLAudioElement | null>;
} {
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const sync = (refs: {
      utterance: SpeechSynthesisUtterance | null;
      audioEl: HTMLAudioElement | null;
    }) => {
      activeUtteranceRef.current = refs.utterance;
      activeAudioRef.current = refs.audioEl;
    };
    sync(audioEngine.getActivePlaybackRefs());
    return audioEngine.subscribeActivePlaybackRefs(sync);
  }, []);

  return { activeUtteranceRef, activeAudioRef };
}

/**
 * Unified auto-advance gate: schedules advancement ONLY after audio has genuinely
 * ended (`onEnd`), waits a clean 300ms-500ms post-line pause, and verifies speech
 * did not resume before advancing to the next dialogue beat.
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
  const safePauseMs = Math.max(300, Math.min(500, pauseMs));
  timerRef.current = window.setTimeout(() => {
    timerRef.current = null;
    if (!canStillAdvance()) return;
    if (audioEngine.isCurrentlySpeaking() || audioEngine.hasFailedTurn()) return;
    advanceFn();
  }, safePauseMs);
}
