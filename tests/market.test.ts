import { beforeEach, describe, expect, it, vi } from 'vitest';

const { listingFindMany, statFindMany, statUpsert } = vi.hoisted(() => ({
  listingFindMany: vi.fn(),
  statFindMany: vi.fn(),
  statUpsert: vi.fn(),
}));
vi.mock('@/lib/db', () => ({
  prisma: {
    listing: { findMany: listingFindMany },
    marketStat: { findMany: statFindMany, upsert: statUpsert },
  },
}));

import {
  percentile,
  median,
  trimOutliers,
  computeBucket,
  medianDaysToRent,
  getAreaStats,
  getAllAreaSummaries,
  getRentTrend,
  captureMarketStats,
  MIN_SAMPLE,
} from '@/lib/market';

describe('percentile', () => {
  const s = [10, 20, 30, 40, 50];
  it('hits exact indices', () => {
    expect(percentile(s, 0)).toBe(10);
    expect(percentile(s, 0.5)).toBe(30);
    expect(percentile(s, 1)).toBe(50);
  });
  it('interpolates between points', () => {
    expect(percentile([10, 20], 0.5)).toBe(15);
    expect(percentile(s, 0.25)).toBe(20);
    expect(percentile(s, 0.75)).toBe(40);
  });
  it('handles empty and singleton', () => {
    expect(percentile([], 0.5)).toBe(0);
    expect(percentile([42], 0.9)).toBe(42);
  });
});

describe('median', () => {
  it('averages the middle pair for even counts', () => {
    expect(median([10, 20, 30, 40])).toBe(25);
  });
});

describe('trimOutliers', () => {
  it('drops values beyond 1.5·IQR', () => {
    const withOutlier = [10, 11, 12, 13, 14, 15, 300].sort((a, b) => a - b);
    expect(trimOutliers(withOutlier)).not.toContain(300);
  });
  it('leaves small samples untouched', () => {
    expect(trimOutliers([1, 2, 3])).toEqual([1, 2, 3]);
  });
});

describe('computeBucket', () => {
  it('returns null below the minimum sample', () => {
    expect(computeBucket([10000, 12000])).toBeNull();
    expect(MIN_SAMPLE).toBe(3);
  });
  it('summarizes a healthy sample', () => {
    const b = computeBucket([10000, 15000, 20000, 25000, 30000]);
    expect(b).not.toBeNull();
    expect(b!.medianEtb).toBe(20000);
    expect(b!.p25Etb).toBe(15000);
    expect(b!.p75Etb).toBe(25000);
    expect(b!.sampleCount).toBe(5);
  });
  it('a lone penthouse does not move the median', () => {
    const normal = [12000, 13000, 14000, 15000, 16000];
    const withPenthouse = [...normal, 500000];
    expect(computeBucket(withPenthouse)!.medianEtb).toBe(computeBucket(normal)!.medianEtb);
  });
});

describe('medianDaysToRent', () => {
  it('needs enough confirmed rentals', () => {
    expect(medianDaysToRent([10, 20])).toBeNull();
  });
  it('rounds the median days', () => {
    expect(medianDaysToRent([7, 14, 21, 28])).toBe(18); // (14+21)/2 = 17.5 -> 18
  });
});

// --- DB-backed reads (prisma mocked) ---------------------------------------

const price = (priceEtb: number, bedrooms = 2) => ({ priceEtb, bedrooms });
const DAY = 24 * 60 * 60 * 1000;

describe('getAreaStats', () => {
  beforeEach(() => {
    listingFindMany.mockReset();
  });

  it('pools overall + per-bedroom buckets and computes days-to-rent', async () => {
    listingFindMany
      // active listings
      .mockResolvedValueOnce([
        price(20000, 2),
        price(22000, 2),
        price(24000, 2),
        price(9000, 1),
        price(10000, 1),
        price(11000, 1),
      ])
      // rented listings (createdAt -> rentedAt spans)
      .mockResolvedValueOnce([
        { createdAt: new Date(0), rentedAt: new Date(10 * DAY) },
        { createdAt: new Date(0), rentedAt: new Date(14 * DAY) },
        { createdAt: new Date(0), rentedAt: new Date(20 * DAY) },
      ]);

    const stats = await getAreaStats('Bole');
    expect(stats.supply).toBe(6);
    expect(stats.overall?.sampleCount).toBe(6);
    expect(stats.byBedroom.map((b) => b.bedrooms)).toEqual([1, 2]);
    expect(stats.daysToRent).toBe(14);
    // rentedSample is the COUNT of confirmed rentals, not the median days.
    expect(stats.rentedSample).toBe(3);
  });

  it('returns null buckets when a subcity is too thin', async () => {
    listingFindMany.mockResolvedValueOnce([price(20000, 2)]).mockResolvedValueOnce([]);
    const stats = await getAreaStats('Gullele');
    expect(stats.overall).toBeNull();
    expect(stats.byBedroom).toEqual([]);
    expect(stats.daysToRent).toBeNull();
  });
});

describe('getAllAreaSummaries', () => {
  beforeEach(() => listingFindMany.mockReset());

  it('summarizes supply + median per subcity, busiest first', async () => {
    listingFindMany.mockResolvedValueOnce([
      { subcity: 'Bole', priceEtb: 20000 },
      { subcity: 'Bole', priceEtb: 22000 },
      { subcity: 'Bole', priceEtb: 24000 },
      { subcity: 'Yeka', priceEtb: 15000 },
    ]);
    const out = await getAllAreaSummaries();
    const bole = out.find((a) => a.subcity === 'Bole')!;
    const yeka = out.find((a) => a.subcity === 'Yeka')!;
    expect(bole.supply).toBe(3);
    expect(bole.medianEtb).toBe(22000);
    expect(yeka.medianEtb).toBeNull(); // 1 listing < MIN_SAMPLE
    expect(out[0].supply).toBeGreaterThanOrEqual(out[out.length - 1].supply);
  });
});

describe('getRentTrend', () => {
  beforeEach(() => statFindMany.mockReset());

  it('is null with fewer than two snapshots', async () => {
    statFindMany.mockResolvedValueOnce([{ capturedOn: new Date(0), medianEtb: 20000 }]);
    expect(await getRentTrend('Bole')).toBeNull();
  });

  it('computes percent change between first and last snapshot', async () => {
    statFindMany.mockResolvedValueOnce([
      { capturedOn: new Date(0), medianEtb: 20000 },
      { capturedOn: new Date(30 * DAY), medianEtb: 22000 },
    ]);
    const trend = await getRentTrend('Bole');
    expect(trend).toEqual({ pct: 10, days: 30 });
  });
});

describe('captureMarketStats', () => {
  beforeEach(() => {
    listingFindMany.mockReset();
    statUpsert.mockReset().mockResolvedValue({});
  });

  it('upserts a pooled row plus per-bedroom rows for each subcity with data', async () => {
    // Every getAreaStats call makes two findMany calls (active, rented).
    listingFindMany.mockImplementation((args: { where: { subcity: string } }) => {
      if (args.where.subcity === 'Bole') {
        // decide active vs rented by the presence of a rentedAt filter
        return Promise.resolve(
          'rentedAt' in args.where
            ? []
            : [price(20000, 2), price(22000, 2), price(24000, 2)]
        );
      }
      return Promise.resolve([]);
    });
    const { written } = await captureMarketStats();
    // Bole yields a pooled row + one 2-bedroom row = 2 writes; others none.
    expect(written).toBe(2);
    expect(statUpsert).toHaveBeenCalledTimes(2);
  });
});
