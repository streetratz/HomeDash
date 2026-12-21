/**
 * #28: the Pi-hole widget reflows by tile width without horizontal overflow or
 * split label/value rows, at phone, tablet and desktop widths in light and dark.
 */
import type { Locator, Page } from '@playwright/test';
import { test, expect, expectApiOk } from './support/admin.js';

const VIEWPORTS = [
  { name: 'phone-small', width: 360, height: 740 },
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'desktop', width: 1920, height: 1080 },
] as const;

async function mockPihole(page: Page) {
  await page.route('**/api/pihole/config/*', (route) =>
    route.fulfill({ json: { pollIntervalSec: 30, url: 'http://pihole.test', hasPassword: true } }),
  );
  await page.route('**/api/pihole/stats/*', (route) =>
    route.fulfill({
      json: {
        totalQueries: 999_950,
        blockedQueries: 123_456,
        percentBlocked: 12.3,
        domainsOnBlocklist: 1_234_567,
        uniqueClients: 42,
        blocking: 'enabled',
        timer: null,
      },
    }),
  );
  await page.route('**/api/pihole/system/*', (route) =>
    route.fulfill({
      json: { cpu: 12.5, memory: 48.2, load: [1.25, 0.75, 0.5], temp: 52.4, uptime: 1_234_567 },
    }),
  );
}

/** No element in the widget is wider than its box, and each stat row stays on one line. */
async function expectNoOverflow(widget: Locator) {
  const problems = await widget.evaluate((root) => {
    const out: string[] = [];
    if (root.scrollWidth > root.clientWidth + 1) out.push(`widget ${root.scrollWidth}>${root.clientWidth}`);
    root.querySelectorAll<HTMLElement>('.pihole-panel').forEach((panel, i) => {
      if (panel.scrollWidth > panel.clientWidth + 1) out.push(`panel ${i} overflows`);
    });
    root.querySelectorAll<HTMLElement>('.pihole-stats > div').forEach((row) => {
      const spans = row.querySelectorAll<HTMLElement>('span');
      const label = spans[0];
      const value = spans[1];
      if (!label || !value) return;
      if (row.scrollWidth > row.clientWidth + 1) out.push(`row ${label.textContent} overflows`);
      const a = label.getBoundingClientRect();
      const b = value.getBoundingClientRect();
      if (Math.abs(a.top - b.top) > 2 || b.height > a.height + 2) out.push(`row ${label.textContent} wraps`);
    });
    return out;
  });
  expect(problems).toEqual([]);
}

async function panelTops(widget: Locator): Promise<number[]> {
  return widget
    .locator('.pihole-panel')
    .evaluateAll((panels) => panels.map((p) => Math.round(p.getBoundingClientRect().top)));
}

for (const viewport of VIEWPORTS) {
  test.describe(`Pi-hole layout at ${viewport.name} (${viewport.width}x${viewport.height})`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test('reflows without overflow in light and dark', async ({ page, csrfToken }) => {
      const headers = { 'x-csrf-token': csrfToken };
      const created = await page.request.post('/api/admin/dashboards', {
        headers,
        data: { name: `Pi-hole responsive ${viewport.name}` },
      });
      await expectApiOk(created, 'Create Pi-hole dashboard');
      const dashboard = (await created.json()) as { id: string };
      const previous = (await (await page.request.get('/api/user/preferences')).json()) as {
        themeMode?: 'light' | 'dark';
      };
      const tile = (x: number, y: number, w: number, h: number, sections: string[]) => ({
        stableKey: crypto.randomUUID(),
        x,
        y,
        w,
        h,
        widgets: [{ type: 'pihole', orderIndex: 0, configJson: JSON.stringify({ sections }) }],
      });

      try {
        await expectApiOk(
          await page.request.put(`/api/admin/dashboards/${dashboard.id}/layout`, {
            headers,
            data: {
              placeholders: [
                tile(0, 0, 12, 3, ['controls', 'system', 'queries']),
                tile(0, 3, 4, 4, ['system', 'queries']),
              ],
            },
          }),
          'Save Pi-hole layout',
        );
        await mockPihole(page);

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
          await expect
            .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
            .toBe(theme === 'dark');

          const widgets = page.locator('.pihole-widget');
          await expect(widgets).toHaveCount(2);
          const wide = widgets.nth(0);
          await expect(wide.getByText('Total Queries')).toBeVisible();
          await expect(wide.getByText('1.0M', { exact: true })).toBeVisible();

          for (const widget of [wide, widgets.nth(1)]) {
            await widget.scrollIntoViewIfNeeded();
            await expectNoOverflow(widget);
          }

          const tops = await panelTops(wide);
          expect(tops).toHaveLength(3);
          const sideBySide = tops.every((top) => Math.abs(top - tops[0]!) <= 1);
          // Phones stack the panels; wide desktop tiles put them side by side.
          if (viewport.width < 500) expect(sideBySide).toBe(false);
          if (viewport.width >= 1280) expect(sideBySide).toBe(true);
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
  });
}
