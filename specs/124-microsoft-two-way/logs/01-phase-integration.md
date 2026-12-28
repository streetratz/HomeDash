# Phase 01 — Microsoft integration

[Index](readme.md) · [Overview](#overview) · [Commands](#commands-run) · [Fixes](#errors--fixes) · [Checkpoint](#phase-checkpoint)

## Overview

T001–T004, 2026-12-28. Synthetic Graph and browser fixtures only. Local paths and terminal formatting are normalized in the sidecars.

## Commands Run

| Command | Outcome | Logs |
|---|---|---|
| `pnpm --filter backend test` | 976 passed | [Backend](01-phase-integration/backend-run-1.log) |
| `pnpm --filter frontend test:unit` | 731 passed | [Router failure](01-phase-integration/frontend-run-1.log), [fix](01-phase-integration/frontend-run-2.log), [final](01-phase-integration/frontend-run-3.log) |
| `pnpm --filter frontend test:e2e` | 92 passed, one existing skip | [Header failure](01-phase-integration/browser-run-1.log), [fix](01-phase-integration/browser-run-2.log) |
| `pnpm --filter frontend test:e2e microsoftDevice.spec.ts` | 8 passed after adding desktop coverage | [Selector failure](01-phase-integration/calendar-run-1.log), [fix](01-phase-integration/calendar-run-2.log) |
| `pnpm typecheck` | Pass | [Types](01-phase-integration/types-run-1.log) |
| `pnpm lint` | Pass | [Import failure](01-phase-integration/lint-run-1.log), [fix](01-phase-integration/lint-run-2.log) |
| `pnpm build` | Pass | [Production](01-phase-integration/build-run-1.log) |
| Podman upgrade from origin/main | 31 tables preserved, 42 migrations, zero FK violations in both runs | [Fresh](01-phase-integration/upgrade-run-1.log), [portable backup](01-phase-integration/upgrade-run-2.log) |

## Errors & Fixes

1. The calendar overlay uses browser history. Mount the registry smoke fixture inside MemoryRouter like the app.
2. Providing If-Match replaced the API client's CSRF and JSON headers. Merge caller headers before setting the required headers and assert all three on the browser request.
3. Desktop shows a birthday icon in both the grid and selected event. Scope the assertion to the selected reminder. Use a type-only Page import to satisfy lint.

## Phase Checkpoint

Phone and desktop calendar dialogs exercise focus, keyboard dismissal, Back, details, edit and confirmed deletion. To Do covers six widths, failed saves, completion and confirmed deletion. Real Microsoft writes were not performed.
