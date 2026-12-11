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
  'var(--sw-chart-category-1)',
  'var(--sw-chart-category-2)',
  'var(--sw-chart-category-3)',
  'var(--sw-chart-category-4)',
  'var(--sw-chart-income)',
  'var(--sw-chart-expense)',
  'var(--sw-chart-ideal)',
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
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {/* Header + Period Selector */}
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
          className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-1"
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
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold tabular-nums transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)] ${
                  active
                    ? 'bg-[var(--sw-primary)] text-[var(--sw-primary-ink)]'
                    : 'text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)]'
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
              <div
                key={idx}
                className="h-32 animate-pulse rounded-[var(--sw-radius-lg)] bg-[var(--sw-surface-muted)]"
              />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="h-80 animate-pulse rounded-[var(--sw-radius-lg)] bg-[var(--sw-surface-muted)]" />
            <div className="h-80 animate-pulse rounded-[var(--sw-radius-lg)] bg-[var(--sw-surface-muted)]" />
          </div>
        </div>
      ) : error ? (
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]">
            <AlertCircle className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-[var(--sw-text-primary)]">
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
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--sw-primary-soft)] text-[var(--sw-primary-ink)] dark:text-[var(--sw-primary)]">
            <BarChart3 className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-[var(--sw-text-primary)]">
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
              iconBgClass="bg-[var(--sw-primary-soft)] text-[var(--sw-primary-ink)] dark:text-[var(--sw-primary)]"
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
            <MonthlyTrendLineChart data={analytics.monthlySeries} />
            <IncomeVsExpensesBarChart data={analytics.monthlySeries} />
          </section>

          {/* Donut Chart + Spending Distribution Table */}
          <section
            aria-label="Category spending distribution"
            className="grid gap-6 lg:grid-cols-5"
          >
            <div className="lg:col-span-2">
              <ExpenseCategoryChart
                data={analytics.expenseBreakdown}
                monthLabel={analytics.periodLabel}
              />
            </div>

            <Card variant="muted" className="p-5 sm:p-6 lg:col-span-3">
              <div className="mb-4">
                <h2 className="text-base font-semibold">
                  Spending Distribution
                </h2>
                <p className="text-xs text-[var(--sw-text-secondary)]">
                  Category totals and share of expenses · {analytics.periodLabel}
                </p>
              </div>

              {analytics.expenseBreakdown.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center">
                  <p className="text-sm font-medium text-[var(--sw-text-primary)]">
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
                      <div key={item.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className="h-3 w-3 shrink-0 rounded-full"
                              style={{ backgroundColor: color }}
                            />
                            <span className="truncate font-medium text-[var(--sw-text-primary)]">
                              {item.name}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-3 text-xs tabular-nums sm:text-sm">
                            <span className="font-semibold text-[var(--sw-text-primary)]">
                              {formatCurrency(item.value)}
                            </span>
                            <span className="w-12 text-right text-[var(--sw-text-secondary)]">
                              {item.percentage.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--sw-surface)]">
                          <div
                            className="h-full rounded-full transition-all duration-300"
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
