/**
 * #156: About shows the latest releases instead of the whole changelog, and the
 * page stays short on a phone.
 */
import { test, expect } from './support/admin.js';

test('About lists the latest three releases with only the newest expanded', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/settings?tab=about');

  const releases = page.locator('details');
  await expect(releases).toHaveCount(3);
  await expect(releases.nth(0)).toHaveAttribute('open', '');
  await expect(releases.nth(1)).not.toHaveAttribute('open', '');
  await expect(page.getByText('Latest', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'View full changelog on GitHub' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: /Unreleased/i })).toHaveCount(0);

  const height = await page.evaluate(() =>
    Math.max(
      ...[...document.querySelectorAll<HTMLElement>('*')]
        .filter((el) => el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY !== 'visible')
        .map((el) => el.scrollHeight),
      document.documentElement.scrollHeight,
    ),
  );
  expect(height).toBeLessThan(3000);

  await releases.nth(1).locator('summary').click();
  await expect(releases.nth(1)).toHaveAttribute('open', '');
});
