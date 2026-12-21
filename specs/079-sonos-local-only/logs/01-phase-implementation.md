# Phase 01 — Implementation (T001–T007)

**Status**: ✅

## Changes

- **Backend**
  - Deleted the Sonos Cloud Control API client (`sonos-service.ts`). The types
    local mode uses moved to `sonos-types.ts`.
  - `sonos-adapter.ts` now calls local UPnP only; `SonosMode`, the mode setting
    and the unused `userId` parameters are gone.
  - Removed routes: `GET` / `PUT /api/sonos/config` (it held only the OAuth
    client ID, secret and redirect URI), `GET /api/sonos/login`,
    `GET /api/sonos/callback`, `POST /api/sonos/disconnect`, and
    `GET` / `PUT /api/sonos/mode`. `GET /api/sonos/status` reports local
    status with no `mode` field.
  - Removed Sonos from the OAuth provider union and configuration detection,
    the cloud branch of the public widget projection, and the `cloud-favorite`
    discovery source.
  - Migration `0037_sonos_local_only` deletes `integration_configs` rows for
    `sonos_mode`, Sonos `clientId` / `clientSecret` / `redirectUri`, and
    `oauth_accounts` rows for Sonos. `account_labels` is kept. Removing `sonos`
    from the TypeScript text enum produces no schema SQL.
  - Backup restore drops the same rows from older backups, so a restore cannot
    bring cloud settings back.
- **Frontend**
  - Removed the mode switch, OAuth credential form and Sonos connected account
    from Settings, the mode, config and disconnect hooks, and cloud-only
    messages and placeholder screens.
  - Split `BrowsePanel.tsx` (1242 → 207 lines) into `browseServices.ts`,
    `browseShared.tsx`, `SpotifyBrowseTabs.tsx`, `LibraryTab.tsx`,
    `LibraryItemsView.tsx` and `SonosFavoritesTabs.tsx`.
  - Split `FullScreenSonos.tsx` (1132 → 97 lines) into `useFullScreenSonos.ts`,
    `RoomCard.tsx`, `MobileNowPlaying.tsx`, `DesktopNowPlaying.tsx`,
    `SonosRightPanel.tsx` and `FavoritesGrid.tsx`. No Sonos component file is
    over 330 lines.
- **Docs**: CHANGELOG `Removed` with upgrade note; README Sonos section and
  auth row; getting-started and operations credential lists; Main Version
  3.2.29.

## Tests

| Suite | Result | Log |
| --- | --- | --- |
| Backend (`pnpm --filter backend test`) | 87 files, 924 tests passed | [01-tests-backend.log](./01-tests-backend.log) |
| Frontend unit (`pnpm --filter frontend test:unit`) | 58 files, 334 tests passed | [01-tests-frontend.log](./01-tests-frontend.log) |
| E2E (`pnpm --filter frontend test:e2e`) | 44 passed, 1 skipped (pre-existing) | — |
| Typecheck and lint | Passed, zero warnings | [01-typecheck-lint.log](./01-typecheck-lint.log) |

New coverage: `sonosLocalOnlyMigration.test.ts` (0037 deletes cloud rows and
keeps `account_labels` and other providers' rows), 404s for the seven removed
routes in `widgetDataPermissions.test.ts`, the route inventory, and a restore
test that drops cloud rows from an older backup (fails without the fix).
Frontend unit tests dropped from 336 to 334 because two cloud-mode tests were
removed.
