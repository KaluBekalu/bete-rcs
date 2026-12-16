import 'server-only';
import { createHash, createHmac } from 'node:crypto';
import { z } from 'zod';

// The signed payload the Telegram Login flow returns. Parsed from raw query
// params with zod so a malformed callback is rejected before verification
// rather than coerced through an unchecked cast.
const telegramAuthSchema = z.object({
  id: z.string().regex(/^\d+$/),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  username: z.string().optional(),
  photo_url: z.string().optional(),
  auth_date: z.string().regex(/^\d+$/),
  hash: z.string().regex(/^[a-f0-9]{64}$/),
});

export type TelegramAuthData = z.infer<typeof telegramAuthSchema>;

export function parseTelegramAuth(raw: Record<string, string | undefined>): TelegramAuthData | null {
  const parsed = telegramAuthSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

// Reject payloads older than this. Telegram signs auth_date at authorization,
// and for returning users oauth.telegram.org can hand back a payload whose
// auth_date is minutes old before the fragment-relay round trip even starts —
// so a tight window (e.g. 10 min) locks out legitimate logins on slow mobile
// networks. One hour still bounds replay far below the old 24h window.
const MAX_AUTH_AGE_SECONDS = 60 * 60; // 1 hour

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
  const fresh = Date.now() / 1000 - Number(data.auth_date) < MAX_AUTH_AGE_SECONDS;
  return hmac === hash && fresh;
}
