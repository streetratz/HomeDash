# Feature Specification: Shared Widget States (#66)

**Feature Branch**: `096-widget-states`
**Status**: Complete
**Issue**: #66 (part of epic #65)

## Problem

- Each widget drew its own loading, error, unconfigured and empty states, with
  different copy ("Failed to …", "… unavailable", "Configure … in Settings"),
  icon sizes, colours and button styles.
- Several errors had no way to retry (Weather, To-do, UniFi, Docker, public
  Sonos).
- Weather, Stocks, Pi-hole, UniFi and To-do checked loading before error, so a
  failure could be hidden behind a loading message.
- Pi-hole rendered a blank tile and UniFi rendered nothing when a request
  returned without data.

## User Story

As a household member, every widget tells me the same way that it is
loading, broken, not set up or empty, and a broken widget always offers
Retry.

### Acceptance Scenarios

1. **Given** any widget, **when** it is loading, failed, not set up or empty,
   **then** it renders the shared `WidgetState` component with one icon
   size, type scale and button style.
2. **Given** a failed request, **then** the state is announced as an alert
   and offers Retry, which shows "Retrying…" and is disabled while the retry
   runs.
3. **Given** one failed and one still-loading request (for example two to-do
   lists), **then** the error is shown, not the loading message, and Retry
   refetches only the failed request.
4. **Given** a loading widget, **then** the state is a polite live region and
   the spinner respects reduced motion.
5. **Given** a widget that is not set up, **then** the message names what is
   missing and the detail line says where to fix it; Spotify, Sonos and
   Docker also link to Settings → Integrations.
6. **Given** Pi-hole or UniFi returns without data, **then** the tile shows an
   empty state instead of a blank tile.

## Decisions

- **Skeletons stay.** Calendar, Docker, Spotify, Stocks and the Sonos artwork
  loaders keep their skeletons; they preview the layout and avoid a jump when
  data arrives.
- **Inline section messages stay.** Calendar collection notices and per-host
  Docker sections remain inside the widget; Docker host sections use the
  compact (`fill={false}`) variant.
- **Copy convention.** Loading "Loading X…", error "Couldn’t load X", not set
  up "No X set up" plus a detail line, empty "No X".
- **`WidgetErrorState` removed.** Its six users moved to
  `<WidgetState kind="error">`.

## Out of Scope

- Visual polish of populated widgets (#67).
- The renderer's Suspense fallback, which already uses the tile skeleton.
