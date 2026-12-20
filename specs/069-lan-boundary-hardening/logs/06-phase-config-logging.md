# 06 — Central Configuration and Logging

[<- Back to Logs Index](readme.md)

## Overview

**Phase**: 06 — Central Configuration and Logging
**Task range**: T010
**Date/Time**: 2026-12-21
**Purpose**: The backend reads configuration only through `config/env.ts`,
backups record the real release version, and every log line goes through pino
(#43, FR-009).

## Changes

- `PHOTOS_DIR` (default `/photos`) is now part of the validated env schema and
  is documented in `docs/getting-started.md`. `photoService` reads it when
  browsing rather than when the module loads, so the env cache is not filled
  early.
- `system.ts` and `server.ts` read `NODE_ENV` through `getEnv()`.
- New `lib/appVersion.ts`, shared by `/api/system/info` and the backup
  exporter. Backups previously recorded the undocumented `APP_VERSION`
  variable or the placeholder `1.0.0`. They now record the repository-root
  `package.json` version, which is what the system page already showed.
- Replaced all 18 backend `console.*` calls with structured pino calls that
  include a `component` field. These cover auth, Sonos diagnostics, the album
  art cache, shell settings, assets, calendar sync and stocks. Album art logs
  record only the host, because art URLs can carry signed query strings.
- ESLint guards for `backend/src`: `no-console` is now an error, and
  `process.env` is restricted everywhere except `config/env.ts`. Both rules
  were checked against a deliberately bad probe file, which was then removed.

## Commands Run (Node 24.18.0)

| Command | Result | Log |
| --- | --- | --- |
| `pnpm typecheck`, `pnpm lint` | Passed, 0 warnings | — |
| `pnpm --filter backend test` (runs 1, 2) | 79 files, 846 tests passed | `06-backend-tests-run1.log`, `06-backend-tests-run2.log` |
| `pnpm --filter frontend test:unit` | 197 tests passed | `06-frontend-unit.log` |

## Tests Changed

- `backup.test.ts` asserts that `appVersion` equals the root `package.json`
  version, not just that it is a string.

## Issues Found

- Prettier already reports several of the touched files on `main`
  (`backupService.ts`, `authMiddleware.ts`, `shellSettingsService.ts`, and
  others). Only the lines changed here were formatted, to stay in scope.

## Phase Checkpoint

✅ Complete. No known failing tests.
