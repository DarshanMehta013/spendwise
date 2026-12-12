import { AlertTriangle, CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { isPendingSyncStatus } from '@/lib/idb/transactionStore';
import type { Budget, BudgetProgressItem } from '@/types';
import type { CachedBudget } from '@/types/pwa';
import { formatCurrency } from '@/utils/format';

interface BudgetCardProps {
  item: BudgetProgressItem;
  onEdit: (budget: Budget) => void;
  onDelete: (budget: Budget) => void;
}

/**
 * Displays a category budget with Copilot-style traffic-light progress bar,
 * day-of-month today-pace marker, safe-spend/day sublabel, and threshold alert.
 */
export function BudgetCard({ item, onEdit, onDelete }: BudgetCardProps) {
  const { budget, actualExpenses, remaining, usagePercentage, status } = item;
  const isPending = isPendingSyncStatus(
    (budget as CachedBudget)._syncStatus,
  );
  const clampedWidth = Math.min(100, Math.max(0, usagePercentage));

  // Derive day-of-month pacing for the budget's month (YYYY-MM-DD)
  const [yearStr, monthStr] = budget.month.split('-');
  const budgetYear = Number(yearStr);
  const budgetMonthIndex = Number(monthStr) - 1;
  const now = new Date();
  const isCurrentMonth =
    Number.isFinite(budgetYear) &&
    Number.isFinite(budgetMonthIndex) &&
    budgetYear === now.getFullYear() &&
    budgetMonthIndex === now.getMonth();
  const isPastMonth =
    Number.isFinite(budgetYear) &&
    Number.isFinite(budgetMonthIndex) &&
    (budgetYear < now.getFullYear() ||
      (budgetYear === now.getFullYear() && budgetMonthIndex < now.getMonth()));

  const daysInMonth =
    Number.isFinite(budgetYear) && Number.isFinite(budgetMonthIndex)
      ? new Date(budgetYear, budgetMonthIndex + 1, 0).getDate()
      : 30;
  const currentDay = now.getDate();
  const daysRemaining = isCurrentMonth
    ? Math.max(1, daysInMonth - currentDay + 1)
    : daysInMonth;
  const todayPacePercent = isCurrentMonth
    ? Math.min(100, Math.max(0, (currentDay / daysInMonth) * 100))
    : null;
  const safeSpendPerDay = remaining > 0 ? remaining / daysRemaining : 0;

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
        : { tone: 'income' as const, label: 'On pace' };

  return (
    <Card
      data-sync-status={isPending ? 'pending' : 'synced'}
      className="flex flex-col justify-between gap-4 p-5 transition-colors duration-150 ease-[var(--sw-ease-polar)] hover:border-[var(--sw-border-hover)]"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-bold tracking-tight text-[var(--sw-text-primary)]">
              {budget.category}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--sw-text-muted)] sw-tabular">
              Monthly limit {formatCurrency(budget.monthlyLimit)}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            {isPending && <Badge tone="warning">Pending sync</Badge>}
            <Badge tone={statusBadge.tone}>{statusBadge.label}</Badge>
          </div>
        </div>

        {/* Copilot-style Traffic-Light Progress Bar with Today-Pace Marker */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="sw-tabular">
              <span className="font-semibold text-[var(--sw-text-primary)]">
                {formatCurrency(actualExpenses)}
              </span>{' '}
              <span className="text-[var(--sw-text-muted)]">
                / {formatCurrency(budget.monthlyLimit)}
              </span>
            </span>
            <span className="font-semibold sw-tabular text-[var(--sw-text-secondary)]">
              {usagePercentage.toFixed(1)}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={Math.round(usagePercentage)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${budget.category} budget usage`}
            className="relative h-2.5 w-full rounded-full bg-[var(--sw-surface-muted)]"
          >
            <div className="h-full w-full overflow-hidden rounded-full">
              <div
                className={`h-full rounded-full transition-all duration-300 ease-[var(--sw-ease-polar)] ${barColorClass}`}
                style={{ width: `${clampedWidth}%` }}
              />
            </div>
            {todayPacePercent !== null && (
              <div
                aria-hidden="true"
                title={`Today pace: Day ${currentDay} of ${daysInMonth} (${Math.round(todayPacePercent)}%)`}
                className="pointer-events-none absolute -top-1 -bottom-1 z-10 w-0.5 rounded-full bg-[var(--sw-text-primary)] opacity-80"
                style={{ left: `${todayPacePercent}%` }}
              />
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-[var(--sw-text-muted)] sw-tabular">
            {isCurrentMonth ? (
              <span>
                {remaining > 0
                  ? `Safe to spend ${formatCurrency(safeSpendPerDay)}/day`
                  : 'Daily allowance exhausted'}
              </span>
            ) : isPastMonth ? (
              <span>Period ended</span>
            ) : (
              <span>
                {formatCurrency(Math.max(0, remaining) / daysInMonth)}/day planned
              </span>
            )}
            {isCurrentMonth && (
              <span>
                Day {currentDay}/{daysInMonth}
              </span>
            )}
          </div>
        </div>

        {/* Remaining / Alert Sub-panel */}
        <div
          className={`flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-medium sw-tabular ${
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
