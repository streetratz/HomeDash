# Feature Specification: Dashboard Export/Import Completeness

**Feature Branch**: `073-export-import-completeness`
**Status**: Complete
**Issue**: #94 (follow-up from epic #30)

## Problem

Exporting a dashboard and importing it again silently loses configuration:

- App Shortcuts and their groups are not exported.
- Per-breakpoint placeholder layouts (tablet and phone positions) are not
  exported.
- Widget-to-connection links (Docker, Pi-hole, UniFi) are not exported.
- Import discards `borderSize`, `showTitle`, `titleStyle` and `childLayout`
  even though export writes them.

Duplicating a dashboard already copies all of these (#44), so export and
duplicate disagree.

## User Story

As an admin, I can export a dashboard and import it, on the same instance or
another one, and get the same dashboard back.

### Acceptance Scenarios

1. **Given** a dashboard with App Shortcuts in groups, breakpoint layouts, a
   Docker connection and placeholder styling, **when** I export and import it,
   **then** all of these are recreated.
2. **Given** an export that references a connection which does not exist on
   this instance, **when** I import it, **then** the dashboard imports and that
   connection link is skipped.
3. **Given** a version 1 or 2 export file, **when** I import it, **then** it
   imports as before.
4. **Given** an import file with a shortcut URL using `javascript:`, `data:` or
   `vbscript:`, **when** I import it, **then** the import is rejected.

## Requirements

- **FR-001**: The export format MUST be version 3 and include shortcut groups,
  shortcuts, widget connections and breakpoint layouts.
- **FR-002**: Import MUST accept versions 1, 2 and 3.
- **FR-003**: Import MUST keep `borderSize`, `showTitle`, `titleStyle` and
  `childLayout`.
- **FR-004**: Shortcuts MUST reference their group by position in the export,
  not by database ID. An out-of-range group reference MUST be rejected.
- **FR-005**: Import MUST link a widget only to connections that exist on this
  instance, and MUST re-link uploaded shortcut icons only when the asset exists.
- **FR-006**: App Shortcut URLs MUST NOT use script-bearing schemes, whether
  created, updated or imported. Non-web schemes such as `smb://` remain allowed.
- **FR-007**: The import dialog MUST accept version 3 files.

## Success Criteria

- **SC-001**: An integration test exports and imports a dashboard and verifies
  every entity listed in FR-001 and FR-003.
- **SC-002**: The new tests fail without the change.
