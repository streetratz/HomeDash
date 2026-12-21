import { describe, expect, it } from 'vitest';
import {
  formatBytes,
  formatClock,
  formatClockMs,
  formatRate,
  formatRelativeTime,
  formatUptime,
  formatUptimeSince,
} from './format.js';

describe('formatUptime', () => {
  it.each([
    [0, '0s'],
    [42.9, '42s'],
    [60, '1m'],
    [2 * 3600 + 5 * 60, '2h 5m'],
    [3 * 86400 + 4 * 3600 + 59, '3d 4h'],
    [-5, '0s'],
  ])('%s seconds → %s', (input, expected) => {
    expect(formatUptime(input)).toBe(expected);
  });

  it('formats uptime since a Unix timestamp', () => {
    expect(formatUptimeSince(1_000, 1_000_000 + 3_600_000)).toBe('1h 0m');
  });
});

describe('formatClock', () => {
  it.each([
    [0, '0:00'],
    [7.9, '0:07'],
    [187, '3:07'],
    [3725, '62:05'],
  ])('%s seconds → %s', (input, expected) => {
    expect(formatClock(input)).toBe(expected);
  });

  it('accepts milliseconds', () => {
    expect(formatClockMs(187_400)).toBe('3:07');
  });
});

describe('formatRelativeTime', () => {
  const now = Date.parse('2026-12-21T12:00:00Z');

  it.each([
    [null, 'Never'],
    [undefined, 'Never'],
    ['not a date', 'Never'],
    ['2026-12-21T11:59:30Z', 'just now'],
    ['2026-12-21T11:55:00Z', '5m ago'],
    ['2026-12-21T09:00:00Z', '3h ago'],
    ['2026-12-19T12:00:00Z', '2d ago'],
  ])('%s → %s', (input, expected) => {
    expect(formatRelativeTime(input, now)).toBe(expected);
  });

  it('accepts epoch milliseconds', () => {
    expect(formatRelativeTime(now - 10 * 60_000, now)).toBe('10m ago');
  });

  it('falls back to a date after 30 days', () => {
    const old = Date.parse('2026-10-01T12:00:00Z');
    expect(formatRelativeTime(old, now)).toBe(new Date(old).toLocaleDateString());
  });
});

describe('formatBytes / formatRate', () => {
  it.each([
    [0, '0 B'],
    [-1, '0 B'],
    [Number.NaN, '0 B'],
    [0.5, '0.5 B'],
    [512, '512.0 B'],
    [1536, '1.5 KB'],
    [5 * 1024 ** 3, '5.0 GB'],
    [3 * 1024 ** 5, '3072.0 TB'],
  ])('%s → %s', (input, expected) => {
    expect(formatBytes(input)).toBe(expected);
  });

  it('appends per-second to rates', () => {
    expect(formatRate(0)).toBe('0 B/s');
    expect(formatRate(1024 * 1024 * 12.3)).toBe('12.3 MB/s');
  });
});
