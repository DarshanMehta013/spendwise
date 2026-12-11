import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import type { CategoryBreakdownItem } from '@/utils/financialCalculations';
import { formatCurrency } from '@/utils/format';

interface ExpenseCategoryChartProps {
  data: CategoryBreakdownItem[];
  monthLabel: string;
}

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

/**
 * Expense category breakdown donut chart powered by real monthly transactions.
 */
export function ExpenseCategoryChart({
  data,
  monthLabel,
}: ExpenseCategoryChartProps) {
  return (
    <Card className="flex flex-col p-5 sm:p-6 h-full">
      <div className="mb-4">
        <h2 className="font-display text-base font-bold tracking-tight text-[var(--sw-text-primary)]">
          Expense Breakdown
        </h2>
        <p className="text-xs text-[var(--sw-text-secondary)]">
          Spending by category · {monthLabel}
        </p>
      </div>

      {data.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
          <p className="text-sm font-medium text-[var(--sw-text-primary)]">
            No expenses in {monthLabel}
          </p>
          <p className="mt-1 max-w-xs text-xs text-[var(--sw-text-secondary)]">
            Record an expense this month to see your category distribution.
          </p>
        </div>
      ) : (
        <>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={84}
                  paddingAngle={2}
                >
                  {data.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={CATEGORY_CHART_TOKENS[idx % CATEGORY_CHART_TOKENS.length]}
                      stroke="#151515"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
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
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 max-h-52 divide-y divide-[var(--sw-border)] overflow-y-auto border-t border-[var(--sw-border)] pt-1 pr-1">
            {data.map((item, idx) => {
              const color =
                CATEGORY_CHART_TOKENS[idx % CATEGORY_CHART_TOKENS.length];
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-2 py-2 text-xs last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="truncate font-medium text-[var(--sw-text-primary)]">
                      {item.name}
                    </span>
                  </div>
                  <span className="shrink-0 sw-tabular font-medium text-[var(--sw-text-secondary)]">
                    <span className="text-[var(--sw-text-primary)] font-semibold">
                      {formatCurrency(item.value)}
                    </span>{' '}
                    <span className="text-[var(--sw-text-muted)]">
                      ({item.percentage.toFixed(0)}%)
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </Card>
  );
}
