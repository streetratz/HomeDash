# 02 — Widget Config Validation

[<- Back to Logs Index](readme.md)

## Overview

**Phase**: 02 — Widget Config Validation
**Task range**: T005
**Date/Time**: 2026-12-21
**Purpose**: Every widget write path restricts the widget type to the known set
and stores only schema-validated config (#38).

## Changes

- Added `WIDGET_TYPES` and `WidgetTypeSchema` (17 types). They are used by the
  create, update, layout, and import schemas.
- Added config schemas for `docker`, `photo_frame`, and `spotify`. Unknown keys
  are stripped.
- Added `normaliseWidgetConfig(type, configJson)`. It returns a 400 with
  details when the config is invalid, and returns the parsed JSON (defaults
  filled, unknown keys dropped) for storage.
- Layout, single-widget create, single-widget update, and import now all use it.
  An update that changes `type` or `configJson` re-validates the merged result.
- Test fixtures that relied on unvalidated keys now use valid config.
  `links_list` uses `layout`. The large-import test uses markdown content at
  its 50,000-character schema limit.

## Commands Run (Node 24.18.0)

| Command | Result | Log |
| --- | --- | --- |
| `pnpm typecheck` | Passed | — |
| `pnpm lint` | Passed, 0 warnings | — |
| `pnpm --filter backend test` (run 1) | 1 intermittent failure, 841 passed | `02-backend-tests-flaky.log` |
| `pnpm --filter backend test` (runs 2, 3) | 76 files, 842 tests passed | `02-backend-tests-run1.log`, `02-backend-tests-run2.log` |

## Tests Added

- `widgetConfigValidation.test.ts`:
  - Unknown types are rejected on create, update, and layout.
  - Unknown docker config keys are stripped before storage.
  - Invalid photo_frame config on create returns 400.
  - Invalid update returns 400 and leaves the stored config unchanged.
  - Changing the type re-validates the config.

## Issues Found

- `scheduledJobs.test.ts` ("DELETE on a system job") failed once in the full
  suite: the list response had no `jobs`. It passes on its own and in two
  further full runs. The test is unrelated to this change, and the shared fork
  makes it order-sensitive. Tracked as a test-stability follow-up, not fixed here.

## Phase Checkpoint

✅ Complete. No known failing tests.
