# 07 — PR Gate Review Fixes

[<- Back to Logs Index](readme.md)

## Overview

**Phase**: 07 — PR Gate Review Fixes
**Task range**: T011 (gates)
**Date/Time**: 2026-12-21
**Purpose**: Resolve the findings from the mandatory code-review, security-review
and UI gates before the pull request is opened.

## Gate Results

| Gate | Result |
| --- | --- |
| Code review (`code-review-standard`) | 1 High and 1 Low finding, both fixed below |
| Security review | No vulnerabilities found. Each fix (#37–#43) was confirmed effective |
| UI review (`design-taste`, `emil-design-eng`) | 1 accessibility fix, below. No motion was added |
| Lint gate (`pnpm lint`) | Passed, 0 warnings |
| Upgrade gate (`pnpm test:upgrade`) | Not run locally. The script needs the Docker CLI, and this workstation allows only Podman |

## Fixes

- **High**: Widget config validation (#38) rejected two registry defaults that
  the editor saves.
  - Photo Frame stores `sourceId: ''` until a source is picked.
  - Calendar's default used a stale `viewMode: 'agenda'`.

  Because the layout save re-validates every widget, an unconfigured Photo
  Frame or an older calendar would have blocked saving the whole dashboard.
  The backend now treats `''` as "no source" and maps `'agenda'` to
  `'expanded'`, which is how it always rendered. The registry default is now
  `'expanded'`.
- **Low**: A UniFi login that was already running when an admin changed the
  URL or reset trust could pin the old certificate or cache a stale session.
  Each instance now has a generation counter that config changes increment, so
  a login started under an older generation is discarded. The trust-on-first-use
  write also applies only while the row still has the same URL and no pin.
- **Accessibility**: The trusted fingerprint used `aria-label` on a `<p>`,
  which is not reliably announced. It now has a visible "SHA-256" label at
  11px.

## Tests Added

- `tests/unit/widgetDefaultConfigs.test.ts`:
  - Reads every `defaultConfig` from the frontend registry source and checks
    that each one passes the backend schema, so the two cannot drift apart.
    Before the fix it failed for `calendar` and `photo_frame`.
  - Checks that the legacy `'agenda'` and `''` values are normalised.

## Commands Run (Node 24.18.0)

| Command | Result | Log |
| --- | --- | --- |
| `pnpm typecheck`, `pnpm lint` | Passed, 0 warnings | — |
| `pnpm --filter backend test`, 4 runs | Run 3: all 865 passed. Runs 1, 2 and 4: one `socket hang up` (ECONNRESET) each, in `oauth-flow`, `appShortcuts` and `todoSecurity` | `07-backend-tests-run1.log` … `run4.log` |
| The three failing files plus `unifiCertificatePinning`, run together 3 times | 67 of 67 passed every time | — |
| `pnpm --filter frontend test:unit` | 197 passed | `07-frontend-unit.log` |

## Issues Found

- The full-suite failures are the shared-fork `socket hang up` flake from #76.
  They land in a different file each run and pass reliably outside the full
  run. This run's data was added to #76.

## Phase Checkpoint

✅ Complete. No known deterministic failures. The upgrade gate is outstanding
pending a Podman-compatible runner.
