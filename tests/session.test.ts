import { beforeEach, describe, expect, it, vi } from 'vitest';

// In-memory stand-ins for the Next cookie store and Prisma.
const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}));

const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock('@/lib/db', () => ({ prisma: { user: { findUnique } } }));

import { createSession, destroySession, getSessionUser } from '@/lib/auth/session';

const USER = { id: 'u1', name: 'Test', role: 'USER', bannedAt: null };

describe('session', () => {
  beforeEach(() => {
    jar.clear();
    findUnique.mockReset();
  });

  it('round-trips: createSession then getSessionUser', async () => {
    findUnique.mockResolvedValue(USER);
    await createSession('u1');
    expect(jar.has('bete_session')).toBe(true);
    expect(await getSessionUser()).toEqual(USER);
    expect(findUnique).toHaveBeenCalledWith({ where: { id: 'u1' } });
  });

  it('returns null without a cookie', async () => {
    expect(await getSessionUser()).toBeNull();
  });

  it('returns null for a tampered token', async () => {
    await createSession('u1');
    jar.set('bete_session', jar.get('bete_session')!.slice(0, -2) + 'xx');
    expect(await getSessionUser()).toBeNull();
  });

  it('locks out banned users everywhere sessions are checked', async () => {
    findUnique.mockResolvedValue({ ...USER, bannedAt: new Date() });
    await createSession('u1');
    expect(await getSessionUser()).toBeNull();
  });

  it('destroySession clears the cookie', async () => {
    await createSession('u1');
    await destroySession();
    expect(jar.has('bete_session')).toBe(false);
    expect(await getSessionUser()).toBeNull();
  });
});
