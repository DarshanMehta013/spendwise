import { AlertTriangle, CheckCircle2, RefreshCw, WifiOff } from 'lucide-react';
import { useSyncStatus } from '@/hooks/useSyncStatus';
import { cn } from '@/utils/cn';

/**
 * Compact Neo-Brutalist header indicator showing network connectivity,
 * queued offline mutations, sync progress, and a manual "Sync now" trigger.
 */
export function OfflineStatusPill() {
  const {
    isOnline,
    pendingCount,
    failedCount,
    isSyncing,
    triggerSyncNow,
  } = useSyncStatus();

  if (!isOnline) {
    return (
      <div
        data-testid="offline-status-pill"
        role="status"
        aria-live="polite"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-warning-soft)] px-2.5 text-xs font-bold text-[var(--sw-text-primary)] shadow-[var(--sw-brutal-shadow-sm)]"
      >
        <WifiOff
          className="h-3.5 w-3.5 shrink-0 text-[var(--sw-warning)]"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>Offline</span>
        {pendingCount > 0 && (
          <span className="rounded-md border border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] px-1.5 py-0.5 font-mono text-[11px] font-bold sw-tabular">
            {pendingCount} pending
          </span>
        )}
      </div>
    );
  }

  if (isSyncing) {
    return (
      <div
        data-testid="offline-status-pill"
        role="status"
        aria-live="polite"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-info-soft)] px-2.5 text-xs font-bold text-[var(--sw-text-primary)] shadow-[var(--sw-brutal-shadow-sm)]"
      >
        <RefreshCw
          className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--sw-info)]"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>
          Syncing{pendingCount > 0 ? ` (${pendingCount})` : '...'}
        </span>
      </div>
    );
  }

  if (failedCount > 0) {
    return (
      <div
        data-testid="offline-status-pill"
        role="status"
        aria-live="polite"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-expense-soft)] px-2.5 text-xs font-bold text-[var(--sw-text-primary)] shadow-[var(--sw-brutal-shadow-sm)]"
      >
        <AlertTriangle
          className="h-3.5 w-3.5 shrink-0 text-[var(--sw-expense)]"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>{failedCount} failed</span>
        <button
          type="button"
          onClick={() => void triggerSyncNow()}
          className="cursor-pointer rounded-lg border border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--sw-text-primary)] transition-colors hover:bg-[var(--sw-surface-muted)]"
        >
          Sync now
        </button>
      </div>
    );
  }

  if (pendingCount > 0) {
    return (
      <div
        data-testid="offline-status-pill"
        role="status"
        aria-live="polite"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-warning-soft)] px-2.5 text-xs font-bold text-[var(--sw-text-primary)] shadow-[var(--sw-brutal-shadow-sm)]"
      >
        <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--sw-warning)]" />
        <span className="font-mono sw-tabular">{pendingCount} pending</span>
        <button
          type="button"
          onClick={() => void triggerSyncNow()}
          className="cursor-pointer rounded-lg border border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--sw-text-primary)] transition-colors hover:bg-[var(--sw-surface-muted)]"
        >
          Sync now
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="offline-status-pill"
      role="status"
      aria-live="polite"
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] px-2.5 text-xs font-semibold text-[var(--sw-text-secondary)] shadow-[var(--sw-brutal-shadow-sm)]',
      )}
    >
      <CheckCircle2
        className="h-3.5 w-3.5 shrink-0 text-[var(--sw-income)]"
        strokeWidth={2}
        aria-hidden="true"
      />
      <span className="hidden sm:inline">Synced</span>
    </div>
  );
}
