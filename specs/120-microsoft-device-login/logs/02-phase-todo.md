# 02 — Todo list controls

[Logs](readme.md)

## Table of Contents
- [Overview](#overview)
- [Commands Run](#commands-run)
- [Run 1: tsc](#run-1-tsc)
- [Run 2: backend-vitest](#run-2-backend-vitest)
- [Run 3: tsc](#run-3-tsc)
- [Run 4: frontend-vitest](#run-4-frontend-vitest)
- [Run 5: playwright](#run-5-playwright)
- [Run 6: eslint](#run-6-eslint)
- [Run 7: backend-vitest](#run-7-backend-vitest)
- [Run 8: tsc](#run-8-tsc)
- [Run 9: playwright](#run-9-playwright)
- [Run 10: pnpm-build](#run-10-pnpm-build)
- [Run 11: eslint](#run-11-eslint)
- [Errors & Fixes](#errors--fixes)
- [Phase Checkpoint](#phase-checkpoint)

## Overview
T005, 2026-12-28 06:51 AEDT. Test list controls and Microsoft creation without writing to live accounts.

## Commands Run
| # | Command | Outcome | Log File |
|---|---|---|---|
| 1 | `pnpm typecheck` | PASS | [tsc-run-1](02-phase-todo/tsc-run-1.log) |
| 2 | `pnpm --filter backend test todoSyncMicrosoft todoItems` | PASS | [backend-vitest-run-1](02-phase-todo/backend-vitest-run-1.log) |
| 3 | `pnpm typecheck` | PASS | [tsc-run-2](02-phase-todo/tsc-run-2.log) |
| 4 | `pnpm --filter frontend test:unit Todo` | PASS | [frontend-vitest-run-1](02-phase-todo/frontend-vitest-run-1.log) |
| 5 | `pnpm --filter frontend test:e2e todoGroups.spec.ts` | PASS | [playwright-run-1](02-phase-todo/playwright-run-1.log) |
| 6 | `pnpm lint` | FAIL | [eslint-run-1](02-phase-todo/eslint-run-1.log) |
| 7 | `pnpm --filter backend test todoSyncMicrosoft todoItems` | PASS | [backend-vitest-run-2](02-phase-todo/backend-vitest-run-2.log) |
| 8 | `pnpm typecheck` | PASS | [tsc-run-3](02-phase-todo/tsc-run-3.log) |
| 9 | `pnpm --filter frontend test:e2e todoGroups.spec.ts` | PASS | [playwright-run-2](02-phase-todo/playwright-run-2.log) |
| 10 | `pnpm --filter backend build` | PASS | [pnpm-build-run-1](02-phase-todo/pnpm-build-run-1.log) |
| 11 | `pnpm lint` | PASS | [eslint-run-2](02-phase-todo/eslint-run-2.log) |

## Run 1: tsc
Initial types.

## Run 2: backend-vitest
Creation and reconciliation.

## Run 3: tsc
Types with tests.

## Run 4: frontend-vitest
718 frontend tests.

## Run 5: playwright
Grouped controls and retry.

## Run 6: eslint
Async submit and memoization errors (see below).

## Run 7: backend-vitest
34 tests including cross-user rejection.

## Run 8: tsc
Both workspaces.

## Run 9: playwright
Desktop and phone widths.

## Run 10: pnpm-build
Backend build.

## Run 11: eslint
Zero warnings or errors.

## Errors & Fixes
1. Wrapped async submission in a void event handler.
2. Removed redundant manual memoization and retained the explicit grouped view condition.

## Phase Checkpoint
PASS. T005 verified with synthetic lists and mocked Graph. Live refresh remains T004.
