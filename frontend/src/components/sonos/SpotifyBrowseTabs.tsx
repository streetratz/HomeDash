/**
 * Spotify browse tabs for the fullscreen Sonos controller: search and saved library.
 */

import { useDeferredValue, useState } from 'react';
import { Loader2, Music, Play, Plus, Search } from 'lucide-react';
import { useAddToQueue, usePlayUri } from '../../hooks/useSonos.js';
import { useSpotifyLibrary, useSpotifySearch } from '../../hooks/useSpotify.js';
import type { SpotifyLibraryType, SpotifyTrackResult } from '../../hooks/useSpotify.js';
import { Empty, ItemCard, LoadError, Loading } from './browseShared.js';
import type { BrowseTabProps } from './browseShared.js';

// ─── Search Tab (Spotify) ───────────────────────────────────────────────────

export function SearchTab({ groupId, accent }: BrowseTabProps) {
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const { data, isLoading, isError, isFetching, refetch } = useSpotifySearch(
    deferred,
    'track,album,playlist',
    12,
    deferred.length >= 2,
  );
  const playUri = usePlayUri();
  const addToQueue = useAddToQueue();

  const results = data;
  const hasResults =
    !!results &&
    (results.tracks.length > 0 || results.albums.length > 0 || results.playlists.length > 0);

  return (
    <div className="flex flex-col gap-3">
      {/* Search input */}
      <div className="relative">
        <Search aria-hidden="true" className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground/30" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Spotify…"
          className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-foreground/[0.06] border border-border text-xs text-foreground placeholder:text-muted-foreground"
        />
      </div>

      {isLoading && <Loading />}

      {!isLoading && isError && (
        <LoadError
          message="Could not search Spotify. Try again."
          retrying={isFetching}
          onRetry={() => void refetch()}
        />
      )}

      {!isLoading && !isError && hasResults && results && (
        <div className="space-y-4">
          {/* Tracks */}
          {results.tracks.length > 0 && (
            <div>
              <h4 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Tracks
              </h4>
              <div className="space-y-1">
                {results.tracks.map((t: SpotifyTrackResult) => (
                  <div
                    key={t.uri}
                    className="group flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-foreground/[0.06] transition-colors"
                  >
                    <div className="w-8 h-8 rounded overflow-hidden bg-foreground/[0.06] flex-shrink-0">
                      {t.albumArtUrl ? (
                        <img src={t.albumArtUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Music aria-hidden="true" className="h-3 w-3 text-foreground/10" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-foreground truncate">{t.name}</p>
                      <p className="text-[9px] text-muted-foreground truncate">
                        {t.artist} · {t.album}
                      </p>
                    </div>
                    {groupId && (
                      <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                        <button
                          onClick={() => playUri.mutate({ groupId, uri: t.uri, title: t.name })}
                          className={`flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-transform active:scale-[0.94] ${accent.btnBg}`}
                          title="Play now"
                          aria-label={`Play ${t.name}`}
                        >
                          <Play className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => addToQueue.mutate({ groupId, uri: t.uri })}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground/20 text-foreground transition-[background-color,transform] can-hover:hover:bg-foreground/30 active:scale-[0.94]"
                          title="Add to queue"
                          aria-label={`Add ${t.name} to queue`}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Albums */}
          {results.albums.length > 0 && (
            <div>
              <h4 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Albums
              </h4>
              <div className="grid grid-cols-3 gap-2">
                {results.albums.map((a) => (
                  <ItemCard
                    key={a.uri}
                    title={a.name}
                    subtitle={a.artist}
                    imageUrl={a.imageUrl}
                    onPlay={
                      groupId
                        ? () => playUri.mutate({ groupId, uri: a.uri, title: a.name })
                        : undefined
                    }
                    accent={accent}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Playlists */}
          {results.playlists.length > 0 && (
            <div>
              <h4 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Playlists
              </h4>
              <div className="grid grid-cols-3 gap-2">
                {results.playlists.map((p) => (
                  <ItemCard
                    key={p.uri}
                    title={p.name}
                    subtitle={p.owner}
                    imageUrl={p.imageUrl}
                    onPlay={
                      groupId
                        ? () => playUri.mutate({ groupId, uri: p.uri, title: p.name })
                        : undefined
                    }
                    accent={accent}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {!isLoading && !isError && !results && query.length < 2 && (
        <Empty message="Type at least 2 characters to search Spotify" />
      )}
      {!isLoading && !isError && results && !hasResults && deferred.length >= 2 && (
        <Empty message={`No Spotify results for "${deferred}"`} />
      )}
    </div>
  );
}

// ─── Saved library tabs (Spotify) ───────────────────────────────────────────

export function SpotifyLibraryTab({
  groupId,
  accent,
  type,
}: BrowseTabProps & { type: SpotifyLibraryType }) {
  const library = useSpotifyLibrary(type);
  const playUri = usePlayUri();
  const addToQueue = useAddToQueue();

  if (library.isLoading) return <Loading />;
  if (library.isError) {
    return <Empty message={`Could not load saved ${type}. Reconnect Spotify if this continues.`} />;
  }

  const items = library.data?.pages.flatMap((page) => page.items) ?? [];
  if (!items.length) return <Empty message={`No saved ${type} found`} />;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((item) => (
          <ItemCard
            key={item.id}
            title={item.name}
            subtitle={
              item.itemCount !== undefined
                ? `${item.itemCount} tracks`
                : [item.subtitle, item.detail].filter(Boolean).join(' · ')
            }
            imageUrl={item.imageUrl}
            onPlay={
              groupId
                ? () => playUri.mutate({ groupId, uri: item.uri, title: item.name })
                : undefined
            }
            onQueue={
              groupId && type === 'tracks'
                ? () => addToQueue.mutate({ groupId, uri: item.uri })
                : undefined
            }
            accent={accent}
          />
        ))}
      </div>
      {library.hasNextPage && (
        <button
          onClick={() => void library.fetchNextPage()}
          disabled={library.isFetchingNextPage}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-foreground/[0.04] px-3 text-xs font-medium text-muted-foreground transition-[background-color,transform] duration-150 ease-out can-hover:hover:bg-foreground/[0.08] active:scale-[0.98]"
        >
          {library.isFetchingNextPage && <Loader2 className="h-4 w-4 animate-spin" />}
          Load more
        </button>
      )}
    </div>
  );
}
