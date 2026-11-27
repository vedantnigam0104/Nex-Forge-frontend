import { SettingsSection, SettingsRow } from './SettingsSection';
import { Switch } from '@/components/ui/Switch';
import { useSettings } from '@/store/settingsStore';
import { useConversationStore } from '@/store/conversationStore';
import { Brain, MessageSquare } from 'lucide-react';

export const MemorySettings = () => {
  const memoryEnabled = useSettings((s) => s.settings.memoryEnabled);
  const update = useSettings((s) => s.update);
  const conversations = useConversationStore((s) => s.conversations);
  const withMemory = conversations.filter((c) => c.memoryEnabled).length;

  return (
    <SettingsSection
      title="Memory"
      description="Control whether the assistant remembers earlier messages in a conversation."
    >
      <SettingsRow
        label="Memory for new conversations"
        hint="Can still be changed per conversation in the context panel"
      >
        <Switch
          checked={memoryEnabled}
          onChange={(v) => update({ memoryEnabled: v })}
          label="Memory for new conversations"
        />
      </SettingsRow>

      <div className="rounded-xl border border-border-subtle bg-surface-2 p-4">
        <div className="flex items-start gap-3">
          <Brain size={16} className="mt-0.5 shrink-0 text-accent-400" />
          <div className="text-xs leading-relaxed text-text-secondary">
            <p className="mb-1.5 font-medium text-text-primary">How memory works</p>
            <p>
              With memory on, the backend keeps the last 20 messages of each conversation and
              includes them with every reply. Conversations never share context. If the backend
              restarts, this app sends the conversation history again so the assistant picks up
              where you left off. With memory off, every reply is generated from your latest
              message only.
            </p>
          </div>
        </div>
      </div>

      <SettingsRow
        label="Current status"
        hint={`${withMemory} of ${conversations.length} conversations have memory enabled`}
      >
        <span className="flex items-center gap-2 rounded-full border border-border-subtle bg-surface-2 px-3 py-1.5 text-xs text-text-secondary">
          <MessageSquare size={12} />
          {memoryEnabled ? 'On for new chats' : 'Off for new chats'}
        </span>
      </SettingsRow>
    </SettingsSection>
  );
};
