# Feature Specification: Theme Hotfixes

**Feature Branch**: `071-theme-hotfixes`
**Created**: 2026-12-21
**Status**: Complete
**Input**: #77 and #78 (part of epic #68) from the 2026-12-21 live light/dark
theme audit (findings F-02, F-03, F-04, F-06, F-12).

## User Scenario

As a user on either theme, I want every message to be readable, and I want the
page to open in my chosen theme without flashing the other one first.

## Requirements

- **FR-001 (#77)**: Spotify's not-connected instructions MUST use opaque
  secondary text that is readable on normal panels in both themes.
- **FR-002 (#77)**: Error and destructive *text* MUST use a text token that is
  separate from the destructive button fill, and MUST reach ≥4.5:1 on page and
  card surfaces in both themes. White text on the light destructive fill MUST
  also reach ≥4.5:1.
- **FR-003 (#77)**: Clock strip captions MUST be ≥12px with ≥4.5:1 contrast in
  both themes.
- **FR-004 (#78)**: When a signed-in user's theme preference loads, it MUST be
  written to the browser's theme cache, so the pre-paint script applies it
  before first paint on the next load.

## Success Criteria

- **SC-001**: An automated contrast scan of a dashboard with the affected
  widgets and the clock strip reports no failing text in either theme.
- **SC-002**: Tests cover fresh, matching and conflicting theme caches.

## Out of Scope

A "system" theme mode (#80), status colour tokens for other widgets (#81) and
the focus-ring work (#79) are tracked separately under #68.
