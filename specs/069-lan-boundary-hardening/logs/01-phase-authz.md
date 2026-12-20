# 01 — Default-Deny Data Routes

[<- Back to Logs Index](readme.md)

## Overview

**Phase**: 01 — Default-Deny Data Routes
**Task range**: T001–T004
**Date/Time**: 2026-12-21
**Purpose**: Require a session on every non-public data route. Logged-out
calendar, weather, and photo data is served only through routes scoped to the
selected public dashboard or the enabled screensaver (#37).

## Changes

- New `calendarEventReader` service. It validates the window (ISO, `to` after
  `from`, at most 100 days, normalised to UTC), returns at most 200 events, and
  redacts by viewer. Owners see everything. Other users see private events as
  "Busy" without details. Anonymous viewers never see descriptions, and see
  private events and locations only if the widget enables them.
- Removed `/api/public/calendar/sources` and `/api/public/calendar/events`.
- Added the authenticated `/api/user/calendar/widgets/:id/events` route.
- Added rate-limited public routes for calendar events, weather (widget and
  screensaver), and photo manifest and image (widget and screensaver).
- Added session requirements:
  - `/api/weather`.
  - `/api/geocode`, which is also rate limited and length-bounded.
  - `/api/photos/*`, whose images are now `Cache-Control: private`.
  - `/api/icons/:key`.
  - `/api/system/info`, which shows runtime details to admins only.
- Frontend calendar, weather, and photo hooks pick the user or public route from
  auth state. The expanded calendar reads its widget's saved sources. The
  screensaver agenda reads the user's own sources.
- About tab: when runtime details are hidden, it explains that only
  administrators can see them.

## Commands Run (Node 24.18.0)

| Command | Result | Log |
| --- | --- | --- |
| `pnpm typecheck` | Passed | `01-typecheck.log` |
| `pnpm --filter backend test` | 75 files, 840 tests passed | `01-backend-tests.log` |
| `pnpm --filter frontend test:unit` | 46 files, 197 tests passed | `01-frontend-unit.log` |

## Tests Added

- `lanBoundary.test.ts`:
  - The old routes are gone.
  - Only the widget's saved sources are returned.
  - Anonymous viewers get private events hidden by default, or redacted when the
    widget opts in.
  - Wrong dashboard, wrong type, and invalid ID return 404. A bad window returns 422.
  - Owner vs other-user redaction.
  - Weather and photos work for the public widget and the enabled screensaver,
    and return 404 for other widgets or a disabled screensaver.
  - Anonymous requests get 401 on the raw routes.
  - System info shows runtime details to admins only.
- `routeAuthz.test.ts`:
  - Enumerates `printRoutes()` and injects an anonymous request into every
    non-allowlisted `/api/*` route and method.
  - Every response must be 401 or 403.
  - Uses real timers, because test files share one fork.

## Issues Found

- In the full suite, the route-table test stalled on fake timers left over from an
  earlier file in the shared fork. Fixed with `vi.useRealTimers()` in setup.

## Phase Checkpoint

✅ Complete. No known failing tests.
