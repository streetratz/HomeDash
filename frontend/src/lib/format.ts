/**
 * Shared display formatters (#73). Keep widget and settings copy consistent
 * by formatting durations, timestamps and sizes in one place.
 */

/** Uptime/age as its two most significant units: `3d 4h`, `2h 5m`, `7m`, `42s`. */
export function formatUptime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${seconds}s`;
}

/** Uptime since a Unix timestamp in seconds (e.g. a container's `created`). */
export function formatUptimeSince(epochSeconds: number, now: number = Date.now()): string {
  return formatUptime(now / 1000 - epochSeconds);
}

/** Media-style clock from seconds: `3:07`. */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** Media-style clock from milliseconds: `3:07`. */
export function formatClockMs(ms: number): string {
  return formatClock(ms / 1000);
}

/**
 * Past timestamp relative to `now`: `just now`, `5m ago`, `3h ago`, `2d ago`,
 * then a locale date after 30 days. Missing values render as `Never`.
 */
export function formatRelativeTime(
  value: string | number | Date | null | undefined,
  now: number = Date.now(),
): string {
  if (value === null || value === undefined) return 'Never';
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return 'Never';
  const mins = Math.floor((now - time) / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(time).toLocaleDateString();
}

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

/** Binary byte size with one decimal: `0 B`, `1.5 KB`, `2.0 GB`. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const i = Math.min(
    Math.max(Math.floor(Math.log(bytes) / Math.log(1024)), 0),
    BYTE_UNITS.length - 1,
  );
  return `${(bytes / 1024 ** i).toFixed(1)} ${BYTE_UNITS[i]}`;
}

/** Transfer rate: `0 B/s`, `12.3 MB/s`. */
export function formatRate(bytesPerSecond: number): string {
  return `${formatBytes(bytesPerSecond)}/s`;
}
