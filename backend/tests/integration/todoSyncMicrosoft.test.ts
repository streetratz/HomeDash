/**
 * T016 (005): Microsoft To Do sync integration tests.
 *
 * Tests the Graph API client, sync orchestration, and route endpoints
 * with mocked fetch for Graph API calls.
 */

import { describe, it, expect, beforeAll, afterAll, vi, beforeEach, afterEach } from 'vitest';
import {
  createTestApp,
  csrfHeader,
  type TestApp,
} from '../helpers/http.js';
import { getDb } from '../../src/db/drizzle.js';
import {
  oauthAccounts,
  todoLists,
  todoItems,
  users,
} from '../../src/db/schema/index.js';
import { eq, and } from 'drizzle-orm';
import { encryptToken } from '../../src/lib/token-encryption.js';

// ─── Helpers ────────────────────────────────────────────────────────────────

const originalFetch = globalThis.fetch;

function makeGraphTaskList(overrides: Record<string, unknown> = {}) {
  return {
    id: 'list-1',
    displayName: 'My Tasks',
    isOwner: true,
    ...overrides,
  };
}

function makeGraphTask(overrides: Record<string, unknown> = {}) {
  return {
    id: 'task-1',
    title: 'Buy groceries',
    body: { content: 'Milk, eggs, bread', contentType: 'text' },
    dueDateTime: { dateTime: '2024-07-01T00:00:00.0000000', timeZone: 'UTC' },
    importance: 'normal',
    status: 'notStarted',
    completedDateTime: null,
    createdDateTime: '2024-06-15T10:00:00Z',
    lastModifiedDateTime: '2024-06-15T10:00:00Z',
    ...overrides,
  };
}

