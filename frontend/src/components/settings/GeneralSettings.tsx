import { Monitor, Moon, Sun } from 'lucide-react';
import { SettingsSection, SettingsRow } from './SettingsSection';
import { Switch } from '@/components/ui/Switch';
import { useSettings } from '@/store/settingsStore';
import type { ThemePreference } from '@/types';
import { cn } from '@/lib/utils';
import { toast } from '@/store/toastStore';

const themes: { value: ThemePreference; label: string; icon: React.ReactNode }[] = [
  { value: 'dark', label: 'Dark', icon: <Moon size={14} /> },
  { value: 'light', label: 'Light', icon: <Sun size={14} /> },
  { value: 'system', label: 'System', icon: <Monitor size={14} /> },
];

export const GeneralSettings = () => {
  const settings = useSettings((s) => s.settings);
  const update = useSettings((s) => s.update);

  return (
    <SettingsSection title="General" description="Appearance and chat preferences.">
      <SettingsRow label="Appearance" hint="Dark is optimized for long sessions">
        <div className="flex gap-1 rounded-lg border border-border-subtle bg-surface-2 p-1">
          {themes.map((t) => (
            <button
              key={t.value}
              onClick={() => update({ theme: t.value })}
              aria-pressed={settings.theme === t.value}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                settings.theme === t.value
                  ? 'bg-accent-600 text-white'
                  : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
              )}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </SettingsRow>

      <SettingsRow label="Send with Enter" hint="When off, use Ctrl + Enter to send messages">
        <Switch
          checked={settings.sendMessageOnEnter}
          onChange={(v) => {
            update({ sendMessageOnEnter: v });
            toast.info(v ? 'Enter sends messages' : 'Ctrl + Enter sends messages');
          }}
          label="Send with Enter"
        />
      </SettingsRow>

      <SettingsRow label="Show message timestamps" hint="Display the time under each message">
        <Switch
          checked={settings.showTimestamps}
          onChange={(v) => update({ showTimestamps: v })}
          label="Show message timestamps"
        />
      </SettingsRow>
    </SettingsSection>
  );
};
