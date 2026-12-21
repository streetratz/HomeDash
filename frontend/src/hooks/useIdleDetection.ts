/**
 * useIdleDetection — detects user inactivity across mouse, keyboard, touch,
 * and visibility events.
 *
 * Handles edge cases:
 * - Pauses timer when tab is hidden (visibilitychange)
 * - Resets on focus/blur events
 * - Works with iframe-heavy dashboards (listens on window level)
 */

import { useState, useEffect, useCallback, useRef } from 'react';

const ACTIVITY_EVENTS = [
  'mousemove',
  'mousedown',
  'keydown',
  'touchstart',
  'scroll',
  'wheel',
] as const;

export function useIdleDetection(
  timeoutMinutes: number,
  onIdle?: () => void,
  enabled = true,
): { isIdle: boolean; resetIdle: () => void } {
  const [idleState, setIdleState] = useState({ enabled, isIdle: false });
  if (idleState.enabled !== enabled) {
    setIdleState({ enabled, isIdle: false });
  }
  const isIdle = idleState.enabled === enabled && idleState.isIdle;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivityRef = useRef(0);
  const onIdleRef = useRef(onIdle);
  useEffect(() => { onIdleRef.current = onIdle; });
  const activityRef = useRef<() => void>(() => {});
  const timeoutMs = timeoutMinutes * 60 * 1000;

  // Activity only records a timestamp (#54). React state changes on the
  // idle/active transitions alone, and the single pending timer re-arms
  // itself for the remaining time instead of being recreated on every event.
  useEffect(() => {
    const clear = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
    };
    if (!enabled) {
      clear();
      activityRef.current = () => setIdleState((prev) => (prev.isIdle ? { enabled, isIdle: false } : prev));
      return;
    }

    const check = () => {
      const remaining = timeoutMs - (Date.now() - lastActivityRef.current);
      if (remaining > 0) {
        timerRef.current = setTimeout(check, remaining);
        return;
      }
      timerRef.current = null;
      setIdleState({ enabled, isIdle: true });
      onIdleRef.current?.();
    };

    const markActive = () => {
      lastActivityRef.current = Date.now();
      setIdleState((prev) => (prev.isIdle ? { enabled, isIdle: false } : prev));
      if (!timerRef.current) timerRef.current = setTimeout(check, timeoutMs);
    };
    activityRef.current = markActive;

    lastActivityRef.current = Date.now();
    timerRef.current = setTimeout(check, timeoutMs);

    // Activity listeners on window (catches iframe bubble-up)
    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, markActive, { passive: true });
    }

    // Visibility change: pause when hidden, reset when visible
    const handleVisibility = () => {
      if (document.hidden) {
        // Tab hidden — don't trigger the screensaver while away
        clear();
      } else {
        markActive();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', markActive);

    return () => {
      clear();
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, markActive);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', markActive);
    };
  }, [enabled, timeoutMs]);

  const resetIdle = useCallback(() => activityRef.current(), []);

  return { isIdle, resetIdle };
}
