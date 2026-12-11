import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

type BadgeTone = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'neutral';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  primary:
    'bg-[var(--sw-primary-soft)] text-[var(--sw-primary-hover)] dark:text-[var(--sw-primary)]',
  secondary: 'bg-[var(--sw-secondary-soft)] text-[var(--sw-secondary-text)]',
  success: 'bg-[var(--sw-success-soft)] text-[var(--sw-success)]',
  warning: 'bg-[var(--sw-warning-soft)] text-[var(--sw-warning)]',
  danger: 'bg-[var(--sw-danger-soft)] text-[var(--sw-danger)]',
  neutral:
    'bg-black/5 text-[var(--sw-text-secondary)] dark:bg-white/10 dark:text-[var(--sw-text-secondary)]',
};

/**
 * Compact semantic status pill.
 */
export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
