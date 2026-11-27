import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Plus, Search, Settings, Compass, CornerDownLeft } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { useConversationStore } from '@/store/conversationStore';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { cn } from '@/lib/utils';

interface Action {
  id: string;
  label: string;
  icon: React.ReactNode;
  keywords: string;
  perform: () => void;
}

export const CommandPalette = () => {
  const open = useUIStore((s) => s.commandOpen);
  const setOpen = useUIStore((s) => s.setCommandOpen);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const conversations = useConversationStore((s) => s.conversations);
  const selectConversation = useConversationStore((s) => s.selectConversation);

  useEscapeKey(open, () => setOpen(false));

  useEffect(() => {
    if (open) {
      setQuery('');
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const actions: Action[] = useMemo(
    () => [
      {
        id: 'new-chat',
        label: 'New chat',
        icon: <Plus size={15} />,
        keywords: 'create new conversation start',
        perform: () => {
          setOpen(false);
          navigate('/');
        },
      },
      {
        id: 'settings',
        label: 'Open Settings',
        icon: <Settings size={15} />,
        keywords: 'preferences configuration',
        perform: () => {
          setOpen(false);
          navigate('/settings');
        },
      },
      {
        id: 'explore',
        label: 'Explore assistant modes',
        icon: <Compass size={15} />,
        keywords: 'modes assistant tutor reviewer debugging',
        perform: () => {
          setOpen(false);
          navigate('/explore');
        },
      },
      ...conversations.slice(0, 8).map((c) => ({
        id: c.id,
        label: c.title,
        icon: <MessageSquare size={15} />,
        keywords: `conversation chat ${c.title}`,
        perform: () => {
          selectConversation(c.id);
          setOpen(false);
          navigate(`/chat/${c.id}`);
        },
      })),
    ],
    [conversations, navigate, selectConversation, setOpen]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter((a) => `${a.label} ${a.keywords}`.toLowerCase().includes(q));
  }, [actions, query]);

  useEffect(() => setCursor(0), [query]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-start justify-center pt-[15vh]">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-border-subtle bg-surface-2 shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-border-subtle px-4">
          <Search size={16} className="shrink-0 text-text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, filtered.length - 1));
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((c) => Math.max(c - 1, 0));
              }
              if (e.key === 'Enter' && filtered[cursor]) {
                filtered[cursor].perform();
              }
            }}
            placeholder="Search conversations and actions..."
            aria-label="Search commands"
            className="w-full bg-transparent py-3.5 text-sm text-text-primary placeholder-text-muted outline-none"
          />
          <kbd className="shrink-0 rounded bg-surface-3 px-1.5 py-0.5 text-[10px] text-text-muted">Esc</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-1.5">
          {filtered.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-text-muted">No results found</p>
          )}
          {filtered.map((a, i) => (
            <button
              key={a.id}
              onClick={a.perform}
              onMouseEnter={() => setCursor(i)}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                i === cursor ? 'bg-surface-hover text-text-primary' : 'text-text-secondary'
              )}
            >
              <span className="shrink-0 text-text-muted">{a.icon}</span>
              <span className="flex-1 truncate">{a.label}</span>
              {i === cursor && <CornerDownLeft size={13} className="shrink-0 text-text-muted" />}
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
};
