import 'server-only';
import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { cache } from 'react';
import { prisma } from '@/lib/db';
import { env } from '@/lib/env';

const COOKIE = 'bete_session';
const MAX_AGE = 60 * 60 * 24 * 90; // 90 days

const secret = () => new TextEncoder().encode(env.SESSION_SECRET);

export async function createSession(userId: string) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: MAX_AGE,
    path: '/',
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export const getSessionUser = cache(async () => {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const uid = payload.uid;
    if (typeof uid !== 'string') return null;
    const user = await prisma.user.findUnique({ where: { id: uid } });
    // Banned accounts are locked out everywhere sessions are checked.
    if (user?.bannedAt) return null;
    return user;
  } catch {
    return null;
  }
});
