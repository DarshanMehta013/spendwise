import type {
  Budget,
  BudgetProgressItem,
  BudgetStatus,
  BudgetSummary,
  Transaction,
} from '@/types';

/**
 * Determines alert status from usage percentage:
 * - < 80%: normal
 * - >= 80% and < 100%: warning
 * - >= 100%: exceeded
 */
export function getBudgetStatus(usagePercentage: number): BudgetStatus {
  if (usagePercentage >= 100) return 'exceeded';
  if (usagePercentage >= 80) return 'warning';
  return 'normal';
}

/**
 * Computes actual category spending, remaining budget, usage percentage,
 * and alert status for each monthly budget using YYYY-MM string matching.
 */
export function computeBudgetProgress(
  budgets: Budget[],
  transactions: Transaction[],
  yearMonth: string,
): { items: BudgetProgressItem[]; summary: BudgetSummary } {
  const categoryExpenses = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (!tx.transactionDate.startsWith(yearMonth)) continue;

    const amount = Number(tx.amount) || 0;
    categoryExpenses.set(
      tx.category,
      (categoryExpenses.get(tx.category) ?? 0) + amount,
    );
  }

  let totalAllocated = 0;
  let totalSpent = 0;
  let warningCount = 0;
  let exceededCount = 0;

  const items: BudgetProgressItem[] = budgets.map((budget) => {
    const actualExpenses = categoryExpenses.get(budget.category) ?? 0;
    const remaining = budget.monthlyLimit - actualExpenses;
    const usagePercentage =
      budget.monthlyLimit > 0
        ? (actualExpenses / budget.monthlyLimit) * 100
        : 0;
    const status = getBudgetStatus(usagePercentage);

    totalAllocated += budget.monthlyLimit;
    totalSpent += actualExpenses;
    if (status === 'warning') warningCount += 1;
    if (status === 'exceeded') exceededCount += 1;

    return {
      budget,
      actualExpenses,
      remaining,
      usagePercentage,
      status,
    };
  });

  const totalRemaining = totalAllocated - totalSpent;
  const overallUsagePercentage =
    totalAllocated > 0 ? (totalSpent / totalAllocated) * 100 : 0;

  return {
    items,
    summary: {
      totalAllocated,
      totalSpent,
      totalRemaining,
      overallUsagePercentage,
      warningCount,
      exceededCount,
    },
  };
}
