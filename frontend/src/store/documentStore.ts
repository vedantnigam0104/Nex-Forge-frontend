import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { UploadedDocument } from '@/types';

interface DocumentStore {
  documents: UploadedDocument[];
  addDocument: (doc: UploadedDocument) => void;
  removeDocument: (documentId: string) => void;
}

export const useDocumentStore = create<DocumentStore>()(
  persist(
    (set) => ({
      documents: [],
      addDocument: (doc) => set((s) => ({ documents: [doc, ...s.documents] })),
      removeDocument: (documentId) =>
        set((s) => ({ documents: s.documents.filter((d) => d.documentId !== documentId) })),
    }),
    {
      name: 'dev-assistant.documents',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ documents: state.documents }),
    }
  )
);