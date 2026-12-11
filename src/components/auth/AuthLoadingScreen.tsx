import { Loader2 } from 'lucide-react';

/**
 * Full-screen loading state displayed while verifying the user's Supabase session.
 */
export function AuthLoadingScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--sw-bg)] text-[var(--sw-text-primary)]"
    >
      <div className="sw-gradient-brand flex h-11 w-11 items-center justify-center rounded-2xl text-[#FCF1E9] shadow-md">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      </div>
      <p className="text-[0.875rem] font-medium text-[var(--sw-text-secondary)]">
        Verifying your session...
      </p>
    </div>
  );
}
