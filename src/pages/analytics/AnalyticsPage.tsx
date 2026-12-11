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

const PERIOD_OPTIONS: { value: AnalyticsPeriod; label: string }[] = [
  { value: 'this_month', label: 'This Month' },
  { value: 'last_3_months', label: '3 Months' },
  { value: 'last_6_months', label: '6 Months' },
  { value: 'last_12_months', label: '12 Months' },
  { value: 'all_time', label: 'All Time' },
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
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Analytics
          </h1>
          <p className="text-[0.875rem] text-[var(--sw-text-secondary)]">
            Real-time financial insights and spending distribution for{' '}
            <span className="font-medium text-[var(--sw-text-primary)]">
              {analytics.periodLabel}
            </span>
            .
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics date period"
          className="inline-flex flex-wrap gap-1 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-1"
        >
          {PERIOD_OPTIONS.map((opt) => {
            const active = period === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPeriod(opt.value)}
                aria-pressed={active}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--sw-primary)] text-[#FCF1E9] shadow-xs'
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
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sw-danger-soft)] text-[var(--sw-danger)]">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold">Unable to load analytics</h2>
          <p className="mt-1.5 max-w-md text-[0.875rem] text-[var(--sw-text-secondary)]">
            {error}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void refresh()}
            className="mt-5"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </Card>
      ) : transactions.length === 0 ? (
        <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sw-primary-soft)] text-[var(--sw-primary)]">
            <BarChart3 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold">No analytics data yet</h2>
          <p className="mt-2 max-w-md text-[0.875rem] leading-relaxed text-[var(--sw-text-secondary)]">
            Add income and expense transactions to unlock category breakdowns,
            cashflow comparisons, and spending trends.
          </p>
          <Link to="/transactions" className="mt-6">
            <Button type="button">
              <Plus className="h-4 w-4" aria-hidden="true" />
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
              icon={<ArrowUpRight className="h-5 w-5" aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-success-soft)] text-[var(--sw-success)]"
            />
            <StatCard
              label="Total Expenses"
              value={formatCurrency(analytics.totalExpenses)}
              subtitle={analytics.periodLabel}
              icon={<ArrowDownRight className="h-5 w-5" aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-danger-soft)] text-[var(--sw-danger)]"
            />
            <StatCard
              label="Savings"
              value={formatCurrency(analytics.savings)}
              subtitle={
                analytics.savingsRate !== null
                  ? `${analytics.savingsRate.toFixed(1)}% savings rate`
                  : 'No income in period'
              }
              icon={<PiggyBank className="h-5 w-5" aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-secondary-soft)] text-[var(--sw-secondary-text)]"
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
              icon={<Flame className="h-5 w-5" aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-warning-soft)] text-[var(--sw-warning)]"
            />
            <StatCard
              label="Avg Monthly Spend"
              value={formatCurrency(analytics.averageMonthlyExpenses)}
              subtitle={`Across ${analytics.periodLabel.toLowerCase()}`}
              icon={<Calculator className="h-5 w-5" aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-primary-soft)] text-[var(--sw-primary)]"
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
                  <p className="text-[0.875rem] font-medium">
                    No expense transactions in {analytics.periodLabel}
                  </p>
                  <p className="mt-1 text-xs text-[var(--sw-text-secondary)]">
                    Select a wider date range or add an expense transaction.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {analytics.expenseBreakdown.map((item) => (
                    <div key={item.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[0.875rem]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="font-medium truncate">
                            {item.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 text-xs sm:text-[0.875rem] tabular-nums">
                          <span className="font-semibold">
                            {formatCurrency(item.value)}
                          </span>
                          <span className="w-12 text-right text-[var(--sw-text-secondary)]">
                            {item.percentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--sw-surface)] border border-[var(--sw-border)]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, item.percentage)}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>
        </>
      )}
    </motion.div>
  );
}
