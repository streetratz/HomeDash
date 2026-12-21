# Implementation Plan: Spotify Remote Control by Default

**Spec**: [spec.md](./spec.md)

## Approach

1. Delete `frontend/src/hooks/useSpotifyPlayer.ts`. Remove the SDK props from
   `DevicePicker`, the "this dashboard" label, the SDK status dot and the
   "Play here" button. The empty device list now tells the user how to wake a
   device.
2. Backend: remove `POST /api/spotify/token` and drop `streaming` from the
   OAuth scope list.
3. `SpotifyWidget`: a failed status check shows an alert with Retry.
   `PlaybackErrorBanner` appears in both compact and expanded modes when
   now-playing fails. It shows Reconnect only for the `SPOTIFY_REAUTH_REQUIRED`
   error code, otherwise Retry. A failed background status refetch keeps the
   player visible when cached status exists.
4. Backend: `refreshSpotifyToken` throws `SPOTIFY_REAUTH_REQUIRED` when Spotify
   answers `400 invalid_grant` (revoked or expired refresh token). Network
   errors and 5xx keep the retryable `BAD_REQUEST`.
5. Tests: update the smoke-table Spotify error case, add `SpotifyWidget.test.tsx`
   for the banner and the refetch case, add `spotify-token-refresh.test.ts` for
   the error classification, and add an inventory assertion that the token
   route is gone.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Improves security: the browser no longer receives the Spotify access token, and sign-in requests one fewer scope. |
| LAN boundary | Removes the only third-party script the frontend tried to load. |
| Data | No schema change. |
| UI | Removes a control that never worked; adds actionable error states with focus rings. |
| Testing | Frontend +3 widget tests; smoke case updated; backend inventory assertion. |
| Docs/SemVer | CHANGELOG `Removed` and `Changed`; Main Version patch bump. |

**Result**: PASS.
