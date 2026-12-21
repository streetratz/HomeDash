/**
 * @vitest-environment jsdom
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiClientModule from '../../../lib/apiClient.js';
import type { AppShortcutsConfig, ShortcutView, WidgetView } from '../../../state/dashboards.js';
import { AppShortcutsWidget } from '../AppShortcutsWidget.js';

const WIDGET_ID = '00000000-0000-4000-8000-000000000070';
const NOW = '2026-01-01T00:00:00.000Z';

function shortcut(id: string, name: string, url: string): ShortcutView {
  return {
    id,
    widgetInstanceId: WIDGET_ID,
    groupId: null,
    name,
    url,
    iconKey: null,
    iconUrl: null,
    pingEnabled: false,
    orderIndex: 0,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

function renderLinks(config: Partial<AppShortcutsConfig>, shortcuts: ShortcutView[]) {
  vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue({ groups: [], shortcuts });
  const widget: WidgetView = {
    id: WIDGET_ID,
    type: 'app_shortcuts',
    orderIndex: 0,
    config,
  };
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AppShortcutsWidget widget={widget} />
    </QueryClientProvider>,
  );
}

const ROUTER = shortcut('a', 'Router', 'http://192.168.1.1');
const PLEX = shortcut('b', 'Plex', 'https://plex.example.com');

describe('Links widget presets', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('list preset renders one row per link', async () => {
    renderLinks({ preset: 'list' }, [ROUTER, PLEX]);
    const list = await screen.findByTestId('links-list');
    const links = screen.getAllByRole('link');
    expect(list.querySelectorAll('li')).toHaveLength(2);
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      'http://192.168.1.1',
      'https://plex.example.com',
    ]);
  });

  it('hero preset renders only the first link with subtitle and gradient', async () => {
    renderLinks({ preset: 'hero', subtitle: 'Media server', background: 'gradient-ocean' }, [
      PLEX,
      ROUTER,
    ]);
    const hero = await screen.findByTestId('links-hero');
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(hero.getAttribute('href')).toBe('https://plex.example.com');
    expect(hero.textContent).toContain('Media server');
    expect(hero.style.background).toContain('linear-gradient');
  });

  it('hero preset ignores a background that is not a preset or hex colour', async () => {
    renderLinks({ preset: 'hero', background: 'url(https://evil.example/x.png)' }, [PLEX]);
    const hero = await screen.findByTestId('links-hero');
    expect(hero.getAttribute('style') ?? '').toBe('');
  });

  it('grid is the default preset', async () => {
    renderLinks({}, [ROUTER, PLEX]);
    expect(await screen.findByTestId('app-shortcuts-widget')).toBeTruthy();
  });

  it('hero preset switches to dark text on a light background', async () => {
    renderLinks({ preset: 'hero', background: '#ffffff' }, [PLEX]);
    const hero = await screen.findByTestId('links-hero');
    expect(screen.getByText('Plex').className).toContain('text-media ');
    expect(hero.querySelector('[aria-hidden].bg-media-fg\\/20')).not.toBeNull();
  });

  it('every preset links to a new tab with a screen-reader cue', async () => {
    renderLinks({ preset: 'list' }, [ROUTER]);
    const link = await screen.findByRole('link', { name: /Router.*opens in a new tab/ });
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('grid keeps an accessible name when labels are hidden', async () => {
    renderLinks({ preset: 'grid', showLabels: false }, [ROUTER]);
    expect(await screen.findByRole('link', { name: /^Router/ })).toBeTruthy();
  });
});
