import { Link } from 'react-router-dom';
import { ArrowUpRight, PiggyBank } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { BudgetProgressItem, BudgetSummary } from '@/types';
import { formatCurrency } from '@/utils/format';

interface BudgetOverviewCardProps {
  budgetItems: BudgetProgressItem[];
  budgetSummary: BudgetSummary;
  monthLabel: string;
}

/**
 * Dashboard budget summary showing total allocated, total spent,
 * remaining budget, pacing status, and category-wise progress bars.
 */
export function BudgetOverviewCard({
  budgetItems,
  budgetSummary,
  monthLabel,
}: BudgetOverviewCardProps) {
  const isOverBudget = budgetSummary.totalRemaining < 0;
  const overAmount = Math.abs(budgetSummary.totalRemaining);
  const overallPercent =
    budgetSummary.totalAllocated > 0
      ? Math.round(
          (budgetSummary.totalSpent / budgetSummary.totalAllocated) * 100,
        )
      : 0;

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--sw-primary-soft)] text-[var(--sw-primary-ink)] dark:text-[var(--sw-primary)]">
            <PiggyBank className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
              Budget Pacing &amp; Overview
            </h2>
            <p className="text-xs text-[var(--sw-text-secondary)]">
              Monthly category limits · {monthLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {budgetItems.length > 0 && budgetSummary.totalAllocated > 0 && (
            <Badge
              tone={isOverBudget ? 'expense' : overallPercent >= 80 ? 'warning' : 'income'}
              className="tabular-nums"
            >
              {isOverBudget
                ? `${formatCurrency(overAmount)} over`
                : `${overallPercent}% used`}
            </Badge>
          )}
          <Link
            to="/budgets"
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--sw-primary-ink)] transition-colors hover:bg-[var(--sw-surface-muted)] dark:text-[var(--sw-primary)]"
          >
            <span>Manage budgets</span>
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {budgetItems.length === 0 ? (
        <div className="rounded-[var(--sw-radius-md)] border border-dashed border-[var(--sw-border-strong)] bg-[var(--sw-surface-muted)] p-5 text-sm text-[var(--sw-text-secondary)]">
          No budgets configured for {monthLabel}.{' '}
          <Link
            to="/budgets"
            className="font-semibold text-[var(--sw-primary-ink)] underline-offset-2 hover:underline dark:text-[var(--sw-primary)]"
          >
            Set category budgets
          </Link>{' '}
          to track spending limits here.
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-[var(--sw-radius-md)] bg-[var(--sw-surface-muted)] px-4 py-3">
            <p className="text-sm font-medium text-[var(--sw-text-secondary)]">
              <span className="font-display text-lg font-extrabold tabular-nums text-[var(--sw-text-primary)]">
                {formatCurrency(Math.max(0, budgetSummary.totalRemaining))}
              </span>{' '}
              left out of{' '}
              <span className="font-semibold tabular-nums text-[var(--sw-text-primary)]">
                {formatCurrency(budgetSummary.totalAllocated)}
              </span>{' '}
              budgeted
            </p>
            <span className="text-xs font-semibold tabular-nums text-[var(--sw-text-muted)]">
              {formatCurrency(budgetSummary.totalSpent)} spent
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-[var(--sw-radius-md)] border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-3.5">
              <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
                Total Allocated
              </p>
              <p className="mt-1 text-base font-bold tabular-nums text-[var(--sw-text-primary)]">
                {formatCurrency(budgetSummary.totalAllocated)}
              </p>
            </div>
            <div className="rounded-[var(--sw-radius-md)] border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-3.5">
              <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
                Total Spent
              </p>
              <p className="mt-1 text-base font-bold tabular-nums text-[var(--sw-text-primary)]">
                {formatCurrency(budgetSummary.totalSpent)}
              </p>
            </div>
            <div className="rounded-[var(--sw-radius-md)] border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-3.5">
              <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
                Remaining
              </p>
              <p
                className={`mt-1 text-base font-bold tabular-nums ${
                  isOverBudget
                    ? 'text-[var(--sw-expense)]'
                    : 'text-[var(--sw-income)]'
                }`}
              >
                {formatCurrency(budgetSummary.totalRemaining)}
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            {budgetItems.map((item) => {
              const barColor =
                item.status === 'exceeded'
                  ? 'bg-[var(--sw-expense)]'
                  : item.status === 'warning'
                    ? 'bg-[var(--sw-warning)]'
                    : 'bg-[var(--sw-income)]';

              return (
                <div key={item.budget.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[var(--sw-text-primary)]">
                        {item.budget.category}
                      </span>
                      {item.status === 'exceeded' && (
                        <Badge tone="expense">Exceeded</Badge>
                      )}
                      {item.status === 'warning' && (
                        <Badge tone="warning">Warning</Badge>
                      )}
                    </div>
                    <span className="tabular-nums text-[var(--sw-text-secondary)]">
                      {formatCurrency(item.actualExpenses)} /{' '}
                      {formatCurrency(item.budget.monthlyLimit)} (
                      {item.usagePercentage.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--sw-surface-muted)]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{
                        width: `${Math.min(100, Math.max(0, item.usagePercentage))}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}
