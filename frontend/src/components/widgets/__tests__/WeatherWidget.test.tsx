/**
 * @vitest-environment jsdom
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WeatherWidget } from '../WeatherWidget.js';

vi.mock('../../../hooks/useWeather.js', () => ({
  useWeather: () => ({ data: undefined, isLoading: true, error: null }),
}));

afterEach(cleanup);

const tile = (config: Record<string, unknown>) => ({ id: 'w', type: 'weather', orderIndex: 0, config, links: [] });

describe('WeatherWidget coordinates (#45)', () => {
  it('accepts 0° latitude/longitude as a configured location', () => {
    render(<WeatherWidget widget={tile({ latitude: 0, longitude: 0 })} />);
    expect(screen.queryByTestId('weather-widget-empty')).toBeNull();
  });

  it('still treats missing coordinates as unconfigured', () => {
    render(<WeatherWidget widget={tile({})} />);
    expect(screen.getByTestId('weather-widget-empty')).toBeTruthy();
  });
});
