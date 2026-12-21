# Implementation Plan: Lazy-Load Widgets and the Widget Editor

**Spec**: [spec.md](./spec.md)

## Approach

1. `registry.tsx`: each display component and config form becomes
   `lazy(() => import('./X.js').then((m) => ({ default: m.X })))`.
2. `WidgetRenderer`: `Suspense` with a `widget-skeleton` tile fallback inside
   `WidgetErrorBoundary`. `PlaceholderConfigDialog`: `Suspense` around the
   config form with a "Loading settings…" status.
3. `DashboardPage`: lazy dialog and screensaver. The dialog mounts on first
   open (render-time state) so the open animation and session snapshot behave
   as before on later opens.
4. Export `isChunkLoadError` from `ChunkErrorBoundary`; `WidgetErrorBoundary`
   shows an update message and reloads for chunk errors.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No API or auth change. Chunks are served by HomeDash itself. |
| LAN boundary | Unchanged. |
| Data | None. |
| UI | Tile skeleton while a widget chunk loads; editor loading status; stale-chunk message. |
| Testing | New `WidgetRenderer` unit tests (skeleton, stale chunk); widget smoke tests under `Suspense`; full E2E. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
