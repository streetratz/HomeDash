/**
 * @vitest-environment jsdom
 */

import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { msUntilNextLocalMidnight, useLocalDay } from '../useLocalDay.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('useLocalDay (#34)', () => {
  it('rolls over at local midnight without a reload', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 10, 23, 59, 0));
    const { result } = renderHook(() => useLocalDay());
    expect(result.current).toBe('2026-05-10');

    act(() => {
      vi.advanceTimersByTime(2 * 60 * 1000);
    });
    expect(result.current).toBe('2026-05-11');
  });

  it('resyncs when the page returns to the foreground', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 10, 12, 0, 0));
    const { result } = renderHook(() => useLocalDay());

    // Simulate a suspended device: the clock jumps without timers firing.
    vi.setSystemTime(new Date(2026, 4, 12, 8, 0, 0));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe('2026-05-12');
  });

  it('computes the next midnight from local date parts', () => {
    const now = new Date(2026, 0, 1, 22, 0, 0);
    const next = new Date(now.getTime() + msUntilNextLocalMidnight(now));
    expect([next.getDate(), next.getHours(), next.getMinutes()]).toEqual([2, 0, 0]);
  });

  it.each([
    ['US spring-forward', new Date(2026, 2, 8, 1, 0, 0)],
    ['US fall-back', new Date(2026, 10, 1, 0, 30, 0)],
    ['AU spring-forward', new Date(2026, 9, 4, 1, 0, 0)],
    ['AU fall-back', new Date(2026, 3, 5, 1, 0, 0)],
  ])('lands exactly on local midnight across %s', (_label, now) => {
    const next = new Date(now.getTime() + msUntilNextLocalMidnight(now));
    expect([next.getDate(), next.getHours(), next.getMinutes()]).toEqual([now.getDate() + 1, 0, 0]);
  });
});
