import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

type BadgeTone =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'income'
  | 'warning'
  | 'danger'
  | 'expense'
  | 'info'
  | 'neutral';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  primary:
    'bg-[var(--sw-accent-soft)] text-[var(--sw-accent)]',
  secondary:
    'bg-[var(--sw-secondary)] text-[var(--sw-secondary-ink)]',
  success: 'bg-[var(--sw-income-soft)] text-[var(--sw-income)]',
  income: 'bg-[var(--sw-income-soft)] text-[var(--sw-income)]',
  warning: 'bg-[var(--sw-warning-soft)] text-[var(--sw-warning)]',
  danger: 'bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]',
  expense: 'bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]',
  info: 'bg-[var(--sw-info-soft)] text-[var(--sw-info)]',
  neutral:
    'bg-[var(--sw-surface-muted)] text-[var(--sw-text-secondary)]',
};

/**
 * Compact semantic status pill.
 */
export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border border-[var(--sw-border-brutal)] px-2.5 py-0.5 text-xs font-bold leading-5',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
