import { UPLOAD_TIMEOUT_MS } from './apiConfig';
import { apiFetch } from './apiClient';
import { ApiError, readErrorMessage } from './http';
import type { DocumentSourceType, DocumentStage, DocumentStatus } from '@/types';

/** Large recordings can take a while to send. */
const AUDIO_UPLOAD_TIMEOUT_MS = 600_000;

export interface UploadResponse {
  documentId: string;
  fileName: string;
  pageCount: number;
  characterCount: number;
  textPreview: string;
  message: string;
}

export interface DocumentChunk {
  chunkIndex: number;
  characterCount: number;
  text: string;
  /** Recordings only: where this chunk sits in the audio, in seconds. */
  startSeconds?: number | null;
  endSeconds?: number | null;
}

/** POST /api/audio/upload answers 202 as soon as the file is accepted. */
export interface AudioUploadResponse {
  documentId: string;
  fileName: string;
  status: string;
  message: string;
}

/** GET /api/audio/{id}/status */
export interface AudioStatusResponse {
  documentId: string;
  fileName: string;
  sourceType: DocumentSourceType;
  status: DocumentStatus;
  stage: DocumentStage | null;
  durationSeconds: number | null;
  characterCount: number;
  chunkCount: number;
  errorMessage: string | null;
}

export interface ChunksResponse {
  documentId: string;
  fileName: string;
  totalChunks: number;
  chunks: DocumentChunk[];
}

/** POST /api/documents/upload (multipart, field name "file"). */
export const uploadDocument = async (file: File): Promise<UploadResponse> => {
  const body = new FormData();
  body.append('file', file);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  try {
    // Do not set Content-Type: the browser adds the multipart boundary itself.
    const res = await apiFetch('/api/documents/upload', {
      method: 'POST',
      body,
      signal: controller.signal,
    });
    if (!res.ok) throw new ApiError(await readErrorMessage(res), res.status);
    return (await res.json()) as UploadResponse;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('The upload took too long. Try a smaller PDF.');
    }
    throw new ApiError(
      'Cannot reach the backend. Make sure the Spring Boot server is running.'
    );
  } finally {
    clearTimeout(timer);
  }
};

/** GET /api/documents/{id}/chunks (404 if the backend no longer has it). */
export const getDocumentChunks = async (documentId: string): Promise<ChunksResponse> => {
  let res: Response;
  try {
    res = await apiFetch(`/api/documents/${encodeURIComponent(documentId)}/chunks`);
  } catch {
    throw new ApiError('Cannot reach the backend.');
  }
  if (res.status === 404) {
    throw new ApiError(
      'The backend no longer has this document (it forgets uploads when it restarts). Upload it again.',
      404
    );
  }
  if (!res.ok) throw new ApiError(await readErrorMessage(res), res.status);
  return (await res.json()) as ChunksResponse;
};

/** POST /api/audio/upload (multipart, field name "file"). Returns before transcription is done. */
export const uploadAudio = async (file: File): Promise<AudioUploadResponse> => {
  const body = new FormData();
  body.append('file', file);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AUDIO_UPLOAD_TIMEOUT_MS);

  try {
    const res = await apiFetch('/api/audio/upload', {
      method: 'POST',
      body,
      signal: controller.signal,
    });
    if (!res.ok) throw new ApiError(await readErrorMessage(res), res.status);
    return (await res.json()) as AudioUploadResponse;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('The upload took too long. Try a smaller recording.');
    }
    throw new ApiError('Cannot reach the backend. Make sure the Spring Boot server is running.');
  } finally {
    clearTimeout(timer);
  }
};

/** GET /api/audio/{id}/status */
export const getAudioStatus = async (documentId: string): Promise<AudioStatusResponse> => {
  let res: Response;
  try {
    res = await apiFetch(`/api/audio/${encodeURIComponent(documentId)}/status`);
  } catch {
    throw new ApiError('Cannot reach the backend.');
  }
  if (!res.ok) throw new ApiError(await readErrorMessage(res), res.status);
  return (await res.json()) as AudioStatusResponse;
};

/** GET /api/audio/status: is the speech engine (Whisper) running? */
export interface AudioEngineStatus {
  enabled: boolean;
  online: boolean;
  language: string;
  maxFileMb: number;
  maxVideoMb: number;
  supportedFormats: string[];
  videoFormats: string[];
  /** A hint for the user when the engine is not usable. */
  message: string | null;
}

export const getAudioEngineStatus = async (): Promise<AudioEngineStatus> => {
  let res: Response;
  try {
    res = await apiFetch('/api/audio/status');
  } catch {
    throw new ApiError('Cannot reach the backend.');
  }
  if (!res.ok) throw new ApiError(await readErrorMessage(res), res.status);
  return (await res.json()) as AudioEngineStatus;
};

/** DELETE /api/audio/{id}: removes the recording, its transcript and its search index for good. */
export const deleteAudio = async (documentId: string): Promise<void> => {
  let res: Response;
  try {
    res = await apiFetch(`/api/audio/${encodeURIComponent(documentId)}`, { method: 'DELETE' });
  } catch {
    throw new ApiError('Cannot reach the backend. Make sure the Spring Boot server is running.');
  }
  if (!res.ok) throw new ApiError(await readErrorMessage(res), res.status);
};