import { supabase } from '@/lib/supabase';
import type {
  ApiResult,
  PaginatedResult,
  Transaction,
  TransactionFiltersState,
  TransactionInput,
  TransactionType,
} from '@/types';

interface TransactionRow {
  id: string;
  user_id: string;
  amount: number | string;
  type: TransactionType;
  category: string;
  transaction_date: string;
  note: string | null;
  created_at: string;
  updated_at: string;
}

const TRANSACTION_COLUMNS =
  'id, user_id, amount, type, category, transaction_date, note, created_at, updated_at';

function mapTransactionRow(row: TransactionRow): Transaction {
  return {
    id: row.id,
    userId: row.user_id,
    amount: Number(row.amount),
    type: row.type,
    category: row.category,
    transactionDate: row.transaction_date,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parseOptionalAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function buildFilteredTransactionsQuery(
  userId: string,
  filters: TransactionFiltersState,
  includeExactCount: boolean,
) {
  if (!supabase) return null;

  let query = supabase
    .from('transactions')
    .select(
      TRANSACTION_COLUMNS,
      includeExactCount ? { count: 'exact' } : undefined,
    )
    .eq('user_id', userId);

  if (filters.type !== 'all') {
    query = query.eq('type', filters.type);
  }

  if (filters.category && filters.category !== 'all') {
    query = query.eq('category', filters.category);
  }

  if (filters.startDate) {
    query = query.gte('transaction_date', filters.startDate);
  }

  if (filters.endDate) {
    query = query.lte('transaction_date', filters.endDate);
  }

  const minAmount = parseOptionalAmount(filters.minAmount);
  if (minAmount !== null) {
    query = query.gte('amount', minAmount);
  }

  const maxAmount = parseOptionalAmount(filters.maxAmount);
  if (maxAmount !== null) {
    query = query.lte('amount', maxAmount);
  }

  const trimmedSearch = filters.search.trim();
  if (trimmedSearch) {
    const safeSearch = trimmedSearch.replace(/[%_,()]/g, ' ').trim();
    const numericCandidate = Number(trimmedSearch);
    const orClauses: string[] = [];

    if (safeSearch) {
      orClauses.push(`note.ilike.%${safeSearch}%`, `category.ilike.%${safeSearch}%`);
    }
    if (Number.isFinite(numericCandidate) && numericCandidate > 0) {
      orClauses.push(`amount.eq.${numericCandidate}`);
    }

    if (orClauses.length > 0) {
      query = query.or(orClauses.join(','));
    }
  }

  switch (filters.sortBy) {
    case 'oldest':
      query = query
        .order('transaction_date', { ascending: true })
        .order('created_at', { ascending: true });
      break;
    case 'highest_amount':
      query = query
        .order('amount', { ascending: false })
        .order('transaction_date', { ascending: false });
      break;
    case 'lowest_amount':
      query = query
        .order('amount', { ascending: true })
        .order('transaction_date', { ascending: false });
      break;
    case 'newest':
    default:
      query = query
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false });
      break;
  }

  return query;
}

export interface ListTransactionsParams {
  userId: string;
  page: number;
  pageSize: number;
  filters: TransactionFiltersState;
}

/**
 * Fetches paginated, filtered, and sorted user-scoped transactions (enforced by RLS).
 */
export async function listTransactions({
  userId,
  page,
  pageSize,
  filters,
}: ListTransactionsParams): Promise<ApiResult<PaginatedResult<Transaction>>> {
  const baseQuery = buildFilteredTransactionsQuery(userId, filters, true);
  if (!baseQuery) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error, count } = await baseQuery.range(from, to);

  if (error) {
    return { data: null, error: error.message };
  }

  const rows = (data ?? []) as TransactionRow[];
  return {
    data: {
      items: rows.map(mapTransactionRow),
      totalCount: count ?? 0,
      page,
      pageSize,
    },
    error: null,
  };
}

/**
 * Fetches all matching transactions for the authenticated user for CSV export.
 */
export async function listFilteredTransactionsForExport(
  userId: string,
  filters: TransactionFiltersState,
): Promise<ApiResult<Transaction[]>> {
  const baseQuery = buildFilteredTransactionsQuery(userId, filters, false);
  if (!baseQuery) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await baseQuery;

  if (error) {
    return { data: null, error: error.message };
  }

  const rows = (data ?? []) as TransactionRow[];
  return { data: rows.map(mapTransactionRow), error: null };
}

/**
 * Fetches all transactions for the authenticated user in a single query
 * for dashboard aggregations and analytics (enforced by RLS).
 */
export async function listAllUserTransactions(
  userId: string,
): Promise<ApiResult<Transaction[]>> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('transactions')
    .select(TRANSACTION_COLUMNS)
    .eq('user_id', userId)
    .order('transaction_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  const rows = (data ?? []) as TransactionRow[];
  return { data: rows.map(mapTransactionRow), error: null };
}

/**
 * Inserts a new transaction row for the authenticated user.
 */
export async function createTransaction(
  userId: string,
  input: TransactionInput,
): Promise<ApiResult<Transaction>> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: userId,
      amount: input.amount,
      type: input.type,
      category: input.category,
      transaction_date: input.transactionDate,
      note: input.note,
    })
    .select(TRANSACTION_COLUMNS)
    .single<TransactionRow>();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: mapTransactionRow(data), error: null };
}

/**
 * Updates an existing transaction owned by the authenticated user.
 */
export async function updateTransaction(
  userId: string,
  transactionId: string,
  input: TransactionInput,
): Promise<ApiResult<Transaction>> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('transactions')
    .update({
      amount: input.amount,
      type: input.type,
      category: input.category,
      transaction_date: input.transactionDate,
      note: input.note,
    })
    .eq('id', transactionId)
    .eq('user_id', userId)
    .select(TRANSACTION_COLUMNS)
    .single<TransactionRow>();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: mapTransactionRow(data), error: null };
}

/**
 * Deletes an existing transaction owned by the authenticated user.
 */
export async function deleteTransaction(
  userId: string,
  transactionId: string,
): Promise<ApiResult<null>> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', transactionId)
    .eq('user_id', userId);

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: null, error: null };
}
