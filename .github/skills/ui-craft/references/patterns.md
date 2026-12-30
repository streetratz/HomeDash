# Fix patterns

Proven structures for the problems audits keep finding. Each pattern gives the
**problem signature** (what you measure), the **structure** to propose, and
**acceptance** you can put in a spec.

## P1. Compact mobile toolbar (content-first chrome)

**Signature**: first content > 15 % of screen height; separate title row + toolbar
row + chip row; search box squeezed beside 3–5 icon buttons; placeholder truncated.
**Structure**:

- One 56 px app bar: title (or context), then ≤ 3 icon actions: Search, Filter (with
  count badge), More. Rare actions (refresh, info, export) go into More or appear
  contextually (Info only with a selection).
- Search icon expands the field over the bar (full width, ≥ 16 px text, Cancel).
- Bar hides on scroll down, reappears on scroll up/at top (`motion-reduce`: no slide,
  just show/hide). Bottom nav may hide with it.
- Group/date headers join the sticky bar rather than adding rows.
  **Acceptance**: first item ≤ 104 px at 360×740 unfiltered; ≤ 140 px filtered.

## P2. Active filter summary

**Signature**: horizontally scrolling chip row on phones; "Clear all" off-screen;
only a badge says filters are active.
**Structure**:

- Phones: one 32–40 px line under the bar: "JPEG · Landscape · since Jan +1" (values
  until they don't fit, then "+n"), trailing Clear (×). Tap opens the filter sheet.
  Hidden when nothing is filtered.
- Filter sheet lists active filters first, each removable, then all filter groups.
- Desktop: chips inline in the toolbar row when they fit, wrap to a second row only
  when needed; Clear all at the end.
  **Acceptance**: every active filter visible or counted on one line; each removable
  within two taps.

## P3. List-first settings (IA)

**Signature**: wrapping pill/segmented nav on phones; ≥ 2 stacked tab rows; section
title is an h2 under a generic "Settings" h1; headers/actions differ per page.
**Structure**:

- Phone: `/settings` is a grouped list (icon, label, one-line description, chevron).
  Each item pushes a page with back in the app bar and the section name as the page
  title.
- Desktop: persistent side list; content column fixed width (e.g. 720–840 px) on
  every page.
- Entity detail (e.g. a source/account/project): header (name, status, overflow
  menu) + **one** tab row; anything deeper becomes sections or a segmented filter
  inside the tab, never a second tab row.
- One `PageHeader`: title, one-line description, optional "About" disclosure, ≤ 1
  primary action at the trailing edge (moves into the app bar on phones).
- Redirect every old URL.
  **Acceptance**: every page ≤ 2 taps from Settings on phones; ≤ 1 tab row; header
  geometry identical across pages (probe drift = 0).

## P4. One data list/table

**Signature**: several table/list styles; pager above vs below; pager with one page;
columns sized by content so they jump; label:value cards on phones.
**Structure**: a single component with a column spec (`id`, header, width or
`minmax`, align, `priority` for which columns survive on narrow screens, cell
renderer).

- Desktop: real `<table>` (or grid role with full keyboard model), fixed layout,
  declared widths, numbers right-aligned with tabular figures, actions trailing.
- Phone: two-line row (primary, secondary from lower-priority columns, trailing
  status/action), 56–72 px rows; or bounded horizontal scroll with a sticky identity
  column (pinned by class, offset past any selection column; see
  `checklist.md` §7) for genuinely comparative data.
- Shared: skeleton rows at final height, empty state with action, error with
  retry, pager below only when > 1 page with total and range.
  **Acceptance**: every list uses it; zero pagers on single/empty pages; no page
  height jump when data arrives.

## P5. Overlay stacking on small screens

**Signature**: bottom sheet + selection bar + bottom nav stacked; > 50 % of content
covered; two surfaces competing.
**Structure**: one bottom surface at a time. Selection actions live inside the
details sheet (or the details sheet becomes full-height with a grabber); bottom nav
hides during selection; snap points (peek/half/full).
**Acceptance**: ≥ 50 % of content visible with selection + details open on tablet.

## P6. Side panels on desktop

**Signature**: panel floating inside a max-width container; reflowing grid loses
the user's place; scrubbers/FABs overlap the panel.
**Structure**: panel docked flush to the window edge, content area shrinks; keep the
selected item anchored in view on reflow; position floating controls relative to
the content area, not the window.

## P7. Overlays in the URL

**Signature**: Back exits the page instead of closing a viewer/dialog; no deep link.
**Structure**: overlay identity in a search param (`?item=<id>`), push on open,
replace while navigating inside the overlay, pop to close; handle missing/filtered
ids with a message and fallback.

## P8. Dense editors (rows of many fields)

**Signature**: an 8-column form grid that overflows tablets and becomes a 5-row
card per item on phones.
**Structure**: compact row with the 2–3 fields people change often (name, a value,
on/off); everything else in an expandable row or edit sheet; bulk actions at the
top; column headers only on desktop and aligned to the same grid as inputs.

## P9. Embedded tools / iframes

**Signature**: double headers, mismatched themes, no focus ring on the frame.
**Structure**: compact host header (or none) on phones; focus ring on the frame
wrapper; pass theme via URL/param or frame it deliberately as a distinct tool.

## P10. Focus and fixed bars

**Signature**: focused items hidden under bottom/top bars.
**Structure**: `scroll-padding-top/bottom` on the scroll container equal to bar
heights (+ safe area); bars as tokens so padding stays in sync.

## P11. Breakpoints

**Signature**: 5+ distinct widths in media queries.
**Structure**: 3 named breakpoints (phone < 680, tablet 680–1099, desktop ≥ 1100,
tune to content) as tokens; container queries for components that live in panels.

## P12. Theme families

See `theming.md`.

## P13. Dashboard widget grid

**Signature**: free-form drag/resize grid that on phones becomes a tiny scaled board or
a horizontally scrolling canvas; drag handles are 16–20 px; widget headers differ in
height, padding and action placement; edit mode and view mode look identical.
**Structure**:

- Phones: single column in a deliberate order (pinned/priority first); no resize; reorder
  via a list in edit mode, not drag on a canvas.
- One widget shell: header (title, optional status, one overflow menu) with fixed height,
  body with per-widget loading/empty/error, consistent padding and radius.
- Edit mode is explicit (toggle), shows handles ≥ 44 px on touch, and offers a keyboard
  alternative (move up/down/left/right buttons or menu) plus Done/Cancel.
- Layout persists per breakpoint; a reset option exists.

## P14. Slide-over detail vs full page

**Signature**: opening a list item replaces the whole page, so people lose the list,
their scroll position and the selection, and need Back plus re-finding to check the
next item; or a slide-over that is cramped, scrolls with the page, and scatters its
actions.
**Structure**:

- Choose by task. Slide-over when people work through items in a list (triage,
  review, quick edits). Full page when the item is a destination in its own right
  (long content, many sections, deep editing).
- Previous/next buttons in the panel header (and keyboard shortcuts) step through the
  list without closing it.
- A labelled Close button (not just an icon), plus Esc; focus returns to the row.
- The panel scrolls on its own; header and action bar stay put, and the page behind
  doesn't move.
- All actions in one place (a footer bar), with destructive ones separated (see
  `ux-laws.md`, Separate destructive actions).
- Compact field layout: two columns of label/value pairs on wide panels, one on phones.
- The opened row stays highlighted in the list, and the list keeps its scroll position.
- Decide modality deliberately. Modal (scrim, list blocked) gives more focus and suits
  editing; non-modal (list stays usable, no scrim) suits browsing and comparing.
- Docked as in P6; the open item is in the URL as in P7. On phones it becomes a
  full-screen sheet with the same anatomy.

## P15. Visitor-first landing page

**Applies only where the user says so.** This structure suits some pages and not
others (a pricing page, docs or a sign-in page may need something else). Before
applying or auditing against it, ask the user which pages it applies to, listing the
candidate pages, and use it only on those. Never assume it applies to every public
page.

**Signature**: the page opens with the company (logo, "about us", years in business)
and lists services; the visitor has to work out whether it solves their problem, and
the call to action appears once, at the bottom or only in the header.
**Structure**: tell the page as the visitor's story, in this order, one short section
each:

1. **The visitor and what they want.** The h1 names the outcome in their words
   ("Hot water back on today"), not the company or a slogan.
2. **The problem.** What it costs them right now, practically and emotionally.
3. **The guide.** The business appears here, as the helper: empathy in one line plus
   proof (reviews, ratings, licences, numbers). Proof comes before any ask.
4. **The plan.** Three steps or fewer, numbered, so the next move feels small.
5. **The call to action.** One primary action with a verb ("Book a plumber"),
   repeated after the plan and at the end; at most one secondary, softer action.
6. **What failure costs.** One honest line on what happens if they do nothing.
7. **What success looks like.** A concrete picture of the outcome, then the action
   again.

- Match the promise of whatever brought them here (ad, search result, link): the h1
  repeats it, so the visitor knows they're in the right place.
- Keep it scannable: each section is a heading plus one or two lines, readable at
  360 px with the action reachable by thumb (sticky bar on phones if the page is long).
- This is for marketing and landing pages the user has chosen. App screens follow the
  other patterns.
