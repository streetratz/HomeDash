/**
 * @vitest-environment jsdom
 *
 * #75: Table-driven render smoke test for every widget in `widgetRegistry`.
 *
 * Each widget's DisplayComponent is rendered through the real query hooks with
 * `apiClient` stubbed by a path → reply map, in four states:
 *
 *   loading — the widget's data endpoint never resolves
 *   error   — the widget's data endpoint rejects with an ApiRequestError
 *   empty   — a realistic "nothing to show" response or unconfigured config
 *   data    — a small realistic fixture
 *
 * A state that cannot occur for a widget is recorded as `na('reason')` so the
 * table documents coverage explicitly. Every rendered state also asserts that
 * the WidgetErrorBoundary crash path was not hit, that no console.error was
 * emitted, and that no unmocked API path was requested.
 */

import { QueryClient, QueryClientProvider, timeoutManager } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError, apiClient } from '../../../lib/apiClient.js';
import type { LinkView, WidgetView } from '../../../state/dashboards.js';
import { WidgetErrorBoundary } from '../../WidgetErrorBoundary.js';
import { widgetRegistry } from '../registry.js';

// The Web Playback SDK injects a third-party script; not exercisable in jsdom.
vi.mock('../../../hooks/useSpotifyPlayer.js', () => ({
  useSpotifyPlayer: () => ({ deviceId: null, ready: false, error: null }),
}));

// ── Harness ──────────────────────────────────────────────────────────────────

const NOW = new Date('2026-06-15T09:30:00.000Z');
const ISO_NOW = NOW.toISOString();

type Reply = { data: unknown } | { error: ApiRequestError } | 'pending';
type Routes = Record<string, Reply>;

const ok = (data: unknown): Reply => ({ data });
const fail = (status: number, error: string, message: string): Reply => ({
  error: new ApiRequestError(status, { error, message }),
});
const PENDING: Reply = 'pending';
const UPSTREAM_DOWN = fail(502, 'UPSTREAM_UNAVAILABLE', 'upstream unavailable');

const BASE_ROUTES: Routes = {
  '/api/public/bootstrap': ok({
    firstRunRequired: false,
    shell: null,
    deviceContext: 'web',
    dashboard: null,
  }),
  '/api/auth/me': ok({
    user: {
      id: 'user-1',
      username: 'admin',
      displayName: 'Admin',
      role: 'admin',
      isAdmin: true,
      groupIds: [],
      permissions: [],
    },
    csrfToken: 'csrf-token',
  }),
};

interface ApiStub {
  unhandled: string[];
  pendingHits: string[];
}

function installApi(routes: Routes): ApiStub {
  const stub: ApiStub = { unhandled: [], pendingHits: [] };
  const table: Routes = { ...BASE_ROUTES, ...routes };
  const handler =
    (method: string) =>
    (path: string): Promise<unknown> => {
      const key = path.split('?')[0] ?? path;
      const reply = table[key];
      if (reply === undefined) {
        stub.unhandled.push(`${method} ${path}`);
        return Promise.reject(
          new ApiRequestError(404, { error: 'NOT_FOUND', message: `unmocked ${path}` }),
        );
      }
      if (reply === 'pending') {
        stub.pendingHits.push(key);
        return new Promise(() => {});
      }
      if ('error' in reply) return Promise.reject(reply.error);
      return Promise.resolve(structuredClone(reply.data));
    };
  for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
    vi.spyOn(apiClient, method).mockImplementation(handler(method.toUpperCase()) as never);
  }
  return stub;
}

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class IntersectionObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

const widgetId = (type: string) => `widget-${type}`;

// Some hooks hard-code `retry: 3` with exponential backoff (2s/4s/8s), which a
// test QueryClient's defaults cannot override. Cases that opt in via
// `collapseRetryBackoff` run those backoff sleeps immediately. The provider is
// installed once because switching providers after use logs a console.error.
let collapseRetryBackoff = false;
timeoutManager.setTimeoutProvider({
  setTimeout: (callback, delay) =>
    setTimeout(
      callback,
      collapseRetryBackoff && delay !== undefined && delay >= 1000 && delay <= 30_000 ? 0 : delay,
    ),
  clearTimeout: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
  setInterval: (callback, delay) => setInterval(callback, delay),
  clearInterval: (id) => clearInterval(id as ReturnType<typeof setInterval>),
});

