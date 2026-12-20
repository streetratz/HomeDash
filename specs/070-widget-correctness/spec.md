# Feature Specification: Widget Correctness

**Feature Branch**: `070-widget-correctness`
**Created**: 2026-12-21
**Status**: In Progress
**Input**: Epic #30 (sub-issues #31, #33–#35, #44–#47, #86) from the 2026-12-21
UI and code audit and the live theme audit. #32 was already fixed by #90.

## User Scenario

As a household member using a wall display or phone, I want every widget I add
to work as its settings describe. One broken widget must not take down the rest
of the dashboard, and a display left running for days must stay correct.

## Requirements

- **FR-001 (#86)**: A widget that throws while rendering MUST be contained to
  its own tile. The tile MUST show a themed fallback with a retry and a hint to
  check the widget's settings. The rest of the dashboard and navigation
  MUST keep working. Route-level errors MUST render a themed page, not the
  router's default page. Stocks MUST tolerate missing or non-array `groups`.
- **FR-002 (#31)**: The System Status widget MUST send a valid request and show
  Up/Down per service. A failed check MUST show an error state with a retry
  instead of loading forever.
- **FR-003 (#33)**: The Iframe widget MUST NOT be offered in the widget picker,
  because the CSP blocks framing. Existing iframe tiles MUST render as a titled
  link card that opens the URL in a new tab. The CSP MUST NOT be loosened.
- **FR-004 (#34)**: The Calendar widget's date range MUST roll over at local
  midnight and when the page returns to the foreground.
- **FR-005 (#35)**: Photo Frame and screensaver MUST display both folder and
  URL-list sources. Filenames containing `%` or non-ASCII characters MUST render.
- **FR-006 (#44)**: Duplicating a dashboard MUST preserve App Shortcuts groups,
  shortcuts, their order, and per-breakpoint layouts. Duplicates stay hidden by
  default.
- **FR-007 (#45)**:
  - Docker MUST sort running containers first and then apply the item limit.
  - Weather and the screensaver MUST accept latitude or longitude `0`.
  - The minute-only Clock MUST tick on the minute boundary and resync on
    visibility change.
- **FR-008 (#46)**: A user with no dashboard preference MUST see the first
  dashboard visible to them. Creating a first dashboard MUST select it.
- **FR-009 (#47)**: Stocks settings that have no effect MUST be hidden, with
  their stored fields kept for compatibility. Unused stock hooks MUST be removed.

## Success Criteria

- **SC-001**: Each FR has at least one automated test that fails without the fix.
- **SC-002**: A dashboard with a Stocks widget whose stored config is `{}`
  renders every other widget and the navigation.
- **SC-003**: Backend and frontend tests, typecheck, lint, and the upgrade gate
  pass.
