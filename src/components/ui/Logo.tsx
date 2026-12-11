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
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--sw-primary)] text-[var(--sw-primary-ink)] font-bold transition-transform duration-150 ease-[var(--sw-ease-polar)] group-hover:scale-105">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M7.5 14.5C7.5 16.43 9.29 18 11.5 18H13.5C15.43 18 17 16.66 17 15C17 13.34 15.43 12 13.5 12H10.5C8.57 12 7 10.66 7 9C7 7.34 8.57 6 10.5 6H12.5C14.71 6 16.5 7.57 16.5 9.5M12 3.5V6M12 18V20.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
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