function mockListResponse(lists: unknown[]) {
  return new Response(
    JSON.stringify({ value: lists }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}

function mockTaskResponse(tasks: unknown[], nextLink?: string) {
  return new Response(
    JSON.stringify({
      value: tasks,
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

async function loginAdmin(testApp: TestApp) {
  const loginRes = await testApp.request
    .post('/api/auth/login')
    .send({ username: 'admin', password: 'supersecurepass1' })
    .set('Content-Type', 'application/json');

  const setCookie = loginRes.headers['set-cookie'];
  const sessionCookie = Array.isArray(setCookie) ? setCookie.join('; ') : setCookie ?? '';
  const csrfToken = (loginRes.body as Record<string, unknown>)['csrfToken'] as string;
  return { sessionCookie, csrfToken };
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

// ─── Microsoft To Do Service tests ──────────────────────────────────────────

describe('Microsoft To Do Service', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
    await setupAdmin(testApp);
  });

  afterAll(async () => {
    await testApp.close();
  });

  beforeEach(() => {
    const db = getDb();
    db.delete(todoItems).run();
    db.delete(todoLists).where(eq(todoLists.providerType, 'microsoft')).run();
    db.delete(oauthAccounts).run();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('getMicrosoftTaskLists returns mapped lists', async () => {
    const userId = getUserId();
    const accountId = createOAuthAccount(userId);

    globalThis.fetch = vi.fn().mockResolvedValue(
      mockListResponse([
        makeGraphTaskList({ id: 'list-1', displayName: 'My Tasks' }),
        makeGraphTaskList({ id: 'list-2', displayName: 'Work', isOwner: false }),
      ]),
    );

    const { getMicrosoftTaskLists } = await import(
      '../../src/services/microsoftTodoService.js'
    );
    const lists = await getMicrosoftTaskLists(accountId);

    expect(lists).toHaveLength(2);
    expect(lists[0]).toEqual({ id: 'list-1', displayName: 'My Tasks', isOwner: true });
    expect(lists[1]).toEqual({ id: 'list-2', displayName: 'Work', isOwner: false });
  });

  it('getMicrosoftTasks maps fields correctly', async () => {
    const userId = getUserId();
    const accountId = createOAuthAccount(userId);

    globalThis.fetch = vi.fn().mockResolvedValue(
      mockTaskResponse([
        makeGraphTask({
          id: 'task-1',
          title: 'Buy groceries',
          importance: 'high',
          status: 'notStarted',
        }),
        makeGraphTask({
          id: 'task-2',
          title: 'Call dentist',
          importance: 'low',
          status: 'completed',
          completedDateTime: { dateTime: '2024-06-20T12:00:00.0000000', timeZone: 'UTC' },
          dueDateTime: null,
          body: null,
        }),
      ]),
    );

    const { getMicrosoftTasks } = await import(
      '../../src/services/microsoftTodoService.js'
    );
    const tasks = await getMicrosoftTasks(accountId, 'list-1');

    expect(tasks).toHaveLength(2);
    expect(tasks[0]!.title).toBe('Buy groceries');
    expect(tasks[0]!.importance).toBe('high');
    expect(tasks[0]!.dueDateTime).toBe('2024-07-01T00:00:00.000Z');
    expect(tasks[0]!.status).toBe('notStarted');
    expect(tasks[1]!.title).toBe('Call dentist');
    expect(tasks[1]!.status).toBe('completed');
    expect(tasks[1]!.completedDateTime).toBeTruthy();
    expect(tasks[1]!.dueDateTime).toBeNull();
  });

  it('getMicrosoftTasks handles pagination', async () => {
    const userId = getUserId();
    const accountId = createOAuthAccount(userId);

    let callCount = 0;
    globalThis.fetch = vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve(
          mockTaskResponse(
            [makeGraphTask({ id: 'task-1' })],
            'https://graph.microsoft.com/v1.0/me/todo/lists/list-1/tasks?$skiptoken=abc',
          ),
        );
      }
      return Promise.resolve(mockTaskResponse([makeGraphTask({ id: 'task-2' })]));
    });

    const { getMicrosoftTasks } = await import(
      '../../src/services/microsoftTodoService.js'
    );
    const tasks = await getMicrosoftTasks(accountId, 'list-1');

    expect(tasks).toHaveLength(2);
    expect(callCount).toBe(2);
  });

  it('handles 401 with token refresh retry', async () => {
    const userId = getUserId();
    const accountId = createOAuthAccount(userId);

    // First call returns 401, second (after refresh) returns success
    let callCount = 0;
    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      callCount++;
      // The oauth-service refresh call
      if (typeof url === 'string' && new URL(url).hostname === 'login.microsoftonline.com') {
        return Promise.resolve(
          new Response(
            JSON.stringify({ access_token: 'new-token', expires_in: 3600 }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      // First Graph call fails with 401
      if (callCount === 1) {
        return Promise.resolve(new Response('Unauthorized', { status: 401 }));
      }
      // Retried call succeeds
      return Promise.resolve(mockListResponse([makeGraphTaskList()]));
    });

    const { getMicrosoftTaskLists } = await import(
      '../../src/services/microsoftTodoService.js'
    );

    // Set token as expired to trigger refresh
    const db = getDb();
    db.update(oauthAccounts)
      .set({ tokenExpiresAt: new Date(Date.now() - 1000).toISOString() })
      .where(eq(oauthAccounts.id, accountId))
      .run();

    const lists = await getMicrosoftTaskLists(accountId);
    expect(lists).toHaveLength(1);
  });

  it('updateMicrosoftTask sends correct PATCH for completing', async () => {
    const userId = getUserId();
    const accountId = createOAuthAccount(userId);

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({}), { status: 200 }),
    );

    const { updateMicrosoftTask } = await import(
      '../../src/services/microsoftTodoService.js'
    );
    await updateMicrosoftTask(accountId, 'list-1', 'task-1', { completed: true });

    const fetchMock = globalThis.fetch as ReturnType<typeof vi.fn>;
    const lastCall = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
    const url = lastCall![0] as string;
    const opts = lastCall![1] as RequestInit;

    expect(url).toContain('/me/todo/lists/list-1/tasks/task-1');
    expect(opts.method).toBe('PATCH');
    const body = JSON.parse(opts.body as string);
    expect(body.status).toBe('completed');
    expect(body.completedDateTime).toBeDefined();
    expect(body.completedDateTime.timeZone).toBe('UTC');
  });

  it('updateMicrosoftTask sends correct PATCH for uncompleting', async () => {
    const userId = getUserId();
    const accountId = createOAuthAccount(userId);

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({}), { status: 200 }),
    );

    const { updateMicrosoftTask } = await import(
      '../../src/services/microsoftTodoService.js'
    );
    await updateMicrosoftTask(accountId, 'list-1', 'task-1', { completed: false });

    const fetchMock = globalThis.fetch as ReturnType<typeof vi.fn>;
    const lastCall = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
    const opts = lastCall![1] as RequestInit;

    const body = JSON.parse(opts.body as string);
    expect(body.status).toBe('notStarted');
    expect(body.completedDateTime).toBeUndefined();
  });
});

// ─── Sync Service tests ────────────────────────────────────────────────────

describe('Microsoft To Do Sync Service', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
    await setupAdmin(testApp);
  });

  afterAll(async () => {
    await testApp.close();
  });

  beforeEach(() => {
    // Clean sync-related tables between tests for isolation
    const db = getDb();
    db.delete(todoItems).run();
    db.delete(todoLists).where(eq(todoLists.providerType, 'microsoft')).run();
    db.delete(oauthAccounts).run();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('sync creates lists and items from mocked API response', async () => {
    const userId = getUserId();
    const accountId = createOAuthAccount(userId);

    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/me/todo/lists') && !url.includes('/tasks')) {
        return Promise.resolve(
          mockListResponse([makeGraphTaskList({ id: 'remote-list-1', displayName: 'My Tasks' })]),
        );
      }
      if (url.includes('/tasks')) {
        return Promise.resolve(
          mockTaskResponse([
            makeGraphTask({ id: 'remote-task-1', title: 'Task A', importance: 'high' }),
            makeGraphTask({ id: 'remote-task-2', title: 'Task B', importance: 'low', status: 'completed', completedDateTime: { dateTime: '2024-06-20T12:00:00.0000000', timeZone: 'UTC' } }),
          ]),
        );
      }
      return Promise.resolve(new Response('Not Found', { status: 404 }));
    });

    const { syncMicrosoftTodoForUser } = await import(
      '../../src/services/todoSyncService.js'
    );
    const result = await syncMicrosoftTodoForUser(userId);

    expect(result.listsSynced).toBe(1);
    expect(result.itemsSynced).toBe(2);
    expect(result.errors).toHaveLength(0);

    // Verify DB state
    const db = getDb();
    const lists = db
      .select()
      .from(todoLists)
      .where(
        and(
          eq(todoLists.userId, userId),
          eq(todoLists.providerType, 'microsoft'),
        ),
      )
      .all();

    expect(lists).toHaveLength(1);
    expect(lists[0]!.name).toBe('My Tasks');
    expect(lists[0]!.providerListId).toBe('remote-list-1');
    expect(lists[0]!.oauthAccountId).toBe(accountId);

    const items = db
      .select()
      .from(todoItems)
      .where(eq(todoItems.listId, lists[0]!.id))
      .all();

    expect(items).toHaveLength(2);
    const taskA = items.find((i) => i.providerItemId === 'remote-task-1');
    const taskB = items.find((i) => i.providerItemId === 'remote-task-2');

    expect(taskA!.title).toBe('Task A');
    expect(taskA!.priority).toBe(3); // high → 3
    expect(taskA!.completed).toBe(0);

    expect(taskB!.title).toBe('Task B');
    expect(taskB!.priority).toBe(1); // low → 1
    expect(taskB!.completed).toBe(1);
  });

  it('sync updates existing items when API response changes', async () => {
    const userId = getUserId();
    const accountId = createOAuthAccount(userId);

    // Initial sync
    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/me/todo/lists') && !url.includes('/tasks')) {
        return Promise.resolve(
          mockListResponse([makeGraphTaskList({ id: 'list-u1', displayName: 'Sync Test' })]),
        );
      }
      return Promise.resolve(
        mockTaskResponse([makeGraphTask({ id: 'task-u1', title: 'Original Title' })]),
      );
    });

    const { syncMicrosoftTodoForUser } = await import(
      '../../src/services/todoSyncService.js'
    );
    await syncMicrosoftTodoForUser(userId);

    // Re-sync with changed title
    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/me/todo/lists') && !url.includes('/tasks')) {
        return Promise.resolve(
          mockListResponse([makeGraphTaskList({ id: 'list-u1', displayName: 'Sync Test' })]),
        );
      }
      return Promise.resolve(
        mockTaskResponse([makeGraphTask({ id: 'task-u1', title: 'Updated Title' })]),
      );
    });

    await syncMicrosoftTodoForUser(userId);

    const db = getDb();
    const lists = db
      .select()
      .from(todoLists)
      .where(
        and(
          eq(todoLists.userId, userId),
          eq(todoLists.providerType, 'microsoft'),
          eq(todoLists.oauthAccountId, accountId),
        ),
      )
      .all();

    expect(lists).toHaveLength(1);

    const items = db
      .select()
      .from(todoItems)
      .where(eq(todoItems.listId, lists[0]!.id))
      .all();

    expect(items).toHaveLength(1);
    expect(items[0]!.title).toBe('Updated Title');
  });

  it('sync deletes items removed from Microsoft', async () => {
    const userId = getUserId();
    createOAuthAccount(userId);

    // Initial sync with 2 tasks
    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/me/todo/lists') && !url.includes('/tasks')) {
        return Promise.resolve(
          mockListResponse([makeGraphTaskList({ id: 'list-d1', displayName: 'Delete Test' })]),
        );
      }
      return Promise.resolve(
        mockTaskResponse([
          makeGraphTask({ id: 'task-d1', title: 'Keep Me' }),
          makeGraphTask({ id: 'task-d2', title: 'Delete Me' }),
        ]),
      );
    });

    const { syncMicrosoftTodoForUser } = await import(
      '../../src/services/todoSyncService.js'
    );
    await syncMicrosoftTodoForUser(userId);

    // Re-sync with only 1 task
    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/me/todo/lists') && !url.includes('/tasks')) {
        return Promise.resolve(
          mockListResponse([makeGraphTaskList({ id: 'list-d1', displayName: 'Delete Test' })]),
        );
      }
      return Promise.resolve(
        mockTaskResponse([makeGraphTask({ id: 'task-d1', title: 'Keep Me' })]),
      );
    });

    await syncMicrosoftTodoForUser(userId);

    const db = getDb();
    const lists = db
      .select()
      .from(todoLists)
      .where(
        and(
          eq(todoLists.userId, userId),
          eq(todoLists.providerType, 'microsoft'),
        ),
      )
      .all();

    const items = db
      .select()
      .from(todoItems)
      .where(eq(todoItems.listId, lists[0]!.id))
      .all();

    expect(items).toHaveLength(1);
    expect(items[0]!.providerItemId).toBe('task-d1');
  });

  it('sync returns error for no connected accounts', async () => {
    const userId = getUserId();
    // No OAuth account created — beforeEach cleaned them all

    const { syncMicrosoftTodoForUser } = await import(
      '../../src/services/todoSyncService.js'
    );
    const result = await syncMicrosoftTodoForUser(userId);

    expect(result.errors).toContain('No Microsoft account connected');
    expect(result.listsSynced).toBe(0);
  });

  it('consumes list pages and more than ten task pages before reconciling deletions', async () => {
    const userId = getUserId();
    createOAuthAccount(userId);
    const remote = vi.fn<typeof fetch>();
    globalThis.fetch = remote;
    const url = 'https://graph.microsoft.com/v1.0/me/todo/lists';
    remote.mockResolvedValueOnce(mockTaskResponse([makeGraphTaskList()], url + '?page=2'))
      .mockResolvedValueOnce(mockListResponse([makeGraphTaskList({ id: 'second' })]));
    for (let n = 0; n < 11; n++) {
      remote.mockResolvedValueOnce(mockTaskResponse(
        Array.from({ length: 100 }, (_, i) => makeGraphTask({ id: String(n * 100 + i) })),
        n === 10 ? undefined : url + '/list-1/tasks?page=' + (n + 2),
      ));
    }
    remote.mockResolvedValueOnce(mockTaskResponse([]));
    const { syncAllMicrosoftTodos } = await import('../../src/services/todoSyncService.js');
    expect(await syncAllMicrosoftTodos()).toEqual({ listsSynced: 2, itemsSynced: 1100, errors: [] });
    expect(getDb().select().from(todoItems).all()).toHaveLength(1100);
    remote.mockResolvedValueOnce(mockListResponse([]));
    expect((await syncAllMicrosoftTodos()).errors).toEqual([]);
    expect(getDb().select().from(todoItems).all()).toHaveLength(0);
    expect(getDb().select().from(todoLists).all()).toHaveLength(0);
  });

  it('does not prune on a failed, malformed, cyclic or off-origin continuation', async () => {
    const userId = getUserId();
    createOAuthAccount(userId);
    const remote = vi.fn<typeof fetch>();
    globalThis.fetch = remote;
    const { syncAllMicrosoftTodos } = await import('../../src/services/todoSyncService.js');
    remote.mockResolvedValueOnce(mockListResponse([makeGraphTaskList()]))
      .mockResolvedValueOnce(mockTaskResponse([makeGraphTask()]));
    await syncAllMicrosoftTodos();
    const db = getDb();
    const original = db.select().from(todoItems).all();
    expect(original).toHaveLength(1);
    const tasks = 'https://graph.microsoft.com/v1.0/me/todo/lists/list-1/tasks';
    for (const response of [
      mockTaskResponse([], 'https://other.invalid/tasks'),
      mockTaskResponse([], tasks + '?$top=100'),
      Response.json({ value: [], '@odata.nextLink': '' }),
      Response.json({ value: [], '@odata.count': 22 }),
      Response.json({ value: [] }, { status: 206 }),
    ]) {
      remote.mockClear().mockResolvedValueOnce(mockListResponse([makeGraphTaskList()]))
        .mockResolvedValueOnce(response);
      expect((await syncAllMicrosoftTodos()).errors).toHaveLength(1);
      expect(remote).toHaveBeenCalledTimes(2);
      expect(db.select().from(todoItems).all()).toEqual(original);
    }
    remote.mockResolvedValueOnce(mockListResponse([makeGraphTaskList()]))
      .mockResolvedValueOnce(mockTaskResponse([], tasks + '?page=2'))
      .mockResolvedValueOnce(new Response('private upstream detail', { status: 503 }));
    const result = await syncAllMicrosoftTodos();
    expect(result.errors).toHaveLength(1);
    expect(result.errors.join()).not.toContain('private upstream detail');
    expect(db.select().from(todoItems).all()).toEqual(original);
  });

  it('respects Retry-After across runs without blocking a healthy account', async () => {
    const userId = getUserId();
    createOAuthAccount(userId);
    createOAuthAccount(userId);
    const remote = vi.fn<typeof fetch>();
    globalThis.fetch = remote;
    remote.mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '3600' } }));
    for (let i = 0; i < 2; i++) {
      remote.mockResolvedValueOnce(mockListResponse([makeGraphTaskList()]))
        .mockResolvedValueOnce(mockTaskResponse([makeGraphTask()]));
    }
    const { syncAllMicrosoftTodos, syncMicrosoftTodoForUser } = await import('../../src/services/todoSyncService.js');
    for (const sync of [syncAllMicrosoftTodos, () => syncMicrosoftTodoForUser(userId)]) {
      const result = await sync();
      expect(result.itemsSynced).toBe(1);
      expect(result.errors).toEqual([expect.stringContaining('limiting requests')]);
    }
    expect(remote).toHaveBeenCalledTimes(5);
  });

  it('coalesces manual with scheduled snapshots and discards a snapshot overtaken by a write', async () => {
    const userId = getUserId();
    const accountId = createOAuthAccount(userId);
    const db = getDb();
    db.update(oauthAccounts).set({ grantedScopes: 'Tasks.ReadWrite' }).where(eq(oauthAccounts.id, accountId)).run();
    const remote = vi.fn<typeof fetch>();
    globalThis.fetch = remote;
    const { syncAllMicrosoftTodos, syncMicrosoftTodoForUser } = await import('../../src/services/todoSyncService.js');
    const { updateItem } = await import('../../src/services/todoService.js');
    remote.mockResolvedValueOnce(mockListResponse([makeGraphTaskList()]))
      .mockResolvedValueOnce(mockTaskResponse([makeGraphTask()]));
    await syncAllMicrosoftTodos();
    const item = db.select().from(todoItems).get()!;
    let release!: (response: Response) => void;
    const page = new Promise<Response>(resolve => { release = resolve; });
    remote.mockClear().mockResolvedValueOnce(mockListResponse([makeGraphTaskList()]))
      .mockReturnValueOnce(page).mockResolvedValueOnce(Response.json({}));
    const scheduled = syncAllMicrosoftTodos();
    const manual = syncMicrosoftTodoForUser(userId);
    await vi.waitFor(() => expect(remote).toHaveBeenCalledTimes(2));
    await updateItem(userId, item.id, { title: 'Edited' });
    release(mockTaskResponse([makeGraphTask()]));
    expect(await scheduled).toEqual(await manual);
    expect(remote).toHaveBeenCalledTimes(3);
    expect(db.select().from(todoItems).get()?.title).toBe('Edited');
  });

  it('importance maps correctly', async () => {
    const { mapImportanceToPriority } = await import(
      '../../src/services/microsoftTodoService.js'
    );

    expect(mapImportanceToPriority('high')).toBe(3);
    expect(mapImportanceToPriority('low')).toBe(1);
    expect(mapImportanceToPriority('normal')).toBe(0);
  });
});

