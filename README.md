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
npx prisma migrate dev        # apply migrations
npx prisma db seed            # 12 users, 64 realistic Addis listings
npm run dev                   # http://localhost:3000
```

Sign-in is a dev stub (name + phone, no OTP). Production uses the Telegram
Login Widget (`AUTH_PROVIDER=telegram` + `TELEGRAM_BOT_TOKEN`); the same bot
sends saved-search alerts and renewal reminders (`NOTIFIER=telegram`).

`.env` keys: `DATABASE_URL`, `SESSION_SECRET`, `AUTH_PROVIDER`, `NOTIFIER`,
optional `TELEGRAM_BOT_TOKEN`, `PUBLIC_URL`, `CRON_SECRET`.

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

## Deploy (Fly.io)

See the header of `fly.toml` for the one-time setup commands. Photos persist
on a Fly volume for the MVP; swap `lib/storage.ts` to Tigris/S3 when scaling
past one machine.

## Post-MVP roadmap

Telegram bot deep-link login on mobile, saved-search alert digests, duplicate
photo detection (hashes already stored), featured listings for brokers,
Telebirr/Chapa rent-receipt records (the law already mandates e-payment),
for-sale listings.
