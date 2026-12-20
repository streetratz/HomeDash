/**
 * 069 (#41): Dashboard icons are proxied from a pinned upstream and cached.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestApp, extractCookies, type TestApp } from '../helpers/http.js';
import {
  ICON_UPSTREAM_COMMIT,
  resetDashboardIconIndex,
} from '../../src/services/dashboardIconService.js';

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('icon-bytes'),
]);
const TREE = { png: ['sonarr.png', 'sonarr-dark.png', 'radarr.png', 'not-png.png', 'Bad Name.png'] };

const toUrl = (input: string | URL | Request) =>
  typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

describe('dashboard icon proxy', () => {
  let testApp: TestApp;
  let cookie: string;
  let upstreamUp = true;
  const fetchMock = vi.fn((input: string | URL | Request) => {
    const url = toUrl(input);
    if (!upstreamUp) return Promise.reject(new Error('offline'));
    if (url.endsWith('/tree.json')) return Promise.resolve(Response.json(TREE));
    if (url.endsWith('/png/not-png.png')) return Promise.resolve(new Response('<html>'));
    if (url.endsWith('.png')) return Promise.resolve(new Response(PNG));
    return Promise.resolve(new Response(null, { status: 404 }));
  });
  const upstreamCalls = () => fetchMock.mock.calls.map(([u]) => toUrl(u));

  beforeAll(async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(fetchMock);
    resetDashboardIconIndex();
    testApp = await createTestApp();
    await testApp.request
      .post('/api/first-run/admin')
      .send({ username: 'admin', displayName: 'Admin', password: 'supersecurepass1' });
    const login = await testApp.request
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'supersecurepass1' });
    cookie = extractCookies(login.headers);
  });

  beforeEach(() => {
    fetchMock.mockClear();
    upstreamUp = true;
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    resetDashboardIconIndex();
    await testApp.close();
  });

  it('lists selectable icons to signed-in users only, from the pinned commit', async () => {
    expect((await testApp.request.get('/api/icons/dashboard')).status).toBe(401);
    const res = await testApp.request.get('/api/icons/dashboard').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.names).toEqual(['not-png', 'radarr', 'sonarr']);
    expect(upstreamCalls()).toEqual([
      `https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons@${ICON_UPSTREAM_COMMIT}/tree.json`,
    ]);
  });

  it('serves an icon anonymously and keeps serving it from disk when offline', async () => {
    const first = await testApp.request.get('/api/public/icons/dashboard/sonarr.png');
    expect(first.status).toBe(200);
    expect(first.headers['content-type']).toBe('image/png');
    expect(first.headers['cache-control']).toContain('immutable');
    expect(Buffer.compare(first.body as Buffer, PNG)).toBe(0);
    expect(upstreamCalls()).toHaveLength(1);

    resetDashboardIconIndex();
    upstreamUp = false;
    const offline = await testApp.request.get('/api/public/icons/dashboard/sonarr.png');
    expect(offline.status).toBe(200);
    expect(Buffer.compare(offline.body as Buffer, PNG)).toBe(0);
  });

  it('never fetches names outside the upstream index or with unsafe characters', async () => {
    for (const file of ['unknown.png', 'Sonarr.png', '..%2F..%2Fdb.png', 'radarr', 'radarr.svg']) {
      const res = await testApp.request.get(`/api/public/icons/dashboard/${file}`);
      expect(res.status, file).toBe(404);
    }
    expect(upstreamCalls().filter((u) => u.includes('/png/'))).toEqual([]);
  });

  it('rejects and does not cache upstream content that is not a PNG', async () => {
    expect((await testApp.request.get('/api/public/icons/dashboard/not-png.png')).status).toBe(404);
    expect((await testApp.request.get('/api/public/icons/dashboard/not-png.png')).status).toBe(404);
    expect(upstreamCalls().filter((u) => u.endsWith('/png/not-png.png'))).toHaveLength(2);
  });
});
