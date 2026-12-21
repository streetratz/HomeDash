/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

let failNext = true;
vi.mock('./lucideAll.js', () => {
  if (failNext) {
    failNext = false;
    throw new Error('chunk failed');
  }
  return { icons: { House: () => null } };
});

describe('useLucideIcons', () => {
  it('retries after a failed load once the caller re-enables it', async () => {
    const { useLucideIcons } = await import('./lucideIcons.js');
    const { result, rerender } = renderHook(({ enabled }) => useLucideIcons(enabled), {
      initialProps: { enabled: true },
    });
    await waitFor(() => expect(result.current.failed).toBe(true));
    rerender({ enabled: false });
    expect(result.current.failed).toBe(false);
    rerender({ enabled: true });
    await waitFor(() => expect(result.current.icons).not.toBeNull());
    expect(Object.keys(result.current.icons ?? {})).toEqual(['House']);
  });
});
