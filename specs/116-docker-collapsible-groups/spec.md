# Feature Specification: Docker Collapsible Host Groups (#27)

**Issue**: #27
**Status**: Implemented

## Problem

A Docker widget linked to several hosts lists every container for every host.
Users can't fold away a host they don't care about. The counts are in a bar
under each header, so they disappear if the group is hidden.

## Requirements

- **FR-001**: With more than one host, each host header is a button with a
  chevron, `aria-expanded` and `aria-controls`. Click, tap, Enter or Space
  toggles the group.
- **FR-002**: The header shows `N running` and, when there are any,
  `M stopped`. A host that failed to load shows "Unavailable".
- **FR-003**: A collapsed group shows only its header row. Polling continues so
  the header counts stay current.
- **FR-004**: The collapsed state is remembered per widget on the device
  (localStorage key `homedash.docker.collapsed.<widgetId>`). Bad stored data
  is ignored.
- **FR-005**: A widget with a single host is unchanged: no header, and the
  summary bar stays.
- **FR-006**: The header is at least 44 px tall. It works at phone and desktop
  widths, in light and dark themes.

## Out of scope

- Filtering by state (All / Running / Stopped), suggested in the issue
  comments. Filed as #147.
- Syncing the collapsed state across devices. This would need a backend change;
  the per-device state matches the Settings rail.

## Success criteria

- Unit tests cover the counts (including a failed host), collapse, expand,
  remembering the state, bad stored data, and the unchanged single host.
- A Playwright E2E covers phone (light) and desktop (dark): counts, keyboard
  collapse, reload, and expand.
