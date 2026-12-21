# Feature Specification: Spotify Remote Control by Default

**Feature Branch**: `077-spotify-remote`
**Status**: Complete
**Issue**: #72 (part of epic #69)

## Problem

- The Spotify widget loads the Web Playback SDK so the dashboard can act as a
  Spotify Connect speaker. The production Content Security Policy blocks the
  SDK script, so its loader never finishes. The "this dashboard" device and the
  "Play here" button never work in a real install.
- To support the SDK, `POST /api/spotify/token` returns the user's raw Spotify
  access token to the browser, and sign-in requests the `streaming` scope.
- When a request fails, the widget shows "Connect your Spotify account" even if
  the account is connected, with no way to retry.

## User Story

As a user, the Spotify widget controls my existing speakers and apps. If
something goes wrong, it tells me what happened and what to do next.

### Acceptance Scenarios

1. **Given** a connected account, **then** the widget controls Spotify Connect
   devices through HomeDash, with no browser player.
2. **Given** HomeDash cannot check the connection, **then** the widget says so
   and offers Retry, not "Connect your account".
3. **Given** the Spotify sign-in has expired, **then** a banner offers Reconnect
   that links to Settings → Integrations.
4. **Given** any other playback failure, **then** a banner offers Retry.
5. **Given** a device that Spotify does not allow remote control of, **then**
   the banner says so and suggests choosing another device.

## Requirements

- **FR-001**: Remove `useSpotifyPlayer`, its UI, `POST /api/spotify/token` and
  the `streaming` scope.
- **FR-002**: Add the error states above, each with a keyboard-focusable action.
- **FR-003**: Tests cover the states and that the token route is gone.

## Non-Goals

- Changing the Content Security Policy to allow the SDK.
- The remaining widget states in #100 (Sonos, App Shortcuts, Pi-hole, Stocks,
  Photo Frame).

## Upgrade Note

Existing Spotify connections keep working. Accounts connected before this
change still hold the unused `streaming` permission until they reconnect.
