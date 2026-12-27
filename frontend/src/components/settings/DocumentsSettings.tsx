import { useRef, useState } from 'react';
import { AudioLines, ChevronDown, FileText, Loader2, ScrollText, Trash2, Upload, Video } from 'lucide-react';
import { SettingsSection } from './SettingsSection';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { TranscriptModal } from './TranscriptModal';
import { useAudioEngine } from '@/hooks/useAudioEngine';
import { useDocumentUpload } from '@/hooks/useDocumentUpload';
import {
  UPLOAD_ACCEPT,
  documentSubtitle,
  formatTimestamp,
  isAudioDocument,
  isVideoDocument,
} from '@/lib/audio';
import { ApiError } from '@/services/http';
import { deleteAudio, getDocumentChunks, type ChunksResponse } from '@/services/documentApi';
import { useDocumentStore } from '@/store/documentStore';
import { toast } from '@/store/toastStore';
import type { UploadedDocument } from '@/types';

type ChunkView =
  | { documentId: string; status: 'loading' }
  | { documentId: string; status: 'error'; message: string }
  | { documentId: string; status: 'ready'; data: ChunksResponse };

/** The grey line under a file name in the list. */
const describe = (doc: UploadedDocument): string => {
  const uploaded = `uploaded ${new Date(doc.uploadedAt).toLocaleDateString()}`;

  if (!isAudioDocument(doc)) {
    return `${doc.pageCount} page${doc.pageCount === 1 ? '' : 's'} · ${doc.characterCount.toLocaleString()} characters · ${uploaded}`;
  }
  if (doc.status === 'PROCESSING') return `${documentSubtitle(doc)} · ${uploaded}`;
  if (doc.status === 'FAILED') return doc.errorMessage ?? 'Transcription failed.';

  return `${documentSubtitle(doc)} · ${doc.characterCount.toLocaleString()} characters · ${uploaded}`;
};

