# Feature Specification: Dashboard Grid Keeps Its Arrangement

**Issue**: #158 (epic #152). Follow-up to #56.
**Status**: Implemented

## Problem

`fit` dashboards kept the lg master layout only when every used column was at
least 140 px wide. A full 12-column layout therefore needed a container of
1,836 px or more. At 1,440 px it reflowed to the derived 8-column md layout, so
the arrangement a user built on a big screen was not what a laptop showed.

The derived md and sm layouts scaled tile width but kept the lg height. At
768 px a 6×4 tile became a 2×4 pillar of about 365×740 px.

## Requirements

- **FR-1**: In `fit` mode the lg arrangement is kept from 1,280 px to 1,920 px
  without horizontal scrolling. Column width flexes down to 88 px.
- **FR-2**: Below about 120 px, column width and row height are decoupled. Rows
  stay at 120 px, so a 1×1 tile is at most about 1.4:1 rather than
  unreadably small.
- **FR-3**: A derived md or sm tile that is narrowed gives up height in the same
  proportion, never below its widget's minimum height. No derived tile is more
  than twice as tall as it is wide at 768 px, unless the lg tile already is.
- **FR-4**: Saved per-breakpoint layouts, `fixed` canvases and `kiosk` (square
  cells sized to the viewport) are unchanged. Edit mode uses the same row
  height as viewing.
- **FR-5**: No schema, API or saved-layout change.

## Decisions

- **Row height floor rather than square cells at laptop widths.** At 1,280 px a
  square 91 px cell makes 1×1 tiles too small to read. A 120 px floor keeps
  content legible, at the cost of tiles up to 1.36:1 tall instead of square.
- **Proportional height uses `ceil`**, so narrowed tiles keep slightly more room
  rather than less. Tiles that the 2-column minimum widened keep their height.
- **The md layout is rarely used for full-width layouts now.** Twelve 88 px lg
  columns fit in less space than eight 140 px md columns, so a 12-column
  dashboard goes straight from lg to sm. md still serves narrower lg layouts and
  saved md layouts.

## Acceptance

- `gridFit` unit tests cover viewports of 768, 1,024, 1,280, 1,440 and
  1,920 px.
- The E2E `responsiveGrid` spec checks the breakpoint, overflow and tallest-tile
  ratio at 768, 820, 1,024, 1,280, 1,440 and 1,920 px.
- The pre-PR upgrade gate shows saved layouts are untouched.
