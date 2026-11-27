import { Bug, Check, ChevronDown, Code2, FileSearch, GraduationCap, type LucideIcon } from 'lucide-react';
import { Dropdown, useDropdownClose } from '@/components/ui/Dropdown';
import { ASSISTANT_ROLES, getRole } from '@/config/assistant';
import type { AssistantRole } from '@/types';
import { cn } from '@/lib/utils';

export const ROLE_ICONS: Record<AssistantRole, LucideIcon> = {
  'general-developer': Code2,
  'java-tutor': GraduationCap,
  'code-reviewer': FileSearch,
  'debugging-assistant': Bug,
};

interface ModeSelectorProps {
  role: AssistantRole;
  onChange: (role: AssistantRole) => void;
  compact?: boolean;
  disabled?: boolean;
  direction?: 'down' | 'up';
}

const RoleOptionButton = ({
  id,
  selected,
  onSelect,
}: {
  id: AssistantRole;
  selected: boolean;
  onSelect: (role: AssistantRole) => void;
}) => {
  const close = useDropdownClose();
  const option = getRole(id);
  const Icon = ROLE_ICONS[id];

  return (
    <button
      role="menuitemradio"
      aria-checked={selected}
      onClick={() => {
        onSelect(id);
        close();
      }}
      className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-surface-hover"
    >
      <Icon size={15} className="mt-0.5 shrink-0 text-accent-400" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-text-primary">{option.label}</p>
        <p className="mt-0.5 text-xs leading-snug text-text-muted">{option.description}</p>
      </div>
      {selected && <Check size={15} className="mt-0.5 shrink-0 text-accent-400" />}
    </button>
  );
};

export const ModeSelector = ({ role, onChange, compact, disabled, direction }: ModeSelectorProps) => {
  const active = getRole(role);
  const ActiveIcon = ROLE_ICONS[role];

  return (
    <Dropdown
      align="left"
      direction={direction}
      widthClass="w-80"
      trigger={
        <button
          aria-label="Select assistant mode"
          disabled={disabled}
          className={cn(
            'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary',
            disabled && 'pointer-events-none opacity-50'
          )}
        >
          <ActiveIcon size={15} className="text-accent-400" />
          <span className={cn('font-medium', compact && 'hidden sm:inline')}>{active.label}</span>
          <ChevronDown size={13} className="text-text-muted" />
        </button>
      }
    >
      <div className="px-3 py-2">
        <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
          Assistant mode
        </p>
      </div>
      {ASSISTANT_ROLES.map((r) => (
        <RoleOptionButton key={r.id} id={r.id} selected={r.id === role} onSelect={onChange} />
      ))}
    </Dropdown>
  );
};
