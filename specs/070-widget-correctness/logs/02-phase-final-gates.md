# Phase 02 — Final gates (T010)

**Status**: ✅ Complete

| Gate | Result | Evidence |
| --- | --- | --- |
| code-review-standard | No significant issues | Review of the branch diff |
| design-taste / emil-design-eng | Pass (see below) | — |
| pre-pr-upgrade-gate (Podman) | Pass: migrations 36 → 36, 32 tables preserved, 0 FK violations | `02-upgrade-gate.log` |
| lint-gate | Pass, zero warnings | `01-typecheck-lint.log` |

No schema change; the version was bumped to Main 3.2.20.

## UI review

| Before | After | Why |
| --- | --- | --- |
| A widget throw blanked the dashboard | Bordered `role="alert"` card with the widget name and Retry | Failure stays local and recoverable |
| Router errors showed the default React Router page | Themed page with a link home | Error states use the app's own design language |
| Iframe showed an empty frame when embedding was blocked | Link card that opens in a new tab | No dead surfaces; honest affordance |
| System Status silently showed nothing on failure | Error text with a Retry button that disables while fetching | Error state is designed, not missing |
| Stocks settings listed two toggles that did nothing | Toggles removed | Restraint: no controls without effect |

No new animations were added, so motion is not applicable.
