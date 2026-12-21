/**
 * Sonos music library tab: sub-sections, search, breadcrumb drill-down and
 * infinite scroll over the local Sonos library (T053/T054).
 */

import { useCallback, useDeferredValue, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Disc,
  FolderOpen,
  ListMusic,
  Loader2,
  Music,
  Search,
  Tag,
  User,
} from 'lucide-react';
import {
  useAddContainerToQueue,
  useAddToQueue,
  useBrowseContainer,
  useMusicLibrary,
  usePlayNext,
  usePlayUri,
  useReplaceQueueAndPlay,
  useSearchLibrary,
} from '../../hooks/useSonos.js';
import type { LibraryItem } from '../../hooks/useSonos.js';
import type { QueueAction } from './PlayActionMenu.js';
import { getLibraryObjectId } from './browseServices.js';
import { Empty, LoadError, Loading } from './browseShared.js';
import type { BrowseTabProps } from './browseShared.js';
import { LibraryItemsView } from './LibraryItemsView.js';

// ─── Library Tab with sub-navigation (T053/T054) ────────────────────────────

type LibrarySubTab = 'share' | 'artists' | 'albums' | 'genres' | 'tracks' | 'playlists';

const LIBRARY_SUB_TABS: { id: LibrarySubTab; label: string; icon: typeof Music }[] = [
  { id: 'share', label: 'Folders', icon: FolderOpen },
  { id: 'artists', label: 'Artists', icon: User },
  { id: 'albums', label: 'Albums', icon: Disc },
  { id: 'genres', label: 'Genres', icon: Tag },
  { id: 'tracks', label: 'Tracks', icon: Music },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
];

// Maps sub-tab id to the API library type
function libraryTypeForSubTab(sub: LibrarySubTab): string {
  if (sub === 'playlists') return 'sonos_playlists';
  return sub;
}

// Breadcrumb path entry
interface BreadcrumbEntry {
  label: string;
  objectId: string;
}

// How many items to load per batch
const BATCH_SIZE = 50;

