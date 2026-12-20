/**
 * #34: Returns today's local date key (YYYY-MM-DD) and updates it at local
 * midnight and whenever the page returns to the foreground, so long-running
 * displays roll their date ranges over without a reload.
 */

import { useEffect, useState } from 'react';
import { toLocalDateKey } from '../lib/calendarDates.js';

/** Milliseconds until the next local midnight; DST-safe because it uses local date parts. */
export function msUntilNextLocalMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(0, next.getTime() - now.getTime());
}

export function useLocalDay(): string {
  const [day, setDay] = useState(() => toLocalDateKey(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const sync = () => {
      const now = new Date();
      setDay(toLocalDateKey(now));
      if (timer !== undefined) clearTimeout(timer);
      // Small buffer so the callback lands after midnight, not a tick before.
      timer = setTimeout(sync, msUntilNextLocalMidnight(now) + 1000);
    };
    const onVisible = () => {
      if (document.visibilityState !== 'hidden') sync();
    };

    sync();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      if (timer !== undefined) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, []);

  return day;
}
