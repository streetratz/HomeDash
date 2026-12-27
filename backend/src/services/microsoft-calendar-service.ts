/**
 * T011 (004): Microsoft Graph calendar client — fetch calendar events with pagination.
 */

import type { CalendarEvent } from './calendar-types.js';
import { z } from 'zod';

export type { CalendarEvent } from './calendar-types.js';

// ─── Graph API response types ───────────────────────────────────────────────

interface GraphDateTime {
  dateTime: string;
  timeZone: string;
}

interface GraphEvent {
  id: string;
  subject: string;
  start: GraphDateTime;
  end: GraphDateTime;
  location?: { displayName?: string };
  isAllDay: boolean;
  sensitivity?: string;
  calendar?: { name?: string };
  body?: { content?: string; contentType?: string };
  onlineMeeting?: { joinUrl?: string } | null;
}

interface GraphCalendarViewResponse {
  value: GraphEvent[];
  '@odata.nextLink'?: string;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function invitationText(event: GraphEvent): string | null {
  let text = event.body?.content ?? '';
  if (event.body?.contentType?.toLowerCase() === 'html') {
    // Keep anchor destinations even when the visible label is just "Join".
    text = text.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<a\b[^>]*?\shref\s*=\s*["'](https?:\/\/[^"'<>\s]+)["'][^>]*>([\s\S]*?)<\/a>/gi,
        (_match, href: string, label: string) => label.trim() === href ? href : `${label} ${href} `)
      .replace(/<br\b[^>]*>|<\/(?:p|div|li|tr|h[1-6])>/gi, '\n')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/gi, ' ').replace(/&quot;/gi, '"').replace(/&#39;/g, "'")
      .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&amp;/gi, '&');
  }
  text = text.trim().slice(0, 10000);
  const join = event.onlineMeeting?.joinUrl;
  if (join && /^https:\/\//i.test(join) && !text.includes(join)) text = `${join}\n${text}`;
  return text || null;
}

/** Convert a Graph dateTime + timeZone to an ISO-8601 UTC string. */
function toUtcIso(dt: GraphDateTime): string {
  // Graph returns dateTime like "2024-06-15T09:00:00.0000000" with a separate timeZone.
  // If timeZone is "UTC" the datetime is already UTC; otherwise we store as-is
  // since full timezone conversion requires a tz library — the raw value is
  // an ISO-ish string that Date can parse.
  const raw = dt.dateTime;
  // Ensure it ends with Z if the timezone is UTC
  if (dt.timeZone === 'UTC') {
    return raw.endsWith('Z') ? raw : `${raw}Z`;
  }
  // For other timezones, return the datetime as-is — consumers use startTz for display
  return raw.endsWith('Z') ? raw : `${raw}Z`;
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
    `&$select=subject,start,end,location,isAllDay,sensitivity,recurrence,calendar,body,onlineMeeting`;

  for (let page = 0; page < MAX_PAGES && url; page++) {
    const data = (await graphPage(url, accessToken, signal)) as GraphCalendarViewResponse;

    for (const ev of data.value) {
      events.push({
        providerEventId: ev.id,
        title: ev.subject,
        description: invitationText(ev),
        location: ev.location?.displayName || null,
        startAt: toUtcIso(ev.start),
        endAt: toUtcIso(ev.end),
        startTz: ev.start.timeZone || null,
        endTz: ev.end.timeZone || null,
        isAllDay: ev.isAllDay,
        isPrivate: ev.sensitivity === 'private' || ev.sensitivity === 'confidential',
        calendarName: ev.calendar?.name || null,
        rawJson: JSON.stringify(ev),
      });
    }

    url = data['@odata.nextLink'] ?? null;
  }

  return events;
}
