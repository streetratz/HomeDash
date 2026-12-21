# Feature Specification: Test and Code-Scanning Fixes

**Feature Branch**: `072-test-and-codeql-fixes`
**Created**: 2026-12-21
**Status**: Complete
**Input**: #76, #89, #91 and #92. These must land before more feature work so
that CI and code scanning can be trusted.

## User Scenario

As a maintainer, I want every test suite to pass reliably locally and in CI, and
every code-scanning alert to be either fixed or dismissed with a reason, so that
a red check always means a real problem.

## Requirements

- **FR-001 (#92)**: The Playwright E2E job MUST run on a runner image that the
  pinned Playwright version supports.
- **FR-002 (#89)**: Collections E2E fixtures MUST derive their dates from the
  current household date, so the specs pass whatever the date is.
- **FR-003**: E2E specs that assert an empty state MUST create that state
  themselves instead of relying on spec order.
- **FR-004 (#76)**: Backend integration tests MUST send requests only to their
  own in-process server. Another local listener MUST NOT be able to receive
  them.
- **FR-005 (#91)**: Log calls in error paths MUST NOT include raw error
  messages that can carry provider response bodies, SQL bind values or request
  URLs. Logged error names and codes MUST come from a fixed allowlist rather
  than from the error object.
- **FR-006 (#91)**: The photo folder browser MUST reject directories outside
  `PHOTOS_DIR`, including siblings that share its path prefix.
- **FR-007 (#91)**: HTML stripping MUST repeat until no tag remains.
- **FR-008 (#91)**: Every remaining open code-scanning alert MUST be dismissed
  with a written reason.

## Success Criteria

- **SC-001**: Ten consecutive full backend runs pass.
- **SC-002**: The full E2E suite passes locally.
- **SC-003**: Code scanning on `main` has no open alert without a fix or a
  recorded dismissal reason.

## Out of Scope

Upgrading Playwright, the stale "coming soon" text on the empty dashboard, and
export/import round-trips (#94).
