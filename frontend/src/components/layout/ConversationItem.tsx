import { MoreHorizontal, Pencil, Trash2, Star, StarOff } from 'lucide-react';
import { useState } from 'react';
import type { Conversation } from '@/types';
import { Dropdown } from '@/components/ui/Dropdown';

interface ConversationItemProps {
  conversation: Conversation;
  active: boolean;
  onSelect: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
  onToggleSave: () => void;
}

export const ConversationItem = ({
  conversation,
  active,
  onSelect,
  onRename,
  onDelete,
  onToggleSave,
}: ConversationItemProps) => {
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(conversation.title);

  const commitRename = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== conversation.title) onRename(trimmed);
    setRenaming(false);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => e.key === 'Enter' && onSelect()}
      className={`group relative flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
        active
          ? 'bg-surface-3 text-text-primary'
          : 'text-text-secondary hover:bg-surface-hover'
      }`}
    >
      {renaming ? (
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitRename();
            if (e.key === 'Escape') setRenaming(false);
          }}
          onClick={(e) => e.stopPropagation()}
          className="w-full rounded border border-accent-500/50 bg-bg-primary px-1.5 py-0.5 text-sm text-text-primary outline-none"
        />
      ) : (
        <>
          {conversation.saved && (
            <Star size={12} className="shrink-0 fill-amber-400 text-amber-400" />
          )}
          <span className="truncate">{conversation.title}</span>
        </>
      )}

      <div
        className={`ml-auto flex shrink-0 items-center ${renaming ? 'hidden' : 'opacity-0 group-hover:opacity-100'} transition-opacity`}
        onClick={(e) => e.stopPropagation()}
      >
        <Dropdown
          align="right"
          widthClass="w-44"
          trigger={
            <button
              aria-label="Conversation options"
              className="rounded-md p-1 text-text-muted hover:bg-surface-hover hover:text-text-primary"
            >
              <MoreHorizontal size={14} />
            </button>
          }
        >
          <Dropdown.Item icon={<Pencil size={13} />} onClick={() => { setRenaming(true); setDraft(conversation.title); }}>
            Rename
          </Dropdown.Item>
          <Dropdown.Item
            icon={conversation.saved ? <StarOff size={13} /> : <Star size={13} />}
            onClick={onToggleSave}
          >
            {conversation.saved ? 'Unsave' : 'Save'}
          </Dropdown.Item>
          <Dropdown.Separator />
          <Dropdown.Item icon={<Trash2 size={13} />} danger onClick={onDelete}>
            Delete
          </Dropdown.Item>
        </Dropdown>
      </div>
    </div>
  );
};
