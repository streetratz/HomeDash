/**
 * Sonos favorites-backed browse tabs: saved radio stations and per-service favorites.
 */

import { useMemo } from 'react';
import {
  useLoadFavorite,
  usePlayUri,
  useRadioStations,
  useSonosFavorites,
} from '../../hooks/useSonos.js';
import { sonosServiceNamesMatch } from './browseServices.js';
import type { BrowseService } from './browseServices.js';
import { Empty, ItemCard, LoadError, Loading } from './browseShared.js';
import type { BrowseTabProps } from './browseShared.js';

export function RadioTab({ groupId, accent }: BrowseTabProps) {
  const { data, isLoading, isError, isFetching, refetch } = useRadioStations();
  const playUri = usePlayUri();

  if (isLoading) return <Loading />;
  if (isError) {
    return (
      <LoadError
        message="Could not load favorite radio stations from Sonos."
        retrying={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }
  if (!data?.items.length) {
    return (
      <Empty message="No favorite radio stations found. Save stations in the Sonos app to show them here." />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {data.items.map((station) => (
        <ItemCard
          key={station.uri}
          title={station.title}
          imageUrl={station.imageUrl}
          accent={accent}
          onPlay={
            groupId
              ? () => playUri.mutate({ groupId, uri: station.uri, title: station.title })
              : undefined
          }
        />
      ))}
    </div>
  );
}

export function ServiceFavoritesTab({
  groupId,
  householdId,
  service,
  accent,
}: BrowseTabProps & { householdId?: string | undefined; service: BrowseService }) {
  const {
    data: favorites,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useSonosFavorites(householdId);
  const loadFavorite = useLoadFavorite();

  const matchingFavorites = useMemo(
    () =>
      (favorites ?? []).filter((favorite) => {
        if (!favorite.service?.name || !service.serviceName) return false;
        if (!sonosServiceNamesMatch(favorite.service.name, service.serviceName)) {
          return false;
        }
        return service.accountSerial === undefined || favorite.service.sn === service.accountSerial;
      }),
    [favorites, service.accountSerial, service.serviceName],
  );

  if (isLoading) return <Loading />;
  if (isError) {
    return (
      <LoadError
        message={`Could not load ${service.label} favorites from Sonos.`}
        retrying={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }
  if (!matchingFavorites.length) {
    return (
      <Empty
        message={`No ${service.label} favorites found. Add favorites in the Sonos app to browse them here.`}
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {matchingFavorites.map((favorite) => (
        <ItemCard
          key={favorite.id}
          title={favorite.name}
          {...(service.serviceName && { subtitle: service.serviceName })}
          {...(favorite.imageUrl && { imageUrl: favorite.imageUrl })}
          accent={accent}
          onPlay={
            groupId ? () => loadFavorite.mutate({ groupId, favoriteId: favorite.id }) : undefined
          }
        />
      ))}
    </div>
  );
}
