import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Settings text must use theme tokens with tested contrast (#82): no raw
 * palette status colours and no opacity-dimmed text.
 */

const dir = path.resolve(__dirname, '../../src/components/settings');
const files = fs
  .readdirSync(dir)
  .filter((name) => /\.tsx?$/.test(name))
  .map((name) => [name, fs.readFileSync(path.join(dir, name), 'utf8')] as const);

const rawStatus = /\b(?:text|bg|border)-(?:green|red|yellow|amber|orange)-\d{2,3}\b/g;
const dimmedText = /\btext-(?:muted-foreground|foreground)\/\d+\b/g;

describe('Settings colour usage', () => {
  it.each(files)('%s uses status tokens instead of raw palette colours', (_name, source) => {
    expect(source.match(rawStatus) ?? []).toEqual([]);
  });

  it.each(files)('%s has no opacity-dimmed text', (_name, source) => {
    // Decorative, aria-hidden glyphs may be dimmed; readable text may not.
    const readable = source.split('\n').filter((line) => !line.includes('aria-hidden'));
    expect(readable.flatMap((line) => line.match(dimmedText) ?? [])).toEqual([]);
  });
});
