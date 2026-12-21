import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  THEME_COLOR_TOKENS,
  parseThemeToken,
  resolveThemeColor,
} from '../../src/lib/themeColor.js';

describe('resolveThemeColor', () => {
  it('passes hex values through unchanged', () => {
    expect(resolveThemeColor('#3b82f6')).toBe('#3b82f6');
    expect(resolveThemeColor('#ffffff')).toBe('#ffffff');
  });

  it('resolves allow-listed tokens to theme variables', () => {
    expect(resolveThemeColor('token:foreground')).toBe('hsl(var(--foreground))');
    expect(resolveThemeColor('token:border-strong')).toBe('hsl(var(--border-strong))');
  });

  it('maps legacy white to the theme foreground only when asked', () => {
    expect(resolveThemeColor('#FFF', { adaptWhite: true })).toBe('hsl(var(--foreground))');
    expect(resolveThemeColor('#ffffff', { adaptWhite: true })).toBe('hsl(var(--foreground))');
    expect(resolveThemeColor('#fafafa', { adaptWhite: true })).toBe('#fafafa');
  });

  it('never lets unknown values reach the style attribute', () => {
    for (const value of [
      'token:evil',
      'red;}',
      'url(x)',
      'hsl(var(--card))',
      '',
      null,
      undefined,
    ]) {
      expect(resolveThemeColor(value)).toBe('hsl(var(--border-strong))');
    }
    expect(resolveThemeColor('token:nope', { fallback: 'card' })).toBe('hsl(var(--card))');
  });

  it('applies alpha with color-mix for hex and tokens', () => {
    expect(resolveThemeColor('#3b82f6', { alpha: 0.2 })).toBe(
      'color-mix(in srgb, #3b82f6 20%, transparent)',
    );
    expect(resolveThemeColor('#fff', { alpha: 0.2 })).toBe(
      'color-mix(in srgb, #fff 20%, transparent)',
    );
    expect(resolveThemeColor('token:primary', { alpha: 0.5 })).toBe(
      'color-mix(in srgb, hsl(var(--primary)) 50%, transparent)',
    );
  });

  it('parses only exact token names', () => {
    expect(parseThemeToken('token:card')).toBe('card');
    expect(parseThemeToken('token:card ')).toBeNull();
    expect(parseThemeToken('#fff')).toBeNull();
  });

  it('matches the backend allow-list and defines every token in both themes', () => {
    const backend = readFileSync(
      resolve(__dirname, '../../../backend/src/lib/validation.ts'),
      'utf8',
    );
    const block = /THEME_COLOR_TOKENS = \[([\s\S]*?)\] as const/.exec(backend)?.[1] ?? '';
    const backendTokens = [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(backendTokens).toEqual([...THEME_COLOR_TOKENS]);

    const css = readFileSync(resolve(__dirname, '../../src/index.css'), 'utf8');
    for (const token of THEME_COLOR_TOKENS) {
      const defs = css.match(new RegExp(`--${token}:`, 'g')) ?? [];
      expect(defs.length, token).toBeGreaterThanOrEqual(2);
    }
  });
});
