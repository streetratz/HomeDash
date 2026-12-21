import { test, expect, expectApiOk } from './support/admin.js';

test.use({ viewport: { width: 1920, height: 1200 } });

test('kiosk mode fits a wall display, sleeps on schedule, and survives an outage (#10)', async ({
  page,
  csrfToken,
}) => {
  const headers = { 'x-csrf-token': csrfToken };
  const created = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: 'Kiosk check' },
  });
  await expectApiOk(created, 'Create dashboard');
  const dashboard = (await created.json()) as { id: string };

  try {
    await expectApiOk(
      await page.request.put(`/api/admin/dashboards/${dashboard.id}/layout`, {
        headers,
        data: {
          placeholders: [
            { title: 'Alpha', x: 0, y: 0, w: 6, h: 4 },
            { title: 'Bravo', x: 6, y: 0, w: 6, h: 4 },
            { title: 'Charlie', x: 0, y: 4, w: 12, h: 4 },
          ].map((p) => ({ ...p, stableKey: crypto.randomUUID(), showTitle: true, widgets: [] })),
        },
      }),
      'Save layout',
    );
    await expectApiOk(
      await page.request.put('/api/user/preferences', {
        headers,
        data: { webDashboardId: dashboard.id },
      }),
      'Activate dashboard',
    );

    // 23:30 falls inside the default 23:00-06:00 sleep window.
    await page.clock.install({ time: new Date(2026, 11, 22, 23, 30) });
    await page.goto('/kiosk');
    const wakeButton = page.getByRole('button', { name: /Wake display/ });
    await expect(wakeButton).toBeFocused();
    await expect(page.getByTestId('dashboard-grid')).toHaveCount(0);

    await wakeButton.click();
    const grid = page.locator('[data-layout-mode="kiosk"]');
    await expect(grid).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Kiosk check' })).toBeVisible();
    const tiles = page.locator('[data-testid^="placeholder-"]');
    await expect(tiles).toHaveCount(3);
    for (const tile of await tiles.all()) await expect(tile).toBeInViewport({ ratio: 1 });

    const sizes = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
    }));
    expect(sizes.scrollWidth).toBeLessThanOrEqual(sizes.innerWidth);
    expect(sizes.scrollHeight).toBeLessThanOrEqual(sizes.innerHeight);

    for (const control of [
      page.getByRole('button', { name: 'Sleep' }),
      page.getByRole('link', { name: 'Exit kiosk' }),
    ]) {
      const box = await control.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }

    // Outage: the last dashboard stays up while /readyz fails, then recovers.
    await page.route('**/readyz', (route) => route.fulfill({ status: 503, body: '{}' }));
    await page.clock.runFor(30_000);
    const status = page.getByRole('status').filter({ hasText: 'Reconnecting' });
    await expect(status).toBeVisible();
    await expect(grid).toBeVisible();
    await page.unroute('**/readyz');
    await page.clock.runFor(5_000);
    await expect(status).toHaveCount(0);

    // Manual sleep, then wake with the keyboard.
    await page.getByRole('button', { name: 'Sleep' }).click();
    await expect(grid).toHaveCount(0);
    await page.keyboard.press('Enter');
    await expect(grid).toBeVisible();

    await page.getByRole('link', { name: 'Exit kiosk' }).click();
    await expect(page).toHaveURL(/\/$/);
  } finally {
    await page.request.put('/api/user/preferences', { headers, data: { webDashboardId: null } });
    await page.request.delete(`/api/admin/dashboards/${dashboard.id}`, { headers });
  }
});
