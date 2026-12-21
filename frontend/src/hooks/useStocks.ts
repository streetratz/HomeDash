/**
 * 021-stocks-widget: TanStack Query hooks for stock market data.
 */

import { useQuery } from '@tanstack/react-query';
import { usePolledQuery } from './usePolledQuery.js';
import { apiClient } from '../lib/apiClient.js';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
  timestamp: number;
  marketState?: string;
}

export interface QuotesResponse {
  quotes: StockQuote[];
  fxRates: Record<string, number>;
  displayCurrency: string;
  timestamp: number;
}

export interface SymbolSearchResult {
  symbol: string;
  shortname: string;
  exchange: string;
  typeDisp: string;
}

// ─── Hooks ───────────────────────────────────────────────────────────────────

/**
 * Fetch stock quotes for a widget's configured tickers.
 */
export function useStockQuotes(widgetId: string | undefined, refetchInterval = 300_000) {
  return usePolledQuery<QuotesResponse>({
    queryKey: ['stocks', 'quotes', widgetId],
    queryFn: () => apiClient.get<QuotesResponse>(`/api/stocks/${widgetId}/quotes`),
    enabled: !!widgetId,
    refetchInterval,
    staleTime: 30_000,
  });
}

/**
 * Search for stock symbols (debounced by caller).
 */
export function useStockSearch(query: string) {
  return useQuery<{ results: SymbolSearchResult[] }>({
    queryKey: ['stocks', 'search', query],
    queryFn: () => apiClient.get<{ results: SymbolSearchResult[] }>(`/api/stocks/search?q=${encodeURIComponent(query)}`),
    enabled: query.length >= 1,
    staleTime: 60_000,
  });
}
