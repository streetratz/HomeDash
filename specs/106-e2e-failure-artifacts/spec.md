# Feature Specification: Keep Playwright Failure Evidence in CI (#134)

**Feature Branch**: `106-e2e-failure-artifacts`
**Status**: Complete
**Issue**: #134

## Problem

`phoneEditing.mobile.spec.ts` failed in CI on PR #133 three times in a row
and then passed on a re-run. It passes locally. CI keeps no Playwright report,
trace or screenshot, so there was nothing to diagnose it with.

## User Story

As a maintainer, when the E2E check fails I can download the report, traces
and screenshots for the failing tests.

## Acceptance Scenarios

1. When the Playwright E2E job fails, the `playwright-report` artifact holds
   `frontend/playwright-report/` and `frontend/test-results/`.
2. Passing runs upload nothing.
3. The artifact expires after seven days.

## Out of Scope

- The root cause of the phone-editing flake. That waits for a failing run
  with a trace, and is tracked in #134.
