import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

// Fly's http_service check and the post-deploy smoke check hit this route;
// a deploy is only promoted once it answers 200.
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: 'ok' });
  } catch {
    return NextResponse.json({ status: 'db_unreachable' }, { status: 503 });
  }
}
