# Feature Specification: Lazy Settings Sections and On-Demand Changelog

**Feature Branch**: `086-lazy-settings`
**Status**: Complete
**Issue**: #53 (part of epic #48)

## Problem

Opening Settings loaded every section at once (208 KB), and the full
CHANGELOG.md (35 KB) was compiled into the code shared by every page,
including the dashboard, because the version shown in the header came from
the same module.

## User Story

As a user, dashboards and Settings open faster because I only download the
settings section I open, and the changelog only when I read it.

### Acceptance Scenarios

1. **Given** a deep link such as `/settings?tab=integrations&panel=sonos`,
   **then** that section opens and survives a reload.
2. **Given** Settings is open on any section other than About, **then** the
   changelog has not been requested; opening About loads and shows it.
3. **Given** HomeDash was updated while Settings is open, **when** a section
   cannot load, **then** it shows a message with a Reload button instead of
   breaking the page.

## Requirements

- **FR-001**: Each settings section is a separate lazily loaded chunk with
  its own loading state and stale-chunk fallback; visited sections stay
  mounted as before.
- **FR-002**: The changelog is a separate chunk loaded by About on demand,
  with loading and error states.
- **FR-003**: Stale-chunk detection recognises the Firefox error message.
- **FR-004**: Record the bundle change.
