/**
 * 078 (#70): migration 0036 folds legacy Links List and Single Link widgets
 * into Links (app_shortcuts) widgets on databases created before the change.
 */

import path from 'node:path';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { beforeAll, describe, expect, it } from 'vitest';

import { runMigrations } from '../../src/db/migrate.js';
import { getSqliteDb } from '../../src/db/sqlite.js';

const MIGRATIONS_DIR = path.resolve(__dirname, '../../drizzle');
const NOW = '2026-12-01T00:00:00.000Z';

/** single_link configs that must follow the import rules (legacyLinkImport). */
const EDGE_CASES: Record<string, Record<string, unknown>> = {
  'bg-css': { url: 'https://a.local', label: 'A', background: '#123; color:red' },
  'bg-gradient-bang': { url: 'https://a.local', label: 'A', background: 'gradient-x!!' },
  'bg-short-hex': { url: 'https://a.local', label: 'A', background: '#12' },
  'bg-long-hex': { url: 'https://a.local', label: 'A', background: '#abcdef12' },
  'url-javascript': { url: 'javascript:alert(1)', label: 'JS' },
  'url-tab-javascript': { url: 'java\tscript:alert(1)', label: 'JS' },
  'label-long': { url: 'https://long.local', label: 'L'.repeat(150) },
};

interface WidgetRow {
  id: string;
  type: string;
  config_json: string;
  public_visibility: string;
}

interface ShortcutRow {
  id: string;
  widget_instance_id: string;
  group_id: string | null;
  name: string;
  url: string;
  icon_key: string | null;
  ping_enabled: number;
  order_index: number;
}

function widget(id: string): WidgetRow {
  return getSqliteDb()
    .prepare(
      'SELECT id, type, config_json, public_visibility FROM app_widget_instances WHERE id = ?',
    )
    .get(id) as WidgetRow;
}

function shortcuts(widgetId: string): ShortcutRow[] {
  return getSqliteDb()
    .prepare(
      `SELECT id, widget_instance_id, group_id, name, url, icon_key, ping_enabled, order_index
       FROM app_shortcuts WHERE widget_instance_id = ? ORDER BY order_index`,
    )
    .all(widgetId) as ShortcutRow[];
}

