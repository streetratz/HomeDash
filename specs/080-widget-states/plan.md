# Implementation Plan: Widget Loading, Error and Empty States

**Spec**: [spec.md](./spec.md)

## Approach

1. Add `WidgetErrorState` and move the Links error UI onto it.
2. Photo Frame: expose the manifest error and refetch from `usePhotoRotation`
   and render the error state.
3. Sonos: render the error state when the status query fails without data.
4. Pi-hole: gate stats and system queries on the loaded config; show a spinner
   while it loads; skip retries on 404; error state for other failures.
5. Stocks: disable the quotes query when no tickers are set; Retry on errors.
6. Update the widget smoke table so each case asserts the new state, and so
   unconfigured cases fail if a data request is made.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Frontend only. No new endpoints or data. Fewer needless requests. |
| LAN boundary | Unchanged. |
| Data | No schema or migration change. |
| UI | Clear error states with Retry; no misleading empty or loading state. |
| Testing | Widget smoke table covers loading, error, empty and data per widget. |
| Docs/SemVer | CHANGELOG `Fixed`; Main Version patch bump. |

**Result**: PASS.
