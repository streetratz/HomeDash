/**
 * @vitest-environment jsdom
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WidgetErrorBoundary } from '../WidgetErrorBoundary.js';
import { normaliseStocksConfig } from '../widgets/StocksWidget.js';

let shouldThrow = true;

function Flaky() {
  if (shouldThrow) throw new Error('boom');
  return <p>widget ok</p>;
}

afterEach(() => {
  cleanup();
  shouldThrow = true;
  vi.restoreAllMocks();
});

describe('WidgetErrorBoundary', () => {
  it('contains a render error to the tile and keeps siblings rendering', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <>
        <WidgetErrorBoundary widgetLabel="Stocks Portfolio" resetKey="a">
          <Flaky />
        </WidgetErrorBoundary>
        <p>sibling widget</p>
      </>,
    );

    expect(screen.getByRole('alert').textContent).toContain('Stocks Portfolio couldn');
    expect(screen.getByText('sibling widget')).toBeTruthy();
  });

  it('recovers on retry and when the reset key changes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <WidgetErrorBoundary widgetLabel="Clock" resetKey="a">
        <Flaky />
      </WidgetErrorBoundary>,
    );

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(screen.getByText('widget ok')).toBeTruthy();

    shouldThrow = true;
    rerender(
      <WidgetErrorBoundary widgetLabel="Clock" resetKey="b">
        <Flaky />
      </WidgetErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeTruthy();

    shouldThrow = false;
    rerender(
      <WidgetErrorBoundary widgetLabel="Clock" resetKey="c">
        <Flaky />
      </WidgetErrorBoundary>,
    );
    expect(screen.getByText('widget ok')).toBeTruthy();
  });
});

describe('normaliseStocksConfig', () => {
  it('tolerates missing or malformed groups', () => {
    expect(normaliseStocksConfig({}).groups).toEqual([]);
    expect(normaliseStocksConfig(null).groups).toEqual([]);
    expect(normaliseStocksConfig({ groups: 'bad' }).groups).toEqual([]);
    expect(normaliseStocksConfig({ groups: [{ id: 'g', name: 'G', currency: 'USD' }] }).groups[0]?.tickers).toEqual([]);
  });
});
