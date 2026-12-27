/**
 * T010 (004): OAuth flow integration tests.
 *
 * Tests OAuth route auth/CSRF guards, account listing/deletion,
 * provider availability, and service-level token exchange with mocked fetch.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach, vi, beforeEach } from 'vitest';
import { getDb } from '../../src/db/drizzle.js';
import { calendarSources, oauthAccounts } from '../../src/db/schema/index.js';
import { microsoftScopes, refreshAccessToken } from '../../src/services/oauth-service.js';
import { pollDevice } from '../../src/services/microsoft-device.js';
import { eq } from 'drizzle-orm';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  createTestApp,
  extractCookies,
  extractCsrfToken,
  csrfHeader,
  type TestApp,
} from '../helpers/http.js';

// ─── Helpers ────────────────────────────────────────────────────────────────

async function setupAdmin(
  testApp: TestApp,
  username = 'admin',
  password = 'supersecurepass1',
) {
  await testApp.request
    .post('/api/first-run/admin')
    .send({ username, displayName: 'Admin', password })
    .set('Content-Type', 'application/json');
}

async function loginAdmin(
  testApp: TestApp,
  password = 'supersecurepass1',
): Promise<{ sessionCookie: string; csrfToken: string }> {
  const res = await testApp.request
    .post('/api/auth/login')
    .send({ username: 'admin', password })
    .set('Content-Type', 'application/json');

  return {
    sessionCookie: extractCookies(res.headers),
    csrfToken: extractCsrfToken(res.body as Record<string, unknown>),
  };
}

// ─── Route-level auth/CSRF checks ───────────────────────────────────────────

describe('Microsoft device authorization', () => {
  let app: TestApp;
  let admin: Awaited<ReturnType<typeof loginAdmin>>;
  const base = '/api/admin/microsoft/device/';
  const send = (path: string, body: object, login = admin) =>
    app.request.post(base + path).set('Cookie', login.sessionCookie).set(csrfHeader(login.csrfToken)).send(body);
  const remote = vi.fn<Parameters<typeof fetch>, ReturnType<typeof fetch>>();
  const start = async (reconnectId?: string) => {
    remote.mockResolvedValueOnce(Response.json({
      device_code: 'server-only', user_code: 'SHORT123', interval: 5, expires_in: 900,
      verification_uri: 'https://www.microsoft.com/link',
    }));
    const res = await send('start', { reconnectId });
    expect(res.status).toBe(200);
    expect(res.text).not.toContain('server-only');
    expect(res.body.userCode).toBe('SHORT123');
    expect(res.body.verificationUri).toBe('https://www.microsoft.com/link');
    return res.body.id as string;
  };
  beforeAll(async () => {
    vi.stubEnv('MICROSOFT_CLIENT_ID', 'fixture');
    app = await createTestApp();
    await setupAdmin(app);
    admin = await loginAdmin(app);
  });
  beforeEach(() => {
    vi.stubGlobal('fetch', remote.mockReset());
    vi.useFakeTimers({ toFake: ['Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  afterAll(async () => {
    getDb().delete(oauthAccounts).where(eq(oauthAccounts.providerAccountId, 'one')).run();
    await app.close();
    vi.unstubAllEnvs();
  });
  const advance = (seconds: number) => vi.setSystemTime(Date.now() + seconds * 1000);

  it('keeps legacy credentials with unknown scopes on migration', () => {
    const db = new Database(':memory:');
    try {
      const sql = (name: string) => readFileSync(path.join(__dirname, '../../drizzle', name), 'utf8');
      db.pragma('foreign_keys = OFF');
      const original = sql('0003_elite_alice.sql').split('--> statement-breakpoint')
        .find(statement => statement.includes('CREATE TABLE `oauth_accounts`'))!;
      db.exec(original);
      db.exec(`INSERT INTO oauth_accounts
        (id,user_id,provider,provider_account_id,access_token_enc,refresh_token_enc,created_at,updated_at)
        VALUES ('old','owner','microsoft','provider','enc-a','enc-r','then','then')`);
      db.exec(sql('0040_thin_jazinda.sql'));
      expect(db.prepare('SELECT id, refresh_token_enc, granted_scopes, device_grant FROM oauth_accounts').get())
        .toEqual({ id: 'old', refresh_token_enc: 'enc-r', granted_scopes: null, device_grant: 0 });
    } finally {
      db.close();
    }
  });

  it('rejects an untrusted verification destination before displaying the code', async () => {
    remote.mockResolvedValueOnce(Response.json({
      device_code: 'server-only', user_code: 'SHORT123', interval: 5, expires_in: 900,
      verification_uri: 'https://www.microsoft.com.example.org/link',
    }));
    const response = await send('start', {});
    expect(response.status).toBe(400);
    expect(response.text).not.toContain('SHORT123');
  });

  it('requires authentication, CSRF and the initiating session', async () => {
    const credentials = { username: 'reader', password: 'test-reader-password' };
    await app.request.post('/api/admin/users').set('Cookie', admin.sessionCookie)
      .set(csrfHeader(admin.csrfToken)).send({ ...credentials, displayName: 'Reader', role: 'standard' }).expect(201);
    const reader = await app.request.post('/api/auth/login').send(credentials).expect(200);
    for (const path of ['start', 'poll']) {
      expect((await send(path, {}, {
        sessionCookie: extractCookies(reader.headers),
        csrfToken: extractCsrfToken(reader.body as Record<string, unknown>),
      })).status).toBe(403);
      expect((await app.request.post(base + path).send({})).status).toBe(401);
      expect((await app.request.post(base + path).set('Cookie', admin.sessionCookie).send({})).status).toBe(403);
    }
    const id = await start();
    const other = await loginAdmin(app);
    expect((await send('poll', { id }, other)).body.status).toBe('expired');
    expect(await pollDevice('other', 'different-user', id, false)).toEqual({ status: 'expired' });
    expect((await send('poll', { id, cancel: true })).body.status).toBe('cancelled');
    expect((await send('poll', { id })).body.status).toBe('expired');
    expect(remote).toHaveBeenCalledTimes(1);
  });

  it('paces polls, backs off, and clears denied and expired grants', async () => {
    const id = await start();
    expect((await send('poll', { id })).body.status).toBe('pending');
    expect(remote).toHaveBeenCalledTimes(1);
    for (const [error, wait, retryMs] of [['authorization_pending', 5, 5000], ['slow_down', 5, 10000]] as const) {
      advance(wait);
      remote.mockResolvedValueOnce(Response.json({ error }, { status: 400 }));
      expect((await send('poll', { id })).body).toEqual({ status: 'pending', retryMs });
    }
    advance(10);
    remote.mockResolvedValueOnce(Response.json({ error: 'authorization_declined' }, { status: 400 }));
    expect((await send('poll', { id })).body.status).toBe('declined');
    const second = await start();
    advance(901);
    expect((await send('poll', { id: second })).body.status).toBe('expired');
    expect(remote).toHaveBeenCalledTimes(5);
  });

  it('persists the grant, reconnects in place and refreshes without a client secret', async () => {
    const approve = async (identity: string, reconnectId?: string) => {
      const id = await start(reconnectId);
      advance(5);
      remote.mockResolvedValueOnce(Response.json({
        access_token: 'private-access', refresh_token: 'private-refresh', expires_in: 3600, scope: 'Tasks.ReadWrite Calendars.ReadWrite',
      })).mockResolvedValueOnce(Response.json({ id: identity }));
      return (await send('poll', { id })).body as unknown;
    };
    expect(await approve('one')).toEqual({ status: 'connected' });
    const personal = 'https://login.microsoftonline.com/consumers/oauth2/v2.0';
    expect(remote.mock.calls[0]?.[0]).toBe(`${personal}/devicecode`);
    expect(remote.mock.calls[1]?.[0]).toBe(`${personal}/token`);
    const params = remote.mock.calls[0]?.[1]?.body as URLSearchParams;
    expect(params.get('scope')).toBe(microsoftScopes);
    const account = getDb().select().from(oauthAccounts).get()!;
    expect(account.accessTokenEnc).not.toContain('private-access');
    expect(account.grantedScopes).toBe('Tasks.ReadWrite Calendars.ReadWrite');
    const sources = getDb().select().from(calendarSources).all();
    expect(sources.some(s => s.oauthAccountId === account.id)).toBe(true);
    expect(await approve('other', account.id)).toEqual({ status: 'failed' });
    expect(await approve('one', account.id)).toEqual({ status: 'connected' });
    expect(getDb().select().from(calendarSources).all()).toEqual(sources);
    remote.mockResolvedValueOnce(Response.json({ access_token: 'renewed', expires_in: 3600 }));
    expect(await refreshAccessToken(account.id, true)).toBe('renewed');
    expect(remote.mock.calls.at(-1)?.[0]).toBe(`${personal}/token`);
    const refresh = remote.mock.calls.at(-1)?.[1]?.body as URLSearchParams;
    expect(refresh.has('client_secret')).toBe(false);
    expect(refresh.get('refresh_token')).toBe('private-refresh');
  });
});

describe('OAuth route auth guards', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
    await setupAdmin(testApp);
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('GET /api/auth/oauth/microsoft without auth returns 401', async () => {
    const res = await testApp.request.get('/api/auth/oauth/microsoft');
    expect(res.status).toBe(401);
  });

  it('GET /api/auth/oauth/google without auth returns 401', async () => {
    const res = await testApp.request.get('/api/auth/oauth/google');
    expect(res.status).toBe(401);
  });

  it('GET /api/user/oauth/accounts without auth returns 401', async () => {
    const res = await testApp.request.get('/api/user/oauth/accounts');
    expect(res.status).toBe(401);
  });

  it('GET /api/user/oauth/providers without auth returns 401', async () => {
    const res = await testApp.request.get('/api/user/oauth/providers');
    expect(res.status).toBe(401);
  });

  it('GET /api/auth/oauth/microsoft with auth returns 400 when provider not configured', async () => {
    const { sessionCookie } = await loginAdmin(testApp);
    const res = await testApp.request
      .get('/api/auth/oauth/microsoft')
      .set('Cookie', sessionCookie);

    // Not configured → should return 400 (provider not set up)
    expect(res.status).toBe(400);
  });

  it('GET /api/auth/oauth/google with auth returns 400 when provider not configured', async () => {
    const { sessionCookie } = await loginAdmin(testApp);
    const res = await testApp.request
      .get('/api/auth/oauth/google')
      .set('Cookie', sessionCookie);

    expect(res.status).toBe(400);
  });
});

// ─── Account listing / providers ────────────────────────────────────────────

describe('GET /api/user/oauth/accounts', () => {
  let testApp: TestApp;
  let sessionCookie: string;

  beforeAll(async () => {
    testApp = await createTestApp();
    await setupAdmin(testApp);
    const login = await loginAdmin(testApp);
    sessionCookie = login.sessionCookie;
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('returns empty array initially', async () => {
    const res = await testApp.request
      .get('/api/user/oauth/accounts')
      .set('Cookie', sessionCookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('GET /api/user/oauth/providers', () => {
  let testApp: TestApp;
  let sessionCookie: string;

  beforeAll(async () => {
    testApp = await createTestApp();
    await setupAdmin(testApp);
    const login = await loginAdmin(testApp);
    sessionCookie = login.sessionCookie;
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('returns { microsoft: false, google: false, spotify: false } when env vars not set', async () => {
    const res = await testApp.request
      .get('/api/user/oauth/providers')
      .set('Cookie', sessionCookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ microsoft: false, google: false, spotify: false });
  });
});

// ─── DELETE account CSRF guard ──────────────────────────────────────────────

describe('DELETE /api/admin/oauth/accounts/:id', () => {
  let testApp: TestApp;
  let sessionCookie: string;

  beforeAll(async () => {
    testApp = await createTestApp();
    await setupAdmin(testApp);
    const login = await loginAdmin(testApp);
    sessionCookie = login.sessionCookie;
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('returns 403 without CSRF token', async () => {
    const fakeId = '00000000-0000-4000-8000-000000000000';
    const res = await testApp.request
      .delete(`/api/admin/oauth/accounts/${fakeId}`)
      .set('Cookie', sessionCookie);

    expect(res.status).toBe(403);
  });

  it('returns 404 for non-existent account with valid CSRF', async () => {
    const { sessionCookie: cookie, csrfToken } = await loginAdmin(testApp);
    const fakeId = '00000000-0000-4000-8000-000000000000';
    const res = await testApp.request
      .delete(`/api/admin/oauth/accounts/${fakeId}`)
      .set('Cookie', cookie)
      .set(csrfHeader(csrfToken));

    expect(res.status).toBe(404);
  });
});

// ─── Service-level exchange + account CRUD with mocked fetch ────────────────

describe('OAuth service with mocked fetch', () => {
  let testApp: TestApp;
  let sessionCookie: string;
  let csrfToken: string;
  const originalFetch = globalThis.fetch;

  beforeAll(async () => {
    testApp = await createTestApp();
    await setupAdmin(testApp);
    const login = await loginAdmin(testApp);
    sessionCookie = login.sessionCookie;
    csrfToken = login.csrfToken;
  });

  afterAll(async () => {
    globalThis.fetch = originalFetch;
    await testApp.close();
  });

  beforeEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('exchangeMicrosoftCode creates an account visible in listing', async () => {
    // Set up env vars for this test via process.env
    const { _resetEnvCache } = await import('../../src/config/env.js');
    process.env['MICROSOFT_CLIENT_ID'] = 'test-client-id';
    process.env['MICROSOFT_CLIENT_SECRET'] = 'test-client-secret';
    process.env['MICROSOFT_REDIRECT_URI'] = 'http://localhost:3000/api/auth/oauth/microsoft/callback';
    _resetEnvCache();

    // Mock fetch to return token + profile responses
    globalThis.fetch = vi.fn().mockImplementation((url: string | URL) => {
      const urlStr = typeof url === 'string' ? url : url.toString();

      if (new URL(urlStr).hostname === 'login.microsoftonline.com') {
        return new Response(
          JSON.stringify({
            access_token: 'mock-access-token',
            refresh_token: 'mock-refresh-token',
            expires_in: 3600,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      if (new URL(urlStr).hostname === 'graph.microsoft.com') {
        return new Response(
          JSON.stringify({
            id: 'ms-user-123',
            mail: 'test@example.com',
            displayName: 'Test User',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      return new Response('Not found', { status: 404 });
    }) as typeof fetch;

    // Get the admin user ID from the ME endpoint
    const meRes = await testApp.request
      .get('/api/auth/me')
      .set('Cookie', sessionCookie);
    const userId = (meRes.body as { user: { id: string } }).user.id;

    // Call the service directly
    const { exchangeMicrosoftCode: exchange } = await import(
      '../../src/services/oauth-service.js'
    );
    const account = await exchange('mock-code', userId);

    expect(account.provider).toBe('microsoft');
    expect(account.email).toBe('test@example.com');
    expect(account.displayName).toBe('Test User');
    expect(account.status).toBe('active');

    // Verify the account appears in the listing
    const listRes = await testApp.request
      .get('/api/user/oauth/accounts')
      .set('Cookie', sessionCookie);

    expect(listRes.status).toBe(200);
    const accounts = listRes.body as Array<Record<string, unknown>>;
    expect(accounts.length).toBeGreaterThanOrEqual(1);

    const found = accounts.find((a) => a['provider'] === 'microsoft');
    expect(found).toBeDefined();
    expect(found!['email']).toBe('test@example.com');

    // Verify tokens are NOT exposed
    expect(found).not.toHaveProperty('accessTokenEnc');
    expect(found).not.toHaveProperty('refreshTokenEnc');
    expect(found).not.toHaveProperty('tokenExpiresAt');

    // Delete the account
    const deleteRes = await testApp.request
      .delete(`/api/admin/oauth/accounts/${account.id}`)
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken));

    expect(deleteRes.status).toBe(204);

    // Verify it's gone
    const listRes2 = await testApp.request
      .get('/api/user/oauth/accounts')
      .set('Cookie', sessionCookie);

    const accounts2 = listRes2.body as Array<Record<string, unknown>>;
    const found2 = accounts2.find((a) => a['provider'] === 'microsoft');
    expect(found2).toBeUndefined();

    // Clean up env
    delete process.env['MICROSOFT_CLIENT_ID'];
    delete process.env['MICROSOFT_CLIENT_SECRET'];
    delete process.env['MICROSOFT_REDIRECT_URI'];
    _resetEnvCache();
  });

  it('account listing never includes encrypted token fields', async () => {
    const { _resetEnvCache } = await import('../../src/config/env.js');
    process.env['GOOGLE_CLIENT_ID'] = 'test-google-id';
    process.env['GOOGLE_CLIENT_SECRET'] = 'test-google-secret';
    process.env['GOOGLE_REDIRECT_URI'] = 'http://localhost:3000/api/auth/oauth/google/callback';
    _resetEnvCache();

    globalThis.fetch = vi.fn().mockImplementation((url: string | URL) => {
      const urlStr = typeof url === 'string' ? url : url.toString();

      if (new URL(urlStr).hostname === 'oauth2.googleapis.com') {
        return new Response(
          JSON.stringify({
            access_token: 'google-access-token',
            refresh_token: 'google-refresh-token',
            expires_in: 3600,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      if (urlStr.includes('googleapis.com/oauth2')) {
        return new Response(
          JSON.stringify({
            id: 'google-user-456',
            email: 'google@example.com',
            name: 'Google User',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      return new Response('Not found', { status: 404 });
    }) as typeof fetch;

    const meRes = await testApp.request
      .get('/api/auth/me')
      .set('Cookie', sessionCookie);
    const userId = (meRes.body as { user: { id: string } }).user.id;

    const { exchangeGoogleCode: exchangeGoogle } = await import(
      '../../src/services/oauth-service.js'
    );
    const account = await exchangeGoogle('mock-code', userId);

    const listRes = await testApp.request
      .get('/api/user/oauth/accounts')
      .set('Cookie', sessionCookie);

    const accounts = listRes.body as Array<Record<string, unknown>>;
    for (const a of accounts) {
      expect(a).not.toHaveProperty('accessTokenEnc');
      expect(a).not.toHaveProperty('refreshTokenEnc');
    }

    // Clean up
    const deleteRes = await testApp.request
      .delete(`/api/admin/oauth/accounts/${account.id}`)
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken));
    expect(deleteRes.status).toBe(204);

    delete process.env['GOOGLE_CLIENT_ID'];
    delete process.env['GOOGLE_CLIENT_SECRET'];
    delete process.env['GOOGLE_REDIRECT_URI'];
    _resetEnvCache();
  });
});

// ─── Callback redirect tests ────────────────────────────────────────────────

describe('OAuth callback routes', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
    await setupAdmin(testApp);
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('Microsoft callback with missing state redirects with error', async () => {
    const res = await testApp.request
      .get('/api/auth/oauth/microsoft/callback?code=abc');

    // Should redirect
    expect(res.status).toBe(302);
    expect(res.headers['location']).toContain('error=oauth_invalid');
  });

  it('Microsoft callback with invalid state redirects with error', async () => {
    const res = await testApp.request
      .get('/api/auth/oauth/microsoft/callback?code=abc&state=invalid');

    expect(res.status).toBe(302);
    expect(res.headers['location']).toContain('error=oauth_state_invalid');
  });

  it('Google callback with error param redirects with denied error', async () => {
    const res = await testApp.request
      .get('/api/auth/oauth/google/callback?error=access_denied');

    expect(res.status).toBe(302);
    expect(res.headers['location']).toContain('error=oauth_denied');
  });
});