export function LibraryTab({ groupId, accent }: BrowseTabProps) {
  const [subTab, setSubTab] = useState<LibrarySubTab>('share');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [loadedCount, setLoadedCount] = useState(BATCH_SIZE);

  // Drill-down breadcrumb stack
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbEntry[]>([]);
  const currentCrumb = breadcrumbs[breadcrumbs.length - 1];

  // Reset state on sub-tab change
  const handleSubTabChange = useCallback((tab: LibrarySubTab) => {
    setSubTab(tab);
    setBreadcrumbs([]);
    setSearchQuery('');
    setLoadedCount(BATCH_SIZE);
  }, []);

  // Top-level browse (no drill-down active)
  const apiType = libraryTypeForSubTab(subTab);
  const topQuery = useMusicLibrary(!currentCrumb && !deferredSearch ? apiType : undefined, {
    start: 0,
    total: loadedCount,
  });

  // Drill-down browse (breadcrumb active)
  const drillQuery = useBrowseContainer(
    currentCrumb?.objectId,
    { start: 0, total: loadedCount },
    !!currentCrumb,
  );

  // Search (when user types in search box)
  const searchQueryResult = useSearchLibrary(
    deferredSearch ? apiType : undefined,
    deferredSearch || undefined,
    { start: 0, total: loadedCount },
    !!deferredSearch && deferredSearch.length >= 2,
  );

  // Choose which data to display
  const activeQuery = deferredSearch ? searchQueryResult : currentCrumb ? drillQuery : topQuery;
  const isLoading = activeQuery.isLoading;
  const activeData = activeQuery.data;
  const items = activeData?.items ?? [];
  const totalItems = activeData?.total ?? 0;
  const hasMore = items.length < totalItems;

  // Mutations
  const playUri = usePlayUri();
  const addToQueue = useAddToQueue();
  const playNext = usePlayNext();
  const addContainerToQueue = useAddContainerToQueue();
  const replaceQueue = useReplaceQueueAndPlay();

  const isContainerMutating = addContainerToQueue.isPending || replaceQueue.isPending;

  const handleAction = useCallback(
    (action: QueueAction, item: LibraryItem) => {
      if (!groupId) return;

      if (item.type === 'container') {
        const objectId = getLibraryObjectId(item);
        switch (action) {
          case 'add_to_end':
            addContainerToQueue.mutate({ groupId, objectId });
            break;
          case 'replace_queue':
          case 'play_now':
            replaceQueue.mutate({ groupId, objectId });
            break;
        }
        return;
      }

      // Track actions
      switch (action) {
        case 'play_now':
          playUri.mutate({ groupId, uri: item.uri, title: item.title });
          break;
        case 'play_next':
          playNext.mutate({
            groupId,
            uri: item.uri,
            ...(item.metadata ? { metadata: item.metadata } : {}),
          });
          break;
        case 'add_to_end':
          addToQueue.mutate({
            groupId,
            uri: item.uri,
            ...(item.metadata ? { metadata: item.metadata } : {}),
          });
          break;
        case 'replace_queue':
          playUri.mutate({ groupId, uri: item.uri, title: item.title });
          break;
      }
    },
    [groupId, playUri, addToQueue, playNext, addContainerToQueue, replaceQueue],
  );

  // Drill into a container using the normalized Sonos ObjectID.
  const drillInto = useCallback((item: LibraryItem) => {
    setBreadcrumbs((prev) => [...prev, { label: item.title, objectId: getLibraryObjectId(item) }]);
    setLoadedCount(BATCH_SIZE);
  }, []);

  // Navigate back
  const goBack = useCallback(() => {
    setBreadcrumbs((prev) => prev.slice(0, -1));
    setLoadedCount(BATCH_SIZE);
  }, []);

  const goToRoot = useCallback(() => {
    setBreadcrumbs([]);
    setLoadedCount(BATCH_SIZE);
  }, []);

  // Infinite scroll
  const loadMore = useCallback(() => {
    if (hasMore) setLoadedCount((c) => c + BATCH_SIZE);
  }, [hasMore]);

  // Scroll observer for infinite scroll
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) loadMore();
      },
      { root: null, rootMargin: '200px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  return (
    <div className="space-y-2">
      {/* Sub-tab selector */}
      <div
        aria-label="Music library sections"
        className="-mx-1 flex snap-x snap-mandatory gap-1 overflow-x-auto px-1 pb-1 scrollbar-hide"
      >
        {LIBRARY_SUB_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => handleSubTabChange(t.id)}
              className={`flex min-h-11 shrink-0 snap-start items-center gap-1 rounded-md px-3 py-1 text-xs font-medium transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97] ${
                subTab === t.id
                  ? `${accent.text} bg-foreground/[0.08]`
                  : 'text-muted-foreground can-hover:hover:bg-foreground/[0.04] can-hover:hover:text-foreground'
              }`}
            >
              <Icon className="h-3 w-3" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Search input */}
      <div className="relative">
        <Search aria-hidden="true" className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground/30" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setLoadedCount(BATCH_SIZE);
          }}
          placeholder={`Search ${LIBRARY_SUB_TABS.find((t) => t.id === subTab)?.label ?? 'library'}…`}
          className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-foreground/[0.06] border border-border text-xs text-foreground placeholder:text-muted-foreground"
        />
      </div>

      {/* Breadcrumb navigation */}
      {breadcrumbs.length > 0 && !deferredSearch && (
        <div className="flex items-center gap-1 text-[10px]">
          <button
            onClick={goToRoot}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Library
          </button>
          {breadcrumbs.map((crumb, i) => (
            <span key={i} className="flex items-center gap-1">
              <ChevronRight aria-hidden="true" className="h-2.5 w-2.5 text-foreground/20" />
              {i < breadcrumbs.length - 1 ? (
                <button
                  onClick={() => {
                    setBreadcrumbs((prev) => prev.slice(0, i + 1));
                    setLoadedCount(BATCH_SIZE);
                  }}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  {crumb.label}
                </button>
              ) : (
                <span className="text-foreground font-medium">{crumb.label}</span>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Back button when drilled-down */}
      {breadcrumbs.length > 0 && !deferredSearch && (
        <button
          onClick={goBack}
          className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3 w-3" />
          Back
        </button>
      )}

      {/* Content */}
      <div>
        {isLoading ? (
          <Loading />
        ) : activeQuery.isError ? (
          <LoadError
            message={`Could not load ${LIBRARY_SUB_TABS.find((tab) => tab.id === subTab)?.label ?? 'the library'} from Sonos.`}
            retrying={activeQuery.isFetching}
            onRetry={() => void activeQuery.refetch()}
          />
        ) : !items.length ? (
          <Empty
            message={
              deferredSearch
                ? `No results for "${deferredSearch}"`
                : `No ${LIBRARY_SUB_TABS.find((tab) => tab.id === subTab)?.label.toLowerCase() ?? 'library items'} found`
            }
          />
        ) : (
          <>
            <LibraryItemsView
              items={items}
              trackList={subTab === 'tracks' || items.every((it) => it.type === 'track')}
              groupId={groupId}
              accent={accent}
              onAction={handleAction}
              onDrill={drillInto}
              isContainerMutating={isContainerMutating}
            />

            {/* Infinite scroll sentinel + load more */}
            {hasMore && (
              <div ref={sentinelRef} className="flex items-center justify-center py-4">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground ml-2">
                  {items.length} of {totalItems}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