// ── Table types ──────────────────────────────────────────────────────────────

type StateName = 'loading' | 'error' | 'empty' | 'data';
const STATES: readonly StateName[] = ['loading', 'error', 'empty', 'data'];

interface StateCase {
  /** Merged over the registry's defaultConfig. */
  config?: Record<string, unknown>;
  links?: LinkView[];
  routes?: Routes;
  /** Run the hook's own retry backoff sleeps immediately (see timeoutManager above). */
  collapseRetryBackoff?: boolean;
  assert: () => void;
}

interface NotApplicable {
  na: string;
}

const na = (reason: string): NotApplicable => ({ na: reason });

type WidgetCase = Record<StateName, StateCase | NotApplicable>;

const text = (matcher: string | RegExp) => expect(screen.getByText(matcher)).toBeTruthy();
const absent = (matcher: string | RegExp) => expect(screen.queryByText(matcher)).toBeNull();
const spinner = () =>
  expect(document.querySelector('.animate-spin, .animate-pulse')).not.toBeNull();

const STATELESS = 'Stateless: renders synchronously from config, no fetch';

// ── Fixtures ─────────────────────────────────────────────────────────────────

const link = (id: string, title: string, url: string): LinkView => ({
  id,
  orderIndex: 0,
  title,
  url,
  iconKey: null,
  iconOverrideKey: null,
});

const calendarSource = {
  id: 'src-1',
  oauthAccountId: null,
  type: 'ical',
  name: 'Family',
  url: 'https://calendar.example/family.ics',
  fileName: null,
  color: '#3b82f6',
  syncIntervalSeconds: 900,
  lastSyncAt: ISO_NOW,
  lastSyncError: null,
  enabled: true,
  createdAt: ISO_NOW,
  updatedAt: ISO_NOW,
};

const calendarEvent = {
  id: 'evt-1',
  sourceId: 'src-1',
  providerEventId: 'p-1',
  title: 'Dentist appointment',
  description: null,
  location: 'Main St Clinic',
  startAt: new Date(NOW.getTime() + 2 * 3_600_000).toISOString(),
  endAt: new Date(NOW.getTime() + 3 * 3_600_000).toISOString(),
  startTz: null,
  endTz: null,
  isAllDay: false,
  isPrivate: false,
  recurrenceRule: null,
  calendarName: 'Family',
};

const todoList = {
  id: 'list-1',
  userId: 'user-1',
  name: 'Groceries',
  color: '#22c55e',
  providerType: 'local',
  providerListId: null,
  oauthAccountId: null,
  caldavAccountId: null,
  lastSyncedAt: null,
  createdAt: ISO_NOW,
  updatedAt: ISO_NOW,
};

const todoItem = {
  id: 'item-1',
  listId: 'list-1',
  title: 'Buy oat milk',
  notes: null,
  dueDate: null,
  priority: 0,
  completed: 0,
  completedAt: null,
  orderIndex: 0,
  providerItemId: null,
  createdAt: ISO_NOW,
  updatedAt: ISO_NOW,
};

const piholeConfig = {
  id: 'pihole-cfg',
  widgetInstanceId: widgetId('pihole'),
  baseUrl: 'http://pi.hole',
  pollIntervalSec: 30,
  hasToken: true,
};

const unifiConfig = {
  configured: true,
  widgetInstanceId: widgetId('unifi'),
  baseUrl: 'https://unifi.lan',
  pollIntervalSec: 60,
  hasCredentials: true,
};

const stocksGroups = [
  {
    id: 'grp-1',
    name: 'US Tech',
    currency: 'USD',
    tickers: [
      { symbol: 'AAPL', lots: [{ purchasePrice: 150, quantity: 10, tradeDate: '2025-01-02' }] },
    ],
  },
];

const statusServices = [
  { name: 'Plex', url: 'http://plex.lan', expectedStatus: 200, timeoutSeconds: 5 },
];
const weatherLocation = { latitude: -33.87, longitude: 151.21 };

