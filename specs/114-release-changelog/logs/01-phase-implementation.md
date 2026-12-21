# Phase 1: Implementation ✅

- `promoteChangelog` added; `preparePromotion`, `writeRepositoryFiles` and the
  `promote` command updated.
- The workflow passes the UTC date and commits `CHANGELOG.md`.
- `pnpm test:release-version`: 12 passed, 0 failed (4 new).
- Dry run of `promote` on a copy: `[Unreleased]` became `## [3.4.1] - <date>`,
  and the workflow's awk extraction printed the moved entries.
- Typecheck and lint pass.
