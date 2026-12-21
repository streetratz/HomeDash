/**
 * Reduced-motion preference.
 *
 * Motion is reduced when the operating system asks for it or when the viewer
 * turns on "Reduce motion" for this device. Either way the `reduce-motion`
 * class is set on <html>, and every motion rule in CSS keys off that class.
 * public/theme-init.js applies the same class before React mounts.
 */
import { useSyncExternalStore } from 'react';

const MOTION_STORAGE_KEY = 'homedash_reduce_motion';

const systemReduce =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

function readStored(): boolean {
  try {
    return localStorage.getItem(MOTION_STORAGE_KEY) === 'reduce';
  } catch {
    return false;
  }
}

let deviceReduce = typeof window !== 'undefined' ? readStored() : false;
const listeners = new Set<() => void>();

function isReduced(): boolean {
  return deviceReduce || (systemReduce?.matches ?? false);
}

function paint(): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('reduce-motion', isReduced());
  }
  listeners.forEach((listener) => listener());
}

systemReduce?.addEventListener('change', paint);

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== MOTION_STORAGE_KEY) return;
    deviceReduce = readStored();
    paint();
  });
  paint();
}

/** Turn this device's "Reduce motion" choice on or off. */
export function setDeviceReduceMotion(reduce: boolean): void {
  deviceReduce = reduce;
  try {
    if (reduce) localStorage.setItem(MOTION_STORAGE_KEY, 'reduce');
    else localStorage.removeItem(MOTION_STORAGE_KEY);
  } catch {
    // ignore Safari private mode errors
  }
  paint();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True when motion should be reduced, from either the OS or this device. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, isReduced, () => false);
}

/** This device's own "Reduce motion" choice and whether the OS already asks for it. */
export function useMotionPreference(): { deviceReduce: boolean; systemReduce: boolean } {
  const device = useSyncExternalStore(subscribe, () => deviceReduce, () => false);
  const system = useSyncExternalStore(subscribe, () => systemReduce?.matches ?? false, () => false);
  return { deviceReduce: device, systemReduce: system };
}
