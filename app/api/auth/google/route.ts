import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { buildAuthRequest, googleEnabled } from '@/lib/auth/google';
import { env } from '@/lib/env';

export async function GET(req: NextRequest) {
  if (!googleEnabled())
    return NextResponse.redirect(new URL('/login', env.PUBLIC_URL ?? 'http://localhost:3000'));

  const next = req.nextUrl.searchParams.get('next') ?? '/';
  const state = randomBytes(16).toString('hex');
  const { url, verifier } = buildAuthRequest(state);

  const res = NextResponse.redirect(url);
  const cookieOpts = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 600,
    path: '/',
  };
  res.cookies.set('g_state', state, cookieOpts);
  res.cookies.set('g_verifier', verifier, cookieOpts);
  res.cookies.set('g_next', next.startsWith('/') ? next : '/', cookieOpts);
  return res;
}
