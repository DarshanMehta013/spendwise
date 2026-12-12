import { Link } from 'react-router-dom';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface AuthLoadingScreenProps {
  message?: string;
  error?: string | null;
  onRetry?: () => void;
}

/**
 * Minimal Polar-style full-screen loading / timeout fallback state.
 */
export function AuthLoadingScreen({
  message = 'Verifying your session...',
  error,
  onRetry,
}: AuthLoadingScreenProps) {
  if (error) {
    return (
      <div
        role="alert"
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--sw-bg)] px-4 text-center text-[var(--sw-text-primary)]"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--sw-expense)]/30 bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]">
          <AlertCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div className="max-w-sm space-y-1">
          <p className="text-sm font-semibold text-[var(--sw-text-primary)]">
            Unable to verify your session
          </p>
          <p className="text-xs text-[var(--sw-text-secondary)]">{error}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {onRetry && (
            <Button type="button" variant="primary" size="sm" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          )}
          <Link to="/login">
            <Button type="button" variant="outline" size="sm">
              Go to Sign In
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center gap-3.5 bg-[var(--sw-bg)] px-4 text-[var(--sw-text-primary)]"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-primary)]">
        <Loader2
          className="h-5 w-5 animate-spin"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </div>
      <p className="text-sm font-medium text-[var(--sw-text-secondary)]">
        {message}
      </p>
    </div>
  );
}
