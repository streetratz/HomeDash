/**
 * @vitest-environment jsdom
 *
 * #80: overlapping theme saves must not let a stale failure or a late server
 * value overwrite the user's latest choice.
 */

import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const saves = vi.hoisted(() => [] as { resolve: () => void; reject: () => void }[]);

vi.mock('../../lib/apiClient.js', () => ({
  apiClient: {
    put: vi.fn(
      (_url: string, body: { themeMode: string }) =>
        new Promise((resolve, reject) => {
          saves.push({
            resolve: () => resolve({ userId: 'u', ...body }),
            reject: () => reject(new Error('fail')),
          });
        }),
    ),
  },
}));

import {
  setThemeMode,
  useChangeTheme,
  useInitTheme,
  useTheme,
  type ThemeMode,
} from '../settings.js';

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

afterEach(() => {
  saves.length = 0;
  localStorage.clear();
});

describe('useChangeTheme', () => {
  it('ignores a stale failure after a newer change', async () => {
    setThemeMode('dark');
    const { result } = renderHook(() => ({ change: useChangeTheme(true), theme: useTheme() }), {
      wrapper,
    });

    let first!: Promise<void>;
    let second!: Promise<void>;
    await act(async () => {
      first = result.current.change('light');
      await Promise.resolve();
    });
    await act(async () => {
      second = result.current.change('system');
      await Promise.resolve();
    });
    await act(async () => {
      saves[1]!.resolve();
      await second;
      saves[0]!.reject();
      await first;
    });

    expect(result.current.theme.mode).toBe('system');
  });

  it('reverts when the latest save fails', async () => {
    setThemeMode('dark');
    const { result } = renderHook(() => ({ change: useChangeTheme(true), theme: useTheme() }), {
      wrapper,
    });

    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.change('light');
      await Promise.resolve();
    });
    await act(async () => {
      saves[0]!.reject();
      await pending;
    });

    expect(result.current.theme.mode).toBe('dark');
  });

  it('does not apply a server value while a save is in flight', async () => {
    setThemeMode('dark');
    const { result, rerender } = renderHook(
      ({ server }: { server: ThemeMode }) => {
        useInitTheme(server);
        return { change: useChangeTheme(true), theme: useTheme() };
      },
      { wrapper, initialProps: { server: 'dark' } },
    );

    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.change('system');
      await Promise.resolve();
    });
    rerender({ server: 'light' });
    expect(result.current.theme.mode).toBe('system');

    await act(async () => {
      saves[0]!.resolve();
      await pending;
    });
  });
});
