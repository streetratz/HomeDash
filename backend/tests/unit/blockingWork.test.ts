import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { createTestApp, type TestApp } from '../helpers/http.js';
import { getDb } from '../../src/db/drizzle.js';
import { placeholderBreakpointLayouts, users } from '../../src/db/schema/index.js';
import { createGroup, getGroup, listGroups } from '../../src/services/groupService.js';
import { addGroupMember } from '../../src/services/membershipService.js';
import { createDashboard, updateLayout } from '../../src/services/dashboardService.js';
import {
  createSource,
  getManifest,
  scanSource,
  updateSource,
} from '../../src/services/photoService.js';

let app: TestApp;
beforeAll(async () => {
  app = await createTestApp();
});
afterAll(async () => {
  await app.close();
});

describe('listGroups bulk queries (#54)', () => {
  it('returns the same permissions and member counts as getGroup', () => {
    const now = new Date().toISOString();
    const userId = crypto.randomUUID();
    getDb()
      .insert(users)
      .values({
        id: userId,
        username: `bulk-${userId}`,
        displayName: 'Bulk',
        role: 'standard',
        passwordHash: 'x',
        createdAt: now,
        updatedAt: now,
      })
      .run();
    const custom = createGroup({
      name: `Bulk ${userId}`,
      permissions: [
        { category: 'dashboards', level: 'manage' },
        { category: 'widgets', level: 'view' },
      ],
    });
    addGroupMember(custom.id, userId);

    const listed = listGroups();
    const listedCustom = listed.find((g) => g.id === custom.id);
    expect(listedCustom?.memberCount).toBe(1);
    expect(listedCustom?.permissions).toHaveLength(2);
    for (const group of listed) {
      const single = getGroup(group.id);
      expect(group.memberCount).toBe(single.memberCount);
      expect(group.permissions).toEqual(expect.arrayContaining(single.permissions));
      expect(group.permissions).toHaveLength(single.permissions.length);
    }
  });
});

describe('breakpoint layout upsert (#54)', () => {
  it('updates an existing breakpoint row in place instead of duplicating it', () => {
    const dashboard = createDashboard({ name: `Upsert ${crypto.randomUUID()}` });
    const placeholder = (x: number) => ({
      stableKey: 'ph-1',
      x: 0,
      y: 0,
      w: 4,
      h: 4,
      layouts: { sm: { x, y: 1, w: 2, h: 2 }, xs: { x: 0, y: 0, w: 1, h: 1 } },
    });

    updateLayout(dashboard.id, [placeholder(1)]);
    const view = updateLayout(dashboard.id, [placeholder(3)]);
    const phId = view.placeholders[0]!.id;

    const rows = getDb()
      .select()
      .from(placeholderBreakpointLayouts)
      .where(eq(placeholderBreakpointLayouts.placeholderId, phId))
      .all();
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.breakpoint === 'sm')).toMatchObject({ x: 3, y: 1, w: 2, h: 2 });
  });
});

describe('async coalesced photo scan (#54)', () => {
  let root: string;
  afterEach(() => {
    vi.restoreAllMocks();
    if (root) fs.rmSync(root, { recursive: true, force: true });
  });

  it('walks the folder asynchronously and shares one walk between concurrent scans', async () => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'homedash-scan-')));
    fs.mkdirSync(path.join(root, 'album'));
    fs.writeFileSync(path.join(root, 'a.jpg'), '');
    fs.writeFileSync(path.join(root, 'album', 'b.png'), '');
    fs.writeFileSync(path.join(root, 'notes.txt'), '');

    const source = await createSource('Scan', 'folder', { path: root, recursive: true });
    const readdirSync = vi.spyOn(fs, 'readdirSync');
    const readdir = vi.spyOn(fs.promises, 'readdir');

    const [first, second] = await Promise.all([scanSource(source.id), scanSource(source.id)]);

    expect(first).toBe(second);
    expect(first.images).toEqual(['a.jpg', path.join('album', 'b.png')]);
    expect(readdir).toHaveBeenCalledTimes(2); // root + album, once
    expect(readdirSync).not.toHaveBeenCalled();
    expect((await getManifest(source.id)).total).toBe(2);
  });

  it('does not reuse or store a scan of the old folder after the folder changes', async () => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'homedash-scan-')));
    fs.mkdirSync(path.join(root, 'old'));
    fs.mkdirSync(path.join(root, 'new'));
    fs.writeFileSync(path.join(root, 'old', 'old.jpg'), '');
    fs.writeFileSync(path.join(root, 'new', 'new.jpg'), '');

    const source = await createSource('Moved', 'folder', { path: path.join(root, 'old') });
    const oldScan = scanSource(source.id);
    updateSource(source.id, { config: { path: path.join(root, 'new') } });
    const newScan = scanSource(source.id);

    expect(newScan).not.toBe(oldScan);
    expect((await oldScan).images).toEqual(['old.jpg']);
    expect((await newScan).images).toEqual(['new.jpg']);
    expect((await getManifest(source.id)).images).toEqual(['new.jpg']);
  });
});
