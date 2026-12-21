import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Migrated widgets must use contrast-tested theme tokens (#81): no raw palette
 * colours, no legacy status-* tokens and no opacity-dimmed text.
 */

const root = path.resolve(__dirname, '../../src/components');
const files = [
  'widgets/PiholeWidget.tsx',
  'widgets/UnifiWidget.tsx',
  'widgets/StocksWidget.tsx',
  'widgets/DockerWidget.tsx',
  'widgets/TodoWidget.tsx',
  'ClockStrip.tsx',
  'widgets/SpotifyWidget.tsx',
  'widgets/SonosWidget.tsx',
  'widgets/WeatherWidget.tsx',
  'sonos/BrowsePanel.tsx',
  'sonos/DesktopNowPlaying.tsx',
  'sonos/FavoritesGrid.tsx',
  'sonos/FullScreenSonos.tsx',
  'sonos/LibraryItemsView.tsx',
  'sonos/LibraryTab.tsx',
  'sonos/MarqueeText.tsx',
  'sonos/MobileNowPlaying.tsx',
  'sonos/PlayActionMenu.tsx',
  'sonos/QueuePanel.tsx',
  'sonos/RoomCard.tsx',
  'sonos/SonosArtworkFrame.tsx',
  'sonos/SonosFavoritesTabs.tsx',
  'sonos/SonosRightPanel.tsx',
  'sonos/SpotifyBrowseTabs.tsx',
  'sonos/browseShared.tsx',
].map((name) => [name, fs.readFileSync(path.join(root, name), 'utf8')] as const);

const palette =
  'red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone';
const rawPalette = new RegExp(
  `\\b(?:text|bg|border|ring|ring-offset|outline|divide|shadow|decoration|placeholder|caret|accent|fill|stroke|from|to|via)-(?:${palette})-\\d{2,3}\\b`,
  'g',
);
const rawWhiteBlack = /\b(?:text|bg|border|ring|divide|outline)-(?:white|black)\b/g;
const arbitraryColour = /-\[(?:#|rgb|hsl)/g;
const legacyStatus = /\bstatus-(?:success|warning|danger|info|purple|cyan)\b/g;
const dimmedText = /\btext-(?:muted-foreground|foreground|white)\/\d+\b/g;

describe('Widget colour usage', () => {
  it.each(files)('%s uses theme tokens instead of raw palette colours', (_name, source) => {
    expect(source.match(rawPalette) ?? []).toEqual([]);
    expect(source.match(rawWhiteBlack) ?? []).toEqual([]);
    expect(source.match(arbitraryColour) ?? []).toEqual([]);
  });

  it.each(files)('%s has no legacy status-* tokens', (_name, source) => {
    expect(source.match(legacyStatus) ?? []).toEqual([]);
  });

  it.each(files)('%s has no opacity-dimmed text', (_name, source) => {
    // Decorative, aria-hidden glyphs may be dimmed; readable text may not.
    const readable = source.split('\n').filter((line) => !line.includes('aria-hidden'));
    expect(readable.flatMap((line) => line.match(dimmedText) ?? [])).toEqual([]);
  });
});
