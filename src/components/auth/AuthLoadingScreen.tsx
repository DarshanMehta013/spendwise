import { Loader2 } from 'lucide-react';

/**
 * Minimal Polar-style full-screen loading state displayed while verifying the user's Supabase session.
 */
export function AuthLoadingScreen() {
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
        Verifying your session...
      </p>
    </div>
  );
}
