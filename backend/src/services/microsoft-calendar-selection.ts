import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../db/drizzle.js';
import { calendarSources, oauthAccounts } from '../db/schema/index.js';
import { Errors } from '../lib/errors.js';
import { listMicrosoftCalendars } from './microsoft-calendar-service.js';
import { refreshAccessToken } from './oauth-service.js';
import { syncSource } from './calendar-sync-service.js';

export const calendarChanges = z
  .array(
    z
      .object({
        id: z.string().min(1).max(2048),
        enabled: z.boolean(),
        name: z.string().trim().min(1).max(100),
      })
      .strict(),
  )
  .min(1)
  .max(1000)
  .refine((rows) => new Set(rows.map((row) => row.id)).size === rows.length);

export async function microsoftCalendars(
  userId: string,
  accountId: string,
  changes?: z.infer<typeof calendarChanges>,
) {
  const db = getDb();
  const account = db
    .select({ scopes: oauthAccounts.grantedScopes })
    .from(oauthAccounts)
    .where(
      and(
        eq(oauthAccounts.id, accountId),
        eq(oauthAccounts.userId, userId),
        eq(oauthAccounts.provider, 'microsoft'),
      ),
    )
    .get();
  if (!account) throw Errors.notFound('Microsoft account not found');

  const remote = await refreshAccessToken(accountId)
    .then(listMicrosoftCalendars)
    .catch(() => {
      throw Errors.badRequest(
        'Could not load Microsoft calendars. Retry or reconnect the account.',
      );
    });
  const sources = db
    .select({
      id: calendarSources.id,
      calendarId: calendarSources.providerCalendarId,
      name: calendarSources.name,
      enabled: calendarSources.enabled,
    })
    .from(calendarSources)
    .where(
      and(
        eq(calendarSources.oauthAccountId, accountId),
        eq(calendarSources.userId, userId),
        eq(calendarSources.type, 'microsoft'),
      ),
    )
    .all();
  const byId = new Map(sources.map((source) => [source.calendarId, source]));
  const needsConsent = !account.scopes?.toLowerCase().split(/\s+/).includes('calendars.readwrite');
  const choices = remote.map((calendar) => {
    const source =
      byId.get(calendar.id) ?? (calendar.isDefaultCalendar ? byId.get(null) : undefined);
    return {
      id: calendar.id,
      label: calendar.name,
      isDefault: calendar.isDefaultCalendar,
      name: source?.name ?? calendar.name.slice(0, 100),
      enabled: source?.enabled ?? false,
      sourceId: source?.id,
      needsConsent,
      canEdit: calendar.canEdit === true && !needsConsent,
    };
  });
  if (!changes) return { choices };

  const available = new Map(choices.map((choice) => [choice.id, choice]));
  const now = new Date().toISOString();
  const initialSync: string[] = [];
  db.transaction((tx) => {
    for (const change of changes) {
      const choice = available.get(change.id);
      if (!choice) throw Errors.conflict('Calendar list changed. Reopen the picker and try again.');
      const fields = {
        providerCalendarId: change.id,
        name: change.name,
        enabled: change.enabled,
        updatedAt: now,
        ...(change.enabled && !choice.enabled ? { lastSyncAt: null } : {}),
      };
      const sourceId = choice.sourceId ?? crypto.randomUUID();
      if (change.enabled && !choice.enabled) initialSync.push(sourceId);
      if (choice.sourceId) {
        tx.update(calendarSources).set(fields).where(eq(calendarSources.id, choice.sourceId)).run();
      } else if (change.enabled) {
        tx.insert(calendarSources)
          .values({
            ...fields,
            id: sourceId,
            userId,
            oauthAccountId: accountId,
            type: 'microsoft',
            createdAt: now,
          })
          .run();
      }
    }
  });

  // Commit the selection before contacting Graph. A failed import can be retried independently.
  let failed = 0;
  for (let i = 0; i < initialSync.length; i += 4) {
    const results = await Promise.allSettled(initialSync.slice(i, i + 4).map(id => syncSource(id)));
    failed += results.filter(result => result.status === 'rejected' || result.value.error !== null).length;
  }
  return { failed };
}
