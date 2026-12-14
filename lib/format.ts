export function formatPrice(priceEtb: number, locale: string): string {
  const n = new Intl.NumberFormat(locale === 'am' ? 'am-ET' : 'en-ET').format(priceEtb);
  return locale === 'am' ? `${n} ብር` : `ETB ${n}`;
}

const DAY = 24 * 60 * 60 * 1000;

export function daysUntil(date: Date): number {
  return Math.max(0, Math.ceil((date.getTime() - Date.now()) / DAY));
}

export function relativeDays(date: Date, locale: string): string {
  const days = Math.floor((Date.now() - date.getTime()) / DAY);
  const rtf = new Intl.RelativeTimeFormat(locale === 'am' ? 'am' : 'en', { numeric: 'auto' });
  if (days < 1) return rtf.format(0, 'day');
  if (days < 30) return rtf.format(-days, 'day');
  return rtf.format(-Math.floor(days / 30), 'month');
}
