import { test, expect, expectApiOk } from './support/admin.js';

// 1×1 PNG; the frame's height must come from its aspect ratio, not the image.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

test('photo frame keeps a 4:3 height in the stacked phone layout', async ({ page, csrfToken }) => {
  const headers = { 'x-csrf-token': csrfToken };
  const created = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: 'Phone photo frame check' },
  });
  await expectApiOk(created, 'Create dashboard');
  const dashboard = (await created.json()) as { id: string };

  await page.route('**/api/photos/manifest**', (route) =>
    route.fulfill({
      json: { sourceId: 'e2e', images: ['one.png'], total: 1, scannedAt: new Date().toISOString() },
    }),
  );
  await page.route('**/api/photos/serve**', (route) =>
    route.fulfill({ body: PIXEL, contentType: 'image/png' }),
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
              w: 4,
              h: 2,
              widgets: [
                {
                  type: 'photo_frame',
                  orderIndex: 0,
                  configJson: JSON.stringify({ sourceId: 'e2e' }),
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
    const photo = page.getByRole('img', { name: 'one' });
    await expect(photo).toBeVisible();
    const box = await photo.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThan(0);
    expect(Math.abs(box!.height - (box!.width * 3) / 4)).toBeLessThanOrEqual(2);
  } finally {
    await page.request.put('/api/user/preferences', {
      headers,
      data: { webDashboardId: null, mobileDashboardId: null },
    });
    await page.request.delete(`/api/admin/dashboards/${dashboard.id}`, { headers });
  }
});
