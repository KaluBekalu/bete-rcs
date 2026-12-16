import 'server-only';
import { z } from 'zod';

// Central env validation: any server module importing from here makes builds
// and boots fail LOUDLY with a list of problems, instead of a cryptic crash
// deep inside Prisma or an auth flow.

const DEV_SESSION_SECRET = 'dev-secret-change-in-production';

// Empty strings (common in templated .env files) count as "not set".
const blankAsUndefined = <T extends z.ZodTypeAny>(inner: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), inner.optional());

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.string().min(1, 'required (postgresql://...)'),
    SESSION_SECRET: z.string().min(16, 'must be at least 16 characters'),
    AUTH_PROVIDER: z.enum(['dev', 'telegram']).default('dev'),
    NOTIFIER: z.enum(['console', 'telegram']).default('console'),
    PUBLIC_URL: blankAsUndefined(z.string().url()),
    CRON_SECRET: blankAsUndefined(z.string().min(16, 'must be at least 16 characters')),
    TELEGRAM_BOT_TOKEN: blankAsUndefined(z.string().regex(/^\d+:.+$/, 'expected <id>:<secret>')),
    TELEGRAM_BOT_USERNAME: blankAsUndefined(z.string().min(3)),
    TELEGRAM_LOGIN_ENABLED: blankAsUndefined(z.enum(['0', '1'])),
    GOOGLE_CLIENT_ID: blankAsUndefined(z.string().min(10)),
    GOOGLE_CLIENT_SECRET: blankAsUndefined(z.string().min(10)),
    RATE_LIMIT_DISABLED: blankAsUndefined(z.enum(['0', '1'])),
    // Dedicated salt for anonymous report dedup hashes. Kept separate from
    // SESSION_SECRET so rotating the session secret (which invalidates
    // sessions) doesn't also orphan the report dedup history.
    REPORT_DEDUP_SALT: blankAsUndefined(z.string().min(16, 'must be at least 16 characters')),
    // Product analytics (PostHog), dormant until set. Both are NEXT_PUBLIC_
    // (inlined at build) since PostHog runs in the browser.
    NEXT_PUBLIC_POSTHOG_KEY: blankAsUndefined(z.string().min(10)),
    NEXT_PUBLIC_POSTHOG_HOST: blankAsUndefined(z.string().url()),
  })
  .superRefine((v, ctx) => {
    const need = (cond: boolean, path: string, message: string) => {
      if (cond) ctx.addIssue({ code: 'custom', path: [path], message });
    };
    need(
      v.NOTIFIER === 'telegram' && !v.TELEGRAM_BOT_TOKEN,
      'TELEGRAM_BOT_TOKEN',
      'required when NOTIFIER=telegram'
    );
    need(
      v.TELEGRAM_LOGIN_ENABLED === '1' && (!v.TELEGRAM_BOT_TOKEN || !v.TELEGRAM_BOT_USERNAME),
      'TELEGRAM_BOT_USERNAME',
      'bot token and username required when TELEGRAM_LOGIN_ENABLED=1'
    );
    need(
      !!v.GOOGLE_CLIENT_ID !== !!v.GOOGLE_CLIENT_SECRET,
      'GOOGLE_CLIENT_SECRET',
      'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set together'
    );
    if (v.NODE_ENV === 'production') {
      need(!v.PUBLIC_URL, 'PUBLIC_URL', 'required in production');
    }
  });

// Exported for tests; the app only ever consumes the `env` singleton below.
export function parseEnv(source: Record<string, string | undefined>) {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  // Local production builds are legitimate; a weak secret in a *deployed*
  // production environment is not — warn loudly instead of blocking builds.
  if (parsed.data.NODE_ENV === 'production' && parsed.data.SESSION_SECRET === DEV_SESSION_SECRET) {
    console.warn('[env] WARNING: SESSION_SECRET is the dev default — change it before serving real users.');
  }
  // Legitimate for CI e2e (production build on a runner); never on a deploy.
  if (parsed.data.NODE_ENV === 'production' && parsed.data.RATE_LIMIT_DISABLED === '1') {
    console.warn('[env] WARNING: RATE_LIMIT_DISABLED=1 — rate limiting is OFF. Only for test environments.');
  }
  return parsed.data;
}

export const env = parseEnv(process.env);
