/**
 * T041 (US8): useWeather — TanStack Query hook for weather data.
 */

import { useQuery } from '@tanstack/react-query';
import type { WeatherResponse } from '../state/dashboards.js';
import { useAuthMe } from '../state/bootstrap.js';

/** Where the coordinates come from; logged-out viewers can only read saved, public ones. */
export type PublicDataScope = { kind: 'widget'; widgetId: string } | { kind: 'screensaver' };

export function publicScopePath(scope: PublicDataScope): string {
  return scope.kind === 'widget' ? `widgets/${encodeURIComponent(scope.widgetId)}` : 'screensaver';
}

/**
 * Fetches weather for the given coordinates when signed in, or via the scoped
 * public route otherwise. Polls at the given interval.
 */
export function useWeather(
  latitude: number | undefined,
  longitude: number | undefined,
  temperatureUnit: 'C' | 'F' = 'C',
  scope: PublicDataScope,
  pollIntervalMinutes = 15,
  enabled = true,
) {
  const auth = useAuthMe();
  const authenticated = auth.isSuccess && !!auth.data;
  const scopeKey = scope.kind === 'widget' ? scope.widgetId : scope.kind;
  return useQuery<WeatherResponse>({
    queryKey: ['weather', authenticated ? 'user' : `public:${scopeKey}`, latitude, longitude, temperatureUnit],
    queryFn: async () => {
      const params = new URLSearchParams({
        lat: String(latitude),
        lon: String(longitude),
        unit: temperatureUnit,
      });
      const url = authenticated
        ? `/api/weather?${params.toString()}`
        : `/api/public/weather/${publicScopePath(scope)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Weather request failed: ${res.status}`);
      return (await res.json()) as WeatherResponse;
    },
    refetchInterval: pollIntervalMinutes * 60 * 1000,
    enabled: enabled && latitude != null && longitude != null && !auth.isLoading,
    staleTime: 5 * 60 * 1000,
  });
}
