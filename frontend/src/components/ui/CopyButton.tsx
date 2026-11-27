import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { toast } from '@/store/toastStore';
import { Tooltip } from './Tooltip';

interface CopyButtonProps {
  text: string;
  label?: string;
  className?: string;
}

export const CopyButton = ({ text, label = 'Copy', className = '' }: CopyButtonProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      toast.error('Could not copy to clipboard');
      return;
    }
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Tooltip label={copied ? 'Copied' : label}>
      <button
        onClick={handleCopy}
        aria-label={label}
        className={`rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary ${className}`}
      >
        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
      </button>
    </Tooltip>
  );
};
