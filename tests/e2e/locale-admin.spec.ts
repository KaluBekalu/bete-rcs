import { expect, test } from '@playwright/test';
import { ADMIN, PATHS, TEXT, URLS } from './fixtures';
import { adminEmailLogin } from './helpers';

test('Amharic is the default locale, English lives under /en', async ({ page }) => {
  await page.goto(PATHS.home);
  // The Amharic landing must actually render Ethiopic text.
  await expect(page.locator('body')).toContainText(TEXT.ethiopic);

  await page.goto(PATHS.listings);
  await expect(page.locator('body')).toContainText(TEXT.homesEn);
});

test.describe('admin panel', () => {
  test.skip(!ADMIN.email || !ADMIN.password, 'SEED_ADMIN_EMAIL/PASSWORD not set');

  test('admin overview renders after login', async ({ page }) => {
    await page.goto(PATHS.login);
    await adminEmailLogin(page);
    await expect(page).toHaveURL(URLS.admin);
    // The dashboard shows live aggregates; any numeric stat proves the
    // role-gated queries ran.
    await expect(page.locator('body')).toContainText(TEXT.anyDigit);
  });

  test('non-admins are kept out of /admin', async ({ page }) => {
    await page.goto(PATHS.admin);
    // Logged out (or non-admin) must never see the dashboard.
    await expect(page).not.toHaveURL(URLS.adminExact);
  });
});
