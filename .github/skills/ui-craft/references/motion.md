# Motion

Use this file to build motion or to review it. Motion is for communicating, not
decorating: every animation must make the interface easier to understand or quicker
to read. When in doubt, use less motion or none at all.

## 1. Decide whether it should move

**How often will someone see it?**

| Frequency | Decision |
| --- | --- |
| Constantly: keyboard shortcuts, command palette, toggles used all day | No animation |
| Often: hover, list navigation, tab switches | Minimal (opacity or colour only) or none |
| Sometimes: dialogs, drawers, menus, toasts | Standard motion (§3) |
| Rarely: onboarding, first success, celebrations | Room for expressive motion |

Never animate the result of a keyboard action. It repeats too often, and any delay
makes the keyboard feel laggy.

**What does it do?** Acceptable reasons:
- shows where something came from or went (spatial continuity);
- shows that a state changed;
- confirms an input was received;
- explains a concept;
- softens a change that would otherwise feel abrupt.

"It looks nice" is not a reason for anything people see often.

## 2. Feedback patterns

| Pattern | When | How |
| --- | --- | --- |
| **Press feedback** | Anything pressable | `:active { transform: scale(0.97) }`, `transition: transform 120–160ms ease-out`. Use a scale of 0.95–0.98. |
| **Pulse to confirm** | Save, copy, add to list | One pulse of the changed element (scale 1 → 1.04 → 1 or an opacity flash), ≤ 200 ms. Pair it with a polite live-region message, and skip it under reduced motion. |
| **Expand the same element** | Card → detail, row → editor | Shared-element/container transform: the detail view grows out of the thing that was clicked and shrinks back into it, so the object keeps its identity. |
| **Crossfade with blur** | Swapping an icon or label in place | Fade out/in at the same time and add `filter: blur(2px)` mid-transition so the two states read as one change. Keep blur < 20 px, which is expensive on some engines. |
| **Reveal with a mask** | Content or images entering on scroll, tab highlights | Animate `clip-path: inset(...)`: `inset(0 0 100% 0)` → `inset(0)` reveals downward. |
| **Rubber band** | Dragging past an edge (sheets, lists, carousels) | Let the element move past the boundary with increasing resistance (for example `offset = overshoot * 0.3`, decreasing), then spring back. Never stop dead at an invisible wall. |
| **Colour change on a moving tab** | Segmented controls, tab bars | Render a second copy of the tab list in the active colour on top and clip it to the indicator with `clip-path: inset(...)`; animate only the clip, so the text changes colour exactly at the edge. |
| **Compare before/after** | Image or diff sliders | Stack both layers and drive `clip-path: inset(0 0 0 X%)` on the top one from the handle position. |
| **Reveal on scroll** | Sections entering the viewport | IntersectionObserver with a negative bottom margin (around `-100px`) so it fires once the item is really visible; run once, never on every scroll back. |
| **Stage the focus** | A dialog or step needs full attention | Dim and optionally blur everything else with a scrim (see `ux-laws.md`, figure–ground). |
| **Stagger** | A group appears together | 30–80 ms between items, total ≤ ~300 ms. Never block input while it plays. |
| **Shake on error** | Wrong password, invalid code, rejected action | A short horizontal shake of the field or dialog (3–4 swings, ±4–8 px, ≤ 400 ms), exaggerated enough to read as "no". Always with the error text and `aria-invalid`; under reduced motion show only the text and a colour change. |
| **Travel on an arc** | An element moves to another place (add to cart, file to folder) | Animate x and y on separate easings (or an offset path) so the path curves; straight lines look mechanical. Under reduced motion, crossfade in place and pulse the destination. |
| **Secondary flourish** | A small action deserves a touch of delight (like, favourite, complete) | A secondary effect around the main change, such as a small burst or particles, ≤ 400 ms, that never delays the state change. Use sparingly, only on infrequent actions; skip under reduced motion. |
| **Satisfying ending** | The end of a flow (order placed, setup finished, inbox zero) | A clear success moment: check-mark draw, short celebration, then the next step. People judge a flow by its peak and its end. Skip the celebration under reduced motion and keep the message. |
| **Button carries its outcome** | Submit, save, send, join | The button itself goes label → spinner → tick (with a short confirmation label) → next state. Lock its width so nothing reflows, disable it while working, announce the result in a live region, and keep the tick ≥ ~1 s before moving on. Never swap the button for a page spinner. |
| **Header condenses on scroll** | A large page title or hero above long content | As the page scrolls, the large title shrinks and docks into the top bar (scroll-driven: `animation-timeline: scroll()` or one IntersectionObserver), so chrome shrinks without the title disappearing. Reserve the bar's height so nothing below jumps; under reduced motion swap the two states without the tween. |
| **Indicator glides between tabs** | Tabs, segmented controls, nav with a current marker | One shared indicator (underline or pill) moves and resizes from the old tab to the new one (`transform` + width, 200–250 ms ease-in-out). Never two indicators fading. Pair it with the clipped colour change above for text inside a pill. |
| **Directional page slide** | Moving through a hierarchy or sequence (list → detail, step 2 → 3) | Forward slides the new view in from the inline end, Back slides it in from the inline start (mirror for RTL), so direction matches the navigation. 200–300 ms; under reduced motion crossfade. Don't slide between unrelated top-level sections. |
| **Drawn underline** | Text links, nav links | On hover and focus the underline grows from the reading start (`transform: scaleX(0→1)` with `transform-origin: left`, or `background-size`). Links in body text still need a resting underline; the draw is extra, not the only cue. |
| **Gallery stretch** | A small set of large visual options (destinations, categories) | The hovered or focused panel widens and the others narrow (`flex-grow`, 300–400 ms). Must work on keyboard focus, keep labels readable at the narrow width, and fall back to a stacked list on touch and small screens. Decorative: never the only way to reach content. |

