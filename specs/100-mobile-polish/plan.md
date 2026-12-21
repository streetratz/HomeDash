# Implementation Plan: Mobile Polish (#58)

**Spec**: [spec.md](./spec.md)

## Approach

1. Mark the stacked phone container in `DashboardGrid` with
   `data-auto-height`; the Photo Frame root uses
   `[[data-auto-height]_&]:aspect-[4/3]` so only that layout gets an
   intrinsic height.
2. Replace the icon-only `SettingsNavTrigger` with a full-width button that
   shows the active group, section and icon (matching the integrations
   disclosure), placed below the page title. Accessible name
   "Settings section: …" includes the visible text.
3. Tests: a mobile E2E for the photo frame height (photo routes mocked) and a
   one-hamburger assertion in the mobile settings spec.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Presentation only; no API or auth change. Test mocks are confined to the browser. |
| LAN boundary | Unchanged. |
| Data | None. Upgrade gate run against a `main` database. |
| UI | Light and dark screenshots at 360, 390, 480, 820 and 1280 px; `design-taste` and `emil-design-eng` review recorded. |
| Testing | New mobile E2E; settings E2E updated; both confirmed to fail without the fix. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
