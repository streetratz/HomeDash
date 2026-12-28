# Phase 01 — Dependency remediation

## Overview

T001–T002, 2026-12-28. Verify the dependency graph and the consumers of each updated tool.

## Commands Run

| # | Command | Outcome | Log File |
|---|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | Pass | [Install](01-phase-dependencies/install-run-1.log) |
| 2 | `pnpm --filter backend test` | 967 passed | [Backend](01-phase-dependencies/backend-run-1.log) |
| 3 | `pnpm --filter frontend test:unit` | 720 passed | [Frontend](01-phase-dependencies/frontend-run-1.log) |
| 4 | `pnpm --filter frontend test:e2e` | 92 passed, 1 existing skip | [Browser](01-phase-dependencies/browser-run-1.log) |
| 5 | `pnpm typecheck` | Pass | [Types](01-phase-dependencies/types-run-1.log) |
| 6 | `pnpm lint` | Pass | [Lint](01-phase-dependencies/lint-run-1.log) |
| 7 | `pnpm build` | Pass | [Build](01-phase-dependencies/build-run-1.log) |
| 8 | `pnpm test:release-version` | 12 passed | [Versions](01-phase-dependencies/version-run-1.log) |
| 9 | `pnpm test:release-workflow` | 4 passed | [Workflow](01-phase-dependencies/workflow-run-1.log) |
| 10 | `pnpm --filter backend openapi:lint` | Baseline errors | [Redocly](01-phase-dependencies/openapi-run-1.log) |
| 11 | Podman upgrade from origin/main | Pass | [Fresh](01-phase-dependencies/upgrade-run-1.log) |
| 12 | Podman upgrade with portable backup | Pass | [Restore](01-phase-dependencies/upgrade-run-2.log) |

## Errors & Fixes

1. Vitest 4 rejected nested test registration and old mock generics. Fix the suite boundary and use function signatures. Keep file isolation and one backend worker for SQLite.
2. Zod 4 changed record, UUID and error handling. Preserve sparse layouts, legacy dashboard keys, backup rows and the existing cookie default. Drizzle reported no schema changes.
3. esbuild could not lower destructuring for Safari 14.0. Target Safari 14.1 and document the change.
4. Router 7 navigation can return a promise. Await form navigation and explicitly discard event/effect results. UI review found no change to destinations, history options, layout or motion.
5. Both Redocly versions report the same five security-defined errors on health, readiness, public bootstrap, first-run and login. The new CLI adds one warning for the single-schema allOf at line 777. No contract or suppression changes.
6. The initial baseline build could not resolve the package host. Retry with build-scoped DNS; keep machine settings out of Git.
7. [PR #183 Dependency Review](https://github.com/streetratz/HomeDash/actions/runs/52191634540/job/161392511442) identified GHSA-3924-r96c-gp9w in minimatch 11.0.8. The default-branch alert snapshot did not cover this newly introduced version. Reuse 11.0.19, already resolved for glob, instead of adding another version. Frozen installation and full lint passed; the comparison against the original PR head showed no other vulnerable additions.

## Phase Checkpoint

Both upgrades preserved all 31 compared tables, with 42 migrations before and after, zero foreign-key violations and successful administrator sign-in. No resolved package matched the 129 advisory ranges checked locally. GitHub must re-evaluate the default branch after merge. The separate OpenAPI diagnostic remains non-green as noted above.
