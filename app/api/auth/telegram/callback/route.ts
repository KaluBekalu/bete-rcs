import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { parseTelegramAuth, verifyTelegramAuth } from '@/lib/auth/telegram';
import { createSession } from '@/lib/auth/session';
import { postLoginPath } from '@/lib/auth/postLogin';
import { env } from '@/lib/env';

// Telegram Login Widget redirect target: verifies the signed payload and
// signs the user in. Docs: https://core.telegram.org/widgets/login
export async function GET(req: NextRequest) {
  // Fly's proxy leaves req.url with an internal localhost origin, so
  // absolute redirects must come from PUBLIC_URL (also keeps attacker
  // Host headers out of Location).
  const base = env.PUBLIC_URL ?? 'http://localhost:3000';
  const fail = () => NextResponse.redirect(new URL('/login?error=sso', base));
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) return fail();

  const sp = req.nextUrl.searchParams;
  const data = parseTelegramAuth({
    id: sp.get('id') ?? undefined,
    first_name: sp.get('first_name') ?? undefined,
    last_name: sp.get('last_name') ?? undefined,
    username: sp.get('username') ?? undefined,
    photo_url: sp.get('photo_url') ?? undefined,
    auth_date: sp.get('auth_date') ?? undefined,
    hash: sp.get('hash') ?? undefined,
  });
  const next = sp.get('next') ?? '/';
  if (!data || !verifyTelegramAuth(data, token)) return fail();

  const name = [data.first_name, data.last_name].filter(Boolean).join(' ') || 'Telegram user';
  const user = await prisma.user.upsert({
    where: { telegramId: data.id },
    create: {
      name,
      telegramId: data.id,
      telegramUsername: data.username ?? null,
      verifiedAt: new Date(),
    },
    update: { telegramUsername: data.username ?? null },
  });
  if (user.bannedAt) return fail();

  await createSession(user.id);
  return NextResponse.redirect(new URL(postLoginPath(user.role, next), base));
}
