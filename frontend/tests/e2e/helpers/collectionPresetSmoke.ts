import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { expectApiOk } from '../support/admin.js';
import { collectionFixtureDates, showAnchorMonth } from './collections.js';

export async function collectionPresetSmoke(page: Page, csrf: string, mobile: boolean) {
  const dates = collectionFixtureDates();
  async function openManager() {
    await page.goto('/settings?tab=integrations');
    if (mobile) {
      const integrationNav = page.getByRole('navigation', { name: 'Integration sections' });
      await integrationNav.getByRole('button', { expanded: false }).click();
      await integrationNav.getByRole('button', { name: 'Calendars', exact: true }).click();
    } else {
      await page.getByRole('button', { name: 'Calendars', exact: true }).click();
    }
    await page.getByRole('button', { name: 'Custom Events' }).click();
    const region = page.getByRole('region', { name: 'Custom events' });
    await expect(region).toBeVisible();
    return region;
  }

  let manager = await openManager();
  const configResponse = await page.request.get('/api/admin/calendar/collections');
  await expectApiOk(configResponse, 'Read synthetic collection state');
  const config = (await configResponse.json()) as {
    configured: boolean;
    revision: number;
    runtimeEpoch: string;
    streams: { id: string; name: string }[];
  };
  if (config.configured && !config.streams.some((s) => s.name === 'General waste')) {
    const streams = [
      {
        name: 'General waste',
        color: '#EF4444',
        icon: 'Trash2',
        intervalWeeks: 1,
        anchorDate: dates.anchor,
      },
      {
        name: 'Recycling',
        color: '#EAB308',
        icon: 'Recycle',
        intervalWeeks: 2,
        anchorDate: dates.anchor,
      },
      {
        name: 'Garden',
        color: '#22C55E',
        icon: 'Leaf',
        intervalWeeks: 2,
        anchorDate: dates.anchorPlusWeek,
      },
    ].map((s) => ({
      id: crypto.randomUUID(),
      name: s.name,
      color: s.color,
      icon: s.icon,
      enabled: true,
      schedule: {
        mode: 'regular',
        weekdays: [3],
        intervalWeeks: s.intervalWeeks,
        anchorDate: s.anchorDate,
      },
      exceptions: [],
    }));
    const draft = {
      expectedRevision: config.revision,
      runtimeEpoch: config.runtimeEpoch,
      timezone: dates.timezone,
      providerLabel: null,
      streams,
      range: { from: dates.anchor, to: dates.rangeTo },
      confirmations: {
        timezoneConfirmed: true,
        deletedStreamIds: config.streams.map((s) => s.id),
        removedExceptionIds: [],
        clearedExplicitStreamIds: [],
      },
    };
    const preview = await page.request.post('/api/admin/calendar/collections/preview', {
      headers: { 'x-csrf-token': csrf },
      data: draft,
    });
    await expectApiOk(preview, 'Isolate existing configured preset fixture');
    const result = (await preview.json()) as { previewDigest: string };
    await expectApiOk(
      await page.request.put('/api/admin/calendar/collections', {
        headers: { 'x-csrf-token': csrf },
        data: { ...draft, previewDigest: result.previewDigest },
      }),
      'Save isolated existing preset',
    );
    manager = await openManager();
  }
  if (!config.configured) {
    await manager
      .getByRole('textbox', { name: 'Household timezone', exact: true })
      .fill(dates.timezone);
    await manager.getByRole('checkbox', { name: /I confirm the household timezone/ }).check();
    await manager.getByRole('button', { name: 'Set up custom events' }).click();
    await manager.getByRole('button', { name: 'Add bin collection preset' }).click();
    await manager
      .getByRole('combobox', { name: 'Collection weekday', exact: true })
      .selectOption('3');
    await manager.getByLabel('Normal Recycling collection date').fill(dates.anchor);
    await manager.getByRole('button', { name: 'Append bin preset' }).click();
    await manager.getByRole('button', { name: 'Preview dates' }).click();
    await expect(manager.getByText('General waste', { exact: true }).first()).toBeVisible();
    await expect(manager.getByRole('button', { name: 'Save events' })).toBeEnabled();
    await manager.getByRole('button', { name: 'Save events' }).click();
  }
  await expect(manager.getByRole('button', { name: 'Manage custom events' })).toBeVisible();
  const savedResponse = await page.request.get('/api/admin/calendar/collections');
  const saved = (await savedResponse.json()) as { streams: { id: string }[] };
  const headers = { 'x-csrf-token': csrf };
  const create = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: `Synthetic Collections ${mobile ? 'mobile' : 'desktop'}` },
  });
  await expectApiOk(create, 'Create synthetic dashboard');
  const dashboard = (await create.json()) as { id: string };
  const layout = await page.request.put(`/api/admin/dashboards/${dashboard.id}/layout`, {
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
              configJson: JSON.stringify({
                sourceIds: [],
                collectionStreamIds: saved.streams.map((s) => s.id),
                publicCollectionStreamIds: [],
                daysAhead: 28,
              }),
            },
          ],
        },
      ],
    },
  });
  await expectApiOk(layout, 'Select collection streams in existing Calendar');
  await expectApiOk(
    await page.request.put('/api/user/preferences', {
      headers,
      data: { webDashboardId: dashboard.id, mobileDashboardId: dashboard.id },
    }),
    'Select synthetic dashboard',
  );
  try {
    await page.goto('/');
    await expect(page.getByText('General waste', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Recycling', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Open month view' }).click();
    const dialog = page.getByRole('dialog', { name: 'Calendar month view' });
    await expect(dialog).toBeVisible();
    await showAnchorMonth(dialog, dates);
    await dialog
      .getByRole('button', {
        name: `${dates.anchor}: 0 provider events, 2 collection streams. Open complete day detail`,
      })
      .click();
    await expect(
      dialog
        .getByRole('list', { name: 'Next collection' })
        .getByText('General waste', { exact: true }),
    ).toBeVisible();
    await expect(
      dialog.getByRole('list', { name: 'Next collection' }).getByText('Recycling', { exact: true }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await page.reload();
    await expect(page.getByText('General waste', { exact: true }).first()).toBeVisible();
    if (mobile) {
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme });
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true);
      }
    }
  } finally {
    await page.request.put('/api/user/preferences', {
      headers,
      data: { webDashboardId: null, mobileDashboardId: null },
    });
    await page.request.delete(`/api/admin/dashboards/${dashboard.id}`, { headers });
  }
}