## 3. Easing and duration

**Easing by situation**
- Entering or leaving the screen → ease-out (fast start, so the response feels immediate).
- Moving or resizing while on screen → ease-in-out.
- Colour or hover changes → `ease`.
- Continuous (progress, marquee) → `linear`.
- Avoid **ease-in** for UI responses. Its slow start delays the moment the user is
  watching, so it feels laggy even at the same duration.

The built-in keywords are soft. Define stronger curves as tokens:

```css
:root {
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);       /* UI enter/exit */
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);   /* on-screen movement */
  --ease-sheet: cubic-bezier(0.32, 0.72, 0, 1);     /* drawers and sheets */
}
```

**Duration budget** (UI stays under 300 ms unless there's a stated reason)

| Element | Duration |
| --- | --- |
| Press feedback | 100–160 ms |
| Tooltip, small popover | 125–200 ms |
| Menu, dropdown, select | 150–250 ms |
| Dialog, drawer, sheet | 200–300 ms (up to ~500 ms for large sheets) |
| Explanatory or marketing | Whatever the story needs |

**Asymmetric timing.** Deliberate input can be slow, but the system's response
is always fast. Example: a hold-to-delete fill runs over about 1.5–2 s `linear` while held,
and snaps back in about 200 ms ease-out when released. Exits are generally faster than enters.

**Perceived speed.** A shorter, ease-out animation makes the whole app feel faster.
After the first tooltip in a toolbar has opened, show neighbouring ones instantly
(no delay, no animation).

## 4. Physical correctness

- **Never grow from nothing.** Enter from `scale(0.9–0.97)` + `opacity: 0`, not
  `scale(0)`.
- **Grow from the trigger.** Menus, popovers and tooltips set `transform-origin` to
  their anchor. Most libraries expose a variable for it, for example
  `var(--radix-popover-content-transform-origin)` (Radix) or `var(--transform-origin)`.
  Centred dialogs keep `center`.
- **Use relative distances.** `translateY(100%)` moves an element by its own height, so
  sheets and toasts work at any size. Prefer it to hard-coded pixels.
- `scale()` also scales children (text, icons). That's useful for press feedback, but
  avoid it on text-heavy containers.
- Gate hover motion with `@media (hover: hover) and (pointer: fine)`. Touch devices
  fire a sticky hover on tap.

## 5. Interruptible and gesture-driven motion

- Anything that can be triggered again mid-animation (toasts, toggles, accordions)
  uses **CSS transitions** or **springs**, which retarget from the current state.
  Keyframe animations restart from zero and jump.
- Enter without JavaScript using `@starting-style`:
  ```css
  .toast {
    transition: opacity 250ms var(--ease-out), transform 250ms var(--ease-out);
    @starting-style { opacity: 0; transform: translateY(100%); }
  }
  ```
  Fallback: set a `data-mounted` attribute after first paint.
- **Springs** suit drag release, things that should feel alive, and motion that follows
  the pointer. They keep their velocity when interrupted. Keep bounce low (0.1–0.3),
  and use bounce only for drag/dismiss or playful surfaces. Typical:
  `{ type: "spring", duration: 0.5, bounce: 0.2 }` or
  `{ stiffness: 100, damping: 10, mass: 1 }`.
- **Drag to dismiss.** Decide by velocity as well as distance: a quick flick
  (roughly > 0.1 px/ms) should dismiss even when it travels only a short way.
- Capture the pointer when dragging starts (`setPointerCapture`), ignore extra touch
  points once a drag is in progress, and use rubber-band resistance at the edges.

- **Pointer-following springs** (tilt, magnetic buttons, cursor followers) are
  decoration. Keep them off functional controls where lag hurts precision.
- **Lists entering or leaving:** fade opacity together with the height/collapse so
  rows do not jump. Animate the collapse with `grid-template-rows: 0fr → 1fr` or a
  measured height, not by snapping.
- **3D** (flip cards, tilt): `transform-style: preserve-3d` on the parent,
  `backface-visibility: hidden` on faces, and a `perspective` on the container.

### Invisible details

Good defaults beat more options. Handle the edge cases users never notice until they
are missing:
- pause auto-dismiss timers (toasts, carousels) while the tab is hidden or the pointer
  is over them;
- fill the hover gap between stacked or nested elements so hover does not flicker
  off in the space between;
- keep spinners moving briskly; a faster spinner reads as faster progress;
- with no better reason, default to `ease-out`.

## 6. Performance

- Animate **`transform` and `opacity`** only. Width, height, margin, padding, top and
  left trigger layout and paint on every frame.
- Never `transition: all`. List the properties.
- Don't drive a child's transform through a CSS variable set on its parent; the
  browser recalculates style for every descendant. Set `transform` on the element
  itself.
- Fixed, predetermined motion: CSS or the Web Animations API
  (`element.animate(...)`). They run off the main thread and survive heavy
  scripting. JavaScript-driven animation (requestAnimationFrame) drops frames when the
  page is busy.
- In Framer Motion, the `x`/`y`/`scale` shorthands animate on the main thread. Under
  load, animate a full `transform` string instead.
- Keep blur radii small, and avoid animating `backdrop-filter` over scrolling content.

## 7. Accessibility

- Honour `prefers-reduced-motion: reduce`. Remove movement, scaling, parallax and
  autoplay, but keep short opacity or colour transitions where they help understanding.
  Reduced motion doesn't mean no feedback.
  ```css
  @media (prefers-reduced-motion: reduce) {
    .sheet { transition: opacity 150ms ease; transform: none; }
  }
  ```
- For script-driven motion (Web Animations API, springs, Framer Motion), read
  `matchMedia("(prefers-reduced-motion: reduce)")` or the library hook (for example
  `useReducedMotion()`), and zero the movement while keeping the state change.
- Nothing essential should exist only as motion. Pair it with text or a state change.
- Nothing flashes more than 3 times a second (WCAG 2.3.1). Any motion that lasts over
  5 s can be paused (WCAG 2.2.2).

## 8. Checking the feel

- Slow everything down 2–5× (DevTools Animations panel or a temporary duration
  multiplier), then check:
  - Do overlapping states read as one change?
  - Is the origin right?
  - Do opacity, transform and colour finish together?
- Step through it frame by frame to catch properties that drift out of sync.
- Test gestures on a real phone, on the dev server over the LAN.
- Look again with fresh eyes the next day.
- Match the product's personality: utilities and dashboards are crisp and quick;
  playful consumer surfaces can be softer and bouncier. Keep one motion language
  across the app (shared easing and duration tokens).

## 9. Reviewing motion code

Default to flagging. Motion that runs but feels slow, starts from the wrong place,
fires too often or drops frames counts as a defect.

**Red flags (flag them on sight)**
- `transition: all`
- `scale(0)` entrances, or entrances with no initial transform
- ease-in on UI, or a weak default curve on a deliberate animation
- animation on keyboard-triggered or very frequent actions
- UI duration over 300 ms without a reason
- `transform-origin: center` on anchored popovers, menus or tooltips
- keyframes on rapidly re-triggered elements
- layout properties animated
- the parent-variable → child-transform pattern
- motion with no reduced-motion handling
- ungated hover motion
- symmetric timing on press-and-hold
- a group popping in at once where a short stagger belongs
- Framer Motion `x`/`y`/`scale` shorthands on busy pages (main-thread; see §6)
- motion whose personality does not match the product, or a hard crossfade where a
  small blur would bridge the two states

**Fix order (prefer earlier moves)**
1. Delete it.
2. Reduce it.
3. Fix the easing.
4. Fix the origin and physics.
5. Make it interruptible.
6. Move it to `transform`/`opacity`.
7. Make the timing asymmetric.
8. Polish (blur, stagger, `@starting-style`, springs).
9. Handle accessibility and consistency.

**Output.** One markdown table, one row per issue, citing `file:line`:

| Before | After | Why |
| --- | --- | --- |
| `transition: all 300ms` | `transition: transform 200ms var(--ease-out)` | Unbounded properties; 300 ms is slow for UI |
| `transform: scale(0)` | `transform: scale(0.95); opacity: 0` | Nothing should appear from nothing |

Then group the remaining notes by impact:
1. Breaks the feel.
2. Should be removed.
3. Performance.
4. Interruption and timing.
5. Origin and consistency.
6. Accessibility.

**Verdict.**
- **Block** for anything that breaks the feel, animation on keyboard or very frequent
  actions, `scale(0)`/ease-in on UI, or a layout-property animation with an easy
  `transform` fix.
- **Approve** only when durations and easing are within budget, interruption is
  handled where needed, reduced motion is respected, and no remaining motion
  should obviously be deleted.
