# Implementation Plan: UI Accessibility and Navigation Semantics

**Spec**: [spec.md](./spec.md)

## Approach

1. **Labels (#153)**:
   - `FieldRow` generates an id with `useId`, accepts a render function
     `(id) => control`, and has a `group` mode (`role="group"` plus
     `aria-labelledby`).
   - Settings call sites pass the id to their control.
   - Bare `<Label>`s are linked in the Timezone, Screensaver, Cron schedule
     and iCal source forms.
   - Segmented pickers add `aria-pressed`.
2. **Input size (#153)**: in the shadcn `input` and `textarea` class strings,
   `md:text-sm` becomes `[@media(pointer:fine)]:md:text-sm`. Only the class
   strings change, not the variants.
3. **Touch (#157)**:
   - A scoped `.touch-comfort` rule in `index.css` applies on
     `(pointer: coarse)` only. It is added to the shell header, the Settings
     container and the dialog, sheet and alert-dialog content.
   - Close buttons, the logo and breadcrumbs get larger hit areas.
   - We avoid new Button variants, following the repo rule for `ui/`
     primitives.
4. **Semantics (#154)**:
   - `ShellLayout` gets a skip link, `<main id tabIndex=-1>`, and a
     `viewTitle` prop that sets the document title.
   - Settings, dashboard and login pages get named h1s, and Settings sections
     become h2.
   - `lib/markdownHeadings.tsx` provides `demotedHeadings(offset)` for
     react-markdown.
   - `DashboardGrid` renders live tiles sorted by `(y, x)` of the active
     layout.
5. **Theme (#159)**: new users get `themeMode: 'system'` in `auth.ts` and
   `admin-users.ts`. `theme-init.js` and `settings.ts` fall back to
   `system`.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No new endpoints or auth changes. New users get a different value in an existing, already validated preference field. Autofill of credentials is reduced in admin user forms. |
| LAN boundary | Unchanged. |
| Data | No schema change or migration. Existing users keep their stored theme. The upgrade gate is run against a `main` database. |
| UI | Accessibility-first. Coarse-pointer sizing is scoped, so desktop is unchanged. The ui-craft re-sweep is run before and after. |
| Testing | New E2E spec covering 17 views. New unit tests for FieldRow and markdown headings. Theme tests updated. Full suites run. |
| Docs/SemVer | CHANGELOG `Changed` and `Fixed` entries. Main Version patch bump. The new-user theme default is a behaviour change and is noted in the CHANGELOG. |

**Result**: PASS.
