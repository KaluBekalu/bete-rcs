import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';

// E2E suite. Requirements: a migrated database seeded with the demo dataset
// and an admin (`npx tsx prisma/seed.ts --demo` with SEED_ADMIN_* set), and a
// server on :3000. Locally an already-running `npm run dev` is reused; in CI
// the webServer block builds and starts the production server itself.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  // Auth flows mutate cookies per context, safe in parallel; keep a couple of
  // workers so the suite stays fast without hammering the dev server.
  workers: 2,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${process.env.E2E_PORT ?? 3000}`,
    trace: 'on-first-retry',
  },
  // Mobile-first product, mobile-first tests.
  projects: [{ name: 'mobile-chrome', use: devices['Pixel 7'] }],
  // Set E2E_PORT when :3000 is taken by another project's dev server.
  webServer: {
    command: `npm run build && npm run start -- -p ${process.env.E2E_PORT ?? 3000}`,
    url: `http://localhost:${process.env.E2E_PORT ?? 3000}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
