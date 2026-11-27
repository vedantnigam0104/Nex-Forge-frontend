import { SettingsSection } from './SettingsSection';
import { ROLE_ICONS } from '@/components/chat/ModeSelector';
import { useSettings } from '@/store/settingsStore';
import {
  ASSISTANT_ROLES,
  EXPERIENCE_LEVELS,
  PROGRAMMING_LANGUAGES,
  RESPONSE_STYLES,
} from '@/config/assistant';
import { cn } from '@/lib/utils';

const pillClass = (active: boolean) =>
  cn(
    'rounded-full border px-4 py-1.5 text-xs font-medium transition-colors',
    active
      ? 'border-accent-500/50 bg-accent-500/15 text-accent-300'
      : 'border-border-subtle bg-surface-2 text-text-secondary hover:bg-surface-hover hover:text-text-primary'
  );

export const PersonalizationSettings = () => {
  const settings = useSettings((s) => s.settings);
  const update = useSettings((s) => s.update);

  return (
    <SettingsSection
      title="Personalization"
      description="These preferences are sent to the assistant with every message."
    >
      <div>
        <p className="text-sm font-medium text-text-primary">Default assistant mode</p>
        <p className="mt-0.5 text-xs text-text-muted">Used for new conversations.</p>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ASSISTANT_ROLES.map((r) => {
            const Icon = ROLE_ICONS[r.id];
            const active = settings.defaultRole === r.id;
            return (
              <button
                key={r.id}
                onClick={() => update({ defaultRole: r.id })}
                aria-pressed={active}
                className={cn(
                  'rounded-xl border p-3 text-left transition-all',
                  active
                    ? 'border-accent-500/50 bg-accent-500/10'
                    : 'border-border-subtle bg-surface-2 hover:border-accent-500/30'
                )}
              >
                <p className="flex items-center gap-2 text-sm font-medium text-text-primary">
                  <Icon size={14} className="text-accent-400" />
                  {r.label}
                </p>
                <p className="mt-0.5 text-xs text-text-muted">{r.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-text-primary">Preferred programming language</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {PROGRAMMING_LANGUAGES.map((lang) => (
            <button
              key={lang}
              onClick={() => update({ programmingLanguage: lang })}
              aria-pressed={settings.programmingLanguage === lang}
              className={pillClass(settings.programmingLanguage === lang)}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-text-primary">Experience level</p>
        <p className="mt-0.5 text-xs text-text-muted">
          The assistant adjusts the depth of its explanations.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {EXPERIENCE_LEVELS.map((level) => (
            <button
              key={level}
              onClick={() => update({ experienceLevel: level })}
              aria-pressed={settings.experienceLevel === level}
              className={pillClass(settings.experienceLevel === level)}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-text-primary">Response style</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {RESPONSE_STYLES.map((style) => {
            const active = settings.responseStyle === style.value;
            return (
              <button
                key={style.value}
                onClick={() => update({ responseStyle: style.value })}
                aria-pressed={active}
                className={cn(
                  'rounded-xl border p-3 text-left transition-all',
                  active
                    ? 'border-accent-500/50 bg-accent-500/10'
                    : 'border-border-subtle bg-surface-2 hover:border-accent-500/30'
                )}
              >
                <p className="text-sm font-medium text-text-primary">{style.value}</p>
                <p className="mt-0.5 text-xs text-text-muted">{style.hint}</p>
              </button>
            );
          })}
        </div>
      </div>
    </SettingsSection>
  );
};
