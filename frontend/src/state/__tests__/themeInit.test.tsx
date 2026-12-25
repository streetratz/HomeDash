/**
 * @vitest-environment jsdom
 *
 * #78: a light-theme user on a fresh browser saw dark first on every load,
 * because the server preference was never written to the cache that the
 * pre-paint script (public/theme-init.js) reads.
 * #80: a `system` preference follows the OS colour scheme, before paint and
 * live.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const os = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  const query = {
    matches: false,
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  };
  window.matchMedia = (() => query) as unknown as typeof window.matchMedia;
  return {
    query,
    setDark(dark: boolean) {
      query.matches = dark;
      listeners.forEach((l) => l());
    },
  };
});

import { setThemeMode, useInitTheme, useTheme, type ThemeMode } from '../settings.js';

const prePaint = readFileSync(resolve(__dirname, '../../../public/theme-init.js'), 'utf8');

function runPrePaint() {
  document.documentElement.classList.remove('dark');
  runInNewContext(prePaint, { localStorage, document, matchMedia: () => os.query });
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

const painted = () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light');

afterEach(() => {
  localStorage.clear();
  os.query.matches = false;
  document.documentElement.classList.remove('dark');
});

describe('theme cache write-through', () => {
  it.each<[string, string | null, ThemeMode]>([
    ['fresh cache', null, 'light'],
    ['matching cache', 'light', 'light'],
    ['conflicting cache', 'dark', 'light'],
    ['conflicting cache (dark server)', 'light', 'dark'],
    ['system server preference', 'dark', 'system'],
  ])('%s: next load paints the server theme first', (_label, cached, server) => {
    if (cached) localStorage.setItem('homedash_theme', cached);

    renderHook(() => useInitTheme(server));

    expect(localStorage.getItem('homedash_theme')).toBe(server);
    expect(runPrePaint()).toBe(server === 'system' ? 'light' : server);
  });

  it('keeps the cached theme when there is no server preference', () => {
    localStorage.setItem('homedash_theme', 'light');

    renderHook(() => useInitTheme(null));

    expect(localStorage.getItem('homedash_theme')).toBe('light');
    expect(painted()).toBe('light');
  });
});

describe('system theme mode', () => {
  it.each([
    [true, 'dark'],
    [false, 'light'],
  ])('pre-paint follows the OS (dark=%s)', (osDark, expected) => {
    localStorage.setItem('homedash_theme', 'system');
    os.query.matches = osDark;
    expect(runPrePaint()).toBe(expected);
  });

  it.each<[string | null, boolean, string]>([
    [null, false, 'light'],
    [null, true, 'dark'],
    ['purple', false, 'light'],
    ['purple', true, 'dark'],
  ])('with no explicit choice (cached=%s) pre-paint follows the OS (dark=%s)', (cached, osDark, expected) => {
    if (cached) localStorage.setItem('homedash_theme', cached);
    os.query.matches = osDark;
    expect(runPrePaint()).toBe(expected);
  });

  it.each([
    ['dark', false, 'dark'],
    ['light', true, 'light'],
  ])('keeps an explicit %s choice regardless of the OS (dark=%s)', (cached, osDark, expected) => {
    localStorage.setItem('homedash_theme', cached);
    os.query.matches = osDark;
    expect(runPrePaint()).toBe(expected);
  });

  it('repaints live when the OS scheme changes, only while on system', () => {
    const { result } = renderHook(() => useTheme());

    act(() => setThemeMode('system'));
    expect(result.current).toEqual({ mode: 'system', resolved: 'light' });

    act(() => os.setDark(true));
    expect(result.current.resolved).toBe('dark');
    expect(painted()).toBe('dark');

    act(() => setThemeMode('light'));
    act(() => os.setDark(false));
    act(() => os.setDark(true));
    expect(result.current).toEqual({ mode: 'light', resolved: 'light' });
    expect(painted()).toBe('light');
  });
});
