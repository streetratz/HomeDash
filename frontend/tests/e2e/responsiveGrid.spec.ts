import type { Page } from '@playwright/test';
import { test, expect, expectApiOk } from './support/admin.js';

// A 12-column layout: the widest arrangement the editor allows. The last row
// holds tall 6×4 tiles, which used to become pillars on tablets (#158).
const PLACEHOLDERS = [
  { x: 0, y: 0, w: 4, h: 2 },
  { x: 4, y: 0, w: 4, h: 2 },
  { x: 8, y: 0, w: 4, h: 2 },
  { x: 0, y: 2, w: 6, h: 2 },
  { x: 6, y: 2, w: 6, h: 2 },
  { x: 0, y: 4, w: 6, h: 4 },
  { x: 6, y: 4, w: 6, h: 4 },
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

/** Tallest height-to-width ratio among the rendered tiles. */
async function tallestTile(page: Page) {
  return page.locator('.react-grid-item').evaluateAll((items) =>
    Math.max(
      ...items.map((item) => {
        const box = item.getBoundingClientRect();
        return box.height / box.width;
      }),
    ),
  );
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

    // lg keeps the arrangement from 1280 px; narrower screens use the derived layout.
    for (const [width, breakpoint] of [
      [768, 'sm'],
      [820, 'sm'],
      [1024, 'sm'],
      [1280, 'lg'],
      [1440, 'lg'],
      [1920, 'lg'],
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
      expect(await tallestTile(page), `tile aspect at ${width}px`).toBeLessThanOrEqual(2);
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
