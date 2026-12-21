# Feature Specification: Widget Loading, Error and Empty States

**Feature Branch**: `080-widget-states`
**Status**: Complete
**Issue**: #100 (part of epic #69)

## Problem

The widget smoke table (#75) found widgets that show the wrong state:

- **Photo Frame**: a failed manifest fetch shows "Loading photos…" forever.
- **Sonos**: a failed status check is shown as "No Sonos speakers found".
- **Pi-hole**: shows "Configure Pi-hole…" while its settings are still
  loading, and requests stats and system data before it knows it is
  configured.
- **Stocks**: requests quotes when no tickers are set.

Each widget with an error message also built its own, and none offered Retry
except Links.

## User Story

As a dashboard viewer, when a widget can't load, I see that it failed and can
retry, instead of an endless spinner or a misleading message.

### Acceptance Scenarios

1. **Given** the photo manifest request fails, **then** Photo Frame shows
   "Couldn’t load photos" with Retry.
2. **Given** the Sonos status request fails, **then** the widget shows
   "Sonos is unavailable" with Retry, not "No Sonos speakers found".
3. **Given** Pi-hole settings are still loading, **then** the widget shows a
   spinner and requests no stats or system data.
4. **Given** Pi-hole is not configured (404), **then** the setup prompt shows
   at once and no stats or system data are requested.
5. **Given** Pi-hole settings fail to load for another reason, **then** the
   widget shows an error with Retry.
6. **Given** a Stocks widget with no tickers, **then** it shows the empty state
   and requests no quotes.
7. **Given** Pi-hole stats or Stocks quotes fail, **then** the error message
   has Retry.

## Requirements

- **FR-001**: A shared `WidgetErrorState` (alert role, message, Retry button)
  is used by Links, Photo Frame, Pi-hole, Sonos and Stocks.
- **FR-002**: `usePhotoRotation` exposes `isError`, `isRetrying` and `retry`;
  `isLoading` is false once the manifest request has failed.
- **FR-003**: Pi-hole stats and system queries are enabled only after the
  config has loaded. A 404 config is not retried.
- **FR-004**: Stocks requests quotes only when at least one ticker is set.
- **FR-005**: No backend, API or schema change.
