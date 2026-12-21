# Implementation Plan: Stop Bundling the Entire Lucide Icon Set

**Spec**: [spec.md](./spec.md)

## Approach

1. `lib/iconKeys.ts`: `cdnIconUrl`, `isCdnIcon`, `parseCdnIcon`,
   `isLucideIconKey`. Update `ShortcutIcon`, `PiholeWidget` and the picker.
2. `lib/lucideAll.ts` re-exports `icons`; `lib/lucideIcons.ts` loads it with a
   single cached `import()` and exposes `useLucideIcons` / `useLucideIcon`.
   A failure is reported once per mount (no retry loop), and a later mount
   retries.
3. `ShortcutIcon` reserves the icon box while loading. The config form's icon
   button reuses `ShortcutIcon` instead of duplicating the logic.
4. `IconPicker` loads the set when it opens and shows loading and error
   states on the Generic tab.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No API or auth change. Own-property lookup avoids prototype keys. |
| LAN boundary | Unchanged; the chunk is served by HomeDash itself. |
| Data | None. Stored icon keys are unchanged. |
| UI | Same icons. Brief same-size placeholder on first load; picker loading and error states. |
| Testing | Unit test for lazy render and fallback; icon picker E2E; full suites. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
