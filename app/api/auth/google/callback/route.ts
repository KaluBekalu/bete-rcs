import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { exchangeCode, googleEnabled } from '@/lib/auth/google';
import { createSession } from '@/lib/auth/session';
import { postLoginPath } from '@/lib/auth/postLogin';
import { env } from '@/lib/env';

export async function GET(req: NextRequest) {
  // Fly's proxy leaves req.url with an internal localhost origin, so
  // absolute redirects must come from PUBLIC_URL (also keeps attacker
  // Host headers out of Location).
  const base = env.PUBLIC_URL ?? 'http://localhost:3000';
  const fail = () => NextResponse.redirect(new URL('/login?error=sso', base));
  if (!googleEnabled()) return fail();

  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const cookieState = req.cookies.get('g_state')?.value;
  const verifier = req.cookies.get('g_verifier')?.value;
  const next = req.cookies.get('g_next')?.value ?? '/';
  if (!code || !state || !verifier || state !== cookieState) return fail();

  const profile = await exchangeCode(code, verifier);
  if (!profile) return fail();

  // Match by Google id first, then link by email, else create.
  const email = profile.email.toLowerCase();
  let user = await prisma.user.findUnique({ where: { googleId: profile.sub } });
  if (!user) {
    const byEmail = await prisma.user.findUnique({ where: { email } });
    user = byEmail
      ? await prisma.user.update({
          where: { id: byEmail.id },
          data: { googleId: profile.sub, verifiedAt: byEmail.verifiedAt ?? new Date() },
        })
      : await prisma.user.create({
          data: { name: profile.name, email, googleId: profile.sub, verifiedAt: new Date() },
        });
  }
  if (user.bannedAt) return fail();

  await createSession(user.id);
  const res = NextResponse.redirect(new URL(postLoginPath(user.role, next), base));
  for (const c of ['g_state', 'g_verifier', 'g_next']) res.cookies.delete(c);
  return res;
}
