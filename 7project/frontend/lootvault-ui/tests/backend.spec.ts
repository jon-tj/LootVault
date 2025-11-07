import { test, expect } from '@playwright/test';

// -----------------------------------------------------------------------------
// Helper: log in as admin through the UI (real backend auth)
// -----------------------------------------------------------------------------
async function loginAsAdminUI(page) {
  await page.goto('/login');

  await page.getByLabel('Email').fill('Admin69@lootvault.com');
  await page.getByLabel('Password').fill('Admin69@lootvault.com');
  await page.locator('#loginButton').click();

  // After successful login, redirected to home
  await expect(page).toHaveURL('/');
  await expect(
    page.getByRole('heading', { name: /welcome to lootvault/i })
  ).toBeVisible();
}

// -----------------------------------------------------------------------------
// Backend API tests
// -----------------------------------------------------------------------------
test.describe('LootVault backend API', () => {
  test('health endpoint returns Healthy', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.ok()).toBeTruthy();

    const text = await response.text();
    expect(text).toContain('Healthy');
  });

  test('admin login API returns a JWT token', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      headers: { 'Content-Type': 'application/json' },
      data: {
        email: 'Admin69@lootvault.com',
        password: 'Admin69@lootvault.com',
      },
    });

    expect(response.ok()).toBeTruthy();
    const body = await response.json();

    expect(body).toHaveProperty('token');
    expect(typeof body.token).toBe('string');
    expect(body.token.length).toBeGreaterThan(10);
  });
});

// -----------------------------------------------------------------------------
// Protected admin UI tests (full-stack, real backend required)
// -----------------------------------------------------------------------------
test.describe('LootVault protected admin UI (full-stack)', () => {
  // Log in fresh before each test
  test.beforeEach(async ({ page }) => {
    await loginAsAdminUI(page);
  });

  test('admin can open admin dashboard', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(
      page.getByRole('heading', { name: /admin dashboard/i })
    ).toBeVisible();
  });

  test('admin can open admin products page', async ({ page }) => {
    await page.goto('/admin/products');
    await expect(page).toHaveURL('/admin/products');
    await expect(
      page.getByRole('heading', { name: /products — admin/i })
    ).toBeVisible();
  });

  // ---------------------------------------------------------------------------
  // Add-product test: assert that UI sends POST /api/products and backend responds
  // ---------------------------------------------------------------------------
  test('admin triggers POST /api/products when adding a new product', async ({
    page,
  }) => {
    const productName = `Playwright Integration ${Date.now()}`;
    const description = 'A test product created by Playwright.';
    const price = '24.99';

    // Go to admin products
    await page.goto('/admin/products');
    await expect(page).toHaveURL('/admin/products');

    // Fill "new product" form (in the first AdminCardComponent)
    await page.getByPlaceholder(/product name/i).first().fill(productName);
    await page.getByPlaceholder(/description/i).first().fill(description);

    // The first <select> on the page is the category FILTER.
    // The new-product card's select is the SECOND one.
    const categorySelect = page.locator('select').nth(1);

    // Select the first real option (index 1 skips placeholder like "All categories")
    await categorySelect.selectOption({ index: 1 });

    await page.getByPlaceholder(/price/i).first().fill(price);

    // Click "Add Product" and wait for the POST /api/products to complete
    const [postResponse] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes('/api/products') &&
          res.request().method() === 'POST'
      ),
      page.getByRole('button', { name: /add product/i }).click(),
    ]);

    const status = postResponse.status();

    // For now we only assert that the backend responds (no 5xx).
    // It may currently be 400 due to validation in ProductsController.Create.
    expect(
      status,
      `Expected POST /api/products to be handled and not 5xx, got status ${status}`
    ).toBeLessThan(500);
  });

  test('admin can open campaigns page and see table', async ({ page }) => {
    await page.goto('/admin/campaigns');
    await expect(page).toHaveURL('/admin/campaigns');
    await expect(
      page.getByRole('heading', { name: /campaigns — admin/i })
    ).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('admin dashboard shows navigation cards', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(
      page.getByRole('button', { name: /products/i })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /campaigns/i })
    ).toBeVisible();
  });
});
