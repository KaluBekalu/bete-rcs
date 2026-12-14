import { NextRequest, NextResponse } from 'next/server';
import { countListings, parseFilters } from '@/lib/listings';

export async function GET(req: NextRequest) {
  const sp = Object.fromEntries(req.nextUrl.searchParams.entries());
  const count = await countListings(parseFilters(sp));
  return NextResponse.json({ count });
}
