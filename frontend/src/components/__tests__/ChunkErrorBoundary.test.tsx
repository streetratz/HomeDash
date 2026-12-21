/**
 * @vitest-environment jsdom
 */
import { lazy, Suspense } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChunkErrorBoundary } from '../ChunkErrorBoundary.js';

const Stale = lazy(() =>
  Promise.reject(new TypeError('Failed to fetch dynamically imported module: /x.js')),
);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ChunkErrorBoundary fallback (#50)', () => {
  it('keeps the surrounding page and shows the inline fallback for a stale chunk', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <div>
        <p>dashboard</p>
        <ChunkErrorBoundary fallback={<p>inline notice</p>}>
          <Suspense fallback={null}>
            <Stale />
          </Suspense>
        </ChunkErrorBoundary>
      </div>,
    );
    expect(await screen.findByText('inline notice')).toBeTruthy();
    expect(screen.getByText('dashboard')).toBeTruthy();
    expect(screen.queryByText('Update Available')).toBeNull();
  });
});
