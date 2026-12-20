# Feature Specification: LAN-Boundary Hardening

**Feature Branch**: `069-lan-boundary-hardening`
**Created**: 2026-12-21
**Status**: In Progress
**Input**: Epic #36 (sub-issues #37–#43) from the 2026-12-21 UI and code audit.

## User Scenario

As a household admin running HomeDash on my home network, I want every API route
to follow the constitution's default-deny model, every stored widget config to be
validated, and the app to work without reaching third-party CDNs. That way a
misconfigured network, an untrusted device, or an accidental internet exposure
reveals no more than the dashboard I chose to make public.

## Requirements

- **FR-001 (#37)**: Only `src/api/public.ts` and `/api/auth/*` MAY serve
  unauthenticated requests. Every other `/api/*` route MUST require a session.
  Logged-out data for calendar events, weather, and photos MUST come from
  widget-scoped (or screensaver-scoped) routes in `public.ts`. These routes are
  limited to the selected unauthenticated dashboard (or the enabled shell
  screensaver), rate limited, and use only the sources stored in that widget's
  config.
- **FR-002 (#37)**: Calendar events served to anyone other than the source owner
  MUST redact private events: title "Busy", with no description or location.
  Logged-out responses MUST omit private events unless the widget enables them,
  MUST omit descriptions, and MUST omit locations unless the widget shows them.
- **FR-003 (#37)**: Photo images MUST be served with `Cache-Control: private`.
  Geocoding MUST require a session and be rate limited. System information MUST
  require a session, with runtime details for admins only.
- **FR-004 (#37)**: An automated test MUST enumerate the registered route table
  and fail when any `/api/*` route outside the allowlist responds to an
  anonymous request with anything other than 401 or 403. The allowlist is
  `public.ts`, first-run setup, login/logout/me, OAuth sign-in, and provider
  OAuth callbacks that are authorised by a single-use state.
- **FR-004a (#37)**: The expanded calendar view MUST show the same saved sources
  as its widget, not every source the viewer can read. The screensaver's agenda
  uses the signed-in user's own sources and is empty when logged out.
- **FR-005 (#38)**: Every widget write path (layout save, single-widget create,
  and single-widget update) MUST restrict `type` to registered widget types and
  validate `configJson` with the same per-type schema, storing the parsed output.
- **FR-006 (#39)**: The production build MUST NOT serve JavaScript sourcemaps.
- **FR-007 (#40, #41)**: Dashboard icons MUST be served by the HomeDash backend
  from a version-pinned upstream and cached under `HOMEDASH_DATA_DIR`, so icons
  keep rendering offline after first use. The CSP MUST NOT allow third-party
  `connect-src` or inline scripts.
- **FR-008 (#42)**: UniFi connections MUST pin the controller's certificate on
  first successful use instead of disabling verification globally. A changed
  certificate MUST fail closed with a clear message, and an admin MUST be able to
  re-trust it.
- **FR-009 (#43)**: Backend configuration MUST be read only through
  `config/env.ts`. Backup metadata MUST record the real app version. The backend
  MUST log through pino only.

## Success Criteria

- **SC-001**: Backend tests show positive and negative cases for each FR-001 to
  FR-003 route: anonymous 401, authenticated success, a public widget on the
  selected dashboard succeeds, a widget on another dashboard returns 404, and
  private-event redaction works.
- **SC-002**: The route-table authz test passes and fails if a guard is removed.
- **SC-003**: Logged-out calendar, weather, photo frame, and screensaver keep
  working on the public dashboard (verified by tests and a live check).
- **SC-004**: Backend and frontend tests, typecheck, lint, and the upgrade gate pass.
