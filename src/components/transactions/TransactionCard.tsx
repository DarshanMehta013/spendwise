import { Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { Transaction } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';

interface TransactionCardProps {
  transaction: Transaction;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

/**
 * Compact mobile card representation for a single transaction.
 */
export function TransactionCard({
  transaction,
  onEdit,
  onDelete,
}: TransactionCardProps) {
  const isIncome = transaction.type === 'income';

  return (
    <div className="rounded-[var(--sw-radius-lg)] border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-sm font-semibold text-[var(--sw-text-primary)]">
            {transaction.note || transaction.category}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sw-text-secondary)]">
            <Badge tone={isIncome ? 'income' : 'neutral'}>
              {transaction.category}
            </Badge>
            <span className="tabular-nums text-[var(--sw-text-muted)]">
              {formatDate(transaction.transactionDate)}
            </span>
          </div>
        </div>

        <p
          className={`shrink-0 text-sm font-bold tabular-nums ${
            isIncome
              ? 'text-[var(--sw-income)]'
              : 'text-[var(--sw-text-primary)]'
          }`}
        >
          {isIncome ? '+' : '-'}
          {formatCurrency(transaction.amount)}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[var(--sw-border)] pt-2.5">
        <Badge tone={isIncome ? 'income' : 'expense'} className="capitalize">
          {transaction.type}
        </Badge>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Edit ${transaction.note || transaction.category}`}
            onClick={() => onEdit(transaction)}
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Edit</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Delete ${transaction.note || transaction.category}`}
            className="text-[var(--sw-expense)] hover:text-[var(--sw-expense)]"
            onClick={() => onDelete(transaction)}
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Delete</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
