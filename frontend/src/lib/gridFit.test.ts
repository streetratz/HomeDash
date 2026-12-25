import { describe, expect, it } from 'vitest';
import {
  BREAKPOINT_ORDER,
  chooseGridFit,
  computeFallbackLayout,
  moveInOrder,
  phoneOrder,
  resolveBreakpointLayout,
  stackPhoneLayout,
  type GridBreakpoint,
  type GridItem,
} from './gridFit.js';

function layoutsFor(lg: GridItem[]): Record<GridBreakpoint, GridItem[]> {
  const result = {} as Record<GridBreakpoint, GridItem[]>;
  for (const bp of BREAKPOINT_ORDER) result[bp] = resolveBreakpointLayout(lg, [], bp);
  return result;
}

const sixWide = layoutsFor([
  { i: 'a', x: 0, y: 0, w: 4, h: 2 },
  { i: 'b', x: 4, y: 0, w: 2, h: 2 },
]);
const twelveWide = layoutsFor([
  { i: 'a', x: 0, y: 0, w: 6, h: 2 },
  { i: 'b', x: 6, y: 0, w: 6, h: 2 },
  { i: 'c', x: 0, y: 2, w: 3, h: 1 },
]);

describe('chooseGridFit', () => {
  it('leaves a layout that already fits at full-size tiles unchanged', () => {
    expect(chooseGridFit({ width: 1440, layouts: sixWide, mode: 'fit', isEditing: false })).toEqual(
      {
        breakpoint: 'lg',
        cols: 6,
        cell: 180,
        rowHeight: 180,
        width: 6 * 180 + 7 * 12,
      },
    );
  });

  it('shrinks tiles before switching to a narrower layout', () => {
    const fit = chooseGridFit({ width: 1920, layouts: twelveWide, mode: 'fit', isEditing: false });
    expect(fit).toMatchObject({ breakpoint: 'lg', cols: 12, cell: 147 });
  });

  // Container widths are the viewport minus the shell's 2 × 16 px padding.
  it('keeps the lg arrangement from 1280 to 1920 px, flexing column width (#158)', () => {
    for (const viewport of [1280, 1440, 1920]) {
      const fit = chooseGridFit({ width: viewport - 32, layouts: twelveWide, mode: 'fit', isEditing: false });
      expect(fit).toMatchObject({ breakpoint: 'lg', cols: 12 });
      expect(fit.rowHeight).toBeGreaterThanOrEqual(fit.cell);
      expect(fit.rowHeight / fit.cell).toBeLessThanOrEqual(1.4);
    }
    expect(
      chooseGridFit({ width: 1440 - 32, layouts: twelveWide, mode: 'fit', isEditing: false }),
    ).toMatchObject({ cell: 104, rowHeight: 120 });
  });

  it('switches to the derived sm layout with square tiles on tablets', () => {
    for (const viewport of [768, 1024]) {
      const fit = chooseGridFit({ width: viewport - 32, layouts: twelveWide, mode: 'fit', isEditing: false });
      expect(fit.breakpoint).toBe('sm');
      expect(fit.rowHeight).toBe(fit.cell);
    }
  });

  it('never needs sideways scrolling above phone width', () => {
    for (let width = 481; width <= 2560; width += 7) {
      for (const layouts of [sixWide, twelveWide]) {
        expect(
          chooseGridFit({ width, layouts, mode: 'fit', isEditing: false }).width,
        ).toBeLessThanOrEqual(width);
      }
    }
  });

  it('keeps the 180 px canvas in fixed mode', () => {
    expect(
      chooseGridFit({ width: 820, layouts: twelveWide, mode: 'fixed', isEditing: false }),
    ).toMatchObject({
      breakpoint: 'lg',
      cols: 12,
      cell: 180,
    });
    expect(
      chooseGridFit({ width: 820, layouts: sixWide, mode: 'fixed', isEditing: true }).cols,
    ).toBe(12);
  });

  it('edits the 12-column master layout at the size it is viewed at', () => {
    expect(
      chooseGridFit({ width: 1440, layouts: sixWide, mode: 'fit', isEditing: true }),
    ).toMatchObject({
      breakpoint: 'lg',
      cols: 12,
      cell: 180,
    });
    expect(
      chooseGridFit({ width: 600, layouts: twelveWide, mode: 'fit', isEditing: true }).cell,
    ).toBe(80);
  });
});

describe('resolveBreakpointLayout', () => {
  const lg: GridItem[] = [{ i: 'a', x: 8, y: 0, w: 4, h: 1 }];

  it('uses a saved layout that fits the breakpoint', () => {
    const saved = [{ i: 'a', x: 4, y: 0, w: 4, h: 1 }];
    expect(resolveBreakpointLayout(lg, saved, 'md')).toEqual(saved);
  });

  it('derives the layout when a saved one overflows or is missing', () => {
    expect(resolveBreakpointLayout(lg, [{ i: 'a', x: 8, y: 0, w: 4, h: 1 }], 'md')).toEqual([
      { i: 'a', x: 0, y: 0, w: 3, h: 1 },
    ]);
    expect(resolveBreakpointLayout(lg, [undefined], 'xs')).toEqual([
      { i: 'a', x: 0, y: 0, w: 2, h: 1 },
    ]);
  });
});

