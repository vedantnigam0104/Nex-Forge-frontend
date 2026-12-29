import { useCallback, useEffect, useRef, useState } from 'react';

/** Recordings stop by themselves after this long. */
const MAX_RECORDING_SECONDS = 60 * 60;

/** Shorter than this is almost certainly an accidental click. */
const MIN_RECORDING_SECONDS = 1;

/** If it is still this quiet after a few seconds, the wrong microphone is probably selected. */
const NO_SOUND_AFTER_SECONDS = 3;
const NO_SOUND_LEVEL = 0.015;

/** The first format the browser supports wins. All of them are accepted by the backend. */
const FORMATS = [
  { mime: 'audio/webm;codecs=opus', extension: 'webm' },
  { mime: 'audio/webm', extension: 'webm' },
  { mime: 'audio/mp4', extension: 'm4a' },
  { mime: 'audio/ogg;codecs=opus', extension: 'ogg' },
];

export interface RecordingSupport {
  supported: boolean;
  /** Why not, in words the user can act on. */
  reason: string | null;
}

export const getRecordingSupport = (): RecordingSupport => {
  if (typeof window === 'undefined') {
    return { supported: false, reason: 'Voice input is not available here.' };
  }
  // Browsers only allow the microphone on localhost or HTTPS.
  if (!window.isSecureContext) {
    return {
      supported: false,
      reason: 'Voice input needs a secure page. Open the app on localhost or over HTTPS.',
    };
  }
  if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return { supported: false, reason: 'This browser does not support voice recording.' };
  }
  return { supported: true, reason: null };
};

export const isRecordingSupported = (): boolean => getRecordingSupport().supported;

const pad = (value: number) => String(value).padStart(2, '0');

const fileNameFor = (extension: string) => {
  const now = new Date();
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `recording-${date}-${pad(now.getHours())}${pad(now.getMinutes())}.${extension}`;
};

const describeError = (err: unknown): string => {
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Microphone access was blocked. Click the lock icon next to the address, allow the microphone, and try again.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'No microphone was found. Plug one in or check your system sound settings.';
  }
  if (name === 'NotReadableError' || name === 'AbortError') {
    return 'The microphone could not be opened. Another app may be using it.';
  }
  return 'Could not start recording.';
};

interface RecorderOptions {
  /** Called with the finished recording (not when it was cancelled or too short). */
  onFinished: (file: File) => void;
  onError: (message: string) => void;
}

export type RecorderState = 'idle' | 'starting' | 'recording';

/**
 * Records from the microphone with MediaRecorder.
 *
 * `analyser` exposes the live microphone level, so the UI can draw a waveform
 * (and the user can see right away whether the microphone hears them).
 * `noSound` turns true when nothing audible has been picked up for a few seconds.
 */
export const useAudioRecorder = ({ onFinished, onError }: RecorderOptions) => {
  const [state, setState] = useState<RecorderState>('idle');
  const [seconds, setSeconds] = useState(0);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [noSound, setNoSound] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | undefined>(undefined);
  const startedAtRef = useRef(0);
  const peakRef = useRef(0);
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

    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context && context.state !== 'closed') void context.close().catch(() => undefined);

    setAnalyser(null);
    setNoSound(false);
  }, []);

  const start = useCallback(async () => {
    if (state !== 'idle') return;

    const support = getRecordingSupport();
    if (!support.supported) {
      callbacksRef.current.onError(support.reason ?? 'Voice input is not available.');
      return;
    }

    setState('starting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });

      const format = FORMATS.find((f) => MediaRecorder.isTypeSupported(f.mime));
      const recorder = format
        ? new MediaRecorder(stream, { mimeType: format.mime })
        : new MediaRecorder(stream);
      const extension = format?.extension ?? 'webm';

      chunksRef.current = [];
      cancelledRef.current = false;
      peakRef.current = 0;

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
          callbacksRef.current.onError('That was too short. Hold on a little longer while you speak.');
          return;
        }
        callbacksRef.current.onFinished(new File(parts, fileNameFor(extension), { type }));
      };

      // A live level meter. It is never connected to the speakers, so there is no echo.
      let levelNode: AnalyserNode | null = null;
      try {
        const AudioContextClass =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          const context = new AudioContextClass();
          if (context.state === 'suspended') void context.resume();
          levelNode = context.createAnalyser();
          levelNode.fftSize = 512;
          levelNode.smoothingTimeConstant = 0.6;
          context.createMediaStreamSource(stream).connect(levelNode);
          audioContextRef.current = context;
        }
      } catch {
        levelNode = null; // recording still works, just without the waveform
      }

      streamRef.current = stream;
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();

      // A slice every second keeps memory use steady and survives a long recording.
      recorder.start(1000);
      setSeconds(0);
      setAnalyser(levelNode);
      setState('recording');

      const samples = new Uint8Array(levelNode ? levelNode.fftSize : 0);

      timerRef.current = window.setInterval(() => {
        const elapsed = (Date.now() - startedAtRef.current) / 1000;
        setSeconds(Math.floor(elapsed));

        if (levelNode) {
          levelNode.getByteTimeDomainData(samples);
          let peak = 0;
          for (let i = 0; i < samples.length; i++) {
            peak = Math.max(peak, Math.abs(samples[i] - 128) / 128);
          }
          peakRef.current = Math.max(peakRef.current, peak);
          setNoSound(elapsed >= NO_SOUND_AFTER_SECONDS && peakRef.current < NO_SOUND_LEVEL);
        }

        if (elapsed >= MAX_RECORDING_SECONDS && recorder.state === 'recording') {
          recorder.stop();
        }
      }, 200);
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

  return { state, seconds, analyser, noSound, start, stop, cancel };
};