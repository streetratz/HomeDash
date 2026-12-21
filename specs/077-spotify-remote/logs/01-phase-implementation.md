# Phase 01 — Implementation (T001–T005)

**Status**: ✅

## Changes

- Removed the Spotify Web Playback SDK: `useSpotifyPlayer.ts`, the
  "this dashboard" device, the "Play here" button and its status dot.
- Removed `POST /api/spotify/token`, so the browser never receives the Spotify
  access token, and dropped the `streaming` OAuth scope.
- `SpotifyWidget` states:
  - A failed status check shows an alert with Retry, not "connect your account".
    It only replaces the player when no cached status exists.
  - `PlaybackErrorBanner` (compact and expanded): Reconnect for
    `SPOTIFY_REAUTH_REQUIRED`, otherwise Retry.
  - Restricted devices say they can't be controlled remotely.
- Backend: `refreshSpotifyToken` maps Spotify's `400 invalid_grant` to the new
  `SPOTIFY_REAUTH_REQUIRED` error code. Network errors and 5xx stay retryable.
- CHANGELOG (`Changed`, `Removed`), Main Version 3.2.27.

## Review follow-ups applied

| Finding | Fix |
| --- | --- |
| A failed background status refetch hid a working player | Early return now requires `statusError && !status`; test added. |
| Reconnect was chosen by matching message text, so transient failures asked users to reconnect | Distinct `SPOTIFY_REAUTH_REQUIRED` code for `invalid_grant` only; frontend checks `body.error`; backend and frontend tests added. |

## Tests

- Frontend unit: 338 passed ([01-tests.log](./01-tests.log)).
- Backend: 902 passed, including `spotify-token-refresh.test.ts` (3) and the
  route inventory assertion that the token route is gone.
- Typecheck and lint clean ([01-typecheck-lint.log](./01-typecheck-lint.log)).
