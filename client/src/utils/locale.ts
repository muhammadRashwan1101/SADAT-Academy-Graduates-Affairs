export type AppLocale = 'ar' | 'en';

function resolveIntlLocale(lang: AppLocale): string {
  return lang === 'ar' ? 'ar-EG-u-ca-gregory' : 'en-US';
}

export function formatDate(
  value: string | number | Date | null | undefined,
  lang: AppLocale,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' }
): string {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat(resolveIntlLocale(lang), {
    calendar: 'gregory',
    ...options,
  }).format(d);
}

export function formatDateTime(
  value: string | number | Date | null | undefined,
  lang: AppLocale
): string {
  return formatDate(value, lang, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatNumber(value: number | string | null | undefined, lang: AppLocale): string {
  const num = Number(value);
  if (value === null || value === undefined || Number.isNaN(num)) return '0';
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US').format(num);
}

export function formatCurrency(amount: number | string | null | undefined, lang: AppLocale): string {
  const num = Number(amount);
  const safe = Number.isNaN(num) ? 0 : num;
  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(safe);
  return lang === 'ar' ? `${formatted} ج.م` : `${formatted} EGP`;
}
