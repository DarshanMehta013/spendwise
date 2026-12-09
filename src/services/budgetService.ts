import { supabase } from '@/lib/supabase';
import type { ApiResult, Budget, BudgetInput } from '@/types';

interface BudgetRow {
  id: string;
  user_id: string;
  category: string;
  monthly_limit: number | string;
  month: string;
  created_at: string;
  updated_at: string;
}

const BUDGET_COLUMNS =
  'id, user_id, category, monthly_limit, month, created_at, updated_at';

function mapBudgetRow(row: BudgetRow): Budget {
  return {
    id: row.id,
    userId: row.user_id,
    category: row.category,
    monthlyLimit: Number(row.monthly_limit),
    month: row.month,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function formatBudgetDbError(code: string | undefined, message: string): string {
  if (code === '23505') {
    return 'A budget for this category already exists for the selected month.';
  }
  return message;
}

/**
 * Fetches all budgets for the authenticated user for a given month (`YYYY-MM-01`).
 */
export async function listBudgetsByMonth(
  userId: string,
  monthFirstDay: string,
): Promise<ApiResult<Budget[]>> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('budgets')
    .select(BUDGET_COLUMNS)
    .eq('user_id', userId)
    .eq('month', monthFirstDay)
    .order('category', { ascending: true });

  if (error) {
    return { data: null, error: error.message };
  }

  const rows = (data ?? []) as BudgetRow[];
  return { data: rows.map(mapBudgetRow), error: null };
}

/**
 * Creates a monthly category budget for the authenticated user.
 */
export async function createBudget(
  userId: string,
  input: BudgetInput,
): Promise<ApiResult<Budget>> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('budgets')
    .insert({
      user_id: userId,
      category: input.category,
      monthly_limit: input.monthlyLimit,
      month: input.month,
    })
    .select(BUDGET_COLUMNS)
    .single<BudgetRow>();

  if (error) {
    return { data: null, error: formatBudgetDbError(error.code, error.message) };
  }

  return { data: mapBudgetRow(data), error: null };
}

/**
 * Updates an existing budget owned by the authenticated user.
 */
export async function updateBudget(
  userId: string,
  budgetId: string,
  input: Pick<BudgetInput, 'category' | 'monthlyLimit'>,
): Promise<ApiResult<Budget>> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('budgets')
    .update({
      category: input.category,
      monthly_limit: input.monthlyLimit,
    })
    .eq('id', budgetId)
    .eq('user_id', userId)
    .select(BUDGET_COLUMNS)
    .single<BudgetRow>();

  if (error) {
    return { data: null, error: formatBudgetDbError(error.code, error.message) };
  }

  return { data: mapBudgetRow(data), error: null };
}

/**
 * Deletes an existing budget owned by the authenticated user.
 */
export async function deleteBudget(
  userId: string,
  budgetId: string,
): Promise<ApiResult<null>> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { error } = await supabase
    .from('budgets')
    .delete()
    .eq('id', budgetId)
    .eq('user_id', userId);

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: null, error: null };
}
