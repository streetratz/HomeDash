/**
 * #20: configure one tile outside layout edit mode.
 *
 * PUT /api/admin/dashboards/:dashboardId/placeholders/:stableKey/config saves
 * styling and widgets in one transaction, never touches geometry, and rejects
 * stale saves with 409.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestApp, extractCookies, extractCsrfToken, csrfHeader, type TestApp } from '../helpers/http.js';
import { createStandardUser } from './dockerFixtures.js';

interface WidgetBody {
  id: string;
  type: string;
  orderIndex: number;
  config: Record<string, unknown>;
  publicVisibility: string;
}
interface PlaceholderBody {
  stableKey: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string | null;
  borderColor: string;
  updatedAt: string;
  widgets: WidgetBody[];
  layouts?: Record<string, { x: number; y: number; w: number; h: number }>;
}
interface DashboardBody {
  placeholders: PlaceholderBody[];
}

const STYLE = {
  borderColor: 'token:primary',
  borderSize: 3,
  showBorder: true,
  title: 'Renamed',
  showTitle: true,
  titleStyle: 'pill',
  childLayout: 'side-by-side',
  opacity: 0.5,
  backgroundStyle: 'solid',
  backgroundColor: null,
} as const;

describe('PUT placeholder config (#20)', () => {
  let testApp: TestApp;
  let cookie: string;
  let csrf: string;
  let dashboardId: string;
  const stableKey = crypto.randomUUID();
  const otherKey = crypto.randomUUID();

  const put = (key: string, body: unknown, c = cookie, token = csrf) =>
    testApp.request
      .put(`/api/admin/dashboards/${dashboardId}/placeholders/${key}/config`)
      .set('Cookie', c)
      .set(csrfHeader(token))
      .set('Content-Type', 'application/json')
      .send(body as object);

  async function current(key = stableKey): Promise<PlaceholderBody> {
    const res = await testApp.request
      .get(`/api/admin/dashboards/${dashboardId}`)
      .set('Cookie', cookie);
    return (res.body as DashboardBody).placeholders.find((p) => p.stableKey === key)!;
  }

  beforeAll(async () => {
    testApp = await createTestApp();
    await testApp.request
      .post('/api/first-run/admin')
      .send({ username: 'admin', displayName: 'Admin', password: 'supersecurepass1' })
      .set('Content-Type', 'application/json');
    const login = await testApp.request
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'supersecurepass1' })
      .set('Content-Type', 'application/json');
    cookie = extractCookies(login.headers);
    csrf = extractCsrfToken(login.body as Record<string, unknown>);

    const created = await testApp.request
      .post('/api/admin/dashboards')
      .set('Cookie', cookie)
      .set(csrfHeader(csrf))
      .set('Content-Type', 'application/json')
      .send({ name: 'Config Test' });
    dashboardId = (created.body as { id: string }).id;

    await testApp.request
      .put(`/api/admin/dashboards/${dashboardId}/layout`)
      .set('Cookie', cookie)
      .set(csrfHeader(csrf))
      .set('Content-Type', 'application/json')
      .send({
        placeholders: [
          {
            stableKey,
            x: 2,
            y: 1,
            w: 5,
            h: 3,
            title: 'Original',
            widgets: [{ type: 'clock', orderIndex: 0 }],
            layouts: { sm: { x: 0, y: 4, w: 4, h: 3 } },
          },
          { stableKey: otherKey, x: 7, y: 1, w: 5, h: 3, widgets: [{ type: 'clock', orderIndex: 0 }] },
        ],
      });
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('saves styling and widget config without touching geometry', async () => {
    const before = await current();
    const widget = before.widgets[0]!;
    const res = await put(stableKey, {
      ...STYLE,
      expectedUpdatedAt: before.updatedAt,
      widgets: [
        {
          id: widget.id,
          type: 'clock',
          orderIndex: 0,
          configJson: JSON.stringify({ showSeconds: true }),
          publicVisibility: 'read-only',
        },
        { type: 'clock', orderIndex: 1 },
      ],
    });
    expect(res.status).toBe(200);

    const after = await current();
    expect({ x: after.x, y: after.y, w: after.w, h: after.h }).toEqual({ x: 2, y: 1, w: 5, h: 3 });
    expect(after.layouts?.['sm']).toEqual({ x: 0, y: 4, w: 4, h: 3 });
    expect(after.title).toBe('Renamed');
    expect(after.borderColor).toBe('token:primary');
    expect(after.updatedAt).not.toBe(before.updatedAt);
    expect(after.widgets).toHaveLength(2);
    expect(after.widgets[0]!.id).toBe(widget.id);
    expect(after.widgets[0]!.publicVisibility).toBe('read-only');
    expect(after.widgets[0]!.config['showSeconds']).toBe(true);
  });

  it('removes widgets omitted from the save', async () => {
    const before = await current();
    const keep = before.widgets[0]!;
    const res = await put(stableKey, {
      ...STYLE,
      expectedUpdatedAt: before.updatedAt,
      widgets: [{ id: keep.id, type: 'clock', orderIndex: 0 }],
    });
    expect(res.status).toBe(200);
    expect((await current()).widgets.map((w) => w.id)).toEqual([keep.id]);
  });

  it('returns 409 for a stale save and changes nothing', async () => {
    const before = await current();
    const stale = { ...STYLE, title: 'Stale', expectedUpdatedAt: '2000-01-01T00:00:00.000Z', widgets: [] };
    const res = await put(stableKey, stale);
    expect(res.status).toBe(409);
    const after = await current();
    expect(after.title).toBe(before.title);
    expect(after.widgets).toHaveLength(before.widgets.length);
  });

  it('rejects a widget id from another tile', async () => {
    const before = await current();
    const foreign = (await current(otherKey)).widgets[0]!;
    const res = await put(stableKey, {
      ...STYLE,
      expectedUpdatedAt: before.updatedAt,
      widgets: [{ id: foreign.id, type: 'clock', orderIndex: 0 }],
    });
    expect(res.status).toBe(400);
    expect((await current(otherKey)).widgets[0]!.id).toBe(foreign.id);
  });

  it('rejects geometry fields', async () => {
    const before = await current();
    const res = await put(stableKey, { ...STYLE, expectedUpdatedAt: before.updatedAt, widgets: [], x: 0 });
    expect(res.status).toBe(422);
  });

  it('returns 404 for an unknown tile', async () => {
    const res = await put(crypto.randomUUID(), { ...STYLE, expectedUpdatedAt: 'x', widgets: [] });
    expect(res.status).toBe(404);
  });

  it('requires CSRF', async () => {
    const before = await current();
    const res = await put(stableKey, { ...STYLE, expectedUpdatedAt: before.updatedAt, widgets: [] }, cookie, 'bad');
    expect(res.status).toBe(403);
  });

  it('rejects anonymous and non-admin callers', async () => {
    const before = await current();
    const body = { ...STYLE, expectedUpdatedAt: before.updatedAt, widgets: [] };
    const anon = await testApp.request
      .put(`/api/admin/dashboards/${dashboardId}/placeholders/${stableKey}/config`)
      .set('Content-Type', 'application/json')
      .send(body);
    expect(anon.status).toBe(401);

    const user = await createStandardUser(testApp, { cookie, csrfToken: csrf }, 'configuser');
    const res = await put(stableKey, body, user.cookie, user.csrfToken);
    expect(res.status).toBe(403);
    expect((await current()).widgets).toHaveLength(before.widgets.length);
  });
});
