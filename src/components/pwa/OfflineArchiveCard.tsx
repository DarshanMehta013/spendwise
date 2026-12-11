import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Clock,
  Download,
  FileDown,
  HardDriveDownload,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { useSyncStatus } from '@/hooks/useSyncStatus';
import {
  listArchiveDownloads,
  saveCachedArchive,
  startBackgroundArchiveFetch,
} from '@/services/backgroundFetchService';
import type { BackgroundFetchRecord, PeriodicSyncStatus } from '@/types/pwa';
import { SYNC_STATUS_EVENT } from '@/utils/events';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function formatTimestamp(ts: number | null): string {
  if (!ts) return 'Never';
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return 'Unknown';
  }
}

function getPeriodicStatusLabel(status: PeriodicSyncStatus): string {
  switch (status) {
    case 'registered':
      return 'Active (12h background refresh)';
    case 'denied':
      return 'Permission denied (visibility fallback active)';
    case 'unsupported':
      return 'Browser unsupported (visibility fallback active)';
    case 'error':
      return 'Unavailable (visibility fallback active)';
    case 'idle':
    default:
      return 'Checking capability...';
  }
}

function getModeLabel(mode: BackgroundFetchRecord['mode']): string {
  switch (mode) {
    case 'background_fetch':
      return 'Background Fetch';
    case 'fallback_fetch':
      return 'Direct Fetch';
    case 'offline_snapshot':
      return 'Offline Snapshot';
  }
}

/**
 * Settings card exposing Background Fetch financial archive downloads,
 * cached archive history with offline "Save File" triggers, and Periodic Sync status.
 */
export function OfflineArchiveCard() {
  const { user } = useAuth();
  const {
    isOnline,
    pendingCount,
    lastSyncedAt,
    lastPeriodicSyncAt,
    periodicSyncStatus,
    backgroundFetchSupported,
  } = useSyncStatus();

  const [downloads, setDownloads] = useState<BackgroundFetchRecord[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadDownloads = useCallback(async () => {
    if (!user?.id) {
      setDownloads([]);
      return;
    }
    try {
      const records = await listArchiveDownloads(user.id);
      setDownloads(records);
    } catch {
      // Ignore IDB read failures
    }
  }, [user?.id]);

  useEffect(() => {
    void loadDownloads();
    const handleStatusChange = () => {
      void loadDownloads();
    };
    window.addEventListener(SYNC_STATUS_EVENT, handleStatusChange);
    return () => {
      window.removeEventListener(SYNC_STATUS_EVENT, handleStatusChange);
    };
  }, [loadDownloads]);

  const handleDownloadArchive = async () => {
    if (!user?.id) return;
    setIsDownloading(true);
    try {
      const record = await startBackgroundArchiveFetch(user.id);
      await loadDownloads();

      if (record.status === 'in_progress') {
        toast.info(
          'Background archive download started. You will be notified when ready.',
        );
      } else if (record.status === 'completed') {
        toast.success(
          record.mode === 'offline_snapshot'
            ? 'Offline archive snapshot saved.'
            : 'Financial archive downloaded.',
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Unable to generate financial archive.',
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSaveCached = async (id: string) => {
    setSavingId(id);
    try {
      const saved = await saveCachedArchive(id);
      if (saved) {
        toast.success('Archive file saved.');
      } else {
        toast.error('Cached archive file is no longer available.');
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Card
      data-testid="offline-archive-card"
      className="space-y-5 p-4 sm:p-6"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
          <HardDriveDownload
            className="h-5 w-5"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
            Offline Sync &amp; Financial Archive
          </h2>
          <p className="text-xs text-[var(--sw-text-secondary)]">
            Background synchronization status and downloadable JSON archives
          </p>
        </div>
      </div>

      {/* Sync Capabilities & Timestamps */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] p-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--sw-text-primary)]">
            <RefreshCw
              className="h-3.5 w-3.5 shrink-0 text-[var(--sw-primary)]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>Periodic Background Sync</span>
          </div>
          <p className="mt-1 text-xs text-[var(--sw-text-secondary)]">
            {getPeriodicStatusLabel(periodicSyncStatus)}
          </p>
          <p className="mt-1.5 font-mono text-[11px] text-[var(--sw-text-muted)]">
            Last refresh: {formatTimestamp(lastPeriodicSyncAt)}
          </p>
        </div>

        <div className="rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] p-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--sw-text-primary)]">
            <Archive
              className="h-3.5 w-3.5 shrink-0 text-[var(--sw-primary)]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>Background Fetch &amp; Outbox</span>
          </div>
          <p className="mt-1 text-xs text-[var(--sw-text-secondary)]">
            {backgroundFetchSupported
              ? 'Background Fetch API available'
              : 'Using direct / offline snapshot fallback'}
            {pendingCount > 0 ? ` · ${pendingCount} queued` : ''}
          </p>
          <p className="mt-1.5 font-mono text-[11px] text-[var(--sw-text-muted)]">
            Last outbox sync: {formatTimestamp(lastSyncedAt)}
          </p>
        </div>
      </div>

      {/* Download Trigger */}
      <div className="flex flex-col gap-3 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--sw-text-primary)]">
            Full Financial Archive (JSON)
          </p>
          <p className="text-xs text-[var(--sw-text-secondary)]">
            {isOnline
              ? 'Downloads all transactions and budgets for offline safekeeping.'
              : 'Offline mode: exports your complete cached IndexedDB snapshot.'}
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          data-testid="download-archive-btn"
          disabled={isDownloading || !user?.id}
          onClick={() => void handleDownloadArchive()}
          className="shrink-0"
        >
          {isDownloading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Preparing...</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Download Full Financial Archive</span>
            </>
          )}
        </Button>
      </div>

      {/* Cached Archive History */}
      {downloads.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold tracking-wide text-[var(--sw-text-secondary)] uppercase">
            Cached Archives ({downloads.length})
          </h3>
          <div className="space-y-2">
            {downloads.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {item.status === 'completed' && (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[var(--sw-income)]"
                        aria-hidden="true"
                      />
                    )}
                    {item.status === 'in_progress' && (
                      <Clock
                        className="h-4 w-4 shrink-0 text-[var(--sw-info)]"
                        aria-hidden="true"
                      />
                    )}
                    {(item.status === 'failed' || item.status === 'aborted') && (
                      <XCircle
                        className="h-4 w-4 shrink-0 text-[var(--sw-expense)]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate font-mono text-xs font-bold text-[var(--sw-text-primary)]">
                      {item.filename}
                    </span>
                    <span className="rounded-md border border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--sw-text-secondary)]">
                      {getModeLabel(item.mode)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--sw-text-muted)]">
                    {item.status === 'completed'
                      ? `${formatBytes(item.downloadedBytes)} · Saved ${formatTimestamp(item.completedAt ?? item.createdAt)}`
                      : item.status === 'in_progress'
                        ? 'Download in progress...'
                        : item.error || `Status: ${item.status}`}
                  </p>
                </div>

                {item.status === 'completed' && item.cacheKeys.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={savingId === item.id}
                    onClick={() => void handleSaveCached(item.id)}
                    className="shrink-0"
                  >
                    {savingId === item.id ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <FileDown
                        className="h-3.5 w-3.5"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    )}
                    <span>Save File</span>
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
