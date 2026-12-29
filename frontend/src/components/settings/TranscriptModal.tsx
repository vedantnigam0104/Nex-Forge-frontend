import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, Loader2, Search } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { buildTranscriptSections, formatTimestamp } from '@/lib/audio';
import { cn } from '@/lib/utils';
import {
  fetchMediaBlob,
  getAudioTranscript,
  getDocumentChunks,
} from '@/services/documentApi';
import { ApiError } from '@/services/http';
import { toast } from '@/store/toastStore';
import type { UploadedDocument } from '@/types';

/** One sentence-sized piece of the transcript. */
interface Segment {
  start: number | null;
  end: number | null;
  text: string;
  speaker: number | null;
}

type Part = Segment & { index: number };

/** What one person says in a row (or about 45 seconds of text when speakers are unknown). */
interface Turn {
  speaker: number | null;
  start: number | null;
  parts: Part[];
}

type Load =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      segments: Segment[];
      speakerCount: number;
      hasMedia: boolean;
      hasVideo: boolean;
    };

type Media =
  | { status: 'none' }
  | { status: 'loading' }
  | { status: 'ready'; url: string }
  | { status: 'error' };

const NEW_PARAGRAPH_AFTER_SECONDS = 45;

// Written out in full so Tailwind can see every class.
const SPEAKER_STYLES = [
  'border-sky-500/30 bg-sky-500/10 text-sky-300',
  'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  'border-amber-500/30 bg-amber-500/10 text-amber-300',
  'border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300',
  'border-rose-500/30 bg-rose-500/10 text-rose-300',
  'border-violet-500/30 bg-violet-500/10 text-violet-300',
];

const speakerStyle = (speaker: number) => SPEAKER_STYLES[(speaker - 1) % SPEAKER_STYLES.length];

const groupTurns = (segments: Segment[]): Turn[] => {
  const turns: Turn[] = [];

  segments.forEach((segment, index) => {
    const part: Part = { ...segment, index };
    const last = turns[turns.length - 1];

    const sameSpeaker = last !== undefined && last.speaker === segment.speaker;
    const tooLong =
      last !== undefined &&
      last.start != null &&
      segment.start != null &&
      segment.start - last.start > NEW_PARAGRAPH_AFTER_SECONDS;

    if (last && sameSpeaker && !tooLong) {
      last.parts.push(part);
    } else {
      turns.push({ speaker: segment.speaker, start: segment.start, parts: [part] });
    }
  });

  return turns;
};

