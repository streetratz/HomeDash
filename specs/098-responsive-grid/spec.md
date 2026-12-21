# Feature Specification: Responsive Dashboard Grid (#56)

**Feature Branch**: `098-responsive-grid`
**Status**: Complete
**Issue**: #56 (part of epic #55)

## Problem

- The grid always rendered the 12-column `lg` layout on a fixed 2316 px
  canvas with 180 px tiles. On laptops and tablets a wide dashboard scrolled
  sideways, and the saved or derived `md`/`sm` layouts were never shown.
- Editing used the same fixed canvas, so arranging a 12-column dashboard on
  a 1440 px screen meant scrolling while dragging.
- Wall displays that are arranged pixel-for-pixel still need the fixed
  canvas, so it cannot simply be removed.

## User Story

As a household member, a dashboard fits whatever screen I open it on without
sideways scrolling. As the admin, I can keep a fixed canvas for a wall
display.

### Acceptance Scenarios

1. **Given** a `fit` dashboard (the default) wider than the screen, **then**
   tiles shrink from 180 px down to 140 px before the grid switches to the
   `md`, `sm` or `xs` layout, and the grid never scrolls sideways above
   phone width (checked at 820, 1024 and 1440 px).
2. **Given** a layout that already fits with 180 px tiles, **then** it looks
   exactly as before.
3. **Given** a breakpoint with no saved layout, or a saved layout that
   overflows its columns, **then** the layout is derived from `lg`.
4. **Given** the dashboard dialog, **when** the admin picks "Fixed canvas
   (wall display)", **then** tiles stay 180 px and the grid scrolls inside
   itself; the page itself never scrolls sideways.
5. **Given** edit mode on a `fit` dashboard, **then** all 12 columns are
   shown at the viewing tile size, shrinking to fit the screen (minimum
   80 px) before scrolling.
6. **Given** export, import, duplicate, **then** the layout mode is kept;
   exports without it import as `fit`, and unknown values are rejected (422).

## Decisions

- **Per-dashboard setting.** `dashboards.layout_mode` (`fit` | `fixed`,
  default `fit`, migration 0039). Existing dashboards become `fit`; layouts
  that already fit are unchanged, wider ones stop scrolling.
- **Breakpoint by fit, not by window width.** The grid measures its own
  container and picks the first of `lg`, `md`, `sm`, `xs` whose used columns
  fit with tiles of at least 140 px (`MIN_FIT_CELL`), capped at 180 px. The
  logic is a pure helper in `lib/gridFit.ts`.
- **Left-aligned.** Leftover space stays on the right, as before, so the
  grid lines up with the header.
- **Edit the master layout.** Editing always uses `lg`. Per-breakpoint and
  phone editing belong to #57 and #87.
- **Saved layouts must fit.** "Apply to Smaller Sizes" stores `lg`
  coordinates unchanged; such a layout is only used where it fits.
- **Phone view unchanged.** At 480 px and below the stacked list stays.
- **Export version stays 3.** `layoutMode` is optional on import.

## Out of Scope

- Phone and tablet editing (#57, #87), kiosk mode (#10).
