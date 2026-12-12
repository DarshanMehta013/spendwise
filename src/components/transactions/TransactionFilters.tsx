import { useState } from 'react';
import {
  ChevronDown,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DatePicker } from '@/components/ui/DatePicker';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { usePreferences } from '@/hooks/usePreferences';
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
import { SUPPORTED_CURRENCIES } from '@/utils/format';

interface TransactionFiltersProps {
  filters: TransactionFiltersState;
  onChange: (next: TransactionFiltersState) => void;
  onReset: () => void;
}

const TYPE_PILLS: { value: 'all' | TransactionType; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'expense', label: 'Expenses' },
  { value: 'income', label: 'Income' },
];

/**
 * Compact search + quick type pills + collapsible advanced filters with active count badge.
 */
export function TransactionFilters({
  filters,
  onChange,
  onReset,
}: TransactionFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const { preferences } = usePreferences();
  const currencySymbol =
    SUPPORTED_CURRENCIES.find((c) => c.code === preferences.defaultCurrency)
      ?.symbol ?? '₹';

  const categoryOptions =
    filters.type === 'income'
      ? INCOME_CATEGORIES
      : filters.type === 'expense'
        ? EXPENSE_CATEGORIES
        : ALL_CATEGORIES;

  const activeAdvancedCount = [
    filters.category !== 'all',
    filters.startDate !== '',
    filters.endDate !== '',
    filters.minAmount !== '',
    filters.maxAmount !== '',
    filters.sortBy !== 'newest',
  ].filter(Boolean).length;

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.type !== 'all' ||
    activeAdvancedCount > 0;

  return (
    <div className="space-y-3">
      {/* Compact Primary Row: Search + Quick Type Pills + Advanced Filters Toggle */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">
          <Input
            aria-label="Search transactions"
            placeholder="Search by note, category, or amount..."
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start">
          {/* Quick Type Pills */}
          <div
            role="group"
            aria-label="Filter by transaction type"
            className="inline-flex max-w-full items-center rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface-muted)] p-1"
          >
            {TYPE_PILLS.map((pill) => {
              const active = filters.type === pill.value;
              return (
                <button
                  key={pill.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChange({
                      ...filters,
                      type: pill.value,
                      category: 'all',
                    })
                  }
                  className={`h-8 rounded-lg px-3 text-xs font-bold transition-colors duration-150 ease-[var(--sw-ease-polar)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)] sm:px-3.5 ${
                    active
                      ? 'bg-[var(--sw-primary)] text-[var(--sw-primary-ink)]'
                      : 'text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {/* Collapsible Advanced Filters Button */}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={showAdvanced}
              aria-controls="advanced-transaction-filters"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="h-10 bg-[var(--sw-input-bg)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Filters</span>
              {activeAdvancedCount > 0 && (
                <Badge tone="primary" className="ml-0.5 sw-tabular">
                  {activeAdvancedCount}
                </Badge>
              )}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  showAdvanced ? 'rotate-180' : ''
                }`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </Button>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onReset}
                className="h-10 px-3"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden sm:inline">Clear</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Advanced Filters */}
      {showAdvanced && (
        <div
          id="advanced-transaction-filters"
          className="grid gap-3 border-t border-[var(--sw-border)] pt-3.5 sm:grid-cols-2 lg:grid-cols-12 lg:items-end"
        >
          <div className="min-w-0 lg:col-span-3">
            <Select
              id="filter-category"
              label="Category"
              value={filters.category}
              onValueChange={(nextCat) =>
                onChange({ ...filters, category: nextCat })
              }
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>

          <div className="min-w-0 lg:col-span-3">
            <Select
              id="filter-sort"
              label="Sort By"
              value={filters.sortBy}
              onValueChange={(nextSort) =>
                onChange({
                  ...filters,
                  sortBy: nextSort as TransactionSortOption,
                })
              }
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest_amount">Highest amount</option>
              <option value="lowest_amount">Lowest amount</option>
            </Select>
          </div>

          <div className="min-w-0 lg:col-span-3">
            <DatePicker
              id="filter-start-date"
              label="Start date"
              placeholder="Any start"
              clearable
              value={filters.startDate}
              onChange={(nextDate) =>
                onChange({ ...filters, startDate: nextDate })
              }
            />
          </div>

          <div className="min-w-0 lg:col-span-3">
            <DatePicker
              id="filter-end-date"
              label="End date"
              placeholder="Any end"
              clearable
              value={filters.endDate}
              onChange={(nextDate) =>
                onChange({ ...filters, endDate: nextDate })
              }
            />
          </div>

          <div className="min-w-0 lg:col-span-3">
            <Input
              label="Min amount"
              id="filter-min-amount"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              className="sw-tabular"
              value={filters.minAmount}
              onChange={(e) => onChange({ ...filters, minAmount: e.target.value })}
              leftIcon={
                <span className="text-sm font-semibold text-[var(--sw-text-muted)]">
                  {currencySymbol}
                </span>
              }
            />
          </div>

          <div className="min-w-0 lg:col-span-3">
            <Input
              label="Max amount"
              id="filter-max-amount"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="Any"
              className="sw-tabular"
              value={filters.maxAmount}
              onChange={(e) => onChange({ ...filters, maxAmount: e.target.value })}
              leftIcon={
                <span className="text-sm font-semibold text-[var(--sw-text-muted)]">
                  {currencySymbol}
                </span>
              }
            />
          </div>

          {hasActiveFilters && (
            <div className="sm:col-span-2 lg:col-span-6 flex justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={onReset}
                className="h-11 w-full sm:w-auto bg-[var(--sw-input-bg)]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Clear All Filters</span>
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
