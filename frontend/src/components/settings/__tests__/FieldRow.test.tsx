/**
 * @vitest-environment jsdom
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FieldRow } from '../FieldRow.js';

afterEach(cleanup);

describe('FieldRow', () => {
  it('names a control rendered through the generated id', () => {
    render(<FieldRow label="Body font">{(id) => <select id={id} />}</FieldRow>);

    expect(screen.getByRole('combobox', { name: 'Body font' })).toBeTruthy();
  });

  it('names a control that supplies its own id', () => {
    render(
      <FieldRow label="Repository URL" htmlFor="repo-url">
        <input id="repo-url" />
      </FieldRow>,
    );

    expect(screen.getByRole('textbox', { name: 'Repository URL' })).toBeTruthy();
  });

  it('names a group of segmented buttons', () => {
    render(
      <FieldRow label="Alignment" group>
        <button type="button">Left</button>
        <button type="button">Right</button>
      </FieldRow>,
    );

    const group = screen.getByRole('group', { name: 'Alignment' });
    expect(group.querySelectorAll('button')).toHaveLength(2);
  });
});
