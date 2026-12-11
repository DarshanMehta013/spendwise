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
          <h2 className="font-display text-base font-bold tracking-tight text-[var(--sw-text-primary)]">
            Income vs Expenses
          </h2>
          <p className="text-xs text-[var(--sw-text-secondary)]">
            Side-by-side monthly comparison ({data.length} months)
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

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
            barGap={6}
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
              cursor={{ fill: 'var(--sw-surface-muted)', opacity: 0.7 }}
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
            <Bar
              dataKey="income"
              name="Income"
              fill="var(--sw-chart-income)"
              stroke="#151515"
              strokeWidth={2}
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
            <Bar
              dataKey="expenses"
              name="Expenses"
              fill="var(--sw-chart-expense)"
              stroke="#151515"
              strokeWidth={2}
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
