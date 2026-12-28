import type { Page } from '@playwright/test';
import { test, expect, expectApiOk } from './support/admin.js';

for (const width of [390, 1440]) {
  test(`event details, add, edit and delete use the chosen writable calendar at ${width}px`, async ({ page, csrfToken }) => {
    await exerciseCalendar(page, csrfToken, width);
  });
}

async function exerciseCalendar(page: Page, csrfToken: string, width: number) {
  const headers = { 'x-csrf-token': csrfToken };
  const previous = await (await page.request.get('/api/user/preferences')).json();
  const dashboard = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: 'Calendar actions' },
  });
  await expectApiOk(dashboard, 'Create dashboard');
  const { id } = (await dashboard.json()) as { id: string };
  const key = crypto.randomUUID();
  const sources = ['Home', 'Family', 'Holidays'].map((name) => ({
    id: crypto.randomUUID(),
    name,
    enabled: true,
    type: 'microsoft',
    oauthAccountId: 'fixture',
    color: '#123456',
  }));
  try {
    const configJson = JSON.stringify({
      sourceIds: sources.map((s) => s.id),
      birthdaySourceIds: [sources[1]!.id],
      viewMode: 'compact',
      showLocation: true,
      daysAhead: 14,
      maxEvents: 10,
    });
    await expectApiOk(
      await page.request.put(`/api/admin/dashboards/${id}/layout`, {
        headers,
        data: {
          placeholders: [
            {
              stableKey: key,
              x: 0,
              y: 0,
              w: 6,
              h: 10,
              widgets: [{ type: 'calendar', orderIndex: 0, configJson }],
            },
          ],
        },
      }),
      'Save calendar',
    );
    await expectApiOk(
      await page.request.put('/api/user/preferences', {
        headers,
        data: { webDashboardId: id, mobileDashboardId: id },
      }),
      'Choose dashboard',
    );
    await page.route('**/api/user/calendar/sources', (route) => route.fulfill({ json: sources }));
    await page.route('**/api/admin/calendar/microsoft/fixture', (route) =>
      route.fulfill({
        json: sources.map((s) => ({
          sourceId: s.id,
          canEdit: s.name !== 'Holidays',
          enabled: true,
        })),
      }),
    );
    let saved: Record<string, unknown> | null = null;
    await page.route('**/api/user/calendar/widgets/*/events?**', (route) =>
      route.fulfill({
        json: [
          ...(saved ? [saved] : []),
          {
            id: 'event',
            sourceId: sources[0]!.id,
            title: 'A long meeting title for a compact calendar',
            startAt: new Date().toISOString(),
            endAt: new Date(Date.now() + 3600000).toISOString(),
            description:
              'Bring the agenda\n&nbsp;\n__________\n\nJoin:\nhttps://teams.microsoft.com/meet/fixture?p=example\nNotes: https://example.org/a?b=1&amp;c=2.\njavascript:alert(1)',
            location: 'Conference room',
            isPrivate: false,
            isAllDay: false,
          },
          {
            id: 'simple',
            sourceId: sources[1]!.id,
            title: 'Simple reminder',
            startAt: new Date().toISOString(),
            endAt: new Date(Date.now() + 3600000).toISOString(),
            description: '  &nbsp;\n__________',
            location: null,
            isPrivate: false,
            isAllDay: false,
          },
        ],
      }),
    );
    let posted = false;
    await page.route('**/api/admin/calendar/sources/*/events', (route) => {
      expect(route.request().url()).toContain(`/sources/${sources[1]!.id}/events`);
      expect(route.request().postDataJSON()).toMatchObject({ title: 'Dinner', isAllDay: false });
      saved = { ...route.request().postDataJSON(), id: 'dinner', sourceId: sources[1]!.id,
        canEdit: true, version: '"first"' };
      posted = true;
      return route.fulfill({ status: 201, json: { created: true } });
    });
    await page.route('**/api/admin/calendar/sources/*/events/dinner', (route) => {
      const request = route.request();
      if (request.method() === 'GET') return route.fulfill({ json: saved });
      expect(request.headers()['x-csrf-token']).toBeTruthy();
      if (request.method() === 'PATCH') {
        expect(request.headers()['content-type']).toBe('application/json');
        expect(request.headers()['if-match']).toBe('"first"');
        expect(request.postDataJSON()).toEqual({ title: 'Lunch' });
        saved = { ...saved, title: 'Lunch', version: '"second"' };
      } else {
        expect(request.method()).toBe('DELETE');
        expect(request.headers()['if-match']).toBe('"second"');
        saved = null;
      }
      return route.fulfill({ status: 204 });
    });
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme: width === 390 ? 'dark' : 'light' });
    await page.goto('/');
    const detail = page.getByRole('button', { name: /Open event: A long/ });
    await expect(page.getByText('Simple reminder', { exact: false })).toBeVisible();
    await expect(page.locator('li:has-text("Simple reminder") .lucide-cake')).toBeVisible();
    await expect(page.locator('li:has-text("A long meeting") .lucide-calendar')).toBeVisible();
    await page.getByRole('button', { name: 'Open event: Simple reminder' }).click();
    await expect(page.getByText('Read-only in this calendar view.')).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await detail.click();
    await expect(page.getByText('Bring the agenda')).toBeVisible();
    const popup = page.getByRole('dialog', { name: /A long meeting/ });
    const join = popup.getByRole('link', { name: 'Join Teams meeting' });
    await expect(join).toHaveAttribute(
      'href',
      'https://teams.microsoft.com/meet/fixture?p=example',
    );
    await expect(popup.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(join).toBeFocused();
    await page.context().route('https://teams.microsoft.com/**', route => route.fulfill({ body: 'Fixture' }));
    const opened = page.waitForEvent('popup');
    await join.click();
    const meeting = await opened;
    await expect(meeting).toHaveURL('https://teams.microsoft.com/meet/fixture?p=example');
    await meeting.close();
    await expect(popup.getByRole('link')).toHaveCount(2);
    await expect(popup.getByRole('link', { name: /example.org/ })).toHaveAttribute(
      'href',
      'https://example.org/a?b=1&c=2',
    );
    await expect(popup).not.toContainText('&nbsp;');
    expect(await popup.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(detail).toBeFocused();
    await page.getByTitle('Open month view').click();
    const month = page.getByRole('dialog', { name: 'Calendar month view' });
    await month.getByRole('button', { name: 'Today', exact: true }).click();
    await expect(month.getByRole('paragraph').filter({ hasText: 'Simple reminder' })).toBeVisible();
    const reminder = month.locator('.widget-panel').filter({ hasText: 'Simple reminder' });
    await expect(reminder.getByRole('img', { name: 'Birthday' })).toBeVisible();
    await expect(month.getByRole('button', { name: 'Open event: Simple reminder' })).toBeVisible();
    await month.getByRole('button', { name: /Open event: A long/ }).click();
    await expect(page.getByText('Bring the agenda')).toBeVisible();
    await expect(popup.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
    await expect(join).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(month).toBeVisible();
    await month.getByRole('button', { name: 'Add event' }).click();
    const form = page.getByRole('dialog', { name: 'Add event' });
    const picker = form.getByRole('combobox');
    await expect(picker).toHaveValue('');
    await expect(picker.getByRole('option', { name: 'Holidays' })).toHaveCount(0);
    await picker.selectOption({ label: 'Family' });
    await form.getByLabel('Title').fill('Dinner');
    await form.getByRole('button', { name: 'Save event' }).click();
    await expect(form).toBeHidden();
    expect(posted).toBe(true);
    await expect(month).toBeVisible();
    await month.getByRole('button', { name: 'Open event: Dinner' }).click();
    await page.getByRole('dialog', { name: 'Dinner' }).getByRole('button', { name: 'Edit' }).click();
    const edit = page.getByRole('dialog', { name: 'Edit event' });
    await edit.getByLabel('Title').fill('Lunch');
    await edit.getByRole('button', { name: 'Save event' }).click();
    await expect(month.getByRole('button', { name: 'Open event: Lunch' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Open event: Lunch' }).click();
    const lunch = page.getByRole('dialog', { name: 'Lunch' });
    await lunch.getByRole('button', { name: 'Delete', exact: true }).click();
    await lunch.getByRole('button', { name: 'Delete event' }).click();
    await expect(lunch).toBeHidden();
    await expect(page.getByRole('button', { name: 'Open event: Lunch' })).toHaveCount(0);
    expect(saved).toBeNull();
    if (width !== 390) return;
    await page.route('**/api/admin/calendar/collections', route => route.fulfill({
      json: { streams: [{ id: crypto.randomUUID(), name: 'Garden', enabled: true }] },
    }));
    await page.getByTestId(`placeholder-${key}`).hover();
    await page.getByTestId(`configure-${key}`).click();
    const editor = page.getByRole('dialog');
    const cake = editor.getByRole('button', { name: 'Birthday calendar: Family' });
    await expect(cake).toHaveAttribute('aria-pressed', 'true');
    await cake.click();
    await expect(editor.getByText('Unsaved changes')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Keep editing' }).click();
    await expect(cake).toHaveAttribute('aria-pressed', 'false');
    await page.goBack();
    await page.getByRole('button', { name: 'Keep editing' }).click();
    await expect(cake).toHaveAttribute('aria-pressed', 'false');
    const saveWidget = editor.getByRole('button', { name: 'Save', exact: true });
    await expect(saveWidget).toBeInViewport({ ratio: 1 });
    const display = editor.locator('summary').filter({ hasText: 'Display options' });
    await expect(display).toContainText('14 days · up to 10 events');
    const locations = editor.getByRole('switch', { name: 'Show event locations in agenda' });
    await expect(locations).toBeHidden();
    await display.click();
    await expect(locations).not.toBeChecked();
    await locations.click();
    await expect(saveWidget).toBeInViewport({ ratio: 1 });
    const summary = editor.locator('summary').filter({ hasText: 'Household collections' });
    await expect(summary).toBeVisible();
    expect(await summary.evaluate(el => el.clientHeight)).toBeLessThan(72);
    await expect(editor.getByLabel('Garden', { exact: true })).toBeHidden();
    await summary.click();
    const garden = editor.getByLabel('Garden', { exact: true });
    const publish = editor.getByLabel('Show Garden on the public dashboard');
    await garden.check();
    await expect(publish).not.toBeChecked();
    await publish.check();
    await expect(summary).toContainText('1 selected · 1 public');
    await garden.uncheck();
    await expect(publish).toBeDisabled();
    await expect(publish).not.toBeChecked();
    await saveWidget.click();
    await expect(editor).toBeHidden();
    await page.reload();
    await expect(page.locator('li:has-text("Simple reminder") .lucide-calendar')).toBeVisible();
    await expect(page.getByText(/Conference room/)).toBeVisible();
  } finally {
    await page.request.put('/api/user/preferences', {
      headers,
      data: {
        webDashboardId: previous.webDashboardId ?? null,
        mobileDashboardId: previous.mobileDashboardId ?? null,
      },
    });
    await page.request.delete(`/api/admin/dashboards/${id}`, { headers });
  }
}

test('choose Microsoft calendars and edit local names without losing drafts on failure', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.route('**/api/user/oauth/accounts', (route) =>
    route.fulfill({
      json: [{ id: 'personal', provider: 'microsoft', status: 'active' }],
    }),
  );
  let saves = 0;
  await page.route('**/api/admin/calendar/microsoft/personal', (route) => {
    if (route.request().method() === 'GET')
      return route.fulfill({
        json: [
          { id: 'one', label: 'Calendar', name: 'Personal', enabled: true, isDefault: true },
          { id: 'two', label: 'Shared', name: 'Shared', enabled: false, isDefault: false },
        ],
      });
    expect(route.request().postDataJSON()).toEqual([{ id: 'two', name: 'Family', enabled: true }]);
    if (++saves === 1) return route.fulfill({ status: 409, json: { message: 'Retry' } });
    return route.fulfill({ status: 204 });
  });
  await page.goto('/settings?tab=integrations&panel=calendars');
  await page.getByRole('button', { name: 'Choose Microsoft calendars' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('HomeDash name for Calendar')).toHaveValue('Personal');
  await dialog.getByRole('checkbox', { name: 'Shared' }).check();
  const input = dialog.getByLabel('HomeDash name for Shared');
  await input.fill('Family');
  await expect(dialog.getByText('Unsaved changes')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(input).toHaveValue('Family');
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  const save = dialog.getByRole('button', { name: 'Save calendars' });
  await save.click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(input).toHaveValue('Family');
  await save.click();
  await expect(dialog).toBeHidden();
});

test('Todo waits for account data and reports actual sync counts', async ({ page }) => {
  let respond!: () => void;
  const held = new Promise<void>((resolve) => {
    respond = resolve;
  });
  await page.route('**/api/user/oauth/accounts', async (route) => {
    await held;
    await route.fulfill({ json: [{ id: 'original', provider: 'microsoft', status: 'active' }] });
  });
  await page.route('**/api/admin/todo/sync/microsoft', (route) =>
    route.fulfill({ json: { listsSynced: 2, itemsSynced: 5, errors: [] } }),
  );
  await page.goto('/settings?tab=integrations&panel=todo');
  await expect(page.getByLabel('Loading Todo accounts')).toBeVisible();
  await expect(page.getByText('No todo providers connected.')).toBeHidden();
  respond();
  await page.getByTitle('Sync now').click();
  await expect(page.getByText('Synced 2 lists, 5 items')).toBeVisible();
});

test('Back cancels reconnect without unlinking the old account', async ({ page }) => {
  await page.route('**/api/user/oauth/providers', (route) =>
    route.fulfill({ json: { microsoft: true } }),
  );
  await page.route('**/api/user/oauth/accounts', (route) =>
    route.fulfill({
      json: [
        {
          id: 'original',
          provider: 'microsoft',
          status: 'active',
          grantedScopes: 'Calendars.Read',
        },
      ],
    }),
  );
  await page.route('**/api/admin/microsoft/device/start', (route) => {
    expect(route.request().postDataJSON()).toEqual({ reconnectId: 'original' });
    return route.fulfill({
      json: {
        id: 'fixture',
        userCode: 'SAMPLE123',
        verificationUri: 'https://www.microsoft.com/link',
        retryMs: 5000,
        expiresAt: Date.now() + 60000,
      },
    });
  });
  await page.route('**/api/admin/microsoft/device/poll', (route) =>
    route.fulfill({ json: { status: 'cancelled' } }),
  );
  await page.goto('/settings?tab=integrations&panel=accounts');
  await page.getByRole('button', { name: 'Reconnect' }).click();
  await expect(page.getByText('SAMPLE123')).toBeVisible();
  const cancel = page.waitForRequest('**/api/admin/microsoft/device/poll');
  await page.goBack();
  expect((await cancel).postDataJSON()).toEqual({ id: 'fixture', cancel: true });
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Reconnect' })).toBeVisible();
});

for (const panel of ['accounts', 'todo']) {
  test(`Microsoft device authorization from ${panel}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: panel === 'todo' ? 'dark' : 'light' });
    await page.route('**/api/user/oauth/providers', (route) =>
      route.fulfill({ json: { microsoft: true } }),
    );
    await page.route('**/api/user/oauth/accounts', (route) => route.fulfill({ json: [] }));
    const verificationUri =
      panel === 'accounts' ? 'https://www.microsoft.com/link' : 'https://microsoft.com/devicelogin';
    await page.route('**/api/admin/microsoft/device/start', (route) =>
      route.fulfill({
        json: {
          id: 'fixture',
          userCode: 'SAMPLE123',
          verificationUri,
          retryMs: 250,
          expiresAt: Date.now() + 60000,
        },
      }),
    );
    let polls = 0;
    await page.route('**/api/admin/microsoft/device/poll', (route) => {
      expect(route.request().postDataJSON()).toEqual({ id: 'fixture' });
      return route.fulfill({
        json: ++polls === 1 ? { status: 'pending', retryMs: 250 } : { status: 'connected' },
      });
    });
    await page.goto('/settings?tab=integrations&panel=' + panel);
    await page.getByRole('button', { name: /Connect Microsoft/ }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('SAMPLE123')).toBeVisible();
    await expect(dialog.getByText(verificationUri, { exact: true })).toBeVisible();
    await expect(dialog.getByRole('link')).toHaveAttribute('href', verificationUri);
    await expect(dialog).toBeHidden();
    expect(polls).toBe(2);
    await expect(page.getByText('Microsoft connected for Calendar and To Do')).toBeVisible();
  });
}
