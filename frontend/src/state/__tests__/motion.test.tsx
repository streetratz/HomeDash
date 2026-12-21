/**
 * @vitest-environment jsdom
 *
 * #63: the device "Reduce motion" choice and the OS setting both mark <html>.
 */

import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

type Listener = () => void;

function mockSystem(initial: boolean) {
  const listeners = new Set<Listener>();
  const mq = {
    matches: initial,
    addEventListener: (_: string, l: Listener) => listeners.add(l),
    removeEventListener: (_: string, l: Listener) => listeners.delete(l),
  };
  window.matchMedia = vi.fn(() => mq) as unknown as typeof window.matchMedia;
  return {
    set(value: boolean) {
      mq.matches = value;
      listeners.forEach((l) => l());
    },
  };
}

async function load() {
  vi.resetModules();
  return import('../motion.js');
}

afterEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('reduce-motion');
});

describe('reduce motion', () => {
  it('turns on and off from the device switch and remembers it', async () => {
    mockSystem(false);
    const { setDeviceReduceMotion, useReducedMotion } = await load();
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);

    act(() => setDeviceReduceMotion(true));
    expect(result.current).toBe(true);
    expect(document.documentElement.classList.contains('reduce-motion')).toBe(true);
    expect(localStorage.getItem('homedash_reduce_motion')).toBe('reduce');

    act(() => setDeviceReduceMotion(false));
    expect(result.current).toBe(false);
    expect(document.documentElement.classList.contains('reduce-motion')).toBe(false);
    expect(localStorage.getItem('homedash_reduce_motion')).toBeNull();
  });

  it('follows the OS setting live, even with the device switch off', async () => {
    const system = mockSystem(false);
    const { useMotionPreference, useReducedMotion } = await load();
    const { result } = renderHook(() => ({ reduced: useReducedMotion(), pref: useMotionPreference() }));

    act(() => system.set(true));
    expect(result.current.reduced).toBe(true);
    expect(result.current.pref).toEqual({ deviceReduce: false, systemReduce: true });
    expect(document.documentElement.classList.contains('reduce-motion')).toBe(true);
  });

  it('restores a saved device choice on load', async () => {
    mockSystem(false);
    localStorage.setItem('homedash_reduce_motion', 'reduce');
    await load();
    expect(document.documentElement.classList.contains('reduce-motion')).toBe(true);
  });
});
