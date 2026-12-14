import { beforeEach, describe, expect, it, vi } from 'vitest';

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock('@/lib/db', () => ({ prisma: { listing: { findMany } } }));

import { getTypicalRent } from '@/lib/medians';

const rows = (...prices: number[]) => prices.map((priceEtb) => ({ priceEtb }));

describe('getTypicalRent', () => {
  beforeEach(() => findMany.mockReset());

  it('returns null with fewer than 3 comparable listings', async () => {
    findMany.mockResolvedValue(rows(10000, 12000));
    expect(await getTypicalRent('Gerji', 2, 'APARTMENT')).toBeNull();
  });

  it('returns the middle value for an odd-sized pool', async () => {
    findMany.mockResolvedValue(rows(30000, 10000, 20000));
    expect(await getTypicalRent('Gerji-odd', 2, 'APARTMENT')).toEqual({
      median: 20000,
      sample: 3,
    });
  });

  it('averages the middle pair for an even-sized pool', async () => {
    findMany.mockResolvedValue(rows(10000, 20000, 30000, 45000));
    expect(await getTypicalRent('Gerji-even', 2, 'APARTMENT')).toEqual({
      median: 25000,
      sample: 4,
    });
  });

  it('restricts by property type only for 0-bedroom homes', async () => {
    findMany.mockResolvedValue(rows(4000, 5000, 6000));
    await getTypicalRent('Piassa-studio', 0, 'STUDIO');
    expect(findMany.mock.calls[0][0].where.propertyType).toBe('STUDIO');

    findMany.mockResolvedValue(rows(20000, 25000, 30000));
    await getTypicalRent('Piassa-apt', 2, 'APARTMENT');
    expect(findMany.mock.calls[1][0].where.propertyType).toBeUndefined();
  });
});
