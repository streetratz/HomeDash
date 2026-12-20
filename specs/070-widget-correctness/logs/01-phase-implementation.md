# Phase 01 — Implementation (T001–T009)

**Status**: ✅ Complete

## Changes

| Task | Issue | Summary |
| --- | --- | --- |
| T001 | #86 | `WidgetErrorBoundary` per widget (Retry, resets on config change); `RouteErrorPage` as router `errorElement`; `normaliseStocksConfig` guards malformed `groups`. |
| T002 | #31 | `useStatusCheck` posts `{ services }`; System Status shows an error with Retry. |
| T003 | #33 | Iframe renders a safe http(s) link card, hidden from the picker. |
| T004 | #34 | `useLocalDay` rolls the Calendar range at local midnight and on focus. |
| T005 | #35 | `buildImageUrl` uses absolute URL keys directly and encodes file keys. |
| T006 | #44 | `duplicateDashboard` copies shortcuts, groups, breakpoint layouts and connections; public visibility is not copied. |
| T007 | #45 | Docker sort-then-cap; zero coordinates accepted; minute-aligned clock. |
| T008 | #46 | `GET /api/user/preferences` returns `fallbackDashboardId`; dashboard mutations invalidate preferences. |
| T009 | #47 | Stocks no-op toggles hidden (fields kept); unused candle and market-status hooks removed. |

## Validation

| Check | Result | Log |
| --- | --- | --- |
| Frontend unit | 52 files, 219 tests passed | `01-frontend-unit.log` |
| Backend | 80 files, 869 tests passed | `01-backend.log` |
| Typecheck + lint | Clean, zero warnings | `01-typecheck-lint.log` |

The first full backend run had one failure in
`dashboardImport.test.ts` (404 instead of 409 under load). The file passed 3/3
in isolation and the full rerun passed; this matches the known flake (#76).

E2E for first-run → first dashboard is deferred until the Playwright runner is
fixed (#92); the backend integration test covers the fallback selection.
