# Feature Specification: Overlays and Immersive Views in Light Mode (#84)

**Feature Branch**: `094-overlays-light-mode`
**Status**: Complete
**Issue**: #84 (part of epic #68)

## Problem

- Every Radix overlay (dialog, alert dialog, sheet) painted its own fixed
  `bg-black/80` scrim. Stacked flows, such as the widget picker opened over
  the container dialog, layered two scrims and nearly erased the page in
  light mode.
- The fullscreen calendar used a translucent, blurred panel, so the
  dashboard showed through the grid in light mode.
- Fullscreen Sonos forced a dark panel without any documented reason, and
  its backdrop used a separate one-off scrim.
- The screensaver rendered a photo before it decoded and showed a
  broken-image glyph when a photo failed to load.

## User Story

As a household member using the light theme, overlays keep me oriented on
the page, fullscreen views are solid and readable, and the screensaver never
shows a broken image.

### Acceptance Scenarios

1. **Given** two modal overlays open at once, **then** exactly one scrim is
   painted (by the topmost overlay); closing it restores the scrim of the
   one below.
2. **Given** the light theme, **then** the scrim is lighter (42% black) than
   in dark mode (65% black), via the `scrim` token.
3. **Given** the fullscreen calendar, **then** its panel is opaque
   (`bg-background`) in both themes.
4. **Given** fullscreen Sonos, **then** the panel remains a documented
   immersive dark surface and only its backdrop follows the theme scrim.
5. **Given** the screensaver, **when** a photo has not decoded yet, **then**
   the fallback gradient (or the last decoded photo) stays visible.
6. **Given** a photo fails to load, **then** it is removed and the rotation
   skips to the next photo, until every photo has failed.

## Out of Scope

- Redesigning the screensaver overlay chrome (it is identical in both
  themes by design: a screensaver is an immersive dark surface).
- Contrast guard-rails and lint rules (#85).
