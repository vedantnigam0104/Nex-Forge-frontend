import { useCallback, useState } from 'react';
import { MAX_UPLOAD_BYTES } from '@/services/apiConfig';
import { uploadDocument } from '@/services/documentApi';
import { useDocumentStore } from '@/store/documentStore';
import { toast } from '@/store/toastStore';
import type { UploadedDocument } from '@/types';

const validate = (file: File): string | null => {
  if (!file.name.toLowerCase().endsWith('.pdf')) return 'Only PDF files are supported.';
  if (file.size > MAX_UPLOAD_BYTES) return 'The PDF cannot be larger than 10 MB.';
  return null;
};

/** Uploads a PDF to the backend and remembers it. Resolves to null on failure. */
export const useDocumentUpload = () => {
  const addDocument = useDocumentStore((s) => s.addDocument);
  const [uploadingName, setUploadingName] = useState<string | null>(null);

  const upload = useCallback(
    async (file: File): Promise<UploadedDocument | null> => {
      const problem = validate(file);
      if (problem) {
        toast.error(problem);
        return null;
      }

      setUploadingName(file.name);
      try {
        const res = await uploadDocument(file);
        const doc: UploadedDocument = {
          documentId: res.documentId,
          fileName: res.fileName,
          pageCount: res.pageCount,
          characterCount: res.characterCount,
          uploadedAt: Date.now(),
        };
        addDocument(doc);
        toast.success(`${doc.fileName} is ready (${doc.pageCount} pages)`);
        return doc;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Upload failed.');
        return null;
      } finally {
        setUploadingName(null);
      }
    },
    [addDocument]
  );

    return { upload, isUploading: uploadingName !== null, uploadingName };
};