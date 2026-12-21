# Feature Specification: Configure Widgets Without Edit Mode (#20)

**Feature Branch**: `111-widget-config-decoupled`
**Status**: Complete
**Issue**: #20 (epic #59)

## Problem

Changing a widget's settings, visibility or a tile's title, border or
background required entering layout edit mode and saving the whole layout.
That risked accidental moves and resizes, and was the only way in.

## User Stories

1. As an admin, I open a tile's settings from the live dashboard and save
   without entering edit mode.
2. As an admin, I find every tile in **Settings → Widgets** and configure it
   from there.
3. As an admin, my save never moves or resizes a tile, and never silently
   overwrites a change made elsewhere.

## Acceptance Scenarios

1. Admins see a gear on each live tile (on hover or focus with a fine
   pointer; always on touch, with a 44 px target). Non-admins, the public
   view and kiosk do not.
2. **Settings → Widgets** lists the tiles of a selected dashboard with a
   **Configure** button each; layout changes still go to the editor.
3. **Save** applies widgets, visibility and styling immediately. Geometry
   and breakpoint layouts are unchanged; geometry fields are rejected (422).
4. A save based on an out-of-date tile returns 409 and changes nothing; the
   dialog closes and explains why.
5. A widget id from another tile is rejected (400).
6. Reopening a tile after **Cancel** shows the saved values, not the
   canceled ones.

## Out of Scope / Accepted Risk

- The layout save remains last-writer-wins: a layout save from another tab
  can overwrite a live configuration save. The live save itself is
  protected by the `updatedAt` check.