describe('migration 0036: links widget consolidation', () => {
  beforeAll(() => {
    const raw = getSqliteDb();
    const migrations = readMigrationFiles({ migrationsFolder: MIGRATIONS_DIR });
    const linksIndex = migrations.findIndex((migration) =>
      migration.sql.some((statement) => statement.includes("WHERE `type` = 'single_link'")),
    );
    if (linksIndex < 1) throw new Error('Could not find migration 0036_links_widget');

    // Build the schema as it was at migration 0035.
    raw.pragma('foreign_keys = OFF');
    for (const migration of migrations.slice(0, linksIndex)) {
      for (const statement of migration.sql) raw.exec(statement);
    }
    raw.pragma('foreign_keys = ON');
    const previous = migrations[linksIndex - 1]!;
    raw.exec(`
      CREATE TABLE __drizzle_migrations (
        id SERIAL PRIMARY KEY,
        hash TEXT NOT NULL,
        created_at NUMERIC
      );
    `);
    raw
      .prepare('INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)')
      .run(previous.hash, previous.folderMillis);

    raw.exec(`
      INSERT INTO dashboards (id, name, created_at, updated_at)
        VALUES ('dash-1', 'Home', '${NOW}', '${NOW}');
      INSERT INTO placeholder_widgets (id, dashboard_id, stable_key, x, y, w, h, created_at, updated_at)
        VALUES ('ph-1', 'dash-1', 'key-1', 0, 0, 4, 3, '${NOW}', '${NOW}');
    `);
    const insertWidget = raw.prepare(
      `INSERT INTO app_widget_instances
        (id, placeholder_id, type, order_index, config_json, public_visibility, created_at, updated_at)
       VALUES (?, 'ph-1', ?, ?, ?, ?, '${NOW}', '${NOW}')`,
    );
    insertWidget.run('list-v', 'links_list', 0, '{"layout":"vertical"}', 'hidden');
    insertWidget.run('list-h', 'links_list', 1, '{"layout":"horizontal"}', 'hidden');
    insertWidget.run(
      'single-full',
      'single_link',
      2,
      JSON.stringify({
        url: 'https://nas.local',
        label: 'NAS',
        iconKey: 'synology',
        subtitle: 'Storage',
        background: 'gradient-ocean',
      }),
      'read-only',
    );
    insertWidget.run(
      'single-empty',
      'single_link',
      3,
      JSON.stringify({ url: '', label: 'Nothing', subtitle: null, background: '#123456' }),
      'hidden',
    );
    insertWidget.run(
      'single-bad-bg',
      'single_link',
      4,
      JSON.stringify({ url: 'https://router.local', label: '', background: 'red; color: blue' }),
      'hidden',
    );
    insertWidget.run('clock-1', 'clock', 5, '{}', 'hidden');
    for (const [index, [id, config]] of Object.entries(EDGE_CASES).entries()) {
      insertWidget.run(id, 'single_link', 10 + index, JSON.stringify(config), 'hidden');
    }

    const insertLink = raw.prepare(
      `INSERT INTO links_list_items (id, widget_instance_id, order_index, title, url, icon_key)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    insertLink.run('link-2', 'list-v', 1, 'Router', 'http://192.168.1.1', null);
    insertLink.run('link-1', 'list-v', 0, 'GitHub', 'https://github.com', 'github');
    insertLink.run('link-3', 'list-h', 0, 'Plex', 'https://plex.local', 'plex');

    expect(raw.pragma('foreign_keys', { simple: true })).toBe(1);
    runMigrations();
  });

  it('turns links_list widgets into Links widgets and reuses link ids as shortcut ids', () => {
    expect(widget('list-v')).toMatchObject({ type: 'app_shortcuts', public_visibility: 'visible' });
    expect(JSON.parse(widget('list-v').config_json)).toEqual({
      preset: 'list',
      columns: 4,
      iconSize: 'md',
      showLabels: true,
      subtitle: null,
      background: null,
    });
    expect(shortcuts('list-v')).toEqual([
      {
        id: 'link-1',
        widget_instance_id: 'list-v',
        group_id: null,
        name: 'GitHub',
        url: 'https://github.com',
        icon_key: 'github',
        ping_enabled: 0,
        order_index: 0,
      },
      {
        id: 'link-2',
        widget_instance_id: 'list-v',
        group_id: null,
        name: 'Router',
        url: 'http://192.168.1.1',
        icon_key: null,
        ping_enabled: 0,
        order_index: 1,
      },
    ]);
  });

  it('maps a horizontal links_list to a compact grid', () => {
    expect(widget('list-h').type).toBe('app_shortcuts');
    expect(JSON.parse(widget('list-h').config_json)).toMatchObject({
      preset: 'grid',
      iconSize: 'sm',
    });
    expect(shortcuts('list-h').map((sc) => [sc.id, sc.name])).toEqual([['link-3', 'Plex']]);
  });

  it('drops the legacy links_list_items table (0038, #104)', () => {
    expect(
      getSqliteDb()
        .prepare("SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'links_list_items'")
        .pluck()
        .get(),
    ).toBe(0);
  });

  it('turns single_link widgets into hero Links widgets with one shortcut', () => {
    expect(widget('single-full')).toMatchObject({
      type: 'app_shortcuts',
      // Non-hidden visibility is preserved.
      public_visibility: 'read-only',
    });
    expect(JSON.parse(widget('single-full').config_json)).toEqual({
      preset: 'hero',
      columns: 4,
      iconSize: 'md',
      showLabels: true,
      subtitle: 'Storage',
      background: 'gradient-ocean',
    });
    expect(shortcuts('single-full')).toEqual([
      {
        id: 'single-full',
        widget_instance_id: 'single-full',
        group_id: null,
        name: 'NAS',
        url: 'https://nas.local',
        icon_key: 'synology',
        ping_enabled: 0,
        order_index: 0,
      },
    ]);
  });

  it('keeps a single_link with an empty URL as a hero without shortcuts', () => {
    expect(widget('single-empty')).toMatchObject({
      type: 'app_shortcuts',
      public_visibility: 'visible',
    });
    expect(JSON.parse(widget('single-empty').config_json)).toMatchObject({
      preset: 'hero',
      subtitle: null,
      background: '#123456',
    });
    expect(shortcuts('single-empty')).toEqual([]);
  });

  it('drops an invalid background and falls back to the URL for an empty label', () => {
    expect(JSON.parse(widget('single-bad-bg').config_json)).toMatchObject({
      preset: 'hero',
      background: null,
    });
    expect(shortcuts('single-bad-bg').map((sc) => [sc.name, sc.url])).toEqual([
      ['https://router.local', 'https://router.local'],
    ]);
  });

  it.each([
    ['bg-css', null],
    ['bg-gradient-bang', null],
    ['bg-short-hex', null],
    ['bg-long-hex', '#abcdef12'],
  ])('applies the schema background rule to %s', (id, background) => {
    expect(widget(id).type).toBe('app_shortcuts');
    expect(JSON.parse(widget(id).config_json)).toMatchObject({ preset: 'hero', background });
    expect(shortcuts(id)).toHaveLength(1);
  });

  it.each(['url-javascript', 'url-tab-javascript'])(
    'creates no shortcut for the unsafe URL in %s',
    (id) => {
      expect(widget(id)).toMatchObject({ type: 'app_shortcuts', public_visibility: 'visible' });
      expect(shortcuts(id)).toEqual([]);
    },
  );

  it('cuts a long label to 100 characters', () => {
    expect(shortcuts('label-long').map((sc) => sc.name)).toEqual(['L'.repeat(100)]);
  });

  it('leaves unrelated widgets untouched', () => {
    expect(widget('clock-1')).toEqual({
      id: 'clock-1',
      type: 'clock',
      config_json: '{}',
      public_visibility: 'hidden',
    });
  });

  it('leaves no legacy link widget types or foreign-key violations', () => {
    const raw = getSqliteDb();
    expect(
      raw
        .prepare(
          "SELECT COUNT(*) FROM app_widget_instances WHERE type IN ('links_list', 'single_link')",
        )
        .pluck()
        .get(),
    ).toBe(0);
    expect(raw.pragma('foreign_keys', { simple: true })).toBe(1);
    expect(raw.pragma('foreign_key_check')).toEqual([]);
  });
});
