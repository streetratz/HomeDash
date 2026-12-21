# Implementation Plan: Lazy Settings Sections and On-Demand Changelog

**Spec**: [spec.md](./spec.md)

## Approach

1. `SettingsPage`: `React.lazy` for every section component. Each mounted
   leaf wrapper gets `ChunkErrorBoundary` (fallback: `SettingsErrorState`
   with a Reload button) and `Suspense` (fallback: `SettingsLoadingState`).
   `SettingsErrorState` gains an optional `retryLabel`.
2. `vite.config.ts`: replace the `__CHANGELOG__` define with a
   `virtual:changelog` plugin; remove `CHANGELOG` from `buildInfo`.
3. `AboutTab`: load the changelog with `useQuery` and a dynamic import;
   loading, error and empty states.
4. `isChunkLoadError`: add Firefox's "error loading dynamically imported
   module".

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No API, auth or data change. |
| LAN boundary | Unchanged. |
| Data | None. |
| UI | Short loading state the first time a section opens; error state for stale chunks. |
| Testing | E2E: changelog requested only after opening About (fails with a static import); existing deep-link E2E; unit test for chunk-error messages. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
