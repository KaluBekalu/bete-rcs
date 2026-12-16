import { describe, expect, it } from 'vitest';
import { createHash, createHmac } from 'node:crypto';
import {
  parseTelegramAuth,
  verifyTelegramAuth,
  type TelegramAuthData,
} from '@/lib/auth/telegram';

const BOT_TOKEN = '123456:TEST-TOKEN';

function sign(fields: Omit<TelegramAuthData, 'hash'>): TelegramAuthData {
  const checkString = Object.entries(fields)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join('\n');
  const secretKey = createHash('sha256').update(BOT_TOKEN).digest();
  const hash = createHmac('sha256', secretKey).update(checkString).digest('hex');
  return { ...fields, hash };
}

const freshDate = () => String(Math.floor(Date.now() / 1000) - 60);

describe('verifyTelegramAuth', () => {
  it('accepts a correctly signed fresh payload', () => {
    const data = sign({
      id: '42',
      first_name: 'Sara',
      username: 'sara_t',
      auth_date: freshDate(),
    });
    expect(verifyTelegramAuth(data, BOT_TOKEN)).toBe(true);
  });

  it('rejects tampered fields', () => {
    const data = sign({ id: '42', first_name: 'Sara', auth_date: freshDate() });
    expect(verifyTelegramAuth({ ...data, username: 'attacker' }, BOT_TOKEN)).toBe(false);
  });

  it('rejects a wrong bot token', () => {
    const data = sign({ id: '42', auth_date: freshDate() });
    expect(verifyTelegramAuth(data, 'other:token')).toBe(false);
  });

  it('accepts a payload from a returning user within the hour', () => {
    // oauth.telegram.org replays a previously-signed payload for returning
    // users; its auth_date can be minutes old through no fault of the user.
    const returning = sign({
      id: '42',
      auth_date: String(Math.floor(Date.now() / 1000) - 700), // ~11.6 min
    });
    expect(verifyTelegramAuth(returning, BOT_TOKEN)).toBe(true);
  });

  it('rejects payloads older than the 1-hour window', () => {
    const stale = sign({
      id: '42',
      auth_date: String(Math.floor(Date.now() / 1000) - 3700), // ~62 min
    });
    expect(verifyTelegramAuth(stale, BOT_TOKEN)).toBe(false);
  });
});

describe('parseTelegramAuth', () => {
  const valid = {
    id: '42',
    auth_date: '1720000000',
    hash: 'a'.repeat(64),
    username: 'sara_t',
  };

  it('parses a well-formed payload', () => {
    expect(parseTelegramAuth(valid)?.id).toBe('42');
  });

  it('rejects non-numeric id / auth_date and malformed hash', () => {
    expect(parseTelegramAuth({ ...valid, id: 'abc' })).toBeNull();
    expect(parseTelegramAuth({ ...valid, auth_date: 'today' })).toBeNull();
    expect(parseTelegramAuth({ ...valid, hash: 'short' })).toBeNull();
    expect(parseTelegramAuth({})).toBeNull();
  });
});
