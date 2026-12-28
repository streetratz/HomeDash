import { createHash } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../db/drizzle.js';
import { calendarEvents, calendarSources, oauthAccounts } from '../db/schema/index.js';
import { Errors } from '../lib/errors.js';
import { withCalendarLock } from './calendar-sync-service.js';
import { calendarEvent, graphEvent } from './microsoft-calendar-service.js';
import { refreshAccessToken } from './oauth-service.js';

const timeZone = z
  .string()
  .max(100)
  .refine((zone) => {
    try {
      new Intl.DateTimeFormat('en', { timeZone: zone });
      return !/^[+-]/.test(zone);
    } catch {
      return false;
    }
  }, 'Choose a valid time zone');

const dates = z
  .object({
    startAt: z.string().datetime(),
    endAt: z.string().datetime(),
    isAllDay: z.boolean(),
    timeZone: timeZone.optional(),
  })
  .strict();

function validDates(e: z.infer<typeof dates>) {
  return (
    Date.parse(e.startAt) < Date.parse(e.endAt) &&
    (!e.isAllDay || [e.startAt, e.endAt].every((time) => Date.parse(time) % 86400000 === 0))
  );
}

const fields = z
  .object({
    title: z.string().trim().min(1).max(255),
    location: z.string().max(255),
    description: z.string().max(1000000),
  })
  .strict();

export const newMicrosoftEvent = fields
  .extend({
    ...dates.shape,
    transactionId: z.string().uuid(),
  })
  .refine(validDates, 'End must follow start; use midnight boundaries for all-day events');

