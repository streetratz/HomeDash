/**
 * @vitest-environment jsdom
 *
 * #63: a named control pauses and resumes the slideshow.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const rotation = vi.hoisted(() => ({ calls: [] as { paused?: boolean }[], imageCount: 3 }));

vi.mock('../../../hooks/usePhotoFrame.js', () => ({
  usePhotoRotation: (options: { paused?: boolean }) => {
    rotation.calls.push(options);
    return {
      currentUrl: '/a.jpg',
      nextUrl: '/b.jpg',
      caption: 'a.jpg',
      imageCount: rotation.imageCount,
      isLoading: false,
      isError: false,
      isRetrying: false,
      retry: vi.fn(),
    };
  },
}));

import { PhotoFrameWidget } from '../PhotoFrameWidget.js';

afterEach(cleanup);

const widget = { id: 'w1', type: 'photo_frame', config: { sourceId: 's1' } } as never;

describe('PhotoFrameWidget pause control', () => {
  it('pauses and resumes rotation from a named button', () => {
    rotation.imageCount = 3;
    render(<PhotoFrameWidget widget={widget} />);

    fireEvent.click(screen.getByRole('button', { name: 'Pause slideshow' }));
    expect(rotation.calls.at(-1)?.paused).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Resume slideshow' }));
    expect(rotation.calls.at(-1)?.paused).toBe(false);
  });

  it('has no pause control for a single photo', () => {
    rotation.imageCount = 1;
    render(<PhotoFrameWidget widget={widget} />);
    expect(screen.queryByRole('button', { name: /slideshow/ })).toBeNull();
  });
});
