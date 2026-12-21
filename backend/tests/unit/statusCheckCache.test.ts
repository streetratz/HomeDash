import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STATUS_CHECK_CACHE_TTL_MS,
  clearStatusCheckCache,
  executeChecks,
} from '../../src/services/statusCheckService.js';

const svc = (name: string, url = 'http://nas.lan/health') => ({
  name,
  url,
  expectedStatus: 200,
  timeoutSeconds: 5,
});

describe('status check cache (#52)', () => {
  let fetchMock: ReturnType<typeof vi.fn<[], Promise<Response>>>;

  beforeEach(() => {
    clearStatusCheckCache();
    vi.useFakeTimers({ toFake: ['Date'] });
    fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 200 })));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('shares concurrent probes of the same target', async () => {
    const [a, b] = await Promise.all([executeChecks([svc('A')]), executeChecks([svc('B')])]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a[0]).toMatchObject({ name: 'A', status: 'up' });
    expect(b[0]).toMatchObject({ name: 'B', status: 'up' });
  });

  it('reuses a result within the TTL and re-probes after it', async () => {
    await executeChecks([svc('A')]);
    vi.setSystemTime(Date.now() + STATUS_CHECK_CACHE_TTL_MS - 1);
    await executeChecks([svc('A')]);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.setSystemTime(Date.now() + 2);
    await executeChecks([svc('A')]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('keys on url, expected status and timeout', async () => {
    await executeChecks([
      svc('A'),
      svc('B', 'http://router.lan/'),
      { ...svc('C'), expectedStatus: 204 },
      { ...svc('D'), timeoutSeconds: 10 },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});
