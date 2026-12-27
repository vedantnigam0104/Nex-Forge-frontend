import { useCallback, useState } from 'react';
import { MAX_AUDIO_BYTES, MAX_VIDEO_BYTES, isMediaFile, isVideoFile } from '@/lib/audio';
import { MAX_UPLOAD_BYTES } from '@/services/apiConfig';
import { uploadAudio, uploadDocument } from '@/services/documentApi';
import { useDocumentStore } from '@/store/documentStore';
import { toast } from '@/store/toastStore';
import type { UploadedDocument } from '@/types';

const validate = (file: File): string | null => {
  if (isVideoFile(file)) {
    if (file.size > MAX_VIDEO_BYTES) return 'The video file cannot be larger than 300 MB.';
    return null;
  }
  if (isMediaFile(file)) {
    if (file.size > MAX_AUDIO_BYTES) return 'The audio file cannot be larger than 100 MB.';
    return null;
  }
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    return 'Only PDF, audio and video files are supported.';
  }
  if (file.size > MAX_UPLOAD_BYTES) return 'The PDF cannot be larger than 10 MB.';
  return null;
};

/**
 * Uploads a PDF, an audio file or a video to the backend and remembers it.
 * Resolves to null on failure.
 *
 * A PDF is ready when the upload finishes. A recording or video is transcribed in the
 * background: it is returned right away with status PROCESSING, and
 * useAudioProcessing (mounted in AppLayout) updates it when it is done.
 */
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
        if (isMediaFile(file)) {
          const res = await uploadAudio(file);
          const doc: UploadedDocument = {
            documentId: res.documentId,
            fileName: res.fileName,
            pageCount: 0,
            characterCount: 0,
            uploadedAt: Date.now(),
            sourceType: 'AUDIO',
            mediaKind: isVideoFile(file) ? 'video' : 'audio',
            status: 'PROCESSING',
            stage: 'QUEUED',
          };
          addDocument(doc);
          toast.info(`${doc.fileName} received. Transcribing in the background…`);
          return doc;
        }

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