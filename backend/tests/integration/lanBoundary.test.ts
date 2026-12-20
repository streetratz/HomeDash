/**
 * 069 (#37): Logged-out reads are limited to data saved on the selected public
 * dashboard or the enabled screensaver; everything else requires sign-in.
 */

import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import {
  createTestApp,
  csrfHeader,
  extractCookies,
  extractCsrfToken,
  type TestApp,
} from '../helpers/http.js';
import { createStandardUser } from './dockerFixtures.js';
import { getDb } from '../../src/db/drizzle.js';
import {
  appShellSettings,
  calendarEvents,
  calendarSources,
  photoSources,
} from '../../src/db/schema/index.js';
import type * as WeatherProxy from '../../src/services/weatherProxyService.js';

vi.mock('../../src/services/weatherProxyService.js', async (importOriginal) => ({
  ...(await importOriginal<typeof WeatherProxy>()),
  fetchWeather: vi.fn((req: { latitude: number; longitude: number }) =>
    Promise.resolve({ current: { temperature: 21, latitude: req.latitude, longitude: req.longitude } }),
  ),
}));

const FROM = '2026-08-01T00:00:00.000Z';
const TO = '2026-08-31T23:59:59.000Z';

describe('LAN boundary: scoped public reads', () => {
  let testApp: TestApp;
  let cookie: string;
  let csrf: string;
  let publicPlaceholder: string;
  let privatePlaceholder: string;
  let sourceId: string;
  let otherSourceId: string;
  let photoSourceId: string;

  async function dashboardWithPlaceholder(name: string): Promise<{ dashboardId: string; placeholderId: string }> {
    const dashboard = await testApp.request
      .post('/api/admin/dashboards')
      .set('Cookie', cookie)
      .set(csrfHeader(csrf))
      .send({ name });
    const dashboardId = (dashboard.body as { id: string }).id;
    const placeholder = await testApp.request
      .post(`/api/admin/dashboards/${dashboardId}/placeholders`)
      .set('Cookie', cookie)
      .set(csrfHeader(csrf))
      .send({ x: 0, y: 0, w: 4, h: 3 });
    return { dashboardId, placeholderId: (placeholder.body as { id: string }).id };
  }

  async function widget(placeholderId: string, type: string, config: Record<string, unknown>) {
    const res = await testApp.request
      .post(`/api/admin/placeholders/${placeholderId}/widgets`)
      .set('Cookie', cookie)
      .set(csrfHeader(csrf))
      .send({ type, configJson: JSON.stringify(config) });
    expect(res.status).toBe(201);
    return (res.body as { id: string }).id;
  }

  function seedEvent(source: string, title: string, isPrivate: boolean) {
    const now = new Date().toISOString();
    getDb()
      .insert(calendarEvents)
      .values({
        id: randomUUID(),
        sourceId: source,
        providerEventId: randomUUID(),
        title,
        description: `${title} notes`,
        location: `${title} room`,
        startAt: '2026-08-10T10:00:00.000Z',
        endAt: '2026-08-10T11:00:00.000Z',
        isAllDay: false,
        isPrivate,
        calendarName: 'Household',
        createdAt: now,
        updatedAt: now,
      })
      .run();
  }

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

    const db = getDb();
    const now = new Date().toISOString();
    const adminId = (login.body as { user: { id: string } }).user.id;
    sourceId = randomUUID();
    otherSourceId = randomUUID();
    for (const [id, name] of [
      [sourceId, 'Shown'],
      [otherSourceId, 'Not on any widget'],
    ] as const) {
      db.insert(calendarSources)
        .values({
          id,
          userId: adminId,
          type: 'ical',
          name,
          url: 'https://example.com/cal.ics',
          color: '#3b82f6',
          enabled: true,
          createdAt: now,
          updatedAt: now,
        })
        .run();
    }
    seedEvent(sourceId, 'Shared dinner', false);
    seedEvent(sourceId, 'Clinic visit', true);
    seedEvent(otherSourceId, 'Unlisted plan', false);

    photoSourceId = randomUUID();
    db.insert(photoSources)
      .values({
        id: photoSourceId,
        name: 'Frame',
        type: 'url_list',
        configJson: JSON.stringify({ urls: ['https://example.com/a.jpg'] }),
        createdAt: now,
      })
      .run();

    const pub = await dashboardWithPlaceholder('Public');
    const priv = await dashboardWithPlaceholder('Private');
    publicPlaceholder = pub.placeholderId;
    privatePlaceholder = priv.placeholderId;
    db.update(appShellSettings)
      .set({ unauthWebDashboardId: pub.dashboardId })
      .where(eq(appShellSettings.id, 'global'))
      .run();
  });

  afterAll(async () => {
    await testApp.close();
  });

  const eventsUrl = (id: string) => `/api/public/calendar/widgets/${id}/events?from=${FROM}&to=${TO}`;

  it('removes the unscoped public calendar routes', async () => {
    expect((await testApp.request.get('/api/public/calendar/sources')).status).toBe(404);
    expect(
      (await testApp.request.get(`/api/public/calendar/events?sourceIds=${otherSourceId}&from=${FROM}&to=${TO}`))
        .status,
    ).toBe(404);
  });

  it('serves only the widget saved sources and hides private events by default', async () => {
    const id = await widget(publicPlaceholder, 'calendar', { sourceIds: [sourceId] });
    const res = await testApp.request.get(eventsUrl(id));
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.map((e: { title: string }) => e.title)).toEqual(['Shared dinner']);
    expect(res.body[0]).toMatchObject({ description: null, calendarName: null, location: 'Shared dinner room' });
    expect(JSON.stringify(res.body)).not.toMatch(/Clinic|Unlisted|userId/);
  });

  it('redacts private events for anonymous viewers when the widget opts in', async () => {
    const id = await widget(publicPlaceholder, 'calendar', {
      sourceIds: [sourceId],
      showPrivateEvents: true,
      showLocation: false,
    });
    const res = await testApp.request.get(eventsUrl(id));
    expect(res.status).toBe(200);
    const titles = res.body.map((e: { title: string }) => e.title).sort();
    expect(titles).toEqual(['Busy', 'Shared dinner']);
    expect(res.body.every((e: { location: unknown }) => e.location === null)).toBe(true);
    expect(JSON.stringify(res.body)).not.toContain('Clinic');
  });

  it('returns 404 for widgets off the public dashboard, wrong types and bad windows', async () => {
    const hidden = await widget(privatePlaceholder, 'calendar', { sourceIds: [sourceId] });
    const clock = await widget(publicPlaceholder, 'clock', {});
    expect((await testApp.request.get(eventsUrl(hidden))).status).toBe(404);
    expect((await testApp.request.get(eventsUrl(clock))).status).toBe(404);
    expect((await testApp.request.get(eventsUrl('not-a-uuid'))).status).toBe(404);
    const id = await widget(publicPlaceholder, 'calendar', { sourceIds: [sourceId] });
    expect(
      (await testApp.request.get(`/api/public/calendar/widgets/${id}/events?from=${TO}&to=${FROM}`)).status,
    ).toBe(422);
  });

  it('shows owners everything and redacts private events for other signed-in users', async () => {
    const id = await widget(privatePlaceholder, 'calendar', { sourceIds: [sourceId] });
    const url = `/api/user/calendar/widgets/${id}/events?from=${FROM}&to=${TO}`;
    expect((await testApp.request.get(url)).status).toBe(401);

    const owner = await testApp.request.get(url).set('Cookie', cookie);
    expect(owner.status).toBe(200);
    expect(owner.body.map((e: { title: string }) => e.title).sort()).toEqual(['Clinic visit', 'Shared dinner']);

    const other = await createStandardUser(testApp, { cookie, csrfToken: csrf }, 'viewer');
    const viewer = await testApp.request.get(url).set('Cookie', other.cookie);
    expect(viewer.status).toBe(200);
    const priv = viewer.body.find((e: { isPrivate: boolean }) => e.isPrivate);
    expect(priv).toMatchObject({ title: 'Busy', description: null, location: null });

    const direct = await testApp.request
      .get(`/api/user/calendar/events?sourceIds=${sourceId}&from=${FROM}&to=${TO}`)
      .set('Cookie', other.cookie);
    expect(direct.status).toBe(403);
  });

  it('serves weather only for saved public widgets or the enabled screensaver', async () => {
    const id = await widget(publicPlaceholder, 'weather', { latitude: 51.5, longitude: -0.1 });
    const hidden = await widget(privatePlaceholder, 'weather', { latitude: 1, longitude: 2 });
    const ok = await testApp.request.get(`/api/public/weather/widgets/${id}`);
    expect(ok.status).toBe(200);
    expect(ok.body.current).toMatchObject({ latitude: 51.5, longitude: -0.1 });
    expect((await testApp.request.get(`/api/public/weather/widgets/${hidden}`)).status).toBe(404);
    expect((await testApp.request.get('/api/public/weather/screensaver')).status).toBe(404);

    getDb()
      .update(appShellSettings)
      .set({ screensaverEnabled: true, screensaverWeatherLat: 10, screensaverWeatherLon: 20 })
      .where(eq(appShellSettings.id, 'global'))
      .run();
    const saver = await testApp.request.get('/api/public/weather/screensaver');
    expect(saver.status).toBe(200);
    expect(saver.body.current).toMatchObject({ latitude: 10, longitude: 20 });
  });

  it('serves photos only for saved public widgets or the enabled screensaver', async () => {
    const id = await widget(publicPlaceholder, 'photo_frame', { sourceId: photoSourceId });
    const hidden = await widget(privatePlaceholder, 'photo_frame', { sourceId: photoSourceId });
    const manifest = await testApp.request.get(`/api/public/photos/widgets/${id}/manifest`);
    expect(manifest.status).toBe(200);
    expect(manifest.body.images).toEqual(['https://example.com/a.jpg']);
    expect((await testApp.request.get(`/api/public/photos/widgets/${hidden}/manifest`)).status).toBe(404);

    getDb()
      .update(appShellSettings)
      .set({ screensaverEnabled: false, screensaverSourceId: photoSourceId })
      .where(eq(appShellSettings.id, 'global'))
      .run();
    expect((await testApp.request.get('/api/public/photos/screensaver/manifest')).status).toBe(404);
    getDb()
      .update(appShellSettings)
      .set({ screensaverEnabled: true })
      .where(eq(appShellSettings.id, 'global'))
      .run();
    expect((await testApp.request.get('/api/public/photos/screensaver/manifest')).status).toBe(200);
  });

  it('requires sign-in for raw weather, geocode, photo, icon and system routes', async () => {
    for (const url of [
      '/api/weather?lat=1&lon=2',
      '/api/geocode?name=London',
      `/api/photos/manifest?sourceId=${photoSourceId}`,
      `/api/photos/serve?sourceId=${photoSourceId}&key=a.jpg`,
      '/api/icons/portainer.local',
      '/api/system/info',
    ]) {
      expect((await testApp.request.get(url)).status, url).toBe(401);
    }
  });

  it('shows runtime details to admins only', async () => {
    const admin = await testApp.request.get('/api/system/info').set('Cookie', cookie);
    expect(admin.status).toBe(200);
    expect(admin.body).toHaveProperty('nodeVersion');
    const other = await createStandardUser(testApp, { cookie, csrfToken: csrf }, 'reader');
    const standard = await testApp.request.get('/api/system/info').set('Cookie', other.cookie);
    expect(standard.status).toBe(200);
    expect(Object.keys(standard.body)).toEqual(['version']);
  });
});
