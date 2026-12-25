# Feature Specification: UI Accessibility and Navigation Semantics

**Issues**: #153, #154, #157, #159 (epic #152)
**Status**: Implemented

## Problem

The ui-craft audit of `5300da5` found that many Settings controls have no
accessible name. Inputs drop to 14 px on touch tablets, so iOS zooms in.
There is no skip link, and every Settings view is titled just "Settings".
Headings skip levels, and the markdown widget can take over the page h1.
Dashboard tiles receive focus in data order, not the order they appear on
screen. Many touch targets are 24 to 43 px, and new users always start in dark
mode, whatever their operating system uses.

## Requirements

### #153: Accessibility quick wins

- **FR-001**: Every visible form control on every Settings view has an
  accessible name. This covers inputs, selects, textareas, switches,
  comboboxes, sliders and checkboxes. Settings rows link their label to the
  control. Groups of segmented buttons are labelled groups, and each button
  shows whether it is pressed (`aria-pressed`).
- **FR-002**: Inputs and textareas keep a 16 px font size on coarse pointers
  at every width. They use 14 px only on fine pointers from `md` up.
- **FR-003**: Fields for creating a user and resetting a password don't invite
  autofill of the admin's own credentials. The username and display name use
  `autocomplete="off"` and passwords use `new-password`.
- **FR-004**: The muted helper text ("Empty", "Synced …", the clock offset)
  uses `text-muted-foreground` at full strength, not at 60% opacity.

### #154: Navigation semantics

- **FR-005**: Every shell page starts with a "Skip to content" link. It appears
  when focused and moves focus to `<main id="main-content">`.
- **FR-006**: Each view has exactly one h1 that names it:
  - Settings: "Settings · <leaf>", where the leaf part is read only by screen
    readers.
  - Dashboard: the dashboard name, read only by screen readers, prefixed with
    "Editing" in edit mode.
  - Login: "HomeDash".
- **FR-007**: The browser tab title is `<view> · <site title>`.
- **FR-008**: Headings never skip a level. Settings section titles are h2.
  Markdown headings in widgets, the widget preview and the About changelog
  keep their tag for styling but are announced at a lower level through
  `aria-level`.
- **FR-009**: On the live dashboard, tiles are focused in the order they
  appear on screen for the active breakpoint (row, then column). Edit mode
  keeps data order, so moving a tile with the keyboard never moves the focused
  element.

### #157: Touch targets

- **FR-010**: On coarse pointers, buttons and text fields in the header,
  Settings, the login page, dialogs, sheets and alert dialogs are at least
  44 px tall, and buttons are at least 44 px wide. Menu and list options are
  44 px tall. Switches and checkboxes get a 44 px hit area without growing
  visually. Dialog and sheet close buttons, the logo link, the header Login
  link, the mobile-menu links, the skip link and breadcrumb links get larger
  hit areas. The theme picker wraps below its label on narrow screens instead
  of overflowing the card.
- **FR-011**: Fine-pointer (mouse) layouts are unchanged.

### #159: Theme default

- **FR-012**: New users start with the `system` theme. Existing users keep
  their saved choice. Before paint, a missing or unknown stored theme follows
  `prefers-color-scheme`.

## Out of scope

- Back closing overlays (#155), the About page restructure (#156), and visual
  polish (#160) are covered by the next PR.
- Dashboard grid sizing (#158).
- The edit-mode tile toolbar buttons (32–40 px on touch) need a design pass
  inside small tiles and are tracked in #161.
- The database default for `themeMode` stays `dark`, so no migration is
  needed. Only newly created users get `system`.

## Success criteria

- A new E2E spec (`settingsA11y.spec.ts`) checks every Settings leaf for one
  named h1, no heading skips, a named control for every input, and the tab
  title. It also checks the skip link and the dashboard h1.
- Unit tests cover `FieldRow` naming and markdown heading demotion. The
  existing theme tests are updated.
- A ui-craft re-sweep shows the audit findings cleared for these issues.
