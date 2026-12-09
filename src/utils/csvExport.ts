import { format } from 'date-fns';
import type { Transaction, TransactionFiltersState } from '@/types';

const FORMULA_PREFIX_REGEX = /^[\t\r\n ]*[=+\-@]/;

/**
 * Neutralizes spreadsheet formula injection (OWASP CSV injection) and applies
 * RFC 4180 CSV escaping for text fields.
 */
export function sanitizeAndEscapeCsvField(value: string): string {
  const normalized = value.replace(/\r\n|\r|\n/g, ' ');
  const safeValue =
    FORMULA_PREFIX_REGEX.test(normalized) ||
    normalized.startsWith('\t') ||
    normalized.startsWith('\r')
      ? `'${normalized}`
      : normalized;

  if (/[",]/.test(safeValue)) {
    return `"${safeValue.replace(/"/g, '""')}"`;
  }

  return safeValue;
}

/**
 * Builds a deterministic, RFC 4180-compliant CSV string from transactions.
 */
export function buildTransactionsCsv(transactions: Transaction[]): string {
  const headers = [
    'Transaction Date',
    'Transaction Type',
    'Category',
    'Amount',
    'Note',
  ];

  const rows = transactions.map((tx) => [
    sanitizeAndEscapeCsvField(tx.transactionDate),
    sanitizeAndEscapeCsvField(tx.type),
    sanitizeAndEscapeCsvField(tx.category),
    tx.amount.toFixed(2),
    sanitizeAndEscapeCsvField(tx.note ?? ''),
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

/**
 * Generates a descriptive CSV filename reflecting active date filters or today's date.
 */
export function buildTransactionsCsvFilename(
  filters: TransactionFiltersState,
): string {
  if (filters.startDate && filters.endDate) {
    return `spendwise-transactions-${filters.startDate}_to_${filters.endDate}.csv`;
  }
  if (filters.startDate) {
    return `spendwise-transactions-from-${filters.startDate}.csv`;
  }
  if (filters.endDate) {
    return `spendwise-transactions-until-${filters.endDate}.csv`;
  }
  return `spendwise-transactions-${format(new Date(), 'yyyy-MM-dd')}.csv`;
}

/**
 * Triggers a browser download of the given transactions as a UTF-8 CSV file.
 */
export function downloadTransactionsCsv(
  transactions: Transaction[],
  filters: TransactionFiltersState,
): void {
  const csvContent = buildTransactionsCsv(transactions);
  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', buildTransactionsCsvFilename(filters));
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
