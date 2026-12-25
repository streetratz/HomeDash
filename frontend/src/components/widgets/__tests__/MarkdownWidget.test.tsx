/**
 * @vitest-environment jsdom
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MarkdownWidget } from '../MarkdownWidget.js';

afterEach(cleanup);

const tile = (content: string) => ({ id: 'w', type: 'markdown', orderIndex: 0, config: { content } });

describe('MarkdownWidget headings (#154)', () => {
  it('never claims the page h1 and keeps the authored heading tag for styling', () => {
    render(<MarkdownWidget widget={tile('# Household notes\n\n## Bins\n\n###### Deep')} />);

    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    const title = screen.getByRole('heading', { level: 2, name: 'Household notes' });
    expect(title.tagName).toBe('H1');
    expect(screen.getByRole('heading', { level: 3, name: 'Bins' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 6, name: 'Deep' })).toBeTruthy();
  });
});
