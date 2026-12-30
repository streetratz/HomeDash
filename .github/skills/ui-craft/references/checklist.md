# UI quality checklist (measurable)

Priority order: a failure in a higher section outranks any lower one. **[auto]** =
measured by `scripts/sweep.mjs` / `probe.mjs`; **[look]** = needs screenshots;
**[code]** = needs source reading. UX-law items link to `ux-laws.md`, which gives
the rule, the reason and the fix.

## 1. Accessibility (usually High)

- [auto] Text contrast ≥ 4.5:1 (≥ 3:1 for ≥ 24 px, or ≥ 18.66 px bold) in every theme/mode.
- [look] Non-text contrast ≥ 3:1 for meaningful icons, control borders, focus rings, chart marks; text over images checked by eye.
- [auto] Every interactive element has an accessible name; icon-only buttons labelled; decorative icons hidden.
- [auto] One `h1` per view; headings do not skip levels.
- [auto] Images have `alt` (meaningful or empty for decoration).
- [code] State never conveyed by colour alone (selected, error, status).
- [code] Status changes (counts, progress, errors, position "3 of 40") use a polite live region.
- [code] Route/view change moves focus to the new heading or announces it.
- [code] Drag/gesture actions have a button/keyboard alternative.
- [code] Login fields allow paste and password managers (`autocomplete`).
- [look] Works with 200 % zoom/text-only zoom without loss; no zoom disabled in the viewport meta.
- [auto] Charts, plots and data graphics have an accessible name and a text alternative (summary, data table or `<title>`/`aria-label`); decorative graphics are `aria-hidden` (`chartNoAlt`, `components.md` §1).

## 2. Keyboard and focus (usually High)

- [auto] Every Tab stop shows a visible focus indicator (outline or ring, not only a colour shift of a container).
- [auto] A focus ring is visible in full, not just present. Scrollers and other overflow containers must leave room for the rings of the items inside them (`focusClipped`).
- [auto] Focused element never hidden under sticky/fixed bars (`scroll-margin`/`scroll-padding`).
- [auto] No focus traps outside modal overlays; verify suspected traps manually.
- [code] Esc closes overlays; focus returns to the trigger; modals trap focus.
- [code] Tab order matches visual order; roving tabindex in composite widgets (tabs, grids, toolbars); arrow keys in tabs either follow or require Enter consistently.
- [code] Skip link to main content.

## 3. Touch and interaction feedback (High/Medium)

- [auto] Targets ≥ 24×24 px everywhere; ≥ 44×44 px on touch layouts (hit area may extend via padding/pseudo-element). Spacing between adjacent targets.
- [auto] Inputs/selects/textareas ≥ 16 px font on touch layouts (else iOS zooms on focus).
- [code] No action reachable only by hover; touch has an equivalent (long-press is not discoverable alone).
- [code] Pressed, pending, success and error states for async actions; double-submit impossible.
- [code] Destructive actions confirm or offer undo.
- [auto] Destructive actions physically separated from confirm actions (`destructiveNearPrimary`).
- [auto] Disabled controls look disabled by more than opacity and say why (`disabledNoReason`); prefer `aria-disabled` + hint.
- [auto] Selected/current state exposed (`aria-selected`, `aria-current`) and visible without colour (`noSelectedState`).
- [look] Immediate feedback (≤ ~100 ms) and a result or pending state within 400 ms (Doherty threshold).

## 4. Layout and responsiveness (High)

- [auto] No horizontal page scroll at 360–1920 px. Record the offending element.
- [auto] **Space budget**: on phones, first content within ~15 % of viewport height (≤ ~110 px at 740 tall); total chrome (top + bottom bars, filters) ≤ 25 % of first screen; with filters/selection active ≤ 30 %.
- [look] Sticky/fixed UI never covers content, other overlays or each other; overlays stack into one surface on small screens (e.g. selection actions inside a bottom sheet, not two bars).
- [look] Panels sit on a deliberate edge; no floating gaps from max-width containers; scrubbers/FABs avoid panels.
- [look] Tablet (768–1024) designed, not an accident between phone and desktop.
- [auto] Horizontal strips show a peek of the next item or an edge fade (`noPeek`).
- [auto] Modal overlays sit on a scrim that pushes the page back (`modalNoScrim`).
- [look] Related items visibly connected (stepper track, shared surface); important notices don't look like ads.
- [code] One breakpoint scale (typically 3–4 named values) from tokens; no scattered one-off widths.
- [code] Long names/paths/IDs wrap (`overflow-wrap:anywhere`) or truncate with the full value available (title, tooltip or detail).
- [code] `min-height: 100dvh` not `100vh`; safe-area insets for fixed bars.
- [auto] Page height sane for realistic data on phones (a 25-row editor should not be 7 000 px).

