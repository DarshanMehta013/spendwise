import { Link } from 'react-router-dom';
import { ArrowUpRight, Pencil, Trash2 } from 'lucide-react';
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
 * Displays the 5 most recent real transactions with quick edit/delete actions.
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
          <h2 className="font-body text-base font-semibold text-[var(--sw-text-primary)]">
            Recent Transactions
          </h2>
          <p className="font-body text-xs text-[var(--sw-text-secondary)]">
            Your latest recorded activity
          </p>
        </div>
        <Link
          to="/transactions"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sw-primary)] hover:underline"
        >
          <span>View all</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[580px] font-body text-left text-base">
          <thead>
            <tr className="border-b border-[var(--sw-border)] text-xs uppercase tracking-wider text-[var(--sw-text-secondary)]">
              <th className="pb-3 font-medium">Name / Note</th>
              <th className="pb-3 font-medium">Category</th>
              <th className="pb-3 font-medium">Date</th>
              <th className="pb-3 font-medium">Type</th>
              <th className="pb-3 text-right font-medium">Amount</th>
              <th className="pb-3 text-right font-medium">Actions</th>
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
                  <td className="py-3 font-medium max-w-[200px] truncate">
                    {tx.note || tx.category}
                  </td>
                  <td className="py-3">
                    <Badge tone="neutral">{tx.category}</Badge>
                  </td>
                  <td className="py-3 font-body tabular-nums text-[var(--sw-text-secondary)] whitespace-nowrap">
                    {formatDate(tx.transactionDate)}
                  </td>
                  <td className="py-3">
                    <Badge
                      tone={isIncome ? 'success' : 'danger'}
                      className="capitalize"
                    >
                      {tx.type}
                    </Badge>
                  </td>
                  <td
                    className={`py-3 text-right font-body text-[0.875rem] font-semibold tabular-nums whitespace-nowrap ${
                      isIncome ? 'text-[var(--sw-success)]' : 'text-[var(--sw-text-primary)]'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatCurrency(tx.amount)}
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">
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
  );
}
