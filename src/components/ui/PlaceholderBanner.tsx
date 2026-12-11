import { Info } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

interface PlaceholderBannerProps {
  title: string;
  description: string;
  phaseLabel?: string;
}

/**
 * Clearly distinguishes UI placeholder previews from live PostgreSQL financial data.
 */
export function PlaceholderBanner({
  title,
  description,
  phaseLabel = 'UI Preview Mode',
}: PlaceholderBannerProps) {
  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-2xl border border-[var(--sw-primary)]/25 bg-[var(--sw-primary-soft)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sw-primary)]" aria-hidden="true" />
        <div>
          <p className="text-[0.875rem] font-semibold text-[var(--sw-text-primary)]">
            {title}
          </p>
          <p className="text-xs text-[var(--sw-text-secondary)]">
            {description}
          </p>
        </div>
      </div>
      <Badge tone="primary" className="self-start sm:self-center shrink-0">
        {phaseLabel}
      </Badge>
    </div>
  );
}
