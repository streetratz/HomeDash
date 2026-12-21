# Implementation Plan: System Theme Mode and Login Toggle

**Spec**: [spec.md](./spec.md)

## Approach

1. Backend: add `system` to `ThemeModeSchema`, the Drizzle type-only enum
   and the service types.
2. `settings.ts`: a module-level theme store (`useSyncExternalStore`):
   - `setThemeMode` applies, caches and broadcasts the preference;
   - `useTheme` returns `{ mode, resolved }`;
   - a `prefers-color-scheme` listener repaints while the mode is `system`;
   - `useChangeTheme` applies the change optimistically and saves it. Each
     change gets a sequence number, so only the latest failure reverts.
     `useInitTheme` ignores server values while a save is in flight.
3. Remove the theme state and props from `DashboardPage`, `SettingsPage`,
   `ShellLayout` and `GeneralTab`. `ThemeToggle` reads the store.
4. `ThemeModeControl`: native radio inputs styled as a segmented control.
5. `LoginPage`: add `ThemeToggle`. `theme-init.js` handles `system`.
   Sonner uses the resolved theme.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | The enum is validated server-side with zod (strict schema). The endpoint still requires authentication and CSRF. The login toggle is local-only. |
| LAN boundary | Unchanged. |
| Data | No SQL migration. Existing rows (`light`/`dark`) stay valid. Upgrade gate passed. |
| UI | New control and login toggle; reviewed with `design-taste` and `emil-design-eng`. |
| Testing | Backend positive and negative tests; unit tests for pre-paint, live OS changes and the save race; E2E for the login toggle and server-persisted System. |
| Docs/SemVer | README, CHANGELOG `Changed` (API accepts a new value; additive); Main Version patch bump. |

**Result**: PASS.
