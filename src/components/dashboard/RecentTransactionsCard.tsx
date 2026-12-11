import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { Transaction } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';

interface RecentTransactionsCardProps {
  transactions: Transaction[];
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

/**
 * Displays the most recent transactions with responsive mobile rows
 * and a clean desktop table, with quick edit/delete actions.
 */
export function RecentTransactionsCard({
  transactions,
  onEdit,
  onDelete,
}: RecentTransactionsCardProps) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
            Recent Transactions
          </h2>
          <p className="text-xs text-[var(--sw-text-secondary)]">
            Your latest recorded activity
          </p>
        </div>
        <Link
          to="/transactions"
          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--sw-primary-ink)] transition-colors hover:bg-[var(--sw-surface-muted)] dark:text-[var(--sw-primary)]"
        >
          <span>View all</span>
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>

      {/* Mobile Responsive Rows (no horizontal scroll) */}
      <div className="divide-y divide-[var(--sw-border)] md:hidden">
        {transactions.map((tx) => {
          const isIncome = tx.type === 'income';
          return (
            <div
              key={tx.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                    isIncome
                      ? 'bg-[var(--sw-income-soft)] text-[var(--sw-income)]'
                      : 'bg-[var(--sw-surface-muted)] text-[var(--sw-text-primary)]'
                  }`}
                >
                  {isIncome ? (
                    <ArrowDownLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--sw-text-primary)]">
                    {tx.note || tx.category}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--sw-text-secondary)]">
                    <Badge tone="neutral">{tx.category}</Badge>
                    <span className="tabular-nums text-[var(--sw-text-muted)]">
                      {formatDate(tx.transactionDate)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                <span
                  className={`text-sm font-bold tabular-nums whitespace-nowrap ${
                    isIncome
                      ? 'text-[var(--sw-income)]'
                      : 'text-[var(--sw-text-primary)]'
                  }`}
                >
                  {isIncome ? '+' : '-'}
                  {formatCurrency(tx.amount)}
                </span>
                <div className="inline-flex items-center gap-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 px-0"
                    aria-label={`Edit ${tx.note || tx.category}`}
                    onClick={() => onEdit(tx)}
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 px-0 text-[var(--sw-expense)] hover:text-[var(--sw-expense)]"
                    aria-label={`Delete ${tx.note || tx.category}`}
                    onClick={() => onDelete(tx)}
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--sw-border)] text-xs font-semibold text-[var(--sw-text-secondary)]">
              <th className="pb-3 font-semibold">Name / Note</th>
              <th className="pb-3 font-semibold">Category</th>
              <th className="pb-3 font-semibold">Date</th>
              <th className="pb-3 font-semibold">Type</th>
              <th className="pb-3 text-right font-semibold">Amount</th>
              <th className="pb-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--sw-border)]">
            {transactions.map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <tr
                  key={tx.id}
                  className="transition-colors duration-150 hover:bg-[var(--sw-surface-muted)]/60"
                >
                  <td className="max-w-[220px] truncate py-3.5 font-medium text-[var(--sw-text-primary)]">
                    {tx.note || tx.category}
                  </td>
                  <td className="py-3.5">
                    <Badge tone="neutral">{tx.category}</Badge>
                  </td>
                  <td className="py-3.5 whitespace-nowrap tabular-nums text-[var(--sw-text-secondary)]">
                    {formatDate(tx.transactionDate)}
                  </td>
                  <td className="py-3.5">
                    <Badge
                      tone={isIncome ? 'income' : 'expense'}
                      className="capitalize"
                    >
                      {tx.type}
                    </Badge>
                  </td>
                  <td
                    className={`py-3.5 text-right text-sm font-semibold tabular-nums whitespace-nowrap ${
                      isIncome
                        ? 'text-[var(--sw-income)]'
                        : 'text-[var(--sw-text-primary)]'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatCurrency(tx.amount)}
                  </td>
                  <td className="py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${tx.note || tx.category}`}
                        onClick={() => onEdit(tx)}
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${tx.note || tx.category}`}
                        className="text-[var(--sw-expense)] hover:text-[var(--sw-expense)]"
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
  );
}