const sonosConnected: Routes = {
  '/api/sonos/status': ok({ mode: 'cloud', connected: true }),
  '/api/sonos/households': ok({ households: [{ id: 'hh-1' }] }),
  '/api/sonos/households/hh-1/groups': ok({
    householdId: 'hh-1',
    groups: [
      {
        id: 'grp-1',
        name: 'Living Room',
        coordinatorId: 'player-1',
        playbackState: 'PLAYBACK_STATE_PAUSED',
        playerIds: ['player-1'],
      },
    ],
    players: [{ id: 'player-1', name: 'Living Room' }],
  }),
  '/api/sonos/groups/grp-1/volume': ok({ volume: 25, muted: false }),
};

const spotifyConnected: Routes = {
  '/api/spotify/status': ok({ connected: true, displayName: 'Sam' }),
  '/api/spotify/devices': ok({ devices: [] }),
};

const calendarEventsPath = `/api/user/calendar/widgets/${widgetId('calendar')}/events`;
const shortcutsPath = `/api/app-shortcuts/${widgetId('app_shortcuts')}/shortcuts`;
const stocksPath = `/api/stocks/${widgetId('stocks')}/quotes`;
const pihole = (kind: 'config' | 'stats' | 'system') => `/api/pihole/${kind}/${widgetId('pihole')}`;
const unifi = (kind: 'config' | 'stats') => `/api/unifi/${kind}/${widgetId('unifi')}`;

// ── The table ────────────────────────────────────────────────────────────────

