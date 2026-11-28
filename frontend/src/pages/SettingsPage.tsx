import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { GeneralSettings } from '@/components/settings/GeneralSettings';
import { PersonalizationSettings } from '@/components/settings/PersonalizationSettings';
import { MemorySettings } from '@/components/settings/MemorySettings';
import { SystemSettings } from '@/components/settings/SystemSettings';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { useSettings } from '@/store/settingsStore';
import { toast } from '@/store/toastStore';
import { cn } from '@/lib/utils';
import { useLocation } from 'react-router-dom';
import { DocumentsSettings } from '@/components/settings/DocumentsSettings';

const tabs = [
  { id: 'general', label: 'General' },
  { id: 'personalization', label: 'Personalization' },
  { id: 'memory', label: 'Memory' },
  { id: 'system', label: 'System' },
  { id: 'documents', label: 'Documents' },
] as const;

type TabId = (typeof tabs)[number]['id'];

export const SettingsPage = () => {
   const location = useLocation();
  const [tab, setTab] = useState<TabId>(
    () => (location.state as { tab?: TabId } | null)?.tab ?? 'general'
  );
  const [resetOpen, setResetOpen] = useState(false);
  const reset = useSettings((s) => s.reset);

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-bg-primary">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border-subtle px-4">
        <SlidersHorizontal size={15} className="text-text-muted" />
        <h1 className="text-sm font-medium text-text-primary">Settings</h1>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <nav
          className="flex shrink-0 gap-1 overflow-x-auto border-b border-border-subtle p-3 md:w-52 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r"
          aria-label="Settings sections"
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className={cn(
                'shrink-0 rounded-lg px-3.5 py-2 text-left text-sm font-medium transition-colors',
                tab === t.id
                  ? 'bg-surface-3 text-text-primary'
                  : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
              )}
            >
              {t.label}
            </button>
          ))}

          <div className="mt-auto hidden pt-4 md:block">
            <Button variant="ghost" onClick={() => setResetOpen(true)} className="text-xs text-text-muted">
              Reset all settings
            </Button>
          </div>
        </nav>

        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-2xl px-6 py-8">
            {tab === 'general' && <GeneralSettings />}
            {tab === 'personalization' && <PersonalizationSettings />}
            {tab === 'memory' && <MemorySettings />}
            {tab === 'documents' && <DocumentsSettings />}
            {tab === 'system' && <SystemSettings />}

            <div className="pt-6 md:hidden">
              <Button variant="ghost" onClick={() => setResetOpen(true)} className="text-xs text-text-muted">
                Reset all settings
              </Button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmationDialog
        open={resetOpen}
        title="Reset all settings?"
        message="Every preference (appearance, personalization, memory) will return to its default value. Conversations are not affected."
        confirmLabel="Reset"
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          reset();
          toast.success('Settings reset to defaults');
        }}
      />
    </div>
  );
};
