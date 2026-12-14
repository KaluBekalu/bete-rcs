import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    // Migrations need a direct connection; through a pooler (Neon's -pooler
    // host is pgbouncer) advisory locks and DDL can hang. The app itself
    // keeps using the pooled DATABASE_URL via lib/db.ts.
    url: process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL!,
  },
  migrations: {
    seed: 'npx tsx prisma/seed.ts',
  },
});
