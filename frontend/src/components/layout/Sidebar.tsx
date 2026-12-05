import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MessageSquarePlus,
  Bookmark,
  Compass,
  Settings,
  PanelLeftClose,
  SearchX,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Tooltip } from '@/components/ui/Tooltip';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { ConversationList } from './ConversationList';
import { UserMenu } from '@/components/auth/UserMenu';
import { useConversationStore } from '@/store/conversationStore';
import { useUIStore } from '@/store/uiStore';
import { toast } from '@/store/toastStore';

interface SidebarProps {
  onNewChat: () => void;
}

export const Sidebar = ({ onNewChat }: SidebarProps) => {
  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const conversations = useConversationStore((s) => s.conversations);
  const activeId = useConversationStore((s) => s.activeConversationId);
  const selectConversation = useConversationStore((s) => s.selectConversation);
  const toggleSaved = useConversationStore((s) => s.toggleSaved);
  const renameConversation = useConversationStore((s) => s.renameConversation);
  const deleteConversation = useConversationStore((s) => s.deleteConversation);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const setCommandOpen = useUIStore((s) => s.setCommandOpen);
  const navigate = useNavigate();

  const filtered = query
    ? conversations.filter((c) => c.title.toLowerCase().includes(query.toLowerCase()))
    : conversations;

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-border-subtle bg-surface-1">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <Logo />
        <Tooltip label="Collapse sidebar">
          <button
            onClick={toggleSidebar}
            aria-label="Collapse sidebar"
            className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
          >
            <PanelLeftClose size={16} />
          </button>
        </Tooltip>
      </div>

      <div className="px-3 pb-2">
        <button
          onClick={onNewChat}
          className="flex w-full items-center gap-2 rounded-xl bg-accent-600 px-3.5 py-2.5 text-sm font-medium text-white shadow-sm shadow-accent-600/25 transition-all hover:bg-accent-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <MessageSquarePlus size={16} />
          New chat
          <kbd className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-normal">⌘N</kbd>
        </button>
      </div>

      <div className="relative px-3 pb-2">
        <Search size={14} className="absolute left-6 top-1/2 -translate-y-1/2 text-text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search conversations..."
          aria-label="Search conversations"
          className="w-full rounded-lg border border-border-subtle bg-surface-2 py-2 pl-9 pr-3 text-sm text-text-primary placeholder-text-muted outline-none transition-colors focus:border-accent-500/50"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3">
        <ConversationList
          conversations={filtered}
          activeId={activeId}
          onSelect={(id) => {
          selectConversation(id);
          navigate(`/chat/${id}`);
          }}
          onDelete={(id) => setDeleteTarget(id)}
          onToggleSave={toggleSaved}
          onRename={(id, title) => {
            renameConversation(id, title);
            toast.success('Conversation renamed');
          }}
        />
        {query && !filtered.length && (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <SearchX size={20} className="text-text-muted" />
            <p className="text-xs text-text-muted">No matches for "{query}"</p>
          </div>
        )}
        {!query && !conversations.length && (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <p className="text-xs text-text-muted">No conversations yet</p>
            <p className="text-xs text-text-muted">Start a new chat to see it here</p>
          </div>
        )}
      </div>

      <div className="border-t border-border-subtle p-3">
        <nav className="flex flex-col gap-0.5" aria-label="Main navigation">
          <NavLink to="/saved" icon={<Bookmark size={16} />} label="Saved chats" count={conversations.filter((c) => c.saved).length} />
          <NavLink to="/explore" icon={<Compass size={16} />} label="Explore" />
          <NavLink to="/settings" icon={<Settings size={16} />} label="Settings" />
        </nav>
        <button
          onClick={() => setCommandOpen(true)}
          className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
        >
          <Search size={16} />
          Quick actions
          <kbd className="ml-auto rounded bg-surface-3 px-1.5 py-0.5 text-[10px] text-text-muted">Ctrl K</kbd>
        </button>
        <div className="mt-2 border-t border-border-subtle pt-2">
          <UserMenu variant="sidebar" />
        </div>
      </div>

      <ConfirmationDialog
        open={deleteTarget !== null}
        title="Delete conversation?"
        message={`This will permanently remove "${conversations.find((c) => c.id === deleteTarget)?.title ?? 'conversation'}" and its messages. This cannot be undone.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteConversation(deleteTarget);
            toast.success('Conversation deleted');
          }
        }}
      />
    </aside>
  );
};

const NavLink = ({
  to,
  icon,
  label,
  count,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  count?: number;
}) => (
  <Link
    to={to}
    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
  >
    {icon}
    {label}
    {typeof count === 'number' && count > 0 && (
      <span className="ml-auto rounded-full bg-surface-3 px-2 py-0.5 text-[10px] text-text-muted">{count}</span>
    )}
  </Link>
);