export const DocumentsSettings = () => {
  const documents = useDocumentStore((s) => s.documents);
  const removeDocument = useDocumentStore((s) => s.removeDocument);
  const { upload, isUploading } = useDocumentUpload();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<ChunkView | null>(null);
  const [transcriptDoc, setTranscriptDoc] = useState<UploadedDocument | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UploadedDocument | null>(null);
  const { status: engine } = useAudioEngine();

  const toggleChunks = async (documentId: string) => {
    if (view?.documentId === documentId) {
      setView(null);
      return;
    }
    setView({ documentId, status: 'loading' });
    try {
      const data = await getDocumentChunks(documentId);
      setView({ documentId, status: 'ready', data });
    } catch (err) {
      setView({
        documentId,
        status: 'error',
        message: err instanceof Error ? err.message : 'Could not load the chunks.',
      });
    }
  };

  const handleRemove = (documentId: string) => {
    removeDocument(documentId);
    if (view?.documentId === documentId) setView(null);
    toast.info('Removed from this list. The backend keeps the file until it is cleaned up.');
  };

  // Recordings are deleted for real: the transcript and search index are removed on the server.
  const handleDeleteAudio = async (doc: UploadedDocument) => {
    try {
      await deleteAudio(doc.documentId);
    } catch (err) {
      // 404 means the server has already forgotten it, which is what we wanted.
      if (!(err instanceof ApiError && err.status === 404)) {
        toast.error(err instanceof Error ? err.message : 'Could not delete the recording.');
        return;
      }
    }
    removeDocument(doc.documentId);
    if (view?.documentId === doc.documentId) setView(null);
    toast.success(`${doc.fileName} deleted`);
  };

  return (
    <SettingsSection
      title="Documents"
      description="Upload PDFs, audio recordings or videos and attach them to a chat to get answers from them."
    >
      {engine && !engine.online && (
        <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-300/90">
          {engine.message ?? 'The speech engine is not running.'} PDFs still work, but recordings
          cannot be transcribed until it is back.
        </p>
      )}

      <div className="rounded-xl border border-dashed border-border-subtle bg-surface-2 p-5 text-center">
        <input
          ref={fileInputRef}
          type="file"
          accept={UPLOAD_ACCEPT}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
            e.target.value = '';
          }}
        />
        <Button onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
          {isUploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
          {isUploading ? 'Uploading…' : 'Upload a PDF, audio or video file'}
        </Button>
        <p className="mt-3 text-xs leading-relaxed text-text-muted">
          PDF files up to 10 MB (scanned PDFs without selectable text are not supported yet).
          Audio files up to 100 MB (mp3, wav, m4a, aac, ogg, opus, flac, webm). Video files up to
          300 MB (mp4, mov, mkv, avi): only the speech in them is transcribed.
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-text-muted">
          Recordings and videos are transcribed on your own computer with Whisper, in the background.
          A long one can take a few minutes, and you can keep chatting while it works.
        </p>
      </div>

      {documents.length === 0 ? (
        <p className="text-center text-sm text-text-muted">No documents uploaded yet.</p>
      ) : (
        <ul className="space-y-3">
          {documents.map((doc) => {
            const open = view?.documentId === doc.documentId ? view : null;
            const audio = isAudioDocument(doc);
            const unavailable = doc.status === 'PROCESSING' || doc.status === 'FAILED';

            return (
              <li
                key={doc.documentId}
                className="rounded-xl border border-border-subtle bg-surface-2 p-4"
              >
                <div className="flex items-start gap-3">
                  {doc.status === 'PROCESSING' ? (
                    <Loader2 size={18} className="mt-0.5 shrink-0 animate-spin text-accent-400" />
                  ) : isVideoDocument(doc) ? (
                    <Video
                      size={18}
                      className={`mt-0.5 shrink-0 ${doc.status === 'FAILED' ? 'text-red-400' : 'text-accent-400'}`}
                    />
                  ) : audio ? (
                    <AudioLines
                      size={18}
                      className={`mt-0.5 shrink-0 ${doc.status === 'FAILED' ? 'text-red-400' : 'text-accent-400'}`}
                    />
                  ) : (
                    <FileText size={18} className="mt-0.5 shrink-0 text-accent-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-text-primary">{doc.fileName}</p>
                    <p
                      className={`mt-0.5 text-xs ${doc.status === 'FAILED' ? 'text-red-400' : 'text-text-muted'}`}
                    >
                      {describe(doc)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {audio && (
                      <Button
                        variant="ghost"
                        onClick={() => setTranscriptDoc(doc)}
                        disabled={unavailable}
                      >
                        <ScrollText size={14} />
                        Transcript
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      onClick={() => void toggleChunks(doc.documentId)}
                      disabled={unavailable}
                    >
                      <ChevronDown
                        size={14}
                        className={open ? 'rotate-180 transition-transform' : 'transition-transform'}
                      />
                      Chunks
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => (audio ? setDeleteTarget(doc) : handleRemove(doc.documentId))}
                      aria-label={
                        audio ? `Delete ${doc.fileName}` : `Remove ${doc.fileName} from the list`
                      }
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>

                {open?.status === 'loading' && (
                  <p className="mt-3 flex items-center gap-2 text-xs text-text-muted">
                    <Loader2 size={12} className="animate-spin" /> Loading chunks…
                  </p>
                )}
                {open?.status === 'error' && (
                  <p className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-300/90">
                    {open.message}
                  </p>
                )}
                {open?.status === 'ready' && (
                  <div className="mt-3 max-h-72 space-y-2 overflow-y-auto rounded-lg border border-border-subtle bg-surface-1 p-3">
                    <p className="text-xs font-medium text-text-secondary">
                      {open.data.totalChunks} chunks
                    </p>
                    {open.data.chunks.map((chunk) => (
                      <div key={chunk.chunkIndex} className="text-xs leading-relaxed">
                        <p className="text-text-muted">
                          #{chunk.chunkIndex + 1}
                          {chunk.startSeconds != null && (
                            <>
                              {' · '}
                              {formatTimestamp(chunk.startSeconds)}
                              {chunk.endSeconds != null && ` – ${formatTimestamp(chunk.endSeconds)}`}
                            </>
                          )}
                          {' · '}
                          {chunk.characterCount} characters
                        </p>
                        <p className="mt-0.5 whitespace-pre-wrap text-text-secondary">
                          {chunk.text.length > 400 ? `${chunk.text.slice(0, 400)}…` : chunk.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-xs leading-relaxed text-text-muted">
        Removing a PDF here only hides it from this list. Deleting a recording permanently removes
        its transcript from the server.
      </p>

      <TranscriptModal doc={transcriptDoc} onClose={() => setTranscriptDoc(null)} />

      <ConfirmationDialog
        open={deleteTarget !== null}
        title="Delete this recording?"
        message={`${deleteTarget?.fileName ?? 'This recording'} and its transcript will be permanently deleted, and it will no longer be used for answers.`}
        confirmLabel="Delete"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void handleDeleteAudio(deleteTarget);
        }}
      />
    </SettingsSection>
  );
};