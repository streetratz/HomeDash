/**
 * Shared city search input + results list (#73). Used by the Weather widget
 * form and the screensaver weather overlay settings.
 */

import { Loader2, MapPin, Search } from 'lucide-react';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';
import { Label } from './ui/label.js';
import { formatGeoName, useGeocodeSearch, type GeoResult } from '../hooks/useGeocodeSearch.js';

export function LocationSearch({
  onSelect,
  className = 'space-y-2',
}: {
  onSelect: (loc: GeoResult) => void;
  className?: string;
}) {
  const { query, setQuery, results, searching, canSearch, search, reset } = useGeocodeSearch();

  return (
    <div className={className}>
      <Label htmlFor="location-search">Search Location</Label>
      <div className="flex gap-2">
        <Input
          id="location-search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a city name…"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void search();
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Search location"
          onClick={() => void search()}
          disabled={!canSearch}
        >
          {searching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
        </Button>
      </div>
      {results.length > 0 && (
        <div className="rounded-md border border-border bg-popover">
          {results.map((loc) => (
            <button
              key={`${loc.latitude},${loc.longitude}`}
              type="button"
              className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent text-left"
              onClick={() => {
                onSelect(loc);
                reset();
              }}
            >
              <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span>{formatGeoName(loc)}</span>
              <span className="ml-auto text-xs text-muted-foreground">
                {loc.latitude.toFixed(2)}, {loc.longitude.toFixed(2)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
