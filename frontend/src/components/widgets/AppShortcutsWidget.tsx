/**
 * 078-links-widget (#70): the Links widget (`app_shortcuts`).
 *
 * Presets:
 * - grid: icons reflow into rows; overflow adapts to container height
 *   (S = 1-row scroll, M = 2-row scroll, L = all visible).
 * - list: compact rows with icon and name.
 * - hero: the first link as one large tile with optional subtitle and background.
 */

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ExternalLink, Link as LinkIcon } from 'lucide-react';
import type { WidgetDisplayProps } from './registry.js';
import type { AppShortcutsConfig, ShortcutView } from '../../state/dashboards.js';
import { useShortcuts } from '../../state/appShortcutHooks.js';
import { useIsPublicView } from '../../state/publicView.js';
import { usePublicWidgetSnapshot } from '../../state/publicWidgets.js';
import { ShortcutIcon } from './ShortcutIcon.js';
import { resolveLinkBackground } from './linkBackgrounds.js';

const DEFAULT_CONFIG: AppShortcutsConfig = {
  preset: 'grid',
  columns: 4,
  iconSize: 'md',
  showLabels: true,
  subtitle: null,
  background: null,
};

const ICON_SIZE_CLASS = { sm: 'h-8 w-8', md: 'h-10 w-10', lg: 'h-14 w-14' } as const;

/** Fixed cell widths (px) per icon size — drives flexbox wrapping. */
export const ICON_CELL_WIDTH = { sm: 52, md: 60, lg: 76 } as const;

/** Icon pixel heights (matching Tailwind h-* classes). */
const ICON_PX_HEIGHT = { sm: 32, md: 40, lg: 56 } as const;

const GAP_PX = 4;       // gap-1 (compact spacing — T009)
const PADDING_PX = 16;  // p-2 on anchor (8px × 2 top+bottom)
const LABEL_HEIGHT = 24; // ~2 lines of text-xs leading-tight
const LABEL_GAP = 4;     // gap-1 between icon and label

type OverflowMode = 'single-row' | 'two-row' | 'all';

const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

function subscribeToMobileBreakpoint(onStoreChange: () => void): () => void {
  const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY);
  mediaQuery.addEventListener('change', onStoreChange);
  return () => mediaQuery.removeEventListener('change', onStoreChange);
}

function getMobileBreakpointSnapshot(): boolean {
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

/** Compute item row height based on icon size and label visibility. */
function computeRowHeight(iconSize: 'sm' | 'md' | 'lg', showLabels: boolean): number {
  const iconH = ICON_PX_HEIGHT[iconSize] ?? ICON_PX_HEIGHT.md;
  return iconH + PADDING_PX + (showLabels ? LABEL_GAP + LABEL_HEIGHT : 0);
}

/** Determine overflow mode from available container height. */
function detectOverflowMode(containerHeight: number, rowHeight: number): OverflowMode {
  if (containerHeight <= rowHeight * 1.5) return 'single-row';
  if (containerHeight <= rowHeight * 2.5 + GAP_PX) return 'two-row';
  return 'all';
}

/** Hook: measure container height with ResizeObserver, returns overflow mode. */
function useOverflowMode(
  containerRef: React.RefObject<HTMLDivElement | null>,
  rowHeight: number,
  isMobile: boolean,
): OverflowMode {
  const [mode, setMode] = useState<OverflowMode>('all');

  useEffect(() => {
    if (isMobile) return;

    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setMode(detectOverflowMode(entry.contentRect.height, rowHeight));
    });
    observer.observe(el);

    return () => observer.disconnect();
  }, [containerRef, rowHeight, isMobile]);

  return isMobile ? 'all' : mode;
}

/** Hook: track mobile breakpoint (< 768px). */
function useIsMobile(): boolean {
  return useSyncExternalStore(
    subscribeToMobileBreakpoint,
    getMobileBreakpointSnapshot,
    () => false,
  );
}

export function AppShortcutsWidget({ widget }: WidgetDisplayProps) {
  const cfg: AppShortcutsConfig = { ...DEFAULT_CONFIG, ...(widget.config as Partial<AppShortcutsConfig>) };
  const isPublicView = useIsPublicView();
  const privateQuery = useShortcuts(isPublicView ? '' : widget.id);
  const publicQuery = usePublicWidgetSnapshot<{ shortcuts: ShortcutView[] }>(
    widget.id,
    widget.type,
    isPublicView,
  );
  const query = isPublicView ? publicQuery : privateQuery;
  const shortcuts = (isPublicView ? publicQuery.data?.data : privateQuery.data)?.shortcuts;

  if (query.isLoading) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground text-sm animate-pulse">
        Loading…
      </div>
    );
  }

  if (query.isError && !shortcuts) {
    return (
      <div role="alert" className="flex h-full flex-col items-center justify-center gap-2 text-sm" data-testid="links-error">
        <p className="text-muted-foreground">Couldn&apos;t load links</p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
          className="rounded-md border border-border px-3 py-1 text-xs font-medium text-foreground transition-transform duration-150 ease-out hover:bg-muted active:scale-[0.97] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {query.isFetching ? 'Retrying…' : 'Retry'}
        </button>
      </div>
    );
  }

  if (!shortcuts || shortcuts.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground text-sm" data-testid="app-shortcuts-empty">
        <LinkIcon className="h-8 w-8 opacity-40" aria-hidden />
        <span>No links yet</span>
        {!isPublicView && <span className="text-xs">Open widget settings to add links</span>}
      </div>
    );
  }

  if (cfg.preset === 'list') return <LinksList shortcuts={shortcuts} />;
  if (cfg.preset === 'hero') return <LinkHero shortcut={shortcuts[0] as ShortcutView} cfg={cfg} />;
  return <LinksGrid shortcuts={shortcuts} cfg={cfg} />;
}

