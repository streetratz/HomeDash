# Feature Specification: Status Widgets on Theme Tokens (#81 Part A)

**Feature Branch**: `091-widget-tokens`
**Status**: Complete
**Issue**: #81 part A (part of epic #68). Part B covers Spotify, Sonos and
Weather.

## Problem

- Pi-hole, UniFi, Stocks, Docker, Todo and the clock strip used raw 400/500
  palette colours and `white/NN` text. In light mode, status text fell to
  about 1.5–2.9:1.
- Light mode was patched with `:root:not(.dark)` overrides
  (`light-text-*`, `light-panel-*`, `widget-dark-*`, `light-badge-border`),
  several of which were dead.

## User Story

As a user, I can read every status widget in both light and dark themes,
and state (up/down, gain/loss, blocking/disabled) is shown in consistent,
tested colours.

### Acceptance Scenarios

1. **Given** either theme, **then** status text and icons in these widgets
   use the `success`, `warning`, `danger` and `info` `-fg` tokens, which are
   tested at 4.5:1.
2. **Given** either theme, **then** inner widget panels render as before,
   driven by per-theme variables instead of `:root:not(.dark)` overrides.
3. **Given** a long Docker state such as "restarting", **then** it no
   longer overlaps the action buttons.

## Requirements

- **FR-001**: The six widgets use theme tokens only; categorical icon
  accents map to a semantic token where meaningful, otherwise to
  `muted-foreground`.
- **FR-002**: Remove the `light-text-*`, `light-panel-*`, `widget-dark-*`,
  `light-badge-border` and Stocks header overrides; panels use
  `--panel-alpha`, `--panel-border-alpha`, `--panel-header` and
  `--panel-header-alpha`.
- **FR-003**: A unit test guards these files against raw palette colours,
  arbitrary colour values, legacy `status-*` tokens and dimmed readable
  text.

## Out of Scope

- Spotify, Sonos (including the compact opener) and Weather: part B.
- The legacy `--status-*` tokens used by `ui/badge.tsx` and Settings.
- Aurora header and screensaver backgrounds (decorative, themed on purpose).
