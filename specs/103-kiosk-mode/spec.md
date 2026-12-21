# Feature Specification: Kiosk Mode (#10)

**Feature Branch**: `103-kiosk-mode`
**Status**: Complete
**Issue**: #10 (last item of epic #55)

## Problem

Wall-mounted touch displays get the normal desktop chrome and grid. Nothing
fits the screen, there is no night-time sleep, the browser may let the screen
blank, and a server or network blip leaves an error rather than the last view.

## User Stories

1. As a household, I open `/kiosk` on a 1920×1200 wall display and see my web
   dashboard filling the screen, with touch-sized controls and no sideways
   scrolling.
2. As a household, the display sleeps overnight (23:00 to 06:00 by default,
   set per display in the URL) and I can tap it awake.
3. As a household, if the NAS restarts or Wi-Fi drops, the display keeps the
   last dashboard and refreshes when the server is back.

## Acceptance Scenarios

1. **Given** `/kiosk` at 1920×1200, **then** the lg layout is scaled to fit
   the viewport width and height (tiles never below 80 px), centred, with no
   horizontal scrolling; Sleep and Exit kiosk are at least 44×44 px and
   keyboard reachable.
2. **Given** the current time is inside the sleep window, **then** a
   near-black clock replaces the dashboard, widgets unmount (no polling), the
   wake button has focus, and a tap or Enter wakes it for five minutes.
   `sleep=off` or equal times disable the schedule; invalid times fall back to
   the defaults.
3. **Given** `/readyz` fails, **then** a "Reconnecting" status shows and the
   dashboard stays; **when** it succeeds again, all queries are refreshed
   once. The same refresh happens when the display wakes.
4. **Given** the display is awake and visible, **then** a screen wake lock is
   requested where supported.
5. **Given** `/` on desktop or phone, **then** behaviour is unchanged.

## Out of Scope

- A separate kiosk dashboard preference (uses the web preference, per #10).
- Physical monitor power control (host configuration).
- The screensaver on `/kiosk`.
