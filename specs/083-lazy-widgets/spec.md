# Feature Specification: Lazy-Load Widgets and the Widget Editor

**Feature Branch**: `083-lazy-widgets`
**Status**: Complete
**Issue**: #50 (part of epic #48)

## Problem

The widget registry imported all 30 widget display components and config
forms up front, so the dashboard chunk carried every widget's code (and the
config editor and screensaver) even when a dashboard uses only a few widgets
and the editor is never opened.

## User Story

As a user opening a dashboard, I download only the widgets on that dashboard.
The editor and screensaver load the first time I need them.

### Acceptance Scenarios

1. **Given** a dashboard, **when** it loads, **then** each widget type's code
   is fetched in its own chunk, and the tile shows a skeleton until it arrives.
2. **Given** the widget editor, **when** I open it for the first time, **then**
   it loads on demand and stays mounted for later opens; the settings form
   shows "Loading settings…" until its chunk arrives.
3. **Given** a tab left open across a HomeDash update, **when** a widget chunk
   no longer exists, **then** the tile says "HomeDash was updated" and offers
   Reload, instead of a Retry that can never succeed.

## Requirements

- **FR-001**: Registry display components and config forms are `React.lazy`.
  Registry metadata (name, icon, defaults) stays eager.
- **FR-002**: `WidgetRenderer` wraps the widget in `Suspense` with a tile
  skeleton, inside the per-widget error boundary.
- **FR-003**: `PlaceholderConfigDialog` and `ScreensaverOverlay` are lazy in
  `DashboardPage`; the dialog is mounted on first open and kept mounted.
- **FR-004**: `WidgetErrorBoundary` detects chunk-load errors (shared
  `isChunkLoadError`) and reloads the page instead of retrying.
- **FR-005**: The lazy editor dialog, config forms and screensaver each sit
  in a local `ChunkErrorBoundary` with an inline fallback, so a stale chunk
  never unmounts the dashboard or loses an unsaved layout draft.
- **FR-006**: Record before/after bundle sizes.
