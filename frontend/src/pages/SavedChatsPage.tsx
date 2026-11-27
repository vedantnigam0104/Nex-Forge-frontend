import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, MessageSquare, SearchX } from 'lucide-react';
import { useConversationStore } from '@/store/conversationStore';

export const SavedChatsPage = () => {
  const navigate = useNavigate();
  const conversations = useConversationStore((s) => s.conversations);
  const selectConversation = useConversationStore((s) => s.selectConversation);
  const [query, setQuery] = useState('');

  const saved = useMemo(
    () =>
      conversations
        .filter((c) => c.saved)
        .filter((c) => c.title.toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [conversations, query]
  );

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-bg-primary">
      <header className="flex h-12 shrink-0 items-center border-b border-border-subtle px-4">
        <h1 className="text-sm font-medium text-text-primary">Saved chats</h1>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl px-6 py-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-400">
              <Bookmark size={17} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-text-primary">Bookmarked conversations</h2>
              <p className="text-xs text-text-muted">
                Conversations you've starred for quick access.
              </p>
            </div>
          </div>

          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved chats..."
            aria-label="Search saved chats"
            className="mt-6 w-full rounded-xl border border-border-subtle bg-surface-2 px-4 py-2.5 text-sm text-text-primary placeholder-text-muted outline-none transition-colors focus:border-accent-500/50"
          />

          {saved.length === 0 ? (
            <div className="mt-16 flex flex-col items-center gap-3 text-center">
              {query ? (
                <>
                  <SearchX size={24} className="text-text-muted" />
                  <p className="text-sm text-text-muted">No saved chats match "{query}"</p>
                </>
              ) : (
                <>
                  <Bookmark size={24} className="text-text-muted" />
                  <div>
                    <p className="text-sm font-medium text-text-primary">Nothing saved yet</p>
                    <p className="mt-1 max-w-xs text-xs leading-relaxed text-text-muted">
                      Star a conversation from the sidebar to pin it here for later.
                    </p>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="mt-6 flex flex-col gap-2">
              {saved.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    selectConversation(c.id);
                    navigate(`/chat/${c.id}`);
                  }}
                  className="group flex items-center gap-3 rounded-xl border border-border-subtle bg-surface-2 p-4 text-left transition-all hover:border-accent-500/40 hover:bg-surface-3"
                >
                  <MessageSquare size={16} className="shrink-0 text-text-muted" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-text-primary">{c.title}</p>
                    <p className="mt-0.5 text-xs text-text-muted">
                      {c.messages.length} messages ·{' '}
                      {new Date(c.updatedAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
