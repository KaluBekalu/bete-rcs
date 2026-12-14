import { type Page } from '@playwright/test';
import { ADMIN, LABELS, SELECTORS } from './fixtures';

// The dev provider form lives in a collapsed <details> on the login page.
export async function devLogin(page: Page, user: { name: string; phone: string }) {
  await page.getByText(LABELS.devSignIn).click();
  const form = page.locator(SELECTORS.devForm);
  await form.locator('input[name="name"]').fill(user.name);
  await form.locator('input[name="phone"]').fill(user.phone);
  await form.locator('button[type="submit"]').click();
}

export async function adminEmailLogin(page: Page) {
  const form = page.locator(SELECTORS.emailForm);
  await form.locator('input[name="email"]').fill(ADMIN.email!);
  await form.locator('input[name="password"]').fill(ADMIN.password!);
  await form.locator('button[type="submit"]').click();
}
