import { describe, expect, it } from 'vitest';
import { parseEnv } from '@/lib/env';

const BASE = {
  DATABASE_URL: 'postgresql://x:x@localhost:5432/x',
  SESSION_SECRET: 'long-enough-secret-here',
};

describe('parseEnv', () => {
  it('accepts a minimal valid config with defaults', () => {
    const env = parseEnv(BASE);
    expect(env.AUTH_PROVIDER).toBe('dev');
    expect(env.NOTIFIER).toBe('console');
    expect(env.NODE_ENV).toBe('development');
  });

  it('fails loudly, naming every missing variable', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
    expect(() => parseEnv({})).toThrow(/SESSION_SECRET/);
  });

  it('treats blank strings as unset (templated .env files)', () => {
    const env = parseEnv({ ...BASE, TELEGRAM_BOT_TOKEN: '', PUBLIC_URL: '' });
    expect(env.TELEGRAM_BOT_TOKEN).toBeUndefined();
    expect(env.PUBLIC_URL).toBeUndefined();
  });

  it('rejects short session secrets', () => {
    expect(() => parseEnv({ ...BASE, SESSION_SECRET: 'short' })).toThrow(/SESSION_SECRET/);
  });

  it('requires a bot token when the telegram notifier is on', () => {
    expect(() => parseEnv({ ...BASE, NOTIFIER: 'telegram' })).toThrow(/TELEGRAM_BOT_TOKEN/);
    expect(
      parseEnv({ ...BASE, NOTIFIER: 'telegram', TELEGRAM_BOT_TOKEN: '123:abc' }).NOTIFIER
    ).toBe('telegram');
  });

  it('requires token and username when telegram login is enabled', () => {
    expect(() => parseEnv({ ...BASE, TELEGRAM_LOGIN_ENABLED: '1' })).toThrow(
      /TELEGRAM_BOT_USERNAME/
    );
    const ok = parseEnv({
      ...BASE,
      TELEGRAM_LOGIN_ENABLED: '1',
      TELEGRAM_BOT_TOKEN: '123:abc',
      TELEGRAM_BOT_USERNAME: 'bete_etbot',
    });
    expect(ok.TELEGRAM_LOGIN_ENABLED).toBe('1');
  });

  it('requires the Google credentials as a pair', () => {
    expect(() => parseEnv({ ...BASE, GOOGLE_CLIENT_ID: '1234567890.apps' })).toThrow(
      /GOOGLE_CLIENT_SECRET/
    );
  });

  it('requires PUBLIC_URL in production', () => {
    expect(() => parseEnv({ ...BASE, NODE_ENV: 'production' })).toThrow(/PUBLIC_URL/);
    const ok = parseEnv({ ...BASE, NODE_ENV: 'production', PUBLIC_URL: 'https://bete.example' });
    expect(ok.PUBLIC_URL).toBe('https://bete.example');
  });

  it('only accepts 0/1 for RATE_LIMIT_DISABLED', () => {
    expect(() => parseEnv({ ...BASE, RATE_LIMIT_DISABLED: 'yes' })).toThrow(
      /RATE_LIMIT_DISABLED/
    );
    expect(parseEnv({ ...BASE, RATE_LIMIT_DISABLED: '1' }).RATE_LIMIT_DISABLED).toBe('1');
  });
});
