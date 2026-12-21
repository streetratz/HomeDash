/**
 * Visibility-aware polling for widget data (#52).
 *
 * `PlaceholderWidget` provides `WidgetActiveContext`: a tile is active while
 * the tab is visible, the tile is on screen and the screensaver is off.
 * Anything rendered outside a tile (settings, the screensaver itself) is
 * always active.
 *
 * `usePolledQuery` is `useQuery` with `refetchInterval` paused while the
 * tile is inactive. When the tile becomes active again, data older than one
 * interval is refetched immediately instead of waiting a full interval.
 */

import { createContext, useContext, useEffect, useRef } from 'react';
import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
  type UseQueryResult,
} from '@tanstack/react-query';

export const WidgetActiveContext = createContext(true);

export function useWidgetActive(): boolean {
  return useContext(WidgetActiveContext);
}

type PolledQueryOptions<TData, TKey extends QueryKey> = Omit<
  UseQueryOptions<TData, Error, TData, TKey>,
  'refetchInterval' | 'enabled'
> & {
  /** Poll period in ms while the tile is active; `false` disables polling. */
  refetchInterval: number | false;
  enabled?: boolean;
};

export function usePolledQuery<TData, TKey extends QueryKey = QueryKey>(
  options: PolledQueryOptions<TData, TKey>,
): UseQueryResult<TData, Error> {
  const active = useWidgetActive();
  const { refetchInterval, enabled = true } = options;
  const query = useQuery({
    ...options,
    enabled,
    refetchInterval: active ? refetchInterval : false,
  });

  const latest = useRef({ query, refetchInterval, enabled });
  useEffect(() => {
    latest.current = { query, refetchInterval, enabled };
  });

  const wasActive = useRef(active);
  useEffect(() => {
    const resumed = active && !wasActive.current;
    wasActive.current = active;
    if (!resumed) return;
    const { query: q, refetchInterval: interval, enabled: on } = latest.current;
    if (!on || interval === false || q.isFetching) return;
    if (Date.now() - q.dataUpdatedAt >= interval) void q.refetch();
  }, [active]);

  return query;
}
