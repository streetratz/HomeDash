# Phase 01 — Implementation (T001–T008)

**Status**: ✅ Complete

## Root causes

| Issue | Root cause | Fix |
| --- | --- | --- |
| #92 | `ubuntu-latest` now resolves to 26.04. Playwright 1.60 refuses to install Chromium there. | Pin the E2E job to `ubuntu-24.04`. |
| #89 | The backend computes `householdToday` from the real clock and the month view opens on that month. Fixtures were fixed to October 2026. Freezing the browser clock alone was tried and still failed. | `collectionFixtureDates()` anchors on the next Wednesday in Australia/Sydney. `showAnchorMonth()` pages forward when needed. |
| — | `emptyDashboard.spec.ts` assumed no dashboards existed, but earlier specs on the shared server leave some behind. | The spec deletes leftover dashboards through the admin API first. |
| #76 | `supertest(app.server)` listened on the wildcard address for each request but connected to `127.0.0.1`. A port held on loopback by another local process won, so requests reached the wrong server. One captured reply was an OpenSSH banner (`HPE_INVALID_CONSTANT`); others were stray 401, 415 and empty bodies. | `createTestApp()` listens on `127.0.0.1:0` itself and exposes `baseUrl`. The root cause is commented in `tests/helpers/http.ts`. |
| #76 | The oversized-body contract test sent 2 MiB over TCP. The server answers 413 and closes early, so the client sometimes saw `EPIPE`. | That request uses `app.inject()`. |
| #91 | Error-path logs included raw messages carrying provider response bodies (OAuth), Drizzle bind values (session lookup) or ICS URLs (calendar sync). | `errorSummary(err)` logs only the error name and a short code. |
| #91 | `browseFolders` checked `startsWith(realBase)` without a separator, so `/photos-private` passed for a `/photos` base. | Shared `isWithinDir()` helper, also used by `resolveImagePath`. |
| #91 | A single-pass tag regex could leave a tag behind (`<scr<b>ipt>`). | Repeat until stable. |

## Validation

| Check | Result | Log |
| --- | --- | --- |
| Backend, 10 consecutive full runs | 10/10 passed, 874 tests each. Before the fix, 2 of 2 runs failed with different tests. | `01-backend-loop.log` |
| New unit tests | `photoBrowse` (the sibling test fails without the fix), `errorSummary` | in the loop |
| Full E2E | 44 passed, 1 skipped (pre-existing skip) | `01-e2e.log` |
| Typecheck and lint | Clean, zero warnings | `01-typecheck-lint.log` |

### Observation

`dockerSshTransport.test.ts` counts stub processes system-wide with `ps`. It
can fail only when two backend suites run at the same time on one machine. It
did not fail in any sequential run.
