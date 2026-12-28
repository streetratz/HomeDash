import { AppError, Errors } from '../lib/errors.js';
import { eq, and, inArray } from 'drizzle-orm';
import { getDb } from '../db/drizzle.js';
import { todoLists, todoItems, oauthAccounts } from '../db/schema/index.js';
import {
  getMicrosoftTaskLists,
  getMicrosoftTasks,
  mapImportanceToPriority,
} from './microsoftTodoService.js';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface SyncResult {
  listsSynced: number;
  itemsSynced: number;
  errors: string[];
}

// ─── Sync orchestration ─────────────────────────────────────────────────────

// A manual run and the scheduler share one snapshot per account. A write
// invalidates that snapshot even if it finishes before the final page arrives.
const snapshots = new Map<string, { result: Promise<SyncResult>; stale: boolean }>();
const writes = new Set<string>();

export async function withTodoWrite<T>(accountId: string, write: () => Promise<T>): Promise<T> {
  if (writes.has(accountId)) throw Errors.conflict('Another task is saving. Try again shortly.');
  const snapshot = snapshots.get(accountId);
  if (snapshot) snapshot.stale = true;
  writes.add(accountId);
  try {
    return await write();
  } finally {
    writes.delete(accountId);
  }
}

export function syncAllMicrosoftTodos(): Promise<SyncResult> {
  return syncAccounts();
}

export function syncMicrosoftTodoForUser(userId: string): Promise<SyncResult> {
  return syncAccounts(userId);
}

async function syncAccounts(userId?: string): Promise<SyncResult> {
  const accounts = getDb()
    .select({ id: oauthAccounts.id, userId: oauthAccounts.userId, status: oauthAccounts.status,
      scopes: oauthAccounts.grantedScopes })
    .from(oauthAccounts)
    .where(and(eq(oauthAccounts.provider, 'microsoft'), userId === undefined ? undefined : eq(oauthAccounts.userId, userId)))
    .all();

  const result: SyncResult = { listsSynced: 0, itemsSynced: 0, errors: [] };
  if (userId !== undefined && !accounts.length) result.errors.push('No Microsoft account connected');

  const results = await Promise.all(accounts.map(async (account) => {
    const existing = snapshots.get(account.id);
    if (existing) return existing.result;
    const counts: SyncResult = { listsSynced: 0, itemsSynced: 0, errors: [] };
    // Legacy grants without stored scopes can still read; explicit calendar-only
    // grants cannot. Graph remains authoritative for read access.
    if (account.status !== 'active' || (account.scopes &&
        !account.scopes.toLowerCase().split(/\s+/).some(scope => scope === 'tasks.read' || scope === 'tasks.readwrite'))) {
      counts.errors.push('Reconnect Microsoft in Accounts to resume task sync.');
      return counts;
    }
    if (writes.has(account.id)) {
      counts.errors.push('Task changes in progress. Sync again shortly.');
      return counts;
    }
    const run = syncAccountTasks(account.userId, account.id, counts)
      .then(() => counts)
      .catch((err: unknown) => ({
        listsSynced: 0, itemsSynced: 0,
        errors: [err instanceof AppError && (err.statusCode === 429 || err.statusCode === 409)
          ? err.message : 'Could not sync Microsoft tasks. Check the connection in Accounts.'],
      }))
      .finally(() => snapshots.delete(account.id));
    snapshots.set(account.id, { result: run, stale: false });
    return run;
  }));
  for (const counts of results) {
    result.listsSynced += counts.listsSynced;
    result.itemsSynced += counts.itemsSynced;
    result.errors.push(...counts.errors);
  }
  return result;
}

