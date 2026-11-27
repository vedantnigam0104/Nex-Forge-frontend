import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from '@/store/toastStore';
import { splitFences, renderBlock, highlightCode } from '@/lib/markdown';

export const MarkdownRenderer = ({ content }: { content: string }) => {
  const blocks = useMemo(() => splitFences(content), [content]);

  return (
    <div className="text-[15px] text-text-primary">
      {blocks.map((block, i) =>
        block.type === 'text' ? (
          <div key={i} dangerouslySetInnerHTML={{ __html: renderBlock(block.content) }} />
        ) : (
          <CodeBlock key={i} lang={block.lang} code={block.content} />
        )
      )}
    </div>
  );
};

const CodeBlock = ({ lang, code }: { lang: string; code: string }) => {
  const [copied, setCopied] = useState(false);
  const html = useMemo(() => highlightCode(code), [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy code');
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border-subtle bg-bg-primary">
      <div className="flex items-center justify-between border-b border-border-subtle bg-surface-2/50 px-4 py-2">
        <span className="text-xs font-medium tracking-wide text-text-muted uppercase">{lang}</span>
        <button
          onClick={handleCopy}
          aria-label="Copy code"
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
        >
          {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-sm leading-relaxed">
        <code
          className="code-block font-mono"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </pre>
    </div>
  );
};
