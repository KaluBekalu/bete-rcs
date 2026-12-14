import { expect, test } from '@playwright/test';
import { PATHS } from './fixtures';

// Security headers ship on every response (configured in next.config.ts).
test('responses carry the security headers', async ({ page }) => {
  const resp = await page.goto(PATHS.enHome);
  const headers = resp?.headers() ?? {};
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-frame-options']).toBe('DENY');
  // CSP is Report-Only for now: present, not enforcing, and scopes defaults.
  const csp = headers['content-security-policy-report-only'];
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(headers['content-security-policy']).toBeUndefined();
});
