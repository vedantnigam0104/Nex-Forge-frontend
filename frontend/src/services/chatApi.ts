import type { AssistantRole, MessageRole } from '@/types';
import { CHAT_TIMEOUT_MS } from './apiConfig';
import { apiFetch } from './apiClient';
import { ApiError, isAbortError, readErrorMessage } from './http';

// Re-exported so existing imports from './chatApi' keep working.
export { ApiError, isAbortError, readErrorMessage };

export interface ChatRequest {
  chatId: string;
  message: string;
  role: AssistantRole;
  programmingLanguage: string;
  experienceLevel: string;
  responseStyle: string;
  memoryEnabled: boolean;
  useRag: boolean;
  /** PDFs attached to this conversation; the backend searches only these. */
  documentIds: string[];
  history: { role: MessageRole; content: string }[];
}

interface ChatResponse {
  chatId: string;
  response: string;
}

/** Links the caller's abort signal with a timeout. */
const withTimeout = (external: AbortSignal | undefined, ms: number) => {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, ms);

  const onAbort = () => controller.abort();
  if (external?.aborted) controller.abort();
  external?.addEventListener('abort', onAbort);

  return {
    signal: controller.signal,
    didTimeOut: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      external?.removeEventListener('abort', onAbort);
    },
  };
};

/** POST /api/chat: returns the assistant's reply as Markdown text. */
export const sendChat = async (request: ChatRequest, signal?: AbortSignal): Promise<string> => {
  const guard = withTimeout(signal, CHAT_TIMEOUT_MS);

  try {
    const res = await apiFetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: guard.signal,
    });

    if (!res.ok) throw new ApiError(await readErrorMessage(res), res.status);

    const data = (await res.json()) as ChatResponse;
    return data.response;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (isAbortError(err)) {
      if (guard.didTimeOut()) {
        throw new ApiError('The assistant took too long to respond. Please try again.');
      }
      throw err;
    }
    throw new ApiError(
      'Cannot reach the backend. Make sure the Spring Boot server is running on port 8081.'
    );
  } finally {
    guard.cleanup();
  }
};

/** DELETE /api/chat/{chatId}: clears the backend's memory for a conversation. */
export const clearChat = async (chatId: string): Promise<void> => {
  const res = await apiFetch(`/api/chat/${encodeURIComponent(chatId)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new ApiError(await readErrorMessage(res), res.status);
};