/**
 * Shared location search (#73) for weather-related settings forms.
 */

import { useCallback, useState } from 'react';
import { apiClient } from '../lib/apiClient.js';

export interface GeoResult {
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
}

export const MIN_GEOCODE_QUERY = 2;

/** `City, Region, Country`, or `City, Country` when there is no region. */
export function formatGeoName(loc: GeoResult): string {
  return loc.admin1 ? `${loc.name}, ${loc.admin1}, ${loc.country}` : `${loc.name}, ${loc.country}`;
}

export function useGeocodeSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);

  const search = useCallback(async () => {
    const q = query.trim();
    if (q.length < MIN_GEOCODE_QUERY) return;
    setSearching(true);
    try {
      const json = await apiClient.get<{ results?: GeoResult[] }>(
        `/api/geocode?name=${encodeURIComponent(q)}`,
      );
      setResults(json.results ?? []);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }, [query]);

  const reset = useCallback(() => {
    setResults([]);
    setQuery('');
  }, []);

  const canSearch = !searching && query.trim().length >= MIN_GEOCODE_QUERY;

  return { query, setQuery, results, searching, canSearch, search, reset };
}
