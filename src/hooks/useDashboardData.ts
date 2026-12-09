import { useCallback, useEffect, useMemo, useState } from 'react';
import { format, startOfMonth } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';
import { listBudgetsByMonth } from '@/services/budgetService';
import { listAllUserTransactions } from '@/services/transactionService';
import type {
  Budget,
  BudgetProgressItem,
  BudgetSummary,
  Transaction,
} from '@/types';
import { computeBudgetProgress } from '@/utils/budgetCalculations';
import {
  computeDashboardMetrics,
  type DashboardMetrics,
} from '@/utils/financialCalculations';

export interface UseDashboardDataResult {
  transactions: Transaction[];
  metrics: DashboardMetrics;
  budgetItems: BudgetProgressItem[];
  budgetSummary: BudgetSummary;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

/**
 * Fetches the authenticated user's transactions and current-month budgets
 * in parallel and derives memoized calendar-month summaries.
 */
export function useDashboardData(): UseDashboardDataResult {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const monthStart = startOfMonth(new Date());
  const currentMonthFirstDay = format(monthStart, 'yyyy-MM-01');
  const currentYearMonth = format(monthStart, 'yyyy-MM');

  const refresh = useCallback(async () => {
    if (!user) {
      setTransactions([]);
      setBudgets([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const [txRes, budgetsRes] = await Promise.all([
      listAllUserTransactions(user.id),
      listBudgetsByMonth(user.id, currentMonthFirstDay),
    ]);

    if (txRes.error || !txRes.data) {
      setError(txRes.error ?? 'Failed to load financial data.');
      setIsLoading(false);
      return;
    }

    if (budgetsRes.error) {
      setError(budgetsRes.error);
      setIsLoading(false);
      return;
    }

    setTransactions(txRes.data);
    setBudgets(budgetsRes.data ?? []);
    setIsLoading(false);
  }, [user, currentMonthFirstDay]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const metrics = useMemo(
    () => computeDashboardMetrics(transactions),
    [transactions],
  );

  const { items: budgetItems, summary: budgetSummary } = useMemo(
    () => computeBudgetProgress(budgets, transactions, currentYearMonth),
    [budgets, transactions, currentYearMonth],
  );

  return {
    transactions,
    metrics,
    budgetItems,
    budgetSummary,
    isLoading,
    error,
    refresh,
  };
}
