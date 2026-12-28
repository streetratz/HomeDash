/**
 * 069 (#37): Shared calendar event reader with viewer-aware redaction.
 *
 * Owners see their own events unchanged. Any other viewer gets private events
 * redacted. Anonymous viewers also lose descriptions and, unless the widget
 * opts in, private events and locations entirely.
 */

import { and, eq, gte, inArray, lte, ne, or } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../db/drizzle.js';
import { calendarEvents, calendarSources, oauthAccounts } from '../db/schema/index.js';
import { eventAccess } from './microsoft-calendar-create.js';
import { Errors } from '../lib/errors.js';

const MAX_WINDOW_MS = 100 * 24 * 60 * 60 * 1000;
const MAX_EVENTS = 200;
export const PRIVATE_EVENT_TITLE = 'Busy';

export const CalendarWindowSchema = z
  .object({
    from: z.string().datetime({ offset: true }),
    to: z.string().datetime({ offset: true }),
  })
  .refine((w) => Date.parse(w.to) > Date.parse(w.from), { message: '`to` must be after `from`' })
  .refine((w) => Date.parse(w.to) - Date.parse(w.from) <= MAX_WINDOW_MS, {
    message: 'Window must not exceed 100 days',
  });

export type CalendarWindow = z.infer<typeof CalendarWindowSchema>;

export type CalendarViewer =
  | { kind: 'user'; userId: string; isAdmin?: boolean }
  | { kind: 'anonymous'; showPrivateEvents: boolean; showLocation: boolean };

export interface CalendarEventView {
  canEdit?: boolean;
  version?: string;
  recurring?: boolean;
  readOnlyReason?: string;
  id: string;
  sourceId: string;
  title: string;
  description: string | null;
  location: string | null;
  startAt: string;
  endAt: string;
  startTz: string | null;
  endTz: string | null;
  isAllDay: boolean;
  isPrivate: boolean;
  calendarName: string | null;
  sourceColor: string;
  sourceName: string;
}

export function parseCalendarWindow(query: unknown): CalendarWindow {
  const parsed = CalendarWindowSchema.safeParse(query);
  if (!parsed.success) {
    throw Errors.validationError(parsed.error.issues[0]?.message ?? 'Invalid calendar window');
  }
  // Stored timestamps are UTC ISO strings, so compare against the same form.
  return {
    from: new Date(parsed.data.from).toISOString(),
    to: new Date(parsed.data.to).toISOString(),
  };
}

/** Read events for `sourceIds` in `window`, redacted for `viewer`. Unknown IDs are ignored. */
export function readCalendarEvents(
  sourceIds: readonly string[],
  window: CalendarWindow,
  viewer: CalendarViewer,
): CalendarEventView[] {
  if (sourceIds.length === 0) return [];
  const db = getDb();
  const sources = db
    .select({
      id: calendarSources.id,
      userId: calendarSources.userId,
      color: calendarSources.color,
      name: calendarSources.name,
      type: calendarSources.type,
      scopes: oauthAccounts.grantedScopes,
    })
    .from(calendarSources)
    .leftJoin(
      oauthAccounts,
      and(
        eq(oauthAccounts.id, calendarSources.oauthAccountId),
        eq(oauthAccounts.userId, calendarSources.userId),
        eq(oauthAccounts.provider, 'microsoft'),
      ),
    )
    .where(
      and(
        inArray(calendarSources.id, [...sourceIds]),
        or(ne(calendarSources.type, 'microsoft'), eq(calendarSources.enabled, true)),
      ),
    )
    .all();
  if (sources.length === 0) return [];
  const sourceMap = new Map(sources.map((s) => [s.id, s]));

  const admin = viewer.kind === 'user' && viewer.isAdmin;
  const rows = db
    .select({
      ...(admin ? { rawJson: calendarEvents.rawJson } : {}),
      id: calendarEvents.id,
      sourceId: calendarEvents.sourceId,
      title: calendarEvents.title,
      description: calendarEvents.description,
      location: calendarEvents.location,
      startAt: calendarEvents.startAt,
      endAt: calendarEvents.endAt,
      startTz: calendarEvents.startTz,
      endTz: calendarEvents.endTz,
      isAllDay: calendarEvents.isAllDay,
      isPrivate: calendarEvents.isPrivate,
      calendarName: calendarEvents.calendarName,
    })
    .from(calendarEvents)
    .where(
      and(
        inArray(calendarEvents.sourceId, [...sourceMap.keys()]),
        gte(calendarEvents.startAt, window.from),
        lte(calendarEvents.startAt, window.to),
      ),
    )
    .orderBy(calendarEvents.startAt)
    .limit(MAX_EVENTS)
    .all();

  const result: CalendarEventView[] = [];
  for (const { rawJson, ...row } of rows) {
    const source = sourceMap.get(row.sourceId)!;
    const base: CalendarEventView = {
      ...row,
      sourceColor: source.color,
      sourceName: source.name,
    };

    if (viewer.kind === 'user') {
      if (admin && source.userId === viewer.userId && source.type === 'microsoft') {
        Object.assign(base, eventAccess(rawJson ?? null, source.scopes));
      } else {
        base.canEdit = false;
      }
      if (source.userId === viewer.userId || !row.isPrivate) {
        result.push(base);
      } else {
        result.push(redactPrivate(base));
      }
      continue;
    }

    if (row.isPrivate && !viewer.showPrivateEvents) continue;
    const anonymous: CalendarEventView = {
      ...(row.isPrivate ? redactPrivate(base) : base),
      description: null,
      calendarName: null,
    };
    if (!viewer.showLocation) anonymous.location = null;
    result.push(anonymous);
  }
  return result;
}

function redactPrivate(event: CalendarEventView): CalendarEventView {
  return {
    ...event,
    title: PRIVATE_EVENT_TITLE,
    description: null,
    location: null,
    calendarName: null,
  };
}
