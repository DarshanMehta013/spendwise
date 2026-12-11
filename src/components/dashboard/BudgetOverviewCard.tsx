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

  const now = new Date();
  const daysInMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0,
  ).getDate();
  const todayPacePercent = Math.min(
    100,
    Math.max(0, (now.getDate() / daysInMonth) * 100),
  );

  return (
    <Card className="flex h-full flex-col p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] text-[var(--sw-text-primary)]">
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

        <div className="flex items-center gap-2">
          {budgetItems.length > 0 && budgetSummary.totalAllocated > 0 && (
            <Badge
              tone={isOverBudget ? 'expense' : overallPercent >= 80 ? 'warning' : 'income'}
              className="sw-tabular"
            >
              {isOverBudget
                ? `${formatCurrency(overAmount)} over`
                : `${overallPercent}% used`}
            </Badge>
          )}
          <Link
            to="/budgets"
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--sw-text-primary)] transition-colors hover:bg-[var(--sw-surface-muted)]"
          >
            <span>Manage</span>
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {budgetItems.length === 0 ? (
        <div className="rounded-[var(--sw-radius-md)] border border-dashed border-[var(--sw-border-strong)] bg-[var(--sw-surface-muted)] p-5 text-sm text-[var(--sw-text-secondary)]">
          No budgets configured for {monthLabel}.{' '}
          <Link
            to="/budgets"
            className="font-semibold text-[var(--sw-accent)] underline-offset-2 hover:underline"
          >
            Set category budgets
          </Link>{' '}
          to track spending limits here.
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-[var(--sw-radius-md)] border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] px-4 py-3">
            <p className="text-sm font-medium text-[var(--sw-text-secondary)]">
              <span className="font-display text-lg font-extrabold sw-tabular text-[var(--sw-text-primary)]">
                {formatCurrency(Math.max(0, budgetSummary.totalRemaining))}
              </span>{' '}
              left of{' '}
              <span className="font-semibold sw-tabular text-[var(--sw-text-primary)]">
                {formatCurrency(budgetSummary.totalAllocated)}
              </span>
            </p>
            <div className="flex items-center gap-3 text-xs text-[var(--sw-text-muted)]">
              <span className="inline-flex items-center gap-1.5 sw-tabular">
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-0.5 rounded-full bg-[var(--sw-text-primary)] opacity-75"
                />
                Day {now.getDate()}/{daysInMonth} pace
              </span>
              <span className="font-semibold sw-tabular">
                {formatCurrency(budgetSummary.totalSpent)} spent
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="min-w-0 rounded-[var(--sw-radius-md)] border border-[var(--sw-border)] bg-[var(--sw-bg)] p-3">
              <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
                Allocated
              </p>
              <p className="mt-1 truncate text-sm font-bold sw-tabular text-[var(--sw-text-primary)] sm:text-base">
                {formatCurrency(budgetSummary.totalAllocated)}
              </p>
            </div>
            <div className="min-w-0 rounded-[var(--sw-radius-md)] border border-[var(--sw-border)] bg-[var(--sw-bg)] p-3">
              <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
                Spent
              </p>
              <p className="mt-1 truncate text-sm font-bold sw-tabular text-[var(--sw-text-primary)] sm:text-base">
                {formatCurrency(budgetSummary.totalSpent)}
              </p>
            </div>
            <div className="min-w-0 rounded-[var(--sw-radius-md)] border border-[var(--sw-border)] bg-[var(--sw-bg)] p-3">
              <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
                Remaining
              </p>
              <p
                className={`mt-1 truncate text-sm font-bold sw-tabular sm:text-base ${
                  isOverBudget
                    ? 'text-[var(--sw-expense)]'
                    : 'text-[var(--sw-income)]'
                }`}
              >
                {formatCurrency(budgetSummary.totalRemaining)}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {budgetItems.map((item) => {
              const barColor =
                item.status === 'exceeded'
                  ? 'bg-[var(--sw-expense)]'
                  : item.status === 'warning'
                    ? 'bg-[var(--sw-warning)]'
                    : 'bg-[var(--sw-income)]';

              return (
                <div key={item.budget.id} className="space-y-2">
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
                    <span className="sw-tabular text-[var(--sw-text-secondary)]">
                      <span className="font-semibold text-[var(--sw-text-primary)]">
                        {formatCurrency(item.actualExpenses)}
                      </span>{' '}
                      / {formatCurrency(item.budget.monthlyLimit)} (
                      {item.usagePercentage.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="relative h-2.5 w-full rounded-full bg-[var(--sw-surface-muted)]">
                    <div className="h-full w-full overflow-hidden rounded-full">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ease-[var(--sw-ease-polar)] ${barColor}`}
                        style={{
                          width: `${Math.min(100, Math.max(0, item.usagePercentage))}%`,
                        }}
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      title={`Today pace: ${Math.round(todayPacePercent)}% through ${monthLabel}`}
                      className="pointer-events-none absolute -top-1 -bottom-1 z-10 w-0.5 rounded-full bg-[var(--sw-text-primary)] opacity-75"
                      style={{ left: `${todayPacePercent}%` }}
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
