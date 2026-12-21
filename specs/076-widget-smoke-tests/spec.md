# Feature Specification: Widget Render Smoke Tests

**Feature Branch**: `076-widget-smoke-tests`
**Status**: Complete
**Issue**: #75 (part of epic #69)

## Problem

Ten of the seventeen widgets had no tests, so an API shape change or an empty
response could break a widget without any test failing. Nothing checked that
registry entries are complete and consistent.

## User Story

As a maintainer, when I change a widget, its data hook or an API response, a
test tells me if any widget no longer renders its loading, error, empty or data
state.

### Acceptance Scenarios

1. **Given** any widget type in the registry, **when** its data is loading,
   fails, is empty or is populated, **then** it renders the matching state
   without crashing.
2. **Given** a new registry entry, **then** a contract test checks its key, name,
   description, category, icon, display component, default config and grid
   minimums.

## Requirements

- **FR-001**: A table-driven smoke test MUST cover every registry type in the
  states that apply to it. Stateless widgets cover empty and populated config.
- **FR-002**: Data MUST be stubbed at the `apiClient` layer where practical, so
  the widgets' real query hooks run.
- **FR-003**: A registry contract test MUST validate every entry.
- **FR-004**: Production code changes only for real crashes the tests find.

## Non-Goals

- No visual regression or E2E changes.
