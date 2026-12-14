import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { rateLimit, clientIp } from '@/lib/ratelimit';

// Fire-and-forget counters from the client (sendBeacon): ?kind=view|contact
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  // Same viewer hammering one listing shouldn't inflate its stats.
  if (!rateLimit(`ping:${await clientIp()}:${id}`, 5, 60_000)) {
    return new NextResponse(null, { status: 204 });
  }
  const kind = req.nextUrl.searchParams.get('kind');
  const data =
    kind === 'contact' ? { contactCount: { increment: 1 } } : { viewCount: { increment: 1 } };
  try {
    await prisma.listing.update({ where: { id }, data });
  } catch {
    // unknown id — ignore
  }
  return new NextResponse(null, { status: 204 });
}
