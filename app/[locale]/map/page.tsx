import { setRequestLocale } from 'next-intl/server';
import { prisma } from '@/lib/db';
import { buildWhere, parseFilters, type SearchParams } from '@/lib/listings';
import type { MapListing } from '@/components/MapView';
import { MapViewLazy } from '@/components/MapViewLazy';
import { ListMapToggle } from '@/components/ListMapToggle';

export default async function MapPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const filters = parseFilters(sp);

  const rows = await prisma.listing.findMany({
    where: buildWhere(filters),
    select: {
      id: true,
      priceEtb: true,
      bedrooms: true,
      propertyType: true,
      neighborhood: true,
      lat: true,
      lng: true,
      locationPrecision: true,
      images: { orderBy: { order: 'asc' }, take: 1, select: { url: true, thumbUrl: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  const listings: MapListing[] = rows.map((r) => ({
    id: r.id,
    priceEtb: r.priceEtb,
    bedrooms: r.bedrooms,
    propertyType: r.propertyType,
    neighborhood: r.neighborhood,
    lat: r.lat,
    lng: r.lng,
    locationPrecision: r.locationPrecision,
    imageUrl: r.images[0]?.thumbUrl ?? r.images[0]?.url ?? null,
  }));

  return (
    <div className="-mx-4 -mb-24 h-[calc(100dvh-3.5rem-52px)]">
      <MapViewLazy listings={listings} />
      <ListMapToggle target="list" />
    </div>
  );
}
