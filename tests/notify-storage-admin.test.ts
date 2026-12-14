import { afterEach, describe, expect, it, vi } from 'vitest';

// Small singletons that pick their implementation from env at import time —
// rebuild the module per scenario, like google.test.ts does.

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('notifier', () => {
  it('defaults to the console notifier', async () => {
    vi.resetModules();
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const { notifier } = await import('@/lib/notify');
    await notifier.send('42', 'hello');
    expect(log).toHaveBeenCalledWith(expect.stringContaining('tg:42'));
  });

  it('posts to the Bot API when NOTIFIER=telegram', async () => {
    vi.resetModules();
    vi.stubEnv('NOTIFIER', 'telegram');
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '123:abc');
    const fetchMock = vi.fn(async (_url: string, init: { body: string }) => {
      void _url;
      void init;
      return { ok: true };
    });
    vi.stubGlobal('fetch', fetchMock);
    const { notifier } = await import('@/lib/notify');
    await notifier.send('42', 'ሰላም');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.telegram.org/bot123:abc/sendMessage',
      expect.objectContaining({ method: 'POST' })
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      chat_id: '42',
      text: 'ሰላም',
    });
  });

  it('swallows network failures instead of crashing the caller', async () => {
    vi.resetModules();
    vi.stubEnv('NOTIFIER', 'telegram');
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '123:abc');
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('down'))));
    const { notifier } = await import('@/lib/notify');
    await expect(notifier.send('42', 'x')).resolves.toBeUndefined();
  });
});

describe('storage', () => {
  it('writes under public/uploads and returns the public URL', async () => {
    vi.resetModules();
    const mkdir = vi.fn(async () => undefined);
    const writeFile = vi.fn(async () => undefined);
    vi.doMock('node:fs/promises', () => ({ mkdir, writeFile }));
    const { storage } = await import('@/lib/storage');
    const url = await storage.save(Buffer.from('img'), 'a.webp', 'image/webp');
    expect(url).toBe('/uploads/a.webp');
    expect(mkdir).toHaveBeenCalledWith(expect.stringContaining('public'), { recursive: true });
    expect(writeFile).toHaveBeenCalledWith(
      expect.stringMatching(/uploads[/\\]a\.webp$/),
      expect.any(Buffer)
    );
    vi.doUnmock('node:fs/promises');
  });
});

describe('getAdminUser', () => {
  it('returns the user only for the ADMIN role', async () => {
    vi.resetModules();
    const getSessionUser = vi.fn();
    vi.doMock('@/lib/auth/session', () => ({ getSessionUser }));
    const { getAdminUser } = await import('@/lib/auth/admin');

    getSessionUser.mockResolvedValue({ id: 'a', role: 'ADMIN' });
    expect(await getAdminUser()).toEqual({ id: 'a', role: 'ADMIN' });

    getSessionUser.mockResolvedValue({ id: 'u', role: 'USER' });
    expect(await getAdminUser()).toBeNull();

    getSessionUser.mockResolvedValue(null);
    expect(await getAdminUser()).toBeNull();
    vi.doUnmock('@/lib/auth/session');
  });
});
