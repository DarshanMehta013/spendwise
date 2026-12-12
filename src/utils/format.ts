import { format, parseISO } from 'date-fns';
import type { CurrencyCode, DateFormatPattern } from '@/types';

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
}

export const SUPPORTED_CURRENCIES: CurrencyOption[] = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (INR ₹)', locale: 'en-IN' },
  { code: 'USD', symbol: '$', label: 'US Dollar (USD $)', locale: 'en-US' },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR €)', locale: 'en-IE' },
  { code: 'GBP', symbol: '£', label: 'British Pound (GBP £)', locale: 'en-GB' },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (JPY ¥)', locale: 'ja-JP' },
  { code: 'CAD', symbol: 'C$', label: 'Canadian Dollar (CAD C$)', locale: 'en-CA' },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar (AUD A$)', locale: 'en-AU' },
  { code: 'SGD', symbol: 'S$', label: 'Singapore Dollar (SGD S$)', locale: 'en-SG' },
];

const SAMPLE_FORMAT_DATE = new Date();

export const SUPPORTED_DATE_FORMATS: {
  pattern: DateFormatPattern;
  label: string;
}[] = [
  { pattern: 'MMM d, yyyy', label: `MMM D, YYYY (${format(SAMPLE_FORMAT_DATE, 'MMM d, yyyy')})` },
  { pattern: 'dd/MM/yyyy', label: `DD/MM/YYYY (${format(SAMPLE_FORMAT_DATE, 'dd/MM/yyyy')})` },
  { pattern: 'MM/dd/yyyy', label: `MM/DD/YYYY (${format(SAMPLE_FORMAT_DATE, 'MM/dd/yyyy')})` },
  { pattern: 'yyyy-MM-dd', label: `YYYY-MM-DD (${format(SAMPLE_FORMAT_DATE, 'yyyy-MM-dd')})` },
];

let activeCurrency: CurrencyCode = 'INR';
let activeDateFormat: DateFormatPattern = 'MMM d, yyyy';

export function setActiveFormatPreferences(prefs: {
  currency: CurrencyCode;
  dateFormat: DateFormatPattern;
}): void {
  activeCurrency = prefs.currency;
  activeDateFormat = prefs.dateFormat;
}

export function getActiveCurrencySymbol(): string {
  return (
    SUPPORTED_CURRENCIES.find((c) => c.code === activeCurrency)?.symbol ?? '₹'
  );
}

/**
 * Formats a numeric amount using Intl.NumberFormat without converting values.
 */
export function formatCurrency(
  amount: number,
  currency: CurrencyCode = activeCurrency,
  locale?: string,
): string {
  const option = SUPPORTED_CURRENCIES.find((c) => c.code === currency);
  const resolvedLocale = locale ?? option?.locale ?? 'en-IN';

  return new Intl.NumberFormat(resolvedLocale, {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'JPY' ? 0 : 2,
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
  }).format(amount);
}

/**
 * Formats an ISO date string into the user's preferred date format.
 */
export function formatDate(
  isoDate: string,
  pattern: DateFormatPattern = activeDateFormat,
): string {
  return format(parseISO(isoDate), pattern);
}
