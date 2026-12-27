# 10 — Birthday icons and collections

[Back to Logs Index](readme.md) · [Commands Run](#commands-run) · [Errors & Fixes](#errors--fixes) · [Phase Checkpoint](#phase-checkpoint)

## Overview
T014 marks selected calendars for cake icons and collapses household collection controls.

## Commands Run
1. [Playwright](10-phase-birthday-icons/playwright-run-1.log), [types](10-phase-birthday-icons/types-run-1.log) and [build](10-phase-birthday-icons/build-run-1.log) blocked by TS2304. [Lint](10-phase-birthday-icons/eslint-run-1.log) passed.
2. [Playwright](10-phase-birthday-icons/playwright-run-2.log): production build and 12 checks passed, including saved display settings, phone layout and clearing public selection. [Types](10-phase-birthday-icons/types-run-2.log) and [lint](10-phase-birthday-icons/eslint-run-2.log) passed.

## Errors & Fixes
Moved the birthday lookup outside the sync timestamp callback so both calendar views can use it.

## Phase Checkpoint
PASS. Loopback preview serves the updated build.
