# Feature Specification: Move and Resize Tiles Without Dragging (#61)

**Feature Branch**: `105-keyboard-layout-edit`
**Status**: Complete
**Issue**: #61 (epic #59, Accessibility)

## Problem

On desktop, the only way to arrange tiles was to drag them with a pointer.
Keyboard, switch and screen-reader users could not move or resize a tile,
and nobody could make a precise one-cell change. Phone editing already has
Move up and Move down.

## User Stories

1. As a keyboard user in Edit Mode, I can move a tile one cell at a time and
   make it wider, narrower, taller or shorter.
2. As a screen-reader user, I hear the tile's new position and size after
   each change, or the reason a change was refused.

## Acceptance Scenarios

1. Each tile's edit bar has a "Move or resize {name}" button that opens a
   menu with four move buttons and four size buttons; focus moves into it.
2. Arrow keys move the tile; Shift with an arrow key resizes it.
3. After a change, a status line reads "Column X, row Y, W by H".
4. A refused change reads "Can't <action>: <reason>". The reasons are: the
   edge of the grid, the widget's minimum size, or another tile in the way.
   Tiles never overlap.
5. Escape closes the menu and returns focus to its button.
6. Saving the layout stores the new position and size.

## Out of Scope

- Phone editing (it already has Move up and Move down).
- Pushing other tiles out of the way; the desktop grid does not compact.
