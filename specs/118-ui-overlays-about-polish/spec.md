# Feature Specification: Back-Closable Overlays, About Page and UI Polish

**Issues**: #155, #156, #160 (epic #152)
**Status**: Implemented

## Problem

The ui-craft audit of `5300da5` found three problems:

- **Overlays have no URL.** Opening a tile's settings, the widget picker, or a
  Settings create/import dialog does not change the URL. On a phone, the Back
  gesture leaves the page and discards the user's place.
- **About renders the entire changelog.** The page is 35,000–39,000 px tall on
  phones. It adds a second h1 and causes layout shift.
- **Low-severity polish.** Wide rows overflow on phones, commands scroll
  sideways with no cue, values are cut off without a way to read them, and the
  mobile menu's rows are misaligned.

## Requirements

### #155: Back closes overlays

- **FR-001**: Opening any of these overlays adds one history entry and a
  search param:
  - the tile settings dialog, in live and edit mode (`?tile=<stableKey>`)
  - the widget picker (`?picker=1`)
  - Settings → Widgets tile settings (`?tile=`)
  - Create User (`?dialog=create-user`)
  - Create Dashboard (`?dialog=create-dashboard`)
  - Import Dashboard (`?dialog=import-dashboard`)
- **FR-002**: Back closes the top-most overlay and leaves the page and its
  other params, such as `tab=`, unchanged. Stacked overlays (the picker over
  the tile dialog) close one per Back.
- **FR-003**: Closing an overlay in the UI (Cancel, Esc, the close button,
  Save) removes its history entry, so a later Back doesn't reopen it.
- **FR-004**: Loading a URL that carries the param opens the overlay. Closing
  it then removes the param in place, without a new entry and without leaving
  the page.
- **FR-005**: Settings dialogs use one `dialog` key with distinct values,
  because visited Settings tabs stay mounted.

### #156: About page

- **FR-006**: About shows the latest 3 released versions from `CHANGELOG.md`,
  newest first:
  - The newest is expanded; the others are collapsed (`<details>`).
  - `[Unreleased]` and versions with no notes are skipped.
- **FR-007**: The "View full changelog on GitHub" link stays and sits beside
  the Changelog heading, so content loading below it causes no layout shift.
- **FR-008**: Each release title is an h4 under the h3 "Changelog". Its
  `### Added` and similar headings are announced as h5. The page keeps one h1.
- **FR-009**: About is under 3,000 px tall at 390 px.

### #160: Polish

- **FR-010 (L-7)**: On a Settings dashboard card, Edit stays inline and Set as
  active, Export, Duplicate and Delete move into a "More actions for <name>"
  menu. A card never overflows a 360 px viewport.
- **FR-011 (L-3)**: The backup restore commands wrap.
- **FR-012 (L-4)**: The scheduled-jobs table shows an edge shadow when columns
  are scrolled out of view.
- **FR-013 (L-5)**: Tile names and widget lists in Settings → Widgets wrap
  instead of being truncated.
- **FR-014 (L-6)**: Every mobile-menu row has an icon. The theme row is a
  labelled button ("Switch to dark mode").
- **Won't fix, with reasons**:
  - **L-2:** the detector's false positives. The switcher renders on one line;
    its extra "line" is the `sr-only` prefix. The picker card has a title and a
    description by design.
  - **L-8:** Save is disabled only while nothing has changed, which is a
    standard, self-explaining state. Create and Import stay disabled until
    their required input is present. Move up and down are disabled at the end
    of the list.
  - **L-10:** token cleanup spans the colour picker, the Sonos theme and the
    animation CSS. It is a refactor outside this feature.
  - **L-11:** the 401 is the browser logging the signed-out session check.
    Removing it would change the auth API contract for no user-visible benefit.

## Out of scope

- Menus and popovers stay unlinked. They are transient and close on outside
  click.
- Grid sizing (#158) and edit-mode tile toolbar targets (#161).