## 5. Navigation and information architecture (High for reach)

- [code] Every view and overlay worth returning to has a URL; Back closes overlays; reload restores; old URLs redirect after restructures.
- [look] Current location visible; ≤ 1 tab row visible on phones; ≤ 2 levels of hierarchy per screen.
- [auto] Nav group headings start on the item icons' left edge (0 px offset), not at the edge of the hover/selected fill; the fill extends past the icon with padding or a negative inset rather than pushing content in (`navMisaligned`).
- [auto] Within one nav, either every link has an icon or none does (`navIconMix`); groups have a short heading.
- [look] Most important items at the ends of a tab bar or nav list; least used in the middle or under More (serial position).
- [look] Where a command palette exists, its shortcut (⌘K / Ctrl+K) is shown where it's offered (search field, menu, tooltip).
- [look] List → detail: a slide-over with previous/next for working through items, a full page for destinations (`patterns.md` P14).
- [look] Settings-like areas: list-first on phones (section list → page with back), side list on desktop.
- [look] One primary action per view, in a consistent place ([auto] `stability` probe with a `primary` landmark).
- [auto] Back from an opened item restores the list scroll position (`scrollRestore` probe).
- [auto] About 7 or fewer options per flat choice; more get grouping, a default or search (`manyChoices`).
- [look] Multi-step flows show "Step n of N" and connected steps.
- [look] No duplicate headers (page title + embedded app title + section title stacked).

## 6. Consistency and stability (Medium)

- [auto] Sibling pages/tabs keep headings, tab rows, content column and primary action at identical positions (0 px drift).
- [auto] CLS < 0.05 per route; reserved space for async content, images (`width/height` or `aspect-ratio`) and fonts (`size-adjust`/fallback metrics).
- [look] One page-header pattern: title, one-line description, optional help disclosure, primary action.
- [look] One radius scale, one elevation language, one icon set and stroke, one button height per density.

## 7. Tables and lists (Medium)

- [look] One list/table component across the app: declared column widths, row height, alignment (numbers right, tabular figures), divider, actions trailing.
- [look] Phone mode defined: compact two-line rows (primary, secondary, trailing status/action) rather than label:value cards; or horizontal scroll inside a bounded region with a sticky identity column for genuinely tabular data.
- [probe:`stickyColumns`] When a table scrolls sideways, the column that identifies the row (name, title, ID) stays visible. If a selection or control column (checkbox, row actions, drag handle, expand) comes before it, pin both: the control column at `left: 0` and the identity column at `left:` the control column's width. Give the control column a fixed width from a token or custom property (for example `--table-select-col`) so the offset can't drift; never a guessed pixel offset. Pin by a semantic hook (a row header `th[scope="row"]` or a named class such as `.cell-identity`), never by position (`:first-child`).
- [auto] Sortable column headers show the current sort direction with an icon and expose it with `aria-sort` (`sortNoState`); the whole header is the button.
- [look] Drag to reorder or move (kanban, sortable lists) has a keyboard and touch alternative: move buttons, a menu, or a "Move to…" action.
- [look] Pager only when > 1 page, always below the list, one style; page size and total stated.
- [look] Empty (message + next action), loading (skeleton rows at final height), error (message + retry) states for every list.
- [code] Long lists virtualised or paginated; sorting/filtering state in the URL where users return to it.

## 8. Search and filters (Medium/High on mobile)

- [look] Search field full width when active on phones, with full placeholder and cancel; not a squeezed box beside four icon buttons.
- [look] Active filters summarised in one line (values or count) with Clear; individual removal available in the filter panel; no horizontally scrolling chip rows without overflow cue on phones.
- [look] Filter panel as a sheet/drawer on phones, popover/side panel on desktop; Apply semantics consistent (live vs explicit).
- [code] Debounced search; filter state in the URL; result count announced.

