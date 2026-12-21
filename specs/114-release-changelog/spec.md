# Feature Specification: Release Changelog Automation (#29)

**Issue**: #29
**Status**: Implemented

## Problem

Each release needed a manual pull request to rename `## [Unreleased]` in
`CHANGELOG.md` to the new version and date. If that step was missed,
**Promote to Release** fell back to GitHub's auto-generated notes and the
changelog never recorded the release.

## Requirements

- **FR-001**: Promotion moves the `[Unreleased]` entries under
  `## [X.Y.Z] - YYYY-MM-DD` (UTC date) and leaves an empty `[Unreleased]`
  heading above it.
- **FR-002**: The promotion commit includes `CHANGELOG.md` with
  `versions.json`, `package.json` and `README.md`.
- **FR-003**: If a section for the version already exists, the changelog is left
  as is, so a hand-prepared release keeps working.
- **FR-004**: An empty `[Unreleased]` changes nothing; release notes fall back
  to the auto-generated notes as before.
- **FR-005**: A missing `[Unreleased]` heading or a date that isn't
  `YYYY-MM-DD` stops promotion before anything is committed.
- **FR-006**: The GitHub Release notes come from the new section (the existing
  extraction step).

## Out of scope

- Link references at the bottom of the changelog (the file has none).
- Changes to Docker publishing.

## Success criteria

- Unit tests cover FR-001 and FR-003 to FR-005, including the end-of-file case.
- A dry run of `promote` on a copy of the repository produces the expected
  section, and the workflow's awk extraction returns its body.
