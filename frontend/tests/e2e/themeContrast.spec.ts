/**
 * #85 guard rail: key pages render readable text in both light and dark themes.
 *
 * Each page is captured in both schemes as a test attachment (no pixel baselines,
 * which differ across operating systems) and every visible text element is checked
 * against the nearest opaque background behind it.
 */

import type { Page, TestInfo } from '@playwright/test';
import { test, expect, expectApiOk } from './support/admin.js';

type Scheme = 'light' | 'dark';
type LowContrast = { text: string; ratio: number; color: string; background: string };

const SCHEMES: Scheme[] = ['light', 'dark'];
// Below 3:1 is unreadable at any size; token pairs are held to 4.5:1 in unit tests.
const MIN_RATIO = 3;

function findLowContrastText(page: Page, minRatio: number): Promise<LowContrast[]> {
  return page.evaluate((min) => {
    const parse = (value: string) => {
      const m = value.match(/rgba?\(([^)]+)\)/);
      if (!m?.[1]) return null;
      const [r = 0, g = 0, b = 0, a = 1] = m[1]
        .split(/[\s,/]+/)
        .filter(Boolean)
        .map(Number);
      return { r, g, b, a };
    };
    const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const [R, G, B] = [r, g, b].map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * R! + 0.7152 * G! + 0.0722 * B!;
    };
    const opaqueBackground = (el: Element) => {
      for (let node: Element | null = el; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.backgroundImage !== 'none') return null; // photos and gradients: not measurable
        const bg = parse(style.backgroundColor);
        if (bg && bg.a >= 0.99) return bg;
      }
      return parse(getComputedStyle(document.body).backgroundColor);
    };

    const offenders: { text: string; ratio: number; color: string; background: string }[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set<Element>();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = n.textContent?.trim();
      if (!el || !text || seen.has(el)) continue;
      seen.add(el);
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (rect.width === 0 || rect.height === 0 || style.visibility !== 'visible') continue;
      if (el.closest('[aria-hidden="true"], .sr-only')) continue;
      const fg = parse(style.color);
      const bg = opaqueBackground(el);
      if (!fg || fg.a < 0.5 || !bg) continue;
      const blended = {
        r: fg.r * fg.a + bg.r * (1 - fg.a),
        g: fg.g * fg.a + bg.g * (1 - fg.a),
        b: fg.b * fg.a + bg.b * (1 - fg.a),
      };
      const [hi, lo] = [lum(blended), lum(bg)].sort((a, b) => b - a);
      const ratio = (hi! + 0.05) / (lo! + 0.05);
      if (ratio < min) {
        offenders.push({
          text: text.slice(0, 40),
          ratio: Math.round(ratio * 100) / 100,
          color: style.color,
          background: `rgb(${bg.r}, ${bg.g}, ${bg.b})`,
        });
      }
    }
    return offenders;
  }, minRatio);
}

async function checkPage(page: Page, testInfo: TestInfo, name: string, scheme: Scheme) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
    .toBe(scheme === 'dark');
  await testInfo.attach(`${name}-${scheme}.png`, {
    body: await page.screenshot({ fullPage: true, animations: 'disabled' }),
    contentType: 'image/png',
  });
  expect(await findLowContrastText(page, MIN_RATIO), `${name} (${scheme})`).toEqual([]);
}

test.describe('Theme — key pages in light and dark', () => {
  test('dashboard and settings keep readable text in both schemes', async ({
    page,
    request,
    csrfToken,
  }, testInfo) => {
    test.setTimeout(120_000);
    const prefs = await request.get('/api/user/preferences');
    await expectApiOk(prefs, 'GET /api/user/preferences');
    const { themeMode: previous } = (await prefs.json()) as { themeMode: string };
    const setMode = async (themeMode: string) =>
      expectApiOk(
        await request.put('/api/user/preferences', {
          headers: { 'x-csrf-token': csrfToken },
          data: { themeMode },
        }),
        'PUT /api/user/preferences',
      );

    await setMode('system');
    try {
      for (const scheme of SCHEMES) {
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });

        await page.goto('/');
        await expect(page.getByTestId('theme-toggle')).toBeVisible();
        await checkPage(page, testInfo, 'dashboard', scheme);

        await page.goto('/settings?tab=general');
        await expect(page.getByTestId('theme-mode-control')).toBeVisible();
        await checkPage(page, testInfo, 'settings', scheme);
      }
    } finally {
      await setMode(previous);
    }
  });

  test('login page keeps readable text in both schemes', async ({ browser }, testInfo) => {
    for (const scheme of SCHEMES) {
      const context = await browser.newContext({
        storageState: { cookies: [], origins: [] },
        colorScheme: scheme,
        reducedMotion: 'reduce',
      });
      await context.addInitScript(() => localStorage.setItem('homedash_theme', 'system'));
      const page = await context.newPage();
      await page.goto('/login');
      await expect(page.getByTestId('theme-toggle')).toBeVisible();
      await checkPage(page, testInfo, 'login', scheme);
      await context.close();
    }
  });
});
