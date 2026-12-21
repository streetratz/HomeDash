# Feature Specification: One Reordering Approach for Lists

**Feature Branch**: `084-single-dnd`
**Status**: Complete
**Issue**: #51 (part of epic #48)

## Problem

The widget list in the placeholder editor used `@hello-pangea/dnd`, a second
drag-and-drop library next to react-grid-layout, only to reorder a short
list. Settings lists already reorder with Move up / Move down buttons, so the
editor behaved differently and shipped an extra library.

## User Story

As an admin editing a placeholder, I reorder its widgets the same way I
reorder settings lists, with touch, mouse or keyboard.

### Acceptance Scenarios

1. **Given** a placeholder with several widgets, **when** I press Move down on
   a widget, **then** it swaps with the next one, the change is announced, and
   focus stays on that widget's controls.
2. **Given** the first or last widget, **then** Move up or Move down is
   disabled; if the pressed button becomes disabled, focus moves to the other.
3. **Given** a single widget, **then** no reorder buttons are shown.

## Requirements

- **FR-001**: `WidgetListEditor` reorders with named Move up / Move down
  buttons in a semantic list, with a polite live-region announcement.
- **FR-002**: `@hello-pangea/dnd` is removed from the frontend dependencies.
- **FR-003**: Dashboard tile layout keeps using react-grid-layout (unchanged).
- **FR-004**: Record the bundle change.

## Decision: buttons instead of drag

Lists here hold a handful of widgets. Buttons work identically on touch,
mouse and keyboard, match the settings lists, and need no library. Tile
layout on the dashboard is spatial and keeps react-grid-layout.
