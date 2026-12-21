# Phase 01 — Implementation (T001–T007)

**Status**: ✅

## Changes

- **Validation**: `links_list` and `single_link` removed from `WIDGET_TYPES`;
  accepted only by the import schema (`LEGACY_LINK_WIDGET_TYPES`).
  `AppShortcutsConfigSchema` gains `preset`, `subtitle` and an allow-listed
  `background`.
- **Migration `0036_links_widget`** (custom Drizzle migration): converts Links
  List items into shortcuts (ids kept), rewrites the widget type and config,
  converts Single Links into hero tiles, and promotes `hidden` visibility to
  `visible` because the old types were always public. Single Link URLs, labels,
  subtitles, icons and backgrounds follow the same rules as import and the
  config schema.
- **Import**: `legacyLinkImport.ts` converts legacy widgets and v1 placeholder
  links before config validation. The importing admin is recorded as the
  publisher of converted widgets.
- **Removed**: the four links CRUD routes and service functions, the legacy
  public-type entries (backend and frontend), and the Links List and Single
  Link components and config forms.
- **Frontend**: App Shortcuts is now **Links** with grid, list and hero
  presets, a shared `ShortcutIcon`, an error state with Retry, labelled icon
  buttons and focus rings in the config form.
- **Docs**: CHANGELOG `Changed` (with upgrade note) and `Removed`; README widget
  table; Main Version 3.2.28.

## Tests

| Suite | Result | Log |
| --- | --- | --- |
| Backend (`pnpm --filter backend test`) | 86 files, 918 tests passed | [01-tests-backend.log](./01-tests-backend.log) |
| Frontend unit (`pnpm --filter frontend test:unit`) | 58 files, 336 tests passed | [01-tests-frontend.log](./01-tests-frontend.log) |
| E2E `iconPicker.spec.ts` (legacy v1 import → Links render) | 2 passed, 1 skipped (pre-existing) | — |
| Typecheck and lint | Passed, zero warnings | [01-typecheck-lint.log](./01-typecheck-lint.log) |

New coverage: `linksWidgetMigration.test.ts` (migration 0036 on seeded legacy
rows, including unsafe URLs, malformed backgrounds and long labels), legacy
import cases in `dashboardImport.test.ts`, rejected legacy types in
`dashboards.test.ts`, removed routes in `route-authz-inventory.test.ts`, and
`AppShortcutsWidget.test.tsx` for the presets.
