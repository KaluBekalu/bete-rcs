import { describe, expect, it } from 'vitest';
import { parseFilters, buildWhere, toCard, type ListingRow } from '@/lib/listings';

describe('parseFilters', () => {
  it('returns empty filters for no params', () => {
    expect(parseFilters({})).toEqual({
      minPrice: undefined,
      maxPrice: undefined,
      bedsMin: undefined,
      bedsMax: undefined,
      bathsMin: undefined,
      bathsMax: undefined,
      subcity: undefined,
      propertyType: undefined,
      furnished: undefined,
    });
  });

  it('parses numeric params including ranges', () => {
    const f = parseFilters({
      min: '10000',
      max: '20000',
      bedsMin: '2',
      bedsMax: '3',
      bathsMin: '1',
      bathsMax: '2',
    });
    expect(f.minPrice).toBe(10000);
    expect(f.maxPrice).toBe(20000);
    expect(f.bedsMin).toBe(2);
    expect(f.bedsMax).toBe(3);
    expect(f.bathsMin).toBe(1);
    expect(f.bathsMax).toBe(2);
  });

  it('accepts the legacy beds param as a minimum', () => {
    expect(parseFilters({ beds: '2' }).bedsMin).toBe(2);
    expect(parseFilters({ beds: '1', bedsMin: '3' }).bedsMin).toBe(3);
  });

  it('validates property type against the known list', () => {
    expect(parseFilters({ type: 'CONDOMINIUM' }).propertyType).toBe('CONDOMINIUM');
    expect(parseFilters({ type: 'CASTLE' }).propertyType).toBeUndefined();
  });

  it('rejects negative and non-numeric values', () => {
    const f = parseFilters({ min: '-5', max: 'abc', bedsMin: 'x' });
    expect(f.minPrice).toBeUndefined();
    expect(f.maxPrice).toBeUndefined();
    expect(f.bedsMin).toBeUndefined();
  });

  it('only accepts furnished=1', () => {
    expect(parseFilters({ furnished: '1' }).furnished).toBe(true);
    expect(parseFilters({ furnished: '0' }).furnished).toBeUndefined();
    expect(parseFilters({ furnished: 'yes' }).furnished).toBeUndefined();
  });

  it('takes the first value of repeated params', () => {
    expect(parseFilters({ min: ['5000', '9000'] }).minPrice).toBe(5000);
    expect(parseFilters({ subcity: ['Bole', 'Yeka'] }).subcity).toBe('Bole');
  });
});

describe('buildWhere', () => {
  it('always restricts to live listings', () => {
    const where = buildWhere({});
    expect(where.status).toBe('ACTIVE');
    expect(where.expiresAt).toHaveProperty('gt');
  });

  it('applies price bounds and subcity', () => {
    const where = buildWhere({ minPrice: 5000, maxPrice: 20000, subcity: 'Yeka' });
    expect(where.priceEtb).toEqual({ gte: 5000, lte: 20000 });
    expect(where.subcity).toBe('Yeka');
  });

  it('builds bedroom and bathroom ranges', () => {
    expect(buildWhere({ bedsMin: 2 }).bedrooms).toEqual({ gte: 2, lte: undefined });
    expect(buildWhere({ bedsMin: 2, bedsMax: 3 }).bedrooms).toEqual({ gte: 2, lte: 3 });
    expect(buildWhere({ bathsMax: 2 }).bathrooms).toEqual({ gte: undefined, lte: 2 });
  });

  it('filters by property type', () => {
    expect(buildWhere({ propertyType: 'ROOM' }).propertyType).toBe('ROOM');
  });
});

describe('toCard', () => {
  it('prefers the thumbnail and serializes dates', () => {
    const row = {
      id: 'l1',
      priceEtb: 15000,
      bedrooms: 2,
      propertyType: 'CONDOMINIUM',
      neighborhood: 'Gerji',
      createdAt: new Date('2026-07-01T00:00:00Z'),
      images: [{ url: '/uploads/a.webp', thumbUrl: '/uploads/a-t.webp' }],
      owner: { verifiedAt: new Date() },
    } as unknown as ListingRow;
    const card = toCard(row);
    expect(card.imageUrl).toBe('/uploads/a-t.webp');
    expect(card.verified).toBe(true);
    expect(card.createdAt).toBe('2026-07-01T00:00:00.000Z');
  });

  it('falls back to full image and null', () => {
    const row = {
      id: 'l2',
      priceEtb: 8000,
      bedrooms: 0,
      propertyType: 'ROOM',
      neighborhood: 'Lebu',
      createdAt: new Date(),
      images: [],
      owner: { verifiedAt: null },
    } as unknown as ListingRow;
    const card = toCard(row);
    expect(card.imageUrl).toBeNull();
    expect(card.verified).toBe(false);
  });
});
