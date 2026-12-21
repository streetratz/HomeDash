/**
 * #120: compact Spotify and Sonos tiles keep their album art inside tall,
 * narrow tiles, and the Spotify opener is a named, keyboard-reachable button.
 */
import type { Locator, Page } from '@playwright/test';
import { test, expect, expectApiOk } from './support/admin.js';

const ART = '/e2e-media-art.png';
// 2x2 grey PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVQI12NkYGBgYmJiYGBgYGBgAAAEDgABXzvZqgAAAABJRU5ErkJggg==',
  'base64',
);

async function mockMedia(page: Page) {
  await page.route(`**${ART}`, (route) => route.fulfill({ contentType: 'image/png', body: PNG }));
  await page.route('**/api/spotify/status', (route) => route.fulfill({ json: { connected: true } }));
  await page.route('**/api/spotify/now-playing', (route) =>
    route.fulfill({
      json: {
        isPlaying: false,
        trackName: 'Song',
        artistName: 'Band',
        albumName: 'Album',
        albumArtUrl: ART,
        progressMs: 0,
        durationMs: 180000,
        activeDevice: null,
      },
    }),
  );
  await page.route('**/api/spotify/devices', (route) => route.fulfill({ json: { devices: [] } }));
  await page.route('**/api/sonos/status', (route) => route.fulfill({ json: { connected: true } }));
  await page.route('**/api/sonos/households', (route) => route.fulfill({ json: { households: [{ id: 'hh' }] } }));
  await page.route('**/api/sonos/households/hh/groups', (route) =>
    route.fulfill({
      json: {
        householdId: 'hh',
        groups: [{ id: 'g1', name: 'Living Room', coordinatorId: 'p1', playbackState: 'PLAYBACK_STATE_PAUSED', playerIds: ['p1'] }],
        players: [{ id: 'p1', name: 'Living Room' }],
      },
    }),
  );
  await page.route('**/api/sonos/groups/g1/playback', (route) =>
    route.fulfill({ json: { playbackState: 'PLAYBACK_STATE_PAUSED', positionMillis: 0 } }),
  );
  await page.route('**/api/sonos/groups/g1/metadata', (route) =>
    route.fulfill({
      json: { currentItem: { track: { name: 'Song', artist: { name: 'Band' }, album: { name: 'Album' }, imageUrl: ART } } },
    }),
  );
  await page.route('**/api/sonos/groups/g1/volume', (route) => route.fulfill({ json: { volume: 20, muted: false } }));
}

/** The art fits inside the tile, and focusing Play does not scroll the tile sideways. */
async function expectArtFits(tile: Locator) {
  const art = tile.locator('img').first();
  await expect(art).toBeVisible();
  const [artBox, tileBox] = await Promise.all([art.boundingBox(), tile.boundingBox()]);
  expect(artBox!.width).toBeLessThanOrEqual(tileBox!.width);
  expect(artBox!.x).toBeGreaterThanOrEqual(tileBox!.x - 0.5);
  expect(artBox!.x + artBox!.width).toBeLessThanOrEqual(tileBox!.x + tileBox!.width + 0.5);
  expect(Math.abs(artBox!.width - artBox!.height)).toBeLessThan(1);

  await tile.getByRole('button', { name: 'Play', exact: true }).focus();
  const scrolled = await tile.evaluate((root) =>
    [root, ...root.querySelectorAll<HTMLElement>('*')].some((el) => el.scrollLeft !== 0),
  );
  expect(scrolled).toBe(false);
}

test('compact media tiles keep art inside tall tiles in light and dark', async ({ page, csrfToken }) => {
  const headers = { 'x-csrf-token': csrfToken };
  const created = await page.request.post('/api/admin/dashboards', {
    headers,
    data: { name: 'Media compact' },
  });
  await expectApiOk(created, 'Create dashboard');
  const dashboard = (await created.json()) as { id: string };
  const previous = (await (await page.request.get('/api/user/preferences')).json()) as {
    themeMode?: 'light' | 'dark';
  };
  const spotifyKey = crypto.randomUUID();
  const sonosKey = crypto.randomUUID();

  try {
    await expectApiOk(
      await page.request.put(`/api/admin/dashboards/${dashboard.id}/layout`, {
        headers,
        data: {
          placeholders: [
            { stableKey: spotifyKey, x: 0, y: 0, w: 2, h: 6, widgets: [{ type: 'spotify', orderIndex: 0, configJson: '{}' }] },
            { stableKey: sonosKey, x: 2, y: 0, w: 2, h: 6, widgets: [{ type: 'sonos_music', orderIndex: 0, configJson: '{}' }] },
          ],
        },
      }),
      'Save layout',
    );
    await mockMedia(page);

    for (const theme of ['light', 'dark'] as const) {
      await expectApiOk(
        await page.request.put('/api/user/preferences', {
          headers,
          data: { webDashboardId: dashboard.id, mobileDashboardId: dashboard.id, themeMode: theme },
        }),
        `Set ${theme} theme`,
      );
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.goto('/');

      const spotify = page.getByTestId(`placeholder-${spotifyKey}`);
      const sonos = page.getByTestId(`placeholder-${sonosKey}`);
      await expectArtFits(spotify);
      await expectArtFits(sonos);

      const opener = spotify.getByRole('button', { name: 'Open Spotify player' });
      await opener.focus();
      await page.keyboard.press('Enter');
      await expect(spotify.getByRole('button', { name: 'Collapse player' })).toBeVisible();
    }
  } finally {
    await page.request.put('/api/user/preferences', {
      headers,
      data: {
        webDashboardId: null,
        mobileDashboardId: null,
        ...(previous.themeMode ? { themeMode: previous.themeMode } : {}),
      },
    });
    await page.request.delete(`/api/admin/dashboards/${dashboard.id}`, { headers });
  }
});
