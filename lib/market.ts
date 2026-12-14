import { prisma } from './db';
import { SUBCITIES, BED_OPTIONS } from './constants';

// Market analytics: current medians computed live from active listings, plus
// daily snapshots (MarketStat) that accrue the history trends need.

// A bucket needs at least this many comparable listings before we show a
// number — thinner than this is noise and would embarrass us.
export const MIN_SAMPLE = 3;
// Trailing window for "typical days to rent", and the minimum confirmed
// rentals before we quote it.
const RENT_WINDOW_DAYS = 90;
const MIN_RENTED_SAMPLE = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

// --- pure statistics (unit-tested) -----------------------------------------

// Linear-interpolated percentile over an already-sorted ascending array.
export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0]!;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo]!;
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (idx - lo);
}

export const median = (sorted: number[]) => percentile(sorted, 0.5);

// Drop outliers beyond 1.5·IQR so one penthouse can't move a neighborhood's
// median. Returns the trimmed, still-sorted array.
export function trimOutliers(sorted: number[]): number[] {
  if (sorted.length < 4) return sorted;
  const q1 = percentile(sorted, 0.25);
  const q3 = percentile(sorted, 0.75);
  const iqr = q3 - q1;
  const lo = q1 - 1.5 * iqr;
  const hi = q3 + 1.5 * iqr;
  return sorted.filter((v) => v >= lo && v <= hi);
}

export type Bucket = {
  sampleCount: number;
  medianEtb: number;
  p25Etb: number;
  p75Etb: number;
};

// Compute a price bucket from raw prices, or null if too thin after trimming.
export function computeBucket(prices: number[]): Bucket | null {
  const sorted = [...prices].sort((a, b) => a - b);
  const trimmed = trimOutliers(sorted);
  if (trimmed.length < MIN_SAMPLE) return null;
  return {
    sampleCount: trimmed.length,
    medianEtb: Math.round(median(trimmed)),
    p25Etb: Math.round(percentile(trimmed, 0.25)),
    p75Etb: Math.round(percentile(trimmed, 0.75)),
  };
}

// Median whole-days between posting and renting.
export function medianDaysToRent(days: number[]): number | null {
  if (days.length < MIN_RENTED_SAMPLE) return null;
  const sorted = [...days].sort((a, b) => a - b);
  return Math.round(median(sorted));
}

// --- live reads (work on day one, before any snapshot exists) ---------------

export type AreaBedroomStat = Bucket & { bedrooms: number };

export type AreaStats = {
  subcity: string;
  supply: number; // active listings in the subcity
  overall: Bucket | null; // all bedrooms pooled
  byBedroom: AreaBedroomStat[];
  daysToRent: number | null;
  // Confirmed rentals in the trailing window — the sample behind daysToRent.
  rentedSample: number;
};

export async function getAreaStats(subcity: string): Promise<AreaStats> {
  const [active, rented] = await Promise.all([
    prisma.listing.findMany({
      where: { status: 'ACTIVE', subcity, expiresAt: { gt: new Date() } },
      select: { priceEtb: true, bedrooms: true },
    }),
    prisma.listing.findMany({
      where: {
        subcity,
        rentedAt: { gte: new Date(Date.now() - RENT_WINDOW_DAYS * DAY_MS) },
      },
      select: { createdAt: true, rentedAt: true },
    }),
  ]);

  const byBedroom: AreaBedroomStat[] = [];
  for (const beds of BED_OPTIONS) {
    const bucket = computeBucket(
      active.filter((l) => l.bedrooms === beds).map((l) => l.priceEtb)
    );
    if (bucket) byBedroom.push({ bedrooms: beds, ...bucket });
  }

  const rentDays = rented
    .filter((l) => l.rentedAt)
    .map((l) => Math.max(0, (l.rentedAt!.getTime() - l.createdAt.getTime()) / DAY_MS));

  return {
    subcity,
    supply: active.length,
    overall: computeBucket(active.map((l) => l.priceEtb)),
    byBedroom,
    daysToRent: medianDaysToRent(rentDays),
    rentedSample: rentDays.length,
  };
}

export type AreaSummary = { subcity: string; supply: number; medianEtb: number | null };

// Cheap overview for the /areas index: supply + pooled median per subcity.
export async function getAllAreaSummaries(): Promise<AreaSummary[]> {
  const rows = await prisma.listing.findMany({
    where: { status: 'ACTIVE', expiresAt: { gt: new Date() } },
    select: { subcity: true, priceEtb: true },
  });
  return SUBCITIES.map((subcity) => {
    const prices = rows.filter((r) => r.subcity === subcity).map((r) => r.priceEtb);
    const bucket = computeBucket(prices);
    return { subcity, supply: prices.length, medianEtb: bucket?.medianEtb ?? null };
  }).sort((a, b) => b.supply - a.supply);
}

// --- trend (needs history) --------------------------------------------------

export type Trend = { pct: number; days: number } | null;

// Percent change in the pooled median for a subcity vs the oldest snapshot
// within `windowDays`. Null until two snapshots exist far enough apart.
export async function getRentTrend(subcity: string, windowDays = 90): Promise<Trend> {
  const since = new Date(Date.now() - windowDays * DAY_MS);
  const snaps = await prisma.marketStat.findMany({
    where: { subcity, bedrooms: -1, capturedOn: { gte: since } },
    orderBy: { capturedOn: 'asc' },
    select: { capturedOn: true, medianEtb: true },
  });
  if (snaps.length < 2) return null;
  const first = snaps[0]!;
  const last = snaps[snaps.length - 1]!;
  if (first.medianEtb === 0) return null;
  const pct = ((last.medianEtb - first.medianEtb) / first.medianEtb) * 100;
  const days = Math.round((last.capturedOn.getTime() - first.capturedOn.getTime()) / DAY_MS);
  if (days < 1) return null;
  return { pct: Math.round(pct * 10) / 10, days };
}

// --- snapshot writer (cron) -------------------------------------------------

// Truncate to a UTC date so one run per day upserts a single row per bucket.
function today(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

// Capture today's snapshot for every subcity: one row per bedroom bucket plus
// a pooled row (bedrooms = -1) that trends read. Idempotent per day.
export async function captureMarketStats(): Promise<{ written: number }> {
  const capturedOn = today();
  let written = 0;

  for (const subcity of SUBCITIES) {
    const stats = await getAreaStats(subcity);
    const rows: Array<{ bedrooms: number; bucket: Bucket }> = [];
    if (stats.overall) rows.push({ bedrooms: -1, bucket: stats.overall });
    for (const b of stats.byBedroom) rows.push({ bedrooms: b.bedrooms, bucket: b });

    for (const { bedrooms, bucket } of rows) {
      const data = {
        sampleCount: bucket.sampleCount,
        medianEtb: bucket.medianEtb,
        p25Etb: bucket.p25Etb,
        p75Etb: bucket.p75Etb,
        medianDaysToRent: bedrooms === -1 ? stats.daysToRent : null,
        // The COUNT of confirmed rentals behind medianDaysToRent, so readers
        // can judge confidence ("based on N rentals").
        rentedSample: bedrooms === -1 ? stats.rentedSample : 0,
      };
      await prisma.marketStat.upsert({
        where: { capturedOn_subcity_bedrooms: { capturedOn, subcity, bedrooms } },
        create: { capturedOn, subcity, bedrooms, ...data },
        update: data,
      });
      written++;
    }
  }
  return { written };
}
