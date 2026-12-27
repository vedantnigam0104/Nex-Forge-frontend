import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { userScopedStorage } from '@/lib/userScopedStorage';
import type { UploadedDocument } from '@/types';

interface DocumentStore {
  documents: UploadedDocument[];
  addDocument: (doc: UploadedDocument) => void;
  /** Changes some fields of a document, for example when a recording finishes. */
  updateDocument: (documentId: string, patch: Partial<UploadedDocument>) => void;
  removeDocument: (documentId: string) => void;
}

export const useDocumentStore = create<DocumentStore>()(
  persist(
    (set) => ({
      documents: [],
      addDocument: (doc) => set((s) => ({ documents: [doc, ...s.documents] })),
      updateDocument: (documentId, patch) =>
        set((s) => ({
          documents: s.documents.map((d) => (d.documentId === documentId ? { ...d, ...patch } : d)),
        })),
      removeDocument: (documentId) =>
        set((s) => ({ documents: s.documents.filter((d) => d.documentId !== documentId) })),
    }),
    {
      name: 'dev-assistant.documents',
      version: 1,
      storage: createJSONStorage(() => userScopedStorage),
      partialize: (state) => ({ documents: state.documents }),
    }
  )
);