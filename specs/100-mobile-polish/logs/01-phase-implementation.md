# Phase 01 — Implementation (T001–T005)

**Status**: ✅

- `DashboardGrid`: the stacked phone container carries `data-auto-height`.
- `PhotoFrameWidget`: `aspect-[4/3]` and `h-auto` apply only inside
  `[data-auto-height]`. Measured image height at 360 px: 0 before, 249 after;
  at 1280 px unchanged (368, fills the tile).
- `SettingsNavTrigger`: full-width button with the active icon,
  "Group · Section" and a chevron, styled like the integrations disclosure;
  moved below the title. The ☰ import is gone from `SettingsNav`.
- E2E: `photoFrame.mobile.spec.ts` (iPhone 13; manifest and image routes
  mocked) checks a visible 4:3 frame. `settingsNavigation.mobile.spec.ts`
  asserts one menu button and the section name. Both failed without the fix
  (photo hidden; two menu buttons).

## Results

| Suite | Result |
| --- | --- |
| Frontend unit | 657 passed ([01-tests-frontend.log](./01-tests-frontend.log)) |
| E2E | 52 passed, 1 skipped ([01-tests-e2e.log](./01-tests-e2e.log)) |
| Typecheck + lint | Clean ([01-typecheck-lint.log](./01-typecheck-lint.log)) |
| Backend | Not run; no backend change |

The first E2E run, made while the Podman upgrade gate was running, had one
WebKit failure in `collections-custom.mobile.spec.ts` (Escape did not close
the icon popover within 5 s). That spec passed 5/5 in isolation and the full
suite passed on rerun; it does not touch the changed code.
