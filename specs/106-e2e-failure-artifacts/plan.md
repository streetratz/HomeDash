# Implementation Plan: Keep Playwright Failure Evidence in CI (#134)

**Spec**: [spec.md](./spec.md)

## Approach

Add an `actions/upload-artifact` step (pinned by commit SHA, v7.0.2) after
**Run Playwright E2E**, gated on `if: failure()`. Playwright already records
a trace, video and screenshot on the first retry in CI.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | The artifact holds data from the throwaway CI server only: a generated admin and its session for that run. There are no repository secrets and nothing from a real install. The action is pinned by SHA, kept for seven days, and uploaded only on failure. |
| LAN boundary | Unchanged; no runtime change. |
| Data | None. Upgrade gate run against a `main` database. |
| UI | None. |
| Testing | Workflow syntax checked by CI on this PR; no app code changes. |
| Docs/SemVer | `docs/getting-started.md`, CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
