# Phase 01 — Implementation (T001–T006)

**Status**: ✅

- Schema: `linksListItems` removed; migration `0038_drop_links_list_items`
  generated with drizzle-kit.
- Reads removed from dashboard view, export, duplicate, public projection and
  backup export; `WidgetView.links` / `LinkView` removed in the backend and
  frontend.
- Restore: optional legacy `linksListItems`; `upgradeLegacyBackupLinks`
  converts `links_list` / `single_link` rows into Links widgets and shortcuts
  with the same ids as migration 0036.
- Tests: migration integrity, links migration and collection migration now
  expect the table to be gone; new `legacyBackupLinks.test.ts`; backup key
  list and frontend fixtures updated.

## Results

| Suite | Result | Log |
| --- | --- | --- |
| Backend | 88 files, 924 passed | [01-tests-backend.log](./01-tests-backend.log) |
| Frontend unit | 334 passed | [01-tests-frontend.log](./01-tests-frontend.log) |
| E2E | 44 passed, 1 skipped | [01-tests-e2e.log](./01-tests-e2e.log) |
| Typecheck + lint | Clean | [01-typecheck-lint.log](./01-typecheck-lint.log) |

The first backend run failed one case: `collectionMigration.test.ts`
compared every original table after upgrading, including the table 0038
intentionally drops. The test now excludes it and asserts it is gone.
