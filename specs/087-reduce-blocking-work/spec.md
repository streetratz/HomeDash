# Feature Specification: Reduce Re-renders and Blocking Work

**Feature Branch**: `087-reduce-blocking-work`
**Status**: Complete
**Issue**: #54 (part of epic #48)

## Problem

- The dashboard's idle detection updated React state on every mouse move,
  key press and scroll, re-rendering the dashboard page each time.
- Scanning a photo folder walked the whole tree with synchronous file-system
  calls, blocking every other request until it finished. Two scans of the
  same source at once walked the folder twice.
- Listing groups ran 1 + 2N database queries (permissions and members per
  group).
- Saving a dashboard layout read every breakpoint row of a placeholder once
  per breakpoint before deciding whether to insert or update.

## User Story

As a user, the dashboard stays smooth while I interact with it, and a large
photo library does not freeze HomeDash while it is scanned.

### Acceptance Scenarios

1. **Given** the dashboard is active, **when** I move the mouse repeatedly,
   **then** the page does not re-render; it re-renders only when it becomes
   idle or active again.
2. **Given** a photo folder is being scanned, **then** other requests are
   served during the scan, and a second scan of the same source reuses the
   first one.
3. **Given** any number of groups, **then** the group list takes three
   queries and returns the same permissions and member counts as before.
4. **Given** a saved breakpoint layout, **when** the layout is saved again,
   **then** the row is updated in place.

## Requirements

- **FR-001**: Idle state changes only on transitions; one re-arming timer.
- **FR-002**: The photo folder walk uses `fs.promises`; concurrent scans of
  one source share one walk.
- **FR-003**: `listGroups` uses bulk queries.
- **FR-004**: Breakpoint layouts are saved with a single upsert on the
  existing unique index; no schema change.
