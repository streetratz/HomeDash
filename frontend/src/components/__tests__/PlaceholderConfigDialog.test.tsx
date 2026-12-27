/**
 * @vitest-environment jsdom
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { PlaceholderConfigDialog } from '../PlaceholderConfigDialog.js';
import type { PlaceholderDraft } from '../../state/useEditMode.js';

const placeholder: PlaceholderDraft = {
  stableKey: 'placeholder-1',
  x: 0,
  y: 0,
  w: 4,
  h: 3,
  borderColor: '#3b82f6',
  borderSize: 2,
  showBorder: true,
  title: 'Weather',
  showTitle: true,
  titleStyle: 'header',
  childLayout: 'stacked',
  opacity: 0.3,
  backgroundStyle: 'solid',
  backgroundColor: null,
  widgets: [
    {
      draftId: 'widget-1',
      type: 'unknown-one',
      orderIndex: 0,
      configJson: '{}',
      publicVisibility: 'hidden',
    },
    {
      draftId: 'widget-2',
      type: 'unknown-two',
      orderIndex: 1,
      configJson: '{}',
      publicVisibility: 'hidden',
    },
  ],
};

function renderDialog(overrides: Partial<React.ComponentProps<typeof PlaceholderConfigDialog>> = {}) {
  const props: React.ComponentProps<typeof PlaceholderConfigDialog> = {
    placeholder,
    open: true,
    onOpenChange: vi.fn(),
    dashboardDirty: false,
    onSave: vi.fn(),
    onRestorePlaceholder: vi.fn(),
    onAddWidget: vi.fn(),
    onRemoveWidget: vi.fn(),
    onReorderWidgets: vi.fn(),
    onUpdateWidgetConfig: vi.fn(),
    onUpdateWidgetVisibility: vi.fn(),
    ...overrides,
  };
  render(<PlaceholderConfigDialog {...props} />, { wrapper: MemoryRouter });
  return props;
}

afterEach(cleanup);

describe('PlaceholderConfigDialog draft semantics', () => {
  it('restores the opening snapshot when canceled', () => {
    const props = renderDialog();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(props.onRestorePlaceholder).toHaveBeenCalledWith(
      placeholder.stableKey,
      expect.objectContaining({
        stableKey: placeholder.stableKey,
        title: placeholder.title,
        widgets: placeholder.widgets,
      }),
      false,
    );
    expect(props.onOpenChange).toHaveBeenCalledWith(false);
  });

  it('applies placeholder changes without restoring the snapshot', () => {
    const props = renderDialog();

    fireEvent.click(screen.getByRole('button', { name: 'Apply to Draft' }));

    expect(props.onSave).toHaveBeenCalledWith(
      placeholder.stableKey,
      expect.objectContaining({ title: placeholder.title }),
    );
    expect(props.onRestorePlaceholder).not.toHaveBeenCalled();
    expect(props.onOpenChange).toHaveBeenCalledWith(false);
  });

  it('captures a fresh snapshot when the same container is reopened', () => {
    const onOpenChange = vi.fn();
    const onRestorePlaceholder = vi.fn();
    const props: React.ComponentProps<typeof PlaceholderConfigDialog> = {
      placeholder,
      open: true,
      onOpenChange,
      dashboardDirty: false,
      onSave: vi.fn(),
      onRestorePlaceholder,
      onAddWidget: vi.fn(),
      onRemoveWidget: vi.fn(),
      onReorderWidgets: vi.fn(),
      onUpdateWidgetConfig: vi.fn(),
      onUpdateWidgetVisibility: vi.fn(),
    };
    const { rerender } = render(<PlaceholderConfigDialog {...props} />, { wrapper: MemoryRouter });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    rerender(<PlaceholderConfigDialog {...props} open={false} />);
    rerender(<PlaceholderConfigDialog {...props} open />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onRestorePlaceholder).toHaveBeenCalledTimes(2);
  });

  it('shows a canceled title edit reset when the same container is reopened', () => {
    const props: React.ComponentProps<typeof PlaceholderConfigDialog> = {
      placeholder,
      open: true,
      onOpenChange: vi.fn(),
      dashboardDirty: false,
      onSave: vi.fn(),
      onRestorePlaceholder: vi.fn(),
      onAddWidget: vi.fn(),
      onRemoveWidget: vi.fn(),
      onReorderWidgets: vi.fn(),
      onUpdateWidgetConfig: vi.fn(),
      onUpdateWidgetVisibility: vi.fn(),
    };
    const { rerender } = render(<PlaceholderConfigDialog {...props} />, { wrapper: MemoryRouter });
    const openStyling = () =>
      fireEvent.mouseDown(screen.getByRole('tab', { name: 'Styling' }), { button: 0 });
    openStyling();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Discarded' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(props.onRestorePlaceholder).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(props.onRestorePlaceholder).toHaveBeenCalledTimes(1);

    rerender(<PlaceholderConfigDialog {...props} open={false} />);
    rerender(<PlaceholderConfigDialog {...props} open />);
    openStyling();
    expect(screen.getByLabelText('Title')).toHaveProperty('value', 'Weather');
  });
});

describe('PlaceholderConfigDialog live mode (#20)', () => {
  it('waits for the save and closes on success', async () => {
    let resolve!: () => void;
    const onSave = vi.fn(() => new Promise<void>((r) => { resolve = r; }));
    const props = renderDialog({ mode: 'live', onSave });

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('button', { name: 'Saving…' })).toHaveProperty('disabled', true);
    expect(props.onOpenChange).not.toHaveBeenCalled();

    resolve();
    await waitFor(() => expect(props.onOpenChange).toHaveBeenCalledWith(false));
    expect(props.onRestorePlaceholder).not.toHaveBeenCalled();
  });

  it('stays open when the save fails', async () => {
    const onSave = vi.fn(() => Promise.reject(new Error('boom')));
    const props = renderDialog({ mode: 'live', onSave });

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', false));
    expect(props.onOpenChange).not.toHaveBeenCalled();
  });
});
