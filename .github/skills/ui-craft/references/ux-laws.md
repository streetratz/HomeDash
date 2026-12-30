# UX laws and interaction rules (measurable)

Each entry gives the rule, why it matters, how to check it and the usual fix.
**[auto:`key`]** means `scripts/sweep.mjs` reports it under that key in `sweep.json`
and `summary.md`; **[probe:`key`]** means `scripts/probe.mjs`; **[look]** needs
screenshots; **[code]** needs source reading. Detector hits are leads, not verdicts:
confirm each one before you report it.

Severity follows `../SKILL.md` §Severity. Most entries here are Medium. They become
High when they block a core task (for example a destructive button that is easy to
hit by mistake, or a form error that doesn't say how to fix it).

## 1. Perception and layout

### Closure: show that there is more
- **Rule.** A horizontal strip (carousel, chip row, tab strip) shows part of the next
  item at the edge, so people can see there's more to scroll to.
- **Why.** Gestalt closure: people complete partial shapes, so a cut-off card reads
  as "this continues".
- **Check.** [auto:`hiddenScrollers`] finds strips with hidden content.
  [auto:`noPeek`] flags those whose last visible child ends flush with the edge, so
  nothing hints at more.
- **Fix.** Size items so about 10–30 % of the next one shows, or add an edge fade or an
  arrow. Don't rely on a scrollbar, because touch devices hide it.

### Figure–ground: separate the overlay from the page
- **Rule.** A modal or sheet sits above a scrim that clearly pushes the page back.
  "Stage the focus": while one thing matters, dim everything else.
- **Why.** Figure–ground perception: without a scrim, the dialog and the page
  compete for attention, and people try to use the page behind.
- **Check.** [auto:`modalNoScrim`] fires when a modal dialog is open and there's no
  full-viewport layer behind it that has at least 25 % opacity or a backdrop blur.
  Native `<dialog>` counts its `::backdrop`. [look] Check the page behind is visibly
  muted in dark mode too.
- **Fix.** Add a token-driven scrim (typically 40–70 % black, or a backdrop blur
  plus a tint). Clicking the scrim dismisses non-destructive dialogs only.

### Uniform connectedness: connect what belongs together
- **Rule.** Steps, related controls and linked items are visibly connected by a line,
  a shared background or a border, not just placed near each other.
- **Why.** Elements joined by a line or a shared surface are seen as one group,
  more strongly than elements that are only close together or look alike.
- **Check.** [look] Steppers, timelines, segmented controls and grouped
  form fields.
- **Fix.** Join stepper dots with a track line. Put related options on one surface.
  Common region works the same way: in a review or summary page, give each related
  section (shipping, payment, contact) its own card with its own "Change" action.
  Give a segmented control a shared container.

### Banner blindness: don't make important things look like ads
- **Rule.** Critical notices (outages, required actions, security warnings) never look
  like promotions: no hero-banner styling and no right-rail placement that looks like
  an ad, nor carousel slots.
- **Why.** People learn to skip anything that looks like an ad, however prominent,
  so a notice styled like a banner gets ignored.
- **Check.** [look] Find each important notice: does it sit inline with the content
  it concerns, in system styling (status colours and icon), with a clear action?
- **Fix.** Use an inline message bar or alert near the affected content, with
  `role="status"` or `role="alert"` as appropriate.

## 2. Decisions and effort

### Hick's law and choice overload: fewer, better choices
- **Rule.** Keep each decision small. Show about 7 or fewer options in one choice;
  group, rank or progressively reveal the rest, and give a sensible default.
- **Why.** Decision time grows with the number of options. Too many equal choices
  can also make people put off choosing at all. The size of the effect depends on
  context, so treat large flat choice sets as a risk, not an automatic failure.
- **Check.** [auto:`manyChoices`] counts radio groups and segmented controls over
  7, tab lists over 7, menus over 12, and navigation bars with over 7 links.
  A searchable list (combobox) doesn't count.
- **Fix.** Recommend a default, group options under headings, move the rare ones
  behind "More", or switch to search for long lists (countries, time zones).

### Fitts's law: big, close targets
- **Rule.** Frequent and primary actions are large and close to where the pointer or
  thumb already is. Rarely used or dangerous actions are smaller and further away.
- **Why.** The time to hit a target grows with distance and shrinks with size.
- **Check.** [auto:`smallTargets`, `touchSmall`] target size. [look] The primary action
  is within thumb reach on phones (bottom half or a bottom bar).
- **Fix.** Bigger hit areas (padding or a pseudo-element), bottom placement of
  primary mobile actions, full-width buttons in sheets.

### Parkinson's law: shrink the work
- **Rule.** Don't make people do work the system could do: look up addresses from
  postcodes, autofill known values, don't ask twice.
- **Why.** Work expands to fill the effort the interface asks for. In forms, every
  extra keystroke is a chance to quit. WCAG 2.2 makes this concrete in 1.3.5 *Identify
  Input Purpose* and 3.3.7 *Redundant Entry*.
- **Check.** [auto:`noAutocomplete`] lists personal-data fields (name, email, phone,
  address, postcode, card, password) without an `autocomplete` attribute.
  [code] Look for repeated entry across steps.
- **Fix.** Add correct `autocomplete` tokens, offer address lookup, carry values
  forward between steps, and use `inputmode` for numeric keypads.

### Doherty threshold: respond within 400 ms
- **Rule.** Every action gets visible feedback straight away (about 100 ms) and a
  result or a clear pending state within 400 ms.
- **Why.** People stay engaged and productive when the system responds in under
  about 400 ms. Slower than that and they lose the thread.
- **Check.** [look]/[code] Pressed, pending and optimistic states. For measured
  responsiveness (INP, long tasks), use the `web-performance` skill.
- **Fix.** Match the feedback to the wait:
  - Actions (save, toggle, reorder): optimistic update, or a pending state on the
    control itself. Never a page skeleton.
  - Content loading: a skeleton at the final size, which feels faster than a spinner
    and reserves space so nothing shifts. Spinners belong inside controls.
  - Long work with known length: determinate progress (see §3, Show progress).
  - Don't flash: delay any loading indicator by ~200–300 ms, and once shown keep it
    for at least ~300–500 ms. A skeleton that blinks for 100 ms feels slower than none.
- **Check (loading).** The sweep's loading pass holds API requests for `latencyMs`
  (default 1500) and measures each route mid-load and settled:
  [auto:`spinnerInContent`] spinners outside a control; [auto:`skeletonMismatch`]
  skeletons more than 10 % off the loaded content's size; [auto:`flash`] indicators
  shown < 200 ms after the request started or visible < 300 ms; [auto:`stillLoading`];
  [auto:`loadShift`] CLS > 0.05 from loading to loaded. Results are in `loading.json`,
  with mid-load screenshots in `shots/loading-*`.

### Serial position: put what matters at the ends
- **Rule.** In a tab bar, nav list or menu, the most important items go first and
  last; the least used go in the middle or in "More".
- **Why.** People remember and find the first and last items in a sequence best.
  The middle blurs together.
- **Check.** [look] Compare item order with how often each item is used. Is the key
  action (for example Home or the primary create button) at an end?
- **Fix.** Reorder by importance; on a bottom tab bar keep the two most-used
  destinations at the ends or put the primary action in the centre as a distinct button.

### Isolation effect: make one thing stand out
- **Rule.** When one option should be chosen or noticed (a recommended plan, the next
  step, an unread item), it alone gets a distinct treatment: fill, border, label
  ("Recommended") or size. Everything else stays alike.
- **Why.** The item that differs from its neighbours is the one people notice and
  remember. Highlight two or three and none of them stands out.
- **Check.** [look] Pricing tables, option cards and lists: is exactly one item
  emphasised, and is the emphasis more than colour alone?
- **Fix.** One highlighted card with a label; remove competing highlights.

## 3. Interaction rules

### Keep the main action in the same place
- **Rule.** The primary action of a flow or page family stays in one position across
  steps, tabs and sibling pages.
- **Why.** Spatial memory and Jakob's law: people expect things where they found them
  last time, and where they are in other products. Consistency lets them act
  without searching.
- **Check.** [probe:`stability`] with a `primary` landmark selector. Any dx or dy
  above 0 is a finding.
- **Fix.** One page-header or footer pattern that owns the primary action. Reserve its
  space even when the action is unavailable.

### Labels above inputs
- **Rule.** Labels sit above their fields, especially on phones. Placeholders are
  hints, never labels.
- **Why.** Labels above fields make forms quickest to scan: one line of sight down
  the form. Labels beside the field squeeze the input on narrow screens.
  See also WCAG 3.3.2.
- **Check.** [auto:`labelBeside`] on touch layouts finds labels to the left of their
  input on the same row. [auto:`unnamed`] finds fields with no label
  (placeholder only).
- **Fix.** Stack the label above the field. Keep it visible while the user types.

### Errors explain the fix
- **Rule.** An error says what went wrong and how to fix it, sits next to the field,
  and is linked to it programmatically.
- **Why.** An error that doesn't say what to do leaves people guessing. See WCAG 3.3.1
  *Error Identification* and 3.3.3 *Error Suggestion*.
- **Check.** [auto:`vagueErrors`] flags short generic messages ("Invalid",
  "Error", "Required field", "Something went wrong") and `aria-invalid` fields that
  have no `aria-describedby` or `aria-errormessage`. Render the error state as an
  interaction so the detector can see it.
- **Fix.** "Enter a date after 1 Jan 2026", not "Invalid date". Keep the input, and
  move focus to the first error on submit.

### Postel's law: accept any reasonable format
- **Rule.** Be liberal in what you accept. Phone numbers, card numbers, postcodes,
  dates and IDs accept spaces, dashes, brackets, country codes and pasted text; the
  app normalises them and shows what it fixed. Reject only what can't be repaired.
- **Why.** People type the way they read the value. Rejecting "0491 570 006" because
  of the spaces makes the person do the computer's job.
- **Check.** [auto:`strictFormat`] flags phone, card and postcode fields whose
  `pattern` accepts digits only, and phone or card fields whose `maxlength` blocks a
  formatted value. [look] Paste a formatted value into each such field.
- **Fix.** Strip spaces and separators before validating, add a default country code,
  reformat on blur ("Formatted as +61 491 570 006"), and size `maxlength` for the
  formatted value or drop it.

### Preserve scroll position
- **Rule.** Going back from a detail view returns to the same place in the list.
- **Why.** Back should feel like undo. Losing your place in a long list means
  scrolling and searching again, so people stop exploring.
- **Check.** [probe:`scrollRestore`] scrolls a route, opens an item, goes Back and
  reports the scroll position before and after (a large difference is a finding).
- **Fix.** Native history navigation (don't reset `scrollTo(0,0)` on pop), router
  scroll restoration, and keeping list data cached so the page height is the same
  on return.

### Show progress
- **Rule.** Multi-step flows show the current step and the total ("Step 2 of 4"),
  and long work shows determinate progress when the duration is known.
- **Why.** People need to see where they are and how much is left. Seeing the end
  approach (the goal-gradient effect) keeps them going.
- **Check.** [look] Each wizard, checkout and onboarding flow. [code] Progress
  exposed with `aria-valuenow`/`aria-valuemax`, or text.
- **Fix.** A stepper with connected steps (see Uniform connectedness) and a text
  "Step n of N". Name the last step so the end feels close: "Almost done", a
  "Finish last step" button, or a progress bar that starts partly filled when an
  early step is already done.

### Selected states are unmistakable
- **Rule.** The current tab, page, filter or selected item differs by more than colour
  (weight, fill, an indicator or a check mark), and its state is exposed to assistive
  technology.
- **Why.** WCAG 1.4.1 *Use of Color* and 4.1.2 *Name, Role, Value*.
- **Check.** [auto:`noSelectedState`] flags tab lists with no `aria-selected="true"`,
  and navigation links to the current URL without `aria-current`. [look] Check that
  the selected state is visible in greyscale.
- **Fix.** `aria-selected`/`aria-current="page"`/`aria-pressed`, plus a non-colour
  indicator such as an underline bar, a fill or a check mark.

### Separate destructive actions
- **Rule.** Delete, discard and reset aren't placed next to Save or Confirm in the same
  style. They're physically separated (opposite end, or a menu), styled as dangerous,
  and confirmed or undoable.
- **Why.** Fitts's law cuts both ways: an easy target is also easy to hit by
  mistake. Prevent the error rather than apologise for it (WCAG 3.3.4).
- **Check.** [auto:`destructiveNearPrimary`] flags destructive buttons less than 24 px
  from a confirm-type button on the same row. [code] Confirm or undo exists.
- **Fix.** Put the destructive action at the opposite end or in an overflow menu, use
  danger styling, and offer undo (better) or a confirmation that names the object.

### Empty states teach
- **Rule.** An empty list says why it's empty and what to do next, with the
  action right there.
- **Why.** Empty states are where new users start. A blank screen gives no clue what
  the feature is for or how to begin.
- **Check.** [look] Render every list with zero items (add an interaction or a fixture).
- **Fix.** One sentence explaining the state, plus the primary action ("Add your
  first device"), plus an optional link to help. Treat "no results for a filter"
  differently: offer to clear the filters.

### Explain disabled controls
- **Rule.** A disabled control says why it's disabled and what will enable it. Often
  it's better to keep it enabled and show validation when it's used.
- **Why.** A greyed-out button with no reason leaves people stuck. Natively disabled buttons also can't be focused, so keyboard
  and screen-reader users never hear any explanation.
- **Check.** [auto:`disabledNoReason`] flags disabled buttons with no `title` or
  `aria-describedby`. Nearby visible hint text is not detected, so [look] before reporting.
- **Fix.** Use `aria-disabled="true"` (stays focusable) with a described-by hint, or
  enable the control and validate on submit.

### Readable line length
- **Rule.** Running text stays at about 45–75 characters per line.
- **Why.** Long lines make it hard to find the start of the next line, and very
  short lines break reading rhythm. WCAG 1.4.8 (AAA) caps lines at 80 characters.
- **Check.** [auto:`longLines`] estimates characters per line for paragraphs and
  list items with at least 2 lines, and flags anything over 80.
- **Fix.** `max-width: 65ch`-`75ch` on prose containers. Don't let text span a
  1920 px column.

## 4. Motion as feedback

The detailed craft (easing, durations, springs, clip-path, blur and reduced motion)
is in `motion.md`. These are the patterns to reach for. Agents rarely add any of
these unless asked, so in Build go through this table for every state change:

| Pattern | Use it to | Notes |
| --- | --- | --- |
| **Pulse to confirm** | Acknowledge a save, copy or add without a toast | One short scale or opacity pulse (≤ 200 ms) on the thing that changed. Disable under `prefers-reduced-motion`. Pair it with a live-region message. |
| **Expand the same element** | Open a card into its detail view | Shared-element or container transform: the opened view grows from where it was clicked, so people keep track of the object. |
| **Crossfade with blur** | Swap icons or labels in place | See motion.md §2. |
| **Rubber band** | Dragging past an edge | See motion.md §2 and §5. |
| **Reveal with masks** | Show content or images on scroll or tab | See motion.md §2. |
| **Stage the focus** | Draw attention to one thing | Dim the rest, as in Figure–ground above. |
| **Animate by frequency** | Decide whether something animates at all | Actions done often (dozens of times a day, keyboard actions) get little or no motion. See motion.md §1. |
| **Button carries its outcome** | Confirm a submit where it happened | Spinner then tick inside the button, width locked. See motion.md §2. |
| **Header condenses on scroll** | Give space back to content without losing the title | See motion.md §2 and Principle 1 (content first). |
| **Indicator glides between tabs** | Show where selection moved | One shared indicator that travels. See motion.md §2. |
| **Directional page slide** | Make Back feel like going back | Forward and Back slide in opposite directions. See motion.md §2. |
