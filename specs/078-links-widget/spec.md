# Feature Specification: One Links Widget

**Feature Branch**: `078-links-widget`
**Status**: Complete
**Issue**: #70 (part of epic #69)

## Problem

HomeDash has three widgets that each show links: **Links List**
(`links_list`), **Single Link** (`single_link`) and **App Shortcuts**
(`app_shortcuts`). They use three storage models (`links_list_items` rows, a
URL in the widget config, and `app_shortcuts` rows), three config forms, a
separate links CRUD API, and three icon renderers. Users have to pick between
them, and the code has to keep all three paths working through export, import,
duplicate and backup.

## User Story

As an admin, I add one **Links** widget and choose how it looks: an icon grid,
a compact list, or one large hero tile. Tiles I made with the old widgets keep
working after the upgrade.

### Acceptance Scenarios

1. **Given** a new Links widget, **then** it uses the grid style by default and
   I can switch it to list or hero in its settings.
2. **Given** the hero style, **then** the first link is shown as one large tile
   with an optional subtitle and a gradient or solid background.
3. **Given** an existing Links List widget, **when** HomeDash upgrades, **then**
   it becomes a Links widget with the same links in the same order. A
   horizontal list becomes the grid style with small icons; a vertical list
   becomes the list style.
4. **Given** an existing Single Link widget with a URL, **when** HomeDash
   upgrades, **then** it becomes a Links widget in hero style with the same
   label, icon, subtitle and background. A Single Link without a URL becomes an
   empty Links widget.
5. **Given** an export file made before this change, **when** I import it,
   **then** its Links List and Single Link widgets are converted the same way.
6. **Given** a public dashboard, **then** converted widgets stay visible to
   anonymous viewers, as the old link widgets were.
7. **Given** a widget type that no longer exists in the registry, **then** the
   dashboard shows the existing "Unknown widget type" placeholder instead of
   failing.
8. **Given** the links fail to load, **then** the widget shows an error with a
   Retry button instead of the empty state.

## Requirements

- **FR-001**: `links_list` and `single_link` are removed from the widget type
  list. Creating them, or saving a layout that contains them, is rejected.
- **FR-002**: The `app_shortcuts` config gains `preset` (`grid` | `list` |
  `hero`, default `grid`), `subtitle` (≤ 200 characters) and `background` (a
  `gradient-*` preset key or a hex colour).
- **FR-003**: Migration `0036_links_widget` converts existing rows in place and
  keeps link ids. Unsafe Single Link URLs and unknown backgrounds are dropped.
- **FR-004**: Import converts legacy widgets before config validation.
- **FR-005**: The links CRUD API (`/api/admin/widgets/:id/links`,
  `/api/admin/links/:id`, `/api/admin/widgets/:id/links/reorder`) is removed.
- **FR-006**: The frontend removes the Links List and Single Link components and
  config forms, and shares one icon renderer across the three presets.

## Out of Scope

Dropping the `links_list_items` table and the remaining export, duplicate,
backup and `WidgetView.links` code. Migration 0036 leaves the table empty for
link widgets; a follow-up issue removes it.
