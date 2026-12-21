/**
 * Unit tests for useIdleDetection — timer cleanup and state transitions.
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useIdleDetection } from '../useIdleDetection.js';

describe('useIdleDetection', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sets isIdle to true after timeout', () => {
    const { result } = renderHook(() => useIdleDetection(1));

    expect(result.current.isIdle).toBe(false);

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(result.current.isIdle).toBe(true);
  });

  it('resets idle state when enabled flips to false', () => {
    const { result, rerender } = renderHook(
      ({ enabled }) => useIdleDetection(1, undefined, enabled),
      { initialProps: { enabled: true } },
    );

    // Become idle
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.isIdle).toBe(true);

    // Disable — should reset
    rerender({ enabled: false });
    expect(result.current.isIdle).toBe(false);
  });

  it('does not restore stale idle state when re-enabled', () => {
    const { result, rerender } = renderHook(
      ({ enabled }) => useIdleDetection(1, undefined, enabled),
      { initialProps: { enabled: true } },
    );

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.isIdle).toBe(true);

    rerender({ enabled: false });
    rerender({ enabled: true });
    expect(result.current.isIdle).toBe(false);

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.isIdle).toBe(true);
  });

  it('clears timer on unmount (no state update after unmount)', () => {
    const onIdle = vi.fn();
    const { unmount } = renderHook(() => useIdleDetection(1, onIdle));

    unmount();

    act(() => {
      vi.advanceTimersByTime(120_000);
    });

    expect(onIdle).not.toHaveBeenCalled();
  });

  it('calls onIdle callback when idle fires', () => {
    const onIdle = vi.fn();
    renderHook(() => useIdleDetection(1, onIdle));

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(onIdle).toHaveBeenCalledOnce();
  });

  it('does not fire timer when disabled', () => {
    const onIdle = vi.fn();
    renderHook(() => useIdleDetection(1, onIdle, false));

    act(() => {
      vi.advanceTimersByTime(120_000);
    });

    expect(onIdle).not.toHaveBeenCalled();
  });

  it('re-renders only on idle transitions, not on every activity event (#54)', () => {
    let renders = 0;
    const onIdle = vi.fn();
    const { result } = renderHook(() => {
      renders += 1;
      return useIdleDetection(1, onIdle);
    });
    const initialRenders = renders;

    act(() => {
      for (let i = 0; i < 50; i += 1) {
        vi.advanceTimersByTime(1_000);
        window.dispatchEvent(new Event('mousemove'));
      }
    });
    expect(renders).toBe(initialRenders);
    expect(result.current.isIdle).toBe(false);

    // Activity postponed the deadline: idle fires one minute after the last move.
    act(() => {
      vi.advanceTimersByTime(59_999);
    });
    expect(onIdle).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onIdle).toHaveBeenCalledOnce();
    expect(result.current.isIdle).toBe(true);

    // Leaving idle is one more render.
    const idleRenders = renders;
    act(() => {
      window.dispatchEvent(new Event('mousemove'));
      window.dispatchEvent(new Event('mousemove'));
    });
    expect(result.current.isIdle).toBe(false);
    expect(renders).toBe(idleRenders + 1);
  });

  it('resetIdle clears idle state and restarts the countdown', () => {
    const onIdle = vi.fn();
    const { result } = renderHook(() => useIdleDetection(1, onIdle));
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.isIdle).toBe(true);

    act(() => {
      result.current.resetIdle();
    });
    expect(result.current.isIdle).toBe(false);
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(onIdle).toHaveBeenCalledTimes(2);
  });
});
