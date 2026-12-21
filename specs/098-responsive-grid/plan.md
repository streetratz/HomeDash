# Implementation Plan: Responsive Dashboard Grid (#56)

**Spec**: [spec.md](./spec.md)

## Approach

1. Backend: add `dashboards.layout_mode` (migration 0039), the
   `DashboardLayoutModeSchema` enum, and carry `layoutMode` through update,
   view, export, import (default `fit`) and duplicate.
2. Frontend: add `lib/gridFit.ts` (fallback layouts, saved-layout
   validation, `chooseGridFit`) and rewrite `DashboardGrid` to measure its
   container with a `ResizeObserver` and render `ReactGridLayout` with the
   chosen breakpoint, columns and tile size.
3. Add the Layout select to the dashboard edit dialog.
4. Tests: backend export/import/update/duplicate; unit tests for the fit
   rules; an E2E check for sideways scrolling at 820, 1024 and 1440 px and
   for the fixed canvas.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | The update and import endpoints stay admin-only with CSRF; the new field is a validated enum (unknown values return 422). The public view gains a presentation-only field. |
| LAN boundary | Unchanged. |
| Data | Additive column with a default; existing rows become `fit`. Upgrade gate run against a `main` database. |
| UI | Light and dark screenshots at 820, 1024, 1440 and 1920 px, fixed mode, edit mode and the dialog; `design-taste` and `emil-design-eng` review recorded. |
| Testing | Backend integration tests, `gridFit` unit tests and a new E2E spec. Two migration tests updated for the new column. |
| Docs/SemVer | CHANGELOG `Changed` notes the new setting and migration; Main Version patch bump. |

**Result**: PASS.
