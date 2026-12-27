import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { getEnv } from '../config/env.js';
import { Errors } from '../lib/errors.js';
import { microsoftAuthority, microsoftScopes, microsoftToken, upsertAccount } from './oauth-service.js';

const challenge = z.object({
  verification_uri: z.enum([
    'https://www.microsoft.com/link',
    'https://microsoft.com/link',
    'https://www.microsoft.com/devicelogin',
    'https://microsoft.com/devicelogin',
  ]),
  device_code: z.string().min(1),
  user_code: z.string().regex(/^[A-Za-z0-9-]{4,32}$/),
  expires_in: z.number().int().positive().max(3600),
  interval: z.number().int().positive().default(5),
});
const profile = z.object({
  id: z.string().min(1),
  mail: z.string().nullish(),
  userPrincipalName: z.string().nullish(),
  displayName: z.string().nullish(),
});

async function post(path: 'devicecode' | 'token', params: Record<string, string>) {
  const client_id = getEnv().MICROSOFT_CLIENT_ID;
  if (!client_id) throw Errors.badRequest('Microsoft is not configured.');
  return fetch(`${microsoftAuthority}/${path}`, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({ client_id, ...params }),
  });
}

interface Attempt {
  id: string;
  userId: string;
  reconnectId: string | undefined;
  code: string;
  expires: number;
  next: number;
  interval: number;
  busy: boolean;
  timer: ReturnType<typeof setTimeout>;
}

const pending = new Map<string, Attempt>();

function remove(session: string, attempt: Attempt) {
  clearTimeout(attempt.timer);
  if (pending.get(session) === attempt) pending.delete(session);
}

export async function startDevice(session: string, userId: string, reconnectId?: string) {
  const response = await post('devicecode', { scope: microsoftScopes });
  if (!response.ok)
    throw Errors.badRequest('Check the Microsoft app registration and public client setting.');
  const data = challenge.parse(await response.json());
  const previous = pending.get(session);
  if (previous) remove(session, previous);
  const interval = data.interval * 1000;
  const lifetime = data.expires_in * 1000;
  const attempt: Attempt = {
    id: randomUUID(),
    userId,
    reconnectId,
    code: data.device_code,
    expires: Date.now() + lifetime,
    next: Date.now() + interval,
    interval,
    busy: false,
    timer: setTimeout(() => remove(session, attempt), lifetime).unref(),
  };
  pending.set(session, attempt);
  return {
    id: attempt.id,
    userCode: data.user_code,
    verificationUri: data.verification_uri,
    expiresAt: attempt.expires,
    retryMs: interval,
  };
}

export async function pollDevice(session: string, userId: string, id: string, cancel: boolean) {
  const attempt = pending.get(session);
  if (!attempt || attempt.id !== id || attempt.userId !== userId) return { status: 'expired' };
  const valid = () => pending.get(session) === attempt && Date.now() < attempt.expires;
  if (cancel || !valid()) {
    remove(session, attempt);
    return { status: cancel ? 'cancelled' : 'expired' };
  }
  if (attempt.busy || Date.now() < attempt.next) {
    return { status: 'pending', retryMs: Math.max(1000, attempt.next - Date.now()) };
  }
  attempt.busy = true;
  try {
    const response = await post('token', {
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      device_code: attempt.code,
    });
    const body: unknown = await response.json();
    if (!valid()) return { status: 'expired' };
    if (!response.ok) {
      const { error } = z.object({ error: z.string() }).parse(body);
      if (error === 'authorization_pending' || error === 'slow_down') {
        if (error === 'slow_down') attempt.interval += 5000;
        attempt.next = Date.now() + attempt.interval;
        return { status: 'pending', retryMs: attempt.interval };
      }
      if (error === 'authorization_declined' || error === 'access_denied')
        return { status: 'declined' };
      return { status: error === 'expired_token' ? 'expired' : 'failed' };
    }
    const token = microsoftToken.required().parse(body);
    const me = await fetch(
      'https://graph.microsoft.com/v1.0/me?$select=id,mail,userPrincipalName,displayName',
      {
        headers: { Authorization: 'Bearer ' + token.access_token },
        signal: AbortSignal.timeout(10000),
        redirect: 'error',
      },
    );
    if (!me.ok) return { status: 'failed' };
    const identity = profile.parse(await me.json());
    if (!valid()) return { status: 'expired' };
    upsertAccount({
      userId,
      provider: 'microsoft',
      providerAccountId: identity.id,
      email: identity.mail ?? identity.userPrincipalName ?? null,
      displayName: identity.displayName ?? null,
      accessToken: token.access_token,
      refreshToken: token.refresh_token,
      expiresIn: token.expires_in,
      grantedScopes: token.scope,
      deviceGrant: true,
      reconnectId: attempt.reconnectId,
    });
    return { status: 'connected' };
  } catch {
    return { status: 'failed' };
  } finally {
    attempt.busy = false;
    if (attempt.next <= Date.now()) remove(session, attempt);
  }
}
