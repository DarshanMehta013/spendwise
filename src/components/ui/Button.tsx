import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--sw-primary)] text-[var(--sw-primary-ink)] hover:bg-[var(--sw-primary-hover)]',
  secondary:
    'bg-[var(--sw-secondary)] text-[var(--sw-secondary-ink)] hover:bg-[var(--sw-secondary-hover)]',
  outline:
    'border border-[var(--sw-border)] bg-transparent text-[var(--sw-text-primary)] hover:border-[var(--sw-border-strong)] hover:bg-[var(--sw-surface-muted)]',
  ghost:
    'bg-transparent text-[var(--sw-text-secondary)] hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text-primary)]',
  danger:
    'bg-[var(--sw-expense)] text-white hover:opacity-90',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-sm gap-1.5',
  md: 'h-10 px-5 text-sm gap-2',
  lg: 'h-11 px-6 text-base gap-2',
};

/**
 * Reusable full-pill button component aligned with Polar Design DNA tokens.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-full font-semibold shadow-none transition-all duration-150 ease-[var(--sw-ease-polar)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
