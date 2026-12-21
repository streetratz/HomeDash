/**
 * Sonos favorites grid for the fullscreen controller, with loading, error and empty states.
 */

import { Loader2, Music, RefreshCw, TriangleAlert } from 'lucide-react';
import type { SonosFavorite } from '../../hooks/useSonos.js';
import { getServiceAccent } from './sonos-theme.js';

interface FavoritesGridProps {
  favorites: SonosFavorite[] | undefined;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
  canPlay: boolean;
  isPending: boolean;
  onPlay: (favoriteId: string) => void;
  serviceLabels: Record<string, string>;
}

export function FavoritesGrid({
  favorites,
  isLoading,
  isError,
  isFetching,
  onRetry,
  canPlay,
  isPending,
  onPlay,
  serviceLabels,
}: FavoritesGridProps) {
  return (
    <div className="h-full overflow-y-auto scrollbar-hide">
      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <TriangleAlert className="h-6 w-6 text-warning-fg" />
          <p className="text-sm text-muted-foreground">Could not load Sonos favorites.</p>
          <button
            type="button"
            onClick={onRetry}
            disabled={isFetching}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-foreground/[0.06] px-4 text-sm font-medium text-foreground transition-[background-color,transform] duration-150 ease-out can-hover:hover:bg-foreground/[0.1] active:scale-[0.97] disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Retry
          </button>
        </div>
      ) : !favorites?.length ? (
        <p className="text-xs text-muted-foreground italic text-center py-8">
          No favorites found. Add favorites in the Sonos app.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {favorites.map((fav) => (
            <button
              key={fav.id}
              onClick={() => {
                onPlay(fav.id);
              }}
              disabled={!canPlay || isPending}
              className="group flex flex-col items-center gap-1.5 p-2 rounded-xl bg-foreground/[0.04] can-hover:hover:bg-foreground/[0.08] transition-colors duration-150 ease-out text-center"
            >
              <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-foreground/[0.06]">
                {fav.imageUrl ? (
                  <img
                    src={fav.imageUrl}
                    alt=""
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Music aria-hidden="true" className="h-6 w-6 text-foreground/10" />
                  </div>
                )}
                {/* Service color dot with account label tooltip */}
                {fav.service?.name &&
                  fav.service.name !== 'Sonos' &&
                  (() => {
                    const svc = fav.service;
                    const label = svc.sn != null ? serviceLabels[String(svc.sn)] : undefined;
                    return (
                      <span
                        className={`absolute bottom-1 right-1 h-3 w-3 rounded-full ${getServiceAccent(svc.name).btnBg} shadow-md ring-1 ring-media/30`}
                        title={label ?? getServiceAccent(svc.name).label}
                      />
                    );
                  })()}
              </div>
              <span className="text-[10px] text-muted-foreground truncate w-full leading-tight">
                {fav.name}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
