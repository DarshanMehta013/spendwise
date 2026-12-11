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
    <div className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4 shadow-xs">
      <div className="flex items-start justify-between gap-3 font-body">
        <div className="min-w-0 space-y-1">
          <p className="font-body font-semibold text-[0.875rem] text-[var(--sw-text-primary)] truncate">
            {transaction.note || transaction.category}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sw-text-secondary)]">
            <Badge tone={isIncome ? 'success' : 'neutral'}>
              {transaction.category}
            </Badge>
            <span className="tabular-nums">
              {formatDate(transaction.transactionDate)}
            </span>
          </div>
        </div>

        <p
          className={`shrink-0 font-body text-[0.875rem] font-bold tabular-nums ${
            isIncome ? 'text-[var(--sw-success)]' : 'text-[var(--sw-text-primary)]'
          }`}
        >
          {isIncome ? '+' : '-'}
          {formatCurrency(transaction.amount)}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[var(--sw-border)] pt-2.5">
        <Badge tone={isIncome ? 'success' : 'danger'} className="capitalize">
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
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Delete ${transaction.note || transaction.category}`}
            className="text-danger hover:text-danger"
            onClick={() => onDelete(transaction)}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
