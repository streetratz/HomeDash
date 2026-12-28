import { z } from 'zod';
import { refreshAccessToken } from './oauth-service.js';
import { Errors } from '../lib/errors.js';
import type { TodoItemUpdate } from './todoService.js';

const graphId = z.string().min(1).refine(id => id !== '.' && id !== '..');
const listSchema = z.object({
  id: graphId,
  displayName: z.string().min(1),
  isOwner: z.boolean().default(false),
});
const dateSchema = z.object({
  dateTime: z.string().datetime({ local: true, offset: true }),
  timeZone: z.string(),
});
const taskSchema = z.object({
  id: graphId,
  title: z.string().min(1),
  body: z.object({ content: z.string().nullish() }).nullish(),
  dueDateTime: dateSchema.nullish(),
  importance: z.enum(['low', 'normal', 'high']),
  status: z.enum(['notStarted', 'inProgress', 'completed', 'waitingOnOthers', 'deferred']),
  completedDateTime: dateSchema.nullish(),
  createdDateTime: z.string().optional(),
  lastModifiedDateTime: z.string().optional(),
});

export type MicrosoftTaskList = z.infer<typeof listSchema>;
export type MicrosoftTask = ReturnType<typeof mapGraphTask>;

const LISTS = 'https://graph.microsoft.com/v1.0/me/todo/lists';
const retryAt = new Map<string, number>();

