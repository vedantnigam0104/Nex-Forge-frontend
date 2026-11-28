import { useRef, useState } from 'react';
import { ChevronDown, FileText, Loader2, Trash2, Upload } from 'lucide-react';
import { SettingsSection } from './SettingsSection';
import { Button } from '@/components/ui/Button';
import { useDocumentUpload } from '@/hooks/useDocumentUpload';
import { getDocumentChunks, type ChunksResponse } from '@/services/documentApi';
import { useDocumentStore } from '@/store/documentStore';
import { toast } from '@/store/toastStore';

type ChunkView =
  | { documentId: string; status: 'loading' }
  | { documentId: string; status: 'error'; message: string }
  | { documentId: string; status: 'ready'; data: ChunksResponse };

export const DocumentsSettings = () => {
  const documents = useDocumentStore((s) => s.documents);
  const removeDocument = useDocumentStore((s) => s.removeDocument);
  const { upload, isUploading } = useDocumentUpload();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<ChunkView | null>(null);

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
    toast.info('Removed from this list. The backend keeps the PDF until it restarts.');
  };

  return (
    <SettingsSection
      title="Documents"
      description="Upload PDFs and turn on “Documents” in a chat to get answers from them. Every conversation searches the same set of PDFs."
    >
      <div className="rounded-xl border border-dashed border-border-subtle bg-surface-2 p-5 text-center">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
            e.target.value = '';
          }}
        />
        <Button onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
          {isUploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
          {isUploading ? 'Processing PDF…' : 'Upload a PDF'}
        </Button>
        <p className="mt-3 text-xs leading-relaxed text-text-muted">
          PDF files up to 10 MB. Scanned PDFs without selectable text are not supported yet.
          Processing can take a while because every page is embedded by the local model.
        </p>
      </div>

      {documents.length === 0 ? (
        <p className="text-center text-sm text-text-muted">No documents uploaded yet.</p>
      ) : (
        <ul className="space-y-3">
          {documents.map((doc) => {
            const open = view?.documentId === doc.documentId ? view : null;
            return (
              <li
                key={doc.documentId}
                className="rounded-xl border border-border-subtle bg-surface-2 p-4"
              >
                <div className="flex items-start gap-3">
                  <FileText size={18} className="mt-0.5 shrink-0 text-accent-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-text-primary">{doc.fileName}</p>
                    <p className="mt-0.5 text-xs text-text-muted">
                      {doc.pageCount} page{doc.pageCount === 1 ? '' : 's'} ·{' '}
                      {doc.characterCount.toLocaleString()} characters · uploaded{' '}
                      {new Date(doc.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button variant="ghost" onClick={() => void toggleChunks(doc.documentId)}>
                      <ChevronDown
                        size={14}
                        className={open ? 'rotate-180 transition-transform' : 'transition-transform'}
                      />
                      Chunks
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => handleRemove(doc.documentId)}
                      aria-label={`Remove ${doc.fileName} from the list`}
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
                          #{chunk.chunkIndex + 1} · {chunk.characterCount} characters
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
        The backend keeps uploaded PDFs in memory, so they disappear when it restarts. If a
        document stops being used, upload it again.
      </p>
    </SettingsSection>
  );
};