/**
 * @vitest-environment jsdom
 */
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WidgetListEditor } from '../WidgetListEditor.js';
import type { WidgetDraft } from '../../../state/useEditMode.js';

function draft(draftId: string, type: string, orderIndex: number): WidgetDraft {
  return { draftId, type, orderIndex, configJson: '{}', publicVisibility: 'hidden' };
}

function Harness({ onReorder }: { onReorder: (ids: string[]) => void }) {
  const [widgets, setWidgets] = useState([
    draft('a', 'clock', 0),
    draft('b', 'weather', 1),
    draft('c', 'notes', 2),
  ]);
  return (
    <WidgetListEditor
      widgets={widgets}
      onReorder={(ids) => {
        onReorder(ids);
        setWidgets(
          ids.map((id, i) => ({ ...widgets.find((w) => w.draftId === id)!, orderIndex: i })),
        );
      }}
      onDelete={() => {}}
      onConfigure={() => {}}
      onAddWidget={() => {}}
    />
  );
}

afterEach(cleanup);

describe('WidgetListEditor reorder (#51)', () => {
  it('moves a widget with buttons, announces it and keeps focus on the row', async () => {
    const onReorder = vi.fn();
    render(<Harness onReorder={onReorder} />);
    const items = () =>
      screen.getAllByRole('listitem').map((li) => li.getAttribute('data-draft-id'));

    expect(screen.getAllByRole('button', { name: /up$/ })[0]).toHaveProperty('disabled', true);
    expect(screen.getAllByRole('button', { name: /down$/ })[2]).toHaveProperty('disabled', true);

    const downA = screen.getAllByRole('button', { name: /down$/ })[0]!;
    downA.focus();
    fireEvent.click(downA);
    expect(onReorder).toHaveBeenLastCalledWith(['b', 'a', 'c']);
    expect(items()).toEqual(['b', 'a', 'c']);
    expect(screen.getByText(/moved to position 2 of 3/)).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: /down$/ })[1]!);
    expect(items()).toEqual(['b', 'c', 'a']);
    // At the bottom, Down is disabled, so focus falls back to Up on the same row.
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getAllByRole('button', { name: /up$/ })[2]),
    );
  });

  it('hides reorder buttons for a single widget', () => {
    render(
      <WidgetListEditor
        widgets={[draft('a', 'clock', 0)]}
        onReorder={() => {}}
        onDelete={() => {}}
        onConfigure={() => {}}
        onAddWidget={() => {}}
      />,
    );
    expect(screen.queryByRole('button', { name: /up$|down$/ })).toBeNull();
  });
});
