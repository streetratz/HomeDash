/**
 * T013 (004): Microsoft calendar integration tests.
 *
 * Tests Graph API client and sync orchestrator with mocked fetch.
 */

import { describe, it, expect, beforeAll, afterAll, vi, beforeEach } from 'vitest';
import {
  createTestApp,
  csrfHeader,
  type TestApp,
} from '../helpers/http.js';
import { getDb } from '../../src/db/drizzle.js';
import {
  calendarSources,
  calendarEvents,
  oauthAccounts,
  users,
} from '../../src/db/schema/index.js';
import { eq } from 'drizzle-orm';
import { encryptToken } from '../../src/lib/token-encryption.js';

// ─── Helpers ────────────────────────────────────────────────────────────────

const originalFetch = globalThis.fetch;

function makeGraphEvent(overrides: Record<string, unknown> = {}) {
  return {
    id: 'evt-1',
    subject: 'Team Standup',
    sensitivity: 'normal',
    attendees: [],
    type: 'singleInstance',
    '@odata.etag': 'W/"first"',
    start: { dateTime: '2024-06-15T09:00:00.0000000', timeZone: 'UTC' },
    end: { dateTime: '2024-06-15T09:30:00.0000000', timeZone: 'UTC' },
    location: { displayName: 'Room 42' },
    isAllDay: false,
    calendar: { name: 'Work Calendar' },
    body: { content: '<p>Daily standup</p>', contentType: 'html' },
    ...overrides,
  };
}

