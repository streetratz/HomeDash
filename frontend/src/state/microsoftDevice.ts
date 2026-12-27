import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient.js';
import { calendarKeys } from './calendarHooks.js';
import { todoKeys } from './todoHooks.js';

const device = '/api/admin/microsoft/device/';
type Challenge = {
  id: string;
  userCode: string;
  verificationUri: string;
  expiresAt: number;
  retryMs: number;
};
type Result =
  | { status: 'pending'; retryMs: number }
  | { status: 'connected' | 'declined' | 'expired' | 'failed' | 'cancelled' };

export function useMicrosoftDevice(reconnectId?: string) {
  const client = useQueryClient();
  const start = useMutation({
    gcTime: 0,
    mutationFn: () => apiClient.post<Challenge>(device + 'start', { reconnectId }),
  });
  const poll = useMutation({
    gcTime: 0,
    mutationFn: ({ id, cancel }: { id: string; cancel?: boolean }) =>
      apiClient.post<Result>(device + 'poll', { id, cancel }),
    onSuccess: (result) => {
      if (result.status !== 'connected') return;
      void client.invalidateQueries({ queryKey: calendarKeys.oauthAccounts });
      void client.invalidateQueries({ queryKey: calendarKeys.sources });
      void client.invalidateQueries({ queryKey: todoKeys.microsoftLists });
    },
  });
  return { start, poll };
}
