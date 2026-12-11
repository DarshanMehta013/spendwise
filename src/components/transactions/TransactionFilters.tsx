import { Calendar, DollarSign, Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type {
  TransactionFiltersState,
  TransactionSortOption,
  TransactionType,
} from '@/types';
import {
  ALL_CATEGORIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from '@/utils/categories';

interface TransactionFiltersProps {
  filters: TransactionFiltersState;
  onChange: (next: TransactionFiltersState) => void;
  onReset: () => void;
}

/**
 * Advanced search, date range, amount range, type, category, and sorting controls.
 */
export function TransactionFilters({
  filters,
  onChange,
  onReset,
}: TransactionFiltersProps) {
  const categoryOptions =
    filters.type === 'income'
      ? INCOME_CATEGORIES
      : filters.type === 'expense'
        ? EXPENSE_CATEGORIES
        : ALL_CATEGORIES;

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    filters.startDate !== '' ||
    filters.endDate !== '' ||
    filters.minAmount !== '' ||
    filters.maxAmount !== '' ||
    filters.sortBy !== 'newest';

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
        <div className="sm:col-span-2 lg:col-span-4">
          <Input
            aria-label="Search transactions"
            placeholder="Search by note, category, or amount..."
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="filter-type"
            className="mb-1.5 block text-xs font-medium text-[var(--sw-text-secondary)]"
          >
            Type
          </label>
          <select
            id="filter-type"
            value={filters.type}
            onChange={(e) => {
              const nextType = e.target.value as 'all' | TransactionType;
              onChange({
                ...filters,
                type: nextType,
                category: 'all',
              });
            }}
            className="h-11 w-full rounded-xl border border-[var(--sw-border-strong)] bg-[var(--sw-surface)] px-3.5 text-[0.875rem] text-[var(--sw-text-primary)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="all">All Types</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
          </select>
        </div>

        <div className="lg:col-span-3">
          <label
            htmlFor="filter-category"
            className="mb-1.5 block text-xs font-medium text-[var(--sw-text-secondary)]"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="h-11 w-full rounded-xl border border-[var(--sw-border-strong)] bg-[var(--sw-surface)] px-3.5 text-[0.875rem] text-[var(--sw-text-primary)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="all">All Categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <label
            htmlFor="filter-sort"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--sw-text-secondary)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sort By</span>
          </label>
          <select
            id="filter-sort"
            value={filters.sortBy}
            onChange={(e) =>
              onChange({
                ...filters,
                sortBy: e.target.value as TransactionSortOption,
              })
            }
            className="h-11 w-full rounded-xl border border-[var(--sw-border-strong)] bg-[var(--sw-surface)] px-3.5 text-[0.875rem] text-[var(--sw-text-primary)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="highest_amount">Highest amount</option>
            <option value="lowest_amount">Lowest amount</option>
          </select>
        </div>
      </div>

      {/* Date Range & Amount Range */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-3">
          <Input
            label="Start date"
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
            leftIcon={<Calendar className="h-4 w-4" />}
          />
        </div>

        <div className="lg:col-span-3">
          <Input
            label="End date"
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
            leftIcon={<Calendar className="h-4 w-4" />}
          />
        </div>

        <div className="lg:col-span-2">
          <Input
            label="Min amount"
            id="filter-min-amount"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="0.00"
            value={filters.minAmount}
            onChange={(e) => onChange({ ...filters, minAmount: e.target.value })}
            leftIcon={<DollarSign className="h-4 w-4" />}
          />
        </div>

        <div className="lg:col-span-2">
          <Input
            label="Max amount"
            id="filter-max-amount"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="Any"
            value={filters.maxAmount}
            onChange={(e) => onChange({ ...filters, maxAmount: e.target.value })}
            leftIcon={<DollarSign className="h-4 w-4" />}
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-2 flex justify-end">
          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              onClick={onReset}
              className="h-11 w-full"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Clear All</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
