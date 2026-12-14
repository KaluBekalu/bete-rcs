import { describe, expect, it } from 'vitest';
import { createHash, createHmac } from 'node:crypto';
import { verifyTelegramAuth, type TelegramAuthData } from '@/lib/auth/telegram';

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

  it('rejects stale payloads (>24h)', () => {
    const data = sign({
      id: '42',
      auth_date: String(Math.floor(Date.now() / 1000) - 90_000),
    });
    expect(verifyTelegramAuth(data, BOT_TOKEN)).toBe(false);
  });
});
