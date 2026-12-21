# Feature Specification: Status and Control Labels, Names and States (#62)

**Feature Branch**: `107-status-control-labels`
**Status**: Complete
**Issue**: #62 (epic #59, Accessibility)

## Problem

- System Status showed health as a coloured dot only.
- Spotify's transport, volume, browse, device and close buttons had no
  accessible names.
- Stocks group headers didn't say whether they were expanded.
- Todo's add row was an input with a decorative plus glyph and no label,
  and only Enter submitted it.

## User Stories

1. As a colour-blind user, I can read each service's status as text.
2. As a screen-reader user, every Spotify control has a name, and the play
   button says whether it will play or pause.
3. As a screen-reader user, I hear whether a Stocks group is expanded.
4. As a keyboard or touch user, I can add a Todo task with a labelled field
   and a real button, and I can see where focus is.

## Acceptance Scenarios

1. Status rows show "Up", "Down" or "Unknown" next to an icon. Any
   unrecognised status shows "Unknown".
2. Spotify buttons are named Volume, Previous track, Play/Pause, Next track,
   Browse music, Collapse player, Close browse, Devices (with
   `aria-expanded`) and Refresh devices. Browse tabs report `aria-pressed`.
   The active device is announced as "Playing here".
3. Stocks group headers have `aria-expanded` and `aria-controls` pointing at
   their ticker list.
4. Todo add is a `<form>`: the input and the 44 px submit button are named
   "Add a task to {list}". An empty submit only refocuses the field. Focus
   shows as a ring around the whole row.

## Out of Scope

- The Spotify compact-mode `div` opener (tracked in #120).
