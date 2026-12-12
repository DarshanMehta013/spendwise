import { Link } from 'react-router-dom';
import { ArrowUpRight, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { Transaction } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';

interface RecentTransactionsCardProps {
  transactions: Transaction[];
  totalCount?: number;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

/**
 * Displays the most recent transactions with responsive mobile rows
 * and a dynamic footer summary, with quick edit/delete actions.
 */
export function RecentTransactionsCard({
  transactions,
  totalCount,
  onEdit,
  onDelete,
}: RecentTransactionsCardProps) {
  return (
    <Card className="flex h-full flex-col justify-between p-5 sm:p-6">
      <div>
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
            className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--sw-text-primary)] transition-colors hover:bg-[var(--sw-surface-muted)]"
          >
            <span>View all</span>
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {/* Scroll-safe Hairline List */}
        <div className="max-h-[340px] divide-y divide-[var(--sw-border)] overflow-x-hidden overflow-y-auto">
        {transactions.map((tx) => {
          const isIncome = tx.type === 'income';
          return (
            <div
              key={tx.id}
              className="group flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-3 transition-colors duration-150 hover:bg-[var(--sw-surface-muted)]/60 sm:flex-nowrap sm:gap-3"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  aria-hidden="true"
                  className={`h-8 w-1.5 shrink-0 rounded-sm border border-[#151515] ${
                    isIncome ? 'bg-[var(--sw-income)]' : 'bg-[var(--sw-expense)]'
                  }`}
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[var(--sw-text-primary)]">
                    {tx.note || tx.category}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--sw-text-secondary)]">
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
                <div className="inline-flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-9 w-9 min-h-0 px-0 sm:h-7 sm:w-7"
                    aria-label={`Edit ${tx.note || tx.category}`}
                    onClick={() => onEdit(tx)}
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-9 w-9 min-h-0 px-0 text-[var(--sw-expense)] hover:text-[var(--sw-expense)] sm:h-7 sm:w-7"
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
      </div>

      {typeof totalCount === 'number' && totalCount > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[var(--sw-border)] pt-3 text-xs text-[var(--sw-text-muted)]">
          <span className="sw-tabular font-medium">
            Showing latest {transactions.length} of {totalCount}{' '}
            {totalCount === 1 ? 'entry' : 'entries'}
          </span>
          <Link
            to="/transactions"
            className="font-bold text-[var(--sw-accent)] hover:underline"
          >
            Open full ledger →
          </Link>
        </div>
      )}
    </Card>
  );
}
