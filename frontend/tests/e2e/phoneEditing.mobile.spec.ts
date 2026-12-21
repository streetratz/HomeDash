import { test, expect, expectApiOk } from './support/admin.js';

interface SavedPlaceholder {
  stableKey: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string | null;
  layouts?: Record<string, { x: number; y: number; w: number; h: number }>;
}

test('phone edit mode reorders containers for phones without moving the desktop layout', async ({
  page,
  csrfToken,
}) => {
  const headers = { 'x-csrf-token': csrfToken };
  const created = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: 'Phone editing check' },
  });
  await expectApiOk(created, 'Create dashboard');
  const dashboard = (await created.json()) as { id: string };
  const desktop = [
    { title: 'Alpha', x: 0, y: 0, w: 6, h: 2 },
    { title: 'Bravo', x: 6, y: 0, w: 6, h: 2 },
    { title: 'Charlie', x: 0, y: 2, w: 12, h: 1 },
  ];

  try {
    await expectApiOk(
      await page.request.put(`/api/admin/dashboards/${dashboard.id}/layout`, {
        headers,
        data: {
          placeholders: desktop.map((p) => ({
            ...p,
            stableKey: crypto.randomUUID(),
            showTitle: true,
            widgets: [],
          })),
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

    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('button', { name: 'Edit Dashboard' }).click();

    const list = page.getByRole('list', { name: 'Phone order' });
    await expect(list).toBeVisible();
    await expect(list.getByRole('listitem')).toHaveText([/Alpha/, /Bravo/, /Charlie/]);
    await expect(page.locator('.react-grid-layout')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Move Alpha up' })).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      await page.evaluate(() => window.innerWidth),
    );

    const moveUp = page.getByRole('button', { name: 'Move Charlie up' });
    await moveUp.click();
    await expect(moveUp).toBeFocused();
    await moveUp.click();
    await expect(list.getByRole('listitem')).toHaveText([/Charlie/, /Alpha/, /Bravo/]);
    await expect(page.getByRole('status').filter({ hasText: 'Charlie moved to position 1 of 3.' })).toBeAttached();
    // Charlie is now first, so focus hands over to its other arrow.
    await expect(page.getByRole('button', { name: 'Move Charlie down' })).toBeFocused();

    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('button', { name: 'Save Dashboard' }).click();
    await expect(page.getByRole('list', { name: 'Phone order' })).toHaveCount(0);

    const titles = page.getByText(/^(Alpha|Bravo|Charlie)$/);
    await expect(titles).toHaveText(['Charlie', 'Alpha', 'Bravo']);

    const saved = await page.request.get(`/api/admin/dashboards/${dashboard.id}`, { headers });
    await expectApiOk(saved, 'Load dashboard');
    const { placeholders } = (await saved.json()) as { placeholders: SavedPlaceholder[] };
    for (const p of desktop) {
      const match = placeholders.find((s) => s.title === p.title);
      expect(match, p.title).toMatchObject({ x: p.x, y: p.y, w: p.w, h: p.h });
      expect(match?.layouts?.['xxs']).toMatchObject({ x: 0, w: 1 });
    }
  } finally {
    await page.request.put('/api/user/preferences', {
      headers,
      data: { webDashboardId: null, mobileDashboardId: null },
    });
    await page.request.delete(`/api/admin/dashboards/${dashboard.id}`, { headers });
  }
});
