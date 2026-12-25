/**
 * Phase R4/R5: Dashboard grid — renders placeholders on a responsive grid.
 *
 * FR-016: Editable grid with placeholder widgets.
 * FR-016a: Responsive breakpoints — single-column mobile, 2-col tablet, 4+ desktop.
 * FR-017: Solid-color or image background with fill/stretch modes.
 * FR-018/019: Edit mode with drag/drop/resize (admin only).
 * FR-019b: Touch drag handles via draggableHandle config.
 * #56: `fit` dashboards size tiles to the available width (see lib/gridFit).
 */

import { useMemo, useCallback, useState, useEffect, useLayoutEffect, useRef } from 'react';
import ReactGridLayout from 'react-grid-layout';
import type { Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { Eye, GripVertical, Settings, Trash2 } from 'lucide-react';
import type { DashboardView, PlaceholderView } from '../state/dashboards.js';
import type { PlaceholderDraft } from '../state/useEditMode.js';
import { PlaceholderWidget } from './PlaceholderWidget.js';
import { PhoneEditList, draftName } from './PhoneEditList.js';
import { ArrangeMenu } from './ArrangeMenu.js';
import { WidgetRenderer } from './WidgetRenderer.js';
import { widgetRegistry } from './widgets/registry.js';
import { Button } from './ui/button.js';
import { resolveThemeColor } from '../lib/themeColor.js';
import {
  BREAKPOINT_ORDER,
  GAP,
  PHONE_MAX_WIDTH,
  chooseGridFit,
  phoneOrder,
  resolveBreakpointLayout,
  type GridBreakpoint,
} from '../lib/gridFit.js';
import { applyLayoutCommand, describeRect, type LayoutCommand, type LayoutCommandResult } from '../lib/layoutCommands.js';

const MARGIN: [number, number] = [GAP, GAP];

/** Look up per-widget-type min sizes from the registry. */
function getWidgetMinSize(ph: PlaceholderView | PlaceholderDraft): { minW: number; minH: number } {
  const wType = 'widgets' in ph && (ph as PlaceholderView).widgets?.[0]?.type;
  const def = wType ? widgetRegistry.get(wType) : undefined;
  return { minW: def?.minW ?? 1, minH: def?.minH ?? 1 };
}

/** Edit-mode 1×1 grid overlay so users can see cell boundaries. */
function GridOverlay({ cols, rowHeight, margin }: { cols: number; rowHeight: number; margin: [number, number] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState(8);

  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const h = entries[0]?.contentRect.height ?? 0;
      setRows(Math.ceil(h / (rowHeight + margin[1])) || 8);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [rowHeight, margin]);

  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push(<div key={`${r}-${c}`} className="rounded border border-foreground/10" />);
    }
  }

  return (
    <div
      ref={ref}
      className="pointer-events-none absolute inset-0 z-0"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridAutoRows: rowHeight,
        gap: margin[0],
        padding: margin[0],
      }}
    >
      {cells}
    </div>
  );
}

interface DashboardGridProps {
  dashboard: DashboardView;
  /** Edit mode state */
  isEditing?: boolean;
  editLayout?: PlaceholderDraft[] | undefined;
  onPositionChange?: (stableKey: string, x: number, y: number, w: number, h: number) => void;
  onBreakpointPositionChange?: (stableKey: string, breakpoint: string, x: number, y: number, w: number, h: number) => void;
  onActiveBreakpointChange?: (breakpoint: string) => void;
  onPlaceholderEdit?: (stableKey: string) => void;
  onPlaceholderDelete?: (stableKey: string) => void;
  onPhoneOrderChange?: (orderedKeys: readonly string[]) => void;
  /** #20: admin-only Configure button on live tiles (outside edit mode). */
  onPlaceholderConfigure?: (stableKey: string) => void;
  /** #10: fit the lg layout to the visible width and height (read-only). */
  kiosk?: boolean;
}

