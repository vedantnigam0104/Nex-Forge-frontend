import { useState, useRef, useEffect } from 'react';
import { Send, Square, Brain } from 'lucide-react';
import type { AssistantRole } from '@/types';
import { Tooltip } from '@/components/ui/Tooltip';
import { useSettings } from '@/store/settingsStore';
import { ModeSelector } from './ModeSelector';
import { cn } from '@/lib/utils';

interface ChatInputProps {
  onSend: (text: string) => void;
  onStop: () => void;
  isGenerating: boolean;
  memoryEnabled: boolean;
  role: AssistantRole;
  onRoleChange: (role: AssistantRole) => void;
}

export const ChatInput = ({
  onSend,
  onStop,
  isGenerating,
  memoryEnabled,
  role,
  onRoleChange,
}: ChatInputProps) => {
  const [text, setText] = useState('');
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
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
          <div className="flex items-center gap-1 px-3 pb-3">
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
