import { describe, expect, it } from 'vitest';
import { applyLayoutCommand } from './layoutCommands.js';

const layout = [
  { i: 'a', x: 0, y: 0, w: 2, h: 2, minW: 2, minH: 1 },
  { i: 'b', x: 4, y: 0, w: 2, h: 2 },
];

describe('applyLayoutCommand (#61)', () => {
  it('moves and resizes one cell into free space', () => {
    expect(applyLayoutCommand(layout, 'a', 'move-right', 12)).toMatchObject({
      ok: true,
      rect: { x: 1, y: 0, w: 2, h: 2 },
      message: 'Column 2, row 1, 2 by 2',
    });
    expect(applyLayoutCommand(layout, 'a', 'move-down', 12)).toMatchObject({ ok: true, rect: { y: 1 } });
    expect(applyLayoutCommand(layout, 'a', 'wider', 12)).toMatchObject({ ok: true, rect: { w: 3 } });
    expect(applyLayoutCommand(layout, 'a', 'shorter', 12)).toMatchObject({ ok: true, rect: { h: 1 } });
  });

  it('refuses edges, minimum sizes and collisions with a reason', () => {
    expect(applyLayoutCommand(layout, 'a', 'move-left', 12)).toEqual({
      ok: false,
      message: "Can't move left: already at the left edge",
    });
    expect(applyLayoutCommand(layout, 'a', 'move-up', 12).message).toBe("Can't move up: already at the top");
    expect(applyLayoutCommand(layout, 'a', 'narrower', 12).message).toBe(
      "Can't make narrower: the minimum width is 2",
    );
    expect(applyLayoutCommand(layout, 'b', 'move-right', 6).message).toBe(
      "Can't move right: already at the right edge",
    );
    const touching = [layout[0]!, { ...layout[1]!, x: 2 }];
    expect(applyLayoutCommand(touching, 'a', 'wider', 12).message).toBe(
      "Can't make wider: another tile is in the way",
    );
    expect(applyLayoutCommand(touching, 'b', 'move-left', 12).message).toBe(
      "Can't move left: another tile is in the way",
    );
  });
});
