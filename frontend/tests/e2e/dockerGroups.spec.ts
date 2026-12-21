/**
 * #27: with several Docker hosts, each host header is a disclosure button that
 * shows its container counts, collapses to the header row, and remembers the
 * collapsed state per widget.
 */
import type { Page } from '@playwright/test';
import { test, expect, expectApiOk } from './support/admin.js';

const created = Math.floor(Date.now() / 1000) - 3600;
const containers = (prefix: string, running: number, stopped: number) => [
  ...Array.from({ length: running }, (_, i) => ({
    id: `${prefix}-r${i}`,
    name: `${prefix}-app-${i}`,
    image: 'example/app:latest',
    state: 'running',
    status: 'Up 1 hour',
    ports: [],
    created,
  })),
  ...Array.from({ length: stopped }, (_, i) => ({
    id: `${prefix}-s${i}`,
    name: `${prefix}-job-${i}`,
    image: 'example/job:latest',
    state: 'exited',
    status: 'Exited (0)',
    ports: [],
    created,
  })),
];

async function mockDocker(page: Page) {
  await page.route('**/api/docker/hosts?*', (route) =>
    route.fulfill({
      json: {
        hosts: [
          { connectionId: 'conn-nas', name: 'NAS' },
          { connectionId: 'conn-pi', name: 'Raspberry Pi' },
        ],
      },
    }),
  );
  await page.route('**/api/docker/containers?*', (route) => {
    const connectionId = new URL(route.request().url()).searchParams.get('connectionId');
    return route.fulfill({
      json: { containers: connectionId === 'conn-nas' ? containers('nas', 3, 1) : containers('pi', 2, 0) },
    });
  });
}

test('Docker host groups collapse, show counts and remember state at phone and desktop widths', async ({
  page,
  csrfToken,
}) => {
  const headers = { 'x-csrf-token': csrfToken };
  const createdDashboard = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: 'Docker groups' },
  });
  await expectApiOk(createdDashboard, 'Create dashboard');
  const dashboard = (await createdDashboard.json()) as { id: string };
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
            { stableKey: key, x: 0, y: 0, w: 4, h: 8, widgets: [{ type: 'docker', orderIndex: 0, configJson: '{}' }] },
          ],
        },
      }),
      'Save layout',
    );
    await mockDocker(page);

    const viewports = [
      { theme: 'light', width: 390, height: 844 },
      { theme: 'dark', width: 1280, height: 800 },
    ] as const;

    for (const { theme, width, height } of viewports) {
      await expectApiOk(
        await page.request.put('/api/user/preferences', {
          headers,
          data: { webDashboardId: dashboard.id, mobileDashboardId: dashboard.id, themeMode: theme },
        }),
        `Set ${theme} theme`,
      );
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.goto('/');

      const tile = page.getByTestId(`placeholder-${key}`);
      const nas = tile.getByRole('button', { name: /^NAS/ });
      const pi = tile.getByRole('button', { name: /^Raspberry Pi/ });

      await expect(nas).toContainText('3 running');
      await expect(nas).toContainText('1 stopped');
      await expect(pi).toContainText('2 running');
      await expect(pi).not.toContainText('stopped');
      await expect(nas).toHaveAttribute('aria-expanded', 'true');
      await expect(tile.getByText('nas-app-0')).toBeVisible();

      const headerBox = await nas.boundingBox();
      expect(headerBox!.height).toBeGreaterThanOrEqual(43.5);

      await nas.focus();
      await page.keyboard.press('Enter');
      await expect(nas).toHaveAttribute('aria-expanded', 'false');
      await expect(tile.getByText('nas-app-0')).toBeHidden();
      await expect(nas).toContainText('3 running');
      await expect(tile.getByText('pi-app-0')).toBeVisible();

      await page.reload();
      await expect(nas).toHaveAttribute('aria-expanded', 'false');
      await expect(tile.getByText('nas-app-0')).toBeHidden();

      await nas.click();
      await expect(nas).toHaveAttribute('aria-expanded', 'true');
      await expect(tile.getByText('nas-app-0')).toBeVisible();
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
