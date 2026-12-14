'use server';

import { z } from 'zod';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getLocale } from 'next-intl/server';
import { prisma } from '@/lib/db';
import { createSession, destroySession, getSessionUser } from '@/lib/auth/session';
import { postLoginPath } from '@/lib/auth/postLogin';
import { env } from '@/lib/env';
import type { UserRole } from '@/lib/generated/prisma/enums';

const devLoginSchema = z.object({
  name: z.string().trim().min(2).max(60),
  phone: z
    .string()
    .trim()
    .regex(/^(\+251|0)9\d{8}$/, 'phone'),
  next: z.string().startsWith('/').optional(),
});

export type AuthState = { error?: 'name' | 'phone' } | null;

// Login abuse budgets: tight per account identifier, loose per IP backstop
// (NAT/shared WiFi). Only failures count; see lib/ratelimit.ts.
const LOGIN_WINDOW_MS = 15 * 60_000;
const LOGIN_ACCOUNT_LIMIT = 5;
const LOGIN_IP_LIMIT = 30;

// Dev auth provider: name + phone stands in for the production flow
// (Telegram Login Widget / SMS OTP). Verification is assumed in dev.
export async function devLogin(_prev: AuthState, formData: FormData): Promise<AuthState> {
  // The login page hides this form outside dev, but the action itself must
  // refuse too — otherwise anyone could impersonate any phone in production.
  if (env.AUTH_PROVIDER !== 'dev') return { error: 'phone' };
  const { checkLimit, recordFailure, clientIp } = await import('@/lib/ratelimit');
  const ipKey = `login:ip:${await clientIp()}`;
  // Failure-counting: shared NAT/WiFi IPs must not lock each other out with
  // successful logins, so only failed attempts consume the budget.
  if (!checkLimit(ipKey, LOGIN_IP_LIMIT)) return { error: 'phone' };
  const parsed = devLoginSchema.safeParse({
    name: formData.get('name'),
    phone: formData.get('phone'),
    next: formData.get('next') || undefined,
  });
  if (!parsed.success) {
    recordFailure(ipKey, LOGIN_WINDOW_MS);
    const field = parsed.error.issues[0]?.path[0];
    return { error: field === 'phone' ? 'phone' : 'name' };
  }
  const phone = parsed.data.phone.replace(/^0/, '+251');
  const user = await prisma.user.upsert({
    where: { phone },
    create: { name: parsed.data.name, phone, verifiedAt: new Date() },
    update: { name: parsed.data.name },
  });
  await createSession(user.id);
  const locale = await getLocale();
  const next = postLoginPath(user.role, parsed.data.next);
  redirect(locale === 'am' ? next : `/${locale}${next}`);
}

export async function logout() {
  await destroySession();
  redirect('/');
}

async function redirectAfterAuth(next: string | undefined, role: UserRole = 'USER') {
  const locale = await getLocale();
  const target = postLoginPath(role, next);
  redirect(locale === 'am' ? target : `/${locale}${target}`);
}

const emailSchema = z.string().trim().toLowerCase().email().max(120);
const passwordSchema = z.string().min(8).max(100);

export type EmailAuthState =
  | { error?: 'name' | 'email' | 'password' | 'exists' | 'credentials' }
  | null;

export async function registerWithEmail(
  _prev: EmailAuthState,
  formData: FormData
): Promise<EmailAuthState> {
  const { rateLimit, clientIp } = await import('@/lib/ratelimit');
  if (!rateLimit(`register:${await clientIp()}`, 10, 15 * 60_000)) {
    return { error: 'credentials' };
  }
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(60),
      email: emailSchema,
      password: passwordSchema,
      next: z.string().optional(),
    })
    .safeParse({
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password'),
      next: formData.get('next') || undefined,
    });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { error: field === 'email' ? 'email' : field === 'password' ? 'password' : 'name' };
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  // An existing email (even passwordless, e.g. created via Google) can't be
  // claimed here — that would let anyone take over an SSO account.
  if (existing) return { error: 'exists' };

  const { default: bcrypt } = await import('bcryptjs');
  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const user = await prisma.user.create({
    data: { name: parsed.data.name, email: parsed.data.email, passwordHash },
  });
  await createSession(user.id);
  await redirectAfterAuth(parsed.data.next, user.role);
  return null;
}

export async function loginWithEmail(
  _prev: EmailAuthState,
  formData: FormData
): Promise<EmailAuthState> {
  const { checkLimit, recordFailure, clientIp } = await import('@/lib/ratelimit');
  const ipKey = `login:ip:${await clientIp()}`;
  const parsed = z
    .object({ email: emailSchema, password: z.string().min(1).max(100), next: z.string().optional() })
    .safeParse({
      email: formData.get('email'),
      password: formData.get('password'),
      next: formData.get('next') || undefined,
    });
  if (!parsed.success) {
    recordFailure(ipKey, LOGIN_WINDOW_MS);
    return { error: 'credentials' };
  }

  // Tight budget on the targeted account, loose backstop on the source IP;
  // failures feed both, successes feed neither.
  const acctKey = `login:acct:${parsed.data.email}`;
  if (!checkLimit(ipKey, LOGIN_IP_LIMIT) || !checkLimit(acctKey, LOGIN_ACCOUNT_LIMIT)) {
    return { error: 'credentials' };
  }
  const fail = () => {
    recordFailure(ipKey, LOGIN_WINDOW_MS);
    recordFailure(acctKey, LOGIN_WINDOW_MS);
    return { error: 'credentials' as const };
  };

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user?.passwordHash || user.bannedAt) return fail();
  const { default: bcrypt } = await import('bcryptjs');
  const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!ok) return fail();

  await createSession(user.id);
  await redirectAfterAuth(parsed.data.next, user.role);
  return null;
}

const profileSchema = z.object({
  name: z.string().trim().min(2).max(60),
  telegramUsername: z
    .string()
    .trim()
    .regex(/^@?[a-zA-Z0-9_]{5,32}$/)
    .optional()
    .or(z.literal('')),
});

export type ProfileState = { error?: 'name' | 'telegram'; saved?: boolean } | null;

export async function updateProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await getSessionUser();
  if (!user) return { error: 'name' };
  const parsed = profileSchema.safeParse({
    name: formData.get('name'),
    telegramUsername: formData.get('telegramUsername') ?? '',
  });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { error: field === 'telegramUsername' ? 'telegram' : 'name' };
  }
  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: parsed.data.name,
      telegramUsername: parsed.data.telegramUsername
        ? parsed.data.telegramUsername.replace(/^@/, '')
        : null,
    },
  });
  // Refresh the RSC payload so the form's defaultValues reflect what was
  // saved (React resets uncontrolled inputs after a form action).
  revalidatePath('/', 'layout');
  return { saved: true };
}