async function syncAccountTasks(
  userId: string,
  oauthAccountId: string,
  result: SyncResult,
): Promise<void> {
  const db = getDb();
  const now = new Date().toISOString();

  // Phase 1: Fetch all remote data (outside transaction)
  const remoteLists = await getMicrosoftTaskLists(oauthAccountId);
  const remoteTasksByList = new Map<string, Awaited<ReturnType<typeof getMicrosoftTasks>>>();

  for (const list of remoteLists) {
    const tasks = await getMicrosoftTasks(oauthAccountId, list.id, true);
    remoteTasksByList.set(list.id, tasks);
  }

  if (snapshots.get(oauthAccountId)?.stale) {
    throw Errors.conflict('Tasks changed during sync. Sync again shortly.');
  }
  if (!db.select({ id: oauthAccounts.id }).from(oauthAccounts)
    .where(and(eq(oauthAccounts.id, oauthAccountId), eq(oauthAccounts.userId, userId),
      eq(oauthAccounts.provider, 'microsoft'), eq(oauthAccounts.status, 'active'))).get()) {
    throw Errors.conflict('Microsoft account disconnected during sync.');
  }

  // Phase 2: Short DB transaction for all writes
  db.transaction((tx) => {
    // Get existing local lists for this oauth account
    const existingLists = tx
      .select()
      .from(todoLists)
      .where(
        and(
          eq(todoLists.userId, userId),
          eq(todoLists.oauthAccountId, oauthAccountId),
          eq(todoLists.providerType, 'microsoft'),
        ),
      )
      .all();

    const existingListMap = new Map(existingLists.map((l) => [l.providerListId, l]));
    const seenListIds = new Set<string>();

    // Upsert lists
    for (const remoteList of remoteLists) {
      seenListIds.add(remoteList.id);
      const existing = existingListMap.get(remoteList.id);

      if (existing) {
        tx.update(todoLists)
          .set({
            name: remoteList.displayName,
            lastSyncedAt: now,
            updatedAt: now,
          })
          .where(eq(todoLists.id, existing.id))
          .run();
      } else {
        tx.insert(todoLists)
          .values({
            id: crypto.randomUUID(),
            userId,
            name: remoteList.displayName,
            providerType: 'microsoft',
            providerListId: remoteList.id,
            oauthAccountId,
            lastSyncedAt: now,
            createdAt: now,
            updatedAt: now,
          })
          .run();
      }

      result.listsSynced++;
    }

    // Delete lists no longer on Microsoft
    for (const existing of existingLists) {
      if (existing.providerListId && !seenListIds.has(existing.providerListId)) {
        // Items cascade via FK, but delete explicitly for clarity
        tx.delete(todoItems).where(eq(todoItems.listId, existing.id)).run();
        tx.delete(todoLists).where(eq(todoLists.id, existing.id)).run();
      }
    }

    // Reload lists after upsert to get IDs
    const localLists = tx
      .select()
      .from(todoLists)
      .where(
        and(
          eq(todoLists.userId, userId),
          eq(todoLists.oauthAccountId, oauthAccountId),
          eq(todoLists.providerType, 'microsoft'),
        ),
      )
      .all();

    // Upsert items for each list
    for (const localList of localLists) {
      if (!localList.providerListId) continue;

      const remoteTasks = remoteTasksByList.get(localList.providerListId);
      if (!remoteTasks) continue;

      const existingItems = tx
        .select()
        .from(todoItems)
        .where(eq(todoItems.listId, localList.id))
        .all();

      const existingItemMap = new Map(existingItems.map((i) => [i.providerItemId, i]));
      const seenItemIds = new Set<string>();

      let maxOrder = existingItems.reduce((max, i) => Math.max(max, i.orderIndex), -1);
      for (const task of remoteTasks) {
        seenItemIds.add(task.id);
        const existing = existingItemMap.get(task.id);
        const isCompleted = task.status === 'completed';
        const priority = mapImportanceToPriority(task.importance);

        if (existing) {
          tx.update(todoItems)
            .set({
              title: task.title,
              notes: task.body,
              dueDate: task.dueDateTime,
              priority,
              completed: isCompleted ? 1 : 0,
              completedAt: task.completedDateTime,
              updatedAt: now,
            })
            .where(eq(todoItems.id, existing.id))
            .run();
        } else {
          // New item — append after existing items

          tx.insert(todoItems)
            .values({
              id: crypto.randomUUID(),
              listId: localList.id,
              title: task.title,
              notes: task.body,
              dueDate: task.dueDateTime,
              priority,
              completed: isCompleted ? 1 : 0,
              completedAt: task.completedDateTime,
              orderIndex: ++maxOrder,
              providerItemId: task.id,
              createdAt: now,
              updatedAt: now,
            })
            .run();
        }

        result.itemsSynced++;
      }

      // Delete items no longer on Microsoft
      const providerIdsToDelete = existingItems
        .filter((i) => i.providerItemId && !seenItemIds.has(i.providerItemId))
        .map((i) => i.id);

      for (let offset = 0; offset < providerIdsToDelete.length; offset += 500) {
        tx.delete(todoItems).where(inArray(todoItems.id, providerIdsToDelete.slice(offset, offset + 500))).run();
      }
    }
  });
}
