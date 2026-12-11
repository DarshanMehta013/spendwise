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
 * remaining budget, and category-wise progress bars.
 */
export function BudgetOverviewCard({
  budgetItems,
  budgetSummary,
  monthLabel,
}: BudgetOverviewCardProps) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--sw-secondary-soft)] text-[var(--sw-secondary-text)]">
            <PiggyBank className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold">Budget Overview</h2>
            <p className="text-xs text-[var(--sw-text-secondary)]">
              Monthly category limits · {monthLabel}
            </p>
          </div>
        </div>

        <Link
          to="/budgets"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sw-primary)] hover:underline"
        >
          <span>Manage budgets</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {budgetItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--sw-border-strong)] bg-[var(--sw-surface-muted)]/60 p-4 text-base text-[var(--sw-text-secondary)]">
          No budgets configured for {monthLabel}.{' '}
          <Link to="/budgets" className="font-semibold text-[var(--sw-primary)] hover:underline">
            Set category budgets
          </Link>{' '}
          to track spending limits here.
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sw-text-secondary)]">
                Total Allocated
              </p>
              <p className="mt-1 text-base font-bold tabular-nums">
                {formatCurrency(budgetSummary.totalAllocated)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sw-text-secondary)]">
                Total Spent
              </p>
              <p className="mt-1 text-base font-bold tabular-nums">
                {formatCurrency(budgetSummary.totalSpent)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sw-text-secondary)]">
                Remaining
              </p>
              <p
                className={`mt-1 text-base font-bold tabular-nums ${
                  budgetSummary.totalRemaining < 0
                    ? 'text-[var(--sw-danger)]'
                    : 'text-[var(--sw-success)]'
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
                  ? 'bg-[var(--sw-danger)]'
                  : item.status === 'warning'
                    ? 'bg-[var(--sw-warning)]'
                    : 'bg-[var(--sw-success)]';

              return (
                <div key={item.budget.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[var(--sw-text-primary)]">
                        {item.budget.category}
                      </span>
                      {item.status === 'exceeded' && (
                        <Badge tone="danger">Exceeded</Badge>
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
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--sw-surface-muted)] border border-[var(--sw-border)]">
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
