import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';

// google.ts reads env at import time; rebuild the module per scenario.
async function loadGoogle(extra: Record<string, string> = {}) {
  vi.resetModules();
  for (const [k, v] of Object.entries(extra)) vi.stubEnv(k, v);
  return import('@/lib/auth/google');
}

const CREDS = {
  GOOGLE_CLIENT_ID: '1234567890.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'GOCSPX-test-secret',
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('googleEnabled', () => {
  it('is off without credentials', async () => {
    const { googleEnabled } = await loadGoogle();
    expect(googleEnabled()).toBe(false);
  });

  it('is on with both credentials', async () => {
    const { googleEnabled } = await loadGoogle(CREDS);
    expect(googleEnabled()).toBe(true);
  });
});

describe('buildAuthRequest', () => {
  it('builds a PKCE request whose challenge matches the verifier', async () => {
    const { buildAuthRequest } = await loadGoogle(CREDS);
    const { url, verifier } = buildAuthRequest('state-123');
    const u = new URL(url);
    expect(u.origin + u.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(u.searchParams.get('client_id')).toBe(CREDS.GOOGLE_CLIENT_ID);
    expect(u.searchParams.get('state')).toBe('state-123');
    expect(u.searchParams.get('code_challenge_method')).toBe('S256');
    expect(u.searchParams.get('redirect_uri')).toMatch(/\/api\/auth\/google\/callback$/);
    const expected = createHash('sha256')
      .update(verifier)
      .digest('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    expect(u.searchParams.get('code_challenge')).toBe(expected);
  });
});

describe('exchangeCode', () => {
  const idToken = (payload: object) =>
    `x.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.y`;

  it('returns the profile from a valid id_token', async () => {
    const { exchangeCode } = await loadGoogle(CREDS);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          id_token: idToken({ sub: 'g-1', email: 'a@b.c', name: 'Abebe' }),
        }),
      }))
    );
    expect(await exchangeCode('code', 'verifier')).toEqual({
      sub: 'g-1',
      email: 'a@b.c',
      name: 'Abebe',
    });
  });

  it('falls back to email when the payload has no name', async () => {
    const { exchangeCode } = await loadGoogle(CREDS);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ id_token: idToken({ sub: 'g-2', email: 'a@b.c' }) }),
      }))
    );
    expect((await exchangeCode('code', 'verifier'))?.name).toBe('a@b.c');
  });

  it('returns null on token-endpoint failure, missing token, or garbage', async () => {
    const { exchangeCode } = await loadGoogle(CREDS);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
    expect(await exchangeCode('c', 'v')).toBeNull();

    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({}) })));
    expect(await exchangeCode('c', 'v')).toBeNull();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, json: async () => ({ id_token: 'garbage' }) }))
    );
    expect(await exchangeCode('c', 'v')).toBeNull();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ id_token: idToken({ email: 'no-sub@b.c' }) }),
      }))
    );
    expect(await exchangeCode('c', 'v')).toBeNull();
  });
});
