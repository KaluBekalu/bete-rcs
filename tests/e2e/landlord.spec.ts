import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import { LABELS, PATHS, POSTING, SELECTORS, URLS, USERS } from './fixtures';
import { devLogin } from './helpers';

// The landlord golden path: sign in, walk the 4-step wizard, publish, and
// find the listing in the feed-facing surfaces. This is the flow the whole
// supply side depends on.

test('post a listing end to end', async ({ page }) => {
  await page.goto(PATHS.post);
  await expect(page).toHaveURL(URLS.login);
  await devLogin(page, USERS.landlord);
  await expect(page).toHaveURL(URLS.post);

  // Step 1 (home facts): the wizard opens with sensible defaults; pick a
  // 2-bedroom apartment to make the resulting card distinctive.
  await page.getByRole('button', { name: LABELS.apartment, exact: true }).click();
  await page.getByRole('button', { name: POSTING.bedrooms, exact: true }).first().click();
  await page.getByRole('button', { name: LABELS.continue }).click();

  // Step 2 (photos + price): upload a generated image, then price it.
  const { name, mimeType, width, height, background } = POSTING.photo;
  const photo = await sharp({ create: { width, height, channels: 3, background } })
    .jpeg()
    .toBuffer();
  await page.locator(SELECTORS.fileInput).setInputFiles({ name, mimeType, buffer: photo });
  // The thumbnail appearing means the upload pipeline round-tripped.
  await expect(page.locator(SELECTORS.uploadedThumb).first()).toBeVisible({ timeout: 20_000 });
  await page.locator('#price').fill(POSTING.price);
  await page.getByRole('button', { name: LABELS.continue }).click();

  // Step 3 (location): defaults (Bole/Gerji, approximate pin) are fine.
  await page.getByRole('button', { name: LABELS.publish }).click();
  await expect(page.getByText(LABELS.successTitle)).toBeVisible({ timeout: 20_000 });

  // The success screen links straight to the live listing.
  await page.getByRole('link', { name: LABELS.viewListing }).click();
  await expect(page).toHaveURL(URLS.listingDetail);
  await expect(page.getByText(POSTING.priceShown).first()).toBeVisible();
  await expect(page.locator(SELECTORS.telLink).first()).toBeVisible();

  // And the dashboard shows it as active.
  await page.goto(PATHS.my);
  await expect(page.getByText(POSTING.priceShown).first()).toBeVisible();
});

test('favorite a listing and find it in saved', async ({ page }) => {
  await page.goto(PATHS.login);
  await devLogin(page, USERS.favoriter);
  await expect(page).toHaveURL(URLS.listings);

  await page.locator(SELECTORS.listingCard).first().click();
  await expect(page).toHaveURL(URLS.listingDetail);
  const save = page.locator(SELECTORS.saveToggle).first();
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');

  await page.goto(PATHS.saved);
  await expect(page.locator(SELECTORS.listingCard).first()).toBeVisible();
});
