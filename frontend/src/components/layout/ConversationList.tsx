import type { Conversation } from '@/types';
import { ConversationItem } from './ConversationItem';

interface ConversationListProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onToggleSave: (id: string) => void;
}

const hour = 3_600_000;
const day = 24 * hour;

const groupConversations = (conversations: Conversation[]) => {
  const now = Date.now();
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  const groups: { label: string; items: Conversation[] }[] = [
    { label: 'Today', items: [] },
    { label: 'Yesterday', items: [] },
    { label: 'Previous 7 days', items: [] },
    { label: 'Older', items: [] },
  ];

  for (const c of conversations) {
    if (c.updatedAt >= startOfToday) groups[0].items.push(c);
    else if (c.updatedAt >= startOfToday - day) groups[1].items.push(c);
    else if (c.updatedAt >= startOfToday - 7 * day) groups[2].items.push(c);
    else groups[3].items.push(c);
  }
  void now;
  return groups.filter((g) => g.items.length);
};

export const ConversationList = ({
  conversations,
  activeId,
  onSelect,
  onRename,
  onDelete,
  onToggleSave,
}: ConversationListProps) => {
  const groups = groupConversations(conversations);

  return (
    <div className="flex flex-col gap-4 py-2" role="list" aria-label="Conversation history">
      {groups.map((group) => (
        <div key={group.label}>
          <h3 className="mb-1 px-3 text-[11px] font-medium uppercase tracking-wider text-text-muted">
            {group.label}
          </h3>
          <div className="flex flex-col gap-0.5">
            {group.items.map((c) => (
              <ConversationItem
                key={c.id}
                conversation={c}
                active={c.id === activeId}
                onSelect={() => onSelect(c.id)}
                onRename={(title) => onRename(c.id, title)}
                onDelete={() => onDelete(c.id)}
                onToggleSave={() => onToggleSave(c.id)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
