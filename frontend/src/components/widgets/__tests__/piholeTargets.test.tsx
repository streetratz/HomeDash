/**
 * @vitest-environment jsdom
 *
 * #64 — the Pi-hole disable-duration tray uses named, minimum-size targets.
 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WidgetView } from '../../../state/dashboards.js';

vi.mock('../../../state/bootstrap.js', () => ({
  useBootstrap: () => ({ user: { role: 'admin' } }),
}));
vi.mock('../../../state/publicWidgets.js', () => ({
  usePublicWidgetSnapshot: () => ({ data: undefined, isLoading: false, isError: false }),
}));
vi.mock('../../../state/piholeHooks.js', () => ({
  usePiholeConfig: () => ({ data: { pollIntervalSec: 30 }, error: null }),
  usePiholeStats: () => ({
    data: {
      totalQueries: 100,
      blockedQueries: 10,
      percentBlocked: 10,
      domainsOnBlocklist: 1000,
      uniqueClients: 3,
      blocking: 'enabled',
      timer: null,
    },
    isLoading: false,
    isError: false,
  }),
  usePiholeSystemHealth: () => ({ data: undefined, isLoading: false, isError: false }),
  usePiholeSetBlocking: () => ({ isPending: false, mutate: vi.fn() }),
}));

const { PiholeWidget } = await import('../PiholeWidget.js');

const widget: WidgetView = {
  id: '00000000-0000-4000-8000-000000000064',
  type: 'pihole',
  orderIndex: 0,
  config: { sections: ['controls'] },
};

describe('Pi-hole duration tray targets', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('names the cancel control and gives every option a touch target', () => {
    const view = render(<PiholeWidget widget={widget} />);
    fireEvent.click(view.getByRole('button', { name: 'Disable' }));

    const tray = view.getByRole('group', { name: 'Disable blocking for' });
    const buttons = Array.from(tray.querySelectorAll('button'));
    expect(buttons.length).toBeGreaterThan(1);
    for (const button of buttons) {
      expect(button.className).toContain('touch-target');
    }

    fireEvent.click(view.getByRole('button', { name: 'Cancel' }));
    expect(view.queryByRole('group', { name: 'Disable blocking for' })).toBeNull();
    expect(view.getByRole('button', { name: 'Disable' })).toBeTruthy();
  });
});
