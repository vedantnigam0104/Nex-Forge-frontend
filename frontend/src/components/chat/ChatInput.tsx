import { useState, useRef, useEffect } from 'react';
import { Send, Square, Brain, Paperclip, FileText, Loader2, X, AudioLines, Mic, Video } from 'lucide-react';
import type { AssistantRole, UploadedDocument } from '@/types';
import { Tooltip } from '@/components/ui/Tooltip';
import { Dropdown } from '@/components/ui/Dropdown';
import { useSettings } from '@/store/settingsStore';
import {
  ACCEPT_BY_KIND,
  UPLOAD_ACCEPT,
  documentSubtitle,
  formatTimestamp,
  isAudioDocument,
  isVideoDocument,
  type UploadKind,
} from '@/lib/audio';
import { isRecordingSupported, useAudioRecorder } from '@/hooks/useAudioRecorder';
import { toast } from '@/store/toastStore';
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
  /** PDFs and recordings attached to the current chat only. */
  documents: UploadedDocument[];
  onRemoveDocument: (documentId: string) => void;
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
  documents,
  onRemoveDocument,
  role,
  onRoleChange,
}: ChatInputProps) => {
  const [text, setText] = useState('');
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const documentCount = documents.length;
  const showAttachments = uploadingName !== null || documentCount > 0;
  const sendOnEnter = useSettings((s) => s.settings.sendMessageOnEnter);

  // Records from the microphone and attaches the result like any other audio file.
  const recorder = useAudioRecorder({
    onFinished: (file) => onUpload(file),
    onError: (message) => toast.error(message),
  });
  const canRecord = isRecordingSupported();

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

  // One hidden file input, opened with a different filter for each menu entry.
  const openPicker = (accept: string) => {
    const input = fileInputRef.current;
    if (!input) return;
    input.accept = accept;
    input.click();
  };

  const pickFile = (kind: UploadKind) => openPicker(ACCEPT_BY_KIND[kind]);

  const toggleRag = () => {
    // Nothing attached to this chat yet: let the user pick a file instead.
    if (documentCount === 0) {
      openPicker(UPLOAD_ACCEPT);
      return;
    }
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
              {documents.map((doc) => (
                <div
                  key={doc.documentId}
                  className={cn(
                    'flex max-w-[260px] items-center gap-2 rounded-xl border border-border-subtle bg-surface-3 px-3 py-2',
                    !ragEnabled && 'opacity-60'
                  )}
                  title={doc.errorMessage ? `${doc.fileName}: ${doc.errorMessage}` : doc.fileName}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                      doc.status === 'FAILED'
                        ? 'bg-red-500/15 text-red-400'
                        : 'bg-accent-500/15 text-accent-400'
                    )}
                  >
                    {doc.status === 'PROCESSING' ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : isVideoDocument(doc) ? (
                      <Video size={16} />
                    ) : isAudioDocument(doc) ? (
                      <AudioLines size={16} />
                    ) : (
                      <FileText size={16} />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-text-primary">{doc.fileName}</p>
                    <p
                      className={cn(
                        'truncate text-[11px]',
                        doc.status === 'FAILED' ? 'text-red-400' : 'text-text-muted'
                      )}
                    >
                      {documentSubtitle(doc)}
                    </p>
                  </div>
                  <button
                    onClick={() => onRemoveDocument(doc.documentId)}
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
              accept={UPLOAD_ACCEPT}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUpload(file);
                e.target.value = '';
              }}
            />
            <Dropdown
              direction="up"
              widthClass="w-64"
              trigger={
                <Tooltip label="Attach a file">
                  <button
                    disabled={isUploading}
                    aria-label="Attach a file"
                    aria-haspopup="menu"
                    className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isUploading ? <Loader2 size={15} className="animate-spin" /> : <Paperclip size={15} />}
                  </button>
                </Tooltip>
              }
            >
              <Dropdown.Item icon={<FileText size={16} />} onClick={() => pickFile('pdf')}>
                <span className="block text-sm">PDF document</span>
                <span className="block text-[11px] text-text-muted">Up to 10 MB</span>
              </Dropdown.Item>
              <Dropdown.Item icon={<AudioLines size={16} />} onClick={() => pickFile('audio')}>
                <span className="block text-sm">Audio file</span>
                <span className="block text-[11px] text-text-muted">mp3, wav, m4a and more, up to 100 MB</span>
              </Dropdown.Item>
              <Dropdown.Item icon={<Video size={16} />} onClick={() => pickFile('video')}>
                <span className="block text-sm">Video file</span>
                <span className="block text-[11px] text-text-muted">mp4, mov, mkv, avi, up to 300 MB</span>
              </Dropdown.Item>
            </Dropdown>
            {canRecord &&
              (recorder.state === 'recording' ? (
                <div className="flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 py-0.5 pl-2.5 pr-0.5 text-xs text-red-400">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" aria-hidden />
                  <span className="tabular-nums" aria-live="off">
                    {formatTimestamp(recorder.seconds)}
                  </span>
                  <Tooltip label="Stop and attach">
                    <button
                      onClick={recorder.stop}
                      aria-label="Stop recording and attach it"
                      className="rounded-full p-1.5 transition-colors hover:bg-red-500/20"
                    >
                      <Square size={11} fill="currentColor" />
                    </button>
                  </Tooltip>
                  <Tooltip label="Discard recording">
                    <button
                      onClick={recorder.cancel}
                      aria-label="Discard recording"
                      className="rounded-full p-1.5 transition-colors hover:bg-red-500/20"
                    >
                      <X size={12} />
                    </button>
                  </Tooltip>
                </div>
              ) : (
                <Tooltip label="Record audio">
                  <button
                    onClick={() => void recorder.start()}
                    disabled={isUploading || recorder.state === 'starting'}
                    aria-label="Record audio"
                    className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {recorder.state === 'starting' ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Mic size={15} />
                    )}
                  </button>
                </Tooltip>
              ))}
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
                  ? 'Attach a PDF, audio or video file to this chat'
                  : ragEnabled
                    ? 'Answering from the files attached to this chat'
                    : 'Turn on answers from the attached files'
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