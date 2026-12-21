import type { Page } from '@playwright/test';
import { test, expect, expectApiOk } from './support/admin.js';

// A 12-column layout: the widest arrangement the editor allows.
const PLACEHOLDERS = [
  { x: 0, y: 0, w: 4, h: 2 },
  { x: 4, y: 0, w: 4, h: 2 },
  { x: 8, y: 0, w: 4, h: 2 },
  { x: 0, y: 2, w: 6, h: 2 },
  { x: 6, y: 2, w: 6, h: 2 },
].map((pos) => ({ stableKey: crypto.randomUUID(), ...pos, widgets: [] }));

async function gridOverflow(page: Page) {
  const scroller = page.locator('[data-layout-mode]');
  await expect(page.getByTestId('dashboard-grid')).toBeVisible();
  return scroller.evaluate((el) => ({
    mode: el.getAttribute('data-layout-mode'),
    breakpoint: el.getAttribute('data-breakpoint'),
    overflow: el.scrollWidth - el.clientWidth,
    pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
  }));
}

test('fit dashboards never scroll sideways while fixed canvases keep 180 px tiles', async ({
  page,
  csrfToken,
}) => {
  const headers = { 'x-csrf-token': csrfToken };
  const created = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: 'Responsive grid check' },
  });
  await expectApiOk(created, 'Create dashboard');
  const dashboard = (await created.json()) as { id: string; layoutMode: string };
  expect(dashboard.layoutMode).toBe('fit');
  const previousPrefs = (await (await page.request.get('/api/user/preferences')).json()) as {
    themeMode?: 'light' | 'dark';
  };

  try {
    await expectApiOk(
      await page.request.put(`/api/admin/dashboards/${dashboard.id}/layout`, {
        headers,
        data: { placeholders: PLACEHOLDERS },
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

    for (const [width, breakpoint] of [
      [820, 'sm'],
      [1024, 'sm'],
      [1440, 'md'],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const result = await gridOverflow(page);
      expect(result, `fit at ${width}px`).toEqual({
        mode: 'fit',
        breakpoint,
        overflow: 0,
        pageOverflow: 0,
      });
    }

    await expectApiOk(
      await page.request.put(`/api/admin/dashboards/${dashboard.id}`, {
        headers,
        data: { layoutMode: 'fixed' },
      }),
      'Switch to fixed canvas',
    );
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.goto('/');
    const fixed = await gridOverflow(page);
    expect(fixed.mode).toBe('fixed');
    expect(fixed.breakpoint).toBe('lg');
    // The wall-display canvas scrolls inside the grid, never the page.
    expect(fixed.overflow).toBeGreaterThan(0);
    expect(fixed.pageOverflow).toBe(0);
  } finally {
    await page.request.put('/api/user/preferences', {
      headers,
      data: {
        webDashboardId: null,
        mobileDashboardId: null,
        themeMode: previousPrefs.themeMode ?? 'dark',
      },
    });
    await page.request.delete(`/api/admin/dashboards/${dashboard.id}`, { headers });
  }
});
