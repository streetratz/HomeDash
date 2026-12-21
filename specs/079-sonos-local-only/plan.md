# Implementation Plan: Sonos Local Mode Only

**Spec**: [spec.md](./spec.md)

## Approach

1. Move the Sonos types that local mode uses out of the cloud service into a
   types-only module, then delete the cloud client.
2. Collapse `sonos-adapter.ts` to call local mode only; remove `SonosMode`.
3. Remove the cloud-only routes from `api/sonos.ts`, and Sonos from the OAuth
   provider union and configuration detection.
4. Migration `0037_sonos_local_only` (custom Drizzle migration) deletes the
   cloud settings, credentials and tokens, keeping `account_labels`.
5. Frontend: remove the mode switch, OAuth form, connected account and
   cloud-only labels; split `BrowsePanel` and `FullScreenSonos`.
6. Tests: migration test, removed-route 404s, route inventory, and updated
   frontend tests.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Removes an OAuth flow, its callback and five authenticated mutation routes, and deletes stored third-party client secrets and tokens on upgrade. Less attack surface; no new endpoints. |
| LAN boundary | Sonos traffic stays on the LAN. No calls to the Sonos cloud. |
| Data | One data migration, tested on seeded rows. Only cloud-mode data is removed; `account_labels` is kept. |
| UI | Fewer settings; no visual change to the widget or controller. |
| Testing | Migration, route and component tests; Sonos E2E specs. |
| Docs/SemVer | CHANGELOG `Removed` with an upgrade note; README and getting-started updated; Main Version patch bump. |

**Result**: PASS.