// ─── Route tests ────────────────────────────────────────────────────────────

describe('Microsoft To Do Sync Routes', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
    await setupAdmin(testApp);
  });

  afterAll(async () => {
    await testApp.close();
  });

  beforeEach(() => {
    const db = getDb();
    db.delete(todoItems).run();
    db.delete(todoLists).where(eq(todoLists.providerType, 'microsoft')).run();
    db.delete(oauthAccounts).run();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('creates in the selected Microsoft list first and reconciles by provider ID', async () => {
    const { sessionCookie, csrfToken } = await loginAdmin(testApp);
    const db = getDb();
    const userId = getUserId();
    const accountId = createOAuthAccount(userId);
    const listId = crypto.randomUUID();
    const now = new Date().toISOString();
    db.insert(todoLists).values({
      id: listId, userId, name: 'Shopping', providerType: 'microsoft',
      oauthAccountId: accountId, providerListId: 'list-1', createdAt: now, updatedAt: now,
    }).run();
    const post = () => testApp.request.post(`/api/admin/todo/lists/${listId}/items`)
      .set('Cookie', sessionCookie).set(csrfHeader(csrfToken)).send({ title: 'Buy groceries' });
    const remote = vi.fn<typeof fetch>();
    globalThis.fetch = remote;
    expect((await post()).status).toBe(403);
    expect(remote).not.toHaveBeenCalled();
    db.update(oauthAccounts).set({ grantedScopes: 'User.Read Tasks.ReadWrite' })
      .where(eq(oauthAccounts.id, accountId)).run();
    const { createItem } = await import('../../src/services/todoService.js');
    await expect(createItem(crypto.randomUUID(), listId, { title: 'Wrong user' }))
      .rejects.toThrow('Todo list not found');
    expect(remote).not.toHaveBeenCalled();
    remote.mockResolvedValueOnce(new Response(null, { status: 403 }));
    expect((await post()).status).toBe(400);
    expect(db.select().from(todoItems).all()).toHaveLength(0);
    remote.mockResolvedValueOnce(Response.json(makeGraphTask(), { status: 201 }));
    const result = await post();
    expect(result.status).toBe(201);
    expect(remote).toHaveBeenLastCalledWith('https://graph.microsoft.com/v1.0/me/todo/lists/list-1/tasks',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ title: 'Buy groceries' }) }));
    expect(result.body).toMatchObject({ listId, providerItemId: 'task-1' });
    remote.mockResolvedValueOnce(mockListResponse([makeGraphTaskList()]))
      .mockResolvedValueOnce(mockTaskResponse([makeGraphTask()]));
    const { syncMicrosoftTodoForUser } = await import('../../src/services/todoSyncService.js');
    expect((await syncMicrosoftTodoForUser(userId)).errors).toEqual([]);
    expect(db.select({ id: todoItems.id }).from(todoItems).all()).toEqual([{ id: result.body.id }]);
  });

  it('writes details, edits, completes and deletes on Graph first, retaining confirmed state on failures', async () => {
    const { sessionCookie, csrfToken } = await loginAdmin(testApp);
    const db = getDb();
    const userId = getUserId();
    const accountId = createOAuthAccount(userId);
    db.update(oauthAccounts).set({ grantedScopes: 'Tasks.ReadWrite' }).where(eq(oauthAccounts.id, accountId)).run();
    const remote = vi.fn<typeof fetch>();
    globalThis.fetch = remote;
    const { syncAllMicrosoftTodos } = await import('../../src/services/todoSyncService.js');
    const list = makeGraphTaskList({ id: 'list/+' });
    const task = makeGraphTask({ id: 'task/+', importance: 'high' });
    remote.mockResolvedValueOnce(mockListResponse([list])).mockResolvedValueOnce(mockTaskResponse([]));
    await syncAllMicrosoftTodos();
    const listId = db.select().from(todoLists).where(eq(todoLists.oauthAccountId, accountId)).get()!.id;
    const post = (priority: number) => testApp.request.post(`/api/admin/todo/lists/${listId}/items`)
      .set('Cookie', sessionCookie).set(csrfHeader(csrfToken))
      .send({ title: task.title, notes: task.body.content, priority, dueDate: '2024-07-01T00:00:00.000Z' });
    expect((await post(2)).status).toBe(400);
    remote.mockResolvedValueOnce(Response.json(task, { status: 201 }));
    const created = await post(3);
    expect(created.status).toBe(201);
    expect(JSON.parse(remote.mock.calls.at(-1)?.[1]?.body as string)).toEqual({
      title: task.title, body: task.body, importance: 'high',
      dueDateTime: { dateTime: '2024-07-01T00:00:00', timeZone: 'UTC' },
    });
    const path = '/api/admin/todo/items/' + created.body.id;
    const put = (data: object) => testApp.request.put(path).set('Cookie', sessionCookie).set(csrfHeader(csrfToken)).send(data);
    const remove = () => testApp.request.delete(path).set('Cookie', sessionCookie).set(csrfHeader(csrfToken));
    const changes = { title: 'New', notes: null, dueDate: null, priority: 1 };
    const initial = db.select().from(todoItems).get();
    expect((await put({ priority: 2 })).status).toBe(400);
    for (const operation of [() => put(changes), () => put({ completed: true }), remove]) {
      remote.mockResolvedValueOnce(new Response('private provider message', { status: 403 }));
      const failed = await operation();
      expect(failed.status).toBe(400);
      expect(failed.text).not.toContain('private provider message');
      expect(db.select().from(todoItems).get()).toEqual(initial);
    }
    remote.mockResolvedValueOnce(Response.json({}));
    expect((await put(changes)).body).toMatchObject(changes);
    expect(JSON.parse(remote.mock.calls.at(-1)?.[1]?.body as string)).toEqual({
      title: 'New', body: { contentType: 'text', content: '' }, importance: 'low', dueDateTime: null,
    });
    remote.mockResolvedValueOnce(Response.json({}));
    expect((await put({ completed: true })).body.completed).toBe(1);
    remote.mockResolvedValueOnce(mockListResponse([list])).mockResolvedValueOnce(mockTaskResponse([
      { ...task, title: 'New', body: null, dueDateTime: null, importance: 'low', status: 'completed' },
    ]));
    expect((await syncAllMicrosoftTodos()).errors).toEqual([]);
    expect(db.select().from(todoItems).all()).toEqual([expect.objectContaining({ ...changes, id: created.body.id, completed: 1 })]);
    remote.mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect((await remove()).status).toBe(204);
    expect(remote).toHaveBeenLastCalledWith('https://graph.microsoft.com/v1.0/me/todo/lists/list%2F%2B/tasks/task%2F%2B',
      expect.objectContaining({ method: 'DELETE', redirect: 'error' }));
    remote.mockResolvedValueOnce(mockListResponse([list])).mockResolvedValueOnce(mockTaskResponse([]));
    await syncAllMicrosoftTodos();
    expect(db.select().from(todoItems).all()).toEqual([]);
  });

  it('denies another admin all list and item operations before contacting Graph', async () => {
    const { sessionCookie, csrfToken } = await loginAdmin(testApp);
    const db = getDb();
    const owner = crypto.randomUUID();
    const now = new Date().toISOString();
    db.insert(users).values({ id: owner, username: 'other-admin', displayName: 'Other', role: 'admin',
      passwordHash: 'unused', createdAt: now, updatedAt: now }).run();
    const accountId = createOAuthAccount(owner);
    const listId = crypto.randomUUID();
    const itemId = crypto.randomUUID();
    db.insert(todoLists).values({ id: listId, userId: owner, name: 'Private', providerType: 'microsoft',
      oauthAccountId: accountId, providerListId: 'private', createdAt: now, updatedAt: now }).run();
    db.insert(todoItems).values({ id: itemId, listId, title: 'Private', providerItemId: 'task',
      orderIndex: 0, createdAt: now, updatedAt: now }).run();
    const remote = vi.fn<typeof fetch>();
    globalThis.fetch = remote;
    const api = testApp.request;
    const list = '/api/admin/todo/lists/' + listId;
    const item = '/api/admin/todo/items/' + itemId;
    for (const request of [
      api.get(list + '/items'), api.post(list + '/items').send({ title: 'Denied' }),
      api.put(item).send({ completed: true }), api.delete(item),
      api.put(list + '/reorder').send({ items: [{ id: itemId, orderIndex: 3 }] }),
      api.put(list).send({ name: 'Denied' }), api.delete(list),
    ]) {
      const result = await request.set('Cookie', sessionCookie).set(csrfHeader(csrfToken));
      expect(result.status).toBe(404);
    }
    expect(remote).not.toHaveBeenCalled();
    expect(db.select().from(todoItems).get()).toMatchObject({ id: itemId, orderIndex: 0, completed: 0 });
    db.delete(users).where(eq(users.id, owner)).run();
  });

  it('POST /api/admin/todo/sync/microsoft returns 401 without auth', async () => {
    const res = await testApp.request
      .post('/api/admin/todo/sync/microsoft')
      .send({});

    expect(res.status).toBe(401);
  });

  it('POST /api/admin/todo/sync/microsoft returns 403 without CSRF', async () => {
    const { sessionCookie } = await loginAdmin(testApp);

    const res = await testApp.request
      .post('/api/admin/todo/sync/microsoft')
      .set('Cookie', sessionCookie)
      .send({});

    expect(res.status).toBe(403);
  });

  it('POST /api/admin/todo/sync/microsoft triggers sync and returns result', async () => {
    const { sessionCookie, csrfToken } = await loginAdmin(testApp);
    const userId = getUserId();
    createOAuthAccount(userId);

    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      if (typeof url === 'string' && url.includes('/me/todo/lists') && !url.includes('/tasks')) {
        return Promise.resolve(
          mockListResponse([makeGraphTaskList({ id: 'route-list-1', displayName: 'Route Test' })]),
        );
      }
      if (typeof url === 'string' && url.includes('/tasks')) {
        return Promise.resolve(
          mockTaskResponse([makeGraphTask({ id: 'route-task-1', title: 'Route Task' })]),
        );
      }
      return Promise.resolve(new Response('Not Found', { status: 404 }));
    });

    const res = await testApp.request
      .post('/api/admin/todo/sync/microsoft')
      .set('Cookie', sessionCookie)
      .set(csrfHeader(csrfToken))
      .send({});

    expect(res.status).toBe(200);
    const body = res.body as Record<string, unknown>;
    expect(body['listsSynced']).toBe(1);
    expect(body['itemsSynced']).toBe(1);
  });

  it('GET /api/admin/todo/providers/microsoft/lists returns 401 without auth', async () => {
    const res = await testApp.request.get(
      '/api/admin/todo/providers/microsoft/lists',
    );

    expect(res.status).toBe(401);
  });

  it('GET /api/admin/todo/providers/microsoft/lists returns empty when no accounts', async () => {
    const { sessionCookie } = await loginAdmin(testApp);

    const res = await testApp.request
      .get('/api/admin/todo/providers/microsoft/lists')
      .set('Cookie', sessionCookie);

    expect(res.status).toBe(200);
    const body = res.body as Record<string, unknown>;
    expect(body['lists']).toEqual([]);
  });
});
