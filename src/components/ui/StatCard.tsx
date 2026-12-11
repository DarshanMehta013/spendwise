import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

interface StatCardProps {
  label: string;
  value: string;
  subtitle?: string;
  delta?: string;
  deltaLabel?: string;
  deltaTone?: 'success' | 'danger' | 'neutral';
  icon?: ReactNode;
  iconBgClass?: string;
}

/**
 * Verdict-first Neo-Brutalist KPI summary card with tabular numerals and optional delta badge.
 */
export function StatCard({
  label,
  value,
  subtitle,
  delta,
  deltaLabel,
  deltaTone = 'neutral',
  icon,
}: StatCardProps) {
  return (
    <Card className="p-5 hover:border-[var(--sw-border-hover)]">
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--sw-text-muted)]">
            {label}
          </p>
          {icon && (
            <span className="shrink-0 text-[var(--sw-text-secondary)]">
              {icon}
            </span>
          )}
        </div>

        <p className="mt-2 truncate font-display text-2xl font-extrabold tracking-tight sw-tabular text-[var(--sw-text-primary)] sm:text-3xl">
          {value}
        </p>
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
