// tests/frontend.spec.ts
import { test, expect } from '@playwright/test';

/**
 * Fake JWT that AuthContext.jwtDecode can parse.
 * Payload:
 * {
 *   "email": "admin@example.com",
 *   "http://schemas.microsoft.com/ws/2008/06/identity/claims/role": ["Admin"]
 * }
 *
 * Signature is irrelevant for the frontend; jwt-decode doesn't verify it.
 */
const FAKE_ADMIN_JWT =
  'eyJhbGciOiAiSFMyNTYiLCAidHlwIjogIkpXVCJ9.' +
  'eyJlbWFpbCI6ImFkbWluQGV4YW1wbGUuY29tIiwiaHR0cDovL3NjaGVtYXMubWljcm9zb2Z0LmNvbS93cy8yMDA4LzA2L2lkZW50aXR5L2NsYWltcy9yb2xlIjpbIkFkbWluIl19.' +
  'signature';

test.describe('LootVault frontend (no backend dependency)', () => {
  test('home page has title and welcome banner', async ({ page }) => {
    await page.goto('/');

    // document title
    await expect(page).toHaveTitle(/LootVault/i);

    // banner text from AppContent
    await expect(
      page.getByRole('heading', { name: /welcome to lootvault/i })
    ).toBeVisible();

    await expect(
      page.getByText(/your one-stop shop for all things gaming/i)
    ).toBeVisible();
  });

  test('user can filter products by Games from home page', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', { name: /games/i }).click();
    await expect(page).toHaveURL(/filter=Games/i);
  });

  test('header navigation: user can open cart and login pages', async ({ page }) => {
    await page.goto('/');

    // Cart
    await page.getByRole('link', { name: /cart/i }).click();
    await expect(page).toHaveURL(/\/cart$/);

    // Back home
    await page.goBack();
    await expect(page).toHaveURL('/');

    // Login
    await page.getByRole('link', { name: /login/i }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('login page renders email/password fields and login button', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();

    await expect(
      page.getByRole('button', { name: /login/i })
    ).toBeVisible();
  });

  test('login page has link to registration', async ({ page }) => {
    await page.goto('/login');

    const registerLink = page.getByRole('link', { name: /register/i });
    await expect(registerLink).toBeVisible();

    await registerLink.click();
    await expect(page).toHaveURL(/\/register$/);
  });

  test('login quick demo button fills admin credentials (pure frontend)', async ({
    page,
  }) => {
    await page.goto('/login');

    await page.getByRole('button', { name: /admin \(test\)/i }).click();

    await expect(page.getByLabel('Email')).toHaveValue('Admin69@lootvault.com');
    await expect(page.getByLabel('Password')).toHaveValue(
      'Admin69@lootvault.com'
    );
  });

  test('unauthenticated users are redirected from admin products to login', async ({
    page,
  }) => {
    await page.goto('/admin/products');

    await expect(page).toHaveURL(/\/login$/);
  });

  // ---------------------- Admin views with fake token -----------------------

  test('fake admin token can access admin dashboard', async ({ page }) => {
    await page.addInitScript((token) => {
      window.localStorage.setItem('token', token as string);
    }, FAKE_ADMIN_JWT);

    await page.goto('/admin/dashboard');

    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(
      page.getByRole('heading', { name: /admin dashboard/i })
    ).toBeVisible();

    await expect(
      page.getByRole('button', { name: /products/i })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /campaigns/i })
    ).toBeVisible();
  });

  test('fake admin token can access admin products page', async ({ page }) => {
    await page.addInitScript((token) => {
      window.localStorage.setItem('token', token as string);
    }, FAKE_ADMIN_JWT);

    await page.goto('/admin/products');

    await expect(page).toHaveURL('/admin/products');
    await expect(
      page.getByRole('heading', { name: /products — admin/i })
    ).toBeVisible();

    await expect(
      page.getByPlaceholder(/search name or description/i)
    ).toBeVisible();
  });

  test('fake admin token can access admin campaigns page', async ({ page }) => {
    await page.addInitScript((token) => {
      window.localStorage.setItem('token', token as string);
    }, FAKE_ADMIN_JWT);

    await page.goto('/admin/campaigns');

    await expect(page).toHaveURL('/admin/campaigns');
    await expect(
      page.getByRole('heading', { name: /campaigns — admin/i })
    ).toBeVisible();
  });
});
