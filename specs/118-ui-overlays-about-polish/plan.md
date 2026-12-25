# Implementation Plan: Back-Closable Overlays, About Page and UI Polish

**Spec**: [spec.md](./spec.md)

## Approach

1. **`useOverlayParam(key)`** (`frontend/src/lib/useOverlayParam.ts`):
   - Reads the param.
   - `open(value)` pushes it with history state `{ overlay: key }`. If the
     overlay is already open, it replaces the entry instead.
   - `close()` calls `navigate(-1)` when the current entry was pushed for this
     key. Otherwise, for a deep link, it deletes the param with `replace`.
   - A ref ignores a second close before the URL updates.
2. **Dashboard**: `DashboardPage` takes the tile config target from `?tile=`.
   In edit mode the dialog opens only when the key is in the draft layout.
   `PlaceholderConfigDialog` drives the picker from `?picker=1`. Its
   auto-open for empty tiles becomes a pending flag plus an effect, because
   navigation can't happen during render.
3. **Settings**: `WidgetsTab` uses `?tile=`. `UsersTab` and `DashboardsTab` use
   `?dialog=` values.
4. **About**: `lib/changelogReleases.ts` splits the markdown into releases. The
   About query returns the latest 3 and renders them as `<details>`, using
   `demotedHeadings(2)`.
5. **Polish**:
   - `DashboardsTab` row actions go into a `DropdownMenu`.
   - Backup `<pre>` gets `whitespace-pre-wrap` and `overflow-wrap:anywhere`.
   - A `.scroll-cue-x` utility (scroll shadows) is added for the jobs table.
   - `WidgetsTab` uses `break-words`.
   - The mobile menu gets icons, and `ThemeToggle` gains `showLabel`.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Frontend-only. URL params select which already-authorized dialog is open. They grant no access: admin dialogs remain behind existing route and API authorization, and unknown values open nothing. |
| LAN boundary | Unchanged. |
| Data | No schema, API or migration change. The upgrade gate runs against a `main` database. |
| UI | Before and after ui-craft sweeps at 360, 390, 768 and 1440 with screenshot review. No horizontal overflow, no heading skips, About is no longer among the tallest pages. |
| Testing | Unit tests for the hook and the changelog parser. E2E: Back on dashboard and Settings overlays (desktop and mobile) and About; the existing import/export and navigation specs are updated. |
| Docs/SemVer | CHANGELOG `Fixed` and `Changed` entries. Main Version patch bump. The About content change is user-visible and listed under Changed. |

**Result**: PASS.
