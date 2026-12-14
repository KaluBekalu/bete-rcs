import 'server-only';
import { createHash, createHmac } from 'node:crypto';

export type TelegramAuthData = {
  id: string;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: string;
  hash: string;
};

// Verifies a Telegram Login Widget payload per https://core.telegram.org/widgets/login
// Used in production; the dev auth provider bypasses this.
export function verifyTelegramAuth(data: TelegramAuthData, botToken: string): boolean {
  const { hash, ...fields } = data;
  const checkString = Object.entries(fields)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join('\n');
  const secretKey = createHash('sha256').update(botToken).digest();
  const hmac = createHmac('sha256', secretKey).update(checkString).digest('hex');
  const fresh = Date.now() / 1000 - Number(data.auth_date) < 86400;
  return hmac === hash && fresh;
}
