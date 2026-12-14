import { cache } from 'react';
import { prisma } from './db';

export type TypicalRent = {
  median: number;
  sample: number;
};

// "Typical rent" anchor: median of active listings in the same neighborhood
// with the same bedroom count (and same type for studios/rooms, whose prices
// differ widely). Comparing across home types would mislead, so with fewer
// than 3 comparable listings we show no anchor at all.
export const getTypicalRent = cache(
  async (
    neighborhood: string,
    bedrooms: number,
    propertyType: string
  ): Promise<TypicalRent | null> => {
    const rows = await prisma.listing.findMany({
      where: {
        status: 'ACTIVE',
        neighborhood,
        bedrooms,
        ...(bedrooms === 0 ? { propertyType: propertyType as never } : {}),
      },
      select: { priceEtb: true },
    });
    const pool = rows.map((r) => r.priceEtb);
    if (pool.length < 3) return null;
    pool.sort((a, b) => a - b);
    const mid = Math.floor(pool.length / 2);
    const median = pool.length % 2 ? pool[mid] : Math.round((pool[mid - 1] + pool[mid]) / 2);
    return { median, sample: pool.length };
  }
);
