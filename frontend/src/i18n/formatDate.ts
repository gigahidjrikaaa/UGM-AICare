import { format, type Locale as DateFnsLocale } from 'date-fns';
import { enUS, id as idLocale } from 'date-fns/locale';

export type SupportedLocale = 'en' | 'id';
export type DateInput = Date | string | number;

const DATE_FNS_LOCALES: Record<SupportedLocale, DateFnsLocale> = {
  id: idLocale,
  en: enUS,
};

const INTL_LOCALES: Record<SupportedLocale, string> = {
  id: 'id-ID',
  en: 'en-US',
};

function toValidDate(value: DateInput): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function getDateFnsLocale(locale: SupportedLocale = 'id'): DateFnsLocale {
  return DATE_FNS_LOCALES[locale];
}

export function getIntlLocale(locale: SupportedLocale = 'id'): string {
  return INTL_LOCALES[locale];
}

/**
 * Formats a date using `date-fns` when a pattern string is provided,
 * otherwise uses `Intl.DateTimeFormat` with the requested locale.
 */
export function formatDate(
  value: DateInput,
  locale: SupportedLocale = 'id',
  pattern?: string,
): string {
  const date = toValidDate(value);
  if (!date) return '';
  if (pattern) {
    return format(date, pattern, { locale: getDateFnsLocale(locale) });
  }
  return new Intl.DateTimeFormat(getIntlLocale(locale), { dateStyle: 'medium' }).format(date);
}

/**
 * Formats a date and time using `Intl.DateTimeFormat` with the requested locale.
 */
export function formatDateTime(
  value: DateInput,
  locale: SupportedLocale = 'id',
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' },
): string {
  const date = toValidDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat(getIntlLocale(locale), options).format(date);
}

/**
 * Formats the calendar year for a date in the requested locale.
 */
export function formatYear(
  value: DateInput = new Date(),
  locale: SupportedLocale = 'id',
): string {
  return formatDate(value, locale, 'yyyy');
}
