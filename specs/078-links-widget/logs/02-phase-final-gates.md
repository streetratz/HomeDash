# Phase 02 — Final Gates (T008)

**Status**: ✅

| Gate | Result |
| --- | --- |
| Code review | No significant issues. One noted risk (converted widgets had no recorded publisher) addressed: import now records the importing admin. The public `app_shortcuts` projection does not depend on the publisher, so migrated rows render publicly. |
| UI review | See below. |
| Upgrade gate | Passed: migrations 36 → 37; 32 tables preserved; 0 FK violations ([02-upgrade-gate.log](./02-upgrade-gate.log)). |
| Seeded upgrade | A `main` image seeded with two Links Lists and two Single Links, upgraded to the candidate: ids, order, icons, hero background and visibility converted as specified; `links_list_items` emptied; 0 FK violations ([02-seeded-upgrade.log](./02-seeded-upgrade.log)). |
| Lint | `pnpm lint` passed with zero warnings. |
| CI fix-up | First PR run failed `git diff --check` (blank lines at EOF) and E2E `importExport.spec.ts`, which still expected legacy `links` in the export. The import dialog preview also counted only legacy links, so it showed "0 links" for Links widgets. Fixed: the preview now counts widget `shortcuts`, and the spec asserts the converted Links widget. `importExport.spec.ts` 3 passed; frontend unit 336 passed; typecheck and lint clean. |

## UI review (design-taste, emil-design-eng)

| Before | After | Why |
| --- | --- | --- |
| Three link widgets in the picker (Links List, Single Link, App Shortcuts) | One **Links** widget with a Grid / List / Hero style control | One choice, three looks; less to learn and maintain |
| Three icon renderers with different fallbacks | One `ShortcutIcon` (CDN, Lucide, remote URL, globe) | Same icon looks the same in every style |
| A failed fetch showed "No shortcuts yet" | Alert with "Couldn't load links" and Retry | Errors are not disguised as empty data |
| List rows ~28px tall | `min-h-11` (44px) rows | Touch target size |
| Hover-only external-link hint | Also shown on `focus-visible` | Keyboard users get the same cue |
| Unlabelled icon buttons (edit, delete, save, add, gradient swatches) | `aria-label` on each, `aria-pressed` on segmented controls | Screen readers announce purpose and state |
| No focus ring on grid tiles and segmented buttons | `focus-visible:ring-2 ring-ring` | Visible keyboard focus |
| Hero options shown for any tile | Subtitle and background appear only for Hero; grid options only for Grid | Settings match what is on screen |

Motion: unchanged. The hero keeps its 150ms `ease-out` press scale (0.98) and hover brightness; no new animation.
