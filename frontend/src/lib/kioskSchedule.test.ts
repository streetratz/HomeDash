import { describe, expect, it } from 'vitest';
import { isAsleepAt, parseClock, parseKioskSchedule } from './kioskSchedule.js';

const at = (h: number, m = 0) => new Date(2026, 11, 22, h, m);
const params = (q: string) => new URLSearchParams(q);

describe('kiosk sleep schedule (#10)', () => {
  it('parses 24-hour clock times and rejects anything else', () => {
    expect(parseClock('06:00')).toBe(360);
    expect(parseClock('7:05')).toBe(425);
    expect(parseClock('23:59')).toBe(1439);
    for (const bad of [null, '', '24:00', '12:60', '6pm', '06:00;']) expect(parseClock(bad)).toBeNull();
  });

  it('defaults to 23:00-06:00 and sleeps across midnight', () => {
    const schedule = parseKioskSchedule(params(''));
    expect(schedule).toEqual({ sleep: 1380, wake: 360 });
    expect(isAsleepAt(at(22, 59), schedule)).toBe(false);
    expect(isAsleepAt(at(23, 0), schedule)).toBe(true);
    expect(isAsleepAt(at(3), schedule)).toBe(true);
    expect(isAsleepAt(at(6, 0), schedule)).toBe(false);
  });

  it('supports a same-day window and falls back per field when invalid', () => {
    const schedule = parseKioskSchedule(params('sleep=13:30&wake=bogus'));
    expect(schedule).toEqual({ sleep: 810, wake: 360 });
    const daytime = parseKioskSchedule(params('sleep=09:00&wake=17:00'));
    expect(isAsleepAt(at(8, 59), daytime)).toBe(false);
    expect(isAsleepAt(at(12), daytime)).toBe(true);
    expect(isAsleepAt(at(17), daytime)).toBe(false);
  });

  it('turns off with sleep=off or equal times', () => {
    expect(parseKioskSchedule(params('sleep=off'))).toBeNull();
    expect(parseKioskSchedule(params('sleep=08:00&wake=08:00'))).toBeNull();
    expect(isAsleepAt(at(3), null)).toBe(false);
  });
});
