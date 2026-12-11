import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Calculator,
  Flame,
  PiggyBank,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { ExpenseCategoryChart } from '@/components/charts/ExpenseCategoryChart';
import { IncomeVsExpensesBarChart } from '@/components/charts/IncomeVsExpensesBarChart';
import { MonthlyTrendLineChart } from '@/components/charts/MonthlyTrendLineChart';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/StatCard';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  computeAnalyticsMetrics,
  type AnalyticsPeriod,
} from '@/utils/financialCalculations';
import { formatCurrency } from '@/utils/format';

const PERIOD_OPTIONS: { value: AnalyticsPeriod; label: string; title: string }[] = [
  { value: 'this_month', label: '1M', title: 'This Month' },
  { value: 'last_3_months', label: '3M', title: 'Last 3 Months' },
  { value: 'last_6_months', label: '6M', title: 'Last 6 Months' },
  { value: 'last_12_months', label: '1Y', title: 'Last 12 Months' },
  { value: 'all_time', label: 'All', title: 'All Time' },
];

const CATEGORY_CHART_TOKENS = [
  'var(--sw-chart-series-1)',
  'var(--sw-chart-series-2)',
  'var(--sw-chart-series-3)',
  'var(--sw-chart-series-4)',
  'var(--sw-chart-series-5)',
  'var(--sw-chart-series-6)',
  'var(--sw-chart-series-7)',
  'var(--sw-chart-series-8)',
];

