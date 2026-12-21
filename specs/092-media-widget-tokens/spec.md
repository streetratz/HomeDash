# Feature Specification: Media Widgets on Theme Tokens (#81 Part B)

**Feature Branch**: `092-media-widget-tokens`
**Status**: Complete
**Issue**: #81 part B (part of epic #68). Part A (`091-widget-tokens`)
covered the status widgets.

## Problem

- Spotify, Sonos (compact, expanded and full-screen views) and Weather used
  raw `white/NN`, `zinc-*`, `black/NN` and green/amber/red palette colours.
  These were hard-coded for a dark look, so they bypassed the theme system
  and the contrast tests.
- The Sonos compact tile opened on a click of a `<div>`, which keyboard and
  screen-reader users could not reach.

## User Story

As a user, the media widgets look intentional in both themes, their
controls are readable, and I can open the Sonos controls from the keyboard.

### Acceptance Scenarios

1. **Given** either theme, **then** media surfaces over album art or the sky
   render as a deliberate dark media surface, with text drawn from theme
   tokens.
2. **Given** either theme, **then** non-media states (Spotify browse,
   not-connected and error states) follow the active theme.
3. **Given** a keyboard user on the Sonos compact tile, **when** they press
   Tab and Enter or Space, **then** the controls open. The play/pause
   control is a separate named button.

## Requirements

- **FR-001**: Media roots use a scoped `dark` class (an explicit inverse
  surface) plus tokens. Scrims use `media`, status colours use
  `success`/`warning`/`danger`, and legacy `status-*` is removed.
- **FR-002**: The Sonos compact opener is a `type="button"` named
  "Open Sonos controls for <room>"; play/pause is a sibling button named
  Play or Pause.
- **FR-003**: `widgetContrast.test.ts` guards the Spotify, Sonos and Weather
  files; a unit test covers the opener.

## Out of Scope

- `sonos-theme.ts` brand accents, the Slider `media` variant, and the
  colours in `weather-animations.css` (decorative sky art).
- The Spotify compact opener (tracked as a follow-up).
- Compact Sonos art overflowing tall (2×3) tiles: a pre-existing layout
  issue, tracked separately.
- `light-card-readability` in `PlaceholderWidget`: #83.
