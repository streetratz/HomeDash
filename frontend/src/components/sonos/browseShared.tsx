/**
 * Shared building blocks for the Sonos browse tabs: loading/empty/error states
 * and the artwork card with play / queue quick actions.
 */

import { Loader2, Music, Play, Plus, RefreshCw, TriangleAlert } from 'lucide-react';

export interface BrowseAccent {
  text: string;
  btnBg: string;
  dot: string;
  bg: string;
}

export interface BrowseTabProps {
  groupId: string | null;
  accent: BrowseAccent;
}

export function Loading() {
  return (
    <div className="flex items-center justify-center py-8">
      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
    </div>
  );
}

export function Empty({ message }: { message: string }) {
  return <p className="text-xs text-muted-foreground italic text-center py-8">{message}</p>;
}

export function LoadError({
  message,
  retrying,
  onRetry,
}: {
  message: string;
  retrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <TriangleAlert className="h-6 w-6 text-warning-fg" />
      <p className="text-sm text-muted-foreground">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-foreground/[0.06] px-4 text-sm font-medium text-foreground transition-[background-color,transform] duration-150 ease-out can-hover:hover:bg-foreground/[0.1] active:scale-[0.97] disabled:opacity-50"
      >
        <RefreshCw className={`h-4 w-4 ${retrying ? 'animate-spin' : ''}`} />
        Retry
      </button>
    </div>
  );
}

// ─── Item card with play / queue hover actions ──────────────────────────────

export function ItemCard({
  title,
  subtitle,
  imageUrl,
  onPlay,
  onQueue,
  accent,
}: {
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  onPlay?: (() => void) | undefined;
  onQueue?: (() => void) | undefined;
  accent: BrowseAccent;
}) {
  return (
    <div className="group relative flex flex-col items-center gap-1.5 p-2 rounded-xl bg-foreground/[0.04] can-hover:hover:bg-foreground/[0.08] transition-colors duration-150 ease-out text-center">
      <div className="w-full aspect-square rounded-lg overflow-hidden bg-foreground/[0.06]">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Music aria-hidden="true" className="h-6 w-6 text-foreground/10" />
          </div>
        )}
      </div>
      <span className="text-[10px] text-muted-foreground truncate w-full leading-tight">{title}</span>
      {subtitle && (
        <span className="text-[9px] text-muted-foreground truncate w-full leading-tight -mt-1">
          {subtitle}
        </span>
      )}

      {/* Quick actions */}
      {(onPlay || onQueue) && (
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          {onPlay && (
            <button
              onClick={onPlay}
              className={`rounded-full p-2 text-foreground shadow-md transition-transform active:scale-[0.94] ${accent.btnBg}`}
              title="Play now"
              aria-label={`Play ${title}`}
            >
              <Play className="h-4 w-4" />
            </button>
          )}
          {onQueue && (
            <button
              onClick={onQueue}
              className="rounded-full bg-media/60 p-2 text-foreground shadow-md transition-transform active:scale-[0.94] can-hover:hover:bg-media/75"
              title="Add to queue"
              aria-label={`Add ${title} to queue`}
            >
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
