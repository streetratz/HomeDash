# Implementation Plan: Settings Contrast and Navigation State

**Spec**: [spec.md](./spec.md)

## Approach

1. Replace `text-muted-foreground/70`, `/50` and `text-foreground/70` with
   opaque `text-muted-foreground`. Mark decorative empty-state icons
   `aria-hidden`.
2. Map `text-green-500` → `text-success-fg`, `text-red-500` →
   `text-danger-fg`, yellow warnings → `text-warning-fg` on
   `bg-warning/10`–`/15`; status dots → `bg-*-fg`; the Spotify connect button
   → `bg-success text-success-on`.
3. Darken the light-mode `--success-fg`, `--warning-fg`, `--danger-fg` and
   `--info-fg` so they reach 4.5:1 on a 15% tint of their own fill.
4. Add `navItemState.ts`, shared by `SettingsNav` and `SettingsSubNav`:
   semibold weight and a 2 px primary bar on the current item.
5. Drop the muted override on the selected screensaver source count.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No change to endpoints, auth or data handling. |
| LAN boundary | Unchanged. |
| Data | No schema change. Upgrade gate passed. |
| UI | Contrast and current-state fixes; reviewed with `design-taste` and `emil-design-eng`. |
| Testing | Token contrast on tinted panels (both themes); source guard for raw status colours and dimmed text in Settings; existing nav and E2E tests. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
