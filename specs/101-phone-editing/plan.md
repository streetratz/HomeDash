# Implementation Plan: Phone-Friendly Editing (#57)

**Spec**: [spec.md](./spec.md)

## Approach

1. The phone order is the saved `xxs` (one-column) breakpoint layout, which
   the API and database already store. `gridFit.phoneOrder` uses it when it is
   complete and valid, otherwise the lg reading order; the stacked phone view
   renders in that order.
2. `PhoneEditList` replaces the canvas when editing at ≤ 480 px. Moves call
   `useEditMode.setPhoneOrder`, which rewrites `xxs` for every draft as a
   one-column stack (`stackPhoneLayout`), leaving lg and other breakpoints
   alone. `addPlaceholder` appends an `xxs` entry when a phone order exists so
   it stays complete.
3. Tests: unit tests for the order helpers; a mobile E2E that reorders, saves
   and checks the phone view plus unchanged lg positions via the API.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Frontend only. Uses the existing admin-only, CSRF-protected layout save; no new endpoint or input. |
| LAN boundary | Unchanged. |
| Data | No schema change; `xxs` rows already supported. Upgrade gate run against a `main` database. |
| UI | Light and dark screenshots at 360 and 390 px; `design-taste` and `emil-design-eng` review recorded. |
| Testing | Unit tests for the helpers; new mobile E2E confirmed to fail without the change. |
| Docs/SemVer | README edit note; CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
