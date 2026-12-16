import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getListings, listingCardInclude, parseFilters, toCard } from '@/lib/listings';

// Two modes:
//   ?ids=a,b,c            — card data for specific ids (Saved page)
//   ?min=&max=&skip=&take — paged, filtered feed (home infinite scroll)
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const idsParam = sp.get('ids');

  if (idsParam) {
    const ids = idsParam.split(',').filter(Boolean).slice(0, 100);
    if (ids.length === 0) return NextResponse.json({ listings: [] });
    const rows = await prisma.listing.findMany({
      where: { id: { in: ids }, status: { in: ['ACTIVE', 'RENTED'] } },
      include: listingCardInclude,
    });
    return NextResponse.json({
      listings: rows.map((l) => ({ ...toCard(l), status: l.status })),
    });
  }

  const filters = parseFilters(Object.fromEntries(sp.entries()));
  // Cap skip as well as take: an unbounded skip lets a caller force
  // arbitrarily deep, expensive OFFSET scans.
  const skip = Math.min(10_000, Math.max(0, Number(sp.get('skip')) || 0));
  const take = Math.min(24, Math.max(1, Number(sp.get('take')) || 12));
  const rows = await getListings(filters, take, skip);
  return NextResponse.json({ listings: rows.map(toCard) });
}
