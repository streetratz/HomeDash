# Implementation Plan: Dashboard Grid Keeps Its Arrangement

**Spec**: [spec.md](./spec.md)

## Approach

1. `frontend/src/lib/gridFit.ts`:
   - Add `MIN_LG_FIT_CELL` (88) and `MIN_ROW_HEIGHT` (120).
   - `GridFit` gains `rowHeight`.
   - `fit` mode accepts lg at 88 px or wider and other breakpoints at 140 px or
     wider. Row height is `max(cell, 120)` in `fit` and in edit mode. `fixed`
     and `kiosk` keep square cells.
   - `computeFallbackLayout` sets `h = max(minH, min(h, ceil(h × w' / w)))` for
     md and sm.
2. `DashboardGrid.tsx`: the grid and the edit overlay use `fit.rowHeight`.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Frontend layout maths only. No endpoints, auth or input handling. |
| LAN boundary | Unchanged. |
| Data | No schema, API or migration change. Saved per-breakpoint layouts are used as stored. The upgrade gate runs against a `main` database. |
| UI | ui-craft sweep at 768, 1,440 and 1,920 px, plus measured captures at 768, 1,024, 1,280, 1,440 and 1,920 px, with screenshot review. No overflow. |
| Testing | `gridFit` unit tests for each width and the fallback heights. The E2E `responsiveGrid` spec asserts the breakpoint and tile aspect ratio. |
| Docs/SemVer | CHANGELOG `Changed` entry. Main Version patch bump. |

**Result**: PASS.
