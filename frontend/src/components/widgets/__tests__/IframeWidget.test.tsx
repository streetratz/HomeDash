/**
 * @vitest-environment jsdom
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { IframeWidget } from '../IframeWidget.js';

afterEach(cleanup);

const tile = (url: string) => ({ id: 'w', type: 'iframe', orderIndex: 0, config: { url }, links: [] });

describe('IframeWidget (#33)', () => {
  it('renders a new-tab link card instead of a blocked frame', () => {
    const { container } = render(<IframeWidget widget={tile('https://grafana.lan/d/abc')} />);
    const link = screen.getByTestId('iframe-widget');
    expect(link.getAttribute('href')).toBe('https://grafana.lan/d/abc');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(container.querySelector('iframe')).toBeNull();
  });

  it('refuses non-http URLs', () => {
    render(<IframeWidget widget={tile('javascript:alert(1)')} />);
    expect(screen.getByTestId('iframe-widget-empty')).toBeTruthy();
  });
});
