# Feature Specification: Stop Bundling the Entire Lucide Icon Set

**Feature Branch**: `082-icon-bundle`
**Status**: Complete
**Issue**: #49 (part of epic #48)

## Problem

`ShortcutIcon`, the Links config form and `IconPicker` imported Lucide's full
`icons` map, so every icon (~5,400 SVG paths) shipped in the dashboard chunk,
even for dashboards with no Lucide-named shortcut. Widgets also imported icon
key helpers from `IconPicker`, which pulled the picker into widget code.

## User Story

As a user opening a dashboard, I download only the code the dashboard needs.
Icons I picked by Lucide name still render, and the picker still offers the
full Lucide set.

### Acceptance Scenarios

1. **Given** a dashboard, **when** it loads, **then** the full Lucide set is
   not in the dashboard chunk.
2. **Given** a shortcut whose icon is a Lucide name, **when** it renders,
   **then** the set loads once in its own chunk and the icon appears in place
   of a same-size placeholder.
3. **Given** an unknown name or a failed chunk load, **then** the globe
   fallback is shown.
4. **Given** the icon picker, **when** it opens, **then** the Generic tab shows
   a loading state until the set is ready, or "Couldn’t load icons" on failure.

## Requirements

- **FR-001**: The full set is only reachable through a dynamic import
  (`lib/lucideAll.ts`), with one cached loader (`lib/lucideIcons.ts`).
- **FR-002**: Icon key helpers live in `lib/iconKeys.ts`, not `IconPicker`.
- **FR-003**: Only PascalCase keys trigger loading. Lookups use own
  properties, so a key like `toString` never resolves to a non-icon.
- **FR-004**: Record before/after bundle sizes.

## Decision: lazy full set instead of a curated map

The issue proposed a curated display map. Users can already have stored any
of the ~1,700 Lucide names, so a curated map would silently turn some saved
icons into globes. Loading the full set on demand keeps every saved icon
exact. Dashboards without Lucide-named icons never download the set.
