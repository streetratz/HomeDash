/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { ShortcutIcon } from '../ShortcutIcon.js';

describe('ShortcutIcon (lazy Lucide set, #49)', () => {
  it('renders a stored Lucide name once the icon set loads', async () => {
    const { container } = render(<ShortcutIcon iconKey="House" className="h-6 w-6" />);
    await waitFor(() => expect(container.querySelector('svg.lucide-house')).not.toBeNull());
  });

  it('falls back to the globe for unknown and non-icon names', async () => {
    for (const iconKey of ['NotARealIcon', 'Constructor']) {
      const { container, unmount } = render(<ShortcutIcon iconKey={iconKey} className="h-6 w-6" />);
      await waitFor(() => expect(container.querySelector('svg.lucide-globe')).not.toBeNull());
      unmount();
    }
    const { container } = render(<ShortcutIcon iconKey="toString" className="h-6 w-6" />);
    expect(container.querySelector('svg.lucide-globe')).not.toBeNull();
  });
});
