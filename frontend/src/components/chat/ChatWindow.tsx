import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import type { Conversation } from '@/types';
import { useChatStore } from '@/store/chatStore';
import { TypingIndicator } from '@/components/ui/TypingIndicator';
import { Button } from '@/components/ui/Button';
import { ChatMessage } from './ChatMessage';
import { ChatEmptyState } from './ChatEmptyState';

interface ChatWindowProps {
  conversation: Conversation | null;
  onSuggestion: (prompt: string) => void;
  onRegenerate: (assistantMessageId: string) => void;
  onRetry: () => void;
}

export const ChatWindow = ({ conversation, onSuggestion, onRegenerate, onRetry }: ChatWindowProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRequest = useChatStore((s) => s.activeRequest);
  const error = useChatStore((s) => s.error);

  const messages = conversation?.messages ?? [];
  const waiting = !!conversation && activeRequest?.conversationId === conversation.id;
  const failed = !!conversation && error?.conversationId === conversation.id ? error : null;
  const lastMessage = messages[messages.length - 1];
  const canRetry = !!failed && lastMessage?.role === 'user';

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, waiting, failed, conversation?.id]);

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto" role="log" aria-label="Conversation messages">
      {messages.length === 0 && !waiting ? (
        <ChatEmptyState onSuggestion={onSuggestion} />
      ) : (
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
          {messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <ChatMessage
                message={m}
                onRegenerate={
                  m.role === 'assistant' && !activeRequest ? () => onRegenerate(m.id) : undefined
                }
              />
            </motion.div>
          ))}

          {waiting && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-bl-md border border-border-subtle bg-surface-2 px-4 py-3">
                <TypingIndicator />
              </div>
            </div>
          )}

          {failed && (
            <div className="flex justify-center">
              <div className="flex max-w-lg items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
                <AlertTriangle size={15} className="shrink-0" />
                <span>{failed.message}</span>
                {canRetry && (
                  <Button variant="secondary" onClick={onRetry} className="shrink-0">
                    <RotateCcw size={13} />
                    Retry
                  </Button>
                )}
              </div>
            </div>
          )}
          <div className="h-1" />
        </div>
      )}
    </div>
  );
};
