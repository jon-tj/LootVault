import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/LootVault/);
});

test('get started link', async ({ page }) => {
  await page.goto('/');

  // Click the get started link.
  await page.getByRole('link', { name: 'games' }).click();

  // Expects page to have a heading with the name of Installation.
  await expect(page).toHaveURL('/?filter=Games'); // Can also match with regex: /Games/
});
