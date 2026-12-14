import { prisma } from './db';
import type { Prisma } from '@/lib/generated/prisma/client';
import { PROPERTY_TYPES } from './constants';

export type ListingFilters = {
  minPrice?: number;
  maxPrice?: number;
  bedsMin?: number; // 0 means studio/room
  bedsMax?: number;
  bathsMin?: number;
  bathsMax?: number;
  subcity?: string;
  propertyType?: (typeof PROPERTY_TYPES)[number];
  furnished?: boolean;
};

export type SearchParams = Record<string, string | string[] | undefined>;

const num = (v: string | string[] | undefined) => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};
const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export function parseFilters(sp: SearchParams): ListingFilters {
  const type = str(sp.type);
  return {
    minPrice: num(sp.min),
    maxPrice: num(sp.max),
    // `beds` is the legacy minimum-only param; keep old links working.
    bedsMin: num(sp.bedsMin) ?? num(sp.beds),
    bedsMax: num(sp.bedsMax),
    bathsMin: num(sp.bathsMin),
    bathsMax: num(sp.bathsMax),
    subcity: str(sp.subcity),
    propertyType: (PROPERTY_TYPES as readonly string[]).includes(type ?? '')
      ? (type as ListingFilters['propertyType'])
      : undefined,
    furnished: str(sp.furnished) === '1' ? true : undefined,
  };
}

const range = (min?: number, max?: number) =>
  min !== undefined || max !== undefined ? { gte: min, lte: max } : undefined;

export function buildWhere(filters: ListingFilters): Prisma.ListingWhereInput {
  const priceEtb = range(filters.minPrice, filters.maxPrice);
  const bedrooms = range(filters.bedsMin, filters.bedsMax);
  const bathrooms = range(filters.bathsMin, filters.bathsMax);
  return {
    status: 'ACTIVE',
    expiresAt: { gt: new Date() },
    ...(priceEtb ? { priceEtb } : {}),
    ...(bedrooms ? { bedrooms } : {}),
    ...(bathrooms ? { bathrooms } : {}),
    ...(filters.subcity ? { subcity: filters.subcity } : {}),
    ...(filters.propertyType ? { propertyType: filters.propertyType } : {}),
    ...(filters.furnished !== undefined ? { furnished: filters.furnished } : {}),
  };
}

export const listingCardInclude = {
  images: { orderBy: { order: 'asc' as const }, take: 1 },
  owner: { select: { verifiedAt: true } },
};

export async function getListings(filters: ListingFilters, take = 40, skip = 0) {
  return prisma.listing.findMany({
    where: buildWhere(filters),
    include: listingCardInclude,
    orderBy: { createdAt: 'desc' },
    take,
    skip,
  });
}

export async function countListings(filters: ListingFilters) {
  return prisma.listing.count({ where: buildWhere(filters) });
}

export async function getListing(id: string) {
  return prisma.listing.findUnique({
    where: { id },
    include: {
      images: { orderBy: { order: 'asc' } },
      owner: { select: { id: true, name: true, verifiedAt: true, createdAt: true } },
    },
  });
}

export type ListingRow = Awaited<ReturnType<typeof getListings>>[number];
export type ListingDetail = NonNullable<Awaited<ReturnType<typeof getListing>>>;

// Plain serializable card shape shared by server pages, the paged API, and
// the client feed.
export type ListingCardData = {
  id: string;
  priceEtb: number;
  bedrooms: number;
  propertyType: string;
  neighborhood: string;
  imageUrl: string | null;
  verified: boolean;
  createdAt: string; // ISO
};

export function toCard(l: ListingRow): ListingCardData {
  return {
    id: l.id,
    priceEtb: l.priceEtb,
    bedrooms: l.bedrooms,
    propertyType: l.propertyType,
    neighborhood: l.neighborhood,
    imageUrl: l.images[0]?.thumbUrl ?? l.images[0]?.url ?? null,
    verified: !!l.owner.verifiedAt,
    createdAt: l.createdAt.toISOString(),
  };
}
