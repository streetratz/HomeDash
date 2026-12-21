# Feature Specification: Settings Contrast and Navigation State

**Feature Branch**: `090-settings-contrast`
**Status**: Complete
**Issue**: #82 (part of epic #68)

## Problem

- Settings section labels and some helper text were dimmed with opacity
  (`/70`, `/50`), dropping them below 4.5:1.
- Status text used raw palette colours (`green-500`, `red-500`, yellow
  shades) that were not contrast-tested and fell below 4.5:1 in light mode.
- The screensaver photo-source count kept muted text inside the selected
  (primary-filled) button.
- The current navigation item was marked only by a subtle fill.

## User Story

As a user, I can read every Settings label and status message in both
themes, and I can tell which section I am in without relying on colour.

### Acceptance Scenarios

1. **Given** either theme, **then** Settings headings, labels and helper text
   are opaque and reach 4.5:1.
2. **Given** a connection test result, a backup warning or a status badge,
   **then** its text uses a status token that is tested at 4.5:1 on plain
   surfaces and on its 15% tinted panel.
3. **Given** a selected screensaver source, **then** its image count
   inherits the on-primary text colour.
4. **Given** the Settings rail or sub-navigation, **then** the current item
   has `aria-current="page"`, semibold weight and a leading bar as well as
   the fill.

## Requirements

- **FR-001**: Remove opacity-dimmed text from `components/settings`.
  Decorative, `aria-hidden` icons may stay dimmed.
- **FR-002**: Replace raw status colours with `success`, `warning`, `danger`
  tokens; darken the light-mode `-fg` tokens so they also pass on tinted
  panels.
- **FR-003**: One shared helper styles the current/idle nav item.
- **FR-004**: Unit tests guard the token contrast on tints and the absence of
  raw status colours and dimmed text in Settings.
