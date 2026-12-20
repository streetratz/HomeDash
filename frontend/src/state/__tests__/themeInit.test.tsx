/**
 * @vitest-environment jsdom
 *
 * #78: a light-theme user on a fresh browser saw dark first on every load,
 * because the server preference was never written to the cache that the
 * pre-paint script (public/theme-init.js) reads.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useInitTheme, type ThemeMode } from '../settings.js';

const prePaint = readFileSync(resolve(__dirname, '../../../public/theme-init.js'), 'utf8');

function runPrePaint() {
  document.documentElement.classList.remove('dark');
  runInNewContext(prePaint, { localStorage, document });
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

afterEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

describe('theme cache write-through', () => {
  it.each<[string, string | null, ThemeMode]>([
    ['fresh cache', null, 'light'],
    ['matching cache', 'light', 'light'],
    ['conflicting cache', 'dark', 'light'],
    ['conflicting cache (dark server)', 'light', 'dark'],
  ])('%s: next load paints the server theme first', (_label, cached, server) => {
    if (cached) localStorage.setItem('homedash_theme', cached);

    renderHook(() => useInitTheme(server));

    expect(localStorage.getItem('homedash_theme')).toBe(server);
    expect(runPrePaint()).toBe(server);
  });

  it('keeps the cached theme when there is no server preference', () => {
    localStorage.setItem('homedash_theme', 'light');

    renderHook(() => useInitTheme(null));

    expect(localStorage.getItem('homedash_theme')).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
