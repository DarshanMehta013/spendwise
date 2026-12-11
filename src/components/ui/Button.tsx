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
    'bg-[var(--sw-primary)] text-[#FCF1E9] hover:bg-[var(--sw-primary-hover)] shadow-sm shadow-[var(--sw-primary)]/20',
  secondary:
    'bg-[var(--sw-secondary-soft)] text-[var(--sw-secondary-text)] border border-[var(--sw-secondary)]/40 hover:bg-[var(--sw-secondary)]/35 shadow-sm',
  outline:
    'border border-[var(--sw-border-strong)] bg-transparent text-[var(--sw-text-primary)] hover:bg-[var(--sw-primary-soft)]/50',
  ghost:
    'bg-transparent text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)] hover:bg-[var(--sw-primary-soft)]/50',
  danger:
    'bg-[var(--sw-danger)] text-white hover:opacity-90 shadow-sm shadow-[var(--sw-danger)]/20',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-[0.875rem] rounded-xl gap-2',
  lg: 'h-11 px-5 text-[1rem] rounded-xl gap-2',
};

/**
 * Reusable foundation button component aligned with SpendWise design tokens.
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
        'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-primary)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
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
