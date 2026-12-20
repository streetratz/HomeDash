/**
 * 069 (#41): Dashboard icon proxy.
 *
 * Icons come from a commit-pinned upstream and are cached on disk under
 * HOMEDASH_DATA_DIR/icon-cache, so browsers never contact a third party and
 * icons keep rendering offline once cached. Content at a pinned commit never
 * changes, which makes the cache permanent and responses immutable.
 */

import fs from 'node:fs';
import path from 'node:path';
import { getDataSubDir } from '../config/dataDir.js';
import { AppError, ErrorCode, Errors } from '../lib/errors.js';

export const ICON_UPSTREAM_COMMIT = 'a3b1928ca23eb004d33577c7473474aeb0d58bef';
const UPSTREAM_BASE = `https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons@${ICON_UPSTREAM_COMMIT}`;
const ICON_NAME = /^[a-z0-9][a-z0-9-]{0,99}$/;
const MAX_ICON_BYTES = 1024 * 1024;
const MAX_INDEX_BYTES = 4 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const FETCH_TIMEOUT_MS = 10_000;

let indexCache: Set<string> | null = null;
let indexInFlight: Promise<Set<string>> | null = null;
const iconInFlight = new Map<string, Promise<Buffer | null>>();

function cacheDir(): string {
  const dir = path.resolve(getDataSubDir('icon-cache'), ICON_UPSTREAM_COMMIT);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Cache path for a validated icon name, confined to the cache directory. */
function cachedIconFile(name: string): string {
  const dir = cacheDir();
  const file = path.resolve(dir, `${name}.png`);
  if (!file.startsWith(dir + path.sep)) throw Errors.notFound('Icon not found');
  return file;
}

function writeAtomic(file: string, data: Buffer | string): void {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

async function fetchBounded(url: string, maxBytes: number): Promise<Buffer | null> {
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Icon upstream responded with ${res.status}`);
  const declared = Number(res.headers.get('content-length') ?? 0);
  if (declared > maxBytes) throw new Error('Icon upstream response too large');
  const body = Buffer.from(await res.arrayBuffer());
  if (body.length > maxBytes) throw new Error('Icon upstream response too large');
  return body;
}

export function isValidIconName(name: string): boolean {
  return ICON_NAME.test(name);
}

async function loadIndex(): Promise<Set<string>> {
  if (indexCache) return indexCache;
  if (indexInFlight) return indexInFlight;

  indexInFlight = (async () => {
    const file = path.join(cacheDir(), 'index.json');
    let names: string[];
    if (fs.existsSync(file)) {
      names = JSON.parse(fs.readFileSync(file, 'utf8')) as string[];
    } else {
      const body = await fetchBounded(`${UPSTREAM_BASE}/tree.json`, MAX_INDEX_BYTES);
      if (!body) throw new Error('Icon index not found upstream');
      const tree = JSON.parse(body.toString('utf8')) as { png?: unknown };
      names = (Array.isArray(tree.png) ? tree.png : [])
        .filter((f): f is string => typeof f === 'string' && f.endsWith('.png'))
        .map((f) => f.slice(0, -4))
        .filter(isValidIconName);
      writeAtomic(file, JSON.stringify(names));
    }
    indexCache = new Set(names);
    return indexCache;
  })().finally(() => {
    indexInFlight = null;
  });
  return indexInFlight;
}

/** Selectable icon names: base icons only, without -dark/-light variants. */
export async function listDashboardIcons(): Promise<string[]> {
  let index: Set<string>;
  try {
    index = await loadIndex();
  } catch {
    throw new AppError(ErrorCode.INTERNAL, 'The icon catalogue is not available right now.', 502);
  }
  return [...index].filter((n) => !n.endsWith('-dark') && !n.endsWith('-light')).sort();
}

/**
 * Returns the PNG for `name`, from disk or fetched once from the pinned
 * upstream. Only names in the upstream index are fetched, which bounds the
 * outbound requests an anonymous caller can trigger.
 */
export async function getDashboardIcon(name: string): Promise<Buffer> {
  if (!isValidIconName(name)) throw Errors.notFound('Icon not found');

  const file = cachedIconFile(name);
  if (fs.existsSync(file)) return fs.readFileSync(file);

  let index: Set<string>;
  try {
    index = await loadIndex();
  } catch {
    throw Errors.notFound('Icon not found');
  }
  if (!index.has(name)) throw Errors.notFound('Icon not found');

  let pending = iconInFlight.get(name);
  if (!pending) {
    pending = (async () => {
      const body = await fetchBounded(`${UPSTREAM_BASE}/png/${name}.png`, MAX_ICON_BYTES);
      if (!body || !body.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) return null;
      writeAtomic(file, body);
      return body;
    })().finally(() => iconInFlight.delete(name));
    iconInFlight.set(name, pending);
  }

  let icon: Buffer | null;
  try {
    icon = await pending;
  } catch {
    icon = null;
  }
  if (!icon) throw Errors.notFound('Icon not found');
  return icon;
}

/** Test hook: forget the in-memory index so a new data dir is re-read. */
export function resetDashboardIconIndex(): void {
  indexCache = null;
  indexInFlight = null;
  iconInFlight.clear();
}