export function DashboardGrid({
  dashboard,
  isEditing = false,
  editLayout,
  onPositionChange,
  onBreakpointPositionChange,
  onActiveBreakpointChange,
  onPlaceholderEdit,
  onPlaceholderDelete,
  onPhoneOrderChange,
  onPlaceholderConfigure,
  kiosk = false,
}: DashboardGridProps) {
  const { backgroundType, backgroundColor, backgroundUrl, backgroundDisplayMode } = dashboard;

  // Use editLayout when editing, otherwise server placeholders
  const activePlaceholders = isEditing && editLayout ? editLayout : dashboard.placeholders;

  // Build per-breakpoint RGL layouts with responsive fallbacks
  const lgLayout: Layout[] = useMemo(
    () =>
      activePlaceholders.map((ph) => {
        const { minW, minH } = getWidgetMinSize(ph);
        return {
          i: ph.stableKey,
          x: ph.x,
          y: ph.y,
          w: ph.w,
          h: ph.h,
          minW,
          minH,
        };
      }),
    [activePlaceholders],
  );

  const layouts = useMemo(() => {
    const result = {} as Record<GridBreakpoint, Layout[]>;
    for (const bp of BREAKPOINT_ORDER) {
      const saved = activePlaceholders.map((ph) => {
        const bpLayout = 'layouts' in ph ? ph.layouts?.[bp] : undefined;
        return bpLayout ? { ...getWidgetMinSize(ph), i: ph.stableKey, ...bpLayout } : undefined;
      });
      result[bp] = resolveBreakpointLayout(lgLayout, saved, bp);
    }
    return result;
  }, [lgLayout, activePlaceholders]);

  const phoneKeys = useMemo(() => phoneOrder(lgLayout, layouts.xxs), [lgLayout, layouts]);

  // Measure the space the grid can use (the outer wrapper never depends on the grid's width).
  const outerRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(() => window.innerWidth);
  // Kiosk only: viewport height below the grid's top edge.
  const [availableHeight, setAvailableHeight] = useState(0);
  useLayoutEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0) setAvailableWidth(el.clientWidth);
      if (kiosk) setAvailableHeight(Math.max(0, window.innerHeight - el.getBoundingClientRect().top));
    };
    measure();
    if (kiosk) window.addEventListener('resize', measure);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [kiosk]);

  const layoutMode = kiosk ? 'kiosk' : dashboard.layoutMode;
  const fit = useMemo(
    () =>
      chooseGridFit({
        width: availableWidth,
        height: availableHeight,
        layouts,
        mode: layoutMode,
        isEditing,
      }),
    [availableWidth, availableHeight, layouts, layoutMode, isEditing],
  );
  const activeBreakpoint = fit.breakpoint;

  // WCAG 2.4.3: tab order follows the visual (row, then column) order of the active layout.
  // Edit mode keeps data order so keyboard moves never re-parent the focused tile.
  const viewOrder = useMemo(() => {
    const rank = new Map(
      [...layouts[activeBreakpoint]]
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .map((item, index) => [item.i, index]),
    );
    return [...dashboard.placeholders].sort(
      (a, b) => (rank.get(a.stableKey) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.stableKey) ?? Number.MAX_SAFE_INTEGER),
    );
  }, [layouts, activeBreakpoint, dashboard.placeholders]);

  useEffect(() => {
    onActiveBreakpointChange?.(activeBreakpoint);
  }, [activeBreakpoint, onActiveBreakpointChange]);

  // Sync positions on drag/resize stop (not every tick)
  const handleItemStop = useCallback(
    (_layout: Layout[], _oldItem: Layout, newItem: Layout) => {
      if (activeBreakpoint === 'lg') {
        onPositionChange?.(newItem.i, newItem.x, newItem.y, newItem.w, newItem.h);
      } else {
        onBreakpointPositionChange?.(newItem.i, activeBreakpoint, newItem.x, newItem.y, newItem.w, newItem.h);
      }
    },
    [onPositionChange, onBreakpointPositionChange, activeBreakpoint],
  );

  // #61: keyboard and button moves follow the same rules as dragging on lg.
  const handleLayoutCommand = useCallback(
    (key: string, command: LayoutCommand): LayoutCommandResult => {
      const result = applyLayoutCommand(layouts.lg, key, command, fit.cols);
      if (result.ok) onPositionChange?.(key, result.rect.x, result.rect.y, result.rect.w, result.rect.h);
      return result;
    },
    [layouts, fit.cols, onPositionChange],
  );

  // Background styles
  const backgroundStyle = useMemo(() => {
    if (backgroundType === 'image' && backgroundUrl) {
      return {
        backgroundImage: `url(${backgroundUrl})`,
        backgroundSize: backgroundDisplayMode === 'stretch' ? '100% 100%' : 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat' as const,
        backgroundAttachment: 'fixed' as const,
      };
    }
    if (backgroundType === 'solid' && backgroundColor) {
      return { backgroundColor };
    }
    return {};
  }, [backgroundType, backgroundColor, backgroundUrl, backgroundDisplayMode]);

  // Mobile detection — use stacked layout without fixed heights
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= PHONE_MAX_WIDTH);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${PHONE_MAX_WIDTH}px)`);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Mobile stacked layout — widgets auto-expand, no internal scroll
  if (isMobile && isEditing && editLayout) {
    return (
      <div className="flex min-h-full flex-col gap-3 p-3" data-testid="dashboard-grid" data-phone-edit>
        <PhoneEditList
          drafts={editLayout}
          order={phoneKeys}
          onReorder={(keys) => onPhoneOrderChange?.(keys)}
          onEdit={(key) => onPlaceholderEdit?.(key)}
          onDelete={(key) => onPlaceholderDelete?.(key)}
        />
      </div>
    );
  }

  if (isMobile && !isEditing) {
    const byKey = new Map(dashboard.placeholders.map((ph) => [ph.stableKey, ph]));
    const sorted = phoneKeys.flatMap((key) => byKey.get(key) ?? []);
    const mobileBackgroundStyle = {
      ...backgroundStyle,
      backgroundAttachment: 'scroll' as const,
    };
    return (
      <div
        className="relative flex min-h-full flex-col gap-3 overflow-x-clip p-3"
        style={mobileBackgroundStyle}
        data-testid="dashboard-grid"
        data-auto-height
      >
        {sorted.map((ph) => (
          <div key={ph.stableKey} className="tile-host relative min-w-0" data-testid={`placeholder-${ph.stableKey}`}>
            <PlaceholderWidget placeholder={ph} autoHeight />
            {onPlaceholderConfigure && (
              <TileConfigureButton placeholder={ph} onConfigure={onPlaceholderConfigure} />
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={outerRef}
      className="w-full min-h-full overflow-x-auto"
      style={backgroundStyle}
      data-layout-mode={layoutMode}
      data-breakpoint={activeBreakpoint}
    >
    <div
      className={`relative min-h-full ${kiosk ? 'mx-auto' : ''} ${isEditing ? 'ring-2 ring-dashed ring-info/50' : ''}`}
      style={{ width: `${fit.width}px` }}
      data-testid="dashboard-grid"
    >
      {isEditing && (
        <GridOverlay
          cols={fit.cols}
          rowHeight={fit.rowHeight}
          margin={MARGIN}
        />
      )}
      <ReactGridLayout
        width={fit.width}
        layout={layouts[activeBreakpoint]}
        cols={fit.cols}
        rowHeight={fit.rowHeight}
        margin={MARGIN}
        isDraggable={isEditing}
        isResizable={isEditing}
        compactType={activeBreakpoint === 'lg' ? null : 'vertical'}
        preventCollision={activeBreakpoint === 'lg'}
        useCSSTransforms
        draggableHandle=".drag-handle"
        draggableCancel=".no-drag"
        onDragStop={isEditing ? handleItemStop : undefined}
        onResizeStop={isEditing ? handleItemStop : undefined}
      >
        {isEditing && editLayout
          ? editLayout.map((ph) => (
              <div key={ph.stableKey} data-testid={`placeholder-${ph.stableKey}`}>
                <EditablePlaceholder
                  draft={ph}
                  position={describeGridItem(layouts.lg, ph.stableKey)}
                  onCommand={(command) => handleLayoutCommand(ph.stableKey, command)}
                  onEdit={() => onPlaceholderEdit?.(ph.stableKey)}
                  onDelete={() => onPlaceholderDelete?.(ph.stableKey)}
                />
              </div>
            ))
          : viewOrder.map((ph) => (
              <div key={ph.stableKey} className="tile-host" data-testid={`placeholder-${ph.stableKey}`}>
                <PlaceholderWidget placeholder={ph} />
                {onPlaceholderConfigure && (
                  <TileConfigureButton placeholder={ph} onConfigure={onPlaceholderConfigure} />
                )}
              </div>
            ))}
      </ReactGridLayout>
    </div>
    </div>
  );
}

// ── Live tile Configure button (#20) ──────────────────────────────────────────

function TileConfigureButton({
  placeholder,
  onConfigure,
}: {
  placeholder: PlaceholderView;
  onConfigure: (stableKey: string) => void;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="tile-configure absolute -right-2 -top-2 z-30 h-7 w-7 rounded-full border border-border bg-card text-muted-foreground shadow-sm hover:bg-muted hover:text-foreground"
      onClick={() => onConfigure(placeholder.stableKey)}
      aria-label={`Configure ${draftName(placeholder)}`}
      data-testid={`configure-${placeholder.stableKey}`}
    >
      <Settings className="h-3.5 w-3.5" aria-hidden="true" />
    </Button>
  );
}

// ── Editable placeholder wrapper ──────────────────────────────────────────────

function describeGridItem(layout: readonly Layout[], key: string): string {
  const item = layout.find((entry) => entry.i === key);
  return item ? describeRect(item) : '';
}

interface EditablePlaceholderProps {
  draft: PlaceholderDraft;
  position: string;
  onCommand: (command: LayoutCommand) => LayoutCommandResult;
  onEdit: () => void;
  onDelete: () => void;
}

function EditablePlaceholder({ draft, position, onCommand, onEdit, onDelete }: EditablePlaceholderProps) {
  const { borderColor, borderSize, showBorder, title, opacity, widgets } = draft;
  const bgOpacity = Math.max(0, Math.min(1, opacity));
  const exposedCount = widgets.filter((widget) => widget.publicVisibility !== 'hidden').length;

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden rounded-lg"
      style={{ border: showBorder ? `${borderSize}px solid ${resolveThemeColor(borderColor, { adaptWhite: true })}` : `${borderSize}px solid transparent` }}
    >
      {/* Translucent background */}
      <div
        className="pointer-events-none absolute inset-0 rounded-[8px] bg-card"
        style={{ opacity: bgOpacity }}
        aria-hidden="true"
      />

      {/* Content */}
      <div className="relative z-10 flex h-full flex-col">
        {/* Drag handle bar + edit controls */}
        <div className="drag-handle flex cursor-grab items-center justify-between bg-muted/60 px-1.5 py-1 active:cursor-grabbing">
          <div className="flex items-center gap-1.5 min-w-0">
            <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" aria-label="Drag to reorder" />
            {title && (
              <span className="truncate text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {title}
              </span>
            )}
          </div>
          <div className="no-drag flex items-center gap-0.5">
            {exposedCount > 0 && (
              <span
                className="mr-1 inline-flex min-h-8 items-center gap-1 rounded-md bg-warning/15 px-2 text-xs font-medium text-warning-fg"
                aria-label={`${exposedCount} publicly exposed ${exposedCount === 1 ? 'widget' : 'widgets'}`}
              >
                <Eye className="h-3.5 w-3.5" />
                {exposedCount}
              </span>
            )}
            <ArrangeMenu name={draftName(draft)} position={position} onCommand={onCommand} />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={onEdit}
              aria-label="Configure placeholder"
            >
              <Settings className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-danger-fg hover:text-danger-fg"
              onClick={onDelete}
              aria-label="Delete placeholder"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Widget preview (read-only in edit mode) */}
        <div className="flex-1 overflow-hidden opacity-60 pointer-events-none">
          {widgets.length > 0 ? (
            <div className="overflow-y-auto h-full">
              {widgets.map((wd) => {
                const config = (() => { try { return JSON.parse(wd.configJson) as Record<string, unknown>; } catch { return {}; } })();
                return (
                  <WidgetRenderer
                    key={wd.draftId}
                    widget={{
                      id: wd.persistedId ?? wd.draftId,
                      type: wd.type,
                      orderIndex: wd.orderIndex,
                      config,
                      publicVisibility: wd.publicVisibility,
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="text-xs text-muted-foreground">Empty</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
