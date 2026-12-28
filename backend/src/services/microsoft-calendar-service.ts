/**
 * T011 (004): Microsoft Graph calendar client — fetch calendar events with pagination.
 */

import type { CalendarEvent } from './calendar-types.js';
import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';
import { z } from 'zod';

export type { CalendarEvent } from './calendar-types.js';

// ─── Graph API response types ───────────────────────────────────────────────

const graphDate = z.object({
  dateTime: z.string().datetime({ local: true }),
  timeZone: z.literal('UTC'),
});

export const graphEvent = z.object({
  id: z.string().min(1).max(2048),
  subject: z.string().nullish(),
  start: graphDate,
  end: graphDate,
  location: z.object({ displayName: z.string().nullish() }).nullish(),
  isAllDay: z.boolean(),
  sensitivity: z.string(),
  calendar: z.object({ name: z.string().nullish() }).nullish(),
  body: z.object({ content: z.string(), contentType: z.string() }).nullish(),
  onlineMeeting: z.object({ joinUrl: z.string().nullish() }).nullish(),
  type: z.string().optional(),
  attendees: z.array(z.unknown()).optional(),
  '@odata.etag': z.string().optional(),
});
type GraphEvent = z.infer<typeof graphEvent>;
const eventPage = z.object({ value: z.array(graphEvent), '@odata.nextLink': z.string().optional() });

// ─── Helpers ────────────────────────────────────────────────────────────────

function invitationBody(html: string): string {
  const pending: (DefaultTreeAdapterMap['childNode'] | string)[] =
    parseFragment(html).childNodes.reverse();
  let text = '';
  while (pending.length && text.length < 10000) {
    const node = pending.pop()!;
    if (typeof node === 'string') {
      text += node;
    } else if ('value' in node) {
      text += node.value.replaceAll('\u00a0', ' ');
    } else if ('tagName' in node) {
      if (['script', 'style', 'head', 'template', 'title'].includes(node.tagName)) continue;
      if (['br', 'p', 'div', 'li', 'tr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(node.tagName)) {
        pending.push('\n');
      }
      if (node.tagName === 'a') {
        const href = node.attrs.find(attr => attr.name === 'href')?.value.trim();
        const label = node.childNodes.length === 1 ? node.childNodes[0] : undefined;
        if (href && /^https?:\/\/\S+$/i.test(href) &&
            !(label && 'value' in label && label.value.trim() === href)) {
          pending.push(` ${href} `);
        }
      }
      for (let i = node.childNodes.length - 1; i >= 0; i--) pending.push(node.childNodes[i]!);
    }
  }
  return text;
}

function invitationText(event: GraphEvent): string | null {
  let text = event.body?.content ?? '';
  if (event.body?.contentType?.toLowerCase() === 'html') {
    text = invitationBody(text);
  }
  text = text.trim().slice(0, 10000);
  const join = event.onlineMeeting?.joinUrl;
  if (join && /^https:\/\//i.test(join) && !text.includes(join)) text = `${join}\n${text}`;
  return text || null;
}

/** Convert a Graph dateTime + timeZone to an ISO-8601 UTC string. */
function toUtcIso(dt: GraphEvent['start']): string {
  const raw = dt.dateTime;
  return new Date(raw.endsWith('Z') ? raw : `${raw}Z`).toISOString();
}

export function calendarEvent(ev: GraphEvent): CalendarEvent {
  return {
    providerEventId: ev.id,
    title: ev.subject ?? '',
    description: invitationText(ev),
    location: ev.location?.displayName || null,
    startAt: toUtcIso(ev.start),
    endAt: toUtcIso(ev.end),
    startTz: ev.start.timeZone,
    endTz: ev.end.timeZone,
    isAllDay: ev.isAllDay,
    isPrivate: ev.sensitivity === 'private' || ev.sensitivity === 'confidential',
    calendarName: ev.calendar?.name || null,
    rawJson: JSON.stringify({
      subject: ev.subject,
      type: ev.type,
      '@odata.etag': ev['@odata.etag'],
      attendees: ev.attendees?.length ? [{}] : ev.attendees,
    }),
  };
}

// ─── Public API ─────────────────────────────────────────────────────────────

const MAX_PAGES = 10;
const GRAPH = 'https://graph.microsoft.com';

async function graphPage(url: string, token: string, signal: AbortSignal): Promise<unknown> {
  if (new URL(url).origin !== GRAPH) throw new Error('Invalid Microsoft calendar page');
  const res = await fetch(url, {
    redirect: 'error',
    signal,
    headers: { Authorization: `Bearer ${token}`, Prefer: 'outlook.timezone="UTC"' },
  });
  if (!res.ok) throw new Error(`Microsoft Graph API error ${res.status}`);
  return res.json();
}

const calendarPage = z.object({
  value: z.array(z.object({
    id: z.string().min(1).max(2048),
    name: z.string().min(1),
    isDefaultCalendar: z.boolean(),
    canEdit: z.boolean().optional(),
  })),
  '@odata.nextLink': z.string().optional(),
});

export async function listMicrosoftCalendars(token: string) {
  const signal = AbortSignal.timeout(15000);
  let url: string | undefined = `${GRAPH}/v1.0/me/calendars?$select=id,name,isDefaultCalendar,canEdit&$top=100`;
  const calendars: z.infer<typeof calendarPage>['value'] = [];
  for (let i = 0; i < MAX_PAGES && url; i++) {
    const page = calendarPage.parse(await graphPage(url, token, signal));
    calendars.push(...page.value);
    url = page['@odata.nextLink'];
  }
  if (url) throw new Error('Microsoft calendar list incomplete');
  return calendars;
}

export async function fetchMicrosoftCalendarEvents(
  accessToken: string,
  startDate: string,
  endDate: string,
  calendarId?: string | null,
): Promise<CalendarEvent[]> {
  const events: CalendarEvent[] = [];
  const signal = AbortSignal.timeout(30000);
  const path = calendarId ? `/calendars/${encodeURIComponent(calendarId)}` : '';

  let url: string | null =
    `${GRAPH}/v1.0/me${path}/calendarView` +
    `?startDateTime=${encodeURIComponent(startDate)}` +
    `&endDateTime=${encodeURIComponent(endDate)}` +
    `&$top=250` +
    `&$select=subject,start,end,location,isAllDay,sensitivity,type,attendees,calendar,body,onlineMeeting`;

  for (let page = 0; page < MAX_PAGES && url; page++) {
    const parsed = eventPage.safeParse(await graphPage(url, accessToken, signal));
    if (!parsed.success) throw new Error('Invalid Microsoft calendar response');
    const data = parsed.data;

    for (const ev of data.value) {
      events.push(calendarEvent(ev));
    }

    url = data['@odata.nextLink'] ?? null;
  }

  if (url) throw new Error('Microsoft calendar event list incomplete');
  return events;
}
