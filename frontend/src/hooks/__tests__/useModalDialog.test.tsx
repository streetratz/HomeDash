/** @vitest-environment jsdom */

import { cleanup, fireEvent, render } from '@testing-library/react';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useModalDialog } from '../useModalDialog.js';

function Overlay({ label, onClose }: { label: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useModalDialog(ref, onClose);
  return createPortal(
    <div ref={ref} role="dialog" aria-label={label}>
      <button type="button">{label} first</button>
      <button type="button">{label} last</button>
    </div>,
    document.body,
  );
}

function Harness({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {open && (
        <Overlay
          label="A"
          onClose={() => {
            onClose();
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

afterEach(cleanup);

describe('useModalDialog (#60)', () => {
  it('focuses inside, traps Tab, makes the page inert, and restores on Escape', () => {
    const onClose = vi.fn();
    const { getByText, container } = render(<Harness onClose={onClose} />);
    const opener = getByText('Open');
    opener.focus();
    fireEvent.click(opener);

    const first = getByText('A first');
    const last = getByText('A last');
    expect(document.activeElement).toBe(first);
    expect(container.hasAttribute('inert')).toBe(true);

    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);

    fireEvent.keyDown(last, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(container.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it('leaves keys from layers outside the dialog alone', () => {
    const onClose = vi.fn();
    const layer = document.createElement('button');
    const { getByText } = render(<Harness onClose={onClose} />);
    fireEvent.click(getByText('Open'));
    document.body.appendChild(layer);
    fireEvent.keyDown(layer, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    layer.remove();
  });

  it('keeps shared inert flags until the last overlay closes', () => {
    const { container, rerender } = render(
      <>
        <Overlay label="A" onClose={() => {}} />
        <Overlay label="B" onClose={() => {}} />
      </>,
    );
    expect(container.hasAttribute('inert')).toBe(true);
    rerender(<Overlay label="A" onClose={() => {}} />);
    expect(container.hasAttribute('inert')).toBe(true);
    rerender(<></>);
    expect(container.hasAttribute('inert')).toBe(false);
  });
});
