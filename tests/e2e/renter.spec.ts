import { expect, test } from '@playwright/test';
import { PATHS, SELECTORS, TEXT, URLS } from './fixtures';

// The core renter journey: land, browse, open a listing, reach the contact
// action. Runs against the demo seed.

test('landing page renders with a path into the feed', async ({ page }) => {
  await page.goto(PATHS.enHome);
  await expect(page).toHaveTitle(/Bete/i);
  // The hero CTA into the listings feed is the landing page's one job.
  await expect(page.locator(SELECTORS.feedLink).first()).toBeVisible();
});

test('feed shows listing cards and opens a detail with contact bar', async ({ page }) => {
  await page.goto(PATHS.listings);

  const cards = page.locator(SELECTORS.listingCard);
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBeGreaterThan(3);

  // Every card must carry the two decision-critical facts: price and place.
  await expect(cards.first().getByText(TEXT.etb)).toBeVisible();

  await cards.first().click();
  await expect(page).toHaveURL(URLS.listingDetail);

  // Two taps from feed to contact: the sticky bar must expose a phone link.
  await expect(page.locator(SELECTORS.telLink).first()).toBeVisible();
});

test('missing listing shows not-found with a noindex signal and a way back', async ({ page }) => {
  // With a loading.tsx boundary the response streams, so Next keeps a 200
  // status and injects noindex instead (see bundled not-found docs).
  await page.goto(PATHS.missingListing);
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
  await expect(page.locator(SELECTORS.feedLink).first()).toBeVisible();
});

test('filters narrow the feed', async ({ page }) => {
  await page.goto(PATHS.listingsCheap);
  // The cheap band exists in the demo seed (rooms from ~3,500 ETB).
  await expect(page.locator(SELECTORS.listingCard).first()).toBeVisible();
  await page.goto(PATHS.listingsImpossible);
  // An impossible band shows the empty state instead of cards.
  await expect(page.locator(SELECTORS.listingCard)).toHaveCount(0);
});
