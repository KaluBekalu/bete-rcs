import { expect, test } from '@playwright/test';
import { PATHS, TEXT } from './fixtures';

// Market analysis pages: the /areas index links into per-subcity pages that
// show typical rent computed live from the demo seed.

test('areas index lists subcities with a path into each', async ({ page }) => {
  await page.goto(PATHS.areas);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const areaLinks = page.locator('a[href*="/areas/"]');
  expect(await areaLinks.count()).toBeGreaterThan(3);
});

test('an area page shows a typical rent and its listings', async ({ page }) => {
  await page.goto(PATHS.areaBole);
  await expect(page.getByRole('heading', { name: 'Bole', level: 1 })).toBeVisible();
  // The pooled median renders as an ETB figure from the seed data.
  await expect(page.getByText(TEXT.etb).first()).toBeVisible();
  // And the area's own listings are cross-linked.
  await expect(page.locator('a[href*="/listing/"]').first()).toBeVisible();
});

test('an unknown area slug is a not-found', async ({ page }) => {
  await page.goto(PATHS.areaMissing);
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
});
