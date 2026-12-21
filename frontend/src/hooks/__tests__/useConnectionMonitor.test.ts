/**
 * @vitest-environment jsdom
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { OFFLINE_PROBE_MS, ONLINE_PROBE_MS, useConnectionMonitor } from '../useConnectionMonitor.js';

describe('useConnectionMonitor (#10)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  const flush = () => act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });

  it('reports an outage, keeps probing faster, and refreshes once on recovery', async () => {
    const onReconnect = vi.fn();
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    const { result } = renderHook(() => useConnectionMonitor({ enabled: true, onReconnect }));
    await flush();
    expect(fetchMock).toHaveBeenCalledWith('/readyz', expect.objectContaining({ cache: 'no-store' }));
    expect(result.current.online).toBe(true);

    fetchMock.mockRejectedValue(new TypeError('network down'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ONLINE_PROBE_MS);
    });
    expect(result.current.online).toBe(false);

    fetchMock.mockResolvedValue(new Response('{}', { status: 503 }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(OFFLINE_PROBE_MS);
    });
    expect(result.current.online).toBe(false);
    expect(onReconnect).not.toHaveBeenCalled();

    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(OFFLINE_PROBE_MS);
    });
    expect(result.current.online).toBe(true);
    expect(onReconnect).toHaveBeenCalledTimes(1);
  });

  it('does not probe while disabled (asleep)', async () => {
    renderHook(() => useConnectionMonitor({ enabled: false, onReconnect: vi.fn() }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ONLINE_PROBE_MS * 3);
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
