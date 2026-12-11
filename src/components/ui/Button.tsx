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
    'bg-primary text-white hover:bg-[#4338CA] shadow-sm shadow-primary/20',
  secondary:
    'bg-secondary text-white hover:bg-[#0D9488] shadow-sm shadow-secondary/20',
  outline:
    'border border-[var(--sw-border-strong)] bg-transparent text-[var(--sw-text-primary)] hover:bg-black/5 dark:hover:bg-white/5',
  ghost:
    'bg-transparent text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)] hover:bg-black/5 dark:hover:bg-white/5',
  danger: 'bg-danger text-white hover:bg-[#DC2626] shadow-sm shadow-danger/20',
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
        'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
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
