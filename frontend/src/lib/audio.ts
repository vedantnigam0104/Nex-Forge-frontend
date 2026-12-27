import type { UploadedDocument } from '@/types';

/** Audio formats the backend accepts (see AudioTranscriptionService). */
export const AUDIO_EXTENSIONS = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'opus', 'flac', 'webm'] as const;

/** Video formats the backend accepts. Only the speech in them is transcribed. */
export const VIDEO_EXTENSIONS = ['mp4', 'mov', 'mkv', 'avi'] as const;

/** Must match app.audio.max-file-mb and app.audio.max-video-mb on the backend. */
export const MAX_AUDIO_BYTES = 100 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 300 * 1024 * 1024;

/** What the attachment menu offers. */
export type UploadKind = 'pdf' | 'audio' | 'video';

const dotted = (extensions: readonly string[]) => extensions.map((extension) => `.${extension}`);

/** For <input type="file" accept="...">, per menu entry. */
export const ACCEPT_BY_KIND: Record<UploadKind, string> = {
  pdf: ['.pdf', 'application/pdf'].join(','),
  audio: dotted(AUDIO_EXTENSIONS).join(','),
  video: dotted(VIDEO_EXTENSIONS).join(','),
};

/** Everything that can be attached. */
export const UPLOAD_ACCEPT = [
  ACCEPT_BY_KIND.pdf,
  ACCEPT_BY_KIND.audio,
  ACCEPT_BY_KIND.video,
].join(',');

const extensionOf = (file: File): string => {
  const name = file.name.toLowerCase();
  const dot = name.lastIndexOf('.');
  return dot < 0 ? '' : name.slice(dot + 1);
};

export const isAudioFile = (file: File): boolean =>
  (AUDIO_EXTENSIONS as readonly string[]).includes(extensionOf(file));

export const isVideoFile = (file: File): boolean =>
  (VIDEO_EXTENSIONS as readonly string[]).includes(extensionOf(file));

/** Audio or video: both go through the same transcription pipeline. */
export const isMediaFile = (file: File): boolean => isAudioFile(file) || isVideoFile(file);

/** A recording or a video: anything that was transcribed (they share sourceType AUDIO). */
export const isAudioDocument = (doc: UploadedDocument): boolean => doc.sourceType === 'AUDIO';

export const isVideoDocument = (doc: UploadedDocument): boolean => doc.mediaKind === 'video';

/** 75 -> "01:15", 3725 -> "1:02:05" (the same format the assistant uses in its citations). */
export const formatTimestamp = (seconds: number): string => {
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const secs = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${minutes}:${secs}` : `${minutes}:${secs}`;
};

const STAGE_LABELS: Record<string, string> = {
  QUEUED: 'Waiting in queue…',
  TRANSCRIBING: 'Transcribing…',
  INDEXING: 'Indexing…',
};

/** The small grey line under a file name. */
export const documentSubtitle = (doc: UploadedDocument): string => {
  if (!isAudioDocument(doc)) {
    return `PDF · ${doc.pageCount} page${doc.pageCount === 1 ? '' : 's'}`;
  }
  if (doc.status === 'PROCESSING') return STAGE_LABELS[doc.stage ?? 'QUEUED'] ?? 'Processing…';
  if (doc.status === 'FAILED') return 'Transcription failed';
  const label = isVideoDocument(doc) ? 'Video' : 'Audio';
  return doc.durationSeconds != null ? `${label} · ${formatTimestamp(doc.durationSeconds)}` : label;
};

// ---------------------------------------------------------------------------
// Transcript viewer
// ---------------------------------------------------------------------------

/** The fields of a chunk that the transcript needs (see DocumentChunk). */
interface TranscriptChunk {
  chunkIndex: number;
  text: string;
  startSeconds?: number | null;
  endSeconds?: number | null;
}

/** One timed paragraph of a transcript. */
export interface TranscriptSection {
  start: number | null;
  end: number | null;
  text: string;
}

/**
 * Chunks overlap a little so nothing is lost on the border between two of
 * them. For reading, cut the repeated start off the next chunk.
 */
const dropOverlap = (previous: string, current: string): string => {
  const longest = Math.min(previous.length, current.length, 600);
  for (let length = longest; length >= 20; length--) {
    if (previous.endsWith(current.slice(0, length))) {
      return current.slice(length).trimStart();
    }
  }
  return current;
};

export const buildTranscriptSections = (chunks: TranscriptChunk[]): TranscriptSection[] => {
  const ordered = [...chunks].sort((a, b) => a.chunkIndex - b.chunkIndex);
  const sections: TranscriptSection[] = [];
  let previous = '';

  for (const chunk of ordered) {
    const text = previous ? dropOverlap(previous, chunk.text) : chunk.text;
    previous = chunk.text;
    if (!text.trim()) continue;

    sections.push({
      start: chunk.startSeconds ?? null,
      end: chunk.endSeconds ?? null,
      text: text.trim(),
    });
  }

  return sections;
};

/** Plain text for copying or downloading: one "[mm:ss] paragraph" per section. */
export const transcriptToText = (fileName: string, sections: TranscriptSection[]): string => {
  const lines = sections.map((section) =>
    section.start != null ? `[${formatTimestamp(section.start)}] ${section.text}` : section.text
  );
  return `Transcript of ${fileName}\n\n${lines.join('\n\n')}\n`;
};