const WIDGET_CASES: Record<string, WidgetCase> = {
  links_list: {
    loading: na(STATELESS),
    error: na(STATELESS),
    empty: { links: [], assert: () => text('No links configured.') },
    data: {
      links: [link('l1', 'Router admin', 'http://192.168.1.1')],
      assert: () => {
        text('Router admin');
        expect(screen.getByRole('link').getAttribute('href')).toBe('http://192.168.1.1');
      },
    },
  },

  clock: {
    loading: na(STATELESS),
    error: na(
      'Stateless; an invalid timezone falls back to local time (covered in ClockWidget.test.tsx)',
    ),
    empty: {
      config: { format: '24h', showSeconds: false },
      assert: () => {
        expect(screen.getByTestId('clock-time').textContent).toMatch(/\d{1,2}:\d{2}/);
        expect(screen.queryByTestId('clock-timezone')).toBeNull();
      },
    },
    data: {
      config: { format: '24h', showSeconds: false, timezone: 'Asia/Tokyo' },
      assert: () => {
        expect(screen.getByTestId('clock-time').textContent).toMatch(/18:30/);
        expect(screen.getByTestId('clock-timezone').textContent).toBe('Asia/Tokyo');
        expect(screen.getByTestId('clock-date').textContent).toMatch(/15/);
      },
    },
  },

  markdown: {
    loading: na(STATELESS),
    error: na(STATELESS),
    empty: { config: { content: '   ' }, assert: () => text('No content configured') },
    data: {
      config: { content: '# Chores\n\n- **Bins** out on Monday' },
      assert: () => {
        expect(screen.getByRole('heading', { name: 'Chores' })).toBeTruthy();
        text('Bins');
      },
    },
  },

  iframe: {
    loading: na(STATELESS),
    error: {
      config: { url: 'javascript:alert(1)' },
      assert: () => {
        text('Configure a URL to open');
        expect(screen.queryByRole('link')).toBeNull();
      },
    },
    empty: { config: { url: '' }, assert: () => text('Configure a URL to open') },
    data: {
      config: { url: 'https://grafana.example.com/d/home' },
      assert: () => {
        text('grafana.example.com');
        expect(screen.getByRole('link').getAttribute('href')).toBe(
          'https://grafana.example.com/d/home',
        );
      },
    },
  },

  single_link: {
    loading: na(STATELESS),
    error: na(STATELESS),
    empty: {
      assert: () => {
        text('Configure URL');
        expect(screen.queryByRole('link')).toBeNull();
      },
    },
    data: {
      config: { url: 'https://plex.example.com', label: 'Plex', subtitle: 'Media server' },
      assert: () => {
        text('Plex');
        text('Media server');
        expect(screen.getByRole('link').getAttribute('href')).toBe('https://plex.example.com');
      },
    },
  },

  system_status: {
    loading: {
      config: { services: statusServices },
      routes: { '/api/admin/status-check': PENDING },
      assert: () => text('Checking…'),
    },
    error: {
      config: { services: statusServices },
      routes: { '/api/admin/status-check': UPSTREAM_DOWN },
      assert: () => {
        expect(screen.getByRole('alert').textContent).toMatch(/Couldn.t check services/);
        expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
      },
    },
    empty: { config: { services: [] }, assert: () => text('No services configured') },
    data: {
      config: { services: statusServices },
      routes: {
        '/api/admin/status-check': ok({
          results: [{ name: 'Plex', status: 'up', responseTimeMs: 42, checkedAt: ISO_NOW }],
        }),
      },
      assert: () => {
        text('Plex');
        text('42ms');
        expect(screen.getByLabelText('up')).toBeTruthy();
      },
    },
  },

  weather: {
    loading: {
      config: weatherLocation,
      routes: { '/api/weather': PENDING },
      assert: () => text('Loading weather…'),
    },
    error: {
      config: weatherLocation,
      routes: { '/api/weather': UPSTREAM_DOWN },
      assert: () => text('Weather unavailable'),
    },
    empty: { assert: () => text('No location configured') },
    data: {
      config: { ...weatherLocation, locationName: 'Sydney' },
      routes: {
        '/api/weather': ok({
          temperature: 21.6,
          temperatureUnit: 'C',
          weatherCode: 2,
          humidity: 64,
          windSpeed: 12,
          precipitation: 0,
          isDay: true,
          timestamp: ISO_NOW,
          fetchedAt: ISO_NOW,
        }),
      },
      assert: () => {
        text('22°');
        text('Partly cloudy');
        text('Sydney');
      },
    },
  },

  calendar: {
    loading: {
      config: { sourceIds: ['src-1'] },
      routes: { '/api/user/calendar/sources': ok([calendarSource]), [calendarEventsPath]: PENDING },
      assert: () => {
        spinner();
        absent('No upcoming events');
      },
    },
    error: {
      config: { sourceIds: ['src-1'] },
      routes: {
        '/api/user/calendar/sources': ok([calendarSource]),
        [calendarEventsPath]: UPSTREAM_DOWN,
      },
      assert: () => {
        text('Calendar unavailable');
        expect(screen.getByRole('button', { name: /Retry/ })).toBeTruthy();
      },
    },
    empty: {
      config: { sourceIds: ['src-1'] },
      routes: { '/api/user/calendar/sources': ok([calendarSource]), [calendarEventsPath]: ok([]) },
      assert: () => text('No upcoming events'),
    },
    data: {
      config: { sourceIds: ['src-1'] },
      routes: {
        '/api/user/calendar/sources': ok([calendarSource]),
        [calendarEventsPath]: ok([calendarEvent]),
      },
      assert: () => {
        text('Dentist appointment');
        absent('No upcoming events');
      },
    },
  },

  todo: {
    loading: {
      config: { selectedListIds: ['list-1'] },
      routes: {
        '/api/admin/todo/lists': ok([todoList]),
        '/api/admin/todo/lists/list-1/items': PENDING,
      },
      assert: () => text('Loading tasks…'),
    },
    error: {
      config: { selectedListIds: ['list-1'] },
      routes: {
        '/api/admin/todo/lists': ok([todoList]),
        '/api/admin/todo/lists/list-1/items': UPSTREAM_DOWN,
      },
      assert: () => text('Failed to load tasks'),
    },
    empty: {
      config: { selectedListIds: ['list-1'] },
      routes: {
        '/api/admin/todo/lists': ok([todoList]),
        '/api/admin/todo/lists/list-1/items': ok([]),
      },
      assert: () => text('No tasks yet'),
    },
    data: {
      config: { selectedListIds: ['list-1'] },
      routes: {
        '/api/admin/todo/lists': ok([todoList]),
        '/api/admin/todo/lists/list-1/items': ok([todoItem]),
      },
      assert: () => {
        text('Buy oat milk');
        absent('No tasks yet');
      },
    },
  },

  docker: {
    loading: {
      routes: { '/api/docker/hosts': PENDING },
      assert: () => spinner(),
    },
    error: {
      routes: {
        '/api/docker/hosts': fail(
          502,
          'DOCKER_ENDPOINT_UNREACHABLE',
          'connect ECONNREFUSED 10.0.0.5:2375',
        ),
      },
      assert: () => {
        text('Docker host unreachable');
        text('connect ECONNREFUSED 10.0.0.5:2375');
      },
    },
    empty: {
      routes: {
        '/api/docker/hosts': ok({ hosts: [{ connectionId: 'conn-1', name: 'NAS' }] }),
        '/api/docker/containers': ok({ containers: [] }),
      },
      assert: () => text('No containers found'),
    },
    data: {
      routes: {
        '/api/docker/hosts': ok({ hosts: [{ connectionId: 'conn-1', name: 'NAS' }] }),
        '/api/docker/containers': ok({
          containers: [
            {
              id: 'c1',
              name: 'watchtower',
              state: 'running',
              status: 'Up 2 hours',
              image: 'containrrr/watchtower',
              ports: [],
              created: Math.floor(NOW.getTime() / 1000) - 7200,
            },
          ],
        }),
      },
      assert: () => {
        text('watchtower');
        text('1 running');
      },
    },
  },

  photo_frame: {
    loading: {
      config: { sourceId: 'photos-1', shuffle: false },
      routes: { '/api/photos/manifest': PENDING },
      assert: () => text('Loading photos…'),
    },
    // Finding (#75): the widget has no error UI. A failed manifest fetch leaves
    // `isLoading: !manifest` true, so the tile keeps showing the loading state.
    error: {
      config: { sourceId: 'photos-1', shuffle: false },
      routes: { '/api/photos/manifest': UPSTREAM_DOWN },
      assert: () => {
        expect(screen.queryByRole('img')).toBeNull();
        absent('No images found in source');
      },
    },
    empty: {
      config: { sourceId: 'photos-1', shuffle: false },
      routes: {
        '/api/photos/manifest': ok({
          sourceId: 'photos-1',
          images: [],
          total: 0,
          scannedAt: ISO_NOW,
        }),
      },
      assert: () => text('No images found in source'),
    },
    data: {
      config: { sourceId: 'photos-1', shuffle: false, showCaption: true },
      routes: {
        '/api/photos/manifest': ok({
          sourceId: 'photos-1',
          images: ['holiday/beach.jpg'],
          total: 1,
          scannedAt: ISO_NOW,
        }),
      },
      assert: () => {
        const img = screen.getByRole('img', { name: 'beach' });
        expect(img.getAttribute('src')).toBe(
          '/api/photos/serve?sourceId=photos-1&key=holiday%2Fbeach.jpg',
        );
        text('beach');
      },
    },
  },

  spotify: {
    loading: {
      routes: { '/api/spotify/status': PENDING },
      assert: () => {
        spinner();
        absent(/Connect your Spotify account/);
      },
    },
    // No distinct error UI: a failed status check is treated as "not connected".
    error: {
      routes: { '/api/spotify/status': UPSTREAM_DOWN },
      assert: () => text(/Connect your Spotify account/),
    },
    empty: {
      routes: { ...spotifyConnected, '/api/spotify/now-playing': ok({ isPlaying: false }) },
      assert: () => text('Tap to open player'),
    },
    data: {
      routes: {
        ...spotifyConnected,
        '/api/spotify/now-playing': ok({
          isPlaying: false,
          trackName: 'Harvest Moon',
          artistName: 'Neil Young',
          albumName: 'Harvest Moon',
          albumArtUrl: null,
          progressMs: 1000,
          durationMs: 300_000,
        }),
      },
      assert: () => {
        text(/Harvest Moon\s+·\s+Neil Young/);
        absent('Tap to open player');
      },
    },
  },

  app_shortcuts: {
    loading: {
      routes: { [shortcutsPath]: PENDING },
      assert: () => text('Loading…'),
    },
    // No distinct error UI: a failed fetch renders the empty state.
    error: {
      routes: { [shortcutsPath]: UPSTREAM_DOWN },
      assert: () => text('No shortcuts yet'),
    },
    empty: {
      routes: { [shortcutsPath]: ok({ groups: [], shortcuts: [] }) },
      assert: () => {
        text('No shortcuts yet');
        text('Open widget settings to add shortcuts');
      },
    },
    data: {
      routes: {
        [shortcutsPath]: ok({
          groups: [],
          shortcuts: [
            {
              id: 'sc-1',
              widgetInstanceId: widgetId('app_shortcuts'),
              groupId: null,
              name: 'Home Assistant',
              url: 'http://ha.lan:8123',
              iconKey: null,
              iconUrl: null,
              pingEnabled: false,
              orderIndex: 0,
              createdAt: ISO_NOW,
              updatedAt: ISO_NOW,
            },
          ],
        }),
      },
      assert: () => {
        text('Home Assistant');
        expect(screen.getByRole('link').getAttribute('href')).toBe('http://ha.lan:8123');
      },
    },
  },

  pihole: {
    loading: {
      routes: {
        [pihole('config')]: ok(piholeConfig),
        [pihole('stats')]: PENDING,
        [pihole('system')]: PENDING,
      },
      assert: () => {
        spinner();
        absent('Configure Pi-hole in widget settings');
      },
    },
    error: {
      collapseRetryBackoff: true,
      routes: {
        [pihole('config')]: ok(piholeConfig),
        [pihole('stats')]: UPSTREAM_DOWN,
        [pihole('system')]: UPSTREAM_DOWN,
      },
      assert: () => text('Failed to reach Pi-hole'),
    },
    empty: {
      routes: {
        [pihole('config')]: fail(404, 'NOT_FOUND', 'Pi-hole not configured'),
        [pihole('stats')]: fail(404, 'NOT_FOUND', 'Pi-hole not configured'),
        [pihole('system')]: fail(404, 'NOT_FOUND', 'Pi-hole not configured'),
      },
      assert: () => text('Configure Pi-hole in widget settings'),
    },
    data: {
      routes: {
        [pihole('config')]: ok(piholeConfig),
        [pihole('stats')]: ok({
          totalQueries: 12_345,
          blockedQueries: 2_100,
          percentBlocked: 17.01,
          domainsOnBlocklist: 150_000,
          uniqueClients: 9,
          blocking: 'enabled',
          timer: null,
        }),
        [pihole('system')]: ok({
          cpu: 12.5,
          memory: 40.2,
          load: [0.1, 0.2, 0.3],
          temp: 48.3,
          uptime: 86_400,
        }),
      },
      assert: () => {
        text('Total Queries');
        text('12.3K');
        text('17.0%');
        text('48.3°C');
      },
    },
  },

  sonos_music: {
    loading: {
      routes: { '/api/sonos/status': PENDING },
      assert: () => expect(screen.getAllByText('Loading Sonos').length).toBeGreaterThan(0),
    },
    // No distinct error UI: a failed status check is treated as "not connected".
    error: {
      routes: { '/api/sonos/status': UPSTREAM_DOWN },
      assert: () => text(/Connect your Sonos account/),
    },
    empty: {
      routes: {
        ...sonosConnected,
        '/api/sonos/groups/grp-1/playback': ok({ playbackState: 'PLAYBACK_STATE_IDLE' }),
        '/api/sonos/groups/grp-1/metadata': ok({}),
      },
      assert: () => text('Tap to open player'),
    },
    data: {
      routes: {
        ...sonosConnected,
        '/api/sonos/groups/grp-1/playback': ok({
          playbackState: 'PLAYBACK_STATE_PAUSED',
          positionMillis: 1000,
        }),
        '/api/sonos/groups/grp-1/metadata': ok({
          currentItem: {
            track: {
              name: 'Harvest Moon',
              artist: { name: 'Neil Young' },
              album: { name: 'Harvest Moon' },
              durationMillis: 300_000,
            },
          },
        }),
      },
      assert: () => {
        text(/Harvest Moon\s+·\s+Neil Young/);
        absent('Tap to open player');
      },
    },
  },

  stocks: {
    loading: {
      config: { groups: stocksGroups, displayCurrency: 'USD' },
      routes: { [stocksPath]: PENDING },
      assert: () => {
        spinner();
        absent('Portfolio Total');
      },
    },
    error: {
      config: { groups: stocksGroups, displayCurrency: 'USD' },
      routes: { [stocksPath]: UPSTREAM_DOWN },
      assert: () => text('Failed to load stock data'),
    },
    empty: {
      config: { groups: [] },
      routes: {
        [stocksPath]: ok({
          quotes: [],
          fxRates: {},
          displayCurrency: 'USD',
          timestamp: NOW.getTime(),
        }),
      },
      assert: () => text('Add stock tickers in widget settings to get started.'),
    },
    data: {
      config: { groups: stocksGroups, displayCurrency: 'USD', displayMode: 'expanded' },
      routes: {
        [stocksPath]: ok({
          quotes: [
            {
              symbol: 'AAPL',
              price: 190,
              change: 2,
              changePercent: 1.06,
              high: 191,
              low: 187,
              open: 188,
              previousClose: 188,
              timestamp: NOW.getTime(),
            },
          ],
          fxRates: {},
          displayCurrency: 'USD',
          timestamp: NOW.getTime(),
        }),
      },
      assert: () => {
        text('Portfolio Total');
        text('AAPL');
        text('US$190.00');
      },
    },
  },

  unifi: {
    loading: {
      routes: { [unifi('config')]: ok(unifiConfig), [unifi('stats')]: PENDING },
      assert: () => text('Loading network data...'),
    },
    error: {
      routes: { [unifi('config')]: ok(unifiConfig), [unifi('stats')]: UPSTREAM_DOWN },
      assert: () => text('Failed to connect to UniFi controller'),
    },
    empty: {
      routes: { [unifi('config')]: ok({ configured: false }) },
      assert: () => text('UniFi not configured'),
    },
    data: {
      routes: {
        [unifi('config')]: ok(unifiConfig),
        [unifi('stats')]: ok({
          clients: { total: 0, wired: 0, wireless: 0 },
          gateway: null,
          devices: [],
          wan: {
            ip: '203.0.113.7',
            ipv6: [],
            gateway: '203.0.113.1',
            uptime: 86_400,
            rxBytes: 0,
            txBytes: 0,
            rxRate: 1_000_000,
            txRate: 250_000,
            monthlyRx: 0,
            monthlyTx: 0,
            isp: 'Aussie Broadband',
            ispDomain: null,
          },
          wifi: [],
          ips: { enabled: false, totalBlocked: 0 },
          health: { cpu: null, mem: null, temp: null, uptime: null, version: null },
        }),
      },
      assert: () => {
        text('Aussie Broadband');
        text('203.0.113.7');
      },
    },
  },
};

