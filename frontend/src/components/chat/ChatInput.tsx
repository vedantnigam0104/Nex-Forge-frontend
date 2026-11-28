import { useState, useRef, useEffect } from 'react';
import { Send, Square, Brain, Paperclip, FileText, Loader2, X } from 'lucide-react';
import type { AssistantRole } from '@/types';
import { Tooltip } from '@/components/ui/Tooltip';
import { useSettings } from '@/store/settingsStore';
import { useDocumentStore } from '@/store/documentStore';
import { ModeSelector } from './ModeSelector';
import { cn } from '@/lib/utils';

interface ChatInputProps {
  onSend: (text: string) => void;
  onStop: () => void;
  isGenerating: boolean;
  memoryEnabled: boolean;
  ragEnabled: boolean;
  onToggleRag: () => void;
  onUpload: (file: File) => void;
  isUploading: boolean;
  uploadingName: string | null;
  role: AssistantRole;
  onRoleChange: (role: AssistantRole) => void;
}

export const ChatInput = ({
  onSend,
  onStop,
  isGenerating,
  memoryEnabled,
  ragEnabled,
  onToggleRag,
  onUpload,
  isUploading,
  uploadingName,
  role,
  onRoleChange,
}: ChatInputProps) => {
  const [text, setText] = useState('');
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const documents = useDocumentStore((s) => s.documents);
  const documentCount = documents.length;
  // Files the user removed from this chat bar (they stay in Settings → Documents).
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const visibleDocuments = documents.filter((d) => !dismissedIds.includes(d.documentId));
  const showAttachments = uploadingName !== null || (ragEnabled && visibleDocuments.length > 0);
  const sendOnEnter = useSettings((s) => s.settings.sendMessageOnEnter);

  useEffect(() => {
    const el = textAreaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text]);

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed || isGenerating) return;
    onSend(trimmed);
    setText('');
  };

  const removeFromBar = (documentId: string) => {
    setDismissedIds((prev) => [...prev, documentId]);
    // Nothing left in the bar: stop answering from documents for this chat.
    if (visibleDocuments.length <= 1) onToggleRag();
  };

  const toggleRag = () => {
    // Turning documents back on shows every uploaded PDF in the bar again.
    if (!ragEnabled) setDismissedIds([]);
    onToggleRag();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter') return;
    const wantsSend = sendOnEnter ? !e.shiftKey : e.ctrlKey || e.metaKey;
    if (wantsSend) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="px-4 pb-4">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-2xl border border-border-subtle bg-surface-2 shadow-lg transition-colors focus-within:border-accent-500/40">
          {showAttachments && (
            <div className="flex max-h-24 flex-wrap gap-2 overflow-y-auto px-3 pt-3">
              {uploadingName !== null && (
                <div className="flex max-w-[260px] items-center gap-2 rounded-xl border border-border-subtle bg-surface-3 px-3 py-2">
                  <Loader2 size={16} className="shrink-0 animate-spin text-accent-400" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-text-primary">{uploadingName}</p>
                    <p className="text-[11px] text-text-muted">Processing…</p>
                  </div>
                </div>
              )}
              {ragEnabled &&
                visibleDocuments.map((doc) => (
                  <div
                    key={doc.documentId}
                    className="flex max-w-[260px] items-center gap-2 rounded-xl border border-border-subtle bg-surface-3 px-3 py-2"
                    title={doc.fileName}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-500/15 text-accent-400">
                      <FileText size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-text-primary">{doc.fileName}</p>
                      <p className="text-[11px] text-text-muted">
                        PDF · {doc.pageCount} page{doc.pageCount === 1 ? '' : 's'}
                      </p>
                    </div>
                    <button
                      onClick={() => removeFromBar(doc.documentId)}
                      aria-label={`Remove ${doc.fileName} from this chat`}
                      title="Remove from this chat"
                      className="ml-1 shrink-0 rounded-full p-1 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
            </div>
          )}
          <textarea
            ref={textAreaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a development question..."
            aria-label="Message"
            rows={1}
            className="max-h-[200px] w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-[15px] text-text-primary placeholder-text-muted outline-none"
          />
          <div className="flex flex-wrap items-center gap-1 px-3 pb-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUpload(file);
                e.target.value = '';
              }}
            />
            <Tooltip label="Upload a PDF">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                aria-label="Upload a PDF"
                className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isUploading ? <Loader2 size={15} className="animate-spin" /> : <Paperclip size={15} />}
              </button>
            </Tooltip>
            <ModeSelector role={role} onChange={onRoleChange} compact direction="up" />
            <Tooltip label={memoryEnabled ? 'Conversation memory on' : 'Conversation memory off'}>
              <span
                className={cn(
                  'ml-1 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs',
                  memoryEnabled
                    ? 'border-green-500/25 bg-green-500/10 text-green-400'
                    : 'border-border-subtle bg-surface-3 text-text-muted'
                )}
              >
                <Brain size={12} />
                {memoryEnabled ? 'Memory on' : 'Memory off'}
              </span>
            </Tooltip>
            <Tooltip
              label={
                documentCount === 0
                  ? 'Upload a PDF first, then answer from it'
                  : 'Answer from your uploaded PDFs'
              }
            >
              <button
                onClick={toggleRag}
                aria-pressed={ragEnabled}
                className={cn(
                  'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors',
                  ragEnabled
                    ? 'border-accent-500/30 bg-accent-500/10 text-accent-300'
                    : 'border-border-subtle bg-surface-3 text-text-muted hover:text-text-primary'
                )}
              >
                <FileText size={12} />
                {ragEnabled ? 'Documents on' : 'Documents off'}
              </button>
            </Tooltip>

            <div className="ml-auto flex items-center gap-2">
              {isGenerating ? (
                <Tooltip label="Stop generating">
                  <button
                    onClick={onStop}
                    aria-label="Stop generating"
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-3 text-text-primary transition-colors hover:bg-surface-hover"
                  >
                    <Square size={14} />
                  </button>
                </Tooltip>
              ) : (
                <button
                  onClick={submit}
                  disabled={!text.trim()}
                  aria-label="Send message"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-600 text-white shadow-sm shadow-accent-600/25 transition-all hover:bg-accent-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
        <p className="mt-2 text-center text-[11px] text-text-muted">
          Responses are generated locally by Ollama. Verify important information.
        </p>
      </div>
    </div>
  );
};