describe('computeFallbackLayout', () => {
  it('narrows tall tiles without turning them into pillars (#158)', () => {
    const lg: GridItem[] = [
      { i: 'wide', x: 0, y: 0, w: 6, h: 4 },
      { i: 'floor', x: 6, y: 0, w: 6, h: 4, minH: 3 },
      { i: 'pillar', x: 0, y: 4, w: 1, h: 4 },
    ];
    const sm = new Map(computeFallbackLayout(lg, 'sm').map((item) => [item.i, item]));
    expect(sm.get('wide')).toMatchObject({ w: 2, h: 2 });
    expect(sm.get('floor')).toMatchObject({ w: 2, h: 3 });
    // A tile widened by the 2-column minimum keeps its height.
    expect(sm.get('pillar')).toMatchObject({ w: 2, h: 4 });
  });

  it('keeps every derived tile at most twice as tall as it is wide at 768 px', () => {
    const lg: GridItem[] = [
      { i: 'a', x: 0, y: 0, w: 6, h: 4 },
      { i: 'b', x: 6, y: 0, w: 3, h: 3 },
      { i: 'c', x: 9, y: 0, w: 3, h: 2 },
      { i: 'd', x: 0, y: 4, w: 12, h: 2 },
    ];
    const layouts = layoutsFor(lg);
    const fit = chooseGridFit({ width: 768 - 32, layouts, mode: 'fit', isEditing: false });
    for (const item of layouts[fit.breakpoint]) {
      const width = item.w * fit.cell + (item.w - 1) * 12;
      const height = item.h * fit.rowHeight + (item.h - 1) * 12;
      expect(height / width).toBeLessThanOrEqual(2);
    }
  });
});

describe('phone order', () => {
  const lg: GridItem[] = [
    { i: 'a', x: 0, y: 0, w: 6, h: 2 },
    { i: 'b', x: 6, y: 0, w: 6, h: 1 },
    { i: 'c', x: 0, y: 2, w: 12, h: 3 },
  ];

  it('follows lg reading order without a saved phone layout', () => {
    expect(phoneOrder(lg, [undefined, undefined, undefined])).toEqual(['a', 'b', 'c']);
  });

  it('uses a complete saved phone layout', () => {
    const saved = stackPhoneLayout([
      { i: 'c', h: 3 },
      { i: 'a', h: 2 },
      { i: 'b', h: 1 },
    ]);
    const byKey = new Map(saved.map((item) => [item.i, item]));
    expect(phoneOrder(lg, lg.map((item) => byKey.get(item.i)))).toEqual(['c', 'a', 'b']);
  });

  it('ignores a partial or lg-copied phone layout', () => {
    expect(phoneOrder(lg, [{ i: 'a', x: 0, y: 9, w: 1, h: 2 }, undefined, undefined])).toEqual(['a', 'b', 'c']);
    expect(phoneOrder(lg, lg)).toEqual(['a', 'b', 'c']);
  });

  it('stacks heights cumulatively in one column', () => {
    expect(stackPhoneLayout([{ i: 'a', h: 2 }, { i: 'b', h: 1 }])).toEqual([
      { i: 'a', x: 0, y: 0, w: 1, h: 2 },
      { i: 'b', x: 0, y: 2, w: 1, h: 1 },
    ]);
  });

  it('moves one step and refuses to move past either end', () => {
    const order = ['a', 'b', 'c'];
    expect(moveInOrder(order, 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(moveInOrder(order, 'b', 1)).toEqual(['a', 'c', 'b']);
    expect(moveInOrder(order, 'a', -1)).toBe(order);
    expect(moveInOrder(order, 'c', 1)).toBe(order);
    expect(moveInOrder(order, 'z', 1)).toBe(order);
  });
});

describe('chooseGridFit kiosk (#10)', () => {
  const tall = layoutsFor([{ i: 'a', x: 0, y: 0, w: 12, h: 10 }]);

  it('fills a 1920 px wall display with the 12-column layout', () => {
    expect(chooseGridFit({ width: 1920, height: 1144, layouts: twelveWide, mode: 'kiosk', isEditing: false })).toEqual({
      breakpoint: 'lg',
      cols: 12,
      cell: 147,
      rowHeight: 147,
      width: 1920,
    });
  });

  it('keeps square 12-column tiles on a 1280 px panel', () => {
    expect(chooseGridFit({ width: 1280, height: 744, layouts: twelveWide, mode: 'kiosk', isEditing: false })).toMatchObject({
      breakpoint: 'lg',
      cols: 12,
      cell: 93,
      rowHeight: 93,
    });
  });

  it('shrinks tiles so every row fits the height, down to the minimum', () => {
    expect(chooseGridFit({ width: 1920, height: 1144, layouts: tall, mode: 'kiosk', isEditing: false }).cell).toBe(101);
    expect(chooseGridFit({ width: 1920, height: 400, layouts: tall, mode: 'kiosk', isEditing: false }).cell).toBe(80);
  });
});
