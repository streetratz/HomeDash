# Changelog

## 1.4.4

- Points to the new `ui-stacks` skill for exact, version-correct APIs (Fluent UI v9,
  Tailwind/Radix/shadcn, Astro, MUI), replacing the retired `fluentui-v9` skill.

## 1.4.3

- Sample phone numbers use the reserved fictional range (`0491 570 006`) instead of a
  number that could be assigned to someone.

## 1.4.2

- Keyboard pass reports `focusClipped`: a focus ring (outline, or box-shadow with a
  spread, on the element or an absolutely positioned pseudo-element) cut off by an
  ancestor whose overflow isn't `visible`, with the pixels lost on each side.
  Only ancestors in the containing-block chain count, so fixed and absolutely
  positioned elements, and `inline` or `display: contents` wrappers, aren't
  misreported. Summary gets a "Focus ring clipped" section.
- Checklist, Fluent v9 notes (padding plus negative-margin fix) and a pitfall.
- Fixture test: `scripts/test/focus-clipped.test.mjs`.

## 1.4.1

- P15 (visitor-first landing page) is opt-in: ask the user which pages it applies to
  before applying or auditing against it.

## 1.4.0

- New `references/components.md`: charts, timelines, progress and streaks, chat,
  voice and media, maps, and form controls.
- Six motion patterns: button carries its outcome, header condenses on scroll,
  indicator glides between tabs, directional page slide, drawn underline, gallery
  stretch. The UX-law motion table points at them.
- Pattern P15: visitor-first landing page.
- Sweep checks: `chartNoAlt` (charts with no name or text alternative) and
  `navIconMix` (icons on only some nav links).
- Pitfall: agents don't add transitions unless asked; in Build, check `motion.md` §2.

## 1.3.0

- Loading pass in the sweep: API requests are held for `latencyMs` (default 1500) and
  each route is measured mid-load and settled. New detectors: `spinnerInContent`,
  `skeletonMismatch`, `flash`, `stillLoading`, `loadShift` (`loading.json`).
- The probe's layout-shift check runs with the same latency.
- Checklist and UX-law rules for loading states now point at these detectors.
- Pitfall: mock data loads instantly, so always run one sweep with latency.

## 1.2.2

- `static-scan.sh`: POSIX `[[:space:]]` classes so counts are right without ripgrep,
  and the optional token-file glob is excluded from raw-colour counts.

## 1.2.1

- Skeletons for content regions, spinners only inside controls, and a show delay
  plus minimum display time so loading indicators don't flash.

## 1.2.0

- Nav heading alignment, slide-over detail (P14), Postel's law, serial position,
  isolation effect, sortable headers, inline edit, kanban keyboard alternative and
  four motion patterns. Sweep checks: `navMisaligned`, `sortNoState`, `strictFormat`.

## 1.1.0

- Sticky identity column for wide tables on phones, with the `stickyColumns` probe.

## 1.0.0

- First release, combining the earlier UI review, taste and motion skills.
