import { RefreshCw, WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';

interface OfflineFallbackPageProps {
  onRetry?: () => void;
}

export function OfflineFallbackPage({ onRetry }: OfflineFallbackPageProps) {
  const handleRetry = () => {
    if (onRetry) {
      onRetry();
      return;
    }
    window.location.reload();
  };

  return (
    <main className="min-h-screen bg-bg text-text-primary flex items-center justify-center p-6">
      <section
        className="sw-card w-full max-w-lg p-8"
        data-testid="offline-fallback-screen"
      >
        <div className="flex items-center gap-3 mb-6">
          <img
            src="/favicon.svg"
            alt="SpendWise logo"
            className="w-9 h-9"
          />
          <span className="font-display text-lg font-extrabold tracking-tight text-text-primary">
            SpendWise
          </span>
        </div>

        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border-2 border-border-strong bg-accent-soft text-primary text-xs font-bold uppercase tracking-wider mb-3.5">
          <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
          Offline Mode
        </div>

        <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary mb-2.5">
          You&apos;re Offline
        </h1>

        <p className="text-sm leading-relaxed text-text-secondary mb-6">
          This view isn&apos;t cached locally yet or failed to load without a network connection.
          Retry once you&apos;re back online or jump into one of your cached workspace views below.
        </p>

        <div className="flex flex-wrap gap-3 mb-6">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border-2 border-border-strong bg-primary text-primary-ink text-sm font-bold shadow-[2px_2px_0px_#151515] hover:bg-primary-hover transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Try Again
          </button>
        </div>

        <div className="rounded-md border-2 border-border-strong bg-surface-muted p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-2.5">
            Available Cached Views
          </p>
          <nav className="flex flex-wrap gap-2" aria-label="Cached SpendWise routes">
            <Link
              to="/dashboard"
              className="px-3 py-1.5 rounded-md border-2 border-border-strong bg-surface text-text-primary text-xs font-semibold shadow-[2px_2px_0px_#151515] hover:bg-bg transition-colors"
            >
              Dashboard
            </Link>
            <Link
              to="/transactions"
              className="px-3 py-1.5 rounded-md border-2 border-border-strong bg-surface text-text-primary text-xs font-semibold shadow-[2px_2px_0px_#151515] hover:bg-bg transition-colors"
            >
              Transactions
            </Link>
            <Link
              to="/budgets"
              className="px-3 py-1.5 rounded-md border-2 border-border-strong bg-surface text-text-primary text-xs font-semibold shadow-[2px_2px_0px_#151515] hover:bg-bg transition-colors"
            >
              Budgets
            </Link>
          </nav>
        </div>
      </section>
    </main>
  );
}

export default OfflineFallbackPage;
