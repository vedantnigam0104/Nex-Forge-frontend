import { UPLOAD_TIMEOUT_MS } from './apiConfig';
import { apiFetch } from './apiClient';
import { ApiError, readErrorMessage } from './http';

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