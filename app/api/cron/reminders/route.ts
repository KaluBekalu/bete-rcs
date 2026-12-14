import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { notifier } from '@/lib/notify';
import { env } from '@/lib/env';

const DAY = 24 * 60 * 60 * 1000;

// Expiry reminders, hit daily by a scheduler (Fly machines cron / GitHub Action).
// Loss-framed but honest: real view counts, real deadline.
export async function GET(req: NextRequest) {
  // Fail closed: without a configured secret this endpoint stays off,
  // otherwise anyone could trigger notification spam.
  if (!env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const soon = await prisma.listing.findMany({
    where: {
      status: 'ACTIVE',
      expiresAt: { gte: new Date(), lte: new Date(Date.now() + 3 * DAY) },
    },
    include: { owner: { select: { telegramId: true } } },
  });

  const base = env.PUBLIC_URL ?? 'http://localhost:3000';
  let sent = 0;
  for (const l of soon) {
    if (!l.owner.telegramId) continue;
    const days = Math.max(0, Math.ceil((l.expiresAt.getTime() - Date.now()) / DAY));
    await notifier.send(
      l.owner.telegramId,
      `⏳ Your listing in ${l.neighborhood} (ETB ${l.priceEtb.toLocaleString()}/mo) expires in ${days} day${days === 1 ? '' : 's'} — ${l.viewCount} people viewed it. Renew in one tap: ${base}/my`
    );
    sent++;
  }
  return NextResponse.json({ checked: soon.length, sent });
}
