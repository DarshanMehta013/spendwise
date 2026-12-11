import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import type { MonthlyTrendPoint } from '@/utils/financialCalculations';
import { formatCurrency, getActiveCurrencySymbol } from '@/utils/format';

interface IncomeVsExpensesBarChartProps {
  data: MonthlyTrendPoint[];
}

/**
 * Responsive Recharts BarChart comparing monthly income and expenses.
 */
export function IncomeVsExpensesBarChart({
  data,
}: IncomeVsExpensesBarChartProps) {
  return (
    <Card className="flex flex-col p-5 sm:p-6 h-full">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">Income vs Expenses</h2>
          <p className="text-xs text-[var(--sw-text-secondary)]">
            Side-by-side monthly comparison ({data.length} months)
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[var(--sw-text-secondary)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--sw-chart-income)]" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--sw-text-secondary)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--sw-chart-expense)]" />
            Expenses
          </span>
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
            barGap={6}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--sw-chart-grid)"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              tick={{ fill: 'var(--sw-chart-axis)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: 'var(--sw-chart-axis)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => {
                const sym = getActiveCurrencySymbol();
                return v >= 1000 ? `${sym}${(v / 1000).toFixed(1)}k` : `${sym}${v}`;
              }}
            />
            <Tooltip
              cursor={{ fill: 'var(--sw-chart-grid)' }}
              formatter={(value: number, name: string) => [
                formatCurrency(value),
                name,
              ]}
              contentStyle={{
                backgroundColor: 'var(--sw-surface)',
                borderColor: 'var(--sw-border)',
                color: 'var(--sw-text-primary)',
                borderRadius: '0.75rem',
                fontSize: '12px',
              }}
              itemStyle={{ color: 'var(--sw-text-primary)' }}
              labelStyle={{ color: 'var(--sw-text-secondary)' }}
            />
            <Bar
              dataKey="income"
              name="Income"
              fill="var(--sw-chart-income)"
              radius={[6, 6, 0, 0]}
              maxBarSize={28}
            />
            <Bar
              dataKey="expenses"
              name="Expenses"
              fill="var(--sw-chart-expense)"
              radius={[6, 6, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
