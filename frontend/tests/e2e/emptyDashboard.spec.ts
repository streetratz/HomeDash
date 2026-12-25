import { expect, expectApiOk, test } from './support/admin.js';

test.describe('No-dashboard empty state', () => {
  test('offers admins a direct action without exposing it publicly', async ({
    page,
    csrfToken,
  }) => {
    // Earlier specs share this server; remove their dashboards so the empty state is real.
    const list = await page.request.get('/api/admin/dashboards');
    await expectApiOk(list, 'List dashboards');
    for (const { id } of (await list.json()) as { id: string }[]) {
      await expectApiOk(
        await page.request.delete(`/api/admin/dashboards/${id}`, {
          headers: { 'x-csrf-token': csrfToken },
        }),
        'Delete leftover dashboard',
      );
    }

    await page.goto('/');

    const action = page.getByRole('link', { name: 'Open dashboard settings' });
    await expect(action).toBeVisible();
    await action.click();
    await expect(page).toHaveURL(/\/settings\?tab=dashboards$/);
    await expect(page.getByRole('heading', { name: 'Dashboards', exact: true })).toBeVisible();

    await page.context().clearCookies();
    await page.goto('/');
    await expect(page.getByText('No public dashboard has been configured yet.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open dashboard settings' })).toHaveCount(0);
  });
});
