/**
 * @vitest-environment jsdom
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ColorPicker } from '../../src/components/ui/color-picker.js';

describe('ColorPicker theme tokens', () => {
  afterEach(cleanup);

  it('offers theme swatches and emits token values', () => {
    const onChange = vi.fn();
    render(
      <ColorPicker value="#3b82f6" onChange={onChange} themeTokens={['foreground', 'card']} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Change color' }));
    fireEvent.click(screen.getByRole('button', { name: 'Select theme colour Contrast' }));
    expect(onChange).toHaveBeenCalledWith('token:foreground');
  });

  it('marks the selected token and keeps the hex input empty', () => {
    render(
      <ColorPicker value="token:card" onChange={() => {}} themeTokens={['foreground', 'card']} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Change color' }));
    expect(
      screen.getByRole('button', { name: 'Select theme colour Card' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(screen.getByLabelText<HTMLInputElement>('Custom hex colour').value).toBe('');
  });

  it('shows no theme row by default', () => {
    render(<ColorPicker value="#3b82f6" onChange={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Change color' }));
    expect(screen.queryByText('Follows theme')).toBeNull();
  });
});
