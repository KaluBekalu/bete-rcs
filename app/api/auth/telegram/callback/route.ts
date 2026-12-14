import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyTelegramAuth, type TelegramAuthData } from '@/lib/auth/telegram';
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
  const data = Object.fromEntries(
    ['id', 'first_name', 'last_name', 'username', 'photo_url', 'auth_date', 'hash']
      .map((k) => [k, sp.get(k) ?? undefined])
      .filter(([, v]) => v !== undefined)
  ) as unknown as TelegramAuthData;
  const next = sp.get('next') ?? '/';
  if (!data.id || !data.hash || !data.auth_date) return fail();
  if (!verifyTelegramAuth(data, token)) return fail();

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
