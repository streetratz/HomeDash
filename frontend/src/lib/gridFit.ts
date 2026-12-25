/**
 * Grid sizing for the dashboard (#56).
 *
 * `fit` dashboards measure the space they have and pick the largest breakpoint
 * whose layout still fits with comfortable tiles, shrinking tiles from 180 px
 * before falling back to a narrower breakpoint. The lg master layout narrows
 * further (to MIN_LG_FIT_CELL) than derived layouts so a laptop shows the
 * arrangement the user built (#158); rows keep MIN_ROW_HEIGHT so narrow tiles
 * stay readable. `fixed` dashboards keep the original 180 px canvas for wall
 * displays. `kiosk` (#10) fits the lg layout into the viewport's width and height.
 */

export type GridBreakpoint = 'lg' | 'md' | 'sm' | 'xs' | 'xxs';

export interface GridItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number | undefined;
  minH?: number | undefined;
}

export const BREAKPOINT_ORDER: readonly GridBreakpoint[] = ['lg', 'md', 'sm', 'xs', 'xxs'];
export const COLS: Record<GridBreakpoint, number> = { lg: 12, md: 8, sm: 4, xs: 2, xxs: 1 };
/** Widths at or below this render the stacked phone list instead of a grid. */
export const PHONE_MAX_WIDTH = 480;
export const CELL_SIZE = 180;
/** Smallest tile a fit dashboard shrinks to before switching to a narrower layout. */
export const MIN_FIT_CELL = 140;
/** Smallest column width that keeps the lg master layout (12 columns fit from ~1,250 px). */
export const MIN_LG_FIT_CELL = 88;
/** Row height floor for narrow lg columns: tiles stretch at most ~1.4:1 instead of reflowing. */
export const MIN_ROW_HEIGHT = 120;
/** Smallest tile used while editing the 12-column master layout. */
export const MIN_EDIT_CELL = 80;
export const GAP = 12;

/** Pixel width of `cols` columns of `cell` px tiles, including the outer gaps. */
export function gridWidth(cols: number, cell: number): number {
  return cols * cell + (cols + 1) * GAP;
}

/** Largest tile (capped at 180 px) that fits `cols` columns into `width` px. */
function cellFor(width: number, cols: number): number {
  return Math.min(CELL_SIZE, Math.floor((width - (cols + 1) * GAP) / cols));
}

function rowHeightFor(cell: number): number {
  return Math.max(cell, MIN_ROW_HEIGHT);
}

function rightEdge(layout: readonly GridItem[]): number {
  return Math.max(1, ...layout.map((item) => item.x + item.w));
}

function bottomEdge(layout: readonly GridItem[]): number {
  return Math.max(1, ...layout.map((item) => item.y + item.h));
}

/**
 * Derive a smaller breakpoint's layout from the lg master layout: scale widths
 * and pack top-down for md/sm, stack full-width for xs/xxs. A narrowed tile
 * gives up height in proportion (never below its minimum), so wide tiles don't
 * become tall pillars (#158).
 */
export function computeFallbackLayout(
  lgLayout: readonly GridItem[],
  breakpoint: GridBreakpoint,
): GridItem[] {
  const cols = COLS[breakpoint];
  const sorted = [...lgLayout].sort((a, b) => a.y - b.y || a.x - b.x);

  if (cols <= 2) {
    let nextY = 0;
    return sorted.map((item) => {
      const result = { ...item, x: 0, y: nextY, w: cols };
      nextY += item.h;
      return result;
    });
  }

  const colHeights = new Array<number>(cols).fill(0);
  return sorted.map((item) => {
    const w = Math.max(Math.min(2, cols), Math.min(cols, Math.round((item.w / COLS.lg) * cols)));
    const h = Math.max(item.minH ?? 1, Math.min(item.h, Math.ceil((item.h * w) / item.w)));
    let bestX = 0;
    let bestY = Infinity;
    for (let x = 0; x <= cols - w; x++) {
      const top = Math.max(...colHeights.slice(x, x + w));
      if (top < bestY) {
        bestY = top;
        bestX = x;
      }
    }
    for (let c = bestX; c < bestX + w; c++) colHeights[c] = bestY + h;
    return { ...item, x: bestX, y: bestY, w, h };
  });
}

/**
 * Use a saved per-breakpoint layout only when every tile has one and it fits
 * that breakpoint's columns; older "copy to smaller" saves stored lg
 * coordinates verbatim, which can overflow narrower grids.
 */
