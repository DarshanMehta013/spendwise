import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { TransactionCard } from '@/components/transactions/TransactionCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { isPendingSyncStatus } from '@/lib/idb/transactionStore';
import type { Transaction } from '@/types';
import type { CachedTransaction } from '@/types/pwa';
import { formatCurrency, formatDate } from '@/utils/format';

interface TransactionListProps {
  transactions: Transaction[];
  totalCount: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  error: string | null;
  hasActiveFilters: boolean;
  onPageChange: (nextPage: number) => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  onAdd: () => void;
  onResetFilters: () => void;
  onRetry: () => void;
}

/**
 * Responsive transaction history view with desktop table, mobile cards,
 * loading skeletons, empty/error states, and pagination.
 */
export function TransactionList({
  transactions,
  totalCount,
  page,
  pageSize,
  isLoading,
  error,
  hasActiveFilters,
  onPageChange,
  onEdit,
  onDelete,
  onAdd,
  onResetFilters,
  onRetry,
}: TransactionListProps) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startItem = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalCount);

  if (isLoading) {
    return (
      <Card
        className="space-y-3 p-4 sm:p-6"
        aria-busy="true"
        aria-label="Loading transactions"
      >
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} className="h-12 w-full" rounded="md" />
        ))}
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="flex flex-col items-center justify-center py-14 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]">
          <AlertCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <h2 className="font-display text-lg font-bold text-[var(--sw-text-primary)]">
          Failed to load transactions
        </h2>
        <p className="mt-1 max-w-md text-sm text-[var(--sw-text-secondary)]">
          {error}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-5"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Try Again</span>
        </Button>
      </Card>
    );
  }

  if (transactions.length === 0) {
    return (
      <Card className="flex flex-col items-center justify-center py-16 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--sw-accent-soft)] text-[var(--sw-accent)]">
          <CreditCard className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <h2 className="font-display text-lg font-bold text-[var(--sw-text-primary)]">
          {hasActiveFilters
            ? 'No matching transactions'
            : 'No transactions recorded yet'}
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-[var(--sw-text-secondary)]">
          {hasActiveFilters
            ? 'Try adjusting your search or filter criteria.'
            : 'Add your first income or expense entry to start tracking your finances.'}
        </p>
        <div className="mt-5">
          {hasActiveFilters ? (
            <Button type="button" variant="outline" onClick={onResetFilters}>
              Clear Filters
            </Button>
          ) : (
            <Button type="button" onClick={onAdd}>
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Add Transaction</span>
            </Button>
          )}
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Mobile Card List */}
      <div className="space-y-3 md:hidden">
        {transactions.map((tx) => (
          <TransactionCard
            key={tx.id}
            transaction={tx}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>

      {/* Desktop / Tablet Table */}
      <Card className="hidden overflow-hidden p-0 md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--sw-border)] bg-[var(--sw-surface-muted)]/70 text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-muted)]">
                <th className="px-5 py-3.5 font-semibold">Name / Note</th>
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Date</th>
                <th className="px-5 py-3.5 font-semibold">Type</th>
                <th className="px-5 py-3.5 text-right font-semibold">Amount</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sw-border)]">
              {transactions.map((tx) => {
                const isIncome = tx.type === 'income';
                const isPending = isPendingSyncStatus(
                  (tx as CachedTransaction)._syncStatus,
                );
                return (
                  <tr
                    key={tx.id}
                    data-sync-status={isPending ? 'pending' : 'synced'}
                    className="transition-colors duration-150 ease-[var(--sw-ease-polar)] hover:bg-[var(--sw-surface-muted)]/50"
                  >
                    <td className="max-w-xs px-5 py-3.5 font-medium text-[var(--sw-text-primary)]">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate">
                          {tx.note || (
                            <span className="text-[var(--sw-text-secondary)]">
                              {tx.category}
                            </span>
                          )}
                        </span>
                        {isPending && (
                          <Badge tone="warning" className="shrink-0">
                            Pending sync
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone="neutral">{tx.category}</Badge>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap sw-tabular text-[var(--sw-text-secondary)]">
                      {formatDate(tx.transactionDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        tone={isIncome ? 'income' : 'expense'}
                        className="capitalize"
                      >
                        {tx.type}
                      </Badge>
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right font-semibold sw-tabular whitespace-nowrap ${
                        isIncome
                          ? 'text-[var(--sw-income)]'
                          : 'text-[var(--sw-text-primary)]'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Edit ${tx.note || tx.category}`}
                          onClick={() => onEdit(tx)}
                          className="h-8 w-8 p-0"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${tx.note || tx.category}`}
                          className="h-8 w-8 p-0 text-[var(--sw-expense)] hover:bg-[var(--sw-expense-soft)] hover:text-[var(--sw-expense)]"
                          onClick={() => onDelete(tx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-3 pt-1 text-xs text-[var(--sw-text-secondary)] sm:flex-row">
        <p className="sw-tabular">
          Showing <span className="font-semibold text-[var(--sw-text-primary)]">{startItem}</span>
          –<span className="font-semibold text-[var(--sw-text-primary)]">{endItem}</span> of{' '}
          <span className="font-semibold text-[var(--sw-text-primary)]">{totalCount}</span>{' '}
          transactions
        </p>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Previous</span>
          </Button>
          <span className="px-2 font-medium sw-tabular text-[var(--sw-text-primary)]">
            Page {page} of {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
