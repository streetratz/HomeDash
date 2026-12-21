/**
 * @vitest-environment jsdom
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WidgetView } from '../../../state/dashboards.js';
import { DockerWidget } from '../DockerWidget.js';

const mocks = vi.hoisted(() => ({
  useDockerHosts: vi.fn(),
  useDockerContainers: vi.fn(),
}));

vi.mock('../../../hooks/useDocker.js', () => ({
  useDockerHosts: mocks.useDockerHosts,
  useDockerContainers: mocks.useDockerContainers,
  useDockerAction: () => ({ isPending: false, mutate: vi.fn() }),
  classifyDockerError: (error: unknown) => ({
    kind: 'unreachable',
    message: error instanceof Error ? error.message : 'offline',
  }),
}));

vi.mock('../../../state/bootstrap.js', () => ({
  useBootstrap: () => ({ user: { role: 'standard' } }),
}));

const widget: WidgetView = {
  id: 'widget-1',
  type: 'docker',
  orderIndex: 0,
  config: {},
};

const container = {
  id: 'container-1',
  name: 'watchtower',
  state: 'running' as const,
  status: 'Up 2 hours',
  image: 'containrrr/watchtower',
  ports: [],
  created: Math.floor(Date.now() / 1000) - 120,
};

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe('DockerWidget multi-host rendering', () => {
  it('keeps a single host visually unchanged without a host heading', () => {
    mocks.useDockerHosts.mockReturnValue({
      data: { hosts: [{ connectionId: 'host-a', name: 'Primary host' }] },
      isLoading: false,
      error: null,
    });
    mocks.useDockerContainers.mockReturnValue({
      data: { containers: [container] },
      isLoading: false,
      error: null,
    });

    render(<DockerWidget widget={widget} />);

    expect(screen.getByText('watchtower')).toBeTruthy();
    expect(screen.queryByText('Primary host')).toBeNull();
  });

  it('shows each host and keeps one host error isolated', () => {
    mocks.useDockerHosts.mockReturnValue({
      data: {
        hosts: [
          { connectionId: 'host-a', name: 'Primary host' },
          { connectionId: 'host-b', name: 'Garage host' },
        ],
      },
      isLoading: false,
      error: null,
    });
    mocks.useDockerContainers.mockImplementation(
      (_widgetInstanceId: string, connectionId: string) =>
        connectionId === 'host-a'
          ? { data: { containers: [container] }, isLoading: false, error: null }
          : { data: undefined, isLoading: false, error: new Error('connection refused') },
    );

    render(<DockerWidget widget={widget} />);

    expect(screen.getByText('Primary host')).toBeTruthy();
    expect(screen.getByText('Garage host')).toBeTruthy();
    expect(screen.getByText('watchtower')).toBeTruthy();
    expect(screen.getByText('Docker host unreachable')).toBeTruthy();
    expect(screen.getByText('connection refused')).toBeTruthy();
  });

  it('sorts running containers first before applying the item limit (#45)', () => {
    mocks.useDockerHosts.mockReturnValue({
      data: { hosts: [{ connectionId: 'host-a', name: 'Primary host' }] },
      isLoading: false,
      error: null,
    });
    mocks.useDockerContainers.mockReturnValue({
      data: {
        containers: [
          { ...container, id: 'c1', name: 'aaa-stopped', state: 'exited' as const },
          { ...container, id: 'c2', name: 'bbb-stopped', state: 'exited' as const },
          { ...container, id: 'c3', name: 'zzz-running' },
        ],
      },
      isLoading: false,
      error: null,
    });

    render(<DockerWidget widget={{ ...widget, config: { maxContainers: 1 } }} />);

    expect(screen.getByText('zzz-running')).toBeTruthy();
    expect(screen.queryByText('aaa-stopped')).toBeNull();
  });
});

describe('DockerWidget collapsible host groups (#27)', () => {
  function twoHosts() {
    mocks.useDockerHosts.mockReturnValue({
      data: {
        hosts: [
          { connectionId: 'host-a', name: 'Primary host' },
          { connectionId: 'host-b', name: 'Garage host' },
        ],
      },
      isLoading: false,
      error: null,
    });
    mocks.useDockerContainers.mockImplementation(
      (_widgetInstanceId: string, connectionId: string) =>
        connectionId === 'host-a'
          ? {
              data: {
                containers: [
                  container,
                  { ...container, id: 'c2', name: 'pihole' },
                  { ...container, id: 'c3', name: 'old-job', state: 'exited' as const },
                ],
              },
              isLoading: false,
              error: null,
            }
          : { data: undefined, isLoading: false, error: new Error('connection refused') },
    );
  }

  it('shows counts in each host header, including a failed host', () => {
    twoHosts();
    render(<DockerWidget widget={widget} />);

    const primary = screen.getByRole('button', { name: /Primary host/ });
    expect(primary.textContent).toContain('2 running');
    expect(primary.textContent).toContain('1 stopped');
    expect(screen.getByRole('button', { name: /Garage host/ }).textContent).toContain('Unavailable');
  });

  it('collapses to the header, expands again, and remembers the state per widget', () => {
    twoHosts();
    const { unmount } = render(<DockerWidget widget={widget} />);

    const primary = screen.getByRole('button', { name: /Primary host/ });
    expect(primary.getAttribute('aria-expanded')).toBe('true');
    const panel = document.getElementById(primary.getAttribute('aria-controls') ?? '');
    expect(panel?.hidden).toBe(false);

    fireEvent.click(primary);
    expect(primary.getAttribute('aria-expanded')).toBe('false');
    expect(panel?.hidden).toBe(true);
    expect(primary.textContent).toContain('2 running');

    unmount();
    render(<DockerWidget widget={widget} />);
    const again = screen.getByRole('button', { name: /Primary host/ });
    expect(again.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('button', { name: /Garage host/ }).getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(again);
    expect(again.getAttribute('aria-expanded')).toBe('true');
    expect(window.localStorage.getItem('homedash.docker.collapsed.widget-1')).toBeNull();
  });

  it('ignores corrupt stored state', () => {
    window.localStorage.setItem('homedash.docker.collapsed.widget-1', '{not json');
    twoHosts();
    render(<DockerWidget widget={widget} />);
    expect(screen.getByRole('button', { name: /Primary host/ }).getAttribute('aria-expanded')).toBe('true');
  });

  it('a single host has no collapsible header', () => {
    mocks.useDockerHosts.mockReturnValue({
      data: { hosts: [{ connectionId: 'host-a', name: 'Primary host' }] },
      isLoading: false,
      error: null,
    });
    mocks.useDockerContainers.mockReturnValue({ data: { containers: [container] }, isLoading: false, error: null });
    render(<DockerWidget widget={widget} />);
    expect(screen.queryByRole('button', { name: /Primary host/ })).toBeNull();
    expect(screen.getByText('1 total')).toBeTruthy();
  });
});
