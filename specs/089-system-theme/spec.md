# Feature Specification: System Theme Mode and Login Toggle

**Feature Branch**: `089-system-theme`
**Status**: Complete
**Issue**: #80 (part of epic #68)

## Problem

- The theme was light or dark only; the OS colour scheme was ignored.
- The sign-in page had no way to change the theme.
- Theme state was duplicated in the dashboard and settings pages and passed
  down through props. The toast theme was read once at start-up and never
  updated.

## User Story

As a user, I can set HomeDash to follow my device's light/dark setting, and
I can change the theme before signing in.

### Acceptance Scenarios

1. **Given** I choose System, **when** my OS switches between light and
   dark, **then** HomeDash follows immediately, without a reload.
2. **Given** a System preference saved on the server, **when** I load
   HomeDash on a browser with no cached theme, **then** it resolves to the
   OS scheme.
3. **Given** the cached preference is System, **then** the pre-paint script
   paints the OS scheme before React mounts.
4. **Given** I am signed out on the login page, **then** a theme toggle is
   available and its choice survives a reload.
5. **Given** an invalid value such as `auto`, **then** the API rejects it
   with 422.

## Requirements

- **FR-001**: `themeMode` accepts `light | dark | system` and is validated
  on the server. The column has no CHECK constraint, so no SQL migration is
  needed (`db:generate` reports no changes).
- **FR-002**: `system` is resolved before paint and updated when the OS
  scheme changes.
- **FR-003**: Settings has a three-way control, and the login page has a
  toggle.
- **FR-004**: Overlapping saves cannot overwrite a newer choice.
- **FR-005**: Positive and negative validation tests.
