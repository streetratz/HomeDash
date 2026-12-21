# Phase 01 — Implementation (T001–T007)

**Status**: ✅

## Changes

- `WidgetErrorState.tsx` (new): shared alert tile with message and Retry.
  Links now uses it.
- `usePhotoFrame.ts`: `usePhotoRotation` returns `isError`, `isRetrying` and
  `retry`; `isLoading` is false after a failed manifest request.
- `PhotoFrameWidget.tsx`: "Couldn’t load photos" with Retry.
- `SonosWidget.tsx`: "Sonos is unavailable" with Retry when the status check
  fails; "No Sonos speakers found" only when the status says not connected.
- `PiholeWidget.tsx`, `piholeHooks.ts`: spinner while settings load; stats and
  system queries wait for settings; 404 settings are not retried; other
  settings errors and stats errors show Retry.
- `StocksWidget.tsx`: no quotes request without tickers; Retry on error.
- `widgetSmoke.test.tsx`: cases assert the new states. Unconfigured Pi-hole and
  Stocks cases register no data routes, so any request fails the test.
- CHANGELOG `Fixed`; Main Version 3.2.30.

## Tests

| Suite | Result | Log |
| --- | --- | --- |
| Frontend unit | 334 passed | [01-tests-frontend.log](./01-tests-frontend.log) |
| E2E | 44 passed, 1 skipped | [01-tests-e2e.log](./01-tests-e2e.log) |
| Typecheck + lint | Clean | [01-typecheck-lint.log](./01-typecheck-lint.log) |
| Backend | Not run: no backend change | — |
