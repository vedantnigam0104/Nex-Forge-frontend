import type { ReactNode } from 'react';

interface SettingsSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export const SettingsSection = ({ title, description, children }: SettingsSectionProps) => (
  <section className="border-b border-border-subtle pb-8 last:border-0">
    <h2 className="text-base font-semibold text-text-primary">{title}</h2>
    {description && <p className="mt-1 text-sm text-text-secondary">{description}</p>}
    <div className="mt-5 space-y-5">{children}</div>
  </section>
);

export const SettingsRow = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <div className="flex items-center justify-between gap-6">
    <div className="min-w-0">
      <p className="text-sm font-medium text-text-primary">{label}</p>
      {hint && <p className="mt-0.5 text-xs text-text-muted">{hint}</p>}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);
