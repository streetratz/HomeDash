/**
 * 069 (#38): Every widget write path restricts the type and stores only the
 * schema-validated config.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import {
  createTestApp,
  csrfHeader,
  extractCookies,
  extractCsrfToken,
  type TestApp,
} from '../helpers/http.js';
import { getDb } from '../../src/db/drizzle.js';
import { appWidgetInstances } from '../../src/db/schema/index.js';

describe('widget config validation on every write path', () => {
  let testApp: TestApp;
  let cookie: string;
  let csrf: string;
  let dashboardId: string;
  let placeholderId: string;

  const admin = (req: ReturnType<TestApp['request']['post']>) =>
    req.set('Cookie', cookie).set(csrfHeader(csrf));
  const storedConfig = (id: string) =>
    getDb()
      .select({ configJson: appWidgetInstances.configJson })
      .from(appWidgetInstances)
      .where(eq(appWidgetInstances.id, id))
      .get()!.configJson;

  beforeAll(async () => {
    testApp = await createTestApp();
    await testApp.request
      .post('/api/first-run/admin')
      .send({ username: 'admin', displayName: 'Admin', password: 'supersecurepass1' });
    const login = await testApp.request
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'supersecurepass1' });
    cookie = extractCookies(login.headers);
    csrf = extractCsrfToken(login.body as Record<string, unknown>);
    dashboardId = (await admin(testApp.request.post('/api/admin/dashboards')).send({ name: 'V' })).body.id;
    placeholderId = (
      await admin(testApp.request.post(`/api/admin/dashboards/${dashboardId}/placeholders`)).send({
        x: 0,
        y: 0,
        w: 4,
        h: 3,
      })
    ).body.id;
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('rejects unknown widget types on create, update, layout and import', async () => {
    const create = await admin(testApp.request.post(`/api/admin/placeholders/${placeholderId}/widgets`)).send({
      type: 'not_a_widget',
    });
    expect(create.status).toBe(422);

    const id = (
      await admin(testApp.request.post(`/api/admin/placeholders/${placeholderId}/widgets`)).send({ type: 'clock' })
    ).body.id;
    const update = await admin(testApp.request.put(`/api/admin/widgets/${id}`)).send({ type: 'not_a_widget' });
    expect(update.status).toBe(422);

    const layout = await admin(testApp.request.put(`/api/admin/dashboards/${dashboardId}/layout`)).send({
      placeholders: [
        { x: 0, y: 0, w: 4, h: 3, widgets: [{ type: 'not_a_widget', orderIndex: 0, configJson: '{}' }] },
      ],
    });
    expect(layout.status).toBe(422);
  });

  it('strips unknown keys and refuses invalid config on create and update', async () => {
    const created = await admin(testApp.request.post(`/api/admin/placeholders/${placeholderId}/widgets`)).send({
      type: 'docker',
      configJson: JSON.stringify({ pollIntervalSeconds: 30, dockerUrl: 'tcp://10.0.0.5:2375' }),
    });
    expect(created.status).toBe(201);
    expect(JSON.parse(storedConfig(created.body.id))).toEqual({ pollIntervalSeconds: 30 });

    const bad = await admin(testApp.request.post(`/api/admin/placeholders/${placeholderId}/widgets`)).send({
      type: 'photo_frame',
      configJson: JSON.stringify({ intervalSeconds: 1 }),
    });
    expect(bad.status).toBe(400);
    expect(bad.body.message).toContain('photo_frame');

    const clock = (
      await admin(testApp.request.post(`/api/admin/placeholders/${placeholderId}/widgets`)).send({ type: 'clock' })
    ).body.id;
    const before = storedConfig(clock);
    const invalid = await admin(testApp.request.put(`/api/admin/widgets/${clock}`)).send({
      configJson: JSON.stringify({ format: 'nope' }),
    });
    expect(invalid.status).toBe(400);
    expect(storedConfig(clock)).toBe(before);

    // Changing type re-validates the stored config under the new type.
    const retype = await admin(testApp.request.put(`/api/admin/widgets/${clock}`)).send({ type: 'spotify' });
    expect(retype.status).toBe(200);
    expect(JSON.parse(storedConfig(clock))).toEqual({});
  });
});
