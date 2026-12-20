# Phase 08 — Final PR Gates

**Status:** ✅ Complete

## Upgrade gate

The gate script previously called the Docker CLI directly. It now takes a
runtime option: `CONTAINER_RUNTIME=podman` or `--runtime podman`. The default is
still `docker`. With Podman, images are built in Docker format so the
`HEALTHCHECK` is kept.

The gate was intermittent at first: one pass and two failures on table
equality. With the snapshots kept, the only difference was the
`scheduled_jobs` row hash. One system job runs every minute (`* * * * *`), and
each run writes `updated_at` along with the `last_run_*` fields, which the gate
already excludes. Whether the hash differed depended on where minute boundaries
fell during the run. Nothing was lost, and the cause is not specific to this
branch. The gate now also excludes `scheduled_jobs.updated_at`. The skill
documentation records this and the runtime option.

| Run | Result |
| --- | --- |
| Before fix, 1 | ✅ migrations 35 → 36; 32 tables; 0 FK violations |
| Before fix, 2–3 | ❌ `scheduled_jobs` hash only (timing, see above) |
| After fix, 1 | ✅ migrations 35 → 36; 32 tables preserved; 0 FK violations |
| After fix, 2 | ✅ same |

Raw output: [08-upgrade-gate.log](08-upgrade-gate.log).

## E2E

`pnpm --filter frontend test:e2e`: 40 passed, 1 skipped, 4 failed.

The 4 failures are the `collections-preset` and `collections-reading` specs on
desktop and mobile. They fail the same way on `main` (v3.2.18), because the
fixtures hard-code October–November 2026 dates and the month view now opens on
December 2026. This is not caused by this branch and is tracked in #89.

Raw output: [08-e2e-branch.log](08-e2e-branch.log),
[08-e2e-main-baseline.log](08-e2e-main-baseline.log).

## CI follow-up

The first CI run on the PR raised three issues:

- **Diff whitespace:** the committed raw logs had trailing whitespace. They were
  normalised.
- **Playwright E2E:** the hosted runner image (Ubuntu 26.04) is not supported by
  Playwright's browser installer. This is an infrastructure problem, not a
  required check, and the local E2E results above stand.
- **CodeQL:** 11 alerts were reported on changed lines. Eight are existing
  `main` alerts on code that moved lines (clear-text logging of error messages,
  photo path containment that `resolveImagePath` already enforces with
  `realpath`, and a trailing-slash regex). Five are new, in
  `dashboardIconService`. Fixes:
  - Icon cache paths are now resolved and checked against the cache directory,
    in addition to the strict icon-name pattern.
  - Every `replace(/\/+$/, '')` is replaced by a linear-time
    `trimTrailingSlashes` helper, which also closes the existing ReDoS alerts
    on `main`. The helper has unit tests.
  - The clear-text-logging and photo path alerts already existed on `main`.
    They are left for a separate review.

Backend suite after the fixes: 80 files and 867 tests passed
([08-backend-tests-codeql-fixes.log](08-backend-tests-codeql-fixes.log)).
`pnpm lint` and `pnpm typecheck` are clean.

## Gate summary

| Gate | Result |
| --- | --- |
| Code review | ✅ 2 findings fixed (phase 07) |
| Security review | ✅ no findings |
| UI review (design-taste, emil-design-eng) | ✅ 1 fix (phase 07) |
| Upgrade gate | ✅ passed twice consecutively with Podman |
| Lint gate | ✅ rerun after final edits (see below) |
