import { cloneElement, isValidElement, useState } from 'react';
import type { ReactElement } from 'react';

interface TooltipProps {
  label: string;
  children: ReactElement;
  side?: 'top' | 'bottom' | 'left' | 'right';
}

const sideClasses: Record<string, string> = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-1.5',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-1.5',
  left: 'right-full top-1/2 -translate-y-1/2 mr-1.5',
  right: 'left-full top-1/2 -translate-y-1/2 ml-1.5',
};

export const Tooltip = ({ label, children, side = 'top' }: TooltipProps) => {
  const [show, setShow] = useState(false);
  if (!isValidElement(children)) return <>{children}</>;
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)}
      onBlur={() => setShow(false)}
    >
      {cloneElement(children as ReactElement<Record<string, unknown>>, {
        // rely on parent span for positioning context
      })}
      {show && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-md border border-border-subtle bg-surface-3 px-2 py-1 text-xs text-text-primary shadow-lg ${sideClasses[side]}`}
        >
          {label}
        </span>
      )}
      {show && <span className="sr-only">{label}</span>}
    </span>
  );
};
