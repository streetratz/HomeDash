import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../db/drizzle.js';
import { calendarEvents, calendarSources, oauthAccounts } from '../db/schema/index.js';
import { Errors } from '../lib/errors.js';
import { refreshAccessToken } from './oauth-service.js';

export const newMicrosoftEvent = z
  .object({
    transactionId: z.string().uuid(),
    title: z.string().trim().min(1).max(255),
    startAt: z.string().datetime(),
    endAt: z.string().datetime(),
    location: z.string().trim().max(255),
    description: z.string().trim().max(10000),
    isAllDay: z.boolean(),
  })
  .strict()
  .refine((e) => Date.parse(e.startAt) < Date.parse(e.endAt), 'End must follow start')
  .refine(
    (e) => !e.isAllDay || [e.startAt, e.endAt].every((time) => Date.parse(time) % 86400000 === 0),
    'All-day events must use midnight boundaries',
  );

export async function createMicrosoftEvent(
  userId: string,
  sourceId: string,
  input: z.infer<typeof newMicrosoftEvent>,
) {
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
  if (!source.scopes?.toLowerCase().split(' ').includes('calendars.readwrite')) {
    throw Errors.forbidden('Reconnect Microsoft in Settings to add calendar events.');
  }
  const token = await refreshAccessToken(source.accountId);
  const path = source.calendarId
    ? `calendars/${encodeURIComponent(source.calendarId)}`
    : 'calendar';
  const utc = (time: string) => ({
    dateTime: new Date(time).toISOString().slice(0, -1),
    timeZone: 'UTC',
  });
  const response = await fetch(`https://graph.microsoft.com/v1.0/me/${path}/events`, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      transactionId: input.transactionId,
      subject: input.title,
      start: utc(input.startAt),
      end: utc(input.endAt),
      isAllDay: input.isAllDay,
      location: { displayName: input.location },
      body: { contentType: 'text', content: input.description },
    }),
  });
  if (!response.ok)
    throw Errors.badRequest('Microsoft could not add the event. Check calendar access and dates.');
  const remote = z
    .object({ id: z.string().min(1), sensitivity: z.string().optional() })
    .parse(await response.json());
  const now = new Date().toISOString();
  db.insert(calendarEvents)
    .values({
      id: crypto.randomUUID(),
      sourceId,
      providerEventId: remote.id,
      title: input.title,
      description: input.description || null,
      location: input.location || null,
      startAt: new Date(input.startAt).toISOString(),
      endAt: new Date(input.endAt).toISOString(),
      isAllDay: input.isAllDay,
      isPrivate: remote.sensitivity === 'private' || remote.sensitivity === 'confidential',
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing({ target: [calendarEvents.sourceId, calendarEvents.providerEventId] })
    .run();
}
