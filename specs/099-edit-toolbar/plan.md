# Implementation Plan: Tablet Edit Toolbar (#87)

**Spec**: [spec.md](./spec.md)

## Approach

1. `ShellLayout`: wrap the secondary edit actions in an `xl:flex` group and
   add a `DropdownMenu` ("More edit actions", `xl:hidden`) with the same
   actions. Let the title link shrink (`min-w-0`), keep the action group from
   shrinking, and stop the badge wrapping.
2. E2E check at 820 px: Cancel and Save inside the viewport, no header
   overflow, actions reachable from the menu.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Presentation only; no API or auth change. |
| LAN boundary | Unchanged. |
| Data | None. Upgrade gate run against a `main` database. |
| UI | Light and dark screenshots at 820, 1024 and 1280 px plus the open menu; `design-taste` and `emil-design-eng` review recorded. |
| Testing | New E2E spec, confirmed to fail without the fix. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
