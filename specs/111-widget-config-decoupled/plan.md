# Implementation Plan: Configure Widgets Without Edit Mode (#20)

**Spec**: [spec.md](./spec.md)

## Approach

1. Backend: `PUT /api/admin/dashboards/:dashboardId/placeholders/:stableKey/config`
   (admin + CSRF). Strict Zod schema with styling and widgets only; widget
   config normalised as in the layout save. `updatePlaceholderConfig` runs in
   one transaction: 404 unknown tile, 409 when `updatedAt` differs, 400 for
   foreign widget ids, then updates styling and syncs widgets. Public
   snapshots of kept and removed widgets are invalidated. `updatedAt` is
   exposed on the authenticated view and stripped from the public projection.
2. Frontend: pure widget-draft helpers shared by edit mode and a new
   single-tile hook (`useTileConfig`); `TileConfigDialog` reuses
   `PlaceholderConfigDialog` in a `live` mode with an awaited **Save**.
3. Entry points: gear on live tiles (`DashboardGrid`, desktop and phone) and
   a tile list in **Settings → Widgets**.
4. Fix: the dialog re-syncs its form each time it opens.
5. OpenAPI contract, README, guides, CHANGELOG.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | New mutating route: `requireAdmin` + `assertCsrf`; strict validation; cross-tile ids rejected; route-authz inventory covers it; 401/403 tests. |
| LAN boundary | Unchanged; public projection does not gain fields. |
| Data | No migration. Single transaction. Upgrade gate run against a `main` database. |
| UI | Gear and Settings list reviewed in light and dark. |
| Testing | 8 backend integration tests; dialog and Settings unit tests; `tileConfigLive.spec.ts` E2E in light and dark. Full suites. |
| Docs/SemVer | Contract, README, getting-started, operations, CHANGELOG `Added`; Main Version patch bump. |

**Result**: PASS.
