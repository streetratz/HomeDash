# Implementation Plan: Move and Resize Tiles Without Dragging (#61)

**Spec**: [spec.md](./spec.md)

## Approach

1. `lib/layoutCommands.ts`: a pure `applyLayoutCommand(layout, key, command,
   cols)` that returns the new rect or a reason it was refused (edge, minimum
   size, collision), plus `describeRect` for announcements.
2. `components/ArrangeMenu.tsx`: a Radix popover on each tile's edit bar.
   It has a 3×3 arrow pad and four size buttons, 44 px targets, arrow and
   Shift+arrow shortcuts, and a polite `role="status"` line. The popover
   follows the tile while it moves (`updatePositionStrategy="always"`).
3. `DashboardGrid`: `handleLayoutCommand` applies commands to the desktop
   (`lg`) layout through the existing `onPositionChange`, so the drag-and-drop
   save path is reused unchanged.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Frontend only; layout saves use the existing authenticated endpoint. |
| LAN boundary | Unchanged. |
| Data | None. Upgrade gate run against a `main` database. |
| UI | New edit-bar button and popover using existing tokens; reviewed in light and dark. |
| Testing | Unit tests for the command rules; chromium E2E covering the keyboard flow, refusals, focus return and the saved layout. |
| Docs/SemVer | README, CHANGELOG `Added`; Main Version patch bump. |

**Result**: PASS.
