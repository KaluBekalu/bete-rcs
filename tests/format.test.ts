import { describe, expect, it } from 'vitest';
import { formatPrice, relativeDays, daysUntil } from '@/lib/format';

const DAY = 24 * 60 * 60 * 1000;

describe('formatPrice', () => {
  it('formats English with ETB prefix', () => {
    expect(formatPrice(18000, 'en')).toBe('ETB 18,000');
  });

  it('formats Amharic with ብር suffix', () => {
    expect(formatPrice(18000, 'am')).toMatch(/^18[,፣]000 ብር$/);
  });

  it('handles small amounts', () => {
    expect(formatPrice(500, 'en')).toBe('ETB 500');
  });
});

describe('daysUntil', () => {
  it('counts up for future dates', () => {
    expect(daysUntil(new Date(Date.now() + 3 * DAY + 1000))).toBe(4);
    expect(daysUntil(new Date(Date.now() + 0.5 * DAY))).toBe(1);
  });

  it('clamps past dates to zero', () => {
    expect(daysUntil(new Date(Date.now() - 2 * DAY))).toBe(0);
  });
});

describe('relativeDays', () => {
  it('says today for fresh dates', () => {
    expect(relativeDays(new Date(), 'en')).toBe('today');
  });

  it('says yesterday for one day ago', () => {
    expect(relativeDays(new Date(Date.now() - 1.2 * DAY), 'en')).toBe('yesterday');
  });

  it('switches to months after 30 days', () => {
    expect(relativeDays(new Date(Date.now() - 40 * DAY), 'en')).toBe('last month');
  });

  it('renders Amharic', () => {
    expect(relativeDays(new Date(Date.now() - 1.2 * DAY), 'am')).toBe('ትናንት');
  });
});
