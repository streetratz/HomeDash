# Feature Specification: Backend Route Tidy-up

**Feature Branch**: `075-backend-tidy`
**Status**: Complete
**Issue**: #74 (part of epic #69)

## Problem

- About 185 handlers start by calling `requireAuth`, `requireAdmin` or
  `assertCsrf` inline. The guard is easy to forget on a new route, and a reader
  must open each handler body to see how a route is protected.
- Weather and geocode proxy routes live in the dashboard CRUD module, and the
  background upload route lives in the icon proxy module, away from the logo
  upload it mirrors.
- `PlaceholderWidget` passes a `showDivider` prop that nothing reads.

## User Story

As a maintainer, I can see how every route is protected from its declaration,
and a test fails if a new route ships without an auth guard or CSRF check.

### Acceptance Scenarios

1. **Given** any non-public API route, **then** its auth guard is declared as a
   route hook (`onRequest` or `preHandler`), not called inside the handler.
2. **Given** any authenticated mutation, **then** `assertCsrf` is a route hook
   that runs after the auth guard.
3. **Given** a new route without these hooks, **then** the route inventory test
   fails unless the route is added to an explicit allowlist.

## Requirements

- **FR-001**: Inline guards at the start of handlers MUST move to `preHandler`
  arrays with identical semantics and order (auth, then CSRF).
- **FR-002**: Weather and geocode routes MUST move to `api/weather.ts`; logo and
  background upload routes MUST move to `api/admin-assets.ts`. URLs, guards,
  rate limits and responses MUST NOT change.
- **FR-003**: A route inventory test MUST check auth guards, CSRF on mutations,
  guard order, read-only public routes and stale allowlist entries.
- **FR-004**: The unused `showDivider` prop MUST be removed.

## Non-Goals

- No change to API URLs, status codes, permissions or rate limits.
- No change to the public route design or the OAuth callback flow.
