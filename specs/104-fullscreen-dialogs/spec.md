# Feature Specification: Fullscreen Views as Accessible Dialogs (#60)

**Feature Branch**: `104-fullscreen-dialogs`
**Status**: Complete
**Issue**: #60 (epic #59, Accessibility)

## Problem

Fullscreen Sonos had no dialog semantics or focus management. The screensaver
was a `div role="button"` that keyboard users could not dismiss. Only the
calendar month view trapped focus, and none of them made the page behind
inert.

## User Stories

1. As a keyboard or screen-reader user, opening a fullscreen view moves me
   into it, keeps me there, and Escape returns me to the control I came from.
2. As a keyboard user, I can dismiss the screensaver.

## Acceptance Scenarios

1. **Given** fullscreen Sonos, calendar month view or the screensaver is
   open, **then** it is a named `role="dialog"` with `aria-modal="true"`,
   focus is inside it (Sonos: Close; screensaver: Dismiss; calendar: first
   control), Tab and Shift+Tab wrap, and the rest of the page is `inert`.
2. **When** Escape is pressed, **then** the view closes, `inert` is removed
   and focus returns to the opener.
3. **Given** a layer opened above the dialog (the Sonos "Separate group"
   alert dialog), **then** its Escape closes only that layer.
4. **Given** two overlays are stacked (the screensaver over Sonos), **then**
   the page stays inert until the last one closes.
5. Toast notifications stay live and announced while a dialog is open.
6. Mouse and touch behaviour, visuals and motion are unchanged.

## Out of Scope

- Photo fullscreen: there is none beyond the screensaver.
- Reduced motion (#63).
