/**
 * T002 (005): Local todo CRUD operations.
 * Provides list and item management for the todo widget.
 */

import { eq, and, max } from 'drizzle-orm';
import { getDb } from '../db/drizzle.js';
import { todoLists, todoItems, oauthAccounts } from '../db/schema/index.js';
import { withTodoWrite } from './todoSyncService.js';
import { createMicrosoftTask, updateMicrosoftTask, deleteMicrosoftTask } from './microsoftTodoService.js';
import { Errors } from '../lib/errors.js';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface TodoList {
  id: string;
  userId: string;
  name: string;
  color: string | null;
  providerType: string;
  providerListId: string | null;
  oauthAccountId: string | null;
  caldavAccountId: string | null;
  lastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TodoItem {
  id: string;
  listId: string;
  title: string;
  notes: string | null;
  dueDate: string | null;
  priority: number;
  completed: number;
  completedAt: string | null;
  orderIndex: number;
  providerItemId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateListInput {
  name: string;
  color?: string | undefined;
}

export interface CreateItemInput {
  title: string;
  notes?: string | undefined;
  dueDate?: string | undefined;
  priority?: number | undefined;
}

export interface TodoItemUpdate {
  title?: string | undefined;
  notes?: string | null | undefined;
  dueDate?: string | null | undefined;
  priority?: number | undefined;
  completed?: boolean | undefined;
  orderIndex?: number | undefined;
}

// ─── List operations ─────────────────────────────────────────────────────────

export function getListsForUser(userId: string): TodoList[] {
  const db = getDb();
  return db.select().from(todoLists).where(eq(todoLists.userId, userId)).all();
}

export function createList(userId: string, input: CreateListInput): TodoList {
  const db = getDb();
  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  db.insert(todoLists)
    .values({
      id,
      userId,
      name: input.name,
      color: input.color ?? null,
      providerType: 'local',
      createdAt: now,
      updatedAt: now,
    })
    .run();

  return db.select().from(todoLists).where(eq(todoLists.id, id)).get()!;
}

function ownedList(userId: string, listId: string) {
  const list = getDb().select().from(todoLists)
    .where(and(eq(todoLists.id, listId), eq(todoLists.userId, userId))).get();
  if (!list) throw Errors.notFound('Todo list not found');
  return list;
}

export function updateList(
  userId: string,
  listId: string,
  input: { name?: string | undefined; color?: string | null | undefined },
): TodoList {
  const db = getDb();
  ownedList(userId, listId);

  const now = new Date().toISOString();
  const updates: Record<string, unknown> = { updatedAt: now };
  if (input.name !== undefined) updates['name'] = input.name;
  if (input.color !== undefined) updates['color'] = input.color;

  db.update(todoLists).set(updates).where(eq(todoLists.id, listId)).run();

  return db.select().from(todoLists).where(eq(todoLists.id, listId)).get()!;
}

export function deleteList(userId: string, listId: string): void {
  const db = getDb();
  ownedList(userId, listId);

  // Cascade: delete items first, then list (in transaction)
  db.transaction((tx) => {
    tx.delete(todoItems).where(eq(todoItems.listId, listId)).run();
    tx.delete(todoLists).where(eq(todoLists.id, listId)).run();
  });
}

// ─── Item operations ─────────────────────────────────────────────────────────

export function getItemsForList(userId: string, listId: string, includeCompleted = true): TodoItem[] {
  const db = getDb();
  ownedList(userId, listId);
  const conditions = includeCompleted
    ? eq(todoItems.listId, listId)
    : and(eq(todoItems.listId, listId), eq(todoItems.completed, 0));

  return db.select().from(todoItems).where(conditions).orderBy(todoItems.orderIndex).all();
}

function microsoftAccess(list: TodoList) {
  if (!list.oauthAccountId || !list.providerListId) {
    throw Errors.conflict('Reconnect Microsoft in Accounts to change tasks.');
  }
  const grant = getDb().select({ scopes: oauthAccounts.grantedScopes }).from(oauthAccounts)
    .where(and(eq(oauthAccounts.id, list.oauthAccountId), eq(oauthAccounts.userId, list.userId),
      eq(oauthAccounts.provider, 'microsoft'), eq(oauthAccounts.status, 'active'))).get();
  if (!grant?.scopes?.toLowerCase().split(/\s+/).includes('tasks.readwrite')) {
    throw Errors.forbidden('Reconnect Microsoft in Accounts to allow task changes.');
  }
  return { accountId: list.oauthAccountId, remoteListId: list.providerListId };
}

function microsoftFields<T extends TodoItemUpdate>(input: T): T {
  const fields = { ...input };
  if (fields.title !== undefined) fields.title = fields.title.trim();
  if (fields.dueDate) fields.dueDate = fields.dueDate.slice(0, 10) + 'T00:00:00.000Z';
  return fields;
}

export async function createItem(userId: string, listId: string, input: CreateItemInput): Promise<TodoItem> {
  const list = ownedList(userId, listId);
  if (list.providerType === 'local') return insertItem(listId, input, null);
  if (list.providerType !== 'microsoft') throw Errors.badRequest('This provider does not support adding tasks.');

  const { accountId, remoteListId } = microsoftAccess(list);
  return withTodoWrite(accountId, async () => {
    const fields = microsoftFields(input);
    const remote = await createMicrosoftTask(accountId, remoteListId, fields);
    microsoftAccess(ownedList(userId, listId));
    return insertItem(listId, { ...fields, title: remote.title }, remote.id);
  });
}

function insertItem(listId: string, input: CreateItemInput, providerItemId: string | null): TodoItem {
  const db = getDb();
  // Calculate next orderIndex
  const maxResult = db
    .select({ maxIdx: max(todoItems.orderIndex) })
    .from(todoItems)
    .where(eq(todoItems.listId, listId))
    .get();
  const nextOrder = (maxResult?.maxIdx ?? -1) + 1;

  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  db.insert(todoItems)
    .values({
      id,
      listId,
      title: input.title,
      providerItemId,
      notes: input.notes ?? null,
      dueDate: input.dueDate ?? null,
      priority: input.priority ?? 0,
      completed: 0,
      orderIndex: nextOrder,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  return db.select().from(todoItems).where(eq(todoItems.id, id)).get()!;
}

function ownedItem(userId: string, itemId: string) {
  const row = getDb().select({ item: todoItems, list: todoLists }).from(todoItems)
    .innerJoin(todoLists, eq(todoLists.id, todoItems.listId))
    .where(and(eq(todoItems.id, itemId), eq(todoLists.userId, userId))).get();
  if (!row) throw Errors.notFound('Todo item not found');
  return row;
}

function microsoftItem(list: TodoList, item: TodoItem) {
  if (!item.providerItemId) throw Errors.conflict('Sync Microsoft tasks before changing this task.');
  return { ...microsoftAccess(list), taskId: item.providerItemId };
}

export async function updateItem(userId: string, itemId: string, input: TodoItemUpdate): Promise<TodoItem> {
  const { item, list } = ownedItem(userId, itemId);
  if (list.providerType !== 'microsoft') return saveItem(item, input);
  const { accountId, remoteListId, taskId } = microsoftItem(list, item);
  return withTodoWrite(accountId, async () => {
    const fields = microsoftFields(input);
    await updateMicrosoftTask(accountId, remoteListId, taskId, fields);
    return saveItem(ownedItem(userId, itemId).item, fields);
  });
}

function saveItem(existing: TodoItem, input: TodoItemUpdate): TodoItem {
  const db = getDb();
  const itemId = existing.id;
  const now = new Date().toISOString();
  const updates: Record<string, unknown> = { updatedAt: now };

  if (input.title !== undefined) updates['title'] = input.title;
  if (input.notes !== undefined) updates['notes'] = input.notes;
  if (input.dueDate !== undefined) updates['dueDate'] = input.dueDate;
  if (input.priority !== undefined) updates['priority'] = input.priority;
  if (input.orderIndex !== undefined) updates['orderIndex'] = input.orderIndex;

  if (input.completed !== undefined) {
    updates['completed'] = input.completed ? 1 : 0;
    if (input.completed && !existing.completed) {
      updates['completedAt'] = now;
    } else if (!input.completed && existing.completed) {
      updates['completedAt'] = null;
    }
  }

  db.update(todoItems).set(updates).where(eq(todoItems.id, itemId)).run();

  return db.select().from(todoItems).where(eq(todoItems.id, itemId)).get()!;
}

export async function deleteItem(userId: string, itemId: string): Promise<void> {
  const { item, list } = ownedItem(userId, itemId);
  const remove = () => {
    getDb().delete(todoItems).where(and(eq(todoItems.id, itemId), eq(todoItems.listId, list.id))).run();
  };
  if (list.providerType !== 'microsoft') return remove();
  const { accountId, remoteListId, taskId } = microsoftItem(list, item);
  await withTodoWrite(accountId, async () => {
    await deleteMicrosoftTask(accountId, remoteListId, taskId);
    remove();
  });
}

export function reorderItems(userId: string, listId: string, items: { id: string; orderIndex: number }[]): void {
  const db = getDb();
  ownedList(userId, listId);
  db.transaction((tx) => {
    for (const item of items) {
      tx.update(todoItems)
        .set({ orderIndex: item.orderIndex, updatedAt: new Date().toISOString() })
        .where(and(eq(todoItems.id, item.id), eq(todoItems.listId, listId)))
        .run();
    }
  });
}