## 9. Forms (Medium)

- [look] Visible labels; placeholders only as hints; helper text for formats.
- [auto] Labels above inputs on phones (`labelBeside`).
- [auto] Errors next to the field, say how to fix, linked via `aria-describedby` (`vagueErrors`); input kept on failure; summary at top only for long forms.
- [auto] Correct `autocomplete` on personal-data fields (`noAutocomplete`); [code] correct `type`, `inputmode`; no repeated entry; dates use pickers suited to touch.
- [look] Field widths reflect expected content; groups aligned to a grid.
- [auto] Formatted values accepted and normalised (spaces, dashes, country codes), with the fix shown; reject only what can't be repaired (`strictFormat`, Postel's law).
- [look] Inline edit: Enter (or blur) saves, Esc cancels and restores the old value, and a brief "Saved" confirms; errors stay inline.
- [look] Exactly one option highlighted when one is recommended (isolation effect).

## 10. Typography and colour (Medium)

- [auto] No text < 12 px; body ≥ 16 px on phones (15 px acceptable on desktop).
- [auto] Running text 45–75 characters per line (`longLines` flags > 80).
- [code] Fixed type scale (4–6 sizes), ≤ 2 families, ≤ 3 weights in common use.
- [look] Avoid small tracked all-caps labels; hierarchy by size/weight/space before colour.
- [code] Colours from semantic tokens; light/dark/high-contrast designed together; no raw hex in components.
- [look] One confident accent; status colours (success, warning, danger, info) distinct and consistent.

## 11. States (Medium)

- [auto] Empty (explains why + next action), loading (skeleton at final size for content regions, `skeletonMismatch`; spinner only inside a control, `spinnerInContent`), error with retry, offline/permission-denied and partial states designed for every data view.
- [look] Optimistic or pending feedback within ~100 ms of any action.
- [auto] Loading indicators don't flash: show a skeleton or spinner only after ~200–300 ms, and once shown keep it for at least ~300–500 ms (`flash`); none left showing once loaded (`stillLoading`).
- [auto] Nothing moves when content replaces its placeholder: CLS ≤ 0.05 from loading to loaded (`loadShift`). Run the sweep with API latency; mock data loads instantly and hides all of these.
- [look] Toasts don't cover primary actions or the bottom nav; they are announced.

## 12. Performance (Medium)

- [code] Images: derivatives/thumbnails, `loading="lazy"`, `decoding="async"`, dimensions; no originals in grids.
- [code] Long grids/lists virtualised; heavy effects (backdrop blur, large shadows) not over scrolling content on low-end devices.
- [auto] No console errors; no long tasks blocking input during transitions.

## 13. Motion (Low/Medium; details in `motion.md`)

- [code] Enter ease-out, exit faster; transform/opacity only; 150–250 ms for UI.
- [code] `prefers-reduced-motion` honoured; no hover scale on dense grids; keyboard/high-frequency actions not animated.
- [look] Confirmations use a brief pulse or in-place change, not only a toast; opened items grow from their source.
- [look] Submit buttons show their own outcome (spinner → tick, width locked); tabs move one shared indicator; forward and Back slide in opposite directions (`motion.md` §2).

## 14. Content (Low)

- [look] Sentence case; verbs on buttons; numbers formatted with units and locale; no truncated key labels.
- [look] Consistent terminology across pages (one word per concept).
- [look] Landing pages the user has chosen for P15 (ask which; it doesn't fit every page) lead with what the visitor wants, show proof before the call to action, and repeat the action at the end (`patterns.md` P15).
- [look] Charts, timelines, streaks, chat, voice and maps follow `components.md`.

## Ship (before calling UI work done)

1. Focal point obvious per screen. 2. Hierarchy survives a squint. 3. Everything on
   the grid. 4. Spacing from the scale. 5. Anything removable removed. 6. Zero slop
   tells (see `taste.md`). 7. All states designed. 8. Keyboard pass. 9. Contrast and
   names. 10. 360 px and 1920 px with no overflow or covered content. 11. Slow/empty/
   error network. 12. Reduced motion. 13. Re-run the sweep and compare with the
   baseline evidence.
