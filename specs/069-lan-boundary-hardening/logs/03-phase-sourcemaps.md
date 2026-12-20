# 03 — No Published Sourcemaps

[<- Back to Logs Index](readme.md)

## Overview

**Phase**: 03 — No Published Sourcemaps
**Task range**: T006
**Date/Time**: 2026-12-21
**Purpose**: The production image must not publish frontend sourcemaps (#39).

## Changes

- `frontend/vite.config.ts`: `build.sourcemap` set to `false`. Nothing in the
  repository uses the maps, so `hidden` maps would only add build time and
  image size.
- `backend/src/server.ts`: the frontend static root rejects any `*.map` path
  with `allowedPath`. Such requests fall through to the SPA fallback, which
  serves `index.html`, so maps are never served even if a custom build
  emits them.

## Verification (Node 24.18.0)

| Check | Result |
| --- | --- |
| `pnpm build` | Passed; 0 `*.map` files and 0 `sourceMappingURL` comments in `frontend/dist` |
| Production server with a planted `assets/probe.js.map` | Returns `200 text/html` (SPA shell); the map contents are not returned |
| Same check with the guard removed (negative control) | The map contents were returned, so the guard is what blocks them |
| Hashed JS asset | Still served as `application/javascript` |
| `pnpm typecheck`, `pnpm lint` | Passed, 0 warnings |

## Issues Found

- None.

## Phase Checkpoint

✅ Complete. No known failing tests.
