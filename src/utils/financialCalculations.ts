import { format, startOfMonth, subMonths } from 'date-fns';
import type { Transaction } from '@/types';

export interface CategoryBreakdownItem {
  name: string;
  value: number;
  percentage: number;
  color: string;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  month: string;
  income: number;
  expenses: number;
}

export interface DashboardMetrics {
  totalBalance: number;
  allTimeIncome: number;
  allTimeExpenses: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  savingsRate: number | null;
  currentMonthLabel: string;
  expenseBreakdown: CategoryBreakdownItem[];
  monthlyTrend: MonthlyTrendPoint[];
  recentTransactions: Transaction[];
}

const CHART_PALETTE = [
  '#E37E31',
  '#3D8613',
  '#EAAD7B',
  '#DC2626',
  '#66DF20',
  '#B05F1C',
  '#29590D',
  '#E06F1F',
  '#874312',
];

/**
 * Extracts `YYYY-MM` directly from a PostgreSQL DATE (`YYYY-MM-DD`) string
 * without constructing a UTC Date, preventing timezone-shift bugs.
 */
function getTransactionYearMonth(transactionDate: string): string {
  return transactionDate.slice(0, 7);
}

/**
 * Computes all dashboard financial metrics from real user transactions
 * using local calendar-month boundaries.
 */
export function computeDashboardMetrics(
  transactions: Transaction[],
  referenceDate: Date = new Date(),
): DashboardMetrics {
  const monthStart = startOfMonth(referenceDate);
  const currentYearMonth = format(monthStart, 'yyyy-MM');
  const currentMonthLabel = format(monthStart, 'MMMM yyyy');

  let allTimeIncome = 0;
  let allTimeExpenses = 0;
  let monthlyIncome = 0;
  let monthlyExpenses = 0;

  const monthlyCategoryTotals = new Map<string, number>();

  // Build 6-month trend buckets in local calendar time
  const trendBuckets = new Map<string, MonthlyTrendPoint>();
  for (let i = 5; i >= 0; i -= 1) {
    const targetMonth = subMonths(monthStart, i);
    const monthKey = format(targetMonth, 'yyyy-MM');
    trendBuckets.set(monthKey, {
      monthKey,
      month: format(targetMonth, 'MMM'),
      income: 0,
      expenses: 0,
    });
  }

  for (const tx of transactions) {
    const txYearMonth = getTransactionYearMonth(tx.transactionDate);
    const amount = Number(tx.amount) || 0;

    if (tx.type === 'income') {
      allTimeIncome += amount;
      if (txYearMonth === currentYearMonth) {
        monthlyIncome += amount;
      }
      const bucket = trendBuckets.get(txYearMonth);
      if (bucket) {
        bucket.income += amount;
      }
    } else {
      allTimeExpenses += amount;
      if (txYearMonth === currentYearMonth) {
        monthlyExpenses += amount;
        monthlyCategoryTotals.set(
          tx.category,
          (monthlyCategoryTotals.get(tx.category) ?? 0) + amount,
        );
      }
      const bucket = trendBuckets.get(txYearMonth);
      if (bucket) {
        bucket.expenses += amount;
      }
    }
  }

  const totalBalance = allTimeIncome - allTimeExpenses;

  const savingsRate =
    monthlyIncome > 0
      ? ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100
      : null;

  const expenseBreakdown: CategoryBreakdownItem[] = Array.from(
    monthlyCategoryTotals.entries(),
  )
    .sort((a, b) => b[1] - a[1])
    .map(([name, value], index) => ({
      name,
      value,
      percentage: monthlyExpenses > 0 ? (value / monthlyExpenses) * 100 : 0,
      color: CHART_PALETTE[index % CHART_PALETTE.length],
    }));

  return {
    totalBalance,
    allTimeIncome,
    allTimeExpenses,
    monthlyIncome,
    monthlyExpenses,
    savingsRate,
    currentMonthLabel,
    expenseBreakdown,
    monthlyTrend: Array.from(trendBuckets.values()),
    recentTransactions: transactions.slice(0, 5),
  };
}

export type AnalyticsPeriod =
  | 'this_month'
  | 'last_3_months'
  | 'last_6_months'
  | 'last_12_months'
  | 'all_time';

export interface AnalyticsMetrics {
  periodLabel: string;
  totalIncome: number;
  totalExpenses: number;
  savings: number;
  savingsRate: number | null;
  highestCategory: CategoryBreakdownItem | null;
  averageMonthlyExpenses: number;
  expenseBreakdown: CategoryBreakdownItem[];
  monthlySeries: MonthlyTrendPoint[];
  transactionCountInPeriod: number;
}

