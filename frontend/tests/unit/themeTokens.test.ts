import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Contrast guard-rail for the theme tokens in src/index.css (#79).
 * Every text pair must reach WCAG AA (4.5:1) and every control border and the
 * focus ring 3:1, in both themes.
 */

const css = fs.readFileSync(path.resolve(__dirname, '../../src/index.css'), 'utf8');

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`${selector} block not found`);
  const body = css.slice(start, css.indexOf('\n  }', start));
  const vars: Record<string, string> = {};
  for (const [, name, value] of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    vars[name!] = value!.trim();
  }
  return vars;
}

const root = block(':root');
const themes = { light: root, dark: { ...root, ...block('.dark') } };

function resolve(vars: Record<string, string>, name: string): string {
  const value = vars[name];
  if (value === undefined) throw new Error(`--${name} is not defined`);
  const ref = /^var\(--([\w-]+)\)$/.exec(value);
  return ref ? resolve(vars, ref[1]!) : value;
}

function luminance(vars: Record<string, string>, name: string): number {
  const match = /^([\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/.exec(resolve(vars, name));
  if (!match) throw new Error(`--${name} is not an opaque HSL triplet`);
  const [h, s, l] = [Number(match[1]), Number(match[2]) / 100, Number(match[3]) / 100];
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4);
}

function contrast(vars: Record<string, string>, fg: string, bg: string): number {
  const [hi, lo] = [luminance(vars, fg), luminance(vars, bg)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const surfaces = ['background', 'card', 'popover'];
const textOnSurface = [
  'foreground',
  'muted-foreground',
  'success-fg',
  'warning-fg',
  'danger-fg',
  'info-fg',
];
const nonTextOnSurface = ['border-strong', 'input', 'ring'];
const textOnFill = [
  ['primary-foreground', 'primary'],
  ['destructive-foreground', 'destructive'],
  ['success-on', 'success'],
  ['warning-on', 'warning'],
  ['danger-on', 'danger'],
  ['info-on', 'info'],
  ['on-media', 'surface-media'],
  ['on-media-muted', 'surface-media'],
];

describe.each(Object.entries(themes))('%s theme tokens', (_theme, vars) => {
  it.each(surfaces.flatMap((bg) => textOnSurface.map((fg) => [fg, bg])))(
    '%s text on %s reaches 4.5:1',
    (fg, bg) => {
      expect(contrast(vars, fg, bg)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(textOnFill)('%s on %s reaches 4.5:1', (fg, bg) => {
    expect(contrast(vars, fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(surfaces.flatMap((bg) => nonTextOnSurface.map((fg) => [fg, bg])))(
    '%s on %s reaches 3:1',
    (fg, bg) => {
      expect(contrast(vars, fg, bg)).toBeGreaterThanOrEqual(3);
    },
  );
});

it('raises surfaces by lightness in dark mode', () => {
  const dark = themes.dark;
  expect(luminance(dark, 'card')).toBeGreaterThan(luminance(dark, 'background'));
  expect(luminance(dark, 'popover')).toBeGreaterThan(luminance(dark, 'card'));
});
