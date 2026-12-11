import { AlertTriangle, CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { Budget, BudgetProgressItem } from '@/types';
import { formatCurrency } from '@/utils/format';

interface BudgetCardProps {
  item: BudgetProgressItem;
  onEdit: (budget: Budget) => void;
  onDelete: (budget: Budget) => void;
}

/**
 * Displays a category budget with progress bar, remaining amount,
 * and threshold alert (<80% normal, >=80% warning, >=100% exceeded).
 */
export function BudgetCard({ item, onEdit, onDelete }: BudgetCardProps) {
  const { budget, actualExpenses, remaining, usagePercentage, status } = item;
  const clampedWidth = Math.min(100, Math.max(0, usagePercentage));

  const barColorClass =
    status === 'exceeded'
      ? 'bg-[var(--sw-expense)]'
      : status === 'warning'
        ? 'bg-[var(--sw-warning)]'
        : 'bg-[var(--sw-income)]';

  const statusBadge =
    status === 'exceeded'
      ? { tone: 'expense' as const, label: 'Exceeded' }
      : status === 'warning'
        ? { tone: 'warning' as const, label: 'Warning' }
        : { tone: 'income' as const, label: 'On track' };

  return (
    <Card className="flex flex-col justify-between gap-4 p-5">
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-[var(--sw-text-primary)]">
              {budget.category}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--sw-text-muted)] tabular-nums">
              Monthly limit {formatCurrency(budget.monthlyLimit)}
            </p>
          </div>
          <Badge tone={statusBadge.tone}>{statusBadge.label}</Badge>
        </div>

        {/* Monarch-style Rounded Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="tabular-nums">
              <span className="font-semibold text-[var(--sw-text-primary)]">
                {formatCurrency(actualExpenses)}
              </span>{' '}
              <span className="text-[var(--sw-text-muted)]">
                / {formatCurrency(budget.monthlyLimit)}
              </span>
            </span>
            <span className="font-semibold tabular-nums text-[var(--sw-text-secondary)]">
              {usagePercentage.toFixed(1)}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={Math.round(usagePercentage)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${budget.category} budget usage`}
            className="h-2 w-full overflow-hidden rounded-full bg-[var(--sw-surface-muted)]"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
              style={{ width: `${clampedWidth}%` }}
            />
          </div>
        </div>

        {/* Remaining / Alert Message */}
        <div
          className={`flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-medium tabular-nums ${
            status === 'exceeded'
              ? 'bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]'
              : status === 'warning'
                ? 'bg-[var(--sw-warning-soft)] text-[var(--sw-warning)]'
                : 'bg-[var(--sw-surface-muted)] text-[var(--sw-text-secondary)]'
          }`}
        >
          {status === 'normal' ? (
            <CheckCircle2
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sw-income)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          ) : (
            <AlertTriangle
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
          <span>
            {status === 'exceeded'
              ? `Exceeded by ${formatCurrency(Math.abs(remaining))}`
              : status === 'warning'
                ? `${formatCurrency(remaining)} remaining (${usagePercentage.toFixed(0)}% used)`
                : `${formatCurrency(remaining)} remaining`}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-end gap-1 border-t border-[var(--sw-border)] pt-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={`Edit ${budget.category} budget`}
          onClick={() => onEdit(budget)}
        >
          <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>Edit</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={`Delete ${budget.category} budget`}
          className="text-[var(--sw-expense)] hover:bg-[var(--sw-expense-soft)] hover:text-[var(--sw-expense)]"
          onClick={() => onDelete(budget)}
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>Delete</span>
        </Button>
      </div>
    </Card>
  );
}
