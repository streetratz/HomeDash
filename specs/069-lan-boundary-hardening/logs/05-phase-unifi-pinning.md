# 05 — UniFi Certificate Pinning

[<- Back to Logs Index](readme.md)

## Overview

**Phase**: 05 — UniFi Certificate Pinning
**Task range**: T009
**Date/Time**: 2026-12-21
**Purpose**: UniFi connections no longer accept any certificate. The controller
certificate is trusted on first use and pinned, a changed certificate fails
closed, and an admin can re-trust it (#42, FR-008).

## Changes

- New nullable `unifi_instances.cert_fingerprint` column. Migration
  `0035_redundant_snowbird.sql` (`ALTER TABLE … ADD`) was generated with
  `pnpm --filter backend db:generate`. Existing rows start unpinned and are
  pinned on their next successful login.
- `unifi-service`:
  - Each instance gets its own undici `Agent`. Its connector skips CA
    verification, because controllers normally use self-signed certificates.
    It records the peer certificate's SHA-256 fingerprint and destroys the
    socket before any request is sent if a pin exists and doesn't match.
  - TLS session caching is disabled, because resumed sessions don't expose
    the peer certificate. Every connection does a full handshake, so the pin
    is always checked.
  - Trust on first use: the fingerprint is stored only after a successful
    login. Later connections use the pinned agent.
  - On a mismatch, stats and test calls fail with "The UniFi controller's
    certificate has changed since it was first trusted…", which tells the
    admin how to re-trust it.
  - Saving the config keeps the pin when the URL is unchanged and clears it
    when the URL changes. A test connection to the saved URL enforces the
    saved pin.
- `POST /api/unifi/config/:widgetInstanceId/trust-reset` (admin + CSRF)
  clears the pin and drops the cached session and agent.
- `UnifiConfigForm` shows the trusted fingerprint and a **Trust new
  certificate** button, or a note that the certificate is trusted on the next
  connection.
- `IconPicker` now loads the icon list through `apiClient`, per
  `frontend/AGENTS.md`, instead of a bare `fetch` (follow-up from phase 04).

## Commands Run (Node 24.18.0)

| Command | Result | Log |
| --- | --- | --- |
| `pnpm typecheck`, `pnpm lint` | Passed, 0 warnings | — |
| `pnpm --filter backend test` (run 1) | `collectionMigration` failed (see Issues Found) | `05-backend-tests-precollection-fix.log` |
| `pnpm --filter backend test` (runs 2, 3, after fix) | 79 files, 846 tests passed | `05-backend-tests-run1.log`, `05-backend-tests-run2.log` |
| `pnpm --filter frontend test:unit` | 197 tests passed | `05-frontend-unit.log` |

## Tests Added

`unifiCertificatePinning.test.ts` runs a local HTTPS fake controller with
throwaway `openssl` certificates generated per run. No key material is
committed.

- The first successful stats call pins certificate A.
- After the server switches to certificate B, stats return 502 with the
  certificate-changed message, the test connection fails, and the pin stays A.
- Trust reset returns 403 for a standard user. For an admin it clears the pin,
  and the next call pins B.
- Changing only credentials keeps the pin. Changing the URL clears it.

## Issues Found

- The first run of the new test failed, which showed that undici reuses TLS
  sessions: a resumed socket has no peer certificate. The fix disables the
  connector's session cache, and the check still fails closed if a fingerprint
  is ever missing.
- `collectionMigration.test.ts` (feature 065) compared every original table
  byte-for-byte after applying *all* later migrations, so any later additive
  column failed it. The test now checks the original columns and their row
  data exactly and requires any later-added column to be nullable. Its intent,
  that the collection migration does not alter existing data, is unchanged.

## Phase Checkpoint

✅ Complete. No known failing tests.
