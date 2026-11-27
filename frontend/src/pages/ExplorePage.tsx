import { useNavigate } from 'react-router-dom';
import { Brain, Cpu, ShieldCheck } from 'lucide-react';
import { ROLE_ICONS } from '@/components/chat/ModeSelector';
import { ASSISTANT_ROLES } from '@/config/assistant';
import { BRANDING } from '@/config/branding';
import type { AssistantRole } from '@/types';

const highlights = [
  {
    icon: Cpu,
    title: 'Runs on your machine',
    description:
      'A Spring Boot backend talks to a local Ollama model through LangChain4j. No cloud AI provider is involved.',
  },
  {
    icon: Brain,
    title: 'Per-chat memory',
    description:
      'Each conversation keeps its own recent history, and you can switch memory off for any chat.',
  },
  {
    icon: ShieldCheck,
    title: 'Private by design',
    description: 'Your conversations are stored in this browser. Nothing is sent anywhere else.',
  },
];

export const ExplorePage = () => {
  const navigate = useNavigate();

  const startChat = (role: AssistantRole) => navigate('/', { state: { role } });

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-bg-primary">
      <header className="flex h-12 shrink-0 items-center border-b border-border-subtle px-4">
        <h1 className="text-sm font-medium text-text-primary">Explore</h1>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-6 py-10">
          <h2 className="text-2xl font-semibold tracking-tight text-text-primary">
            Pick an assistant mode
          </h2>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-text-secondary">
            {BRANDING.productName}
            {BRANDING.productNameSuffix} adapts its instructions to the kind of help you need. You
            can switch mode at any time from the chat input.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {ASSISTANT_ROLES.map((r) => {
              const Icon = ROLE_ICONS[r.id];
              return (
                <button
                  key={r.id}
                  onClick={() => startChat(r.id)}
                  className="rounded-2xl border border-border-subtle bg-surface-2 p-5 text-left transition-colors hover:border-accent-500/40 hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                >
                  <span className="inline-flex rounded-xl border border-accent-500/25 bg-accent-500/10 p-2.5 text-accent-400">
                    <Icon size={18} />
                  </span>
                  <h3 className="mt-3 text-sm font-semibold text-text-primary">{r.label}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">
                    {r.description}
                  </p>
                  <span className="mt-3 inline-block text-xs font-medium text-accent-400">
                    Start a chat
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {highlights.map((h) => (
              <div key={h.title} className="rounded-2xl border border-border-subtle bg-surface-1 p-4">
                <h.icon size={16} className="text-accent-400" />
                <h3 className="mt-2.5 text-sm font-semibold text-text-primary">{h.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-text-secondary">{h.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
