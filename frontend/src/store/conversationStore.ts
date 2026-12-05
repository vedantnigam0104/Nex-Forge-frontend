import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { userScopedStorage } from '@/lib/userScopedStorage';
import type { Conversation } from '@/types';
import { clearChat } from '@/services/chatApi';
import { useSettingsStore } from './settingsStore';

interface ConversationStore {
  conversations: Conversation[];
  activeConversationId: string | null;
  createConversation: (
    partial?: Partial<Pick<Conversation, 'role' | 'memoryEnabled' | 'useRag' | 'documentIds'>>
  ) => Conversation;
  selectConversation: (id: string | null) => void;
  renameConversation: (id: string, title: string) => void;
  deleteConversation: (id: string) => void;
  toggleSaved: (id: string) => void;
  updateConversation: (id: string, patch: Partial<Conversation>) => void;
}

const makeConversationId = () => `conv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const useConversationStore = create<ConversationStore>()(
  persist(
    (set, get) => ({
      conversations: [],
      activeConversationId: null,

      createConversation: (partial = {}) => {
        const { defaultRole, memoryEnabled } = useSettingsStore.getState().settings;
        const now = Date.now();
        const conversation: Conversation = {
          id: makeConversationId(),
          title: 'New chat',
          createdAt: now,
          updatedAt: now,
          saved: false,
          memoryEnabled,
          useRag: false,
          documentIds: [],
          role: defaultRole,
          messages: [],
          ...partial,
        };
        set((state) => ({
          conversations: [conversation, ...state.conversations],
          activeConversationId: conversation.id,
        }));
        return conversation;
      },

      selectConversation: (id) => set({ activeConversationId: id }),

      renameConversation: (id, title) => get().updateConversation(id, { title }),

      deleteConversation: (id) => {
        set((state) => ({
          conversations: state.conversations.filter((c) => c.id !== id),
          activeConversationId: state.activeConversationId === id ? null : state.activeConversationId,
        }));
        // Free the conversation's memory on the backend (best effort).
        clearChat(id).catch(() => undefined);
      },

      toggleSaved: (id) => {
        const current = get().conversations.find((c) => c.id === id);
        if (current) get().updateConversation(id, { saved: !current.saved });
      },

      updateConversation: (id, patch) =>
        set((state) => {
          // Only new messages move a conversation to the top of the list.
          const touched = 'messages' in patch;
          const conversations = state.conversations.map((c) =>
            c.id === id ? { ...c, ...patch, updatedAt: touched ? Date.now() : c.updatedAt } : c
          );
          return {
            conversations: touched
              ? [...conversations].sort((a, b) => b.updatedAt - a.updatedAt)
              : conversations,
          };
        }),
    }),
    {
      name: 'dev-assistant.conversations',
      version: 1,
      storage: createJSONStorage(() => userScopedStorage),
      partialize: (state) => ({ conversations: state.conversations }),
    }
  )
);