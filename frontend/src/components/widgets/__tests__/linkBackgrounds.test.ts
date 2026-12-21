import { describe, expect, it } from 'vitest';
import { GRADIENT_PRESETS, linkForeground, linkForegroundContrast } from '../linkBackgrounds.js';

describe('linkForeground', () => {
  const samples = [
    ...Object.keys(GRADIENT_PRESETS),
    '#ffffff',
    '#fff',
    '#facc15',
    '#1e3a8a',
    '#000000',
  ];

  it.each(samples)('%s keeps hero text at WCAG AA (4.5:1) or better', (bg) => {
    const contrast = linkForegroundContrast(bg);
    const tone = linkForeground(bg);
    expect(contrast).not.toBeNull();
    expect(tone).not.toBeNull();
    expect(contrast![tone!]).toBeGreaterThanOrEqual(4.5);
  });

  it('picks dark text on white and light text on navy', () => {
    expect(linkForeground('#ffffff')).toBe('dark');
    expect(linkForeground('#1e3a8a')).toBe('light');
  });

  it('returns null when the card default applies', () => {
    expect(linkForeground(null)).toBeNull();
    expect(linkForeground('url(x)')).toBeNull();
    expect(linkForeground('gradient-unknown')).toBeNull();
  });
});
