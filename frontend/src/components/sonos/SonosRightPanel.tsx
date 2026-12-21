/**
 * Tabbed right-hand panel of the fullscreen Sonos controller:
 * Rooms, Queue, Browse and Favorites with refresh actions.
 */

import { useState } from 'react';
import { Heart, Library, ListMusic, RefreshCw, Speaker } from 'lucide-react';
import { QueuePanel } from './QueuePanel.js';
import { BrowsePanel } from './BrowsePanel.js';
import { RoomCard } from './RoomCard.js';
import { FavoritesGrid } from './FavoritesGrid.js';
import type { FullScreenSonosState } from './useFullScreenSonos.js';

type RightTab = 'rooms' | 'queue' | 'browse' | 'favorites';

interface SonosRightPanelProps {
  sonos: FullScreenSonosState;
  householdId: string;
  canReset: boolean;
}

export function SonosRightPanel({ sonos, householdId, canReset }: SonosRightPanelProps) {
  const {
    groups,
    players,
    effectiveGroupId,
    setActiveGroupId,
    refetchGroups,
    groupsFetching,
    metadata,
    accent,
    favorites,
    favsLoading,
    favsFetching,
    favsError,
    refetchFavorites,
    loadFav,
    serviceLabels,
  } = sonos;
  const [rightTab, setRightTab] = useState<RightTab>('rooms');

  return (
    <div className="flex-1 flex flex-col overflow-hidden min-h-0">
      {/* Tab bar */}
      <nav
        aria-label="Sonos sections"
        className="mb-2 grid grid-cols-4 gap-1 sm:mb-3 sm:flex sm:items-center"
      >
        {[
          { id: 'rooms' as const, label: 'Rooms', icon: Speaker },
          { id: 'queue' as const, label: 'Queue', icon: ListMusic },
          { id: 'browse' as const, label: 'Browse', icon: Library },
          { id: 'favorites' as const, label: 'Favorites', icon: Heart },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = rightTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRightTab(tab.id)}
              aria-pressed={isActive}
              className={`flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-lg px-1 text-[10px] font-medium transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97] sm:min-h-0 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
                isActive
                  ? `${accent.text} bg-foreground/[0.08]`
                  : 'text-muted-foreground can-hover:hover:bg-foreground/[0.04] can-hover:hover:text-foreground'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
              {tab.id === 'rooms' && (
                <span className="rounded-full bg-foreground/[0.06] px-1.5 text-[9px] leading-4 text-muted-foreground">
                  {groups.length}
                </span>
              )}
            </button>
          );
        })}
        {/* Refresh button for rooms/favorites */}
        {(rightTab === 'rooms' || rightTab === 'favorites') && (
          <button
            type="button"
            onClick={() => {
              if (rightTab === 'rooms') void refetchGroups();
              else void refetchFavorites();
            }}
            className="ml-auto hidden min-h-8 min-w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors can-hover:hover:bg-foreground/[0.04] can-hover:hover:text-foreground sm:flex"
            title={`Refresh ${rightTab}`}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                (rightTab === 'rooms' && groupsFetching) ||
                (rightTab === 'favorites' && favsFetching)
                  ? 'animate-spin'
                  : ''
              }`}
            />
          </button>
        )}
      </nav>

      {/* Tab content */}
      <div className="flex-1 overflow-hidden min-h-0">
        {(rightTab === 'rooms' || rightTab === 'favorites') && (
          <div className="mb-1 flex justify-end sm:hidden">
            <button
              type="button"
              onClick={() => {
                if (rightTab === 'rooms') void refetchGroups();
                else void refetchFavorites();
              }}
              className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-xs font-medium text-muted-foreground transition-[background-color,color,transform] duration-150 ease-out can-hover:hover:bg-foreground/[0.06] can-hover:hover:text-foreground active:scale-[0.97]"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  (rightTab === 'rooms' && groupsFetching) ||
                  (rightTab === 'favorites' && favsFetching)
                    ? 'animate-spin'
                    : ''
                }`}
              />
              Refresh
            </button>
          </div>
        )}
        {rightTab === 'rooms' && (
          <div className="h-full overflow-y-auto scrollbar-hide">
            <div className="space-y-3">
              {groups.map((g) => (
                <div key={g.id} className="rounded-xl bg-foreground/[0.04] overflow-hidden">
                  <RoomCard
                    key={g.id}
                    group={g}
                    isActive={g.id === effectiveGroupId}
                    players={players}
                    accent={accent}
                    onSelect={() => setActiveGroupId(g.id)}
                    canReset={canReset}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {rightTab === 'queue' && <QueuePanel groupId={effectiveGroupId} accent={accent} />}

        {rightTab === 'browse' && (
          <BrowsePanel
            groupId={effectiveGroupId}
            householdId={householdId}
            currentService={metadata?.currentItem?.track?.service?.name}
            currentAccountSerial={metadata?.currentItem?.track?.service?.sn}
            accent={accent}
          />
        )}

        {rightTab === 'favorites' && (
          <FavoritesGrid
            favorites={favorites}
            isLoading={favsLoading}
            isError={favsError}
            isFetching={favsFetching}
            onRetry={() => void refetchFavorites()}
            canPlay={!!effectiveGroupId}
            isPending={loadFav.isPending}
            onPlay={(favoriteId) => {
              if (effectiveGroupId) {
                loadFav.mutate({ groupId: effectiveGroupId, favoriteId });
              }
            }}
            serviceLabels={serviceLabels}
          />
        )}
      </div>
    </div>
  );
}
