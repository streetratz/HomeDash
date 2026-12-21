/**
 * @vitest-environment jsdom
 */

import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../dialog.js';

function Stack({ base, picker }: { base: boolean; picker: boolean }) {
  return (
    <>
      <Dialog open={base}>
        <DialogContent>
          <DialogTitle>Base</DialogTitle>
          <DialogDescription>Base dialog</DialogDescription>
        </DialogContent>
      </Dialog>
      <Dialog open={picker}>
        <DialogContent>
          <DialogTitle>Picker</DialogTitle>
          <DialogDescription>Sibling dialog</DialogDescription>
        </DialogContent>
      </Dialog>
    </>
  );
}

function overlays() {
  return Array.from(
    document.querySelectorAll<HTMLElement>('.fixed.inset-0.z-50:not([role="dialog"])'),
  );
}

afterEach(cleanup);

describe('dialog scrim stack', () => {
  it('paints a single theme scrim when sibling dialogs stack', () => {
    const { rerender } = render(<Stack base picker={false} />);
    expect(screen.getByRole('dialog', { name: 'Base' })).toBeTruthy();
    expect(overlays().map((o) => o.classList.contains('bg-scrim'))).toEqual([true]);

    act(() => rerender(<Stack base picker />));
    const stacked = overlays();
    expect(stacked).toHaveLength(2);
    expect(stacked.filter((o) => o.classList.contains('bg-scrim'))).toHaveLength(1);
    expect(stacked[0]!.classList.contains('bg-transparent')).toBe(true);
    expect(stacked[1]!.classList.contains('bg-scrim')).toBe(true);

    act(() => rerender(<Stack base picker={false} />));
    const restored = overlays();
    expect(restored).toHaveLength(1);
    expect(restored[0]!.classList.contains('bg-scrim')).toBe(true);
  });
});