function LinksList({ shortcuts }: { shortcuts: ShortcutView[] }) {
  return (
    <ul className="flex h-full flex-col overflow-y-auto scrollbar-hide p-1" data-testid="links-list">
      {shortcuts.map((shortcut) => (
        <li key={shortcut.id}>
          <a
            href={shortcut.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex min-h-11 items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            title={shortcut.url}
          >
            <ShortcutIcon iconKey={shortcut.iconKey} iconUrl={shortcut.iconUrl} className="h-5 w-5 shrink-0" />
            <span className="min-w-0 flex-1 truncate text-sm text-foreground/90 group-hover:text-foreground">
              {shortcut.name}
            </span>
            <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground/50 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}

function LinkHero({ shortcut, cfg }: { shortcut: ShortcutView; cfg: AppShortcutsConfig }) {
  const bgStyle = resolveLinkBackground(cfg.background);
  const onColour = bgStyle !== null;
  return (
    <a
      href={shortcut.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex h-full flex-col items-center justify-center gap-2 overflow-hidden rounded-lg p-4 transition-[transform,filter] duration-150 ease-out hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      style={bgStyle ?? undefined}
      title={shortcut.url}
      data-testid="links-hero"
    >
      {onColour && <div className="absolute inset-0 bg-black/20" aria-hidden />}
      <div className="relative flex aspect-square max-h-[60%] min-h-10 flex-1 items-center">
        <ShortcutIcon
          iconKey={shortcut.iconKey}
          iconUrl={shortcut.iconUrl}
          className={`h-full w-full ${onColour ? 'drop-shadow-md' : ''}`}
          toneClassName={onColour ? 'text-white' : 'text-muted-foreground'}
        />
      </div>
      <span className={`relative text-center text-sm font-medium leading-tight ${onColour ? 'text-white drop-shadow-sm' : ''}`}>
        {shortcut.name}
      </span>
      {cfg.subtitle && (
        <span className={`relative text-center text-xs leading-tight ${onColour ? 'text-white/85 drop-shadow-sm' : 'text-muted-foreground'}`}>
          {cfg.subtitle}
        </span>
      )}
    </a>
  );
}

function LinksGrid({ shortcuts, cfg }: { shortcuts: ShortcutView[]; cfg: AppShortcutsConfig }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isMobile = useIsMobile();
  const rowHeight = computeRowHeight(cfg.iconSize, cfg.showLabels);
  const overflowMode = useOverflowMode(containerRef, rowHeight, isMobile);

  const maxCols = Math.min(Math.max(cfg.columns, 2), 8);
  const cellWidth = ICON_CELL_WIDTH[cfg.iconSize] ?? ICON_CELL_WIDTH.md;
  const isSingleIcon = shortcuts.length === 1;
  const SINGLE_ICON_SIZE = { sm: 'max-h-[35%]', md: 'max-h-[45%]', lg: 'max-h-[55%]' } as const;
  const iconCls = isSingleIcon
    ? `${SINGLE_ICON_SIZE[cfg.iconSize] ?? SINGLE_ICON_SIZE.md} w-auto aspect-square`
    : (ICON_SIZE_CLASS[cfg.iconSize] ?? ICON_SIZE_CLASS.md);

  // Cap inner container width so `columns` config limits icons per row
  const maxInnerWidth = maxCols * cellWidth + (maxCols - 1) * GAP_PX;

  // Outer container classes based on overflow mode
  const outerCls =
    overflowMode === 'single-row'
      ? 'flex h-full items-center justify-center overflow-x-auto overflow-y-hidden scrollbar-hide p-2'
      : 'flex h-full items-center justify-center overflow-y-auto scrollbar-hide p-2';

  // Inner flex container: wrap vs nowrap for single-row mode
  const innerCls =
    overflowMode === 'single-row'
      ? 'flex flex-nowrap gap-1 justify-center'
      : 'flex flex-wrap gap-1 justify-center';

  // For two-row mode, cap visible height to ~2 rows
  const innerStyle: React.CSSProperties =
    overflowMode === 'two-row'
      ? { maxWidth: maxInnerWidth, maxHeight: rowHeight * 2 + GAP_PX, overflowY: 'auto' }
      : overflowMode === 'single-row'
        ? {}  // no width cap — let content scroll horizontally
        : { maxWidth: maxInnerWidth };

  return (
    <div
      ref={containerRef}
      className={outerCls}
      data-testid="app-shortcuts-widget"
      data-overflow-mode={overflowMode}
    >
      <div className={`${innerCls} ${isSingleIcon ? 'h-full' : ''}`} style={innerStyle}>
        {shortcuts.map((shortcut: ShortcutView) => (
          <a
            key={shortcut.id}
            href={shortcut.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`group flex flex-col items-center justify-center gap-1 rounded-lg p-2 text-center shrink-0 transition-colors hover:bg-accent/50 active:scale-95 active:bg-accent/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isSingleIcon ? 'h-full' : ''}`}
            style={{ flexBasis: isSingleIcon ? undefined : cellWidth }}
            title={shortcut.url}
          >
            <ShortcutIcon
              iconKey={shortcut.iconKey}
              iconUrl={shortcut.iconUrl}
              className={`${iconCls} transition-transform group-hover:scale-105`}
            />
            {cfg.showLabels && (
              <span className="max-w-full truncate text-xs leading-tight">{shortcut.name}</span>
            )}
          </a>
        ))}
      </div>
    </div>
  );
}
