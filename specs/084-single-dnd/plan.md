# Implementation Plan: One Reordering Approach for Lists

**Spec**: [spec.md](./spec.md)

## Approach

1. Replace `DragDropContext` / `Droppable` / `Draggable` in
   `WidgetListEditor` with a `<ul>` of `<li>` rows and ChevronUp / ChevronDown
   buttons labelled "Move {name} up/down".
2. After a move, announce "{name} moved to position N of M" and restore focus
   to the moved row's button (or the opposite one at either end).
3. `pnpm --filter frontend remove @hello-pangea/dnd`.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No API or auth change; one dependency fewer. |
| LAN boundary | Unchanged. |
| Data | None. Reorder still calls `onReorder` with the same ordered ids. |
| UI | Drag handle replaced by Move up/down buttons, matching settings lists. |
| Testing | New `WidgetListEditor` unit tests (reorder, announce, focus, single item); full E2E. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
