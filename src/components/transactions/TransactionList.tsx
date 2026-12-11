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
import type { Transaction } from '@/types';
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
      <Card className="p-5 sm:p-6 space-y-3" aria-busy="true">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div
            key={idx}
            className="h-12 w-full animate-pulse rounded-xl bg-[var(--sw-surface-muted)]"
          />
        ))}
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="flex flex-col items-center justify-center py-14 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--sw-danger-soft)] text-danger">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="font-body text-base font-semibold">Failed to load transactions</h2>
        <p className="mt-1 max-w-md font-body text-xs sm:text-base text-[var(--sw-text-secondary)]">
          {error}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-4"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Try Again</span>
        </Button>
      </Card>
    );
  }

  if (transactions.length === 0) {
    return (
      <Card className="flex flex-col items-center justify-center py-16 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sw-primary-soft)] text-[var(--sw-primary)]">
          <CreditCard className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="font-body text-lg font-semibold">
          {hasActiveFilters
            ? 'No matching transactions'
            : 'No transactions recorded yet'}
        </h2>
        <p className="mt-1.5 max-w-md font-body text-base text-[var(--sw-text-secondary)]">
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
              <Plus className="h-4 w-4" aria-hidden="true" />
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
      <Card className="hidden md:block p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] font-body text-left text-[0.875rem]">
            <thead>
              <tr className="border-b border-[var(--sw-border)] bg-[var(--sw-surface-muted)] text-xs uppercase tracking-wider text-[var(--sw-text-secondary)]">
                <th className="px-5 py-3.5 font-medium">Name / Note</th>
                <th className="px-5 py-3.5 font-medium">Category</th>
                <th className="px-5 py-3.5 font-medium">Date</th>
                <th className="px-5 py-3.5 font-medium">Type</th>
                <th className="px-5 py-3.5 text-right font-medium">Amount</th>
                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sw-border)]">
              {transactions.map((tx) => {
                const isIncome = tx.type === 'income';
                return (
                  <tr
                    key={tx.id}
                    className="hover:bg-[var(--sw-surface-muted)]/60 transition-colors"
                  >
                    <td className="px-5 py-3.5 font-medium max-w-xs truncate">
                      {tx.note || (
                        <span className="text-[var(--sw-text-secondary)]">
                          {tx.category}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone="neutral">{tx.category}</Badge>
                    </td>
                    <td className="px-5 py-3.5 font-body tabular-nums text-[var(--sw-text-secondary)] whitespace-nowrap">
                      {formatDate(tx.transactionDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        tone={isIncome ? 'success' : 'danger'}
                        className="capitalize"
                      >
                        {tx.type}
                      </Badge>
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right font-body font-semibold tabular-nums whitespace-nowrap ${
                        isIncome ? 'text-[var(--sw-success)]' : 'text-[var(--sw-text-primary)]'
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
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${tx.note || tx.category}`}
                          className="text-danger hover:text-danger"
                          onClick={() => onDelete(tx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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
      <div className="flex flex-col items-center justify-between gap-3 pt-1 font-body text-xs text-[var(--sw-text-secondary)] sm:flex-row">
        <p className="tabular-nums">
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
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </Button>
          <span className="px-2 font-medium tabular-nums text-[var(--sw-text-primary)]">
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
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
