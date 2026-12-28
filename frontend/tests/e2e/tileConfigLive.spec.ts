/**
 * #20: an admin changes a tile's settings from the live dashboard without
 * entering layout edit mode, and the tile keeps its position and size.
 */
import { test, expect, expectApiOk } from './support/admin.js';

test('configures a live tile without edit mode in light and dark', async ({ page, csrfToken }) => {
  const headers = { 'x-csrf-token': csrfToken };
  const created = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: 'Live tile config' },
  });
  await expectApiOk(created, 'Create dashboard');
  const dashboard = (await created.json()) as { id: string };
  const previous = (await (await page.request.get('/api/user/preferences')).json()) as {
    themeMode?: 'light' | 'dark';
  };
  const key = crypto.randomUUID();

  try {
    await expectApiOk(
      await page.request.put(`/api/admin/dashboards/${dashboard.id}/layout`, {
        headers,
        data: {
          placeholders: [
            {
              stableKey: key,
              x: 2,
              y: 1,
              w: 4,
              h: 3,
              title: 'Before',
              showTitle: true,
              widgets: [{ type: 'clock', orderIndex: 0, configJson: '{}' }],
            },
          ],
        },
      }),
      'Save layout',
    );

    for (const theme of ['light', 'dark'] as const) {
      await expectApiOk(
        await page.request.put('/api/user/preferences', {
          headers,
          data: { webDashboardId: dashboard.id, mobileDashboardId: dashboard.id, themeMode: theme },
        }),
        `Set ${theme} theme`,
      );
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.goto('/');

      const tile = page.getByTestId(`placeholder-${key}`);
      await expect(tile).toBeVisible();
      const title = theme === 'light' ? 'Light title' : 'Dark title';

      await tile.hover();
      const configure = page.getByTestId(`configure-${key}`);
      await expect(configure).toBeVisible();
      await configure.click();

      const dialog = page.getByRole('dialog');
      await dialog.getByRole('tab', { name: 'Styling' }).click();
      await page.keyboard.press('Tab');
      await expect(dialog.getByRole('textbox', { name: 'Title' })).toBeFocused();
      await dialog.getByRole('textbox', { name: 'Title' }).fill(title);
      await dialog.getByRole('button', { name: 'Save', exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(tile.getByText(title)).toBeVisible();

      await page.reload();
      await expect(tile.getByText(title)).toBeVisible();
      const saved = (await (await page.request.get(`/api/dashboards/${dashboard.id}`)).json()) as {
        placeholders: Array<{ stableKey: string; x: number; y: number; w: number; h: number; title: string }>;
      };
      expect(saved.placeholders).toEqual([
        expect.objectContaining({ stableKey: key, x: 2, y: 1, w: 4, h: 3, title }),
      ]);
      await expect(page.getByRole('button', { name: 'Save layout' })).toHaveCount(0);

      await page.getByRole('button', { name: 'Edit dashboard layout' }).click();
      await expect(configure).toHaveCount(0);
      await page.keyboard.press('Escape');
    }
  } finally {
    await page.request.put('/api/user/preferences', {
      headers,
      data: {
        webDashboardId: null,
        mobileDashboardId: null,
        ...(previous.themeMode ? { themeMode: previous.themeMode } : {}),
      },
    });
    await page.request.delete(`/api/admin/dashboards/${dashboard.id}`, { headers });
  }
});
