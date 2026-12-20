# Implementation Plan: LAN-Boundary Hardening

**Branch**: `069-lan-boundary-hardening` | **Date**: 2026-12-21 | **Issue**: #36

## Summary

1. **Authorization (#37)**:
   - Add `GET /api/user/calendar/widgets/:widgetId/events` (session) and
     `GET /api/public/calendar/widgets/:widgetId/events` (selected public
     dashboard only). Both use a shared event reader that redacts private events
     for non-owners. Remove `/api/public/calendar/*`.
   - Put `/api/weather`, `/api/geocode`, `/api/photos/*`, `/api/system/info`,
     and `/api/icons/:key` behind a session.
   - Add public widget- or screensaver-scoped weather and photo routes in
     `public.ts`.
   - Frontend hooks pick the public or authenticated route from the auth state,
     like `useCollectionDisplay`.
   - Add a route-table test.
2. **Widget config (#38)**: One `validateWidgetConfig(type, configJson)` used by
   layout save, create, and update. Add schemas for docker, photo_frame, and
   spotify.
3. **Build, CSP, and icons (#39–#41)**:
   - Do not emit production sourcemaps, and never serve `*.map` from the static root.
   - Add a backend icon proxy with an on-disk cache (pinned upstream commit) and
     point `IconPicker` at it.
   - Move the inline theme script to a file and drop `'unsafe-inline'` scripts
     and the CDN `connect-src`.
4. **UniFi (#42)**: Trust-on-first-use SHA-256 certificate pin stored with the
   connection, checked on every TLS connect, with an admin re-trust action.
5. **Config and logging (#43)**: Read `PHOTOS_DIR`, the app version, and
   `NODE_ENV` via `config/env.ts`, document them, and replace `console.*` with
   pino.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Default-deny restored outside `public.ts`. Public data is admin-selected, read-only, rate limited, and projected. The route-table test keeps it that way. |
| LAN boundary | Removes browser hotlinking to a third-party CDN. Icon fetches are on-demand, pinned, and cached for offline use. |
| Resilience | Public views degrade to the existing widget error states. A UniFi certificate change fails closed with guidance. |
| Performance | Icon cache avoids repeated CDN round trips. Photo caching stays `private`. |
| Testing | Positive and negative integration tests per route, the route-table test, and contract tests for widget config. |
| Docs/SemVer | New env vars documented. Any client that called the removed routes directly must use the widget-scoped routes (patch-level, internal API). |

**Result**: PASS.
