/**
 * @vitest-environment jsdom
 */

import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const rotation = {
  currentUrl: '/photos/a.jpg' as string | null,
  nextUrl: '/photos/b.jpg' as string | null,
  imageCount: 2,
  goNext: vi.fn(),
};

vi.mock('../../hooks/usePhotoFrame.js', () => ({ usePhotoRotation: () => rotation }));
vi.mock('../../hooks/useWeather.js', () => ({ useWeather: () => ({ data: undefined }) }));
vi.mock('../../hooks/useSpotify.js', () => ({
  useSpotifyStatus: () => ({ data: undefined }),
  useNowPlaying: () => ({ data: undefined }),
}));
vi.mock('../../hooks/useSonos.js', () => ({
  useSonosStatus: () => ({ data: undefined }),
  useSonosHouseholds: () => ({ data: undefined }),
  useSonosGroups: () => ({ data: undefined }),
  useSonosPlaybackState: () => ({ data: undefined }),
  useSonosMetadata: () => ({ data: undefined }),
}));
vi.mock('../../state/calendarHooks.js', () => ({
  useCalendarSources: () => ({ data: [] }),
  useOwnCalendarEvents: () => ({ data: [] }),
}));

const { ScreensaverOverlay } = await import('../ScreensaverOverlay.js');

function photo(container: HTMLElement, url: string) {
  return container.querySelector<HTMLImageElement>(`img[src="${url}"]:not(.hidden)`);
}

beforeEach(() => {
  rotation.currentUrl = '/photos/a.jpg';
  rotation.nextUrl = '/photos/b.jpg';
  rotation.imageCount = 2;
  rotation.goNext.mockReset();
});
afterEach(cleanup);

describe('ScreensaverOverlay photos', () => {
  it('keeps a photo hidden over the fallback until it decodes', () => {
    const { baseElement: container } = render(<ScreensaverOverlay sourceId="src" onDismiss={() => {}} />);
    const img = photo(container, '/photos/a.jpg')!;
    expect(container.querySelector('.bg-gradient-to-br')).toBeTruthy();
    expect(img.classList.contains('invisible')).toBe(true);

    fireEvent.load(img);
    expect(img.classList.contains('invisible')).toBe(false);
  });

  it.each([
    ['crossfade', true],
    ['kenburns', false],
  ] as const)(
    'keeps the previous photo underneath while the next loads (%s)',
    (transition, keptAfterLoad) => {
      const { baseElement: container, rerender } = render(
        <ScreensaverOverlay sourceId="src" transition={transition} onDismiss={() => {}} />,
      );
      fireEvent.load(photo(container, '/photos/a.jpg')!);

      rotation.currentUrl = '/photos/b.jpg';
      rerender(<ScreensaverOverlay sourceId="src" transition={transition} onDismiss={() => {}} />);
      expect(photo(container, '/photos/a.jpg')).toBeTruthy();
      const next = photo(container, '/photos/b.jpg')!;
      expect(next.classList.contains('invisible')).toBe(true);

      fireEvent.load(next);
      expect(!!photo(container, '/photos/a.jpg')).toBe(keptAfterLoad);
    },
  );

  it('drops a failed photo and skips to the next one', () => {
    const { baseElement: container } = render(<ScreensaverOverlay sourceId="src" onDismiss={() => {}} />);
    fireEvent.error(photo(container, '/photos/a.jpg')!);
    expect(photo(container, '/photos/a.jpg')).toBeNull();
    expect(rotation.goNext).toHaveBeenCalledTimes(1);
  });

  it('stops skipping once every photo has failed', () => {
    rotation.imageCount = 1;
    rotation.nextUrl = null;
    const { baseElement: container } = render(<ScreensaverOverlay sourceId="src" onDismiss={() => {}} />);
    fireEvent.error(photo(container, '/photos/a.jpg')!);
    expect(rotation.goNext).not.toHaveBeenCalled();
    expect(container.querySelector('.bg-gradient-to-br')).toBeTruthy();
  });
});

describe('ScreensaverOverlay keyboard (#60)', () => {
  it('is a modal dialog that keyboard users can dismiss', () => {
    const onDismiss = vi.fn();
    const { getByRole } = render(<ScreensaverOverlay sourceId="src" onDismiss={onDismiss} />);
    expect(getByRole('dialog', { name: 'Screensaver' }).getAttribute('aria-modal')).toBe('true');
    const dismiss = getByRole('button', { name: 'Dismiss screensaver' });
    expect(document.activeElement).toBe(dismiss);
    fireEvent.keyDown(dismiss, { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
