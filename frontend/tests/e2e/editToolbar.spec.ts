import { test, expect, expectApiOk } from './support/admin.js';

test('tablet edit toolbar keeps Cancel and Save on screen and moves the rest into a menu', async ({
  page,
  csrfToken,
}) => {
  const headers = { 'x-csrf-token': csrfToken };
  const created = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: 'Edit toolbar check' },
  });
  await expectApiOk(created, 'Create dashboard');
  const dashboard = (await created.json()) as { id: string };

  try {
    await expectApiOk(
      await page.request.put('/api/user/preferences', {
        headers,
        data: { webDashboardId: dashboard.id, mobileDashboardId: dashboard.id },
      }),
      'Activate dashboard',
    );

    await page.setViewportSize({ width: 820, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Edit dashboard layout' }).click();

    const header = page.getByRole('banner');
    for (const name of ['Cancel', 'Save']) {
      const box = await header.getByRole('button', { name, exact: true }).boundingBox();
      expect(box, `${name} is rendered`).not.toBeNull();
      expect(box!.x + box!.width, `${name} fits in the viewport`).toBeLessThanOrEqual(820);
    }
    expect(await header.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    await expect(header.getByRole('button', { name: 'Add Container' })).toBeHidden();

    await header.getByRole('button', { name: 'More edit actions' }).click();
    await expect(page.getByRole('menuitem', { name: 'Add Widget' })).toBeVisible();
    await page.getByRole('menuitem', { name: 'Add Container' }).click();
    await expect(page.getByRole('menu')).toBeHidden();
    await expect(header.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
  } finally {
    await page.request.put('/api/user/preferences', {
      headers,
      data: { webDashboardId: null, mobileDashboardId: null },
    });
    await page.request.delete(`/api/admin/dashboards/${dashboard.id}`, { headers });
  }
});
