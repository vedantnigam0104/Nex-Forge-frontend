import { useEffect, useRef, useState } from 'react';
import { Copy, Download, Loader2, Search } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import {
  buildTranscriptSections,
  formatTimestamp,
  transcriptToText,
  type TranscriptSection,
} from '@/lib/audio';
import { getDocumentChunks } from '@/services/documentApi';
import { toast } from '@/store/toastStore';
import type { UploadedDocument } from '@/types';

type View =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; sections: TranscriptSection[] };

interface TranscriptModalProps {
  /** The recording to show. The dialog is open while this is set. */
  doc: UploadedDocument | null;
  onClose: () => void;
}

export const TranscriptModal = ({ doc, onClose }: TranscriptModalProps) => {
  const [view, setView] = useState<View>({ status: 'loading' });
  const [query, setQuery] = useState('');

  // Keep the last recording on screen while the dialog fades out.
  const lastDoc = useRef<UploadedDocument | null>(null);
  useEffect(() => {
    if (doc) lastDoc.current = doc;
  }, [doc]);
  const shown = doc ?? lastDoc.current;

  const documentId = doc?.documentId;

  useEffect(() => {
    if (!documentId) return;

    let cancelled = false;
    setView({ status: 'loading' });
    setQuery('');

    getDocumentChunks(documentId)
      .then((res) => {
        if (!cancelled) setView({ status: 'ready', sections: buildTranscriptSections(res.chunks) });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setView({
            status: 'error',
            message: err instanceof Error ? err.message : 'Could not load the transcript.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [documentId]);

  const sections = view.status === 'ready' ? view.sections : [];
  const needle = query.trim().toLowerCase();
  const visible = needle ? sections.filter((s) => s.text.toLowerCase().includes(needle)) : sections;

  const fullText = () => transcriptToText(shown?.fileName ?? 'recording', sections);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullText());
      toast.success('Transcript copied');
    } catch {
      toast.error('Could not copy. Your browser blocked clipboard access.');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([fullText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const baseName = (shown?.fileName ?? 'transcript').replace(/\.[^.]+$/, '');
    link.href = url;
    link.download = `${baseName}-transcript.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal open={doc !== null} onClose={onClose} labelledBy="transcript-title" wide>
      <div className="flex max-h-[80vh] flex-col p-6">
        <div className="pr-8">
          <h3 id="transcript-title" className="truncate text-base font-semibold text-text-primary">
            {shown?.fileName ?? 'Transcript'}
          </h3>
          <p className="mt-0.5 text-xs text-text-muted">
            Transcript
            {shown?.durationSeconds != null && ` · ${formatTimestamp(shown.durationSeconds)}`}
            {' · automatic, so names and technical terms may be misspelled'}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[12rem] flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the transcript"
              aria-label="Search the transcript"
              disabled={view.status !== 'ready'}
              className="w-full rounded-xl border border-border-subtle bg-surface-1 py-2 pl-9 pr-3 text-sm text-text-primary placeholder-text-muted outline-none transition-colors focus:border-accent-500/60 focus:ring-2 focus:ring-accent-500/20 disabled:opacity-60"
            />
          </div>
          <Button variant="secondary" onClick={() => void handleCopy()} disabled={view.status !== 'ready'}>
            <Copy size={14} />
            Copy
          </Button>
          <Button variant="secondary" onClick={handleDownload} disabled={view.status !== 'ready'}>
            <Download size={14} />
            Download
          </Button>
        </div>

        <div className="mt-4 min-h-[8rem] flex-1 overflow-y-auto rounded-xl border border-border-subtle bg-surface-1 p-4">
          {view.status === 'loading' && (
            <p className="flex items-center gap-2 text-sm text-text-muted">
              <Loader2 size={14} className="animate-spin" /> Loading transcript…
            </p>
          )}

          {view.status === 'error' && <p className="text-sm text-amber-300/90">{view.message}</p>}

          {view.status === 'ready' && visible.length === 0 && (
            <p className="text-sm text-text-muted">
              {needle ? 'Nothing matches your search.' : 'This transcript is empty.'}
            </p>
          )}

          {view.status === 'ready' && visible.length > 0 && (
            <div className="space-y-4">
              {visible.map((section, index) => (
                <div key={index} className="flex gap-3">
                  <span className="mt-0.5 h-fit shrink-0 rounded-md border border-accent-500/25 bg-accent-500/10 px-1.5 py-0.5 font-mono text-[11px] text-accent-400">
                    {section.start != null ? formatTimestamp(section.start) : '--:--'}
                  </span>
                  <p className="text-sm leading-relaxed text-text-secondary">{section.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {view.status === 'ready' && needle && (
          <p className="mt-2 text-xs text-text-muted">
            {visible.length} of {sections.length} sections match
          </p>
        )}
      </div>
    </Modal>
  );
};