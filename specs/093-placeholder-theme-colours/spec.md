# Feature Specification: Theme-Aware Placeholder Colours (#83)

**Feature Branch**: `093-placeholder-theme-colours`
**Status**: Complete
**Issue**: #83 (part of epic #68)

## Problem

- Placeholder border and background colours are stored as fixed hex. The
  default white border looks deliberate in dark mode but disappears in
  light mode.
- The import schema accepted any string up to 64 characters as a
  placeholder background colour.

## User Story

As an admin, I can pick placeholder colours that follow the theme, and my
existing borders stay visible when I switch to light mode.

### Acceptance Scenarios

1. **Given** the placeholder colour picker, **then** a "Follows theme" row
   offers semantic tokens that resolve per theme.
2. **Given** an existing placeholder with a pure white border, **when** the
   light theme is active, **then** the border renders in the theme
   foreground. It looks the same in dark mode and the stored value is
   unchanged.
3. **Given** any other existing hex colour, **then** it is stored and
   rendered exactly as before.
4. **Given** an API call or import with an unknown token or free-form CSS,
   **then** it is rejected.

## Requirements

- **FR-001**: Placeholder `borderColor` and `backgroundColor` accept a
  3- or 6-digit hex value or `token:<name>` from a fixed allow-list
  (`ThemeColorSchema`) on create, update, layout PUT and import.
- **FR-002**: The frontend resolves colours through `resolveThemeColor`.
  Tokens become `hsl(var(--name))`, alpha uses `color-mix`, and unknown
  values fall back to a theme token, so they never reach the style
  attribute.
- **FR-003**: Pure white (`#fff`, `#ffffff`) borders render as the
  `foreground` token. No stored data is rewritten.
- **FR-004**: Tests cover the schema, the resolver, the picker and the
  backend/frontend allow-list parity.

## Migration Notes

- No database migration. Existing values are kept byte-for-byte.
- **Downgrade:** a placeholder saved with a token on this version renders
  with the browser's default border colour on older versions, and older
  versions reject the token when that placeholder is edited. Pick a hex
  colour again after a downgrade.

## Out of Scope

- A light/dark colour pair per placeholder: tokens meet the acceptance
  criterion and need no schema change.
- Dashboard background colour (stays hex).
