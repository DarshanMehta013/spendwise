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
 * 6-month income vs. expenses Neo-Brutalist trend chart powered by real PostgreSQL transactions.
 */
export function MonthlyTrendChart({ data }: MonthlyTrendChartProps) {
  return (
    <Card className="flex h-full flex-col p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold tracking-tight text-[var(--sw-text-primary)]">
            Monthly Financial Trend
          </h2>
          <p className="text-xs text-[var(--sw-text-secondary)]">
            Income vs. expenses (last 6 calendar months)
          </p>
        </div>

        <div className="flex items-center gap-4 font-mono text-[11px] font-bold uppercase tracking-wider">
          <span className="inline-flex items-center gap-1.5 text-[var(--sw-text-primary)]">
            <span className="h-2.5 w-2.5 rounded-sm border border-[#151515] bg-[var(--sw-chart-income)]" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--sw-text-primary)]">
            <span className="h-2.5 w-2.5 rounded-sm border border-[#151515] bg-[var(--sw-chart-expense)]" />
            Expenses
          </span>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 10, left: -12, bottom: 0 }}
          >
            <CartesianGrid
              stroke="var(--sw-chart-grid)"
              strokeDasharray="4 4"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              tick={{ fill: 'var(--sw-chart-axis)', fontSize: 11, fontWeight: 600 }}
              axisLine={{ stroke: '#151515', strokeWidth: 2 }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: 'var(--sw-chart-axis)', fontSize: 11, fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => {
                const sym = getActiveCurrencySymbol();
                return v >= 1000 ? `${sym}${(v / 1000).toFixed(1)}k` : `${sym}${v}`;
              }}
            />
            <Tooltip
              cursor={{ stroke: '#151515', strokeWidth: 1.5, strokeDasharray: '4 4' }}
              formatter={(value: number, name: string) => [
                formatCurrency(value),
                name,
              ]}
              contentStyle={{
                backgroundColor: '#F7F2E8',
                border: '2px solid #151515',
                color: '#151515',
                borderRadius: '0.625rem',
                boxShadow: '3px 3px 0px #151515',
                fontSize: '12px',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
                padding: '8px 12px',
              }}
              itemStyle={{ color: '#151515', fontWeight: 700 }}
              labelStyle={{ color: '#5c574f', fontWeight: 700, marginBottom: '2px' }}
            />
            <Area
              type="linear"
              dataKey="income"
              name="Income"
              stroke="var(--sw-chart-income)"
              strokeWidth={2.5}
              fill="var(--sw-chart-income)"
              fillOpacity={0.14}
              dot={{ r: 4, fill: 'var(--sw-chart-income)', stroke: '#151515', strokeWidth: 2 }}
              activeDot={{ r: 5.5, fill: 'var(--sw-chart-income)', stroke: '#151515', strokeWidth: 2 }}
            />
            <Area
              type="linear"
              dataKey="expenses"
              name="Expenses"
              stroke="var(--sw-chart-expense)"
              strokeWidth={2.5}
              fill="var(--sw-chart-expense)"
              fillOpacity={0.14}
              dot={{ r: 4, fill: 'var(--sw-chart-expense)', stroke: '#151515', strokeWidth: 2 }}
              activeDot={{ r: 5.5, fill: 'var(--sw-chart-expense)', stroke: '#151515', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
