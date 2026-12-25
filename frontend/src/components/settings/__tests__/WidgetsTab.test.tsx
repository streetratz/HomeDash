/**
 * @vitest-environment jsdom
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import type * as ReactRouterDom from 'react-router-dom';
import { WidgetsTab } from '../WidgetsTab.js';

const navigate = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof ReactRouterDom>()),
  useNavigate: () => navigate,
}));

function renderTab() {
  return render(
    <MemoryRouter initialEntries={['/settings?tab=widgets']}>
      <WidgetsTab />
    </MemoryRouter>,
  );
}

vi.mock('../../../state/adminDashboards.js', () => ({
  useAdminDashboards: () => ({
    data: [{ id: 'dashboard-1', name: 'Home' }],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('../../../state/dashboards.js', () => ({
  useDashboard: () => ({
    data: {
      placeholders: [
        { stableKey: 'tile-1', title: 'Network', widgets: [{ type: 'clock' }] },
        { stableKey: 'tile-2', title: null, widgets: [{ type: 'clock' }] },
      ],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('../../TileConfigDialog.js', () => ({
  TileConfigDialog: ({ placeholder }: { placeholder: { stableKey: string } | null }) =>
    placeholder ? <div role="dialog">editing {placeholder.stableKey}</div> : null,
}));

afterEach(() => {
  cleanup();
  navigate.mockReset();
});

describe('WidgetsTab', () => {
  it('opens a tile for configuration without the dashboard editor', () => {
    renderTab();

    fireEvent.click(screen.getByRole('button', { name: 'Configure Network' }));

    expect(screen.getByRole('dialog').textContent).toBe('editing tile-1');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('still routes layout changes to the dashboard editor', () => {
    renderTab();

    fireEvent.click(screen.getByRole('button', { name: 'Open Dashboard Editor' }));

    expect(navigate).toHaveBeenCalledWith('/', {
      state: { startDashboardEdit: true },
    });
  });
});