// ── Tests ────────────────────────────────────────────────────────────────────

let consoleErrors: unknown[][] = [];

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
  vi.stubGlobal('ResizeObserver', ResizeObserverMock);
  vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);
  vi.stubGlobal('matchMedia', (media: string) => ({
    matches: false,
    media,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  consoleErrors = [];
  vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    consoleErrors.push(args);
  });
});

afterEach(() => {
  cleanup();
  collapseRetryBackoff = false;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('widget smoke table', () => {
  it('covers every registered widget type and documents every state', () => {
    expect(Object.keys(WIDGET_CASES).sort()).toEqual([...widgetRegistry.keys()].sort());
    for (const [type, cases] of Object.entries(WIDGET_CASES)) {
      for (const state of STATES) {
        const entry = cases[state];
        if ('na' in entry) expect(entry.na, `${type}.${state}`).not.toBe('');
      }
    }
  });
});

describe.each([...widgetRegistry.values()].map((def) => [def.type, def] as const))(
  '%s widget',
  (type, def) => {
    const cases = WIDGET_CASES[type];
    const applicable = STATES.filter((state) => cases && !('na' in cases[state]));

    it.each(applicable)('renders the %s state', async (state) => {
      const testCase = cases![state] as StateCase;
      const api = installApi(testCase.routes ?? {});
      collapseRetryBackoff = testCase.collapseRetryBackoff ?? false;
      const widget: WidgetView = {
        id: widgetId(type),
        type,
        orderIndex: 0,
        config: { ...def.defaultConfig, ...testCase.config },
        links: testCase.links ?? [],
      };
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false, retryDelay: 0 }, mutations: { retry: false } },
      });
      const { DisplayComponent } = def;

      render(
        <QueryClientProvider client={queryClient}>
          <WidgetErrorBoundary widgetLabel={def.displayName} resetKey="smoke">
            <DisplayComponent widget={widget} />
          </WidgetErrorBoundary>
        </QueryClientProvider>,
      );

      if (Object.values(testCase.routes ?? {}).includes(PENDING)) {
        // Assert the loading UI while the request is in flight, not a pre-fetch transient.
        await waitFor(() => expect(api.pendingHits.length).toBeGreaterThan(0));
      }
      await waitFor(testCase.assert);

      expect(screen.queryByText(`${def.displayName} couldn't load`)).toBeNull();
      expect(api.unhandled).toEqual([]);
      expect(consoleErrors).toEqual([]);
      queryClient.clear();
    });
  },
);
