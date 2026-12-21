# Implementation Plan: Dashboard Export/Import Completeness

**Spec**: [spec.md](./spec.md)

## Approach

1. **Export (v3)**: `exportDashboard` also reads shortcut groups, shortcuts,
   widget connections and breakpoint layouts, grouped by widget or placeholder.
   Shortcuts carry `groupIndex`, the position in the widget's `shortcutGroups`
   array, so no database IDs leak into the file except connection and asset
   IDs, which only mean something on the source instance.
2. **Import**: `DashboardImportSchema` accepts version 3 and the new optional
   sections, plus the four placeholder styling fields it used to strip.
   `importDashboard` recreates groups first, then maps each shortcut's
   `groupIndex` to the new group ID. Connections are inserted only if the
   connection exists here, de-duplicated by type and ID. Icon asset IDs are kept
   only if the asset exists.
3. **Shortcut URLs**: one `ShortcutUrlSchema` rejects `javascript:`, `data:` and
   `vbscript:` after removing characters browsers ignore in a scheme. It is
   used for create, update and import.
4. **Frontend**: the import dialog's version check accepts 3.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Import stays admin + CSRF only, validated by Zod. Script URL schemes are now rejected on every write path. Connection and asset IDs from a file are checked against this instance before use. |
| LAN boundary | No new endpoints or outbound calls. |
| Data | No schema change or migration. Older export files still import. |
| UI | Version check only; no visual change. |
| Testing | Round-trip, backward compatibility and negative tests; 10 of them fail without the change. |
| Docs/SemVer | Additive format change; Main Version patch bump. |

**Result**: PASS.

## Threat model note

Import is reachable only by an authenticated admin with a CSRF token. A crafted
file could previously store a `javascript:` shortcut through the create API as
well; that path and import now reject it. A file can only link widgets to
connections the admin has already configured on this instance.
