import { useCallback, useEffect, useRef, useState } from 'react';

/** Recordings stop by themselves after this long. */
const MAX_RECORDING_SECONDS = 60 * 60;

/** Shorter than this is almost certainly an accidental click. */
const MIN_RECORDING_SECONDS = 1;

/** The first format the browser supports wins. All of them are accepted by the backend. */
const FORMATS = [
  { mime: 'audio/webm;codecs=opus', extension: 'webm' },
  { mime: 'audio/webm', extension: 'webm' },
  { mime: 'audio/mp4', extension: 'm4a' },
  { mime: 'audio/ogg;codecs=opus', extension: 'ogg' },
];

export const isRecordingSupported = (): boolean =>
  typeof window !== 'undefined' &&
  typeof MediaRecorder !== 'undefined' &&
  Boolean(navigator.mediaDevices?.getUserMedia);

const pad = (value: number) => String(value).padStart(2, '0');

const fileNameFor = (extension: string) => {
  const now = new Date();
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `recording-${date}-${pad(now.getHours())}${pad(now.getMinutes())}.${extension}`;
};

const describeError = (err: unknown): string => {
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Microphone access was blocked. Allow it in your browser\u2019s site settings and try again.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'No microphone was found.';
  }
  if (name === 'NotReadableError') {
    return 'The microphone is being used by another app.';
  }
  return 'Could not start recording.';
};

interface RecorderOptions {
  /** Called with the finished recording (not when it was cancelled or too short). */
  onFinished: (file: File) => void;
  onError: (message: string) => void;
}

export type RecorderState = 'idle' | 'starting' | 'recording';

/** Records from the microphone with MediaRecorder. Nothing leaves the browser until onFinished. */
export const useAudioRecorder = ({ onFinished, onError }: RecorderOptions) => {
  const [state, setState] = useState<RecorderState>('idle');
  const [seconds, setSeconds] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | undefined>(undefined);
  const startedAtRef = useRef(0);
  const cancelledRef = useRef(false);

  // The latest callbacks, without restarting a recording when the parent re-renders.
  const callbacksRef = useRef({ onFinished, onError });
  useEffect(() => {
    callbacksRef.current = { onFinished, onError };
  });

  const release = useCallback(() => {
    if (timerRef.current !== undefined) {
      window.clearInterval(timerRef.current);
      timerRef.current = undefined;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
  }, []);

  const start = useCallback(async () => {
    if (state !== 'idle') return;

    if (!isRecordingSupported()) {
      callbacksRef.current.onError('Recording is not supported in this browser.');
      return;
    }

    setState('starting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const format = FORMATS.find((f) => MediaRecorder.isTypeSupported(f.mime));
      const recorder = format
        ? new MediaRecorder(stream, { mimeType: format.mime })
        : new MediaRecorder(stream);
      const extension = format?.extension ?? 'webm';

      chunksRef.current = [];
      cancelledRef.current = false;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const elapsed = (Date.now() - startedAtRef.current) / 1000;
        const parts = chunksRef.current;
        const type = recorder.mimeType || 'audio/webm';
        const cancelled = cancelledRef.current;

        chunksRef.current = [];
        release();
        setState('idle');
        setSeconds(0);

        if (cancelled) return;
        if (parts.length === 0 || elapsed < MIN_RECORDING_SECONDS) {
          callbacksRef.current.onError('The recording was too short.');
          return;
        }
        callbacksRef.current.onFinished(new File(parts, fileNameFor(extension), { type }));
      };

      streamRef.current = stream;
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();

      // A slice every second keeps memory use steady and survives a long recording.
      recorder.start(1000);
      setSeconds(0);
      setState('recording');

      timerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setSeconds(elapsed);
        if (elapsed >= MAX_RECORDING_SECONDS && recorder.state === 'recording') {
          recorder.stop();
        }
      }, 500);
    } catch (err) {
      release();
      setState('idle');
      callbacksRef.current.onError(describeError(err));
    }
  }, [state, release]);

  /** Stops and hands the recording to onFinished. */
  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state === 'recording') recorder.stop();
  }, []);

  /** Stops and throws the recording away. */
  const cancel = useCallback(() => {
    cancelledRef.current = true;
    const recorder = recorderRef.current;
    if (recorder && recorder.state === 'recording') recorder.stop();
  }, []);

  // Leaving the page while recording discards the recording and frees the microphone.
  useEffect(
    () => () => {
      cancelledRef.current = true;
      const recorder = recorderRef.current;
      if (recorder && recorder.state === 'recording') recorder.stop();
      release();
    },
    [release]
  );

  return { state, seconds, start, stop, cancel };
};