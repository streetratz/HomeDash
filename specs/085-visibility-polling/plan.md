# Implementation Plan: Visibility-Aware Widget Polling

**Spec**: [spec.md](./spec.md)

## Approach

1. `hooks/usePolledQuery.ts`: `WidgetActiveContext` (default `true`),
   `useWidgetActive()` and `usePolledQuery()`, which sets `refetchInterval` to
   `false` while inactive and refetches on return when `dataUpdatedAt` is
   older than one interval.
2. `PlaceholderWidget` observes its existing grid-cell element with
   `useWidgetVisibility` (no extra wrapper) and provides
   `onScreen && !screensaverActive`.
3. Convert the polling hooks; replace the per-widget visibility refs in
   Spotify and Calendar and the screensaver check in Sonos with
   `useWidgetActive()`.
4. `statusCheckService`: 15 s TTL cache of probe promises keyed by URL,
   expected status and timeout; TTL starts when the probe settles; at most
   200 entries, expired entries evicted first.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Route auth and CSRF unchanged. The cache holds only unauthenticated probe results for admin-configured URLs; names are taken from each request. |
| LAN boundary | Fewer outbound probes; no new endpoints. |
| Data | None; in-memory cache only. |
| UI | No visual change. |
| Testing | `usePolledQuery` request-count tests (fake timers), backend cache unit tests, full unit, backend and E2E suites. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