export const eventChanges = fields
  .partial()
  .extend({
    when: dates.refine(validDates, 'Invalid event dates').optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'No changes');

export const eventVersion = z.string().regex(/^"[a-f0-9]{64}"$/);
type Remote = z.infer<typeof graphEvent>;
type Changes = z.infer<typeof eventChanges>;
const reconnect = 'Reconnect Microsoft under Accounts in Settings to change events.';
const conflict = () =>
  Errors.conflict('This event changed in Outlook. Reload before trying again.');

function granted(scopes: string | null) {
  return scopes?.toLowerCase().split(/\s+/).includes('calendars.readwrite');
}

function version(etag: string) {
  return '"' + createHash('sha256').update(etag).digest('hex') + '"';
}

const editable = z.object({
  type: z.enum(['singleInstance', 'occurrence', 'exception']),
  attendees: z.array(z.unknown()).length(0),
  '@odata.etag': z.string().regex(/^(?:W\/)?"[^"\r\n]+"$/),
});

export function eventAccess(raw: string | null, scopes: string | null) {
  if (!granted(scopes)) return { canEdit: false, readOnlyReason: reconnect };
  let data: unknown;
  try {
    data = JSON.parse(raw ?? 'null');
  } catch {
    return { canEdit: false };
  }
  const result = editable.safeParse(data);
  if (!result.success)
    return {
      canEdit: false,
      readOnlyReason: z.object({ attendees: z.array(z.unknown()).min(1) }).safeParse(data).success
        ? 'Meetings with attendees are read-only. Manage them in Outlook.'
        : 'Read-only. Sync calendars to check for changes.',
    };
  return {
    canEdit: true,
    version: version(result.data['@odata.etag']),
    recurring: result.data.type !== 'singleInstance',
  };
}

async function calendar(userId: string, sourceId: string) {
  const db = getDb();
  const source = db
    .select({
      accountId: oauthAccounts.id,
      scopes: oauthAccounts.grantedScopes,
      calendarId: calendarSources.providerCalendarId,
    })
    .from(calendarSources)
    .innerJoin(oauthAccounts, eq(calendarSources.oauthAccountId, oauthAccounts.id))
    .where(
      and(
        eq(calendarSources.id, sourceId),
        eq(calendarSources.userId, userId),
        eq(calendarSources.enabled, true),
        eq(calendarSources.type, 'microsoft'),
        eq(oauthAccounts.userId, userId),
        eq(oauthAccounts.provider, 'microsoft'),
      ),
    )
    .get();
  if (!source) throw Errors.notFound('Microsoft calendar unavailable');
  if (!granted(source.scopes)) throw Errors.forbidden(reconnect);
  const token = await refreshAccessToken(source.accountId).catch(() => {
    throw Errors.unauthorized('Microsoft sign-in expired. ' + reconnect);
  });
  const path = source.calendarId
    ? 'calendars/' + encodeURIComponent(source.calendarId)
    : 'calendar';
  return { token, url: 'https://graph.microsoft.com/v1.0/me/' + path + '/events' };
}

type Connection = Awaited<ReturnType<typeof calendar>>;

async function graph({ token, url }: Connection, method: string, body?: unknown, etag?: string) {
  const failure = () =>
    Errors.badRequest('Microsoft did not confirm the request. Check Outlook before retrying.');
  const res = await fetch(url, {
    method,
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: 'Bearer ' + token,
      Prefer:
        method === 'GET'
          ? 'outlook.timezone="UTC", outlook.body-content-type="text"'
          : 'outlook.timezone="UTC"',
      ...(etag ? { 'If-Match': etag } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }).catch(() => {
    throw failure();
  });
  if (res.status === 401) throw Errors.unauthorized('Microsoft sign-in expired. ' + reconnect);
  if (res.status === 403) throw Errors.forbidden(reconnect);
  if (res.status === 429)
    throw Errors.tooManyRequests('Microsoft is busy. Wait a minute and try again.');
  if (res.status === 404)
    throw Errors.notFound('Calendar or event not found in Outlook. Sync calendars.');
  if (res.status === 409 || res.status === 412) throw conflict();
  if (!res.ok) throw failure();
  if (method === 'DELETE') return;
  const parsed = graphEvent.safeParse(await res.json().catch(() => null));
  if (!parsed.success) throw failure();
  return parsed.data;
}

function graphFields(input: Changes) {
  const result: Record<string, unknown> = {};
  if (input.title !== undefined) result['subject'] = input.title;
  if (input.location !== undefined) result['location'] = { displayName: input.location };
  if (input.description !== undefined)
    result['body'] = { contentType: 'text', content: input.description };
  if (input.when) {
    const { startAt, endAt, isAllDay, timeZone = 'UTC' } = input.when;
    const formatter = new Intl.DateTimeFormat('sv-SE', {
      timeZone,
      dateStyle: 'short',
      timeStyle: 'medium',
      hourCycle: 'h23',
    });
    const boundary = (value: string) => ({
      timeZone,
      dateTime: isAllDay
        ? value.slice(0, 10) + 'T00:00:00'
        : formatter.format(new Date(value)).replace(' ', 'T'),
    });
    result['start'] = boundary(startAt);
    result['end'] = boundary(endAt);
    result['isAllDay'] = isAllDay;
  }
  return result;
}

function store(sourceId: string, remote: Remote, localId?: string) {
  const db = getDb();
  const now = new Date().toISOString();
  const values = { ...calendarEvent(remote), updatedAt: now };
  if (localId) {
    db.update(calendarEvents).set(values).where(eq(calendarEvents.id, localId)).run();
  } else {
    db.insert(calendarEvents)
      .values({ ...values, sourceId, id: crypto.randomUUID(), createdAt: now })
      .onConflictDoUpdate({
        target: [calendarEvents.sourceId, calendarEvents.providerEventId],
        set: values,
      })
      .run();
  }
}

export function createMicrosoftEvent(
  userId: string,
  sourceId: string,
  input: z.infer<typeof newMicrosoftEvent>,
) {
  return withCalendarLock(sourceId, async () => {
    const connection = await calendar(userId, sourceId);
    const { transactionId, title, location, description, ...when } = input;
    const created = await graph(connection, 'POST', {
      transactionId,
      ...graphFields({ title, location, description, when }),
    });
    store(sourceId, created!);
  });
}

export function microsoftEvent(
  userId: string,
  sourceId: string,
  id: string,
  operation:
    | { method: 'GET' }
    | { method: 'PATCH'; version: string; changes: Changes }
    | { method: 'DELETE'; version: string },
) {
  return withCalendarLock(sourceId, async () => {
    const db = getDb();
    const row = db
      .select({ providerId: calendarEvents.providerEventId })
      .from(calendarEvents)
      .where(and(eq(calendarEvents.id, id), eq(calendarEvents.sourceId, sourceId)))
      .get();
    if (!row) throw Errors.notFound('Event not found. Sync calendars.');
    const connection = await calendar(userId, sourceId);
    connection.url += '/' + encodeURIComponent(row.providerId);
    // Recheck attendees immediately before writing. If-Match protects the gap after this read.
    const current = (await graph(connection, 'GET'))!;
    const check = editable.safeParse(current);
    if (current.id !== row.providerId || !check.success) {
      throw Errors.forbidden(
        'Only single events and individual occurrences without attendees can be changed.',
      );
    }
    const etag = check.data['@odata.etag'];
    if (operation.method === 'GET') {
      if (current.body?.contentType.toLowerCase() !== 'text')
        throw Errors.badRequest('Full notes unavailable. Edit in Outlook.');
      const event = calendarEvent(current);
      return {
        title: event.title,
        location: event.location,
        isAllDay: event.isAllDay,
        startAt: event.startAt,
        endAt: event.endAt,
        description: current.body.content,
        version: version(etag),
        recurring: current.type !== 'singleInstance',
      };
    }
    if (version(etag) !== operation.version) throw conflict();
    if (operation.method === 'DELETE') {
      await graph(connection, 'DELETE', undefined, etag);
      db.delete(calendarEvents).where(eq(calendarEvents.id, id)).run();
    } else {
      const updated = await graph(connection, 'PATCH', graphFields(operation.changes), etag);
      store(sourceId, updated!, id);
    }
  });
}
