# Bete (ቤቴ): homes for rent in Addis Ababa

A mobile-first rental marketplace for Ethiopia. Amharic-first, tiny pages for
expensive data plans, and built around the two things no existing channel
offers renters: **trust** (verified posters, enforced freshness, real photos,
map placement) and **price transparency** (neighborhood typical-rent anchors).

## Why these features (research-grounded)

- **Jiji dominates online listings but stops at sub-city granularity and skews
  upmarket** (~70% of Addis rentals above ETB 60k/mo). Bete serves the
  mass market with map-level location and honest price context.
- **Rent Proclamation No. 1320/2024** caps advance rent at 2 months, requires
  registered written leases, and bans cash rent payments. Bete enforces the
  advance cap in the post flow, explains the law in plain Amharic/English
  (`/guide`), and ships a compliant lease template (`/guide/lease`).
- **Telegram is where Ethiopian rental liquidity lives.** Bete uses Telegram
  for login (no SMS gateway needed), contact buttons, share cards, and
  saved-search alerts instead of fighting it.
- **Qefira died monetizing ads with no transaction anchor.** Bete keeps both
  sides free at launch; architecture leaves room for featured listings later.

## Stack

Next.js 16 (App Router, server components), TypeScript, Tailwind 4,
PostgreSQL + Prisma 7 (pg adapter), next-intl (Amharic default + English),
Leaflet + OSM raster tiles (no WebGL, runs on low-end Androids), sharp WebP
image pipeline, jose session cookies.

## Local development

```bash
docker compose up -d          # Postgres on :5433
npm install
npm run db:migrate            # apply migrations
npm run db:seed:demo          # 12 users, 64 realistic Addis listings
npm run dev                   # http://localhost:3000
```

Sign-in is a dev stub (name + phone, no OTP). Production uses the Telegram
Login Widget (`AUTH_PROVIDER=telegram` + `TELEGRAM_BOT_TOKEN`); the same bot
sends saved-search alerts and renewal reminders (`NOTIFIER=telegram`).

See `.env.example` for all keys (validated at boot by `lib/env.ts`) and the
Operations section below for the production secrets checklist.

## Architecture notes

- `lib/listings.ts`: shared filter → Prisma where builder for list, map, count.
- `lib/medians.ts`: "typical rent" anchor; only compares same-bedroom (and
  same-type for studios/rooms) listings, hides itself below 3 samples.
- `lib/storage.ts` / `lib/notify.ts` / auth providers: interfaces with dev
  implementations; production swaps Tigris/Telegram without touching callers.
- Listings auto-expire after 30 days (`expiresAt` filtered at query time);
  renewal is one tap from `/my` or the Telegram reminder.
- Reports auto-hide a listing after 3 independent reports.
- `/api/cron/reminders`: hit daily with `Authorization: Bearer $CRON_SECRET`
  to send expiry reminders.

## Operations

Live at **https://bete-et.fly.dev** (Fly app `bete-et`, region `jnb`). Database
is **Neon Postgres**; the app uses the pooled connection string and migrations
use the direct (non-pooler) one.

### How a deploy happens

Every push to `main` runs CI (GitHub Actions, `.github/workflows/ci.yml`). The
deploy job is gated on **all** checks passing: lint + typecheck, unit tests +
coverage, Next build, a migrations + drift check, the Playwright e2e suite, and
a Docker build. Only then does it run `prisma migrate deploy` against prod and
`flyctl deploy`, finishing with a smoke check against `/api/health`. You don't
deploy by hand; you merge to `main`.

_A "gate" here means the deploy simply won't run unless that check is green._

### Rolling back a bad deploy

Fly keeps every released image. To revert:

```bash
flyctl releases -a bete-et                 # list releases, newest first
flyctl deploy -a bete-et --image <older-image-ref>   # redeploy a known-good one
```

A rollback ships the old **code**; it does not undo a database migration. Our
migrations are additive, so a code rollback is normally safe. If a migration
itself is the problem, write a new corrective migration rather than editing
history.

### Running migrations out of band

Migrations normally run inside the deploy. To run them against prod separately
(e.g. a heavy migration you want to apply before shipping the code), use the
manual **"Migrate production DB"** workflow (`.github/workflows/migrate.yml`,
Actions tab → Run workflow). It uses the `PROD_DIRECT_DATABASE_URL` repo secret.

### Scheduled jobs

`.github/workflows/cron.yml` hits the app's cron endpoints daily
(`/api/cron/market-stats` to snapshot neighborhood medians,
`/api/cron/reminders` to nudge owners of soon-expiring listings). Both
authenticate with a `CRON_SECRET` bearer token.

### Environment variables & secrets

`lib/env.ts` validates everything at boot and fails loudly if something's
missing. See `.env.example` for the full annotated list. Server secrets are set
with `flyctl secrets set KEY=value -a bete-et`; `NEXT_PUBLIC_*` values are build
args (inlined into the browser bundle), so changing them needs a redeploy.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Pooled Neon connection (app runtime) |
| `DIRECT_DATABASE_URL` | for migrations | Direct Neon connection (Prisma CLI) |
| `SESSION_SECRET` | yes | Signs session cookies (≥16 chars) |
| `PUBLIC_URL` | prod | Absolute base for links/redirects |
| `AUTH_PROVIDER` / `NOTIFIER` | — | `telegram` in prod, `dev`/`console` locally |
| `TELEGRAM_BOT_TOKEN` / `_USERNAME` / `_LOGIN_ENABLED` | for Telegram | Login + alerts (needs a non-`fly.dev` domain) |
| `GOOGLE_CLIENT_ID` / `_SECRET` | for Google | OAuth sign-in (set as a pair) |
| `CRON_SECRET` | for cron | Guards the cron endpoints; also a GitHub Actions repo secret |
| `REPORT_DEDUP_SALT` | optional | Stable salt for report dedup (falls back to `SESSION_SECRET`) |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | optional | Error monitoring (off until set) |
| `NEXT_PUBLIC_POSTHOG_KEY` / `_HOST` | optional | Product analytics (off until set) |
| `SEED_ADMIN_EMAIL` / `_PASSWORD` | optional | Upsert the admin account on seed |

### After merging anything, ask: new env vars?

Several PRs add optional integrations that stay dormant until you configure
them (Sentry, PostHog, custom-domain Telegram login). The PR descriptions list
exactly what to set. Third-party accounts you may still need to create: a
Sentry project, a PostHog project, and a custom domain for Telegram login.

## Deploy (Fly.io)

See the header of `fly.toml` for the one-time setup commands. Photos persist
on a Fly volume for the MVP; swap `lib/storage.ts` to Tigris/S3 when scaling
past one machine.

## Post-MVP roadmap

Telegram bot deep-link login on mobile, saved-search alert digests, duplicate
photo detection (hashes already stored), featured listings for brokers,
Telebirr/Chapa rent-receipt records (the law already mandates e-payment),
for-sale listings.
