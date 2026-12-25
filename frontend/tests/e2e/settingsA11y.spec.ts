import { expect, test, type Page } from '@playwright/test';
import { SETTINGS_GROUPS } from '../../src/components/settings/settingsNavConfig.js';

// #154 / #153: every Settings view names itself and every control it renders.

interface A11yFacts {
  h1: string[];
  skips: string[];
  unnamed: string[];
}

async function collectFacts(page: Page): Promise<A11yFacts> {
  return page.evaluate(() => {
    const shown = (el: Element) => {
      if (el.closest('[aria-hidden="true"],[hidden],[inert]')) return false;
      const box = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
    };
    const text = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();

    const h1: string[] = [];
    const skips: string[] = [];
    let last = 0;
    for (const heading of document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')) {
      if (!shown(heading)) continue;
      const level = Number(heading.getAttribute('aria-level') ?? heading.tagName.slice(1)) || 2;
      if (level === 1) h1.push(text(heading));
      if (last && level > last + 1) skips.push(`h${last}->h${level} "${text(heading).slice(0, 30)}"`);
      last = level;
    }

    const unnamed: string[] = [];
    const controls = document.querySelectorAll(
      'input:not([type=hidden]),select,textarea,[role=switch],[role=combobox],[role=slider],[role=checkbox]',
    );
    for (const control of controls) {
      if (!shown(control)) continue;
      const labelledBy = (control.getAttribute('aria-labelledby') ?? '')
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id))
        .some((el) => el && text(el));
      const labels = (control as HTMLInputElement).labels;
      const named =
        Boolean(control.getAttribute('aria-label')?.trim()) ||
        labelledBy ||
        Boolean(labels && [...labels].some((label) => text(label))) ||
        Boolean(control.getAttribute('title')?.trim());
      if (!named) {
        unnamed.push(`${control.tagName.toLowerCase()}[${control.getAttribute('role') ?? control.getAttribute('type') ?? ''}] ${control.outerHTML.slice(0, 80)}`);
      }
    }
    return { h1, skips, unnamed };
  });
}

const leaves = SETTINGS_GROUPS.flatMap((group) => group.leaves);

test.describe('Settings accessibility', () => {
  for (const leaf of leaves) {
    test(`${leaf.label}: one named h1, no heading skips, every control named`, async ({ page }) => {
      await page.goto(`/settings?tab=${leaf.id}`);
      await expect(page.getByRole('heading', { level: 1, name: `Settings · ${leaf.label}` })).toBeVisible();
      await expect(page).toHaveTitle(new RegExp(`^${leaf.label} · Settings · `));
      await page.waitForLoadState('networkidle');

      const facts = await collectFacts(page);
      expect(facts.h1).toEqual([`Settings · ${leaf.label}`]);
      expect(facts.skips).toEqual([]);
      expect(facts.unnamed).toEqual([]);
    });
  }
});

test.describe('Shell navigation semantics', () => {
  test('the skip link is the first tab stop and moves focus to the main content', async ({ page }) => {
    await page.goto('/settings?tab=general');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();

    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
  });

  test('the dashboard has exactly one h1, naming the dashboard', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('dashboard-grid').or(page.getByText(/No Dashboard Configured|Dashboard is Empty/))).toBeVisible();

    const facts = await collectFacts(page);
    expect(facts.h1).toHaveLength(1);
    expect(facts.skips).toEqual([]);
    await expect(page).toHaveTitle(new RegExp(`^${facts.h1[0]} · `));
  });
});
