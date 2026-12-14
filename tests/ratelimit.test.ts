import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const headerStore = new Map<string, string>();
vi.mock('next/headers', () => ({
  headers: async () => ({ get: (k: string) => headerStore.get(k) ?? null }),
}));

import { rateLimit, checkLimit, recordFailure, clientIp } from '@/lib/ratelimit';

describe('rateLimit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    delete process.env.RATE_LIMIT_DISABLED;
  });
  afterEach(() => vi.useRealTimers());

  it('allows up to the limit, then blocks', () => {
    const key = `t-${Date.now()}-a`;
    for (let i = 0; i < 5; i++) expect(rateLimit(key, 5, 60_000)).toBe(true);
    expect(rateLimit(key, 5, 60_000)).toBe(false);
  });

  it('resets after the window expires', () => {
    const key = `t-${Date.now()}-b`;
    expect(rateLimit(key, 1, 60_000)).toBe(true);
    expect(rateLimit(key, 1, 60_000)).toBe(false);
    vi.advanceTimersByTime(60_001);
    expect(rateLimit(key, 1, 60_000)).toBe(true);
  });

  it('keys are independent', () => {
    const now = Date.now();
    expect(rateLimit(`t-${now}-c1`, 1, 60_000)).toBe(true);
    expect(rateLimit(`t-${now}-c2`, 1, 60_000)).toBe(true);
  });

  it('is bypassed entirely when RATE_LIMIT_DISABLED=1', () => {
    process.env.RATE_LIMIT_DISABLED = '1';
    const key = `t-${Date.now()}-d`;
    for (let i = 0; i < 50; i++) expect(rateLimit(key, 1, 60_000)).toBe(true);
  });
});

describe('failure-counting limiter (login flows)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    delete process.env.RATE_LIMIT_DISABLED;
  });
  afterEach(() => vi.useRealTimers());

  it('successful attempts never consume budget', () => {
    const key = `f-${Date.now()}-a`;
    // 100 checks with no recorded failures: always allowed.
    for (let i = 0; i < 100; i++) expect(checkLimit(key, 5)).toBe(true);
  });

  it('blocks after the failure budget is spent', () => {
    const key = `f-${Date.now()}-b`;
    for (let i = 0; i < 5; i++) {
      expect(checkLimit(key, 5)).toBe(true);
      recordFailure(key, 60_000);
    }
    expect(checkLimit(key, 5)).toBe(false);
  });

  it('failure budget resets after the window', () => {
    const key = `f-${Date.now()}-c`;
    for (let i = 0; i < 3; i++) recordFailure(key, 60_000);
    expect(checkLimit(key, 3)).toBe(false);
    vi.advanceTimersByTime(60_001);
    expect(checkLimit(key, 3)).toBe(true);
  });

  it('is bypassed when RATE_LIMIT_DISABLED=1', () => {
    process.env.RATE_LIMIT_DISABLED = '1';
    const key = `f-${Date.now()}-d`;
    for (let i = 0; i < 10; i++) recordFailure(key, 60_000);
    expect(checkLimit(key, 1)).toBe(true);
  });
});

describe('clientIp', () => {
  beforeEach(() => headerStore.clear());

  it('prefers the Fly header', async () => {
    headerStore.set('fly-client-ip', '1.2.3.4');
    headerStore.set('x-forwarded-for', '9.9.9.9');
    expect(await clientIp()).toBe('1.2.3.4');
  });

  it('takes the first x-forwarded-for hop', async () => {
    headerStore.set('x-forwarded-for', ' 5.6.7.8 , 10.0.0.1');
    expect(await clientIp()).toBe('5.6.7.8');
  });

  it('falls back to unknown', async () => {
    expect(await clientIp()).toBe('unknown');
  });
});
