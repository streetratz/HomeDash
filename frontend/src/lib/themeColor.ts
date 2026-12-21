/**
 * Placeholder colours are stored either as hex or as `token:<name>`, where the
 * token follows the active theme. Keep the list in sync with
 * backend/src/lib/validation.ts (THEME_COLOR_TOKENS).
 */
export const THEME_COLOR_TOKENS = [
  'foreground',
  'muted-foreground',
  'border',
  'border-strong',
  'primary',
  'card',
  'muted',
  'success',
  'warning',
  'danger',
  'info',
] as const;

export type ThemeColorToken = (typeof THEME_COLOR_TOKENS)[number];

const TOKEN_PREFIX = 'token:';
const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const LEGACY_WHITE = new Set(['#fff', '#ffffff']);

export function themeToken(name: ThemeColorToken): string {
  return `${TOKEN_PREFIX}${name}`;
}

export function parseThemeToken(value: string): ThemeColorToken | null {
  if (!value.startsWith(TOKEN_PREFIX)) return null;
  const name = value.slice(TOKEN_PREFIX.length);
  return (THEME_COLOR_TOKENS as readonly string[]).includes(name)
    ? (name as ThemeColorToken)
    : null;
}

/**
 * Resolve a stored colour to CSS. Legacy pure white borders render as the
 * theme foreground: identical in dark mode, visible in light mode. Unknown
 * values fall back to `fallback` rather than reaching the style attribute.
 */
export function resolveThemeColor(
  value: string | null | undefined,
  options: { alpha?: number; fallback?: ThemeColorToken; adaptWhite?: boolean } = {},
): string {
  const { alpha, fallback = 'border-strong', adaptWhite = false } = options;
  const raw = value?.trim() ?? '';
  let token = parseThemeToken(raw);
  if (!token && adaptWhite && LEGACY_WHITE.has(raw.toLowerCase())) token = 'foreground';
  if (!token && !HEX_RE.test(raw)) token = fallback;

  const base = token ? `hsl(var(--${token}))` : raw;
  if (alpha === undefined || alpha >= 1) return base;
  const pct = Math.round(Math.max(0, alpha) * 100);
  return `color-mix(in srgb, ${base} ${pct}%, transparent)`;
}
