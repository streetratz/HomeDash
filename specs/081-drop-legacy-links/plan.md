# Implementation Plan: Drop the Legacy Links Table

**Spec**: [spec.md](./spec.md)

## Approach

1. Remove `linksListItems` from the Drizzle schema and generate migration
   `0038_drop_links_list_items` (`DROP TABLE`).
2. Remove the reads in `dashboardService` (view, export, duplicate) and
   `publicVisibility`; drop `WidgetView.links` and `LinkView`.
3. Backup: drop the table from export and insert order. Restore takes an
   optional `linksListItems`, and `upgradeLegacyBackupLinks` (in
   `legacyLinkImport.ts`, sharing the import conversion) turns legacy widgets
   into Links widgets and `appShortcuts` rows, reusing ids like 0036.
4. Frontend: drop `links` from `WidgetView`, edit-mode drafts and fixtures.
5. Tests: migration tests assert the table is gone; a restore test covers a
   legacy backup; backup key list updated.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Removes dead read paths. No new endpoints. Restore input is still schema-validated; converted rows follow the same rules as import. |
| LAN boundary | Unchanged. |
| Data | One `DROP TABLE` migration for a table nothing writes to. Old backups and exports still restore and import. Upgrade gate plus seeded migration tests. |
| UI | No visual change. |
| Testing | Migration, restore, export and import integration tests; frontend unit and E2E. |
| Docs/SemVer | CHANGELOG `Removed` with an upgrade note; Main Version patch bump. |

**Result**: PASS.
