/**
 * @vitest-environment jsdom
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WidgetView } from '../../../state/dashboards.js';
import { SpotifyWidget } from '../SpotifyWidget.js';
import { ApiRequestError } from '../../../lib/apiClient.js';
import type * as SpotifyHooks from '../../../hooks/useSpotify.js';

const mocks = vi.hoisted(() => ({
  useNowPlaying: vi.fn(),
  useSpotifyStatus: vi.fn(),
  retry: vi.fn(),
}));

vi.mock('../../../hooks/useSpotify.js', async (importOriginal) => {
  const actual = await importOriginal<typeof SpotifyHooks>();
  const mutation = () => ({ mutate: vi.fn(), isPending: false });
  return {
    ...actual,
    useSpotifyStatus: mocks.useSpotifyStatus,
    useNowPlaying: mocks.useNowPlaying,
    useSpotifyDevices: () => ({ data: { devices: [] }, isFetching: false }),
    useSpotifyControls: () => ({
      play: mutation(),
      pause: mutation(),
      next: mutation(),
      previous: mutation(),
      volume: mutation(),
      transfer: mutation(),
    }),
  };
});

vi.mock('../../../hooks/useWidgetVisibility.js', () => ({ useWidgetVisibility: () => true }));

const widget: WidgetView = {
  id: 'w-spotify',
  type: 'spotify',
  orderIndex: 0,
  config: {},
};

function nowPlayingFails(error: Error) {
  mocks.useNowPlaying.mockReturnValue({
    data: undefined,
    error,
    isRefetching: false,
    refetch: mocks.retry,
  });
}

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  mocks.useSpotifyStatus.mockReturnValue({
    data: { connected: true },
    isLoading: false,
    isError: false,
  });
});

describe('SpotifyWidget playback errors (#72)', () => {
  it('offers Reconnect when the Spotify sign-in has expired', () => {
    nowPlayingFails(
      new ApiRequestError(400, {
        error: 'SPOTIFY_REAUTH_REQUIRED',
        message: 'Spotify sign-in expired. Reconnect Spotify in Settings.',
      }),
    );
    render(<SpotifyWidget widget={widget} />);

    expect(screen.getByRole('alert').textContent).toContain('Spotify sign-in expired');
    expect(screen.getByRole('link', { name: 'Reconnect' }).getAttribute('href')).toBe(
      '/settings?tab=integrations',
    );
  });

  it('offers Retry for other playback failures', () => {
    // A transient refresh failure (network, 5xx) must not ask the user to reconnect.
    nowPlayingFails(
      new ApiRequestError(400, {
        error: 'BAD_REQUEST',
        message: 'Spotify token refresh failed: fetch failed',
      }),
    );
    render(<SpotifyWidget widget={widget} />);

    expect(screen.getByRole('alert').textContent).toContain("Spotify isn't responding");
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(mocks.retry).toHaveBeenCalledOnce();
  });

  it('shows no banner when playback loads', () => {
    mocks.useNowPlaying.mockReturnValue({
      data: { isPlaying: false },
      error: null,
      isRefetching: false,
      refetch: mocks.retry,
    });
    render(<SpotifyWidget widget={widget} />);

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps a working player when a background status refetch fails', () => {
    mocks.useSpotifyStatus.mockReturnValue({
      data: { connected: true },
      isLoading: false,
      isError: true,
    });
    mocks.useNowPlaying.mockReturnValue({
      data: { isPlaying: false },
      error: null,
      isRefetching: false,
      refetch: mocks.retry,
    });
    render(<SpotifyWidget widget={widget} />);

    expect(screen.queryByText(/Couldn.t check your Spotify connection/)).toBeNull();
    expect(screen.getByText('Tap to open player')).toBeTruthy();
  });
});

describe('SpotifyWidget control names (#62)', () => {
  it('names every transport control and reports Play or Pause state', () => {
    mocks.useNowPlaying.mockReturnValue({
      data: { isPlaying: true, trackName: 'Song', artistName: 'Band', progressMs: 0, durationMs: 1000 },
      error: null,
      isRefetching: false,
      refetch: mocks.retry,
    });
    render(<SpotifyWidget widget={{ ...widget, config: { showAlbumArt: false } }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Open Spotify player' }));
    for (const name of ['Collapse player', 'Volume', 'Previous track', 'Pause', 'Next track', 'Browse music']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    const devices = screen.getByRole('button', { name: 'Devices' });
    expect(devices.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(devices);
    expect(devices.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Refresh devices' })).toBeTruthy();
  });
});

describe('SpotifyWidget compact opener (#120)', () => {
  it('is a native, named button that opens the player', () => {
    render(<SpotifyWidget widget={widget} />);

    const opener = screen.getByRole('button', { name: 'Open Spotify player' });
    expect(opener.tagName).toBe('BUTTON');
    expect(opener.getAttribute('type')).toBe('button');
    opener.focus();
    expect(document.activeElement).toBe(opener);

    fireEvent.click(opener);
    expect(screen.getByRole('button', { name: 'Collapse player' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open Spotify player' })).toBeNull();
  });

  it('retries playback without opening the player', () => {
    mocks.useNowPlaying.mockReturnValue({
      data: undefined,
      error: new Error('boom'),
      isRefetching: false,
      refetch: mocks.retry,
    });
    render(<SpotifyWidget widget={widget} />);

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(mocks.retry).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Open Spotify player' })).toBeTruthy();
  });
});
