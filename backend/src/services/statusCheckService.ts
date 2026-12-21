/**
 * T031 (US7): Status check service — performs HTTP health checks against
 * configured LAN services and returns up/down/unknown results.
 */

export interface ServiceCheckInput {
  name: string;
  url: string;
  expectedStatus: number;
  timeoutSeconds: number;
}

export interface StatusCheckResult {
  name: string;
  url: string;
  status: 'up' | 'down' | 'unknown';
  responseTimeMs: number | null;
  checkedAt: string;
  error?: string;
}

/**
 * Several open tabs polling the same services would each probe every target.
 * Results are shared for a short TTL, and concurrent requests for the same
 * target share one in-flight probe (#52).
 */
export const STATUS_CHECK_CACHE_TTL_MS = 15_000;
const STATUS_CHECK_CACHE_MAX = 200;

interface CacheEntry {
  expiresAt: number;
  result: Promise<StatusCheckResult>;
}

const cache = new Map<string, CacheEntry>();

function cacheKey(svc: ServiceCheckInput): string {
  return JSON.stringify([svc.url, svc.expectedStatus, svc.timeoutSeconds]);
}

function cachedCheck(svc: ServiceCheckInput): Promise<StatusCheckResult> {
  const now = Date.now();
  const key = cacheKey(svc);
  const hit = cache.get(key);
  if (hit && hit.expiresAt > now) return hit.result;

  if (hit) cache.delete(key);
  for (const [k, entry] of cache) {
    if (cache.size < STATUS_CHECK_CACHE_MAX && entry.expiresAt > now) break;
    cache.delete(k);
  }

  // checkOne never rejects; the TTL starts when the probe settles so a slow
  // target is not re-probed while its first check is still running.
  const entry: CacheEntry = { expiresAt: Number.POSITIVE_INFINITY, result: checkOne(svc) };
  cache.set(key, entry);
  void entry.result.then(() => {
    entry.expiresAt = Date.now() + STATUS_CHECK_CACHE_TTL_MS;
  });
  return entry.result;
}

/** Test hook: forget all cached results. */
export function clearStatusCheckCache(): void {
  cache.clear();
}

/**
 * Execute health checks against a list of services in parallel.
 * Uses native fetch() with AbortSignal.timeout for cancellation.
 */
export async function executeChecks(services: ServiceCheckInput[]): Promise<StatusCheckResult[]> {
  return Promise.all(
    services.map(async (svc) => ({ ...(await cachedCheck(svc)), name: svc.name })),
  );
}

async function checkOne(svc: ServiceCheckInput): Promise<StatusCheckResult> {
  const checkedAt = new Date().toISOString();
  const start = performance.now();

  try {
    const res = await fetch(svc.url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(svc.timeoutSeconds * 1000),
    });

    const responseTimeMs = Math.round(performance.now() - start);
    const status = res.status === svc.expectedStatus ? 'up' : 'down';

    return {
      name: svc.name,
      url: svc.url,
      status,
      responseTimeMs,
      checkedAt,
      ...(status === 'down' ? { error: `Expected ${svc.expectedStatus}, got ${res.status}` } : {}),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';

    // No HTTP response arrived (refused, DNS failure, timeout), so there is no response time.
    return {
      name: svc.name,
      url: svc.url,
      status: 'down',
      responseTimeMs: null,
      checkedAt,
      error: message,
    };
  }
}
