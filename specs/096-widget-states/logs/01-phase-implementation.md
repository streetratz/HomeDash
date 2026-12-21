# Phase 01 — Implementation (T001–T005)

**Status**: ✅

## Changes

| Area | Change |
| --- | --- |
| Component | New `WidgetState` (`loading`, `error`, `unconfigured`, `empty`) with one layout, icon size, type scale and button style. Errors are alerts with Retry; loading is a polite live region with a reduced-motion-safe spinner. `WidgetErrorState` is removed. |
| Error before loading | Weather, Stocks, Pi-hole, UniFi, To-do, Calendar and Docker check for an error (without cached data) before loading, so a failure is never hidden behind a loading message. |
| Retry everywhere | Weather, To-do, UniFi, Docker (host and per-host sections) and public Sonos gain Retry; Spotify, Calendar and System Status move their custom retry to the shared button. |
| Not set up | Weather, Markdown, Link, System Status, Stocks, To-do, Pi-hole, UniFi, Calendar and Photo Frame use one "No X set up" message plus a detail line saying where to fix it. Spotify, Sonos and Docker link to Settings → Integrations. |
| Blank tiles | Pi-hole and UniFi show an empty state instead of a blank tile or nothing. |
| To-do hook | `useAllTodoItems` returns `isError`, `isRetrying` and `retry`; retry refetches only failed lists, so a list still loading does not read as "Retrying…". |

## Tests

| Suite | Result |
| --- | --- |
| Frontend unit | 633 passed ([01-tests-frontend.log](./01-tests-frontend.log)) |
| E2E | 49 passed, 1 skipped ([01-tests-e2e.log](./01-tests-e2e.log)) |
| Typecheck and lint | Clean ([01-typecheck-lint.log](./01-typecheck-lint.log)) |

New and changed tests:

- `WidgetState.test.tsx`: loading role and live region, error alert with
  Retry and the disabled "Retrying…" state, link and button actions, and
  the compact variant.
- `widgetSmoke.test.tsx`: copy updated for every widget; the To-do error case
  now runs with a second list still loading and asserts the error and Retry
  win. It first failed because Retry read "Retrying…" while the other list
  loaded, which led to the failed-lists-only retry.

Backend unchanged.
