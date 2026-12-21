/**
 * @vitest-environment jsdom
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WidgetView } from '../../../state/dashboards.js';
import { SystemStatusWidget } from '../SystemStatusWidget.js';
import { StocksWidget } from '../StocksWidget.js';
import { TodoAddInput } from '../../TodoAddInput.js';

vi.mock('../../../hooks/useStatusCheck.js', () => ({
  useStatusCheck: () => ({
    data: {
      results: [
        { name: 'Router', status: 'up', responseTimeMs: 4, checkedAt: new Date().toISOString() },
        { name: 'NAS', status: 'down', responseTimeMs: null, checkedAt: new Date().toISOString() },
        { name: 'Printer', status: 'weird', responseTimeMs: null, checkedAt: new Date().toISOString() },
      ],
    },
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('../../../hooks/useStocks.js', () => ({
  useStockQuotes: () => ({
    data: { quotes: [{ symbol: 'ABC', price: 10, change: 1, changePercent: 10 }], fxRates: {} },
    isLoading: false,
    error: null,
  }),
}));

afterEach(cleanup);

describe('status and control labels (#62)', () => {
  it('System Status shows each state as text, not colour alone', () => {
    const widget: WidgetView = { id: 'w-status', type: 'system-status', orderIndex: 0, config: { services: [{ name: 'Router' }] } };
    render(<SystemStatusWidget widget={widget} />);

    expect(screen.getByText('Up')).toBeTruthy();
    expect(screen.getByText('Down')).toBeTruthy();
    expect(screen.getByText('Unknown')).toBeTruthy();
    expect(screen.getByText('4ms')).toBeTruthy();
    // A Down service with no response shows no time (#142).
    expect(screen.getByText('NAS').parentElement?.textContent).not.toMatch(/\d+ms/);
  });

  it('Stocks group headers report and control their expanded state', () => {
    const widget: WidgetView = {
      id: 'w-stocks',
      type: 'stocks',
      orderIndex: 0,
      config: {
        displayMode: 'expanded',
        displayCurrency: 'USD',
        groups: [{ id: 'g1', name: 'Tech', currency: 'USD', tickers: [{ symbol: 'ABC' }] }],
      },
    };
    render(
      <QueryClientProvider client={new QueryClient()}>
        <StocksWidget widget={widget} />
      </QueryClientProvider>,
    );

    const header = screen.getByRole('button', { name: /Tech/ });
    expect(header.getAttribute('aria-expanded')).toBe('true');
    const panel = document.getElementById(header.getAttribute('aria-controls') ?? '');
    expect(panel?.textContent).toContain('ABC');
    fireEvent.click(header);
    expect(header.getAttribute('aria-expanded')).toBe('false');
  });

  it('Todo adds a task through a labelled form with a submit button', () => {
    const onAdd = vi.fn();
    render(<TodoAddInput listId="l1" listName="Chores" onAdd={onAdd} />);

    const input = screen.getByRole('textbox', { name: 'Add a task to Chores' });
    const submit = screen.getByRole('button', { name: 'Add a task to Chores' });
    fireEvent.click(submit);
    expect(onAdd).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: '  Bins  ' } });
    fireEvent.click(submit);
    expect(onAdd).toHaveBeenCalledWith('l1', 'Bins');
    expect((input as HTMLInputElement).value).toBe('');
    expect(document.activeElement).toBe(input);
  });
});
