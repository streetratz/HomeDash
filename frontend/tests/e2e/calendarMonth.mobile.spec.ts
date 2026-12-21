import { test, expect, expectApiOk } from './support/admin.js';

const SOURCE_ID = '0b6f2c1e-4d1a-4c7e-8f6b-2a9d3e5c7b10';
const SOURCE_COLOR = 'rgb(254, 240, 138)';

function todayAt(hour: number): string {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

test('phone month view keeps a compact header, day dots and readable source labels', async ({
  page,
  csrfToken,
}) => {
  const headers = { 'x-csrf-token': csrfToken };
  const created = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: 'Phone month view check' },
  });
  await expectApiOk(created, 'Create dashboard');
  const dashboard = (await created.json()) as { id: string };
  const now = new Date().toISOString();

  await page.route('**/api/user/calendar/sources', (route) =>
    route.fulfill({
      json: [
        {
          id: SOURCE_ID,
          oauthAccountId: null,
          type: 'ical',
          name: 'Pale source',
          url: null,
          fileName: null,
          color: '#FEF08A',
          syncIntervalSeconds: 3600,
          lastSyncAt: now,
          lastSyncError: null,
          enabled: true,
          createdAt: now,
          updatedAt: now,
        },
      ],
    }),
  );
  await page.route('**/api/*/calendar/widgets/*/events?**', (route) =>
    route.fulfill({
      json: [1, 2, 3, 4, 5].map((n) => ({
        id: `e${n}`,
        sourceId: SOURCE_ID,
        providerEventId: `e${n}`,
        title: `Synthetic event ${n} with a long title`,
        description: null,
        location: null,
        startAt: todayAt(8 + n),
        endAt: todayAt(9 + n),
        startTz: null,
        endTz: null,
        isAllDay: false,
        isPrivate: false,
        recurrenceRule: null,
        calendarName: null,
      })),
    }),
  );

  try {
    await expectApiOk(
      await page.request.put(`/api/admin/dashboards/${dashboard.id}/layout`, {
        headers,
        data: {
          placeholders: [
            {
              stableKey: crypto.randomUUID(),
              x: 0,
              y: 0,
              w: 6,
              h: 6,
              widgets: [
                {
                  type: 'calendar',
                  orderIndex: 0,
                  configJson: JSON.stringify({ sourceIds: [SOURCE_ID], daysAhead: 14, maxEvents: 10 }),
                },
              ],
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

    await page.goto('/');
    const opener = page.getByRole('button', { name: 'Open month view' });
    await opener.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Calendar month view' });
    await expect(dialog).toBeVisible();
    await expect(page.locator('#root')).toHaveAttribute('inert', '');

    const prev = await dialog.getByRole('button', { name: 'Previous month' }).boundingBox();
    const next = await dialog.getByRole('button', { name: 'Next month' }).boundingBox();
    const close = await dialog.getByRole('button', { name: 'Close month view' }).boundingBox();
    const title = await dialog.getByRole('heading', { level: 2 }).boundingBox();
    const middle = (box: { y: number; height: number } | null) => box!.y + box!.height / 2;
    for (const box of [next, close, title]) expect(Math.abs(middle(box) - middle(prev))).toBeLessThan(4);
    expect(title!.height).toBeLessThan(30);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      await page.evaluate(() => window.innerWidth),
    );

    const today = dialog.getByRole('button', { name: /, Today: 5 provider events/ });
    const dots = today.locator('[data-day-dots]');
    await expect(dots).toBeVisible();
    await expect(dots).toHaveText('+2');
    await expect(today.getByText(/Synthetic event/).first()).toBeHidden();

    const label = dialog.getByText('Pale source').first();
    await expect(label).toBeVisible();
    expect(await label.evaluate((el) => getComputedStyle(el).color)).not.toBe(SOURCE_COLOR);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await expect(page.locator('#root')).not.toHaveAttribute('inert');
  } finally {
    await page.request.put('/api/user/preferences', {
      headers,
      data: { webDashboardId: null, mobileDashboardId: null },
    });
    await page.request.delete(`/api/admin/dashboards/${dashboard.id}`, { headers });
  }
});
