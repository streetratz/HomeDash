/**
 * @vitest-environment jsdom
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WidgetView } from '../../../state/dashboards.js';
import type * as SonosHooks from '../../../hooks/useSonos.js';
import { SonosWidget } from '../SonosWidget.js';

vi.mock('../../../hooks/useSonos.js', async (importOriginal) => {
  const actual = await importOriginal<typeof SonosHooks>();
  const mutation = () => ({ mutate: vi.fn(), isPending: false });
  return {
    ...actual,
    useSonosStatus: () => ({ data: { connected: true }, isLoading: false, isError: false }),
    useSonosHouseholds: () => ({ data: { households: [{ id: 'hh-1' }] } }),
    useSonosGroups: () => ({
      data: {
        groups: [
          {
            id: 'g-1',
            name: 'Living Room',
            coordinatorId: 'p-1',
            playbackState: 'PLAYBACK_STATE_PLAYING',
            playerIds: ['p-1'],
          },
        ],
        players: [{ id: 'p-1', name: 'Living Room' }],
      },
    }),
    useSonosPlaybackState: () => ({
      data: { playbackState: 'PLAYBACK_STATE_PLAYING', positionMillis: 1000 },
    }),
    useSonosMetadata: () => ({
      data: {
        currentItem: {
          track: {
            name: 'Song',
            artist: { name: 'Artist' },
            album: { name: 'Album' },
            imageUrl: 'https://example.test/art.jpg',
            durationMillis: 200000,
          },
        },
      },
    }),
    useSonosGroupVolume: () => ({ data: { volume: 30, muted: false } }),
    useSonosControls: () => ({
      play: mutation(),
      pause: mutation(),
      next: mutation(),
      previous: mutation(),
      setGroupVolume: mutation(),
      setGroupMute: mutation(),
    }),
    useSonosModifyGroup: () => mutation(),
  };
});

const widget: WidgetView = { id: 'w-sonos', type: 'sonos', orderIndex: 0, config: {} };

function renderWidget() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <SonosWidget widget={widget} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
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
  vi.unstubAllGlobals();
});

describe('SonosWidget compact opener', () => {
  it('is a native, named, keyboard-focusable button that opens the controls', () => {
    renderWidget();

    const opener = screen.getByRole('button', { name: 'Open Sonos controls for Living Room' });
    // A native <button type="button"> activates on Enter and Space.
    expect(opener.tagName).toBe('BUTTON');
    expect(opener.getAttribute('type')).toBe('button');
    opener.focus();
    expect(document.activeElement).toBe(opener);

    fireEvent.click(opener);
    expect(screen.getByTitle('Collapse player')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Open Sonos controls/ })).toBeNull();
  });

  it('toggles playback without opening the controls', () => {
    renderWidget();

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByRole('button', { name: /Open Sonos controls/ })).toBeTruthy();
  });
});
