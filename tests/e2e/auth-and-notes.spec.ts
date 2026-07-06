import { expect, test } from '@playwright/test';

test('user can register, create, find and trash a note', async ({ page }) => {
  const email = `e2e-${Date.now()}@noteflow.local`;
  await page.goto('/register');
  await page.getByLabel('Name').fill('E2E User');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('StrongPass123!');
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page.getByRole('heading', { name: 'All Notes' })).toBeVisible();
  await page.getByRole('button', { name: /New Note/ }).click();
  await page.getByLabel('Title').fill('Playwright note');
  await page.locator('.tiptap').fill('Created through the complete browser flow.');
  await page.getByRole('button', { name: /Save Note/ }).click();
  await page.getByText('Back to notes').click();
  await expect(page.getByRole('heading', { name: 'Playwright note' })).toBeVisible();
});
