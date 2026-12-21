# Implementation Plan: Test and Code-Scanning Fixes

**Spec**: [spec.md](./spec.md)

## Approach

1. **CI runner (#92)**: pin the Playwright job to `ubuntu-24.04`. The
   `ubuntu-latest` label now resolves to 26.04, which Playwright 1.60 rejects.
2. **E2E dates (#89)**: the backend computes `householdToday` from the real
   clock, and the month view opens on that month, so freezing the browser clock
   is not enough. `collectionFixtureDates()` anchors fixtures on the first
   Wednesday on or after today in the fixture timezone. If that Wednesday falls
   in the next month, the specs click "Next month" first.
3. **Empty dashboard spec**: delete leftover dashboards through the admin API
   before asserting the empty state.
4. **Backend flake (#76)**: `supertest(app.server)` listened on the wildcard
   address for each request but connected to `127.0.0.1`. On a machine where
   another process held that port on loopback, the request went to the wrong
   server. One captured response was an OpenSSH banner. `createTestApp()` now
   listens on `127.0.0.1:0` itself and exposes `baseUrl`.
5. **Logging (#91)**: add `errorSummary(err)` (error name and a short code only)
   and use it for the OAuth token exchanges, session lookup and calendar sync
   errors.
6. **Paths (#91)**: one `isWithinDir()` helper checks real paths with the
   separator. It fixes the sibling-prefix bug in `browseFolders`.
7. **HTML stripping (#91)**: repeat the tag regex until the string stops
   changing.
8. **Dismissals (#91)**: see the alert table in `logs/02-phase-final-gates.md`.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Tightens path containment and log hygiene. No new endpoints or outbound calls. |
| LAN boundary | Unchanged. The SSRF alerts are admin-configured LAN fetches; the reasons are recorded. |
| UI | No UI changes. |
| Testing | New unit tests for containment and `errorSummary`. Ten-run backend loop. Full E2E suite. |
| Docs/SemVer | Fixes only. Patch. |

**Result**: PASS.
