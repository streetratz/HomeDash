import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { _resetEnvCache } from '../../src/config/env.js';
import { browseFolders } from '../../src/services/photoService.js';

const originalPhotosDir = process.env['PHOTOS_DIR'];
let root: string;

describe('browseFolders containment', () => {
  beforeEach(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'homedash-photos-')));
    fs.mkdirSync(path.join(root, 'photos', 'holidays'), { recursive: true });
    fs.mkdirSync(path.join(root, 'photos-private', 'secret-album'), { recursive: true });
    process.env['PHOTOS_DIR'] = path.join(root, 'photos');
    _resetEnvCache();
  });

  afterEach(() => {
    if (originalPhotosDir === undefined) delete process.env['PHOTOS_DIR'];
    else process.env['PHOTOS_DIR'] = originalPhotosDir;
    _resetEnvCache();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('lists subfolders inside the photos directory', () => {
    expect(browseFolders().directories).toEqual(['holidays']);
  });

  it('refuses a sibling directory that shares the base path prefix', () => {
    const result = browseFolders('../photos-private');
    expect(result.directories).toEqual([]);
    expect(result.currentPath).toBe(path.join(root, 'photos'));
  });
});
