# Feature Specification: Reduced Motion and Pause Controls (#63)

**Feature Branch**: `108-reduced-motion-pause`
**Status**: Complete
**Issue**: #63 (epic #59, Accessibility)

## Problem

- Weather rain, snow, lightning, clouds, sun and stars kept moving when the
  OS asked for reduced motion.
- Header gradient-shift, glass-glow and underline-sweep effects, and the
  Pi-hole "Active" ping, also ignored it.
- There was no way to reduce motion on one device (for example a wall
  tablet) without changing the OS setting.
- Photo Frame paused only while a mouse hovered over it, so touch and
  keyboard users couldn't pause it.

## User Stories

1. As a user sensitive to motion, widget and header effects stay still when
   my OS asks for reduced motion.
2. As a user, I can turn on **Reduce motion** for this device in Settings →
   General, even if my OS setting is off.
3. As a keyboard, touch or screen-reader user, I can pause and resume a
   Photo Frame slideshow with a named button.

## Acceptance Scenarios

1. When the OS asks for reduced motion, or the device switch is on, `<html>`
   has the `reduce-motion` class before React mounts, and the class follows
   live changes to either setting.
2. With `reduce-motion`:
   - Weather particles stop. Rain, snow and lightning are hidden; the sun,
     stars, clouds and fog stay as a still backdrop.
   - Every `header-anim-*` effect stops.
   - The Pi-hole ping ring is hidden.
   - Photo fades, Ken Burns, marquees, equalizer bars and the screensaver
     transitions stay off, as before.
3. The **Reduce motion** switch is stored on this device only
   (`localStorage`). When the OS already asks for reduced motion, the switch
   shows on, is disabled, and its hint says why.
4. A Photo Frame with more than one photo has a 44 px **Pause slideshow** /
   **Resume slideshow** button. It shows on hover or focus, always on touch
   screens, and stays visible while paused. Hover still pauses rotation.

## Out of Scope

- Loading spinners and skeleton pulses: they show progress and are not
  decorative.
- A server-side, per-account motion preference.
