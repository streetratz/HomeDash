/**
 * 081 (#104): backups made before the links table was dropped can still hold
 * `links_list` / `single_link` widgets and `linksListItems`. Restore converts
 * them to Links widgets, matching migration 0036.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { asc } from 'drizzle-orm';
import {
  createTestApp,
  extractCookies,
  extractCsrfToken,
  csrfHeader,
  type TestApp,
} from '../helpers/http.js';
import { getDb } from '../../src/db/drizzle.js';
import { appShortcuts, appWidgetInstances } from '../../src/db/schema/index.js';
import { seedDockerWidget } from './dockerFixtures.js';

describe('restore of a backup with legacy link widgets', () => {
  let testApp: TestApp;
  let cookie: string;
  let csrf: string;

  beforeAll(async () => {
    testApp = await createTestApp();
    await testApp.request
      .post('/api/first-run/admin')
      .send({ username: 'admin', displayName: 'Admin', password: 'supersecurepass1' })
      .set('Content-Type', 'application/json');
    const loginRes = await testApp.request
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'supersecurepass1' })
      .set('Content-Type', 'application/json');
    cookie = extractCookies(loginRes.headers);
    csrf = extractCsrfToken(loginRes.body as Record<string, unknown>);
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('converts links_list and single_link widgets into Links shortcuts', async () => {
    const { widgetInstanceId } = seedDockerWidget({});
    const backupRes = await testApp.request.get('/api/admin/backup').set('Cookie', cookie);
    expect(backupRes.status).toBe(200);
    const backup = backupRes.body as Record<string, unknown>;
    const data = backup['data'] as Record<string, Record<string, unknown>[]>;
    expect(data).not.toHaveProperty('linksListItems');

    const placeholderId = data['appWidgetInstances']!.find(
      (row) => row['id'] === widgetInstanceId,
    )!['placeholderId'];
    const now = new Date().toISOString();
    const legacyWidget = (id: string, type: string, configJson: string) => ({
      id,
      placeholderId,
      type,
      orderIndex: 5,
      configJson,
      publicVisibility: 'hidden',
      publicSourceUserId: null,
      createdAt: now,
      updatedAt: now,
    });
    data['appWidgetInstances']!.push(
      legacyWidget('legacy-list', 'links_list', '{"layout":"horizontal"}'),
      legacyWidget('legacy-single', 'single_link', '{"url":"https://nas.local","label":"NAS"}'),
    );
    const legacyLink = (id: string, orderIndex: number, title: string, url: string) => ({
      id,
      widgetInstanceId: 'legacy-list',
      orderIndex,
      title,
      url,
      iconKey: null,
      iconOverrideKey: null,
    });
    data['linksListItems'] = [
      legacyLink('legacy-link-2', 1, 'Router', 'http://192.168.1.1'),
      legacyLink('legacy-link-1', 0, 'GitHub', 'https://github.com'),
    ];

    const restoreRes = await testApp.request
      .post('/api/admin/backup/restore')
      .set('Cookie', cookie)
      .set('Content-Type', 'application/json')
      .set(csrfHeader(csrf))
      .send({ backup, confirmationWord: 'RESTORE' });
    expect(restoreRes.status).toBe(200);

    const db = getDb();
    const widgets = db
      .select()
      .from(appWidgetInstances)
      .all()
      .filter((row) => row.id.startsWith('legacy-'))
      .sort((a, b) => a.id.localeCompare(b.id));
    expect(widgets.map((w) => [w.id, w.type, w.publicVisibility])).toEqual([
      ['legacy-list', 'app_shortcuts', 'visible'],
      ['legacy-single', 'app_shortcuts', 'visible'],
    ]);
    expect(JSON.parse(widgets[0]!.configJson)).toMatchObject({ preset: 'grid' });
    expect(JSON.parse(widgets[1]!.configJson)).toMatchObject({ preset: 'hero' });

    const shortcuts = db
      .select({
        id: appShortcuts.id,
        widgetInstanceId: appShortcuts.widgetInstanceId,
        name: appShortcuts.name,
        url: appShortcuts.url,
        orderIndex: appShortcuts.orderIndex,
      })
      .from(appShortcuts)
      .orderBy(asc(appShortcuts.widgetInstanceId), asc(appShortcuts.orderIndex))
      .all()
      .filter((row) => row.widgetInstanceId.startsWith('legacy-'));
    expect(shortcuts).toEqual([
      {
        id: 'legacy-link-1',
        widgetInstanceId: 'legacy-list',
        name: 'GitHub',
        url: 'https://github.com',
        orderIndex: 0,
      },
      {
        id: 'legacy-link-2',
        widgetInstanceId: 'legacy-list',
        name: 'Router',
        url: 'http://192.168.1.1',
        orderIndex: 1,
      },
      {
        id: 'legacy-single',
        widgetInstanceId: 'legacy-single',
        name: 'NAS',
        url: 'https://nas.local',
        orderIndex: 0,
      },
    ]);
  });
});
