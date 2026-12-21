import { test, expect, expectApiOk } from './support/admin.js';

test('tiles can be moved and resized from the keyboard (#61)', async ({ page, csrfToken }) => {
  const headers = { 'x-csrf-token': csrfToken };
  const created = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: 'Arrange tiles check' },
  });
  await expectApiOk(created, 'Create dashboard');
  const dashboard = (await created.json()) as { id: string };
  const alpha = crypto.randomUUID();
  const bravo = crypto.randomUUID();
  const tile = (stableKey: string, title: string, x: number) => ({
    stableKey,
    x,
    y: 0,
    w: 2,
    h: 2,
    title,
    widgets: [],
  });

  try {
    await expectApiOk(
      await page.request.put(`/api/admin/dashboards/${dashboard.id}/layout`, {
        headers,
        data: { placeholders: [tile(alpha, 'Alpha', 0), tile(bravo, 'Bravo', 3)] },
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

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Edit dashboard layout' }).click();

    const trigger = page.getByRole('button', { name: 'Move or resize Alpha' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    const menu = page.getByRole('dialog', { name: 'Move or resize Alpha' });
    await expect(menu.getByRole('button', { name: 'Move up' })).toBeFocused();
    const status = menu.getByRole('status');
    await expect(status).toHaveText('Column 1, row 1, 2 by 2');

    await page.keyboard.press('ArrowLeft');
    await expect(status).toHaveText("Can't move left: already at the left edge");
    await page.keyboard.press('ArrowRight');
    await expect(status).toHaveText('Column 2, row 1, 2 by 2');
    await page.keyboard.press('Shift+ArrowRight');
    await expect(status).toHaveText("Can't make wider: another tile is in the way");
    await page.keyboard.press('Shift+ArrowDown');
    await expect(status).toHaveText('Column 2, row 1, 2 by 3');
    await menu.getByRole('button', { name: 'Move down' }).click();
    await expect(status).toHaveText('Column 2, row 2, 2 by 3');

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();

    const saved = page.waitForResponse(
      (response) => response.url().includes(`/dashboards/${dashboard.id}/layout`) && response.request().method() === 'PUT',
    );
    await page.getByRole('banner').getByRole('button', { name: 'Save', exact: true }).click();
    expect((await saved).ok()).toBe(true);

    const view = await page.request.get(`/api/dashboards/${dashboard.id}`);
    await expectApiOk(view, 'Load dashboard');
    const placeholders = ((await view.json()) as { placeholders: { stableKey: string; x: number; y: number; w: number; h: number }[] }).placeholders;
    expect(placeholders.find((ph) => ph.stableKey === alpha)).toMatchObject({ x: 1, y: 1, w: 2, h: 3 });
  } finally {
    await page.request.put('/api/user/preferences', {
      headers,
      data: { webDashboardId: null, mobileDashboardId: null },
    });
    await page.request.delete(`/api/admin/dashboards/${dashboard.id}`, { headers });
  }
});
