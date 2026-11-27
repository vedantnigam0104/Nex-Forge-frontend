import { GraduationCap, Code2, Bug, FileSearch } from 'lucide-react';
import { SUGGESTION_CARDS } from '@/config/assistant';
import { BRANDING } from '@/config/branding';

const icons: Record<string, React.ReactNode> = {
  GraduationCap: <GraduationCap size={18} />,
  Code2: <Code2 size={18} />,
  Bug: <Bug size={18} />,
  FileSearch: <FileSearch size={18} />,
};

interface ChatEmptyStateProps {
  onSuggestion: (prompt: string) => void;
}

export const ChatEmptyState = ({ onSuggestion }: ChatEmptyStateProps) => (
  <div className="flex flex-col items-center justify-center px-4 py-16">
    <h1 className="text-center text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
      What can I help you build today?
    </h1>
    <p className="mt-2 max-w-md text-center text-sm text-text-secondary">{BRANDING.tagline}</p>

    <div className="mt-10 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
      {SUGGESTION_CARDS.map((card) => (
        <button
          key={card.title}
          onClick={() => onSuggestion(card.prompt)}
          className="group flex flex-col gap-2 rounded-2xl border border-border-subtle bg-surface-2 p-4 text-left transition-all duration-200 hover:border-accent-500/40 hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <span className="text-accent-400 transition-transform duration-200 group-hover:scale-110">
            {icons[card.icon]}
          </span>
          <span className="text-sm font-medium text-text-primary">{card.title}</span>
        </button>
      ))}
    </div>
  </div>
);
