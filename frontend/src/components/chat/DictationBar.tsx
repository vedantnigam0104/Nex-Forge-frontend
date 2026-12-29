import { useEffect, useRef } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { formatTimestamp } from '@/lib/audio';
import type { DictationState } from '@/hooks/useDictation';

const BAR_WIDTH = 3;
const BAR_GAP = 3;
const STEP_MS = 70;

/** A scrolling waveform of the live microphone level, like Claude, ChatGPT and Gemini. */
const Waveform = ({ analyser }: { analyser: AnalyserNode | null }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const samples = new Uint8Array(analyser ? analyser.fftSize : 0);
    const levels: number[] = [];
    let frame = 0;
    let lastStep = 0;

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);

      const ratio = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }

      const maxBars = Math.max(1, Math.floor(width / (BAR_WIDTH + BAR_GAP)));

      if (time - lastStep >= STEP_MS) {
        lastStep = time;
        let level = 0;
        if (analyser) {
          analyser.getByteTimeDomainData(samples);
          let sum = 0;
          for (let i = 0; i < samples.length; i++) {
            const value = (samples[i] - 128) / 128;
            sum += value * value;
          }
          // Speech is quiet on this scale, so boost it a little.
          level = Math.min(1, Math.sqrt(sum / samples.length) * 3.5);
        }
        levels.push(level);
        while (levels.length > maxBars) levels.shift();
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = getComputedStyle(canvas).color;

      const offset = maxBars - levels.length;
      for (let i = 0; i < levels.length; i++) {
        const barHeight = Math.max(3, levels[i] * height);
        const x = (offset + i) * (BAR_WIDTH + BAR_GAP);
        const y = (height - barHeight) / 2;
        if (typeof ctx.roundRect === 'function') {
          ctx.beginPath();
          ctx.roundRect(x, y, BAR_WIDTH, barHeight, 1.5);
          ctx.fill();
        } else {
          ctx.fillRect(x, y, BAR_WIDTH, barHeight);
        }
      }
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [analyser]);

  return <canvas ref={canvasRef} aria-hidden className="h-9 w-full text-accent-400" />;
};

interface DictationBarProps {
  state: Exclude<DictationState, 'idle'>;
  seconds: number;
  analyser: AnalyserNode | null;
  noSound: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Replaces the message box while the user is speaking: cancel, waveform, timer, confirm. */
export const DictationBar = ({ state, seconds, analyser, noSound, onConfirm, onCancel }: DictationBarProps) => {
  const recording = state === 'recording';

  // Esc cancels, Enter finishes: the same keys as the other chat apps.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      } else if (event.key === 'Enter' && recording) {
        event.preventDefault();
        onConfirm();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [recording, onConfirm, onCancel]);

  return (
    <div role="group" aria-label="Voice input" className="px-3 py-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel voice input"
          className="shrink-0 rounded-full p-2 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
        >
          <X size={18} />
        </button>

        <div className="min-w-0 flex-1">
          {state === 'transcribing' ? (
            <p className="flex items-center gap-2 text-sm text-text-secondary">
              <Loader2 size={15} className="animate-spin" /> Turning your speech into text…
            </p>
          ) : state === 'starting' ? (
            <p className="flex items-center gap-2 text-sm text-text-secondary">
              <Loader2 size={15} className="animate-spin" /> Waiting for the microphone. Allow access if
              your browser asks.
            </p>
          ) : (
            <Waveform analyser={analyser} />
          )}
        </div>

        {recording && (
          <span className="shrink-0 text-sm tabular-nums text-text-secondary">{formatTimestamp(seconds)}</span>
        )}

        <button
          type="button"
          onClick={onConfirm}
          disabled={!recording}
          aria-label="Finish and insert the text"
          className="shrink-0 rounded-full bg-accent-600 p-2 text-white shadow-sm shadow-accent-600/25 transition-colors hover:bg-accent-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Check size={18} />
        </button>
      </div>

      {recording && noSound && (
        <p role="status" className="mt-2 pl-12 text-xs text-amber-300/90">
          I can't hear anything. Check that the right microphone is selected and not muted.
        </p>
      )}
    </div>
  );
};