import 'server-only';
import { headers } from 'next/headers';

// In-memory fixed-window limiter. Suits the single-machine deploy; swap for
// Redis/Upstash when scaling horizontally.
//
// Two modes, chosen per endpoint:
//   - rateLimit(): counts every request. For creation endpoints (register,
//     upload, report) where volume itself is the abuse.
//   - checkLimit() + recordFailure(): counts only FAILED attempts. For login
//     flows — many people behind one NAT/WiFi IP must not lock each other
//     out with successful logins, so successes cost nothing. Key by account
//     identifier (tight) AND client IP (loose backstop).
const buckets = new Map<string, { count: number; reset: number }>();
const MAX_BUCKETS = 50_000;

const disabled = () =>
  // E2E suites log in many times from one IP and trip the auth buckets;
  // never set this on a deployed environment (lib/env.ts warns loudly).
  process.env.RATE_LIMIT_DISABLED === '1';

function bump(key: string, windowMs: number): number {
  const now = Date.now();
  if (buckets.size > MAX_BUCKETS) {
    for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return 1;
  }
  return ++bucket.count;
}

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  if (disabled()) return true;
  return bump(key, windowMs) <= limit;
}

// Read-only: is this key still under its failure budget?
export function checkLimit(key: string, limit: number): boolean {
  if (disabled()) return true;
  const bucket = buckets.get(key);
  return !bucket || bucket.reset < Date.now() || bucket.count < limit;
}

// Call on failed attempts only; successes never consume budget.
export function recordFailure(key: string, windowMs: number): void {
  if (disabled()) return;
  bump(key, windowMs);
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get('fly-client-ip') ??
    h.get('x-forwarded-for')?.split(',')[0].trim() ??
    'unknown'
  );
}
