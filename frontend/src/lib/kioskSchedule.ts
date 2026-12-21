/**
 * Kiosk sleep schedule (#10).
 *
 * Each display sets its own window in the URL, e.g. `/kiosk?sleep=23:00&wake=06:00`.
 * Missing or invalid times fall back to the defaults; `sleep=off` disables
 * the schedule, as does an equal sleep and wake time.
 */

export interface KioskSchedule {
  /** Minutes after local midnight. */
  sleep: number;
  wake: number;
}

export const DEFAULT_SLEEP = '23:00';
export const DEFAULT_WAKE = '06:00';

/** Parse `HH:MM` (24-hour) into minutes after midnight. */
export function parseClock(value: string | null): number | null {
  const match = value ? /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value.trim()) : null;
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function parseKioskSchedule(params: URLSearchParams): KioskSchedule | null {
  if (params.get('sleep')?.trim().toLowerCase() === 'off') return null;
  const sleep = parseClock(params.get('sleep')) ?? parseClock(DEFAULT_SLEEP)!;
  const wake = parseClock(params.get('wake')) ?? parseClock(DEFAULT_WAKE)!;
  return sleep === wake ? null : { sleep, wake };
}

/** True when `now` (local time) falls inside the sleep window, which may cross midnight. */
export function isAsleepAt(now: Date, schedule: KioskSchedule | null): boolean {
  if (!schedule) return false;
  const minute = now.getHours() * 60 + now.getMinutes();
  const { sleep, wake } = schedule;
  return sleep < wake ? minute >= sleep && minute < wake : minute >= sleep || minute < wake;
}

export function formatClock(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}
