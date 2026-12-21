# Feature Specification: Minimum Text and Target Sizes (#64)

**Feature Branch**: `109-min-text-target-sizes`
**Status**: Complete
**Issue**: #64 (epic #59, Accessibility)

## Problem

- Dense widgets (Spotify, Sonos, UniFi, Pi-hole, Docker, Stocks, calendar,
  settings and others) used 151 arbitrary `text-[9px]`–`text-[11px]` sizes,
  which are hard to read on a wall tablet.
- Several controls were 16–20 px: Pi-hole compact Disable/Enable and the
  duration buttons, Docker Start/Stop/Restart, the calendar Sync button and
  the Sonos group add/remove buttons.
- Both Pi-hole duration trays ended in a bare `✕` with no accessible name.
- The Sonos add/remove buttons had a `title` but no `aria-label`.

## User Stories

1. As a user reading from across the room, no widget text is smaller than
   12 px.
2. As a touch user, every small control is at least 24 px, and 44 px on a
   touch screen.
3. As a screen-reader user, the Pi-hole cancel control and the Sonos group
   buttons have names.

## Acceptance Scenarios

1. No class in `frontend/src` sets text below 12 px or 0.75rem. ESLint
   rejects new ones in the same theme guard-rail rule.
2. A `touch-target` utility gives a minimum 24 × 24 px box, and 44 × 44 px
   when `(pointer: coarse)` matches. It is applied to the controls listed
   above.
3. The Pi-hole duration trays are a named group ("Disable blocking for"),
   wrap on narrow tiles, and end with a **Cancel** button.
4. The Sonos group buttons are named "Add {room} to group" and "Remove
   {room} from group".

## Out of Scope

- Redesigning dense widget layouts; overflow is handled by the existing
  truncation and container-size hiding.
- Hidden-by-container-size rules for widgets that already fit at 12 px.
