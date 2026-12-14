import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      // Coverage is measured over the server logic in lib/; pages and
      // components are exercised by the Playwright e2e suite instead.
      include: ['lib/**'],
      exclude: ['lib/generated/**', 'lib/client/**'],
      // Ratchet: raise these as coverage rises, never lower them.
      thresholds: { lines: 90, statements: 90, branches: 85, functions: 85 },
    },
    env: {
      // lib/db instantiates the Prisma client at import time; the connection
      // itself is lazy, so a dummy URL is enough for unit tests.
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      SESSION_SECRET: 'test-secret-with-length',
    },
  },
  resolve: {
    alias: {
      // Next.js RSC guard — meaningless under vitest.
      'server-only': fileURLToPath(new URL('./tests/helpers/empty.ts', import.meta.url)),
      '@': fileURLToPath(new URL('.', import.meta.url)),
    },
  },
});
