# 01 — Microsoft device sign-in

[Back to logs](readme.md)

## Table of Contents
- [Overview](#overview)
- [Commands Run](#commands-run)
- [Run 1: drizzle](#run-1-drizzle)
- [Run 2: tsc](#run-2-tsc)
- [Run 3: playwright](#run-3-playwright)
- [Run 4: vitest](#run-4-vitest)
- [Run 5: vitest](#run-5-vitest)
- [Run 6: tsc](#run-6-tsc)
- [Run 7: playwright](#run-7-playwright)
- [Run 8: version](#run-8-version)
- [Run 9: tsc](#run-9-tsc)
- [Run 10: eslint](#run-10-eslint)
- [Run 11: prettier](#run-11-prettier)
- [Run 12: vitest](#run-12-vitest)
- [Run 13: tsc](#run-13-tsc)
- [Run 14: eslint](#run-14-eslint)
- [Run 15: playwright](#run-15-playwright)
- [Run 16: tsc](#run-16-tsc)
- [Run 17: eslint](#run-17-eslint)
- [Run 18: vitest](#run-18-vitest)
- [Run 19: playwright](#run-19-playwright)
- [Run 20: eslint](#run-20-eslint)
- [Run 21: prettier](#run-21-prettier)
- [Run 22: vitest](#run-22-vitest)
- [Run 23: playwright](#run-23-playwright)
- [Run 24: eslint](#run-24-eslint)
- [Errors & Fixes](#errors--fixes)
- [Phase Checkpoint](#phase-checkpoint)

## Overview
**Phase**: 01 — Microsoft device sign-in
**Task range**: T001–T004
**Date/Time**: 2026-12-28 06:06 AEDT
**Purpose**: Implement #168 with synthetic Microsoft responses. No operator data in the repository.

## Commands Run
| # | Command | Outcome | Log File |
|---|---|---|---|
| 1 | `pnpm --filter backend db:generate` | PASS | [drizzle-run-1.log](01-phase-sign-in/drizzle-run-1.log) |
| 2 | `pnpm typecheck` | FAIL | [tsc-run-1.log](01-phase-sign-in/tsc-run-1.log) |
| 3 | `pnpm --filter frontend exec playwright test tests/e2e/microsoftDevice.spec.ts --project chromium` | PASS | [playwright-run-1.log](01-phase-sign-in/playwright-run-1.log) |
| 4 | `pnpm --filter backend exec vitest run tests/integration/{oauth-flow,route-authz-inventory,spotify-token-refresh}.test.ts` | FAIL | [vitest-run-1.log](01-phase-sign-in/vitest-run-1.log) |
| 5 | `pnpm --filter backend exec vitest run tests/integration/{oauth-flow,route-authz-inventory,spotify-token-refresh}.test.ts` | PASS | [vitest-run-2.log](01-phase-sign-in/vitest-run-2.log) |
| 6 | `pnpm typecheck` | FAIL | [tsc-run-2.log](01-phase-sign-in/tsc-run-2.log) |
| 7 | `pnpm --filter frontend exec playwright test tests/e2e/microsoftDevice.spec.ts --project chromium` | PASS | [playwright-run-2.log](01-phase-sign-in/playwright-run-2.log) |
| 8 | `pnpm version:bump-main` | PASS | [version-run-1.log](01-phase-sign-in/version-run-1.log) |
| 9 | `pnpm typecheck` | PASS | [tsc-run-3.log](01-phase-sign-in/tsc-run-3.log) |
| 10 | `pnpm lint` | FAIL | [eslint-run-1.log](01-phase-sign-in/eslint-run-1.log) |
| 11 | `pnpm exec prettier --write backend/src/services/microsoft-device.ts frontend/src/components/settings/MicrosoftConnect.tsx frontend/src/state/microsoftDevice.ts frontend/tests/e2e/microsoftDevice.spec.ts` | PASS | [prettier-run-1.log](01-phase-sign-in/prettier-run-1.log) |
| 12 | `pnpm --filter backend exec vitest run tests/integration/{oauth-flow,route-authz-inventory,spotify-token-refresh,microsoft-calendar,todoSyncMicrosoft,todoSecurity,google-calendar}.test.ts` | PASS | [vitest-run-3.log](01-phase-sign-in/vitest-run-3.log) |
| 13 | `pnpm typecheck` | PASS | [tsc-run-4.log](01-phase-sign-in/tsc-run-4.log) |
| 14 | `pnpm lint` | PASS | [eslint-run-2.log](01-phase-sign-in/eslint-run-2.log) |
| 15 | `pnpm --filter frontend exec playwright test tests/e2e/microsoftDevice.spec.ts --project chromium` | PASS | [playwright-run-3.log](01-phase-sign-in/playwright-run-3.log) |
| 16 | `pnpm typecheck` | PASS | [tsc-run-5.log](01-phase-sign-in/tsc-run-5.log) |
| 17 | `pnpm lint` | PASS | [eslint-run-3.log](01-phase-sign-in/eslint-run-3.log) |
| 18 | `pnpm --filter backend exec vitest run tests/integration/oauth-flow.test.ts` | PASS | [vitest-run-4.log](01-phase-sign-in/vitest-run-4.log) |
| 19 | `pnpm --filter frontend exec playwright test tests/e2e/microsoftDevice.spec.ts --project chromium` | PASS | [playwright-run-4.log](01-phase-sign-in/playwright-run-4.log) |
| 20 | `pnpm lint` | PASS | [eslint-run-4.log](01-phase-sign-in/eslint-run-4.log) |
| 21 | `pnpm exec prettier --write frontend/tests/e2e/microsoftDevice.spec.ts` | PASS | [prettier-run-2.log](01-phase-sign-in/prettier-run-2.log) |
| 22 | `pnpm --filter backend exec vitest run tests/integration/oauth-flow.test.ts` | PASS | [vitest-run-5.log](01-phase-sign-in/vitest-run-5.log) |
| 23 | `pnpm --filter frontend exec playwright test tests/e2e/microsoftDevice.spec.ts --project chromium` | PASS | [playwright-run-5.log](01-phase-sign-in/playwright-run-5.log) |
| 24 | `pnpm lint` | PASS | [eslint-run-5.log](01-phase-sign-in/eslint-run-5.log) |

## Run 1: drizzle
Passed. See the linked output.

## Run 2: tsc
Optional cancel and unknown refresh data needed narrowing.

## Run 3: playwright
Passed. See the linked output.

## Run 4: vitest
The synthetic connection leaked into later listing tests.

## Run 5: vitest
Passed. See the linked output.

## Run 6: tsc
The fetch mock used a newer Vitest signature.

## Run 7: playwright
Passed. See the linked output.

## Run 8: version
Passed. See the linked output.

## Run 9: tsc
Passed. See the linked output.

## Run 10: eslint
The new helper returned an untyped HTTP body.

## Run 11: prettier
Passed. See the linked output.

## Run 12: vitest
Passed. See the linked output.

## Run 13: tsc
Passed. See the linked output.

## Run 14: eslint
Passed. See the linked output.

## Run 15: playwright
Passed. See the linked output.

## Run 16: tsc
Passed. See the linked output.

## Run 17: eslint
Passed. See the linked output.

## Run 18: vitest
Verified consumers authority for device authorization, token exchange and renewal with mocked responses.

## Run 19: playwright
Both Settings entry points passed with simulated approval.

## Run 20: eslint
Full Node 24 lint passed.

## Run 21: prettier
Formatted verification link fixtures.

## Run 22: vitest
Verified the Microsoft link is preserved and unexpected destinations are rejected.

## Run 23: playwright
Both Settings entry points display and open the verification URL supplied with the challenge.

## Run 24: eslint
Full Node 24 lint passed.

## Errors & Fixes
1. Default the optional cancel flag and parse refresh responses with Zod.
2. Clean up the synthetic grant before the original account listing tests.
3. Use Vitest 1 parameter/return generics and type the result as unknown.

## Phase Checkpoint
Local integration, browser, type and lint checks pass. Migration 0040 preserves existing account IDs and defaults to unknown scopes and non-device refresh. No live Microsoft identity used. Owner consent and live refresh are pending; not a release sign-off.

Follow-up, 2026-12-28: Owner completed personal sign-in in the isolated preview. Aggregate checks confirmed an active device grant renewed after one hour with a new one-hour expiry and two successful calendar syncs after renewal. No account identifiers or event contents recorded.

Both delegated write permissions matched the exact scope names used by the application after renewal. Creation checks used mocked Graph responses, not writes to the owner's account.
