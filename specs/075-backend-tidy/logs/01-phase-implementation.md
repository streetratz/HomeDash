# Phase 01 — Implementation (T001–T006)

**Status**: ✅

- T001: 185 inline guards in 19 route modules moved to `preHandler` arrays. The
  unused `config: { rawBody: false }` on backup preview and restore was removed;
  nothing reads it, and it no longer type-checked once `preHandler` was added.
- T002: `api/weather.ts` now registers `/api/admin/weather`, `/api/weather` and
  `/api/geocode` with the same guards and geocode rate limit.
- T003: `api/admin-assets.ts` now registers the logo and background uploads.
- T004: `tests/integration/route-authz-inventory.test.ts` (7 tests). It found
  that the calendar collections routes already use `onRequest` guards, so the
  test accepts both hooks. `GET /api/admin/timezones` stays open to any
  signed-in user (used by user settings) and is listed as an explicit exception.
- T005: removed `showDivider` from `PlaceholderWidget`.
- T006: CHANGELOG `Changed`; Main Version 3.2.25.

Results: backend 898 passed; frontend unit 254 passed; typecheck clean.
See [01-tests.log](./01-tests.log) and [01-typecheck-lint.log](./01-typecheck-lint.log).
