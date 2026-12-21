# Feature Specification: Visibility-Aware Widget Polling

**Feature Branch**: `085-visibility-polling`
**Status**: Complete
**Issue**: #52 (part of epic #48)

## Problem

Polling already paused while the browser tab was hidden, but tiles kept
polling when they were scrolled off screen or covered by the screensaver.
Only Spotify, Calendar and Sonos paused, each in its own way. Returning to a
tile did not refresh stale data until the next interval. Every open tab also
probed every System Status target on its own.

## User Story

As someone with HomeDash open on a wall display or several tabs, widgets I
cannot see do not keep calling my services, and widgets I return to show
fresh data straight away.

### Acceptance Scenarios

1. **Given** a polling tile scrolled off screen or under the screensaver,
   **then** it makes no interval requests.
2. **Given** that tile comes back into view with data older than one
   interval, **then** it refetches immediately; fresher data is kept.
3. **Given** widgets rendered outside a dashboard tile (screensaver, settings
   previews), **then** they poll as before.
4. **Given** several tabs checking the same System Status target within
   15 seconds, **then** the backend probes it once.

## Requirements

- **FR-001**: One "tile is active" signal: tab visible, tile on screen and
  screensaver off, provided by `PlaceholderWidget`.
- **FR-002**: A shared `usePolledQuery` hook pauses the poll interval while
  inactive and refetches stale data on return.
- **FR-003**: Docker, Pi-hole, UniFi, Stocks, Weather, System Status and the
  public snapshot hooks use it; Spotify, Calendar and Sonos use the same
  signal instead of their own.
- **FR-004**: Status checks are cached for 15 s per target (URL, expected
  status, timeout), concurrent checks share one probe, and the cache is
  bounded.
- **FR-005**: Record request counts over 10 minutes, inactive vs active.
