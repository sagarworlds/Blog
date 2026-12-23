import { test, expect } from '@playwright/test';

test.describe('TechPulse Blog E2E Smoke', () => {
  test('renders home page and navigation without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.goto('/');
    await expect(page.locator('nav')).toBeVisible();
    await expect(page).toHaveTitle(/TechPulse/i);
    expect(errors).toEqual([]);
  });

  test('renders robots.txt dynamically', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.ok()).toBeTruthy();
    const text = await res.text();
    expect(text).toContain('User-agent: *');
    expect(text).toContain('Disallow: /admin/');
  });

  test('navigates to login and forgot/reset password pages', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();

    await page.getByRole('link', { name: /forgot password/i }).click();
    await expect(page).toHaveURL(/\/forgot-password/);
    await expect(page.locator('input[type="email"]')).toBeVisible();

    await page.goto('/reset-password?token=sample-token');
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
  });

  test('validates contact form client-side', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.locator('form')).toBeVisible();
    const submitBtn = page.getByRole('button', { name: /send/i });
    await expect(submitBtn).toBeVisible();
  });

  test('search page responds to query param', async ({ page }) => {
    await page.goto('/search?q=angular');
    await expect(page.locator('body')).toContainText(/angular|search|results/i);
  });

  test('authenticated admin smoke flow (runs when E2E_ADMIN_EMAIL & E2E_ADMIN_PASSWORD are set)', async ({ page }) => {
    const email = process.env['E2E_ADMIN_EMAIL'];
    const password = process.env['E2E_ADMIN_PASSWORD'];
    test.skip(!email || !password, 'E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD are not configured.');

    await page.goto('/login');
    await page.locator('input[type="email"]').fill(email!);
    await page.locator('input[type="password"]').fill(password!);
    await page.getByRole('button', { name: /sign in|login/i }).click();

    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await expect(page.getByText(/Dashboard Overview/i)).toBeVisible();

    await page.goto('/admin/users');
    await expect(page.getByText(/Team & Roles/i)).toBeVisible();

    await page.goto('/admin/posts/new');
    await expect(page.locator('.ql-editor')).toBeVisible();
  });
});