const PERIOD_LABELS: Record<AnalyticsPeriod, string> = {
  this_month: 'This Month',
  last_3_months: 'Last 3 Months',
  last_6_months: 'Last 6 Months',
  last_12_months: 'Last 12 Months',
  all_time: 'All Time',
};

function getPeriodMonthCount(
  period: AnalyticsPeriod,
  transactions: Transaction[],
  monthStart: Date,
): number {
  if (period === 'this_month') return 1;
  if (period === 'last_3_months') return 3;
  if (period === 'last_6_months') return 6;
  if (period === 'last_12_months') return 12;

  if (transactions.length === 0) return 1;
  let earliestYearMonth = format(monthStart, 'yyyy-MM');
  for (const tx of transactions) {
    const ym = getTransactionYearMonth(tx.transactionDate);
    if (/^\d{4}-\d{2}$/.test(ym) && ym < earliestYearMonth) {
      earliestYearMonth = ym;
    }
  }
  const [eYear, eMonth] = earliestYearMonth.split('-').map(Number);
  const currentYear = monthStart.getFullYear();
  const currentMonth = monthStart.getMonth() + 1;
  return Math.max(1, (currentYear - eYear) * 12 + (currentMonth - eMonth) + 1);
}

/**
 * Computes period-filtered analytics metrics and a 6- or 12-month series
 * (always including zero-activity months) from real user transactions.
 */
export function computeAnalyticsMetrics(
  transactions: Transaction[],
  period: AnalyticsPeriod,
  referenceDate: Date = new Date(),
): AnalyticsMetrics {
  const monthStart = startOfMonth(referenceDate);
  const currentYearMonth = format(monthStart, 'yyyy-MM');

  const filterMonths =
    period === 'this_month'
      ? 1
      : period === 'last_3_months'
        ? 3
        : period === 'last_6_months'
          ? 6
          : period === 'last_12_months'
            ? 12
            : null;

  const startYearMonth =
    filterMonths !== null
      ? format(subMonths(monthStart, filterMonths - 1), 'yyyy-MM')
      : null;

  const chartMonthSpan =
    period === 'last_12_months' || period === 'all_time' ? 12 : 6;

  const seriesBuckets = new Map<string, MonthlyTrendPoint>();
  for (let i = chartMonthSpan - 1; i >= 0; i -= 1) {
    const target = subMonths(monthStart, i);
    const key = format(target, 'yyyy-MM');
    seriesBuckets.set(key, {
      monthKey: key,
      month: format(target, chartMonthSpan === 12 ? 'MMM yy' : 'MMM'),
      income: 0,
      expenses: 0,
    });
  }

  let totalIncome = 0;
  let totalExpenses = 0;
  let transactionCountInPeriod = 0;
  const categoryTotals = new Map<string, number>();

  for (const tx of transactions) {
    const ym = getTransactionYearMonth(tx.transactionDate);
    const amount = Number(tx.amount) || 0;

    // Populate 6- or 12-month chart series
    const chartBucket = seriesBuckets.get(ym);
    if (chartBucket) {
      if (tx.type === 'income') {
        chartBucket.income += amount;
      } else {
        chartBucket.expenses += amount;
      }
    }

    // Filter transactions for period KPIs & expense breakdown
    const inPeriod =
      startYearMonth === null
        ? true
        : ym >= startYearMonth && ym <= currentYearMonth;

    if (!inPeriod) continue;

    transactionCountInPeriod += 1;
    if (tx.type === 'income') {
      totalIncome += amount;
    } else {
      totalExpenses += amount;
      categoryTotals.set(
        tx.category,
        (categoryTotals.get(tx.category) ?? 0) + amount,
      );
    }
  }

  const savings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? (savings / totalIncome) * 100 : null;

  const expenseBreakdown: CategoryBreakdownItem[] = Array.from(
    categoryTotals.entries(),
  )
    .sort((a, b) => b[1] - a[1])
    .map(([name, value], index) => ({
      name,
      value,
      percentage: totalExpenses > 0 ? (value / totalExpenses) * 100 : 0,
      color: CHART_PALETTE[index % CHART_PALETTE.length],
    }));

  const monthDivisor = getPeriodMonthCount(period, transactions, monthStart);
  const averageMonthlyExpenses = totalExpenses / monthDivisor;

  return {
    periodLabel: PERIOD_LABELS[period],
    totalIncome,
    totalExpenses,
    savings,
    savingsRate,
    highestCategory: expenseBreakdown[0] ?? null,
    averageMonthlyExpenses,
    expenseBreakdown,
    monthlySeries: Array.from(seriesBuckets.values()),
    transactionCountInPeriod,
  };
}
