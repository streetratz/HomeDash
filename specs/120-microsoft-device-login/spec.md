# Feature Specification: Microsoft device sign-in
**Feature Branch**: `120-microsoft-device-login` | **Created**: 2026-12-28 | **Status**: Draft

## User Scenarios & Testing
P1 (#168): An admin opens Settings > Integrations > Accounts or Todo and authorizes one Microsoft account on another device without a callback. Test on a phone with delayed approval.
P1: Reconnect the same identity without replacing linked sources or lists. Reject a different identity. Existing read-only personal accounts keep working.

## Requirements
FR-001: Require admin, CSRF and initiating session for start, poll and cancellation. Expire attempts and respect Microsoft pacing. Never log codes or return provider tokens.
FR-002: Request delegated calendar and task read/write consent plus basic identity and offline access. Store returned scopes and encrypted tokens, refresh without a secret, and offer reconnect for legacy grants.
FR-003: Explain expiry, cancellation, refusal and missing configuration. No dependency on Microsoft until opted in.
FR-004: Accept personal Microsoft accounts only. Use the consumers authority for device codes, redirects, exchange and refresh.

## Success Criteria
SC-001: One approval serves both widgets; no device credential reaches the browser except the user-facing code. Mock success, pending, denial, expiry, cancellation, pacing, ownership and refresh. Confirm personal-account consent and refresh separately on the owner's deployment. Event/task editing and scheduling are later #166 slices.
