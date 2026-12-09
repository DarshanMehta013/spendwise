import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import type { MonthlyTrendPoint } from '@/utils/financialCalculations';
import { formatCurrency, getActiveCurrencySymbol } from '@/utils/format';

interface MonthlyTrendChartProps {
  data: MonthlyTrendPoint[];
}

/**
 * 6-month income vs. expenses trend chart powered by real PostgreSQL transactions.
 */
export function MonthlyTrendChart({ data }: MonthlyTrendChartProps) {
  return (
    <Card className="flex flex-col p-5 sm:p-6 h-full">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">Monthly Financial Trend</h2>
          <p className="text-xs text-[var(--sw-text-secondary)]">
            Income vs. expenses (last 6 calendar months)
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

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
          >
            <defs>
              <linearGradient id="swIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#14B8A6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="swExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#5145CD" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#5145CD" stopOpacity={0} />
              </linearGradient>
            </defs>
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
            <Area
              type="monotone"
              dataKey="income"
              name="Income"
              stroke="#14B8A6"
              strokeWidth={2.2}
              fill="url(#swIncomeGrad)"
            />
            <Area
              type="monotone"
              dataKey="expenses"
              name="Expenses"
              stroke="#5145CD"
              strokeWidth={2.2}
              fill="url(#swExpenseGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
