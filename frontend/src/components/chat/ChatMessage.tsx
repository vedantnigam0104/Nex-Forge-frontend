import { RefreshCw } from 'lucide-react';
import type { ChatMessage as ChatMessageType } from '@/types';
import { MarkdownRenderer } from './MarkdownRenderer';
import { CopyButton } from '@/components/ui/CopyButton';
import { Tooltip } from '@/components/ui/Tooltip';
import { useSettings } from '@/store/settingsStore';
import { cn } from '@/lib/utils';

interface ChatMessageProps {
  message: ChatMessageType;
  onRegenerate?: () => void;
}

const formatTime = (ts: number) =>
  new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const ChatMessage = ({ message, onRegenerate }: ChatMessageProps) => {
  const showTimestamps = useSettings((s) => s.settings.showTimestamps);
  const isUser = message.role === 'user';

  return (
    <div className={cn('group flex w-full', isUser ? 'justify-end' : 'justify-start')}>
      <div className={cn('flex max-w-[85%] flex-col gap-1 sm:max-w-[75%]', isUser ? 'items-end' : 'items-start')}>
        {isUser ? (
          <div className="rounded-2xl rounded-br-md bg-accent-600 px-4 py-2.5 text-[15px] leading-relaxed text-white shadow-sm">
            <p className="whitespace-pre-wrap">{message.content}</p>
          </div>
        ) : (
          <div className="w-full rounded-2xl rounded-bl-md border border-border-subtle bg-surface-2 px-4 py-3">
            <MarkdownRenderer content={message.content} />
          </div>
        )}

        <div className={cn('flex items-center gap-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100', isUser && 'flex-row-reverse')}>
          {showTimestamps && (
            <span className="px-1.5 text-[11px] text-text-muted">{formatTime(message.timestamp)}</span>
          )}
          <CopyButton text={message.content} label="Copy message" />
          {!isUser && onRegenerate && (
            <Tooltip label="Regenerate response">
              <button
                onClick={onRegenerate}
                aria-label="Regenerate response"
                className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
              >
                <RefreshCw size={14} />
              </button>
            </Tooltip>
          )}
        </div>
      </div>
    </div>
  );
};
