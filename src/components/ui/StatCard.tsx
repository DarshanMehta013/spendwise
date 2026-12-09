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
 * KPI summary card for financial metrics.
 */
export function StatCard({
  label,
  value,
  subtitle,
  delta,
  deltaLabel,
  deltaTone = 'neutral',
  icon,
  iconBgClass = 'bg-[var(--sw-primary-soft)] text-primary',
  isPlaceholder = false,
}: StatCardProps) {
  return (
    <Card className="p-5 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--sw-text-secondary)]">
              {label}
            </p>
            {isPlaceholder && (
              <Badge tone="neutral" className="text-[10px] px-1.5 py-0">
                Sample
              </Badge>
            )}
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[var(--sw-text-primary)] truncate">
            {value}
          </p>
        </div>

        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            iconBgClass,
          )}
        >
          {icon}
        </div>
      </div>

      {delta ? (
        <div className="mt-3 flex items-center gap-2">
          <Badge tone={deltaTone}>{delta}</Badge>
          {deltaLabel && (
            <span className="text-xs text-[var(--sw-text-secondary)]">
              {deltaLabel}
            </span>
          )}
        </div>
      ) : subtitle ? (
        <p className="mt-3 text-xs text-[var(--sw-text-secondary)] truncate">
          {subtitle}
        </p>
      ) : null}
    </Card>
  );
}
