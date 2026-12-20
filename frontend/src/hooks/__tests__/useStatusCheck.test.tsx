/**
 * @vitest-environment jsdom
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import * as apiClientModule from '../../lib/apiClient.js';
import { useStatusCheck } from '../useStatusCheck.js';
import { SystemStatusWidget } from '../../components/widgets/SystemStatusWidget.js';

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return React.createElement(QueryClientProvider, { client }, children);
}

const services = [{ name: 'NAS', url: 'http://nas.lan', expectedStatus: 200, timeoutSeconds: 5 }];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('useStatusCheck', () => {
  it('sends the services list as the request body, not a pre-encoded string', async () => {
    const post = vi.spyOn(apiClientModule.apiClient, 'post').mockResolvedValue({ results: [] });
    renderHook(() => useStatusCheck(services, 60), { wrapper });
    await waitFor(() => expect(post).toHaveBeenCalled());
    expect(post).toHaveBeenCalledWith('/api/admin/status-check', { services });
  });
});

describe('SystemStatusWidget', () => {
  it('shows an error state with retry instead of loading forever', async () => {
    vi.spyOn(apiClientModule.apiClient, 'post').mockRejectedValue(new Error('400'));
    render(
      <SystemStatusWidget
        widget={{ id: 'w', type: 'system-status', orderIndex: 0, config: { services }, links: [] }}
      />,
      { wrapper },
    );
    expect(await screen.findByTestId('status-widget-error')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });
});
