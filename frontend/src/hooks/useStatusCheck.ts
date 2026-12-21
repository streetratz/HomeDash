/**
 * T033 (US7): useStatusCheck — TanStack Query hook for system status polling.
 */

import { usePolledQuery } from './usePolledQuery.js';
import { apiClient } from '../lib/apiClient.js';
import type { ServiceEntry, StatusCheckResult } from '../state/dashboards.js';

interface StatusCheckResponse {
  results: StatusCheckResult[];
}

/**
 * Polls POST /api/admin/status-check with the given services list.
 * Enabled only when services is non-empty.
 */
export function useStatusCheck(
  services: ServiceEntry[],
  pollIntervalSeconds: number,
  enabled = true,
) {
  return usePolledQuery<StatusCheckResponse>({
    queryKey: ['status-check', services],
    queryFn: async () => {
      return apiClient.post<StatusCheckResponse>('/api/admin/status-check', { services });
    },
    refetchInterval: pollIntervalSeconds * 1000,
    enabled: enabled && services.length > 0,
    staleTime: (pollIntervalSeconds * 1000) / 2,
  });
}
