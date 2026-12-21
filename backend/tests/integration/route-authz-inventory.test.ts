/**
 * 075 (#74): route-level authorization inventory.
 *
 * API guards must be declared as route hooks (`onRequest` or `preHandler`) so
 * they run before the handler. Non-public routes need an auth guard and
 * mutating routes need CSRF. Exceptions are listed explicitly so a new
 * unguarded route fails here instead of shipping silently.
 */

import { describe, it, expect, beforeAll } from 'vitest';
import Fastify, { type RouteOptions } from 'fastify';
import { registerAllRoutes } from '../../src/api/index.js';

const AUTH_GUARDS = new Set(['requireAuthHook', 'requireAdmin', 'requirePermissionHook']);
const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Pre-session or OAuth-redirect routes that cannot carry a session. */
const UNAUTHENTICATED = new Set([
  'POST /api/first-run/admin',
  'POST /api/auth/login',
  'GET /api/auth/oauth/microsoft/callback',
  'GET /api/auth/oauth/google/callback',
  'GET /api/spotify/callback',
]);

/** Admin-path routes intentionally open to any signed-in user. */
const ADMIN_PATH_SIGNED_IN = new Set([
  // Static IANA list used by user settings as well as admin settings.
  'GET /api/admin/timezones',
]);

/** Pre-session mutations: no session exists yet to bind a CSRF token to. */
const CSRF_EXEMPT = new Set(['POST /api/first-run/admin', 'POST /api/auth/login']);

interface RouteEntry {
  key: string;
  method: string;
  url: string;
  hooks: string[];
}

function hookNames(route: RouteOptions): string[] {
  return [route.onRequest, route.preHandler].flatMap((h) => {
    const list = h === undefined ? [] : Array.isArray(h) ? h : [h];
    return list.map((fn) => (fn as { name?: string }).name ?? '');
  });
}

describe('route authorization inventory (#74)', () => {
  const routes: RouteEntry[] = [];

  beforeAll(async () => {
    const app = Fastify();
    app.addHook('onRoute', (r) => {
      const methods = Array.isArray(r.method) ? r.method : [r.method];
      for (const method of methods) {
        if (method === 'HEAD' || !r.url.startsWith('/api/')) continue;
        routes.push({ key: `${method} ${r.url}`, method, url: r.url, hooks: hookNames(r) });
      }
    });
    registerAllRoutes(app);
    await app.ready();
    await app.close();
  });

  it('registers the API surface', () => {
    expect(routes.length).toBeGreaterThan(100);
  });

  it('keeps every /api/public route read-only', () => {
    const publicWrites = routes.filter(
      (r) => r.url.startsWith('/api/public/') && r.method !== 'GET',
    );
    expect(publicWrites.map((r) => r.key)).toEqual([]);
  });

  it('guards every non-public route with an auth hook', () => {
    const unguarded = routes.filter(
      (r) =>
        !r.url.startsWith('/api/public/') &&
        !UNAUTHENTICATED.has(r.key) &&
        !r.hooks.some((h) => AUTH_GUARDS.has(h)),
    );
    expect(unguarded.map((r) => r.key)).toEqual([]);
  });

  it('requires an admin or permission guard on every /api/admin route', () => {
    const weak = routes.filter(
      (r) =>
        r.url.startsWith('/api/admin/') &&
        !ADMIN_PATH_SIGNED_IN.has(r.key) &&
        !r.hooks.includes('requireAdmin') &&
        !r.hooks.includes('requirePermissionHook'),
    );
    expect(weak.map((r) => r.key)).toEqual([]);
  });

  it('requires CSRF on every authenticated mutation', () => {
    const missing = routes.filter(
      (r) => MUTATING.has(r.method) && !CSRF_EXEMPT.has(r.key) && !r.hooks.includes('assertCsrf'),
    );
    expect(missing.map((r) => r.key)).toEqual([]);
  });

  it('runs the auth guard before the CSRF check', () => {
    const misordered = routes.filter((r) => {
      const csrf = r.hooks.indexOf('assertCsrf');
      const auth = r.hooks.findIndex((h) => AUTH_GUARDS.has(h));
      return csrf !== -1 && auth !== -1 && csrf < auth;
    });
    expect(misordered.map((r) => r.key)).toEqual([]);
  });

  it('does not expose Spotify access tokens to the browser (#72)', () => {
    expect(routes.map((r) => r.key)).not.toContain('POST /api/spotify/token');
  });

  it('no longer registers the retired link CRUD routes (#70)', () => {
    const keys = routes.map((r) => r.key);
    expect(keys).not.toContain('POST /api/admin/widgets/:widgetId/links');
    expect(keys).not.toContain('PUT /api/admin/links/:linkId');
    expect(keys).not.toContain('DELETE /api/admin/links/:linkId');
    expect(keys).not.toContain('PUT /api/admin/widgets/:widgetId/links/reorder');
  });

  it('no longer registers the Sonos cloud-mode routes (#71)', () => {
    const keys = routes.map((r) => r.key);
    for (const key of [
      'GET /api/sonos/login',
      'GET /api/sonos/callback',
      'POST /api/sonos/disconnect',
      'GET /api/sonos/mode',
      'PUT /api/sonos/mode',
      'GET /api/sonos/config',
      'PUT /api/sonos/config',
    ]) {
      expect(keys).not.toContain(key);
    }
  });

  it('keeps allowlists free of stale entries', () => {
    const keys = new Set(routes.map((r) => r.key));
    expect(
      [...UNAUTHENTICATED, ...CSRF_EXEMPT, ...ADMIN_PATH_SIGNED_IN].filter((k) => !keys.has(k)),
    ).toEqual([]);
  });
});
