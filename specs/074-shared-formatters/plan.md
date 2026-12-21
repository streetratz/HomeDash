# Implementation Plan: Shared Formatters, API Client and Geocode Search

**Spec**: [spec.md](./spec.md)

## Approach

1. **Formatters**: Add `frontend/src/lib/format.ts`. Pi-hole, UniFi, Docker,
   Users, System Status, Scheduled Jobs, Calendar, Sonos queue, full-screen
   Sonos and Spotify import from it. Docker uses `formatUptimeSince`, which keeps
   `Date.now()` out of render for the React purity lint rule.
2. **API client**: `toApiError` is shared by `request`, `upload` and the new
   `download`. `ApiRequestError.message` falls back to `body.error`, then the
   HTTP status, when the server sends no `message`. Dashboard export, backups,
   logo upload, photo manifest and sources, and weather use `apiClient`.
3. **Geocode**: `hooks/useGeocodeSearch.ts` (state, request, `formatGeoName`)
   and `components/LocationSearch.tsx` (input, button, results). The icon
   button gets an `aria-label`, and the input gets a label linked by `htmlFor`.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No backend change. Uploads and downloads now use the same CSRF and credentials handling as every other call. |
| LAN boundary | No new endpoints or outbound calls. |
| Data | No schema or API change. |
| UI | Copy is now consistent (see CHANGELOG). Location search looks the same, with better labelling. |
| Testing | New formatter unit tests. Existing unit and E2E suites cover export, backups, weather and settings. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
