/**
 * @vitest-environment jsdom
 */
import { lazy } from 'react';
import { Box } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { WidgetRenderer } from '../WidgetRenderer.js';
import { widgetRegistry, type WidgetDisplayProps } from '../widgets/registry.js';

const TYPE = 'lazy_test';

function register(load: () => Promise<{ default: React.ComponentType<WidgetDisplayProps> }>) {
  widgetRegistry.set(TYPE, {
    type: TYPE,
    displayName: 'Lazy Test',
    description: '',
    category: 'essentials',
    icon: Box,
    defaultConfig: {},
    DisplayComponent: lazy(load),
    ConfigFormComponent: null,
  });
}

const widget = { id: 'w-1', type: TYPE, orderIndex: 0, config: {} };

afterEach(() => {
  widgetRegistry.delete(TYPE);
  vi.restoreAllMocks();
});

describe('WidgetRenderer lazy widgets (#50)', () => {
  it('shows a tile skeleton until the widget chunk loads', async () => {
    let resolve!: (m: { default: React.ComponentType<WidgetDisplayProps> }) => void;
    register(() => new Promise((r) => (resolve = r)));
    render(<WidgetRenderer widget={widget} />);
    expect(screen.getByTestId('widget-skeleton')).toBeTruthy();
    resolve({ default: () => <p>loaded widget</p> });
    expect(await screen.findByText('loaded widget')).toBeTruthy();
    expect(screen.queryByTestId('widget-skeleton')).toBeNull();
  });

  it('offers a page reload when the widget chunk is stale', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const reload = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, reload });
    register(() =>
      Promise.reject(new TypeError('Failed to fetch dynamically imported module: /a.js')),
    );
    render(<WidgetRenderer widget={widget} />);
    expect(await screen.findByText(/HomeDash was updated/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reload/ }));
    expect(reload).toHaveBeenCalledOnce();
  });
});
