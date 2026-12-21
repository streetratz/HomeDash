/**
 * 077 (#72): Spotify refresh failures are classified so the widget can tell an
 * expired sign-in (reconnect) apart from a transient outage (retry).
 */

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createTestApp, type TestApp } from '../helpers/http.js';
import { getDb } from '../../src/db/drizzle.js';
import { oauthAccounts, users } from '../../src/db/schema/index.js';
import { encryptToken } from '../../src/lib/token-encryption.js';
import { ErrorCode, type AppError } from '../../src/lib/errors.js';
import { refreshSpotifyToken } from '../../src/services/spotify-service.js';

const originalFetch = globalThis.fetch;

function createSpotifyAccount(): string {
  const db = getDb();
  const user = db.select({ id: users.id }).from(users).get();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.insert(oauthAccounts)
    .values({
      id,
      userId: user!.id,
      provider: 'spotify',
      providerAccountId: `spotify-${id}`,
      accessTokenEnc: encryptToken('old-access'),
      refreshTokenEnc: encryptToken('old-refresh'),
      tokenExpiresAt: new Date(Date.now() - 60_000).toISOString(),
      status: 'active',
      createdAt: now,
      updatedAt: now,
    })
    .run();
  return id;
}

async function refreshError(accountId: string): Promise<AppError> {
  try {
    await refreshSpotifyToken(accountId);
  } catch (err) {
    return err as AppError;
  }
  throw new Error('expected refresh to fail');
}

describe('refreshSpotifyToken failure classification', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
    await testApp.request
      .post('/api/first-run/admin')
      .send({ username: 'admin', displayName: 'Admin', password: 'supersecurepass1' })
      .set('Content-Type', 'application/json');
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('reports a revoked refresh token as SPOTIFY_REAUTH_REQUIRED', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ error: 'invalid_grant', error_description: 'Refresh token revoked' }),
        {
          status: 400,
        },
      ),
    );

    const err = await refreshError(createSpotifyAccount());
    expect(err.code).toBe(ErrorCode.SPOTIFY_REAUTH_REQUIRED);
    expect(err.message).not.toContain('Refresh token revoked');
  });

  it('keeps transient failures as a retryable BAD_REQUEST', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(new Response('upstream down', { status: 503 }));

    const err = await refreshError(createSpotifyAccount());
    expect(err.code).toBe(ErrorCode.BAD_REQUEST);
  });

  it('treats a network failure as retryable', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('fetch failed'));

    const err = await refreshError(createSpotifyAccount());
    expect(err.code).toBe(ErrorCode.BAD_REQUEST);
  });
});
