import { expect, test } from '@playwright/test';
import { ADMIN, PATHS, URLS, USERS } from './fixtures';
import { adminEmailLogin, devLogin } from './helpers';

// Post-login routing rules (see lib/auth/postLogin.ts):
//   - explicit task destinations win for everyone
//   - otherwise users land on /listings, admins on /admin
//   - the account tab's next=/profile means "I tapped sign in"

test('gated pages send logged-out visitors to login with a next param', async ({ page }) => {
  await page.goto(PATHS.profile);
  await expect(page).toHaveURL(URLS.loginNextProfile);
  await page.goto(PATHS.post);
  await expect(page).toHaveURL(URLS.loginNextPost);
});

test('normal user lands on the feed after a plain login', async ({ page }) => {
  await page.goto(PATHS.login);
  await devLogin(page, USERS.plainRenter);
  await expect(page).toHaveURL(URLS.listings);
});

test('profile tab login lands normal users on the feed', async ({ page }) => {
  await page.goto(PATHS.profile);
  await expect(page).toHaveURL(URLS.loginNextProfile);
  await devLogin(page, USERS.profileRenter);
  await expect(page).toHaveURL(URLS.listings);
});

test('explicit destination wins for normal users', async ({ page }) => {
  await page.goto(PATHS.post);
  await expect(page).toHaveURL(URLS.login);
  await devLogin(page, USERS.explicitRenter);
  await expect(page).toHaveURL(URLS.post);
});

test.describe('admin routing', () => {
  test.skip(!ADMIN.email || !ADMIN.password, 'SEED_ADMIN_EMAIL/PASSWORD not set');

  test('admin lands on /admin after a plain login', async ({ page }) => {
    await page.goto(PATHS.login);
    await adminEmailLogin(page);
    await expect(page).toHaveURL(URLS.admin);
  });

  test('admin coming from the account tab lands on /admin, not /profile', async ({ page }) => {
    await page.goto(PATHS.profile);
    await expect(page).toHaveURL(URLS.loginNextProfile);
    await adminEmailLogin(page);
    await expect(page).toHaveURL(URLS.admin);
  });

  test('explicit task destination still wins for admins', async ({ page }) => {
    await page.goto(PATHS.post);
    await expect(page).toHaveURL(URLS.login);
    await adminEmailLogin(page);
    await expect(page).toHaveURL(URLS.post);
  });
});
