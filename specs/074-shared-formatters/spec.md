# Feature Specification: Shared Formatters, API Client and Geocode Search

**Feature Branch**: `074-shared-formatters`
**Status**: Complete
**Issue**: #73 (part of epic #69)

## Problem

- Uptime is formatted in three widgets, media `m:ss` clocks in four places, and
  "time ago" in five, each with slightly different output.
- Five modules call `fetch` directly instead of `apiClient`. Each copies CSRF
  handling, error parsing or file-download code.
- The Weather widget form and the screensaver weather settings each have their
  own copy of the geocode search state, request and results list.

## User Story

As a maintainer, I change a formatter, an API call pattern or the location
search in one place. As a user, I see the same format for the same kind of
value everywhere.

### Acceptance Scenarios

1. **Given** any widget or settings page that shows uptime, a media position, a
   relative time or a byte size, **then** it uses `lib/format.ts`.
2. **Given** any frontend call to the backend, **then** it goes through
   `apiClient`, including file uploads and downloads.
3. **Given** the Weather widget form or the screensaver weather settings,
   **when** I search for a city, **then** both use the same component and hook.

## Requirements

- **FR-001**: `lib/format.ts` MUST provide `formatUptime`, `formatUptimeSince`,
  `formatClock`, `formatClockMs`, `formatRelativeTime`, `formatBytes` and
  `formatRate`, with unit tests.
- **FR-002**: Local copies of these formatters MUST be removed.
- **FR-003**: `apiClient` MUST provide `download()` (Blob) with the same error
  handling as other requests, plus a shared `saveBlob()` helper. No module
  outside `apiClient` may call `fetch` for `/api` routes.
- **FR-004**: `useGeocodeSearch` and `LocationSearch` MUST replace both copies of
  the geocode search.

## Success Criteria

- **SC-001**: `grep` finds no direct `fetch(` outside `lib/apiClient.ts`.
- **SC-002**: Formatter unit tests pass, and the existing unit and E2E suites
  pass unchanged.
