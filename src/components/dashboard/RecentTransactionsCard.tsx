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
    <Card className="flex h-full flex-col p-5 sm:p-6">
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
          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--sw-text-primary)] transition-colors hover:bg-[var(--sw-surface-muted)]"
        >
          <span>View all</span>
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>

      {/* Clean Hairline List */}
      <div className="divide-y divide-[var(--sw-border)]">
        {transactions.map((tx) => {
          const isIncome = tx.type === 'income';
          return (
            <div
              key={tx.id}
              className="group -mx-2 flex flex-wrap items-center justify-between gap-2 rounded-xl px-2 py-3 transition-colors duration-150 hover:bg-[var(--sw-surface-muted)]/60 first:pt-2 last:pb-2 sm:flex-nowrap sm:gap-3"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--sw-border)] ${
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

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[var(--sw-text-primary)]">
                    {tx.note || tx.category}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--sw-text-secondary)]">
                    <Badge tone="neutral">{tx.category}</Badge>
                    <span className="sw-tabular text-[var(--sw-text-muted)]">
                      {formatDate(tx.transactionDate)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                <span
                  className={`text-sm font-semibold sw-tabular whitespace-nowrap ${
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
    </Card>
  );
}
