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
  primary: 'bg-[#873B50] text-[#F7F2E8]',
  secondary: 'bg-[var(--sw-secondary)] text-[#151515]',
  success: 'bg-[#2E5A3E] text-[#F7F2E8]',
  income: 'bg-[#2E5A3E] text-[#F7F2E8]',
  warning: 'bg-[#B86B1B] text-[#F7F2E8]',
  danger: 'bg-[#A63A3A] text-[#F7F2E8]',
  expense: 'bg-[#A63A3A] text-[#F7F2E8]',
  info: 'bg-[#2F4858] text-[#F7F2E8]',
  neutral: 'bg-[var(--sw-bg)] text-[#151515]',
};

/**
 * Compact Neo-Brutalist stamp badge with solid editorial fills and hard shadow.
 */
export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-lg border-2 border-[#151515] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider leading-4 shadow-[2px_2px_0px_#151515]',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
