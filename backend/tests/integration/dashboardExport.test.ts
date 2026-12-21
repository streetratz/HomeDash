/**
 * T007: Integration tests for GET /api/admin/dashboards/:id/export.
 *
 * Covers:
 * - 401 when not authenticated
 * - 404 for non-existent dashboard ID
 * - 200 with correct headers and export shape
 * - Dashboard with zero placeholders
 * - Full nested data (placeholders, Links widget, shortcuts)
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  createTestApp,
  extractCookies,
  extractCsrfToken,
  csrfHeader,
  type TestApp,
} from '../helpers/http.js';
import { eq, inArray } from 'drizzle-orm';
import { getDb } from '../../src/db/drizzle.js';
import {
  appShortcuts,
  appWidgetInstances,
  placeholderBreakpointLayouts,
  placeholderWidgets,
  shortcutGroups,
  widgetConnections,
} from '../../src/db/schema/index.js';

// ── Test helpers ──────────────────────────────────────────────────────────────

async function setupAdmin(testApp: TestApp) {
  await testApp.request
    .post('/api/first-run/admin')
    .send({ username: 'admin', displayName: 'Admin', password: 'supersecurepass1' })
    .set('Content-Type', 'application/json');
}

async function loginAdmin(testApp: TestApp) {
  const res = await testApp.request
    .post('/api/auth/login')
    .send({ username: 'admin', password: 'supersecurepass1' })
    .set('Content-Type', 'application/json');
  return {
    sessionCookie: extractCookies(res.headers),
    csrfToken: extractCsrfToken(res.body as Record<string, unknown>),
  };
}

// ── Dashboard Export ──────────────────────────────────────────────────────────

describe('Dashboard Export', () => {
  let testApp: TestApp;
  let sessionCookie: string;
  let csrfToken: string;

  beforeAll(async () => {
    testApp = await createTestApp();
    await setupAdmin(testApp);
    const auth = await loginAdmin(testApp);
    sessionCookie = auth.sessionCookie;
    csrfToken = auth.csrfToken;
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('returns 401 when not authenticated', async () => {
    const res = await testApp.request.get(
      '/api/admin/dashboards/00000000-0000-0000-0000-000000000000/export',
    );
    expect(res.status).toBe(401);
  });

  it('returns 404 for non-existent dashboard ID', async () => {
    const res = await testApp.request
      .get('/api/admin/dashboards/00000000-0000-0000-0000-000000000099/export')
      .set('Cookie', sessionCookie);
    expect(res.status).toBe(404);
  });

  it('returns 200 with correct Content-Type and Content-Disposition headers', async () => {
    // Create a dashboard
    const createRes = await testApp.request
      .post('/api/admin/dashboards')
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ name: 'Export Test' });
    const dashboardId = (createRes.body as { id: string }).id;

    const res = await testApp.request
      .get(`/api/admin/dashboards/${dashboardId}/export`)
      .set('Cookie', sessionCookie);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.headers['content-disposition']).toBe(
      'attachment; filename="Export_Test-export.json"',
    );
  });

  it('returns export body with the current version and dashboard fields', async () => {
    const createRes = await testApp.request
      .post('/api/admin/dashboards')
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ name: 'My Dash', applicability: 'web' });
    const dashboardId = (createRes.body as { id: string }).id;

    const res = await testApp.request
      .get(`/api/admin/dashboards/${dashboardId}/export`)
      .set('Cookie', sessionCookie);

    const body = res.body as Record<string, unknown>;
    expect(body['version']).toBe(3);
    const dash = body['dashboard'] as Record<string, unknown>;
    expect(dash['name']).toBe('My Dash');
    expect(dash['applicability']).toBe('web');
    expect(dash['backgroundType']).toBe('solid');
    expect(dash).toHaveProperty('backgroundColor');
    expect(dash).toHaveProperty('backgroundDisplayMode');
    expect(dash['layoutMode']).toBe('fit');
    // Should NOT have internal ids or timestamps
    expect(dash).not.toHaveProperty('id');
    expect(dash).not.toHaveProperty('createdAt');
    expect(dash).not.toHaveProperty('updatedAt');
    expect(dash).not.toHaveProperty('backgroundAssetId');
  });

  it('updates the layout mode, exports it and keeps it on duplicate', async () => {
    const createRes = await testApp.request
      .post('/api/admin/dashboards')
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ name: 'Wall Dash' });
    const dashboardId = (createRes.body as { id: string }).id;
    const patch = (layoutMode: string) =>
      testApp.request
        .put(`/api/admin/dashboards/${dashboardId}`)
        .set('Cookie', sessionCookie)
        .set(csrfHeader(csrfToken))
        .set('Content-Type', 'application/json')
        .send({ layoutMode });

    expect((await patch('sideways')).status).toBe(422);
    const updated = await patch('fixed');
    expect(updated.status).toBe(200);
    expect((updated.body as { layoutMode: string }).layoutMode).toBe('fixed');

    const exported = await testApp.request
      .get(`/api/admin/dashboards/${dashboardId}/export`)
      .set('Cookie', sessionCookie);
    expect((exported.body as { dashboard: { layoutMode: string } }).dashboard.layoutMode).toBe('fixed');

    const copy = await testApp.request
      .post(`/api/admin/dashboards/${dashboardId}/duplicate`)
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken));
    expect((copy.body as { layoutMode: string }).layoutMode).toBe('fixed');
  });

  it('returns empty placeholders array for dashboard with no placeholders', async () => {
    const createRes = await testApp.request
      .post('/api/admin/dashboards')
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ name: 'Empty Dash' });
    const dashboardId = (createRes.body as { id: string }).id;

    const res = await testApp.request
      .get(`/api/admin/dashboards/${dashboardId}/export`)
      .set('Cookie', sessionCookie);

    const body = res.body as { placeholders: unknown[] };
    expect(body.placeholders).toEqual([]);
  });

  it('exports full nested data (placeholders, Links widget, shortcuts)', async () => {
    // 1. Create dashboard
    const createRes = await testApp.request
      .post('/api/admin/dashboards')
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ name: 'Full Export' });
    const dashboardId = (createRes.body as { id: string }).id;

    // 2. Create placeholder
    const phRes = await testApp.request
      .post(`/api/admin/dashboards/${dashboardId}/placeholders`)
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ x: 0, y: 0, w: 6, h: 4 });
    expect(phRes.status).toBe(201);
    const ph = phRes.body as { id: string; stableKey: string };

    // 3. Create a Links (app_shortcuts) widget
    const wRes = await testApp.request
      .post(`/api/admin/placeholders/${ph.id}/widgets`)
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ type: 'app_shortcuts', orderIndex: 0, configJson: '{"preset":"list"}' });
    expect(wRes.status).toBe(201);
    const widget = wRes.body as { id: string; configJson: string };

    // 4. Create a shortcut
    const linkRes = await testApp.request
      .post(`/api/admin/app-shortcuts/${widget.id}/shortcuts`)
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ name: 'GitHub', url: 'https://github.com', iconKey: 'github' });
    expect(linkRes.status).toBe(201);

    // 5. Export and verify
    const res = await testApp.request
      .get(`/api/admin/dashboards/${dashboardId}/export`)
      .set('Cookie', sessionCookie);

    expect(res.status).toBe(200);
    const body = res.body as {
      version: number;
      dashboard: { name: string };
      placeholders: Array<{
        stableKey: string;
        x: number;
        y: number;
        w: number;
        h: number;
        borderColor: string;
        title: string | null;
        opacity: number;
        widgets: Array<{
          type: string;
          orderIndex: number;
          configJson: string;
          links?: unknown[];
          shortcuts?: Array<{
            name: string;
            url: string;
            iconKey: string | null;
            pingEnabled: boolean;
            orderIndex: number;
            groupIndex: number | null;
          }>;
        }>;
        links?: Array<{
          title: string;
          url: string;
          iconKey: string | null;
          iconOverrideKey: string | null;
          orderIndex: number;
        }>;
      }>;
    };

    expect(body.version).toBe(3);
    expect(body.dashboard.name).toBe('Full Export');
    expect(JSON.stringify(body)).not.toContain('publicVisibility');
    expect(JSON.stringify(body)).not.toContain('publicSourceUserId');

    // Placeholders
    expect(body.placeholders).toHaveLength(1);
    const expPh = body.placeholders[0]!;
    expect(expPh.stableKey).toBe(ph.stableKey);
    expect(expPh.x).toBe(0);
    expect(expPh.y).toBe(0);
    expect(expPh.w).toBe(6);
    expect(expPh.h).toBe(4);
    expect(expPh).not.toHaveProperty('id');
    expect(expPh).not.toHaveProperty('dashboardId');
    expect(expPh).not.toHaveProperty('createdAt');

    // Widgets
    expect(expPh.widgets).toHaveLength(1);
    const expW = expPh.widgets[0]!;
    expect(expW.type).toBe('app_shortcuts');
    expect(expW.orderIndex).toBe(0);
    expect(expW.configJson).toBe(widget.configJson);
    expect(JSON.parse(expW.configJson)).toMatchObject({ preset: 'list' });
    expect(expW).not.toHaveProperty('id');
    expect(expW).not.toHaveProperty('placeholderId');

    // Links are exported as per-widget shortcuts; no legacy link arrays remain.
    expect(expW).not.toHaveProperty('links');
    expect(expPh).not.toHaveProperty('links');
    expect(expW.shortcuts).toEqual([
      {
        name: 'GitHub',
        url: 'https://github.com',
        iconKey: 'github',
        iconAssetId: null,
        iconOverrideAssetId: null,
        pingEnabled: false,
        orderIndex: 0,
        groupIndex: null,
      },
    ]);
  });

  it('duplicates widgets as hidden without exporting the source principal', async () => {
    const createRes = await testApp.request
      .post('/api/admin/dashboards')
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ name: 'Visibility Duplicate Source' });
    const dashboardId = (createRes.body as { id: string }).id;

    const phRes = await testApp.request
      .post(`/api/admin/dashboards/${dashboardId}/placeholders`)
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ x: 0, y: 0, w: 4, h: 3 });
    const placeholderId = (phRes.body as { id: string }).id;

    const widgetRes = await testApp.request
      .post(`/api/admin/placeholders/${placeholderId}/widgets`)
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ type: 'clock', publicVisibility: 'visible' });
    expect(widgetRes.status).toBe(201);

    const duplicateRes = await testApp.request
      .post(`/api/admin/dashboards/${dashboardId}/duplicate`)
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken));
    expect(duplicateRes.status).toBe(201);
    const duplicateId = (duplicateRes.body as { id: string }).id;

    const detailRes = await testApp.request
      .get(`/api/admin/dashboards/${duplicateId}`)
      .set('Cookie', sessionCookie);
    const detail = detailRes.body as {
      placeholders: Array<{
        widgets: Array<{ publicVisibility: string; publicSourceUserId?: string }>;
      }>;
    };
    expect(detail.placeholders[0]!.widgets[0]!.publicVisibility).toBe('hidden');
    expect(detail.placeholders[0]!.widgets[0]).not.toHaveProperty('publicSourceUserId');
  });

  it('duplicates App Shortcuts groups, shortcuts, breakpoint layouts and connections (#44)', async () => {
    const createRes = await testApp.request
      .post('/api/admin/dashboards')
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ name: 'Shortcut Duplicate Source' });
    const dashboardId = (createRes.body as { id: string }).id;
    const phRes = await testApp.request
      .post(`/api/admin/dashboards/${dashboardId}/placeholders`)
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ x: 0, y: 0, w: 4, h: 3 });
    const placeholderId = (phRes.body as { id: string }).id;
    const widgetRes = await testApp.request
      .post(`/api/admin/placeholders/${placeholderId}/widgets`)
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ type: 'app_shortcuts' });
    expect(widgetRes.status).toBe(201);
    const widgetId = (widgetRes.body as { id: string }).id;

    const db = getDb();
    const now = new Date().toISOString();
    db.insert(placeholderBreakpointLayouts)
      .values({ id: 'bp-src', placeholderId, breakpoint: 'sm', x: 1, y: 2, w: 3, h: 4, createdAt: now, updatedAt: now })
      .run();
    db.insert(shortcutGroups)
      .values([
        { id: 'grp-b', widgetInstanceId: widgetId, name: 'Media', orderIndex: 1, createdAt: now, updatedAt: now },
        { id: 'grp-a', widgetInstanceId: widgetId, name: 'Infra', orderIndex: 0, createdAt: now, updatedAt: now },
      ])
      .run();
    db.insert(appShortcuts)
      .values([
        { id: 'sc-1', widgetInstanceId: widgetId, groupId: 'grp-a', name: 'Router', url: 'http://router.lan', orderIndex: 0, createdAt: now, updatedAt: now },
        { id: 'sc-2', widgetInstanceId: widgetId, groupId: 'grp-b', name: 'Plex', url: 'http://plex.lan', orderIndex: 1, createdAt: now, updatedAt: now },
        { id: 'sc-3', widgetInstanceId: widgetId, groupId: null, name: 'NAS', url: 'http://nas.lan', orderIndex: 2, createdAt: now, updatedAt: now },
      ])
      .run();
    db.insert(widgetConnections)
      .values({ widgetInstanceId: widgetId, connectionType: 'docker', connectionId: 'conn-1', sortOrder: 0 })
      .run();

    const duplicateRes = await testApp.request
      .post(`/api/admin/dashboards/${dashboardId}/duplicate`)
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken));
    expect(duplicateRes.status).toBe(201);
    const duplicateId = (duplicateRes.body as { id: string }).id;

    const copyPhs = db.select().from(placeholderWidgets).where(eq(placeholderWidgets.dashboardId, duplicateId)).all();
    expect(copyPhs).toHaveLength(1);
    const copyPhId = copyPhs[0]!.id;
    expect(copyPhId).not.toBe(placeholderId);
    const layouts = db
      .select()
      .from(placeholderBreakpointLayouts)
      .where(eq(placeholderBreakpointLayouts.placeholderId, copyPhId))
      .all();
    expect(layouts.map(({ breakpoint, x, y, w, h }) => ({ breakpoint, x, y, w, h }))).toEqual([
      { breakpoint: 'sm', x: 1, y: 2, w: 3, h: 4 },
    ]);

    const copyWidget = db.select().from(appWidgetInstances).where(eq(appWidgetInstances.placeholderId, copyPhId)).get()!;
    expect(copyWidget.publicVisibility).toBe('hidden');
    const groups = db.select().from(shortcutGroups).where(eq(shortcutGroups.widgetInstanceId, copyWidget.id)).all();
    expect(groups.map((g) => [g.name, g.orderIndex]).sort()).toEqual([['Infra', 0], ['Media', 1]]);
    expect(groups.some((g) => g.id === 'grp-a' || g.id === 'grp-b')).toBe(false);
    const groupName = new Map(groups.map((g) => [g.id, g.name]));
    const shortcuts = db
      .select()
      .from(appShortcuts)
      .where(inArray(appShortcuts.widgetInstanceId, [copyWidget.id]))
      .all()
      .sort((a, b) => a.orderIndex - b.orderIndex);
    expect(shortcuts.map((s) => [s.name, s.orderIndex, s.groupId ? groupName.get(s.groupId) : null])).toEqual([
      ['Router', 0, 'Infra'],
      ['Plex', 1, 'Media'],
      ['NAS', 2, null],
    ]);
    const connections = db
      .select()
      .from(widgetConnections)
      .where(eq(widgetConnections.widgetInstanceId, copyWidget.id))
      .all();
    expect(connections.map((c) => c.connectionId)).toEqual(['conn-1']);

    // Source rows are untouched.
    expect(db.select().from(appShortcuts).where(eq(appShortcuts.widgetInstanceId, widgetId)).all()).toHaveLength(3);
  });

  it('sanitizes special characters in filename', async () => {
    const createRes = await testApp.request
      .post('/api/admin/dashboards')
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .set('Content-Type', 'application/json')
      .send({ name: 'My Dashboard (v2)' });
    const dashboardId = (createRes.body as { id: string }).id;

    const res = await testApp.request
      .get(`/api/admin/dashboards/${dashboardId}/export`)
      .set('Cookie', sessionCookie);

    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toBe(
      'attachment; filename="My_Dashboard__v2_-export.json"',
    );
  });
});
