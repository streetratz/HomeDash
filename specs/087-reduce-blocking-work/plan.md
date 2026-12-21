# Implementation Plan: Reduce Re-renders and Blocking Work

**Spec**: [spec.md](./spec.md)

## Approach

1. `useIdleDetection`: activity records a timestamp in a ref and calls a
   functional `setIdleState` that keeps the previous state when already
   active. One timer re-arms itself for the remaining time; a hidden tab
   clears it, and becoming visible or focused counts as activity.
2. `photoService`: `scanFolder` becomes an async walk with
   `fs.promises.readdir`. `scanSource` returns a promise kept in an in-flight
   map per source, removed when it settles. `getManifest` and `createSource`
   become async; the routes in `api/photos.ts` await them (public manifest
   routes use the same responder).
3. `groupService.listGroups`: one query for groups, one for all permissions,
   one grouped member count.
4. `dashboardService.syncBreakpointLayouts`: `insert … onConflictDoUpdate` on
   `(placeholder_id, breakpoint)`, which already has the unique index
   `placeholder_bp_unique_idx`.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No change to authentication, authorisation or validation. Photo path containment is unchanged. |
| LAN boundary | Unchanged. |
| Data | No schema or migration change; the upsert uses an existing unique index. |
| UI | No visual change. |
| Testing | Unit test for idle re-render count; backend tests for scan coalescing, group-list equivalence and upsert. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
