import { create } from 'zustand';
import type { ChatMessage, Conversation } from '@/types';
import { clearChat, isAbortError, sendChat } from '@/services/chatApi';
import { useConversationStore } from './conversationStore';
import { useSettingsStore } from './settingsStore';

/** How many earlier messages are sent so the backend can restore context. */
const HISTORY_LIMIT = 20;

interface ChatStore {
  /** The conversation currently waiting for a reply, if any. */
  activeRequest: { conversationId: string } | null;
  error: { conversationId: string; message: string } | null;
  sendMessage: (conversationId: string, text: string) => Promise<void>;
  regenerate: (conversationId: string, assistantMessageId: string) => Promise<void>;
  retry: (conversationId: string) => Promise<void>;
  stop: () => void;
}

const makeId = () => `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const makeTitle = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, 50) || 'New chat';

const getConversation = (id: string) =>
  useConversationStore.getState().conversations.find((c) => c.id === id);

const patchConversation = (id: string, patch: Partial<Conversation>) =>
  useConversationStore.getState().updateConversation(id, patch);

// Module-level handle used by stop(). Hooks can't be used inside a store creator.
let abortController: AbortController | null = null;

export const useChatStore = create<ChatStore>()((set, get) => {
  /**
   * Sends `text` to the backend. `prior` is the conversation history that
   * comes before `text`; the backend only uses it when its own memory for
   * this chat is empty (after a restart, regenerate or stop).
   */
  const runChat = async (conversationId: string, text: string, prior: ChatMessage[]) => {
    const conversation = getConversation(conversationId);
    if (!conversation) return;

    const { programmingLanguage, experienceLevel, responseStyle } =
      useSettingsStore.getState().settings;

    const controller = new AbortController();
    abortController = controller;
    set({ activeRequest: { conversationId }, error: null });

    try {
      const reply = await sendChat(
        {
          chatId: conversationId,
          message: text,
          role: conversation.role,
          programmingLanguage,
          experienceLevel,
          responseStyle,
          memoryEnabled: conversation.memoryEnabled,
          useRag: conversation.useRag === true && (conversation.documentIds?.length ?? 0) > 0,
         documentIds: conversation.documentIds ?? [],
          history: prior.slice(-HISTORY_LIMIT).map((m) => ({ role: m.role, content: m.content })),
        },
        controller.signal
      );

      // The conversation may have been deleted while waiting.
      const current = getConversation(conversationId);
      if (current) {
        patchConversation(conversationId, {
          messages: [
            ...current.messages,
            { id: makeId(), role: 'assistant', content: reply, timestamp: Date.now() },
          ],
        });
      }
      set({ activeRequest: null });
    } catch (err) {
      set({ activeRequest: null });
      if (isAbortError(err)) {
        // The backend may still finish this reply; drop its memory so the
        // next request restores context from the app's own history.
        clearChat(conversationId).catch(() => undefined);
        return;
      }
      set({
        error: {
          conversationId,
          message: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
        },
      });
    } finally {
      if (abortController === controller) abortController = null;
    }
  };

  return {
    activeRequest: null,
    error: null,

    sendMessage: async (conversationId, text) => {
      if (get().activeRequest) return;
      const conversation = getConversation(conversationId);
      if (!conversation) return;

      const userMessage: ChatMessage = {
        id: makeId(),
        role: 'user',
        content: text,
        timestamp: Date.now(),
      };
      const isFirst = conversation.messages.length === 0;

      patchConversation(conversationId, {
        messages: [...conversation.messages, userMessage],
        title: isFirst ? makeTitle(text) : conversation.title,
      });

      await runChat(conversationId, text, conversation.messages);
    },

    regenerate: async (conversationId, assistantMessageId) => {
      if (get().activeRequest) return;
      const conversation = getConversation(conversationId);
      if (!conversation) return;

      const index = conversation.messages.findIndex((m) => m.id === assistantMessageId);
      if (index === -1) return;

      const history = conversation.messages.slice(0, index);
      const lastUser = history[history.length - 1];
      if (!lastUser || lastUser.role !== 'user') return;

      patchConversation(conversationId, { messages: history });

      // Reset the backend's memory so the old answer isn't part of the context.
      await clearChat(conversationId).catch(() => undefined);
      await runChat(conversationId, lastUser.content, history.slice(0, -1));
    },

    retry: async (conversationId) => {
      if (get().activeRequest) return;
      const conversation = getConversation(conversationId);
      if (!conversation) return;

      const messages = conversation.messages;
      const lastUser = messages[messages.length - 1];
      if (!lastUser || lastUser.role !== 'user') return;

      await runChat(conversationId, lastUser.content, messages.slice(0, -1));
    },

    stop: () => {
      abortController?.abort();
    },
  };
});
