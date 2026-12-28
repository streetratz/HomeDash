import { expect, test } from './support/admin.js';

test.describe('Scheduled Jobs responsive layout', () => {
  test('keeps a job draft on Escape and clears it only on confirmed discard', async ({ page }) => {
    await page.goto('/settings?tab=scheduled-jobs');
    const add = page.getByRole('button', { name: 'Add Job' });
    await add.click();
    const name = page.getByLabel('Name', { exact: true });
    await name.fill('Morning sync');
    await expect(page.getByText('Unsaved changes', { exact: true })).toBeInViewport();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Keep editing' }).click();
    await expect(name).toHaveValue('Morning sync');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Discard changes' }).click();
    await add.click();
    await expect(name).toHaveValue('');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('keeps job status and actions visible on mobile', async ({ page, csrfToken }) => {
    const jobName = `Mobile E2E Job ${Date.now()}`;
    const createJob = await page.request.post('/api/admin/scheduled-jobs', {
      headers: { 'x-csrf-token': csrfToken },
      data: {
        name: jobName,
        actionType: 'calendar_sync',
        actionParams: '{}',
        cronExpression: '0 * * * *',
        enabled: true,
      },
    });
    expect(createJob.ok()).toBe(true);
    const job = (await createJob.json()) as { id: string };

    try {
      await page.goto('/settings?tab=scheduled-jobs');

      const card = page.getByRole('region', { name: jobName });
      await expect(card).toBeVisible();
      await expect(card.getByText('Every hour')).toBeVisible();
      await expect(card.getByRole('switch', { name: 'Enabled' })).toBeVisible();
      await expect(card.getByRole('button', { name: `Run ${jobName} now` })).toBeVisible();
      await expect(card.getByRole('button', { name: `Edit ${jobName}` })).toBeVisible();
      await expect(card.getByRole('button', { name: `Delete ${jobName}` })).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    } finally {
      await page.request.delete(`/api/admin/scheduled-jobs/${job.id}`, {
        headers: { 'x-csrf-token': csrfToken },
      });
    }
  });
});
