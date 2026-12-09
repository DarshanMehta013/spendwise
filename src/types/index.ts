export type ThemeMode = 'light' | 'dark' | 'system';

export type ResolvedTheme = 'light' | 'dark';

export type CurrencyCode =
  | 'INR'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'JPY'
  | 'CAD'
  | 'AUD'
  | 'SGD';

export type DateFormatPattern =
  | 'MMM d, yyyy'
  | 'dd/MM/yyyy'
  | 'MM/dd/yyyy'
  | 'yyyy-MM-dd';

export type TransactionType = 'income' | 'expense';

export type AccountType = 'checking' | 'savings' | 'credit' | 'investment' | 'cash';

export type BudgetPeriod = 'weekly' | 'monthly' | 'yearly';

export interface UserPreferences {
  defaultCurrency: CurrencyCode;
  dateFormat: DateFormatPattern;
  themePreference: ThemeMode;
  showBudgetOverview: boolean;
  showRecentTransactions: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  defaultCurrency: CurrencyCode;
  dateFormat: DateFormatPattern;
  themePreference: ThemeMode;
  showBudgetOverview: boolean;
  showRecentTransactions: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialAccount {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  currency: string;
  balance: number;
  institution: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
  isDefault: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: TransactionType;
  category: string;
  transactionDate: string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionInput {
  amount: number;
  type: TransactionType;
  category: string;
  transactionDate: string;
  note: string | null;
}

export type TransactionSortOption =
  | 'newest'
  | 'oldest'
  | 'highest_amount'
  | 'lowest_amount';

export interface TransactionFiltersState {
  search: string;
  type: 'all' | TransactionType;
  category: string;
  startDate: string;
  endDate: string;
  minAmount: string;
  maxAmount: string;
  sortBy: TransactionSortOption;
}

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export type BudgetStatus = 'normal' | 'warning' | 'exceeded';

export interface Budget {
  id: string;
  userId: string;
  category: string;
  monthlyLimit: number;
  month: string;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetInput {
  category: string;
  monthlyLimit: number;
  month: string;
}

export interface BudgetProgressItem {
  budget: Budget;
  actualExpenses: number;
  remaining: number;
  usagePercentage: number;
  status: BudgetStatus;
}

export interface BudgetSummary {
  totalAllocated: number;
  totalSpent: number;
  totalRemaining: number;
  overallUsagePercentage: number;
  warningCount: number;
  exceededCount: number;
}

export interface ApiResult<T> {
  data: T | null;
  error: string | null;
}
