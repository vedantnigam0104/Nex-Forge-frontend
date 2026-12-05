import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { PanelLeftOpen, PanelRightOpen, Network } from 'lucide-react';
import type { AssistantRole, Conversation, UploadedDocument } from '@/types';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { ChatInput } from '@/components/chat/ChatInput';
import { ContextPanel } from '@/components/layout/ContextPanel';
import { Tooltip } from '@/components/ui/Tooltip';
import { UserMenu } from '@/components/auth/UserMenu';
import { useConversationStore } from '@/store/conversationStore';
import { useDocumentStore } from '@/store/documentStore';
import { useChatStore } from '@/store/chatStore';
import { useSettings } from '@/store/settingsStore';
import { useUIStore } from '@/store/uiStore';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useDocumentUpload } from '@/hooks/useDocumentUpload';
import { cn } from '@/lib/utils';

export const ChatPage = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Mode picked before the conversation exists (e.g. from the Explore page).
  const [pendingRole, setPendingRole] = useState<AssistantRole | null>(
    () => (location.state as { role?: AssistantRole } | null)?.role ?? null
  );

  // Document mode picked before the conversation exists.
  const [pendingRag, setPendingRag] = useState(false);
  // PDFs uploaded before the conversation exists.
  const [pendingDocIds, setPendingDocIds] = useState<string[]>([]);
  const { upload, isUploading, uploadingName } = useDocumentUpload();

  const conversations = useConversationStore((s) => s.conversations);
  const selectConversation = useConversationStore((s) => s.selectConversation);
  const updateConversation = useConversationStore((s) => s.updateConversation);
  const createConversation = useConversationStore((s) => s.createConversation);
  const allDocuments = useDocumentStore((s) => s.documents);

  const defaultRole = useSettings((s) => s.settings.defaultRole);
  const defaultMemory = useSettings((s) => s.settings.memoryEnabled);

  const sendMessage = useChatStore((s) => s.sendMessage);
  const regenerate = useChatStore((s) => s.regenerate);
  const retry = useChatStore((s) => s.retry);
  const stop = useChatStore((s) => s.stop);
  const isGenerating = useChatStore((s) => s.activeRequest !== null);

  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const contextPanelOpen = useUIStore((s) => s.contextPanelOpen);
  const toggleContextPanel = useUIStore((s) => s.toggleContextPanel);

  const online = useNetworkStatus();
  const conversation: Conversation | undefined = conversations.find((c) => c.id === conversationId);

  const role = conversation?.role ?? pendingRole ?? defaultRole;
  const memoryEnabled = conversation?.memoryEnabled ?? defaultMemory;
  const ragEnabled = conversation ? conversation.useRag === true : pendingRag;

  // Only the PDFs that belong to this chat.
  const documentIds = conversation ? (conversation.documentIds ?? []) : pendingDocIds;
  const documents = documentIds
    .map((id) => allDocuments.find((d) => d.documentId === id))
    .filter((d): d is UploadedDocument => d !== undefined);

  useEffect(() => {
    selectConversation(conversationId ?? null);
  }, [conversationId, selectConversation]);

  // An unknown id (e.g. a deleted chat) falls back to a fresh chat.
  useEffect(() => {
    if (conversationId && !conversation) navigate('/', { replace: true });
  }, [conversationId, conversation, navigate]);

  const handleSend = async (text: string) => {
    if (conversation) {
      await sendMessage(conversation.id, text);
      return;
    }
    const created = createConversation({
      role,
      useRag: ragEnabled && pendingDocIds.length > 0,
      documentIds: pendingDocIds,
    });
    setPendingDocIds([]);
    setPendingRag(false);
    navigate(`/chat/${created.id}`, { replace: true });
    await sendMessage(created.id, text);
  };

  const handleRoleChange = (next: AssistantRole) => {
    if (conversation) updateConversation(conversation.id, { role: next });
    else setPendingRole(next);
  };

  const setRag = (value: boolean) => {
    if (conversation) updateConversation(conversation.id, { useRag: value });
    else setPendingRag(value);
  };

  // After a successful upload, attach the PDF to this chat and switch document answers on.
  const handleUpload = async (file: File) => {
    const doc = await upload(file);
    if (!doc) return;

    if (conversation) {
      // Read fresh state: the chat may have changed while the upload was running.
      const current = useConversationStore.getState().conversations.find((c) => c.id === conversation.id);
      updateConversation(conversation.id, {
        documentIds: [...(current?.documentIds ?? []), doc.documentId],
        useRag: true,
      });
    } else {
      setPendingDocIds((ids) => [...ids, doc.documentId]);
      setPendingRag(true);
    }
  };

  const handleRemoveDocument = (documentId: string) => {
    const remaining = documentIds.filter((id) => id !== documentId);
    if (conversation) {
      updateConversation(conversation.id, {
        documentIds: remaining,
        useRag: remaining.length > 0 && conversation.useRag === true,
      });
    } else {
      setPendingDocIds(remaining);
      if (remaining.length === 0) setPendingRag(false);
    }
  };

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-bg-primary">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border-subtle px-3">
        {!sidebarOpen && (
          <Tooltip label="Open sidebar" side="bottom">
            <button
              onClick={toggleSidebar}
              aria-label="Open sidebar"
              className="rounded-lg p-2 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
            >
              <PanelLeftOpen size={16} />
            </button>
          </Tooltip>
        )}
        <h1 className="min-w-0 truncate text-sm font-medium text-text-primary">
          {conversation?.title ?? 'New chat'}
        </h1>
        <div className="ml-auto flex items-center gap-2">
          {!online && (
            <span className="flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-400">
              <Network size={11} /> Offline
            </span>
          )}
          <Tooltip label="Toggle context panel" side="bottom">
            <button
              onClick={toggleContextPanel}
              aria-label="Toggle context panel"
              aria-pressed={contextPanelOpen}
              className={cn(
                'rounded-lg p-2 transition-colors hover:bg-surface-hover',
                contextPanelOpen ? 'text-accent-400' : 'text-text-muted hover:text-text-primary'
              )}
            >
              <PanelRightOpen size={16} />
            </button>
          </Tooltip>
          <UserMenu variant="header" />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col">
          <ChatWindow
            conversation={conversation ?? null}
            onSuggestion={handleSend}
            onRegenerate={(assistantId) => conversation && regenerate(conversation.id, assistantId)}
            onRetry={() => conversation && retry(conversation.id)}
          />
          <ChatInput
            onSend={handleSend}
            onStop={stop}
            isGenerating={isGenerating}
            memoryEnabled={memoryEnabled}
            ragEnabled={ragEnabled}
            onToggleRag={() => setRag(!ragEnabled)}
            onUpload={handleUpload}
            isUploading={isUploading}
            uploadingName={uploadingName}
            documents={documents}
            onRemoveDocument={handleRemoveDocument}
            role={role}
            onRoleChange={handleRoleChange}
          />
        </main>

        {contextPanelOpen && (
          <ContextPanel
            conversation={conversation ?? null}
            onClose={toggleContextPanel}
            onUpdate={(patch) => conversation && updateConversation(conversation.id, patch)}
          />
        )}
      </div>
    </div>
  );
};