export function resolveBreakpointLayout(
  lgLayout: readonly GridItem[],
  saved: readonly (GridItem | undefined)[],
  breakpoint: GridBreakpoint,
): GridItem[] {
  if (breakpoint === 'lg') return [...lgLayout];
  const cols = COLS[breakpoint];
  const usable =
    saved.length > 0 && saved.every((item) => item && item.x >= 0 && item.x + item.w <= cols);
  return usable ? (saved as GridItem[]) : computeFallbackLayout(lgLayout, breakpoint);
}

export interface GridFit {
  breakpoint: GridBreakpoint;
  /** Columns rendered (the layout's used width when viewing, 12 when editing). */
  cols: number;
  /** Column width in px. */
  cell: number;
  /** Row height in px (equal to `cell` unless narrow lg columns hit MIN_ROW_HEIGHT). */
  rowHeight: number;
  /** Total grid width in px. */
  width: number;
}

/**
 * Pick the breakpoint and tile size for a container `width` px wide.
 * `layouts` must hold a layout for every breakpoint.
 */
export function chooseGridFit(options: {
  width: number;
  /** Visible height in px; only `kiosk` uses it. */
  height?: number;
  layouts: Record<GridBreakpoint, readonly GridItem[]>;
  mode: 'fit' | 'fixed' | 'kiosk';
  isEditing: boolean;
}): GridFit {
  const { width, height = 0, layouts, mode, isEditing } = options;
  const lgUsed = rightEdge(layouts.lg);

  if (mode === 'kiosk') {
    // Every tile in view on a wall display: shrink to fit the rows too,
    // but never below the editing minimum.
    const rows = bottomEdge(layouts.lg);
    const byHeight = height > 0 ? Math.floor((height - (rows + 1) * GAP) / rows) : CELL_SIZE;
    const cell = Math.max(MIN_EDIT_CELL, Math.min(cellFor(width, lgUsed), byHeight));
    return { breakpoint: 'lg', cols: lgUsed, cell, rowHeight: cell, width: gridWidth(lgUsed, cell) };
  }

  if (mode === 'fixed') {
    const cols = isEditing ? COLS.lg : lgUsed;
    return {
      breakpoint: 'lg',
      cols,
      cell: CELL_SIZE,
      rowHeight: CELL_SIZE,
      width: gridWidth(cols, CELL_SIZE),
    };
  }

  if (isEditing) {
    // Edit the master layout at the size it is viewed at, with room to drag
    // into all 12 columns; scroll sideways only when tiles would get tiny.
    const cell = Math.max(MIN_EDIT_CELL, cellFor(width, lgUsed));
    return {
      breakpoint: 'lg',
      cols: COLS.lg,
      cell,
      rowHeight: rowHeightFor(cell),
      width: gridWidth(COLS.lg, cell),
    };
  }

  const fitAt = (breakpoint: GridBreakpoint): GridFit => {
    const cols = rightEdge(layouts[breakpoint]);
    const cell = Math.max(MIN_EDIT_CELL, cellFor(width, cols));
    return { breakpoint, cols, cell, rowHeight: rowHeightFor(cell), width: gridWidth(cols, cell) };
  };
  for (const breakpoint of BREAKPOINT_ORDER) {
    const fit = fitAt(breakpoint);
    if (fit.cell >= (breakpoint === 'lg' ? MIN_LG_FIT_CELL : MIN_FIT_CELL)) return fit;
  }
  return fitAt('xxs');
}

/**
 * Phone order (#57): the saved xxs layout when it is complete and valid,
 * otherwise the lg reading order. Returns stable keys top to bottom.
 */
export function phoneOrder(
  lgLayout: readonly GridItem[],
  savedXxs: readonly (GridItem | undefined)[],
): string[] {
  return [...resolveBreakpointLayout(lgLayout, savedXxs, 'xxs')]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((item) => item.i);
}

/** Stack items top-down into a one-column (xxs) layout, keeping each height. */
export function stackPhoneLayout(items: readonly { i: string; h: number }[]): GridItem[] {
  let y = 0;
  return items.map(({ i, h }) => {
    const item = { i, x: 0, y, w: 1, h };
    y += h;
    return item;
  });
}

/** Move `key` one step up (-1) or down (+1); returns the same array when it cannot move. */
export function moveInOrder(order: readonly string[], key: string, delta: -1 | 1): readonly string[] {
  const from = order.indexOf(key);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= order.length) return order;
  const next = [...order];
  next[from] = order[to]!;
  next[to] = key;
  return next;
}
