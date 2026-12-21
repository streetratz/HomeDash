# Phase 01 — Implementation (T001–T007)

**Status**: ✅ Complete

| Task | Result |
| --- | --- |
| T001 | `exportDashboard` writes version 3 with `shortcutGroups`, `shortcuts` (with `groupIndex`), `connections` per widget and `layouts` per placeholder. |
| T002 | Import schema accepts version 3, the new sections and the four placeholder styling fields. A `groupIndex` that doesn't match a group is rejected. |
| T003 | `importDashboard` recreates groups, maps shortcuts to the new group IDs, inserts breakpoint layouts, and links only connections that exist on this instance (de-duplicated). Icon asset IDs are kept only if the asset exists. |
| T004 | `ShortcutUrlSchema` rejects `javascript:`, `data:` and `vbscript:` after removing characters browsers ignore in a scheme. Used for create, update and import. |
| T005 | The import dialog accepts version 3. |
| T006 | New tests: v3 round-trip, v2 compatibility, a valid non-web shortcut, four script URL variants, a bad `groupIndex`, and shortcut URL unit tests. |
| T007 | CHANGELOG `Security` and `Fixed` entries; Main Version 3.2.23. |

## Found during the work

Import used to strip `borderSize`, `showTitle`, `titleStyle` and `childLayout`
silently, because the Zod schema didn't list them and Zod drops unknown keys.
That is fixed as part of FR-003.

## Validation

| Check | Result | Log |
| --- | --- | --- |
| Targeted tests | 48 passed. With `src/` reverted, 10 fail. | `01-tests.log` |
| Full backend | 891 passed | `01-tests.log` |
| Frontend unit | 224 passed | `01-tests.log` |
| Typecheck and lint | Clean | `01-typecheck-lint.log` |
