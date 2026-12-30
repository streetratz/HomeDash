# Component rules

Rules for specific component types. Load the section you are building or reviewing.
General rules (contrast, targets, focus, states) still apply from `checklist.md`.

## 1. Charts and data graphics

- **Answer first.** Put the current value in large type above the chart, with its unit
  and the comparison ("5:06 /km, 27 s faster than last week"). The chart explains the
  number; it doesn't replace it.
- **Current vs comparison.** The current series is solid and in the accent colour;
  comparisons (last period, target, average) are muted and dashed. Never more than
  about 4 series without a filter.
- **Never colour alone.** Tell series apart by line style, markers or direct labels at
  the line end too. Prefer direct labels over a legend; if a legend is needed, put it
  next to the chart, in series order.
- **Pointer and touch.** A crosshair follows the pointer (and a drag on touch) and
  snaps to data points; one tooltip lists every series at that x, and the x value sits
  in a pill on the axis. The tooltip never covers the point being read.
- **Switch the metric, not the chart.** Related metrics (pace, heart rate, climb) sit
  in a segmented control under the chart; switching keeps the axes in place and
  animates the line ≤ 300 ms.
- **Numbers.** `font-variant-numeric: tabular-nums`, units on axes and tooltips,
  locale formatting, honest axes (bars start at zero; say so when a line chart
  doesn't).
- **Accessible.** The chart has a name and a text alternative: a one-line summary and
  a data table or "View as table" toggle. Data points are reachable by keyboard
  (arrow keys move the crosshair and update a live region) or the table covers it.
  [auto:`chartNoAlt`]
- **States.** Skeleton at the chart's final size while loading; an empty state that
  says what will appear; and an error with retry. Never an empty axis box.

## 2. Timelines, roadmaps and schedules

- A "today" marker that is always visible, with the view scrolled to it on load.
- Lane labels stick to the inline start while scrolling sideways (the same rule as a
  sticky identity column).
- Bars are labelled inside when they fit and right next to them when they don't;
  never in a separate legend.
- Zoom levels (day, week, month) as a segmented control; the date range is visible.
- Dragging bars has a keyboard and menu alternative (move earlier/later, set dates).
- On phones it becomes a list grouped by period, not a squeezed chart.

## 3. Progress, streaks and goals

- The count is the hero: a large number with its unit ("12 days in a row").
- Show the run as discrete marks (one per day or step), with today distinct and
  future marks empty, so progress reads at a glance.
- A goal bar shows how far there is to go; the last stretch is visibly close
  (goal-gradient, `ux-laws.md`).
- Reaching a goal gets a clear done state (badge, tick, short message), not just a
  full bar; celebrate rarely and skip the animation under reduced motion.
- Missing a day is stated kindly, with a way back; never shame or a dark pattern.

## 4. Chat and assistant interfaces

- The composer is pinned to the bottom, grows with its text up to a limit, keeps its
  draft, and has a labelled send button. Enter sends and Shift+Enter adds a line,
  shown in a hint.
- Streaming replies keep the view anchored to the latest text only while the user is
  at the bottom; if they scroll up, stop following and show a "Jump to latest" button.
- A stop control replaces send while a reply is generating.
- Each reply offers copy and retry; errors appear inline with retry, never as a lost
  message.
- New replies are announced in a polite live region, without reading every token.
- Suggested prompts in the empty state, at most about 4.

## 5. Voice and media

- Recording is unmistakable: a live level indicator or waveform, elapsed time, and a
  visible way to cancel and to stop.
- Speech always has text: captions or a transcript for output and the recognised
  text for input, editable before it's sent.
- Play, pause and seek are real buttons with names and keyboard support; media never
  autoplays with sound.
- Ask for microphone permission at the moment of use, with a sentence on why.

## 6. Maps

- Zoom and locate controls are at least 44 px on touch, grouped in one corner, and
  don't cover the attribution.
- The map attribution stays visible.
- Scroll-wheel and one-finger drag don't hijack the page scroll; use modifier keys
  or two fingers, and show the hint.
- Everything on the map is also in a list (places, results), which is the keyboard
  and screen-reader path.
- The key figures (distance, time) are shown as text over or next to the map, not
  only drawn on it.

## 7. Form controls

- Two to five mutually exclusive options: a segmented control or radio cards, not a
  dropdown. Six or more: a dropdown or a searchable list (`ux-laws.md`, Hick's law).
- Dates and times: a field showing the chosen value in full ("Sun 3 January,
  6:00 am") that opens a picker; typed entry still works.
- The submit button names the outcome ("Save my spot") and confirms in place:
  spinner, then tick, with the width locked (`motion.md` §2, Button carries its
  outcome).
