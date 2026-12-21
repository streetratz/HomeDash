# Phase 01 — Implementation (T001–T006)

**Status**: ✅

## Requests over 10 minutes, one tile

Measured by `usePolledQuery.test.tsx` with fake timers and a 30-second
interval (Docker's default).

| Tile state | Before | After |
| --- | --- | --- |
| On screen, tab visible | 21 | 21 |
| Off screen or under the screensaver | 21 | 1 (initial load only) |
| Tab hidden | 1 | 1 (already paused by the query client) |
| Back on screen after a pause longer than one interval | Next interval | Immediately |

Per-widget defaults while off screen, 10 minutes before → after: Docker
20 → 0, Pi-hole (stats + system) 20 → 0, UniFi 10 → 0, System Status 10 → 0,
Stocks 2 → 0. Spotify, Calendar and Sonos already paused off screen or under
the screensaver and now share the same signal.

## Status-check cache

`statusCheckCache.test.ts`: concurrent checks of one target share one probe;
a result is reused for 15 seconds and re-probed after; URL, expected status
and timeout are all part of the key.

## Results

| Suite | Result | Log |
| --- | --- | --- |
| Frontend unit | 346 passed (4 new) | [01-tests-frontend.log](./01-tests-frontend.log) |
| Backend | 927 passed (3 new) | [01-tests-backend.log](./01-tests-backend.log) |
| E2E | 44 passed, 1 skipped | [01-tests-e2e.log](./01-tests-e2e.log) |
| Typecheck + lint | Clean | [01-typecheck-lint.log](./01-typecheck-lint.log) |

Regression check: with the pause removed from `usePolledQuery`, the
"does not poll while inactive" and "refetches on return" tests fail.
