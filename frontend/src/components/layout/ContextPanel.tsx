import { Brain, Cpu, FileText, Info, SlidersHorizontal, Sparkles, X, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Conversation } from '@/types';
import { Tooltip } from '@/components/ui/Tooltip';
import { Switch } from '@/components/ui/Switch';
import { ModeSelector } from '@/components/chat/ModeSelector';
import { getRole } from '@/config/assistant';
import { useHealthCheck } from '@/hooks/useHealthCheck';
import { useSettings } from '@/store/settingsStore';
import { useDocumentStore } from '@/store/documentStore';
import { cn } from '@/lib/utils';

interface ContextPanelProps {
  conversation: Conversation | null;
  onClose: () => void;
  onUpdate: (patch: Partial<Conversation>) => void;
}

const SectionTitle = ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) => (
  <h3 className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-text-muted">
    {icon} {children}
  </h3>
);

export const ContextPanel = ({ conversation, onClose, onUpdate }: ContextPanelProps) => {
  const navigate = useNavigate();
  const { health } = useHealthCheck();
  const documentCount = useDocumentStore((s) => s.documents.length);
  const { programmingLanguage, experienceLevel, responseStyle } = useSettings((s) => s.settings);

  const messageCount = conversation?.messages.length ?? 0;
  const charCount = conversation?.messages.reduce((n, m) => n + m.content.length, 0) ?? 0;
  const approxTokens = Math.ceil(charCount / 4);

  const modelReady = health.ollama === 'online' && health.modelAvailable !== false;
  const modelStatus =
    health.ollama === 'checking'
      ? { icon: AlertCircle, cls: 'text-text-muted', label: 'Checking…' }
      : modelReady
        ? { icon: CheckCircle2, cls: 'text-green-400', label: 'Ready' }
        : health.ollama === 'online'
          ? { icon: AlertCircle, cls: 'text-amber-400', label: 'Model not pulled' }
          : { icon: XCircle, cls: 'text-text-muted', label: 'Ollama not reachable' };
  const StatusIcon = modelStatus.icon;

  return (
    <aside
      className="flex h-full w-72 shrink-0 flex-col border-l border-border-subtle bg-surface-1"
      aria-label="Conversation context panel"
    >
      <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
        <h2 className="text-sm font-semibold text-text-primary">Context</h2>
        <Tooltip label="Close panel" side="left">
          <button
            onClick={onClose}
            aria-label="Close context panel"
            className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
          >
            <X size={15} />
          </button>
        </Tooltip>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        <section>
          <SectionTitle icon={<Sparkles size={12} />}>Assistant mode</SectionTitle>
          {conversation ? (
            <>
              <ModeSelector role={conversation.role} onChange={(role) => onUpdate({ role })} />
              <p className="mt-1.5 px-1 text-[11px] leading-relaxed text-text-muted">
                {getRole(conversation.role).description}
              </p>
            </>
          ) : (
            <p className="text-xs text-text-muted">Start a conversation to pick a mode.</p>
          )}
        </section>

        <section>
          <SectionTitle icon={<Cpu size={12} />}>Model</SectionTitle>
          <div className="space-y-1.5 rounded-lg border border-border-subtle bg-surface-2 p-3">
            <p className="truncate text-sm text-text-primary">{health.model ?? 'Unknown'}</p>
            <span className={cn('flex items-center gap-1.5 text-xs', modelStatus.cls)}>
              <StatusIcon size={12} />
              {modelStatus.label}
            </span>
            <p className="text-[11px] leading-relaxed text-text-muted">
              The model is configured on the backend (ollama.model-name).
            </p>
          </div>
        </section>

        <section>
          <SectionTitle icon={<Brain size={12} />}>Memory</SectionTitle>
          <div className="rounded-lg border border-border-subtle bg-surface-2 p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-primary">Conversation memory</span>
              <Switch
                checked={conversation?.memoryEnabled ?? false}
                onChange={(v) => conversation && onUpdate({ memoryEnabled: v })}
                disabled={!conversation}
                label="Conversation memory"
              />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-text-muted">
              When on, the assistant remembers the recent messages of this conversation. When off,
              every reply is generated from your latest message only.
            </p>
          </div>
        </section>
                <section>
          <SectionTitle icon={<FileText size={12} />}>Documents</SectionTitle>
          <div className="rounded-lg border border-border-subtle bg-surface-2 p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-primary">Answer from PDFs</span>
              <Switch
                checked={conversation?.useRag === true}
                onChange={(v) => conversation && onUpdate({ useRag: v })}
                disabled={!conversation}
                label="Answer from uploaded PDFs"
              />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-text-muted">
              {documentCount === 0
                ? 'No PDFs uploaded yet. Use the paperclip in the chat box to add one.'
                : `${documentCount} PDF${documentCount === 1 ? '' : 's'} uploaded. Replies search all of them.`}
            </p>
            <button
              onClick={() => navigate('/settings', { state: { tab: 'documents' } })}
              className="mt-2 text-xs font-medium text-accent-400 hover:text-accent-300"
            >
              Manage documents
            </button>
          </div>
        </section>

        <section>
          <SectionTitle icon={<Info size={12} />}>Details</SectionTitle>
          <dl className="space-y-2 rounded-lg border border-border-subtle bg-surface-2 p-3 text-xs">
            <div className="flex justify-between">
              <dt className="text-text-muted">Messages</dt>
              <dd className="text-text-primary">{messageCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-muted">Est. context used</dt>
              <dd className="text-text-primary">~{approxTokens.toLocaleString()} tokens</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-muted">Created</dt>
              <dd className="text-text-primary">
                {conversation ? new Date(conversation.createdAt).toLocaleDateString() : '—'}
              </dd>
            </div>
          </dl>
        </section>

        <section>
          <SectionTitle icon={<SlidersHorizontal size={12} />}>Preferences</SectionTitle>
          <div className="rounded-lg border border-border-subtle bg-surface-2 p-3">
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-text-muted">Language</dt>
                <dd className="text-text-primary">{programmingLanguage}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-muted">Experience</dt>
                <dd className="text-text-primary">{experienceLevel}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-muted">Style</dt>
                <dd className="text-text-primary">{responseStyle}</dd>
              </div>
            </dl>
            <button
              onClick={() => navigate('/settings')}
              className="mt-3 text-xs font-medium text-accent-400 hover:text-accent-300"
            >
              Change in Settings
            </button>
          </div>
        </section>
      </div>
    </aside>
  );
};
