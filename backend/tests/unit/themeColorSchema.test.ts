import { describe, expect, it } from 'vitest';
import { DashboardImportSchema, ThemeColorSchema } from '../../src/lib/validation.js';

describe('ThemeColorSchema', () => {
  it('accepts hex values and allow-listed theme tokens', () => {
    for (const value of [
      '#fff',
      '#3B82F6',
      'token:foreground',
      'token:border-strong',
      'token:card',
    ]) {
      expect(ThemeColorSchema.safeParse(value).success).toBe(true);
    }
  });

  it('rejects unknown tokens and arbitrary CSS', () => {
    for (const value of [
      'token:',
      'token:evil',
      'token:card ',
      'red',
      'hsl(var(--card))',
      'url(x)',
      '#12345',
    ]) {
      expect(ThemeColorSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe('DashboardImportSchema placeholder colours', () => {
  const base = {
    version: 3,
    dashboard: {
      name: 'Imported',
      applicability: 'both',
      backgroundType: 'solid',
      backgroundColor: null,
      backgroundDisplayMode: null,
    },
  };
  const placeholder = (extra: Record<string, unknown>) => ({
    stableKey: '11111111-1111-4111-8111-111111111111',
    x: 0,
    y: 0,
    w: 4,
    h: 2,
    borderColor: '#ffffff',
    title: null,
    opacity: 0.5,
    widgets: [],
    ...extra,
  });

  it('accepts theme tokens for border and background', () => {
    const result = DashboardImportSchema.safeParse({
      ...base,
      placeholders: [
        placeholder({ borderColor: 'token:foreground', backgroundColor: 'token:muted' }),
      ],
    });
    expect(result.success).toBe(true);
  });

  it('rejects a free-form background string', () => {
    const result = DashboardImportSchema.safeParse({
      ...base,
      placeholders: [placeholder({ backgroundColor: 'url(http://example.invalid/x.png)' })],
    });
    expect(result.success).toBe(false);
  });
});
