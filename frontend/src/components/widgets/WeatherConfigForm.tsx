/**
 * T043 (US8): WeatherConfigForm — configure weather widget
 * location and display options via Open-Meteo geocoding.
 */

import { Label } from '../ui/label.js';
import { Input } from '../ui/input.js';
import type { WidgetConfigFormProps } from './registry.js';
import type { WeatherConfig } from '../../state/dashboards.js';
import { LocationSearch } from '../LocationSearch.js';
import { formatGeoName, type GeoResult } from '../../hooks/useGeocodeSearch.js';

export function WeatherConfigForm({ config, onChange }: WidgetConfigFormProps) {
  const cfg = (config ?? {}) as Partial<WeatherConfig>;

  function update(patch: Record<string, unknown>) {
    const next = { ...cfg, ...patch };
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(next)) {
      if (v !== undefined) cleaned[k] = v;
    }
    onChange(cleaned);
  }

  function selectLocation(loc: GeoResult) {
    update({
      latitude: loc.latitude,
      longitude: loc.longitude,
      locationName: formatGeoName(loc),
    });
  }

  return (
    <div className="space-y-4">
      <LocationSearch onSelect={selectLocation} />

      <div className="space-y-2">
        <Label htmlFor="location-name">Location Name</Label>
        <Input
          id="location-name"
          value={cfg.locationName ?? ''}
          onChange={(e) => update({ locationName: e.target.value })}
          placeholder="e.g., New York"
        />
      </div>

      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label htmlFor="lat">Latitude</Label>
            <Input
              id="lat"
              type="number"
              step="0.0001"
              min={-90}
              max={90}
              value={cfg.latitude ?? ''}
              onChange={(e) => update({ latitude: e.target.value ? Number(e.target.value) : undefined })}
              placeholder="40.7128"
            />
          </div>
          <div>
            <Label htmlFor="lon">Longitude</Label>
            <Input
              id="lon"
              type="number"
              step="0.0001"
              min={-180}
              max={180}
              value={cfg.longitude ?? ''}
              onChange={(e) => update({ longitude: e.target.value ? Number(e.target.value) : undefined })}
              placeholder="-74.006"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Temperature Unit</Label>
        <div className="flex gap-2">
          <button
            type="button"
            className={`rounded-md px-3 py-1.5 text-sm border ${(cfg.temperatureUnit ?? 'C') === 'C' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
            onClick={() => update({ temperatureUnit: 'C' })}
          >
            °C
          </button>
          <button
            type="button"
            className={`rounded-md px-3 py-1.5 text-sm border ${cfg.temperatureUnit === 'F' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
            onClick={() => update({ temperatureUnit: 'F' })}
          >
            °F
          </button>
        </div>
      </div>
    </div>
  );
}
