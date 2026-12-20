/**
 * 069 (#38): A newly added widget saves its registry default config, so every
 * frontend default must pass the backend schema. The defaults are read from the
 * frontend registry source so the two can never drift apart.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { WIDGET_TYPES, normaliseWidgetConfig } from '../../src/lib/validation.js';

function registryDefaults(): Map<string, unknown> {
  const source = fs.readFileSync(
    path.resolve(__dirname, '../../../frontend/src/components/widgets/registry.tsx'),
    'utf8',
  );
  const defaults = new Map<string, unknown>();
  const entry = /type: '([a-z_]+)'[\s\S]*?defaultConfig: \{/g;
  let match: RegExpExecArray | null;
  while ((match = entry.exec(source))) {
    const start = entry.lastIndex - 1;
    let depth = 0;
    let end = start;
    for (; end < source.length; end++) {
      if (source[end] === '{') depth++;
      if (source[end] === '}' && --depth === 0) break;
    }
    // The literals are plain data, so a few rewrites turn them into JSON.
    const json = source
      .slice(start, end + 1)
      .replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":')
      .replace(/'([^']*)'/g, '"$1"')
      .replace(/,(\s*[}\]])/g, '$1');
    defaults.set(match[1]!, JSON.parse(json) as unknown);
  }
  return defaults;
}

describe('frontend registry defaults', () => {
  const defaults = registryDefaults();

  it('covers every backend widget type', () => {
    expect([...defaults.keys()].sort()).toEqual([...WIDGET_TYPES].sort());
  });

  it.each([...WIDGET_TYPES])('accepts the %s default config', (type) => {
    expect(() => normaliseWidgetConfig(type, JSON.stringify(defaults.get(type)))).not.toThrow();
  });

  it('normalises legacy values that older dashboards may have stored', () => {
    const calendar = JSON.parse(
      normaliseWidgetConfig('calendar', JSON.stringify({ viewMode: 'agenda' })),
    ) as { viewMode: string };
    expect(calendar.viewMode).toBe('expanded');
    const photo = JSON.parse(
      normaliseWidgetConfig('photo_frame', JSON.stringify({ sourceId: '' })),
    ) as Record<string, unknown>;
    expect(photo).not.toHaveProperty('sourceId');
  });
});
