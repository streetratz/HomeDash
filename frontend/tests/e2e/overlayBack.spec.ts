/**
 * #155: browser Back closes the open overlay instead of leaving the page, and an
 * overlay URL is a deep link that opens the overlay directly.
 */
import type { Page } from '@playwright/test';
import { test, expect, expectApiOk } from './support/admin.js';

async function expectBackCloses(page: Page, param: string, path: string) {
  await expect(page).toHaveURL(new RegExp(`[?&]${param}`));
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).not.toHaveURL(new RegExp(`[?&]${param}`));
  expect(new URL(page.url()).pathname).toBe(path);
}

test('Back closes dashboard tile and widget picker overlays', async ({ page, csrfToken }) => {
  const headers = { 'x-csrf-token': csrfToken };
  const created = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: 'Overlay back' },
  });
  await expectApiOk(created, 'Create dashboard');
  const dashboard = (await created.json()) as { id: string };
  const key = crypto.randomUUID();

  try {
    await expectApiOk(
      await page.request.put(`/api/admin/dashboards/${dashboard.id}/layout`, {
        headers,
        data: {
          placeholders: [
            {
              stableKey: key,
              x: 0,
              y: 0,
              w: 4,
              h: 3,
              title: 'Clock',
              showTitle: true,
              widgets: [{ type: 'clock', orderIndex: 0, configJson: '{}' }],
            },
          ],
        },
      }),
      'Save layout',
    );
    await expectApiOk(
      await page.request.put('/api/user/preferences', {
        headers,
        data: { webDashboardId: dashboard.id, mobileDashboardId: dashboard.id },
      }),
      'Activate dashboard',
    );
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Live tile configuration.
    const tile = page.getByTestId(`placeholder-${key}`);
    await tile.hover();
    await page.getByTestId(`configure-${key}`).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectBackCloses(page, 'tile=', '/');

    // Deep link opens the same dialog; closing it does not leave the dashboard.
    await page.goto(`/?tile=${key}`);
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(new URL(page.url()).pathname).toBe('/');
    expect(new URL(page.url()).search).toBe('');

    // Edit mode: Add Widget opens the tile dialog, then the picker stacks on top.
    await page.getByRole('button', { name: 'Edit dashboard layout' }).click();
    await page.getByRole('banner').getByRole('button', { name: 'Add Widget' }).click();
    await expect(page).toHaveURL(/[?&]tile=/);
    const tileDialog = page.getByRole('dialog').first();
    await expect(tileDialog).toBeVisible();
    if (!/[?&]picker=/.test(page.url())) {
      await tileDialog.getByRole('button', { name: /add widget/i }).first().click();
    }
    await expect(page).toHaveURL(/[?&]picker=1/);

    await page.goBack();
    await expect(page).not.toHaveURL(/[?&]picker=/);
    await expect(page).toHaveURL(/[?&]tile=/);
    await page.goBack();
    await expect(page).not.toHaveURL(/[?&]tile=/);
    await expect(page.getByRole('dialog')).toBeHidden();
    // Still in edit mode on the dashboard.
    await expect(page.getByRole('banner').getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
  } finally {
    await page.request.put('/api/user/preferences', {
      headers,
      data: { webDashboardId: null, mobileDashboardId: null },
    });
    await page.request.delete(`/api/admin/dashboards/${dashboard.id}`, { headers });
  }
});

test('Back closes Settings create and import dialogs', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/settings?tab=users');
  await page.getByRole('button', { name: 'Create User' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectBackCloses(page, 'dialog=create-user', '/settings');
  await expect(page).toHaveURL(/tab=users/);

  await page.goto('/settings?tab=dashboards');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const name = page.getByRole('dialog').getByRole('textbox').first();
  await name.fill('Draft dashboard');
  await page.goBack();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(name).toHaveValue('Draft dashboard');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Discard changes' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(name).toHaveValue('');
  await expectBackCloses(page, 'dialog=create-dashboard', '/settings');
  await expect(page.getByRole('button', { name: 'Create', exact: true })).toBeFocused();

  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Import Dashboard' })).toBeVisible();
  await expectBackCloses(page, 'dialog=import-dashboard', '/settings');
  await expect(page).toHaveURL(/tab=dashboards/);

  // Deep link opens the dialog and the Escape close keeps the tab.
  await page.goto('/settings?tab=dashboards&dialog=import-dashboard');
  await expect(page.getByRole('heading', { name: 'Import Dashboard' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL(/tab=dashboards/);
  await expect(page).not.toHaveURL(/dialog=/);
});