export function AnalyticsPage() {
  const { transactions, isLoading, error, refresh } = useDashboardData();
  const [period, setPeriod] = useState<AnalyticsPeriod>('last_6_months');

  const analytics = useMemo(
    () => computeAnalyticsMetrics(transactions, period),
    [transactions, period],
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
      className="space-y-6"
    >
      {/* Header + Segmented Period Selector */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--sw-text-primary)] sm:text-3xl">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[var(--sw-text-secondary)]">
            Real-time financial insights and spending distribution for{' '}
            <span className="font-semibold text-[var(--sw-text-primary)]">
              {analytics.periodLabel}
            </span>
            .
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics date period"
          className="inline-flex flex-wrap items-center gap-1 self-start rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface)] p-1 lg:self-auto"
        >
          {PERIOD_OPTIONS.map((opt) => {
            const active = period === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                title={opt.title}
                onClick={() => setPeriod(opt.value)}
                aria-pressed={active}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold sw-tabular transition-colors duration-150 ease-[var(--sw-ease-polar)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)] ${
                  active
                    ? 'bg-[var(--sw-primary)] text-[var(--sw-primary-ink)]'
                    : 'text-[var(--sw-text-secondary)] hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="space-y-6" aria-busy="true">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} rounded="lg" className="h-32" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton rounded="lg" className="h-80" />
            <Skeleton rounded="lg" className="h-80" />
          </div>
          <div className="grid gap-6 lg:grid-cols-5">
            <Skeleton rounded="lg" className="h-80 lg:col-span-2" />
            <Skeleton rounded="lg" className="h-80 lg:col-span-3" />
          </div>
        </div>
      ) : error ? (
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]">
            <AlertCircle className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
            Unable to load analytics
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[var(--sw-text-secondary)]">
            {error}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void refresh()}
            className="mt-5"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </Card>
      ) : transactions.length === 0 ? (
        <Card variant="muted" className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--sw-accent-soft)] text-[var(--sw-accent)]">
            <BarChart3 className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[var(--sw-text-primary)]">
            No analytics data yet
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--sw-text-secondary)]">
            Add income and expense transactions to unlock category breakdowns,
            cashflow comparisons, and spending trends.
          </p>
          <Link to="/transactions" className="mt-6">
            <Button type="button">
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Go to Transactions</span>
            </Button>
          </Link>
        </Card>
      ) : (
        <>
          {/* Summary KPIs */}
          <section
            aria-label="Analytics summary metrics"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
          >
            <StatCard
              label="Total Income"
              value={formatCurrency(analytics.totalIncome)}
              subtitle={analytics.periodLabel}
              icon={<ArrowUpRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-income-soft)] text-[var(--sw-income)]"
            />
            <StatCard
              label="Total Expenses"
              value={formatCurrency(analytics.totalExpenses)}
              subtitle={analytics.periodLabel}
              icon={<ArrowDownRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]"
            />
            <StatCard
              label="Savings"
              value={formatCurrency(analytics.savings)}
              subtitle={
                analytics.savingsRate !== null
                  ? `${analytics.savingsRate.toFixed(1)}% savings rate`
                  : 'No income in period'
              }
              icon={<PiggyBank className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-accent-soft)] text-[var(--sw-accent)]"
            />
            <StatCard
              label="Top Category"
              value={
                analytics.highestCategory
                  ? analytics.highestCategory.name
                  : 'None'
              }
              subtitle={
                analytics.highestCategory
                  ? `${formatCurrency(analytics.highestCategory.value)} (${analytics.highestCategory.percentage.toFixed(1)}%)`
                  : 'No expenses in period'
              }
              icon={<Flame className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-warning-soft)] text-[var(--sw-warning)]"
            />
            <StatCard
              label="Avg Monthly Spend"
              value={formatCurrency(analytics.averageMonthlyExpenses)}
              subtitle={`Across ${analytics.periodLabel.toLowerCase()}`}
              icon={<Calculator className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-info-soft)] text-[var(--sw-info)]"
            />
          </section>

          {/* Line Chart & Bar Chart */}
          <section
            aria-label="Trend and comparison charts"
            className="grid gap-6 lg:grid-cols-2"
          >
            <div className="min-w-0">
              <MonthlyTrendLineChart data={analytics.monthlySeries} />
            </div>
            <div className="min-w-0">
              <IncomeVsExpensesBarChart data={analytics.monthlySeries} />
            </div>
          </section>

          {/* Donut Chart + Sorted Spending Distribution List */}
          <section
            aria-label="Category spending distribution"
            className="grid gap-6 lg:grid-cols-5"
          >
            <div className="min-w-0 lg:col-span-2">
              <ExpenseCategoryChart
                data={analytics.expenseBreakdown}
                monthLabel={analytics.periodLabel}
              />
            </div>

            <Card className="min-w-0 p-5 sm:p-6 lg:col-span-3">
              <div className="mb-5 flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
                    Spending Distribution
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--sw-text-secondary)]">
                    Category totals and share of expenses · {analytics.periodLabel}
                  </p>
                </div>
                {analytics.expenseBreakdown.length > 0 && (
                  <span className="text-xs font-semibold sw-tabular text-[var(--sw-text-muted)]">
                    {analytics.expenseBreakdown.length}{' '}
                    {analytics.expenseBreakdown.length === 1 ? 'category' : 'categories'}
                  </span>
                )}
              </div>

              {analytics.expenseBreakdown.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--sw-border)] bg-[var(--sw-surface-muted)] py-14 text-center">
                  <p className="text-sm font-semibold text-[var(--sw-text-primary)]">
                    No expense transactions in {analytics.periodLabel}
                  </p>
                  <p className="mt-1 text-xs text-[var(--sw-text-secondary)]">
                    Select a wider date range or add an expense transaction.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {analytics.expenseBreakdown.map((item, idx) => {
                    const color =
                      CATEGORY_CHART_TOKENS[idx % CATEGORY_CHART_TOKENS.length];
                    return (
                      <div key={item.name} className="space-y-2">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: color }}
                            />
                            <span className="truncate font-medium text-[var(--sw-text-primary)]">
                              {item.name}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-3 text-xs sw-tabular sm:text-sm">
                            <span className="font-semibold text-[var(--sw-text-primary)]">
                              {formatCurrency(item.value)}
                            </span>
                            <span className="w-12 text-right font-medium text-[var(--sw-text-secondary)]">
                              {item.percentage.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--sw-surface-muted)]">
                          <div
                            className="h-full rounded-full transition-all duration-300 ease-[var(--sw-ease-polar)]"
                            style={{
                              width: `${Math.min(100, item.percentage)}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </section>
        </>
      )}
    </motion.div>
  );
}
