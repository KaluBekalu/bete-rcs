import { NextRequest, NextResponse } from 'next/server';
import { captureMarketStats } from '@/lib/market';
import { env } from '@/lib/env';

// Daily snapshot writer, hit by the scheduler. Same bearer-secret guard as the
// reminders cron: without a configured secret it stays off.
export async function GET(req: NextRequest) {
  if (!env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const { written } = await captureMarketStats();
  return NextResponse.json({ written });
}
