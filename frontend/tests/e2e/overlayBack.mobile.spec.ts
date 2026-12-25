/**
 * #155 on phones: the system Back gesture closes a Settings dialog rather than
 * leaving Settings.
 */
import { test, expect } from './support/admin.js';

test('Back closes the Create User sheet on mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/settings?tab=users');
  await page.getByRole('button', { name: 'Create User' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page).toHaveURL(/dialog=create-user/);

  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL(/\/settings\?tab=users$/);
  await expect(page.getByRole('button', { name: 'Create User' })).toBeVisible();
});
