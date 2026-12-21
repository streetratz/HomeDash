/** @vitest-environment jsdom */
import { act, cleanup, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WidgetActiveContext, usePolledQuery } from '../usePolledQuery.js';

const INTERVAL = 30_000;
const TEN_MINUTES = 10 * 60_000;

function Poller({ fetcher }: { fetcher: () => Promise<number> }) {
  usePolledQuery({ queryKey: ['poll'], queryFn: fetcher, refetchInterval: INTERVAL });
  return null;
}

function setup(active: boolean) {
  const fetcher = vi.fn(() => Promise.resolve(1));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = (isActive: boolean) => (
    <QueryClientProvider client={client}>
      <WidgetActiveContext.Provider value={isActive}>
        <Poller fetcher={fetcher} />
      </WidgetActiveContext.Provider>
    </QueryClientProvider>
  );
  const utils = render(view(active));
  return { fetcher, setActive: (next: boolean) => utils.rerender(view(next)) };
}

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe('usePolledQuery (#52)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('polls every interval while the tile is active', async () => {
    const { fetcher } = setup(true);
    await advance(TEN_MINUTES);
    // Initial fetch plus one per 30 s interval.
    expect(fetcher).toHaveBeenCalledTimes(1 + TEN_MINUTES / INTERVAL);
  });

  it('does not poll while the tile is inactive', async () => {
    const { fetcher } = setup(false);
    await advance(TEN_MINUTES);
    // Only the initial mount fetch.
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('refetches stale data immediately when the tile becomes active again', async () => {
    const { fetcher, setActive } = setup(true);
    await advance(0);
    expect(fetcher).toHaveBeenCalledTimes(1);

    setActive(false);
    await advance(INTERVAL * 3);
    expect(fetcher).toHaveBeenCalledTimes(1);

    setActive(true);
    await advance(0);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('does not refetch fresh data on a quick return', async () => {
    const { fetcher, setActive } = setup(true);
    await advance(0);
    setActive(false);
    await advance(INTERVAL / 3);
    setActive(true);
    await advance(0);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
