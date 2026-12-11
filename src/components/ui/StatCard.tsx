import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

interface StatCardProps {
  label: string;
  value: string;
  subtitle?: string;
  delta?: string;
  deltaLabel?: string;
  deltaTone?: 'success' | 'danger' | 'neutral';
  icon: ReactNode;
  iconBgClass?: string;
  isPlaceholder?: boolean;
}

/**
 * Revolut/Polar verdict-first KPI summary card with tabular numerals and optional delta pill.
 */
export function StatCard({
  label,
  value,
  subtitle,
  delta,
  deltaLabel,
  deltaTone = 'neutral',
  icon,
  iconBgClass = 'bg-[var(--sw-surface-muted)] text-[var(--sw-text-primary)]',
  isPlaceholder = false,
}: StatCardProps) {
  return (
    <Card className="p-5 hover:border-[var(--sw-border-hover)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-body text-sm font-medium text-[var(--sw-text-secondary)]">
              {label}
            </p>
            {isPlaceholder && (
              <Badge tone="neutral" className="px-2 py-0 text-xs">
                Sample
              </Badge>
            )}
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight sw-tabular text-[var(--sw-text-primary)]">
            {value}
          </p>
        </div>

        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--sw-border)]',
            iconBgClass,
          )}
        >
          {icon}
        </div>
      </div>

      {delta ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 font-body">
          <Badge tone={deltaTone} className="sw-tabular">
            {delta}
          </Badge>
          {deltaLabel && (
            <span className="text-xs text-[var(--sw-text-muted)]">
              {deltaLabel}
            </span>
          )}
        </div>
      ) : subtitle ? (
        <p className="mt-3 font-body text-xs leading-relaxed text-[var(--sw-text-secondary)]">
          {subtitle}
        </p>
      ) : null}
    </Card>
  );
}
