import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-accent-600 text-white hover:bg-accent-500 focus-visible:ring-accent-500 shadow-sm shadow-accent-600/20',
  secondary:
    'bg-surface-3 text-text-primary border border-border-subtle hover:bg-surface-hover focus-visible:ring-accent-500',
  ghost:
    'text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:ring-accent-500',
  danger: 'bg-red-600 text-white hover:bg-red-500 focus-visible:ring-red-500',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

export const Button = ({ variant = 'primary', className = '', children, ...rest }: ButtonProps) => (
  <button
    className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${className}`}
    {...rest}
  >
    {children}
  </button>
);
