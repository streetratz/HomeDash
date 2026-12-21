# Phase 01 — Implementation (T001–T005)

**Status**: ✅

- Backend: `dashboards.layout_mode` (`fit` | `fixed`, default `fit`,
  migration `0039_dashboard_layout_mode`), validated on update and import,
  carried through view, export, import and duplicate.
- `lib/gridFit.ts`: fallback layouts, saved-layout validation and
  `chooseGridFit` (first breakpoint whose used columns fit with tiles of at
  least 140 px, capped at 180 px; fixed mode keeps 180 px; editing shows 12
  columns at the viewing size, minimum 80 px).
- `DashboardGrid`: measures its container with a `ResizeObserver` and
  renders `ReactGridLayout` with the chosen breakpoint, columns and tile
  size. The grid exposes `data-layout-mode` and `data-breakpoint`.
- Dashboard dialog: Layout select ("Fit to screen" / "Fixed canvas (wall
  display)") with a helper line linked by `aria-describedby`.
- `migrationIntegrity` stubs a `dashboards` table for 0039;
  `collectionMigration` seeds the baseline dashboard with raw SQL and accepts
  appended columns that are nullable or defaulted.

| Check | Result | Log |
| --- | --- | --- |
| Backend | 940 passed | [01-tests-backend.log](./01-tests-backend.log) |
| Frontend unit | 657 passed | [01-tests-frontend.log](./01-tests-frontend.log) |
| E2E | 50 passed, 1 skipped | [01-tests-e2e.log](./01-tests-e2e.log) |
| Typecheck + lint | clean | [01-typecheck-lint.log](./01-typecheck-lint.log) |
