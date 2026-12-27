# 07 — Calendars

[Back to Logs Index](readme.md)

## Table of Contents
- [Overview](#overview)
- [Commands Run](#commands-run)
- [Run 1: drizzle](#run-1-drizzle)
- [Run 2: tsc](#run-2-tsc)
- [Run 3: backend-vitest](#run-3-backend-vitest)
- [Run 4: frontend-vitest](#run-4-frontend-vitest)
- [Run 5: playwright](#run-5-playwright)
- [Run 6: backend-vitest](#run-6-backend-vitest)
- [Run 7: tsc](#run-7-tsc)
- [Run 8: frontend-vitest](#run-8-frontend-vitest)
- [Run 9: backend-vitest](#run-9-backend-vitest)
- [Run 10: playwright](#run-10-playwright)
- [Run 11: eslint](#run-11-eslint)
- [Run 12: playwright](#run-12-playwright)
- [Run 13: backend-vitest](#run-13-backend-vitest)
- [Run 14: playwright](#run-14-playwright)
- [Run 15: tsc](#run-15-tsc)
- [Run 16: eslint](#run-16-eslint)
- [Errors & Fixes](#errors--fixes)
- [Phase Checkpoint](#phase-checkpoint)

## Overview
T010–T011, 2026-12-28 07:34 AEDT. Selection, naming, date navigation, event details and Graph-first creation.

## Commands Run
| # | Command | Outcome | Log File |
|---|---|---|---|
| 1 | `pnpm --filter backend db:generate` | PASS | [drizzle-run-1.log](07-phase-calendars/drizzle-run-1.log) |
| 2 | `pnpm typecheck` | PASS | [tsc-run-1.log](07-phase-calendars/tsc-run-1.log) |
| 3 | `pnpm --filter backend test microsoft-calendar calendar-phase7 migration` | FAIL | [backend-vitest-run-1.log](07-phase-calendars/backend-vitest-run-1.log) |
| 4 | `pnpm --filter frontend exec vitest run collectionCalendar CalendarSourceEditing` | PASS | [frontend-vitest-run-1.log](07-phase-calendars/frontend-vitest-run-1.log) |
| 5 | `pnpm --filter frontend test:e2e microsoftDevice.spec.ts` | PASS | [playwright-run-1.log](07-phase-calendars/playwright-run-1.log) |
| 6 | `pnpm --filter backend test microsoft-calendar calendar-phase7 migration` | FAIL | [backend-vitest-run-2.log](07-phase-calendars/backend-vitest-run-2.log) |
| 7 | `pnpm typecheck` | PASS | [tsc-run-2.log](07-phase-calendars/tsc-run-2.log) |
| 8 | `pnpm --filter frontend exec vitest run collectionCalendar CalendarSourceEditing` | PASS | [frontend-vitest-run-2.log](07-phase-calendars/frontend-vitest-run-2.log) |
| 9 | `pnpm --filter backend test microsoft-calendar calendar-phase7 migration` | PASS | [backend-vitest-run-3.log](07-phase-calendars/backend-vitest-run-3.log) |
| 10 | `pnpm --filter frontend test:e2e microsoftDevice.spec.ts calendarAgendaResponsive.spec.ts` | FAIL | [playwright-run-2.log](07-phase-calendars/playwright-run-2.log) |
| 11 | `pnpm lint` | FAIL | [eslint-run-1.log](07-phase-calendars/eslint-run-1.log) |
| 12 | `pnpm --filter frontend test:e2e microsoftDevice.spec.ts -g 'event details\|Authenticated E2E'` | PASS | [playwright-run-3.log](07-phase-calendars/playwright-run-3.log) |
| 13 | `pnpm --filter backend test microsoft-calendar calendar-phase7 migration` | PASS | [backend-vitest-run-4.log](07-phase-calendars/backend-vitest-run-4.log) |
| 14 | `pnpm --filter frontend test:e2e microsoftDevice.spec.ts calendarAgendaResponsive.spec.ts` | PASS | [playwright-run-4.log](07-phase-calendars/playwright-run-4.log) |
| 15 | `pnpm typecheck` | PASS | [tsc-run-3.log](07-phase-calendars/tsc-run-3.log) |
| 16 | `pnpm lint` | PASS | [eslint-run-2.log](07-phase-calendars/eslint-run-2.log) |

## Run 1: drizzle
Generated additive migration 0041.

## Run 2: tsc
Both workspaces passed.

## Run 3: backend-vitest
Two historical migration fixtures omitted required legacy columns or used the current ORM schema.

## Run 4: frontend-vitest
Collection date and editing regressions passed.

## Run 5: playwright
Personal calendar selection and retry passed.

## Run 6: backend-vitest
Migration checks passed; invalid date expectation needed the standard 422 response.

## Run 7: tsc
Both workspaces passed.

## Run 8: frontend-vitest
All 11 component tests passed.

## Run 9: backend-vitest
All 61 tests passed.

## Run 10: playwright
Nested modal test sent Escape before focus settled.

## Run 11: eslint
Mock promise and form string coercion needed explicit types.

## Run 12: playwright
Waited for actual dialog focus and verified Escape restoration.

## Run 13: backend-vitest
All 61 backend tests passed.

## Run 14: playwright
All 12 browser checks passed including writable selection and responsive agenda.

## Run 15: tsc
Both workspace type checks passed.

## Run 16: eslint
No warnings or errors.

## Errors & Fixes
1. Seeded historical columns directly and restored the legacy account FK column in the minimal fixture.
2. Asserted validation status 422.
3. Verified dialog focus before Escape and month-view focus restoration.
4. Returned an explicit promise in the mock and narrowed FormData entries to strings.

## Phase Checkpoint
PASS. Additive migration preserved source links. Calendar discovery verified read-only. All event writes used synthetic fixtures.
