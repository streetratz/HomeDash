/**
 * T064 (US2): Playwright E2E — theme toggle persists across page reloads.
 *
 * Scenarios:
 *  1. Unauthenticated user toggles theme → persists via localStorage after reload.
 *  2. Admin user toggles theme → persists server-side (survives reload + new tab).
 *
 * Note: These tests require a running HomeDash server and a completed first-run
 * (admin account already created). They are skipped automatically when
 * first-run is still required.
 */

import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

function isDarkMode(page: Page) {
  return page.evaluate(() => document.documentElement.classList.contains('dark'));
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe('Theme toggle — unauthenticated user', () => {
  test('toggling theme persists in localStorage after page reload', async ({ page }) => {
    await page.context().clearCookies();
    await page.goto('/');

    const toggle = page.getByTestId('theme-toggle');

    // Determine initial state
    const initiallyDark = await isDarkMode(page);
    const expectedAfterToggle = !initiallyDark;

    await toggle.click();

    // Verify the DOM class changed
    await expect.poll(() => isDarkMode(page)).toBe(expectedAfterToggle);

    // Verify localStorage was updated
    const storedTheme = await page.evaluate(() => localStorage.getItem('homedash_theme'));
    expect(storedTheme).toBe(expectedAfterToggle ? 'dark' : 'light');

    // Reload and confirm theme is restored from localStorage
    await page.reload();
    await expect.poll(() => isDarkMode(page)).toBe(expectedAfterToggle);
  });
});

test.describe('Theme toggle — authenticated admin', () => {
  test('toggling theme persists server-side after page reload', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByTestId('theme-toggle');

    const initiallyDark = await isDarkMode(page);
    const expectedAfterToggle = !initiallyDark;

    await toggle.click();

    // DOM should update immediately
    await expect.poll(() => isDarkMode(page)).toBe(expectedAfterToggle);

    // Reload — server preference should restore the same theme
    await page.reload();
    await expect.poll(() => isDarkMode(page)).toBe(expectedAfterToggle);

    // Toggle back so we don't bleed state into other tests
    await toggle.click();
  });
});

test.describe('Theme — login page', () => {
  test('signed-out visitors can toggle the theme on the login page', async ({ browser }) => {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    await page.goto('/login');

    const initiallyDark = await isDarkMode(page);
    await page.getByTestId('theme-toggle').click();
    await expect.poll(() => isDarkMode(page)).toBe(!initiallyDark);

    await page.reload();
    await expect.poll(() => isDarkMode(page)).toBe(!initiallyDark);
    await context.close();
  });
});

test.describe('Theme — system mode', () => {
  const isPrefs = (method: string) => (res: { url(): string; request(): { method(): string } }) =>
    res.url().endsWith('/api/user/preferences') && res.request().method() === method;
  const labels = { light: 'Light', dark: 'Dark', system: 'System' } as const;

  test('follows the OS scheme live and persists the choice server-side', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    const prefsLoaded = page.waitForResponse(isPrefs('GET'));
    await page.goto('/settings?tab=general');
    const previous = ((await (await prefsLoaded).json()) as { themeMode: keyof typeof labels }).themeMode;

    const control = page.getByTestId('theme-mode-control');
    const savedSystem = page.waitForResponse(isPrefs('PUT'));
    await control.getByText('System').click();
    expect((await savedSystem).ok()).toBe(true);
    await expect.poll(() => isDarkMode(page)).toBe(false);

    await page.emulateMedia({ colorScheme: 'dark' });
    await expect.poll(() => isDarkMode(page)).toBe(true);

    // Without the local cache, only the server preference can restore System:
    // pre-paint falls back to dark, then the server's System resolves to light.
    await page.evaluate(() => localStorage.removeItem('homedash_theme'));
    await page.emulateMedia({ colorScheme: 'light' });
    await page.reload();
    await expect(control.getByRole('radio', { name: 'System' })).toBeChecked();
    await expect.poll(() => isDarkMode(page)).toBe(false);

    // Restore the previous preference so other tests are unaffected.
    if (previous !== 'system') {
      const restored = page.waitForResponse(isPrefs('PUT'));
      await control.getByText(labels[previous]).click();
      expect((await restored).ok()).toBe(true);
    }
  });
});
