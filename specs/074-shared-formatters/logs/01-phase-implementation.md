# Phase 01 — Implementation (T001–T006)

**Status**: ✅ Complete

| Task | Result |
| --- | --- |
| T001 | `lib/format.ts` with 7 formatters and 30 unit tests. |
| T002 | Removed 11 local formatter copies across 10 components. |
| T003 | `apiClient.download()`, `saveBlob()` and a shared `toApiError`. `ApiRequestError` falls back to `error` or the HTTP status when there is no `message`. |
| T004 | Export, both backups, logo upload, photo manifest and sources, and weather use `apiClient`. No direct `fetch(` remains outside `lib/apiClient.ts`. |
| T005 | `useGeocodeSearch` and `LocationSearch` replace both copies. The search button now has an accessible name. |
| T006 | CHANGELOG `Changed`; Main Version 3.2.24. |

## Validation

| Check | Result | Log |
| --- | --- | --- |
| Frontend unit | 254 passed | `01-tests.log` |
| Playwright E2E | 44 passed, 1 skipped | `01-tests.log` |
| Typecheck and lint | Clean | `01-typecheck-lint.log` |
