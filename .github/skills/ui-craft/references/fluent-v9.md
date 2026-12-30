# Adapter: Fluent UI React v9

Use with the `ui-stacks` skill (`stacks/fluent-v9`). That skill owns exact APIs and prop signatures;
**look props up live** (react.fluentui.dev / Storybook) instead of trusting
memory. This file maps audit findings to Fluent-native fixes and lists
Fluent-specific checks.

## Detect and pin

- `@fluentui/react-components` in `package.json`; read its installed version from
  `node_modules/@fluentui/react-components/package.json` and state it.
- Flag any `@fluentui/react` (v8) or `@fluentui/react-northstar` imports in the same
  surface — mixed systems are a consistency finding (Medium) and a fix-scope note.

## Static checks (grep)

- Raw colours / px values inside `makeStyles` instead of `tokens.*`
  (`colorNeutral*`, `colorBrand*`, `spacing*`, `fontSize*`, `borderRadius*`,
  `shadow*`): consistency + theming finding.
- Global CSS or `!important` overriding Fluent class names: fragile; prefer slots
  and `makeStyles` on the component.
- One `FluentProvider` at the root with the theme; nested providers only for
  deliberate sub-themes. Check dark (`webDarkTheme`/custom) and high-contrast
  support (`teamsHighContrastTheme` or forced-colors) if the app ships them.
- Brand themes built with `createLightTheme`/`createDarkTheme` from a brand ramp
  rather than hand-editing tokens.
- `outline: none` / custom focus styles that break Fluent's focus indicator
  (Fluent uses a focus-visible outline via `createFocusOutlineStyle`).
- Any `overflow` wrapper around a `TabList`, `Toolbar` or row of buttons. `Tab`,
  `Button` and other Fluent controls draw focus as a box-shadow or outline *outside*
  the element, so a scroller (`overflow-x: auto`) clips the ring. Give the wrapper
  room without moving the layout: `padding: 4px; margin: -4px;
  max-width: calc(100% + 8px)` (`focusClipped` in the sweep).

## Rendered checks that commonly fail in Fluent apps

- **iOS zoom**: Fluent's default (medium) `Input`, `Combobox`, `Dropdown`,
  `Textarea`, `SearchBox` text is 14 px (`fontSizeBase300`). On touch layouts set
  16 px for field text (e.g. `size="large"` where appropriate, or a coarse-pointer
  style on the input slot). High on phones.
- **Touch targets**: default `Button` medium and icon buttons are 32 px tall;
  `Checkbox`/`Radio`/`Switch` indicators are small. On touch layouts give
  ≥ 44 px hit areas (size large, padding on the root/label).
- **Tables**: `Table`/`DataGrid` are desktop-shaped. Check behaviour < 680 px:
  overflow, truncated cells without full value, column resizing on touch. Prefer
  one shared wrapper: `DataGrid` with `createTableColumn` column specs and a
  narrow-screen rendering (two-line rows via a `List`/custom renderer, or bounded
  horizontal scroll with a sticky identity column). Keyboard navigation via the
  table's composite navigation hook — verify arrow-key behaviour exists if cells
  are interactive.
- **Sticky columns with selection**: in selectable `Table`/`DataGrid`, the
  selection cell (`TableSelectionCell`, or a custom checkbox cell) renders first.
  Sticky rules must target the identity cell (by class or `scope="row"`), offset it
  by the selection cell's fixed width (a token or custom property), and pin the
  selection cell at `left: 0` too. Both sticky cells need an opaque background
  (`tokens.colorNeutralBackground1`, or the row's hover/selected surface) and a
  `z-index` above the scrolled cells, or content slides visibly underneath.
- **Navigation**: check whether `Nav`/`NavDrawer` (react-nav) or `TabList` is used;
  multiple stacked `TabList`s on phones is the P3 smell. On phones use `Drawer`
  (overlay) or list-first pages.
- **Overlays**: `Dialog` for short tasks; `OverlayDrawer` (position `bottom` for
  sheets, `end` for side panels) vs `InlineDrawer` for docked panels (P6). Ensure
  only one bottom surface at a time (P5). `DialogTitle` always present.
- **Toolbar & search**: `Toolbar` with `ToolbarButton`/`ToolbarGroup`; `SearchBox`
  for search; on phones apply P1 (icon → expanded field). Overflow via the
  `Overflow`/`useOverflowMenu` utilities rather than wrapping.
- **Filters**: `TagGroup` with dismissible `Tag`/`InteractionTag` for active
  filters on desktop; P2 summary on phones.
- **States**: `Skeleton` for loading content at final height, `Spinner` only
  inside controls or buttons, `MessageBar` for errors with an action, `Field` (`validationState`,
  `validationMessage`) for form errors — check that messages are linked and not
  colour-only.
- **Live regions**: Fluent's `Toast` (with `Toaster`) announces; ad-hoc status text
  needs `aria-live` — or the `useAnnounce` utility if available in the installed
  version (verify live).
- **Density**: Fluent's compact defaults suit desktop admin UIs; on mobile ensure
  spacing scales up (`spacingVerticalL`/`XL`) rather than shrinking text.
- **Theming**: themes are token sets passed to `FluentProvider`. Theme families
  (see `theming.md`) map cleanly: brand ramp + neutral overrides + typography
  tokens (`fontFamilyBase`) + radius/shadow tokens; component variants via
  `makeStyles` keyed on a theme flag or custom tokens.

## Corp app notes

- Respect the product's design system/brand guidelines and any accessibility
  compliance gate the org runs (e.g. Accessibility Insights FastPass) — the sweep's
  checks complement, not replace, those tools.
- Never screenshot customer/tenant data; use mocks, test tenants or Storybook.
