# Phase 01 — Implementation (T001–T005)

**Status**: ✅

## Changes

| Area | Before | After |
| --- | --- | --- |
| Idle detection | State update (and dashboard re-render) on every activity event | Re-renders only when idle starts or ends; one re-arming timer |
| Photo scan | Synchronous recursive `readdirSync`; concurrent scans walked twice | Async `fs.promises.readdir`; concurrent scans with the same config share one walk; a scan whose config changed mid-walk does not overwrite the manifest |
| Group list | 1 + 2N queries | 3 queries |
| Breakpoint layouts | Select all rows per breakpoint, then insert or update | One `INSERT … ON CONFLICT DO UPDATE` per breakpoint on `placeholder_bp_unique_idx` |

## Results

| Suite | Result | Log |
| --- | --- | --- |
| Frontend unit | 351 passed (2 new) | [01-tests-frontend.log](./01-tests-frontend.log) |
| Backend | 931 passed (4 new) | [01-tests-backend.log](./01-tests-backend.log) |
| E2E | 45 passed, 1 skipped | [01-tests-e2e.log](./01-tests-e2e.log) |
| Typecheck + lint | Clean | [01-typecheck-lint.log](./01-typecheck-lint.log) |

Regression checks (each fix temporarily reverted, the new test fails):

- Old `useIdleDetection`: the render-count test fails.
- Scan coalescing disabled: the shared-walk test fails.
- Coalescing keyed by source ID only: the changed-folder test fails.

The frontend unit and E2E runs predate the review fix, which is backend-only.
