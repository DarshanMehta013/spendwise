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
          <h2 className="text-base font-semibold">Monthly Financial Trend</h2>
          <p className="text-xs text-[var(--sw-text-secondary)]">
            Income vs. expenses over the last {data.length} months
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[var(--sw-text-secondary)]">
            <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--sw-text-secondary)]">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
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
              strokeDasharray="3 3"
              stroke="var(--sw-border)"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              tick={{ fill: '#8490A5', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#8490A5', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => {
                const sym = getActiveCurrencySymbol();
                return v >= 1000 ? `${sym}${(v / 1000).toFixed(1)}k` : `${sym}${v}`;
              }}
            />
            <Tooltip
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
            />
            <Line
              type="monotone"
              dataKey="income"
              name="Income"
              stroke="#14B8A6"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#14B8A6', strokeWidth: 0 }}
              activeDot={{ r: 5.5 }}
            />
            <Line
              type="monotone"
              dataKey="expenses"
              name="Expenses"
              stroke="#5145CD"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#5145CD', strokeWidth: 0 }}
              activeDot={{ r: 5.5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
