/**
 * 069 (#37): Every API route outside the explicit allowlist must refuse an
 * anonymous caller. New routes fail this test until they are authenticated or
 * deliberately added to the allowlist.
 */

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createTestApp, type TestApp } from '../helpers/http.js';

/** Routes that are intentionally reachable without a session. */
const ANONYMOUS_ALLOWED: RegExp[] = [
  /^\/api\/public\//,
  /^\/api\/health$/,
  /^\/api\/first-run\//,
  /^\/api\/auth\/(login|logout|me)$/,
  /^\/api\/auth\/oauth\//,
  // Provider redirects: authorised by a single-use state bound to the initiating user.
  /^\/api\/(spotify|sonos)\/callback$/,
];

const SAMPLE_ID = '00000000-0000-4000-8000-000000000000';

interface RouteEntry {
  method: string;
  path: string;
}

function listApiRoutes(app: TestApp['app']): RouteEntry[] {
  const routes: RouteEntry[] = [];
  for (const line of app.printRoutes({ commonPrefix: false }).split('\n')) {
    const match = /(\/api\/\S*) \(([^)]+)\)/.exec(line);
    if (!match) continue;
    for (const method of match[2]!.split(', ')) {
      if (method !== 'HEAD' && method !== 'OPTIONS') routes.push({ method, path: match[1]! });
    }
  }
  return routes;
}

describe('route table authorization', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    // Suites share one fork; never inherit another file's fake timers.
    vi.useRealTimers();
    testApp = await createTestApp();
    await testApp.request
      .post('/api/first-run/admin')
      .send({ username: 'admin', displayName: 'Admin', password: 'supersecurepass1' });
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('refuses anonymous callers on every non-allowlisted API route', async () => {
    const routes = listApiRoutes(testApp.app);
    expect(routes.length).toBeGreaterThan(50);

    const open: string[] = [];
    for (const { method, path } of routes) {
      if (ANONYMOUS_ALLOWED.some((pattern) => pattern.test(path))) continue;
      const url = path.replace(/:[A-Za-z]+/g, SAMPLE_ID).replace(/\*$/, 'x');
      const res = await testApp.app.inject({
        method: method as 'GET',
        url,
        ...(method === 'GET' || method === 'DELETE' ? {} : { payload: {} }),
      });
      const status = res.statusCode;
      if (status !== 401 && status !== 403) open.push(`${method} ${path} -> ${status}`);
    }
    expect(open).toEqual([]);
  }, 60_000);
});
