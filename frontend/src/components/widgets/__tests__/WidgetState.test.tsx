/**
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { WidgetState } from '../WidgetState.js';

afterEach(cleanup);

describe('WidgetState', () => {
  it('announces loading politely without an action', () => {
    render(<WidgetState kind="loading" message="Loading tasks…" />);
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.getAttribute('data-widget-state')).toBe('loading');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders errors as alerts with a working Retry that locks while retrying', () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <WidgetState
        kind="error"
        message="Couldn’t load tasks"
        detail="Upstream down"
        onRetry={onRetry}
      />,
    );
    expect(screen.getByRole('alert').textContent).toContain('Upstream down');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(<WidgetState kind="error" message="Couldn’t load tasks" onRetry={onRetry} retrying />);
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Retrying…' });
    expect(button.disabled).toBe(true);
  });

  it('renders a link action for unconfigured states and a button when there is no href', () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <WidgetState
        kind="unconfigured"
        message="Spotify isn’t connected"
        action={{ label: 'Open Settings', href: '/settings?tab=integrations' }}
      />,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('link', { name: 'Open Settings' }).getAttribute('href')).toBe(
      '/settings?tab=integrations',
    );

    rerender(
      <WidgetState kind="empty" message="No links yet" action={{ label: 'Add link', onClick }} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add link' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('uses a compact block instead of filling the tile when fill is false', () => {
    render(<WidgetState kind="empty" message="No containers found" fill={false} testId="s" />);
    const el = screen.getByTestId('s');
    expect(el.className).toContain('min-h-28');
    expect(el.className).not.toContain('h-full');
  });
});
