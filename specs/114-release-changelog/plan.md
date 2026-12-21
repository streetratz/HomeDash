# Implementation Plan: Release Changelog Automation (#29)

**Spec**: [spec.md](./spec.md)

## Approach

1. `scripts/version-state.mjs`: a pure `promoteChangelog(text, version, date)`.
   `preparePromotion` calls it when it receives changelog text, and
   `writeRepositoryFiles` writes `CHANGELOG.md`. The `promote` command takes an
   optional `YYYY-MM-DD` argument (defaults to today, UTC).
2. `promote-release.yml`: pass `$(date -u +%F)` and stage `CHANGELOG.md`.
3. Tests in `scripts/version-state.test.mjs`.
4. Docs: `RELEASE-LIFECYCLE.md` and the README "How It Works" block.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No app change. The workflow keeps its permissions; the date comes from `date`, not user input. |
| LAN boundary | Unchanged. |
| Data | No migration. Upgrade gate run against a `main` database. |
| UI | Not applicable: there is no UI change. |
| Testing | 4 new `node:test` cases plus a dry run on a copy of the repository. |
| Docs/SemVer | CHANGELOG `Changed`; lifecycle and README updated; Main Version patch bump. |

**Result**: PASS.
