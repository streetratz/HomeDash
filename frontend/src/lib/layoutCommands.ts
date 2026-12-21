/**
 * Move and resize commands for edit mode without dragging (#61).
 *
 * Mirrors the desktop editor's rules: tiles stay inside the columns, keep
 * their widget's minimum size and never overlap (lg uses preventCollision,
 * no compaction). Moves and resizes step one cell; size changes grow or
 * shrink from the right and bottom edges.
 */

import type { GridItem } from './gridFit.js';

export type LayoutCommand =
  | 'move-left'
  | 'move-right'
  | 'move-up'
  | 'move-down'
  | 'narrower'
  | 'wider'
  | 'shorter'
  | 'taller';

export type LayoutCommandResult =
  | { ok: true; rect: { x: number; y: number; w: number; h: number }; message: string }
  | { ok: false; message: string };

const VERB: Record<LayoutCommand, string> = {
  'move-left': 'move left',
  'move-right': 'move right',
  'move-up': 'move up',
  'move-down': 'move down',
  narrower: 'make narrower',
  wider: 'make wider',
  shorter: 'make shorter',
  taller: 'make taller',
};

function overlaps(a: Omit<GridItem, 'i'>, b: Omit<GridItem, 'i'>): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function describeRect(rect: { x: number; y: number; w: number; h: number }): string {
  return `Column ${rect.x + 1}, row ${rect.y + 1}, ${rect.w} by ${rect.h}`;
}

export function applyLayoutCommand(
  layout: readonly GridItem[],
  key: string,
  command: LayoutCommand,
  cols: number,
): LayoutCommandResult {
  const item = layout.find((entry) => entry.i === key);
  if (!item) return { ok: false, message: 'Tile not found' };
  const rect = { x: item.x, y: item.y, w: item.w, h: item.h };
  const minW = item.minW ?? 1;
  const minH = item.minH ?? 1;
  const refuse = (why: string): LayoutCommandResult => ({ ok: false, message: `Can't ${VERB[command]}: ${why}` });

  switch (command) {
    case 'move-left':
      if (rect.x === 0) return refuse('already at the left edge');
      rect.x -= 1;
      break;
    case 'move-right':
      if (rect.x + rect.w >= cols) return refuse('already at the right edge');
      rect.x += 1;
      break;
    case 'move-up':
      if (rect.y === 0) return refuse('already at the top');
      rect.y -= 1;
      break;
    case 'move-down':
      rect.y += 1;
      break;
    case 'narrower':
      if (rect.w <= minW) return refuse(`the minimum width is ${minW}`);
      rect.w -= 1;
      break;
    case 'wider':
      if (rect.x + rect.w >= cols) return refuse('already at the right edge');
      rect.w += 1;
      break;
    case 'shorter':
      if (rect.h <= minH) return refuse(`the minimum height is ${minH}`);
      rect.h -= 1;
      break;
    case 'taller':
      rect.h += 1;
      break;
  }

  if (layout.some((other) => other.i !== key && overlaps(rect, other))) {
    return refuse('another tile is in the way');
  }
  return { ok: true, rect, message: describeRect(rect) };
}
