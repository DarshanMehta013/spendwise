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
        <h2 className="text-base font-semibold">Expense Breakdown</h2>
        <p className="text-xs text-[var(--sw-text-secondary)]">
          Spending by category · {monthLabel}
        </p>
      </div>

      {data.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
          <p className="text-[0.875rem] font-medium text-[var(--sw-text-primary)]">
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
                  paddingAngle={3}
                >
                  {data.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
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
                  labelStyle={{ color: 'var(--sw-text-secondary)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 space-y-2">
            {data.slice(0, 5).map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate font-medium text-[var(--sw-text-primary)]">
                    {item.name}
                  </span>
                </div>
                <span className="text-[var(--sw-text-secondary)]">
                  {formatCurrency(item.value)} ({item.percentage.toFixed(0)}%)
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
