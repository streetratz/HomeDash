/**
 * #75: Structural contract for every entry in `widgetRegistry`.
 *
 * Backend parity (every registry type accepted by the backend widget type
 * list) is intentionally not checked here: `WIDGET_TYPES` lives in
 * `backend/src/lib/validation.ts`, which depends on zod and backend-only
 * modules that the frontend workspace cannot import.
 */

import { describe, expect, it } from 'vitest';
import { widgetRegistry, type WidgetCategory } from '../registry.js';

// Exhaustive at compile time: adding a WidgetCategory fails typecheck until listed.
const CATEGORIES: Record<WidgetCategory, true> = {
  essentials: true,
  content: true,
  media: true,
  monitoring: true,
};

/** Pickable types that deliberately ship without a settings form (none today). */
const INTENTIONALLY_NO_CONFIG_FORM = new Set<string>([]);

const entries = [...widgetRegistry.entries()];

describe('widgetRegistry contract', () => {
  it('is not empty', () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  it.each(entries)('%s has a well-formed definition', (key, def) => {
    expect(def.type).toBe(key);
    expect(def.displayName.trim()).not.toBe('');
    expect(def.description.trim()).not.toBe('');
    expect(Object.hasOwn(CATEGORIES, def.category)).toBe(true);
    expect(def.icon).toBeDefined();
    expect(def.DisplayComponent).toBeDefined();

    expect(Object.getPrototypeOf(def.defaultConfig)).toBe(Object.prototype);
    expect(JSON.parse(JSON.stringify(def.defaultConfig))).toEqual(def.defaultConfig);

    if (def.minW !== undefined) expect(def.minW).toBeGreaterThanOrEqual(1);
    if (def.minH !== undefined) expect(def.minH).toBeGreaterThanOrEqual(1);

    if (!def.hiddenFromPicker && !INTENTIONALLY_NO_CONFIG_FORM.has(key)) {
      expect(def.ConfigFormComponent, `${key} needs a ConfigFormComponent`).toBeTruthy();
    }
  });

  it('has unique display names', () => {
    const names = entries.map(([, def]) => def.displayName);
    expect(new Set(names).size).toBe(names.length);
  });

  it('lists only registered types as intentionally form-less', () => {
    for (const type of INTENTIONALLY_NO_CONFIG_FORM) expect(widgetRegistry.has(type)).toBe(true);
  });
});