/** The last segment that starts at or before `time` (segments are in order). */
const findActive = (segments: Segment[], time: number): number => {
  let low = 0;
  let high = segments.length - 1;
  let found = -1;

  while (low <= high) {
    const middle = (low + high) >> 1;
    if ((segments[middle].start ?? 0) <= time) {
      found = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return found;
};

const turnsToText = (fileName: string, turns: Turn[], labelSpeakers: boolean): string => {
  const lines = turns.map((turn) => {
    const time = turn.start != null ? `[${formatTimestamp(turn.start)}] ` : '';
    const who = labelSpeakers && turn.speaker != null ? `Speaker ${turn.speaker}: ` : '';
    return `${time}${who}${turn.parts.map((part) => part.text).join(' ')}`;
  });
  return `Transcript of ${fileName}\n\n${lines.join('\n\n')}\n`;
};

interface TranscriptModalProps {
  /** The recording to show. The dialog is open while this is set. */
  doc: UploadedDocument | null;
  onClose: () => void;
}

export const TranscriptModal = ({ doc, onClose }: TranscriptModalProps) => {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [media, setMedia] = useState<Media>({ status: 'none' });
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);

  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const setMediaElement = useCallback((element: HTMLMediaElement | null) => {
    mediaRef.current = element;
  }, []);

  // Keep the last recording on screen while the dialog fades out.
  const lastDoc = useRef<UploadedDocument | null>(null);
  useEffect(() => {
    if (doc) lastDoc.current = doc;
  }, [doc]);
  const shown = doc ?? lastDoc.current;

  const documentId = doc?.documentId;

  // 1. The transcript.
  useEffect(() => {
    if (!documentId) return;

    let cancelled = false;
    setLoad({ status: 'loading' });
    setQuery('');
    setActiveIndex(-1);

    const loadTranscript = async () => {
      try {
        const transcript = await getAudioTranscript(documentId);
        if (cancelled) return;

        setLoad({
          status: 'ready',
          segments: transcript.segments.map((s) => ({
            start: s.startSeconds,
            end: s.endSeconds,
            text: s.text,
            speaker: s.speaker,
          })),
          speakerCount: transcript.speakerCount,
          hasMedia: transcript.hasMedia,
          hasVideo: transcript.hasVideo,
        });
      } catch (err) {
        if (cancelled) return;

        // Uploaded before timed transcripts were stored: rebuild it from the search chunks.
        if (err instanceof ApiError && err.status === 404) {
          try {
            const chunks = await getDocumentChunks(documentId);
            if (cancelled) return;

            setLoad({
              status: 'ready',
              segments: buildTranscriptSections(chunks.chunks).map((s) => ({
                start: s.start,
                end: s.end,
                text: s.text,
                speaker: null,
              })),
              speakerCount: 0,
              hasMedia: false,
              hasVideo: false,
            });
          } catch (fallbackError) {
            if (!cancelled) {
              setLoad({
                status: 'error',
                message:
                  fallbackError instanceof Error
                    ? fallbackError.message
                    : 'Could not load the transcript.',
              });
            }
          }
          return;
        }

        setLoad({
          status: 'error',
          message: err instanceof Error ? err.message : 'Could not load the transcript.',
        });
      }
    };

    void loadTranscript();

    return () => {
      cancelled = true;
    };
  }, [documentId]);

  // 2. The player: download the original once, play it from a local URL.
  const wantsMedia = load.status === 'ready' && load.hasMedia;

  useEffect(() => {
    if (!documentId || !wantsMedia) {
      setMedia({ status: 'none' });
      return;
    }

    let cancelled = false;
    let url: string | null = null;
    setMedia({ status: 'loading' });

    fetchMediaBlob(documentId)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setMedia({ status: 'ready', url });
      })
      .catch(() => {
        if (!cancelled) setMedia({ status: 'error' });
      });

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [documentId, wantsMedia]);

  const segments = useMemo(() => (load.status === 'ready' ? load.segments : []), [load]);
  const turns = useMemo(() => groupTurns(segments), [segments]);
  const labelSpeakers = load.status === 'ready' && load.speakerCount > 1;

  const needle = query.trim().toLowerCase();
  const visibleTurns = needle
    ? turns.filter((turn) => turn.parts.some((part) => part.text.toLowerCase().includes(needle)))
    : turns;

  const canSeek = media.status === 'ready';

  const seek = (time: number | null) => {
    const element = mediaRef.current;
    if (!element || time == null) return;
    element.currentTime = time;
    void element.play().catch(() => undefined);
  };

  const handleTimeUpdate = () => {
    const element = mediaRef.current;
    if (!element) return;
    const index = findActive(segments, element.currentTime);
    setActiveIndex((current) => (current === index ? current : index));
  };

  // While playing, keep the sentence being spoken in view.
  useEffect(() => {
    if (activeIndex < 0) return;
    const element = mediaRef.current;
    if (!element || element.paused) return;
    listRef.current
      ?.querySelector(`[data-seg="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeIndex]);

  const fullText = () => turnsToText(shown?.fileName ?? 'recording', turns, labelSpeakers);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullText());
      toast.success('Transcript copied');
    } catch {
      toast.error('Could not copy. Your browser blocked clipboard access.');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([fullText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const baseName = (shown?.fileName ?? 'transcript').replace(/\.[^.]+$/, '');
    link.href = url;
    link.download = `${baseName}-transcript.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const ready = load.status === 'ready';

  return (
    <Modal open={doc !== null} onClose={onClose} labelledBy="transcript-title" wide>
      <div className="flex max-h-[85vh] flex-col p-6">
        <div className="pr-8">
          <h3 id="transcript-title" className="truncate text-base font-semibold text-text-primary">
            {shown?.fileName ?? 'Transcript'}
          </h3>
          <p className="mt-0.5 text-xs text-text-muted">
            {shown?.durationSeconds != null && `${formatTimestamp(shown.durationSeconds)} · `}
            Automatic transcript, so names and technical terms may be misspelled
          </p>
        </div>

        {load.status === 'ready' && (
          <div className="mt-4">
            {media.status === 'loading' && (
              <p className="flex items-center gap-2 text-xs text-text-muted">
                <Loader2 size={13} className="animate-spin" /> Loading the player…
              </p>
            )}

            {media.status === 'ready' &&
              (load.hasVideo ? (
                <video
                  ref={setMediaElement}
                  src={media.url}
                  controls
                  playsInline
                  onTimeUpdate={handleTimeUpdate}
                  onError={() => setMedia({ status: 'error' })}
                  className="max-h-60 w-full rounded-xl bg-black"
                />
              ) : (
                <audio
                  ref={setMediaElement}
                  src={media.url}
                  controls
                  onTimeUpdate={handleTimeUpdate}
                  onError={() => setMedia({ status: 'error' })}
                  className="w-full"
                />
              ))}

            {media.status === 'error' && (
              <p className="text-xs text-amber-300/90">
                Your browser could not play this file. The transcript still works.
              </p>
            )}

            {media.status === 'none' && !load.hasMedia && (
              <p className="text-xs text-text-muted">
                The original file was not kept for this recording, so it cannot be played back.
              </p>
            )}

            {canSeek && (
              <p className="mt-1.5 text-xs text-text-muted">
                Click any sentence or time to jump to that moment.
              </p>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[12rem] flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the transcript"
              aria-label="Search the transcript"
              disabled={!ready}
              className="w-full rounded-xl border border-border-subtle bg-surface-1 py-2 pl-9 pr-3 text-sm text-text-primary placeholder-text-muted outline-none transition-colors focus:border-accent-500/60 focus:ring-2 focus:ring-accent-500/20 disabled:opacity-60"
            />
          </div>
          <Button variant="secondary" onClick={() => void handleCopy()} disabled={!ready}>
            <Copy size={14} />
            Copy
          </Button>
          <Button variant="secondary" onClick={handleDownload} disabled={!ready}>
            <Download size={14} />
            Download
          </Button>
        </div>

        <div
          ref={listRef}
          className="mt-4 min-h-[8rem] flex-1 overflow-y-auto rounded-xl border border-border-subtle bg-surface-1 p-4"
        >
          {load.status === 'loading' && (
            <p className="flex items-center gap-2 text-sm text-text-muted">
              <Loader2 size={14} className="animate-spin" /> Loading transcript…
            </p>
          )}

          {load.status === 'error' && <p className="text-sm text-amber-300/90">{load.message}</p>}

          {ready && visibleTurns.length === 0 && (
            <p className="text-sm text-text-muted">
              {needle ? 'Nothing matches your search.' : 'This transcript is empty.'}
            </p>
          )}

          {ready && visibleTurns.length > 0 && (
            <div className="space-y-4">
              {visibleTurns.map((turn) => (
                <div key={turn.parts[0].index} className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => seek(turn.start)}
                    disabled={!canSeek || turn.start == null}
                    title={canSeek ? 'Play from here' : undefined}
                    className="mt-0.5 h-fit shrink-0 rounded-md border border-accent-500/25 bg-accent-500/10 px-1.5 py-0.5 font-mono text-[11px] text-accent-400 transition-colors enabled:hover:bg-accent-500/20 disabled:cursor-default"
                  >
                    {turn.start != null ? formatTimestamp(turn.start) : '--:--'}
                  </button>

                  <div className="min-w-0 flex-1">
                    {labelSpeakers && turn.speaker != null && (
                      <span
                        className={cn(
                          'mb-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium',
                          speakerStyle(turn.speaker)
                        )}
                      >
                        Speaker {turn.speaker}
                      </span>
                    )}
                    <p className="text-sm leading-relaxed text-text-secondary">
                      {turn.parts.map((part) => (
                        <span
                          key={part.index}
                          data-seg={part.index}
                          onClick={() => seek(part.start)}
                          className={cn(
                            'rounded transition-colors',
                            canSeek && 'cursor-pointer hover:text-text-primary',
                            part.index === activeIndex && 'bg-accent-500/20 text-text-primary'
                          )}
                        >
                          {part.text}{' '}
                        </span>
                      ))}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {ready && needle && (
          <p className="mt-2 text-xs text-text-muted">
            {visibleTurns.length} of {turns.length} passages match
          </p>
        )}
      </div>
    </Modal>
  );
};