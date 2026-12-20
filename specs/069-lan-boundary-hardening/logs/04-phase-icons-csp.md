# 04 — Self-Hosted Icons and CSP

[<- Back to Logs Index](readme.md)

## Overview

**Phase**: 04 — Self-Hosted Icons and CSP
**Task range**: T007–T008
**Date/Time**: 2026-12-21
**Purpose**: Browsers no longer load icons from a third-party CDN (#41). The CSP
allows no inline scripts and no third-party connections (#40).

## Changes

### Icons (#41)

- New `dashboardIconService`:
  - Fetches from `walkxcode/dashboard-icons`, pinned to commit
    `a3b1928ca23eb004d33577c7473474aeb0d58bef`.
  - Caches the icon index and each PNG under
    `HOMEDASH_DATA_DIR/icon-cache/<commit>/`, written atomically.
  - Names must match `^[a-z0-9][a-z0-9-]{0,99}$` and appear in the upstream
    index before any outbound fetch. Bodies must be PNGs no larger than 1 MB.
    Each fetch has a 10-second timeout, and concurrent fetches of the same
    icon are merged.
- `GET /api/icons/dashboard` (sign-in required) returns the selectable names,
  without the dark and light variants.
- `GET /api/public/icons/dashboard/:name.png` is public because link icons
  appear on the public dashboard. It has its own rate limit (600 per minute
  per IP) and returns `Cache-Control: public, max-age=31536000, immutable`.
- `IconPicker` and every icon render path use the backend routes. Stored
  `cdn:<name>` keys are unchanged, so no data migration is needed.
- Removed the unfinished icon stub: `iconService`, `GET /api/admin/icons`,
  `POST /api/admin/icons/refresh` and `GET /api/icons/:key`. The UI never
  called them. The `icon_cache_entries` table is kept, because removing it
  would need a migration and it is included in backups.
- `docs/getting-started.md` documents the `icon-cache/` folder.

### CSP (#40)

- The theme bootstrap moved from an inline `<script>` in `index.html` to
  `public/theme-init.js`. It is still synchronous in `<head>`, so the theme
  does not flash on load.
- `script-src 'self'` (no `'unsafe-inline'`); `connect-src 'self'` (no CDN).
- `img-src` is unchanged, by decision. Spotify album art, admin-entered icon
  URLs (often plain `http://` on the LAN) and URL-list photos load directly
  from other hosts. Narrowing it would need a general image proxy, which is
  out of scope. Images cannot execute script.

## Commands Run (Node 24.18.0)

| Command | Result | Log |
| --- | --- | --- |
| `pnpm typecheck`, `pnpm lint` | Passed, 0 warnings | — |
| `pnpm --filter backend test` (run 1) | 1 setup failure ("socket hang up" in `appShortcuts`), 840 passed | `04-backend-tests-flaky.log` |
| `pnpm --filter backend test` (runs 2, 3) | 78 files, 842 tests passed | `04-backend-tests-run1.log`, `04-backend-tests-run2.log` |
| `pnpm --filter frontend test:unit` | 197 tests passed | `04-frontend-unit.log` |
| Baseline: `main` (v3.2.18) backend suite, 4 runs | 1 of 4 failed in a different file | — |

## Production Browser Check

Production build served by `node backend/dist/server.js` and loaded in Chromium:

- Zero CSP violations and zero console errors.
- With no stored theme, `<html>` has `dark`. With `homedash_theme=light`
  stored, it does not.
- `/api/public/icons/dashboard/sonarr.png` decodes in the page and is written
  to `icon-cache/<commit>/`.
- Signed in, `/api/icons/dashboard` returns 3,634 names with no dark or light
  variants.

## Tests Added

- `dashboardIcons.test.ts`:
  - The list requires sign-in and is fetched from the pinned commit.
  - Anonymous icons are served, then served again from disk while offline.
  - Names outside the index or with unsafe characters return 404 without any
    upstream fetch.
  - Upstream content that is not a PNG is rejected and not cached.
- `securityHeaders.test.ts`: the final `script-src`, `connect-src`,
  `object-src`, `frame-ancestors` and `base-uri` values.

## Issues Found

- Intermittent failures in the shared test fork also occur on `main`. Filed as
  #76 and not fixed here.

## Phase Checkpoint

✅ Complete. No known failing tests.
