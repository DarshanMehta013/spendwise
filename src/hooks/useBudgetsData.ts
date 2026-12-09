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

export interface UseBudgetsDataResult {
  budgets: Budget[];
  items: BudgetProgressItem[];
  summary: BudgetSummary;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

/**
 * Fetches monthly budgets and user transactions in parallel for the selected month.
 */
export function useBudgetsData(selectedMonth: Date): UseBudgetsDataResult {
  const { user } = useAuth();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const monthStart = startOfMonth(selectedMonth);
  const monthFirstDay = format(monthStart, 'yyyy-MM-01');
  const yearMonth = format(monthStart, 'yyyy-MM');

  const refresh = useCallback(async () => {
    if (!user) {
      setBudgets([]);
      setTransactions([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const [budgetsRes, txRes] = await Promise.all([
      listBudgetsByMonth(user.id, monthFirstDay),
      listAllUserTransactions(user.id),
    ]);

    if (budgetsRes.error) {
      setError(budgetsRes.error);
      setIsLoading(false);
      return;
    }

    if (txRes.error) {
      setError(txRes.error);
      setIsLoading(false);
      return;
    }

    setBudgets(budgetsRes.data ?? []);
    setTransactions(txRes.data ?? []);
    setIsLoading(false);
  }, [user, monthFirstDay]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const { items, summary } = useMemo(
    () => computeBudgetProgress(budgets, transactions, yearMonth),
    [budgets, transactions, yearMonth],
  );

  return {
    budgets,
    items,
    summary,
    isLoading,
    error,
    refresh,
  };
}
