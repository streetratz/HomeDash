# Phase 01 — Implementation (T001–T004)

**Status**: ✅

- T001–T002: `frontend/src/components/widgets/__tests__/widgetSmoke.test.tsx`
  (60 tests). All 17 registry types are covered. Twelve data widgets cover all
  four states. Links List, Clock, Markdown, Iframe and Single Link do not fetch
  data, so they cover empty and populated config, plus a rejected `javascript:`
  URL for Iframe. Three consecutive runs passed.
- T003: `registry.contract.test.ts` (20 tests). It cannot check the backend
  widget-type list, because the frontend cannot import backend modules; the
  test explains this in a comment.
- T004: Main Version 3.2.26.
- No widget crashed, so production code is unchanged. The wrong states found
  (Photo Frame stuck loading on error; Spotify, Sonos and App Shortcuts showing
  an error as "not connected" or "empty"; Pi-hole and Stocks requesting data
  before they are configured) are tracked in #100.

Results: frontend unit 334 passed (254 before); typecheck and lint clean.
See [01-tests.log](./01-tests.log) and [01-typecheck-lint.log](./01-typecheck-lint.log).