function mockGraphResponse(events: unknown[], nextLink?: string) {
  return new Response(
    JSON.stringify({
      value: events,
      ...(nextLink ? { '@odata.nextLink': nextLink } : {}),
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}

async function setupAdmin(testApp: TestApp) {
  await testApp.request
    .post('/api/first-run/admin')
    .send({ username: 'admin', displayName: 'Admin', password: 'supersecurepass1' })
    .set('Content-Type', 'application/json');
}

function getUserId(): string {
  const db = getDb();
  const user = db.select({ id: users.id }).from(users).get();
  return user!.id;
}

function createOAuthAccount(userId: string): string {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const futureExpiry = new Date(Date.now() + 3600_000).toISOString();

  db.insert(oauthAccounts)
    .values({
      id,
      userId,
      provider: 'microsoft',
      providerAccountId: `ms-test-${crypto.randomUUID()}`,
      accessTokenEnc: encryptToken('mock-access-token'),
      refreshTokenEnc: encryptToken('mock-refresh-token'),
      tokenExpiresAt: futureExpiry,
      email: 'test@example.com',
      displayName: 'Test User',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    })
    .run();

  return id;
}

function createCalendarSource(userId: string, oauthAccountId: string): string {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  db.insert(calendarSources)
    .values({
      id,
      userId,
      oauthAccountId,
      type: 'microsoft',
      name: 'Test Microsoft Calendar',
      color: '#3b82f6',
      syncIntervalSeconds: 300,
      enabled: true,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  return id;
}

// ─── fetchMicrosoftCalendarEvents tests ─────────────────────────────────────

describe('fetchMicrosoftCalendarEvents', () => {
  beforeEach(() => {
    globalThis.fetch = originalFetch;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  it('maps a single-page response correctly', async () => {
    const event = makeGraphEvent();
    globalThis.fetch = vi.fn().mockResolvedValue(mockGraphResponse([event]));

    const { fetchMicrosoftCalendarEvents } = await import(
      '../../src/services/microsoft-calendar-service.js'
    );
    const result = await fetchMicrosoftCalendarEvents(
      'token',
      '2024-06-01T00:00:00Z',
      '2024-07-01T00:00:00Z',
    );

    expect(result).toHaveLength(1);
    expect(result[0]!.providerEventId).toBe('evt-1');
    expect(result[0]!.title).toBe('Team Standup');
    expect(result[0]!.startAt).toContain('2024-06-15T09:00:00');
    expect(result[0]!.endAt).toContain('2024-06-15T09:30:00');
    expect(result[0]!.location).toBe('Room 42');
    expect(result[0]!.isAllDay).toBe(false);
    expect(result[0]!.calendarName).toBe('Work Calendar');
    expect(result[0]!.description).toBe('Daily standup');
    expect(result[0]!.rawJson).toContain('Team Standup');
    expect(result[0]!.startTz).toBe('UTC');
  });

  it('preserves hidden web destinations and the meeting URL as plain text', async () => {
    const event = makeGraphEvent({
      body: { contentType: 'html', content: '<p>Read&nbsp;<a href="https://example.org/doc?a=1&amp;b=2">notes</a></p>' },
      onlineMeeting: { joinUrl: 'https://teams.microsoft.com/meet/fixture' },
    });
    globalThis.fetch = vi.fn().mockResolvedValue(mockGraphResponse([event]));
    const { fetchMicrosoftCalendarEvents } = await import('../../src/services/microsoft-calendar-service.js');
    const [result] = await fetchMicrosoftCalendarEvents('token', '2024-06-01', '2024-07-01');
    expect(result?.description).toBe('https://teams.microsoft.com/meet/fixture\nRead notes https://example.org/doc?a=1&b=2');
  });

  it('reads visible invitation text without styles, scripts or non-web destinations', async () => {
    const event = makeGraphEvent({
      body: { contentType: 'html', content: '<style>hidden</style><p title="A > B">Room &#65;<br><a href="mailto:test@example.org">Email</a></p><script>ignored</script>' },
    });
    globalThis.fetch = vi.fn().mockResolvedValue(mockGraphResponse([event]));
    const { fetchMicrosoftCalendarEvents } = await import('../../src/services/microsoft-calendar-service.js');
    const [result] = await fetchMicrosoftCalendarEvents('token', '2024-06-01', '2024-07-01');
    expect(result?.description).toBe('Room A\nEmail');
  });

  it('follows @odata.nextLink for pagination', async () => {
    const page1Event = makeGraphEvent({ id: 'evt-page1' });
    const page2Event = makeGraphEvent({ id: 'evt-page2', subject: 'Page 2 Event' });

    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        mockGraphResponse([page1Event], 'https://graph.microsoft.com/next-page'),
      )
      .mockResolvedValueOnce(mockGraphResponse([page2Event]));

    const { fetchMicrosoftCalendarEvents } = await import(
      '../../src/services/microsoft-calendar-service.js'
    );
    const result = await fetchMicrosoftCalendarEvents(
      'token',
      '2024-06-01T00:00:00Z',
      '2024-07-01T00:00:00Z',
    );

    expect(result).toHaveLength(2);
    expect(result[0]!.providerEventId).toBe('evt-page1');
    expect(result[1]!.providerEventId).toBe('evt-page2');
    expect(vi.mocked(globalThis.fetch)).toHaveBeenCalledTimes(2);
  });

  it('handles all-day events', async () => {
    const event = makeGraphEvent({
      isAllDay: true,
      start: { dateTime: '2024-06-15T00:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2024-06-16T00:00:00.0000000', timeZone: 'UTC' },
    });

    globalThis.fetch = vi.fn().mockResolvedValue(mockGraphResponse([event]));

    const { fetchMicrosoftCalendarEvents } = await import(
      '../../src/services/microsoft-calendar-service.js'
    );
    const result = await fetchMicrosoftCalendarEvents(
      'token',
      '2024-06-01T00:00:00Z',
      '2024-07-01T00:00:00Z',
    );

    expect(result[0]!.isAllDay).toBe(true);
  });

  it('returns null location when not present', async () => {
    const event = makeGraphEvent({ location: {} });

    globalThis.fetch = vi.fn().mockResolvedValue(mockGraphResponse([event]));

    const { fetchMicrosoftCalendarEvents } = await import(
      '../../src/services/microsoft-calendar-service.js'
    );
    const result = await fetchMicrosoftCalendarEvents(
      'token',
      '2024-06-01T00:00:00Z',
      '2024-07-01T00:00:00Z',
    );

    expect(result[0]!.location).toBeNull();
  });
});

// ─── syncSource tests (Microsoft) ───────────────────────────────────────────

describe('syncSource (Microsoft)', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
    await setupAdmin(testApp);
  });

  afterAll(async () => {
    globalThis.fetch = originalFetch;
    await testApp.close();
  });

  beforeEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('protects calendar selection, preserves default links and syncs the chosen calendar only', async () => {
    const userId = getUserId();
    const account = createOAuthAccount(userId);
    const original = createCalendarSource(userId, account);
    const path = `/api/admin/calendar/microsoft/${account}`;
    const login = await testApp.request.post('/api/auth/login')
      .send({ username: 'admin', password: 'supersecurepass1' });
    const cookie = login.headers['set-cookie']!;
    const headers = csrfHeader(login.body.csrfToken as string);
    const calendars = [
      { id: 'main', name: 'Calendar', isDefaultCalendar: true },
      { id: 'other/+', name: 'Shared', isDefaultCalendar: false },
    ];
    const graph = vi.fn().mockImplementation(() => Promise.resolve(mockGraphResponse(calendars)));
    globalThis.fetch = graph;
    expect((await testApp.request.get(path)).status).toBe(401);
    expect((await testApp.request.put(path).set('Cookie', cookie).send([])).status).toBe(403);
    const { microsoftCalendars } = await import('../../src/services/microsoft-calendar-selection.js');
    await expect(microsoftCalendars(crypto.randomUUID(), account)).rejects.toThrow('account not found');
    expect(graph).not.toHaveBeenCalled();
    graph.mockResolvedValueOnce(mockGraphResponse([calendars[0]], 'https://graph.microsoft.com/next'))
      .mockResolvedValueOnce(mockGraphResponse([calendars[1]]));
    const result = await testApp.request.get(path).set('Cookie', cookie);
    expect(result.body).toMatchObject([
      { id: 'main', enabled: true, sourceId: original, name: 'Test Microsoft Calendar' },
      { id: 'other/+', enabled: false, name: 'Shared' },
    ]);
    const save = (changes: unknown[]) => testApp.request.put(path).set('Cookie', cookie).set(headers).send(changes);
    const main = { id: 'main', enabled: false, name: 'Personal' };
    const other = { id: 'other/+', enabled: true, name: 'Family' };
    const sources = () => getDb().select().from(calendarSources).where(eq(calendarSources.oauthAccountId, account)).all();
    expect((await save([main, { ...other, id: 'not-available' }])).status).toBe(409);
    expect(sources()[0]?.enabled).toBe(true);
    graph.mockResolvedValueOnce(mockGraphResponse(calendars))
      .mockResolvedValueOnce(mockGraphResponse([makeGraphEvent({ isAllDay: true })]));
    expect((await save([main, other])).status).toBe(204);
    expect(graph).toHaveBeenLastCalledWith(expect.stringContaining('/me/calendars/other%2F%2B/calendarView?'), expect.anything());
    graph.mockClear();
    expect((await save([other])).status).toBe(204);
    expect(graph).toHaveBeenCalledTimes(1);
    expect(sources()).toHaveLength(2);
    expect(sources().find(s => s.id === original)).toMatchObject({ enabled: false, name: 'Personal' });
    const selected = sources().find(s => s.name === 'Family')!;
    expect(selected.lastSyncAt).not.toBeNull();
    const events = () => testApp.request.get('/api/user/calendar/events').set('Cookie', cookie)
      .query({ sourceIds: selected.id, from: '2024-06-01T00:00:00Z', to: '2024-07-01T00:00:00Z' });
    expect((await events()).body).toMatchObject([{ sourceName: 'Family' }]);
    expect((await save([{ ...other, enabled: false }])).status).toBe(204);
    expect((await events()).body).toEqual([]);
    graph.mockResolvedValueOnce(mockGraphResponse(calendars))
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    expect((await save([other])).body).toEqual({ failed: 1 });
    expect(sources().find(s => s.id === selected.id)).toMatchObject({ enabled: true, lastSyncAt: null });
  });

  it('checks ownership, grant, dates and CSRF before creating on the selected calendar', async () => {
    const userId = getUserId();
    const account = createOAuthAccount(userId);
    const id = createCalendarSource(userId, account);
    const db = getDb();
    db.update(calendarSources).set({ providerCalendarId: 'selected/+' }).where(eq(calendarSources.id, id)).run();
    const input = { transactionId: crypto.randomUUID(), title: 'Appointment', location: 'Office',
      description: 'Notes', startAt: '2026-12-01T02:00:00Z', endAt: '2026-12-01T03:00:00Z', isAllDay: false };
    const path = `/api/admin/calendar/sources/${id}/events`;
    const login = await testApp.request.post('/api/auth/login')
      .send({ username: 'admin', password: 'supersecurepass1' });
    const cookie = login.headers['set-cookie']!;
    const post = (body = input) => testApp.request.post(path).set('Cookie', cookie)
      .set(csrfHeader(login.body.csrfToken as string)).send(body);
    const graph = vi.fn();
    globalThis.fetch = graph;
    expect((await testApp.request.post(path).send(input)).status).toBe(401);
    expect((await testApp.request.post(path).set('Cookie', cookie).send(input)).status).toBe(403);
    expect((await post()).status).toBe(403);
    db.update(oauthAccounts).set({ grantedScopes: 'Calendars.ReadWrite' }).where(eq(oauthAccounts.id, account)).run();
    const { createMicrosoftEvent } = await import('../../src/services/microsoft-calendar-create.js');
    await expect(createMicrosoftEvent(crypto.randomUUID(), id, input)).rejects.toThrow('unavailable');
    expect((await post({ ...input, endAt: input.startAt })).status).toBe(422);
    expect(graph).not.toHaveBeenCalled();
    const cached = () => db.select().from(calendarEvents).where(eq(calendarEvents.sourceId, id)).all();
    graph.mockResolvedValueOnce(new Response(null, { status: 403 }));
    expect((await post()).status).toBe(403);
    expect(cached()).toHaveLength(0);
    graph.mockResolvedValueOnce(Response.json(makeGraphEvent({ id: 'new-event', subject: 'Server title' }), { status: 201 }));
    expect((await post()).status).toBe(201);
    expect(graph).toHaveBeenLastCalledWith('https://graph.microsoft.com/v1.0/me/calendars/selected%2F%2B/events',
      expect.objectContaining({ method: 'POST', body: expect.stringContaining(input.transactionId) }));
    expect(cached()).toMatchObject([{ providerEventId: 'new-event', title: 'Server title' }]);
  });

  it('protects full notes, merges only changes and conditionally deletes just the occurrence', async () => {
    const userId = getUserId();
    const account = createOAuthAccount(userId);
    const sourceId = createCalendarSource(userId, account);
    const db = getDb();
    db.update(oauthAccounts).set({ grantedScopes: 'Calendars.ReadWrite' }).where(eq(oauthAccounts.id, account)).run();
    const login = await testApp.request.post('/api/auth/login')
      .send({ username: 'admin', password: 'supersecurepass1' });
    const cookie = login.headers['set-cookie']!;
    const csrf = csrfHeader(login.body.csrfToken as string);
    const notes = 'Unabridged '.repeat(1200);
    const event = makeGraphEvent({ id: 'occ/1', type: 'occurrence', body: { contentType: 'text', content: notes } });
    const graph = vi.fn().mockResolvedValueOnce(mockGraphResponse([event]));
    globalThis.fetch = graph;
    const { syncSource } = await import('../../src/services/calendar-sync-service.js');
    await syncSource(sourceId);
    const cached = () => db.select().from(calendarEvents).where(eq(calendarEvents.sourceId, sourceId)).all();
    const path = '/api/admin/calendar/sources/' + sourceId + '/events/' + cached()[0]!.id;
    const read = () => testApp.request.get(path).set('Cookie', cookie);
    const list = () => testApp.request.get('/api/user/calendar/events').set('Cookie', cookie)
      .query({ sourceIds: sourceId, from: '2024-06-01T00:00:00Z', to: '2024-07-01T00:00:00Z' });
    const initial = (await list()).body[0];
    expect(initial).toMatchObject({ canEdit: true, recurring: true });
    expect(initial.rawJson).toBeUndefined();
    expect(initial.description).not.toEqual(notes);
    const { readCalendarEvents } = await import('../../src/services/calendarEventReader.js');
    for (const viewer of [{ kind: 'anonymous', showPrivateEvents: true, showLocation: true },
      { kind: 'user', userId: crypto.randomUUID(), isAdmin: true }, { kind: 'user', userId }] as const) {
      const [other] = readCalendarEvents([sourceId], { from: '2024-06-01', to: '2024-07-01' }, viewer);
      expect(other).toBeDefined();
      expect(other?.version).toBeUndefined();
      expect(other?.canEdit).toBeFalsy();
      expect(other).not.toHaveProperty('rawJson');
    }
    graph.mockResolvedValueOnce(Response.json(event));
    expect((await read()).body).toMatchObject({ description: notes, version: initial.version });
    const patch = () => testApp.request.patch(path).set('Cookie', cookie).set(csrf)
      .set('If-Match', initial.version as string).send({ title: 'New' });
    const remove = (version: string) => testApp.request.delete(path).set('Cookie', cookie).set(csrf)
      .set('If-Match', version);
    expect((await testApp.request.delete(path).set('Cookie', cookie)).status).toBe(403);
    expect((await testApp.request.patch(path).set('Cookie', cookie).set(csrf).send({ title: 'New' })).status).toBe(422);
    for (const invalid of [{ attendees: [{}] }, { type: 'seriesMaster' }, { attendees: undefined }]) {
      graph.mockResolvedValueOnce(Response.json({ ...event, ...invalid }));
      expect((await remove(initial.version as string)).status).toBe(403);
    }
    for (const [status, expected] of [[401,401],[403,403],[404,404],[429,429],[412,409],[409,409]] as const) {
      graph.mockResolvedValueOnce(Response.json(event)).mockResolvedValueOnce(new Response(null, { status }));
      expect((await patch()).status).toBe(expected);
      expect(cached()[0]?.title).toBe(event.subject);
    }
    const updated = { ...event, subject: 'New', '@odata.etag': 'W/"next"' };
    graph.mockResolvedValueOnce(Response.json(event)).mockResolvedValueOnce(Response.json(updated));
    expect((await patch()).status).toBe(204);
    expect(graph).toHaveBeenLastCalledWith('https://graph.microsoft.com/v1.0/me/calendar/events/occ%2F1',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ subject: 'New' }),
        headers: expect.objectContaining({ 'If-Match': 'W/"first"' }) }));
    expect(cached()[0]?.title).toBe('New');
    graph.mockResolvedValueOnce(Response.json(updated));
    expect((await remove(initial.version as string)).status).toBe(409);
    expect(cached()).toHaveLength(1);
    graph.mockResolvedValueOnce(Response.json(updated)).mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect((await remove((await list()).body[0].version as string)).status).toBe(204);
    expect(graph).toHaveBeenLastCalledWith(expect.stringMatching(/occ%2F1$/), expect.objectContaining({ method: 'DELETE',
      headers: expect.objectContaining({ 'If-Match': 'W/"next"' }) }));
    expect(cached()).toEqual([]);
  });

  it('serializes sync with writes and sends local dates across a daylight-saving transition', async () => {
    const userId = getUserId();
    const account = createOAuthAccount(userId);
    const sourceId = createCalendarSource(userId, account);
    const db = getDb();
    db.update(oauthAccounts).set({ grantedScopes: 'Calendars.ReadWrite' }).where(eq(oauthAccounts.id, account)).run();
    const { syncSource } = await import('../../src/services/calendar-sync-service.js');
    const { createMicrosoftEvent } = await import('../../src/services/microsoft-calendar-create.js');
    let release!: (response: Response) => void;
    const gate = new Promise<Response>(resolve => { release = resolve; });
    const graph = vi.fn().mockReturnValueOnce(gate).mockResolvedValueOnce(Response.json(makeGraphEvent()));
    globalThis.fetch = graph;
    const sync = syncSource(sourceId);
    const input = { title: 'DST', description: '', location: '', timeZone: 'America/New_York',
      transactionId: crypto.randomUUID(), startAt: '2026-03-08T06:30:00Z', endAt: '2026-03-08T07:30:00Z', isAllDay: false };
    const create = createMicrosoftEvent(userId, sourceId, input);
    await vi.waitFor(() => expect(graph).toHaveBeenCalledTimes(1));
    release(mockGraphResponse([]));
    await Promise.all([sync, create]);
    expect(JSON.parse(graph.mock.calls[1]![1].body as string)).toMatchObject({
      start: { dateTime: '2026-03-08T01:30:00', timeZone: input.timeZone },
      end: { dateTime: '2026-03-08T03:30:00', timeZone: input.timeZone },
    });
    expect(db.select().from(calendarEvents).where(eq(calendarEvents.sourceId, sourceId)).all()).toHaveLength(1);
    graph.mockResolvedValueOnce(Response.json(makeGraphEvent()));
    await createMicrosoftEvent(userId, sourceId, { ...input, isAllDay: true,
      startAt: '2026-03-08T00:00:00Z', endAt: '2026-03-09T00:00:00Z' });
    expect(JSON.parse(graph.mock.calls[2]![1].body as string)).toMatchObject({
      start: { dateTime: '2026-03-08T00:00:00', timeZone: input.timeZone },
      end: { dateTime: '2026-03-09T00:00:00', timeZone: input.timeZone },
    });
    for (const type of ['ical', 'birthday_local', 'ical_file', 'google'] as const) {
      db.update(calendarSources).set({ type }).where(eq(calendarSources.id, sourceId)).run();
      await expect(createMicrosoftEvent(userId, sourceId, input)).rejects.toThrow('unavailable');
    }
    await expect(createMicrosoftEvent(userId, crypto.randomUUID(), input)).rejects.toThrow('unavailable');
    expect(graph).toHaveBeenCalledTimes(3);
  });

  it('upserts new events into DB', async () => {
    const userId = getUserId();
    const oauthId = createOAuthAccount(userId);
    const sourceId = createCalendarSource(userId, oauthId);

    const event = makeGraphEvent({ id: 'ms-evt-new' });
    globalThis.fetch = vi.fn().mockResolvedValue(mockGraphResponse([event]));

    const { syncSource } = await import('../../src/services/calendar-sync-service.js');
    const result = await syncSource(sourceId);

    expect(result.eventsUpserted).toBe(1);
    expect(result.error).toBeNull();

    const db = getDb();
    const stored = db
      .select()
      .from(calendarEvents)
      .where(eq(calendarEvents.sourceId, sourceId))
      .all();
    expect(stored).toHaveLength(1);
    expect(stored[0]!.providerEventId).toBe('ms-evt-new');
    expect(stored[0]!.title).toBe('Team Standup');
  });

  it('deletes events removed from provider', async () => {
    const userId = getUserId();
    const oauthId = createOAuthAccount(userId);
    const sourceId = createCalendarSource(userId, oauthId);
    const db = getDb();
    const now = new Date().toISOString();

    // Pre-insert an event that won't be in the provider response
    db.insert(calendarEvents)
      .values({
        id: crypto.randomUUID(),
        sourceId,
        providerEventId: 'old-evt-to-delete',
        title: 'Old Event',
        startAt: now,
        endAt: now,
        isAllDay: false,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    // Provider returns a different event
    const event = makeGraphEvent({ id: 'ms-evt-kept' });
    globalThis.fetch = vi.fn().mockResolvedValue(mockGraphResponse([event]));

    const { syncSource } = await import('../../src/services/calendar-sync-service.js');
    const result = await syncSource(sourceId);

    expect(result.eventsDeleted).toBe(1);
    expect(result.eventsUpserted).toBe(1);

    const stored = db
      .select()
      .from(calendarEvents)
      .where(eq(calendarEvents.sourceId, sourceId))
      .all();
    expect(stored).toHaveLength(1);
    expect(stored[0]!.providerEventId).toBe('ms-evt-kept');
  });

  it('updates lastSyncAt on success', async () => {
    const userId = getUserId();
    const oauthId = createOAuthAccount(userId);
    const sourceId = createCalendarSource(userId, oauthId);

    globalThis.fetch = vi.fn().mockResolvedValue(mockGraphResponse([]));

    const { syncSource } = await import('../../src/services/calendar-sync-service.js');
    await syncSource(sourceId);

    const db = getDb();
    const source = db
      .select({ lastSyncAt: calendarSources.lastSyncAt })
      .from(calendarSources)
      .where(eq(calendarSources.id, sourceId))
      .get();

    expect(source!.lastSyncAt).not.toBeNull();
  });

  it('sets lastSyncError on fetch failure', async () => {
    const userId = getUserId();
    const oauthId = createOAuthAccount(userId);
    const sourceId = createCalendarSource(userId, oauthId);

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('Internal Server Error', { status: 500 }),
    );

    const { syncSource } = await import('../../src/services/calendar-sync-service.js');
    const result = await syncSource(sourceId);

    expect(result.error).toContain('500');

    const db = getDb();
    const source = db
      .select({ lastSyncError: calendarSources.lastSyncError })
      .from(calendarSources)
      .where(eq(calendarSources.id, sourceId))
      .get();

    expect(source!.lastSyncError).toContain('500');
  });
});
