# Feature Specification: Drop the Legacy Links Table

**Feature Branch**: `081-drop-legacy-links`
**Status**: Complete
**Issue**: #104 (part of epic #69)

## Problem

Migration 0036 (#70) moved every Links List item into Links shortcuts
(`app_shortcuts`), and the links CRUD API was removed. Nothing writes to
`links_list_items` any more, but dashboard views, export, duplicate, backup and
the public projection still read it, and every widget still carries an empty
`links` array. Restoring a backup made before 0036 also brings back
`links_list` and `single_link` widgets that no longer render.

## User Story

As an admin, my dashboards, exports and backups carry Links only as Links
shortcuts, and old exports and backups still restore with their links intact.

### Acceptance Scenarios

1. **Given** an upgraded install, **when** migration 0038 runs, **then**
   `links_list_items` is dropped and existing Links widgets and shortcuts are
   unchanged.
2. **Given** a dashboard, **when** it is viewed, exported or duplicated,
   **then** no widget has a `links` field and the links table is not read.
3. **Given** a new backup, **then** it has no `linksListItems` key.
4. **Given** a backup made before 0036 with `links_list` / `single_link`
   widgets and `linksListItems`, **when** it is restored, **then** those
   widgets become Links widgets with the same shortcuts and ids that
   migration 0036 would produce.
5. **Given** a legacy dashboard export with `links`, **when** it is imported,
   **then** it still converts to Links shortcuts (unchanged from #70).

## Requirements

- **FR-001**: Migration `0038_drop_links_list_items` drops the table.
- **FR-002**: Remove `WidgetView.links`, `LinkView` and every read of the
  table (view, export, duplicate, public projection, backup export).
- **FR-003**: Backup restore accepts an optional `linksListItems` and converts
  legacy link widgets with the same rules as dashboard import and 0036.
- **FR-004**: Dashboard import keeps accepting legacy `links`.

## Notes

Rows left in `links_list_items` after 0036 can only belong to widgets that are
not Links List widgets. Nothing displayed them, so dropping them loses no
visible data.
