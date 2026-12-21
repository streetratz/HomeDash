# Implementation Plan: Kiosk Mode (#10)

**Spec**: [spec.md](./spec.md)

## Approach

1. `state/useActiveDashboard.ts`: move dashboard resolution (preferences,
   protected load, theme, first-run redirect) out of `DashboardPage` so both
   pages share it; `device: 'web'` for kiosk.
2. `lib/gridFit.ts`: a `kiosk` mode in `chooseGridFit` that keeps the lg
   layout and picks the largest cell that fits both width and height (floor
   `MIN_EDIT_CELL`). `DashboardGrid` gets a `kiosk` prop that measures the
   viewport height below the grid and centres it.
3. `lib/kioskSchedule.ts`: pure URL parsing and sleep-window check (crosses
   midnight).
4. `hooks/useConnectionMonitor.ts`: `/readyz` probe every 30 s (5 s while
   down, and on `online`/`offline`), `onReconnect` once on recovery.
5. `hooks/useWakeLock.ts`: best-effort Screen Wake Lock, re-requested on
   visibility.
6. `pages/KioskPage.tsx` and the lazy `/kiosk` route; Vite dev proxy for
   `/readyz`.

No backend, schema or API change.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No new endpoint. The kiosk uses the existing session and public bootstrap; unauthenticated displays see only the public dashboard. `/readyz` is already unauthenticated and returns only status. |
| LAN boundary | No cloud dependency; all requests stay on the HomeDash origin. |
| Data | None. Upgrade gate run against a `main` database. |
| UI | Light and dark at 1920×1200 and 1280×800, sleep surface and offline status reviewed; controls 44 px; theme tokens only. |
| Testing | Unit: schedule, kiosk fit, connection monitor. E2E: fit, touch sizes, scheduled sleep, keyboard wake, outage and recovery, exit. |
| Docs/SemVer | README, `docs/getting-started.md#kiosk-mode`, CHANGELOG `Added`; Main Version patch bump. |

**Result**: PASS.
