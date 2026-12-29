import { useEffect } from 'react';
import { formatTimestamp } from '@/lib/audio';
import { getAudioStatus } from '@/services/documentApi';
import { ApiError } from '@/services/http';
import { useDocumentStore } from '@/store/documentStore';
import { toast } from '@/store/toastStore';

const POLL_INTERVAL_MS = 3000;

/**
 * Keeps recordings that are still being transcribed up to date.
 *
 * Mount it once for the whole signed-in app (AppLayout does). Because it
 * reads the document list rather than a single upload, it keeps working when
 * the user switches chats, and it resumes after a page reload.
 */
export const useAudioProcessing = () => {
  // A string, so the effect below only restarts when the set of unfinished
  // recordings changes, not on every status update.
  const pendingKey = useDocumentStore((s) =>
    s.documents
      .filter((d) => d.status === 'PROCESSING')
      .map((d) => d.documentId)
      .join(',')
  );

  useEffect(() => {
    if (!pendingKey) return;

    const ids = pendingKey.split(',');
    let cancelled = false;
    let timer: number | undefined;

    const checkOne = async (documentId: string) => {
      const { documents, updateDocument } = useDocumentStore.getState();
      const doc = documents.find((d) => d.documentId === documentId);
      if (!doc) return;

      try {
        const status = await getAudioStatus(documentId);
        if (cancelled) return;

        if (status.status === 'READY') {
          updateDocument(documentId, {
            status: 'READY',
            stage: undefined,
            errorMessage: undefined,
            durationSeconds: status.durationSeconds ?? undefined,
            characterCount: status.characterCount,
            mediaKind: status.hasVideo ? 'video' : 'audio',
            hasMedia: status.hasMedia,
          });
          const length =
            status.durationSeconds != null ? ` (${formatTimestamp(status.durationSeconds)})` : '';
          toast.success(`${doc.fileName} is ready${length}`);
        } else if (status.status === 'FAILED') {
          const reason = status.errorMessage ?? 'Transcription failed.';
          updateDocument(documentId, { status: 'FAILED', stage: undefined, errorMessage: reason });
          toast.error(`${doc.fileName}: ${reason}`);
        } else if (status.stage && status.stage !== doc.stage) {
          updateDocument(documentId, { stage: status.stage });
        }
      } catch (err) {
        if (cancelled) return;
        // The server does not know this recording any more (for example the database was reset).
        if (err instanceof ApiError && err.status === 404) {
          const reason = 'The server no longer has this recording. Upload it again.';
          updateDocument(documentId, { status: 'FAILED', stage: undefined, errorMessage: reason });
        }
        // Anything else (offline, server restarting): try again on the next round.
      }
    };

    const poll = async () => {
      for (const id of ids) {
        if (cancelled) return;
        await checkOne(id);
      }
      if (!cancelled) timer = window.setTimeout(poll, POLL_INTERVAL_MS);
    };

    void poll();

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [pendingKey]);
};