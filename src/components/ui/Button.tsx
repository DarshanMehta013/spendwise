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
    'border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-primary)] text-[var(--sw-primary-ink)] shadow-[var(--sw-brutal-shadow-sm)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--sw-primary-hover)] hover:shadow-[var(--sw-brutal-shadow)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none',
  secondary:
    'border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-secondary)] text-[var(--sw-secondary-ink)] shadow-[var(--sw-brutal-shadow-sm)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--sw-secondary-hover)] hover:shadow-[var(--sw-brutal-shadow)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none',
  outline:
    'border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] text-[var(--sw-text-primary)] shadow-[var(--sw-brutal-shadow-sm)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--sw-surface-muted)] hover:shadow-[var(--sw-brutal-shadow)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none',
  ghost:
    'border-2 border-transparent bg-transparent text-[var(--sw-text-secondary)] hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text-primary)]',
  danger:
    'border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-expense)] text-white shadow-[var(--sw-brutal-shadow-sm)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:opacity-95 hover:shadow-[var(--sw-brutal-shadow)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-10 px-3.5 text-sm gap-1.5 sm:min-h-0 sm:h-9',
  md: 'min-h-11 px-4.5 text-sm gap-2 sm:min-h-0 sm:h-10',
  lg: 'min-h-12 px-6 text-base gap-2 sm:min-h-0 sm:h-11',
};

/**
 * Tactile Neo-Brutalist button with crisp 2px border and hard offset shadow.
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
        'inline-flex items-center justify-center rounded-xl font-bold tracking-tight transition-all duration-150 ease-[var(--sw-ease-polar)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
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
