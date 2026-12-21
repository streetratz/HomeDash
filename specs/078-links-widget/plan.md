# Implementation Plan: One Links Widget

**Spec**: [spec.md](./spec.md)

## Approach

1. Backend validation: drop the two legacy types from `WIDGET_TYPES`; add
   `LEGACY_LINK_WIDGET_TYPES` accepted only by the import schema; extend
   `AppShortcutsConfigSchema` with `preset`, `subtitle` and `background`.
2. Migration `0036_links_widget` (custom Drizzle migration): copy
   `links_list_items` into `app_shortcuts`, delete the copied rows, rewrite the
   widget type and config, and add one shortcut per Single Link with a valid
   URL. Converted widgets get `public_visibility = 'visible'` because the old
   types were always public.
3. Import: `services/legacyLinkImport.ts` converts legacy widgets and v1
   placeholder links before `normaliseWidgetConfig` runs. `importDashboard` no
   longer writes `links_list_items`.
4. Remove the links CRUD routes and service functions, and the legacy types from
   `INTRINSIC_PUBLIC_WIDGET_TYPES` (backend and frontend).
5. Frontend: rename **App Shortcuts** to **Links**; add list and hero presets to
   `AppShortcutsWidget`; add an error state with Retry; extract `ShortcutIcon`
   and `linkBackgrounds`; add the style control and hero fields to the config
   form; delete the four legacy components.
6. Tests: backend migration and import conversion tests, removed-route and
   rejected-type assertions; frontend preset tests and smoke-table updates.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Removes four authenticated mutation routes. Hero backgrounds are allow-listed (preset key or hex colour) in validation, migration, import and rendering. Migrated URLs go through the same scheme checks as new shortcuts. |
| LAN boundary | No new endpoints. Public projection unchanged: `app_shortcuts` was already publicly configurable. |
| Data | One data migration, tested against seeded legacy rows. Link ids are preserved. `links_list_items` is emptied for link widgets but kept for one release. |
| UI | One widget instead of three; consistent focus rings and labelled icon buttons; new error state. |
| Testing | Backend migration, import and route tests; frontend preset and smoke tests. |
| Docs/SemVer | CHANGELOG `Changed` and `Removed` with an upgrade note; README widget table; Main Version patch bump. |

**Result**: PASS.
