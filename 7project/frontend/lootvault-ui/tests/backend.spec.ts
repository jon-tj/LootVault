import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/LootVault/);
});

test('check backend is up', async ({ page }) => {
  await page.goto('/');

  // Click the button to filter by the Game category
  await page.getByRole('link', { name: /games/i }).click();

  await expect(page).toHaveURL('/?filter=Games'); // Can also match with regex: /Games/
});

test('admin can add product and verify it on homepage', async ({ page }) => {
  // Step 1: Go to login page
  await page.goto('/login');

  // Step 2: Fill in login credentials
  await page.getByPlaceholder('Email').fill('debugAdmin');
  await page.getByPlaceholder('Password').fill('debugAdmin');
  await page.locator('#loginButton').click();

  // Step 3: Navigate to admin products page
  await page.goto('/admin/products');

  // Step 4: Fill in the new product form
  const productName = 'Playwright Test Product';
  const description = 'A product created during automated Playwright testing.';
  const category = 'Games';
  const price = '19.99';

  //TODO: fails to getByPlaceholder for some reason :(
  // Wait for the form to appear
  // await expect(page.getByPlaceholder('Product name')).toBeVisible();

  // Fill in each field
  await page.getByPlaceholder('Product name').fill(productName);
  await page.getByPlaceholder('Description').fill(description);
  await page.locator('select').selectOption({ label: category });
  await page.getByPlaceholder('Price').fill(price);

  // Step 5: Click "Add Product"
  await page.getByRole('button', { name: 'Add Product' }).click();

  // Optional: wait for confirmation if app shows any success message
  // await expect(page.getByText(/product added successfully/i)).toBeVisible();

  // Step 6: Go to homepage
  await page.goto('/');

  // Step 7: Find and open the newly added product
  await page.getByText(productName, { exact: true }).click();

  // Step 8: Verify product details
  await expect(page.getByText(description)).toBeVisible();
  await expect(page.getByText(category)).toBeVisible();
});
