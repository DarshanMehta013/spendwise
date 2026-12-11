import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import type { MonthlyTrendPoint } from '@/utils/financialCalculations';
import { formatCurrency, getActiveCurrencySymbol } from '@/utils/format';

interface MonthlyTrendLineChartProps {
  data: MonthlyTrendPoint[];
}

/**
 * Responsive Recharts LineChart displaying monthly income and expenses,
 * including zero-activity months.
 */
export function MonthlyTrendLineChart({ data }: MonthlyTrendLineChartProps) {
  return (
    <Card className="flex flex-col p-5 sm:p-6 h-full">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold tracking-tight text-[var(--sw-text-primary)]">
            Monthly Financial Trend
          </h2>
          <p className="text-xs text-[var(--sw-text-secondary)]">
            Income vs. expenses over the last {data.length} months
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium">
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
          <LineChart
            data={data}
            margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
          >
            <CartesianGrid
              stroke="var(--sw-chart-grid)"
              strokeDasharray="3 3"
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
              cursor={{ stroke: 'var(--sw-border-strong)', strokeDasharray: '3 3' }}
              formatter={(value: number, name: string) => [
                formatCurrency(value),
                name,
              ]}
              contentStyle={{
                backgroundColor: 'var(--sw-surface-elevated)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                border: '1px solid var(--sw-border)',
                color: 'var(--sw-text-primary)',
                borderRadius: '0.75rem',
                boxShadow: 'var(--sw-shadow-popover)',
                fontSize: '12px',
                fontVariantNumeric: 'tabular-nums',
                padding: '8px 12px',
              }}
              itemStyle={{ color: 'var(--sw-text-primary)', fontWeight: 600 }}
              labelStyle={{ color: 'var(--sw-text-secondary)', marginBottom: '2px' }}
            />
            <Line
              type="monotone"
              dataKey="income"
              name="Income"
              stroke="var(--sw-chart-income)"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: 'var(--sw-chart-income)', strokeWidth: 0 }}
              activeDot={{ r: 5.5 }}
            />
            <Line
              type="monotone"
              dataKey="expenses"
              name="Expenses"
              stroke="var(--sw-chart-expense)"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: 'var(--sw-chart-expense)', strokeWidth: 0 }}
              activeDot={{ r: 5.5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
