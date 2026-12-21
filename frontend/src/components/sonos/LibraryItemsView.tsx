/**
 * Renders Sonos library results either as a numbered track list or as a
 * compact tile grid of containers with drill-down and queue actions.
 */

import { ChevronRight, FolderOpen, Music } from 'lucide-react';
import type { LibraryItem } from '../../hooks/useSonos.js';
import { PlayActionMenu } from './PlayActionMenu.js';
import type { QueueAction } from './PlayActionMenu.js';
import type { BrowseAccent } from './browseShared.js';

interface LibraryItemsViewProps {
  items: LibraryItem[];
  trackList: boolean;
  groupId: string | null;
  accent: BrowseAccent;
  onAction: (action: QueueAction, item: LibraryItem) => void;
  onDrill: (item: LibraryItem) => void;
  isContainerMutating: boolean;
}

export function LibraryItemsView({
  items,
  trackList,
  groupId,
  accent,
  onAction,
  onDrill,
  isContainerMutating,
}: LibraryItemsViewProps) {
  return (
    <>
      {trackList ? (
        <div className="space-y-0.5">
          {items.map((item, i) => (
            <div
              key={`${item.uri}-${i}`}
              className="group flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-foreground/[0.06] transition-colors"
            >
              <span className="text-[9px] text-muted-foreground w-5 text-right flex-shrink-0">{i + 1}</span>
              <div className="w-8 h-8 rounded overflow-hidden bg-foreground/[0.06] flex-shrink-0">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt=""
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Music aria-hidden="true" className="h-3 w-3 text-foreground/10" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-foreground truncate">{item.title}</p>
                {(item.artist || item.album) && (
                  <p className="text-[9px] text-muted-foreground truncate">
                    {[item.artist, item.album].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
              {groupId && (
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <PlayActionMenu
                    onAction={(action) => onAction(action, item)}
                    accent={accent}
                    compact
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        /* Compact tile grid for containers */
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-1.5">
          {items.map((item, i) => (
            <div
              key={`${item.uri}-${i}`}
              className="group relative flex flex-col items-center gap-1 p-1.5 rounded-lg bg-foreground/[0.03] can-hover:hover:bg-foreground/[0.07] transition-colors duration-150 ease-out cursor-pointer"
              onClick={() => {
                if (item.type === 'container') {
                  onDrill(item);
                }
              }}
            >
              <div className="w-full aspect-square rounded-md overflow-hidden bg-foreground/[0.05]">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt=""
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    {item.type === 'container' ? (
                      <FolderOpen aria-hidden="true" className="h-5 w-5 text-foreground/10" />
                    ) : (
                      <Music aria-hidden="true" className="h-5 w-5 text-foreground/10" />
                    )}
                  </div>
                )}
              </div>
              <span className="w-full truncate text-center text-[11px] leading-tight text-muted-foreground">
                {item.title}
              </span>
              {item.artist && (
                <span className="-mt-0.5 w-full truncate text-center text-[10px] leading-tight text-muted-foreground">
                  {item.artist}
                </span>
              )}

              {/* Hover actions for containers: queue actions + drill icon; for tracks: play menu */}
              {item.type === 'container' && groupId && (
                <div
                  className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <PlayActionMenu
                    onAction={(action) => onAction(action, item)}
                    accent={accent}
                    compact
                    isLoading={isContainerMutating}
                    containerMode
                  />
                </div>
              )}
              {item.type === 'container' && !groupId && (
                <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              )}
              {item.type === 'track' && groupId && (
                <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <PlayActionMenu
                    onAction={(action) => onAction(action, item)}
                    accent={accent}
                    compact
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