// Do not sleep in the scheduler or replay non-idempotent writes. A cooldown
// applies to this account only, across subsequent manual and scheduled runs.
async function graphFetch(url: string, accountId: string, options: RequestInit = {}): Promise<Response> {
  const throttled = () => Errors.tooManyRequests('Microsoft is limiting requests. Try again later.');
  if ((retryAt.get(accountId) ?? 0) > Date.now()) throw throttled();
  retryAt.delete(accountId);
  for (const forceRefresh of [false, true]) {
    const token = await refreshAccessToken(accountId, forceRefresh);
    const res = await fetch(url, {
      ...options, redirect: 'error', signal: AbortSignal.timeout(15_000),
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
    if (res.status === 401 && !forceRefresh) continue;
    if (res.status === 429 || (res.status === 503 && res.headers.has('Retry-After'))) {
      const retry = res.headers.get('Retry-After')?.trim() ?? '';
      const until = /^\d+$/.test(retry) ? Date.now() + Number(retry) * 1000 : Date.parse(retry);
      const deadline = Number.isFinite(until) && until > Date.now() ? until : Date.now() + 60_000;
      retryAt.set(accountId, Math.max(deadline, retryAt.get(accountId) ?? 0));
      throw throttled();
    }
    if (!res.ok) throw Errors.badRequest('Microsoft could not apply this request. Check list access.');
    return res;
  }
  throw Errors.forbidden('Reconnect Microsoft in Accounts.');
}

function mapGraphTask(task: z.infer<typeof taskSchema>) {
  const completed = task.completedDateTime?.dateTime;
  return {
    ...task,
    body: task.body?.content || null,
    // To Do's due date is a calendar day, not an instant in the server's zone.
    dueDateTime: task.dueDateTime ? task.dueDateTime.dateTime.slice(0, 10) + 'T00:00:00.000Z' : null,
    completedDateTime: completed
      ? new Date(/[Z+-]/.test(completed.slice(10)) ? completed : completed + 'Z').toISOString() : null,
  };
}

async function readPages<T extends { id: string }>(accountId: string, first: string, schema: z.ZodType<T>): Promise<T[]> {
  const pageSchema = z.object({
    value: z.array(schema),
    '@odata.nextLink': z.string().min(1).optional(),
    '@odata.count': z.number().int().nonnegative().optional(),
  });
  const collection = new URL(first);
  const seen = new Set<string>();
  const rows = new Map<string, T>();
  let next: string | undefined = first;
  let count: number | undefined;
  while (next) {
    const url: URL = new URL(next);
    if (url.origin !== collection.origin || url.pathname !== collection.pathname ||
        url.username || url.password || url.hash || seen.has(url.href) || seen.size >= 500) {
      throw new Error('Incomplete Microsoft To Do collection');
    }
    seen.add(url.href);
    const res = await graphFetch(url.href, accountId);
    if (res.status !== 200) throw new Error('Incomplete Microsoft To Do page');
    const page = pageSchema.parse(await res.json());
    count ??= page['@odata.count'];
    for (const row of page.value) {
      if (rows.has(row.id)) throw new Error('Duplicate Microsoft To Do entry');
      rows.set(row.id, row);
    }
    next = page['@odata.nextLink'];
  }
  if (count !== undefined && rows.size !== count) throw new Error('Incomplete Microsoft To Do collection');
  return [...rows.values()];
}

function tasksUrl(listId: string) {
  return `${LISTS}/${encodeURIComponent(graphId.parse(listId))}/tasks`;
}

export function getMicrosoftTaskLists(accountId: string): Promise<MicrosoftTaskList[]> {
  return readPages(accountId, LISTS, listSchema);
}

export async function getMicrosoftTasks(accountId: string, listId: string, includeCompleted = true): Promise<MicrosoftTask[]> {
  const filter = includeCompleted ? '' : "&$filter=status ne 'completed'";
  const rows = await readPages(accountId, `${tasksUrl(listId)}?$top=100${filter}`, taskSchema);
  return rows.map(mapGraphTask);
}

function taskBody(input: TodoItemUpdate) {
  if (input.priority === 2) throw Errors.badRequest('Choose low, normal or high importance for Microsoft tasks.');
  if (input.title !== undefined && !input.title.trim()) throw Errors.badRequest('Enter a task title.');
  return JSON.stringify({
    title: input.title?.trim(),
    body: input.notes === undefined ? undefined : { contentType: 'text', content: input.notes ?? '' },
    dueDateTime: input.dueDate ? { dateTime: input.dueDate.slice(0, 10) + 'T00:00:00', timeZone: 'UTC' } : input.dueDate,
    importance: input.priority === undefined ? undefined : mapPriorityToImportance(input.priority),
    status: input.completed === undefined ? undefined : input.completed ? 'completed' : 'notStarted',
    completedDateTime: input.completed ? { dateTime: new Date().toISOString(), timeZone: 'UTC' } : undefined,
  });
}

export async function createMicrosoftTask(accountId: string, listId: string, input: TodoItemUpdate) {
  const response = await graphFetch(tasksUrl(listId), accountId, { method: 'POST', body: taskBody(input) });
  try {
    return z.object({ id: graphId, title: z.string().min(1) }).parse(await response.json());
  } catch {
    throw Errors.conflict('Microsoft did not confirm the new task. Sync before trying again.');
  }
}

export async function updateMicrosoftTask(accountId: string, listId: string, taskId: string, input: TodoItemUpdate) {
  const body = taskBody(input);
  if (body === '{}') return; // Manual ordering is local.
  await graphFetch(`${tasksUrl(listId)}/${encodeURIComponent(graphId.parse(taskId))}`, accountId, { method: 'PATCH', body });
}

export async function deleteMicrosoftTask(accountId: string, listId: string, taskId: string) {
  await graphFetch(`${tasksUrl(listId)}/${encodeURIComponent(graphId.parse(taskId))}`, accountId, { method: 'DELETE' });
}

/**
 * Map Microsoft importance to local priority scale.
 * high → 3, normal → 0, low → 1
 */
export function mapImportanceToPriority(importance: string): number {
  switch (importance) {
    case 'high':
      return 3;
    case 'low':
      return 1;
    default:
      return 0;
  }
}

/**
 * Map local priority to Microsoft importance.
 */
export function mapPriorityToImportance(priority: number): 'low' | 'normal' | 'high' {
  if (priority >= 3) return 'high';
  if (priority === 1) return 'low';
  return 'normal';
}
