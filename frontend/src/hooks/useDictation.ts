import { useCallback, useEffect, useRef, useState } from 'react';
import { transcribeAudio } from '@/services/documentApi';
import { ApiError } from '@/services/http';
import { useAudioRecorder } from './useAudioRecorder';

export type DictationState = 'idle' | 'starting' | 'recording' | 'transcribing';

interface DictationOptions {
  /** The words that were spoken. */
  onText: (text: string) => void;
  onError: (message: string) => void;
}

const NOTHING_HEARD = "I couldn't hear any words. Try again, closer to the microphone.";

/**
 * Voice input: record, transcribe with the local Whisper engine, hand back text.
 * Nothing is stored; the recording is only used for this one transcription.
 */
export const useDictation = ({ onText, onError }: DictationOptions) => {
  const [transcribing, setTranscribing] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const callbacksRef = useRef({ onText, onError });
  useEffect(() => {
    callbacksRef.current = { onText, onError };
  });

  const transcribe = useCallback(async (file: File) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setTranscribing(true);

    try {
      const text = await transcribeAudio(file, controller.signal);
      if (controller.signal.aborted) return;

      if (text) callbacksRef.current.onText(text);
      else callbacksRef.current.onError(NOTHING_HEARD);
    } catch (err) {
      if (controller.signal.aborted) return;

      // 422 means Whisper heard nothing but silence or noise.
      if (err instanceof ApiError && err.status === 422) {
        callbacksRef.current.onError(NOTHING_HEARD);
      } else {
        callbacksRef.current.onError(
          err instanceof Error ? err.message : 'Could not turn your speech into text.'
        );
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setTranscribing(false);
      }
    }
  }, []);

  const recorder = useAudioRecorder({
    onFinished: (file) => void transcribe(file),
    onError: (message) => callbacksRef.current.onError(message),
  });

  const cancel = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
      setTranscribing(false);
      return;
    }
    recorder.cancel();
  }, [recorder]);

  // Leaving the page while Whisper is working abandons the request.
  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    []
  );

  const state: DictationState = transcribing ? 'transcribing' : recorder.state;

  return {
    state,
    seconds: recorder.seconds,
    analyser: recorder.analyser,
    noSound: recorder.noSound,
    start: recorder.start,
    /** Stop recording and turn it into text. */
    confirm: recorder.stop,
    cancel,
  };
};