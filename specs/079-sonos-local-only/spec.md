# Feature Specification: Sonos Local Mode Only

**Feature Branch**: `079-sonos-local-only`
**Status**: Complete
**Issue**: #71 (part of epic #69)

## Problem

Sonos has two complete backends: the Sonos Cloud Control API (OAuth) and local
UPnP control on the LAN. Every call goes through an adapter that picks one
based on a `sonos_mode` setting. Local mode is the default, is what HomeDash
uses on a LAN, and supports more (queue, library, radio, grouping). Cloud mode
needs a Sonos developer app, OAuth credentials and an internet round trip, and
it doubles the code to test and secure. `BrowsePanel.tsx` and
`FullScreenSonos.tsx` are also each over 1,100 lines.

## User Story

As an admin, I add a Sonos widget and it controls my speakers on the LAN, with
no Sonos account, developer app or mode switch to set up.

### Acceptance Scenarios

1. **Given** an install in local mode, **when** HomeDash upgrades, **then**
   Sonos keeps working exactly as before.
2. **Given** an install that was switched to cloud mode, **when** HomeDash
   upgrades, **then** Sonos uses local mode, and the stored Sonos OAuth client
   credentials, mode setting and Sonos account tokens are deleted.
3. **Given** custom Sonos service labels (`account_labels`), **when** HomeDash
   upgrades, **then** they are kept.
4. **Given** Settings → Integrations, **then** there is no Sonos mode switch,
   OAuth credential form or Sonos "Connect" account.
5. **Given** a client calling a removed cloud endpoint, **then** it gets 404.
6. **Given** the Browse panel and full-screen controller, **then** they look and
   behave as before.

## Requirements

- **FR-001**: Remove the Sonos Cloud Control API client and the mode adapter
  branching; all Sonos calls use local UPnP.
- **FR-002**: Remove the cloud-only routes: Sonos OAuth login, callback and
  disconnect, the mode get/set routes, and the OAuth client credential config
  routes.
- **FR-003**: Migration `0037_sonos_local_only` deletes the `sonos_mode`
  setting, the Sonos OAuth client credentials and `oauth_accounts` rows for
  Sonos. It keeps local-mode data such as `account_labels`.
- **FR-004**: Remove Sonos from the OAuth provider list and the cloud branch of
  the public widget projection.
- **FR-005**: Remove the mode switch, OAuth form, Sonos connected account and
  cloud-only messages from the frontend.
- **FR-006**: Split `BrowsePanel.tsx` and `FullScreenSonos.tsx` into smaller
  components with no visual or behaviour change.

## Out of Scope

- New Sonos features or visual changes.
- Remaining widget state work for Sonos tracked in #100.

## Success Criteria

- No code path reaches the Sonos cloud API.
- No Sonos component file is over about 400 lines.
- All backend, frontend and E2E tests pass; the upgrade gate passes.
