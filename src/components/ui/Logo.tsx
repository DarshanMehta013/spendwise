import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';

interface LogoProps {
  to?: string;
  showSubtitle?: boolean;
  className?: string;
}

/**
 * SpendWise brand mark and wordmark.
 */
export function Logo({ to = '/', showSubtitle = false, className }: LogoProps) {
  return (
    <Link
      to={to}
      className={cn(
        'group inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)]',
        className,
      )}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-primary)] text-[var(--sw-primary-ink)] shadow-[var(--sw-brutal-shadow-sm)] transition-transform duration-150 ease-[var(--sw-ease-polar)] group-hover:-translate-x-0.5 group-hover:-translate-y-0.5">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M6 5.5H18L16 9H9.5V10.5H6V5.5Z" />
          <path d="M6 10.5H16L18 13.5H8L6 10.5Z" />
          <path d="M18 18.5H6L8 15H14.5V13.5H18V18.5Z" />
        </svg>
      </div>
      <div className="leading-tight">
        <span className="block font-display text-lg font-extrabold tracking-tight text-[var(--sw-text-primary)]">
          SpendWise
        </span>
        {showSubtitle && (
          <span className="block font-body text-xs font-medium text-[var(--sw-text-muted)]">
            Finance Intelligence
          </span>
        )}
      </div>
    </Link>
  );
}
