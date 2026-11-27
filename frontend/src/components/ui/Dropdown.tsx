import { createContext, useContext, useRef, useState, useEffect, type ReactNode } from 'react';
import { useEscapeKey } from '@/hooks/useEscapeKey';

const DropdownCloseContext = createContext<() => void>(() => undefined);

/** Lets custom menu content close the dropdown it lives in. */
export const useDropdownClose = () => useContext(DropdownCloseContext);

interface DropdownProps {
  trigger: ReactNode;
  children: ReactNode;
  align?: 'left' | 'right';
  direction?: 'down' | 'up';
  widthClass?: string;
}

export const Dropdown = ({
  trigger,
  children,
  align = 'left',
  direction = 'down',
  widthClass = 'w-56',
}: DropdownProps) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEscapeKey(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open && (
        <div
          role="menu"
          className={`absolute z-50 ${
            direction === 'up' ? 'bottom-full mb-2' : 'mt-2'
          } ${widthClass} max-h-[min(24rem,60vh)] max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-xl border border-border-subtle bg-surface-2 p-1 shadow-2xl ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <DropdownCloseContext.Provider value={() => setOpen(false)}>
            {children}
          </DropdownCloseContext.Provider>
        </div>
      )}
    </div>
  );
};

interface DropdownItemProps {
  onClick?: () => void;
  icon?: ReactNode;
  children: ReactNode;
  danger?: boolean;
}

const DropdownItem = ({ onClick, icon, children, danger }: DropdownItemProps) => {
  const close = useDropdownClose();
  return (
    <button
      role="menuitem"
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
        close();
      }}
      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
        danger
          ? 'text-red-400 hover:bg-red-500/10'
          : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
      }`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="truncate">{children}</span>
    </button>
  );
};

Dropdown.Item = DropdownItem;

Dropdown.Separator = () => <div className="my-1 h-px bg-border-subtle" />;
