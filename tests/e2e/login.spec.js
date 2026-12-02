import { expect, test } from '@playwright/test';
import { LoginPage } from './pages/login.page.js';

const email = process.env.E2E_TEST_USER_EMAIL;
const password = process.env.E2E_TEST_USER_PASSWORD;

if (!email || !password) {
    throw new Error(
        'E2E_TEST_USER_EMAIL and E2E_TEST_USER_PASSWORD must be set by the E2E fixture.'
    );
}

test('a customer can log in and reach the dashboard', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(email, password);

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});

test('an unauthenticated visitor is redirected from the dashboard', async ({ page }) => {
    await page.goto('/dashboard');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Dealership Login' })).toBeVisible();
});
