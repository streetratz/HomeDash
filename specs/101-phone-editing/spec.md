# Feature Specification: Phone-Friendly Editing (#57)

**Feature Branch**: `101-phone-editing`
**Status**: Complete
**Issue**: #57 (part of epic #55)

## Problem

At phone widths (≤ 480 px) Edit Mode showed the full 12-column canvas: tiny
tiles, sideways scrolling and drag handles too small to use with a finger
(audit U03). The phone view itself always followed the desktop reading order,
so there was no way to choose what a phone shows first.

## User Story

As an administrator on a phone, I can reorder, configure and delete
containers from a simple list, and set the order phones show them in
without changing the desktop layout.

### Acceptance Scenarios

1. **Given** Edit Mode at ≤ 480 px, **then** containers appear as a list
   (name, widget count, public-exposure count) with Move up, Move down,
   Configure and Delete buttons; there is no canvas and no sideways scroll.
2. **Given** a Move button is pressed, **then** the card moves one place,
   focus stays on the card's controls and a screen reader hears the new
   position.
3. **Given** the order is saved, **then** the phone view shows the new order
   and every container's desktop (lg) position is unchanged.
4. **Given** no phone order was ever saved, **then** phones keep the desktop
   reading order (no behaviour change).
5. **Given** a container is added while a phone order exists, **then** it
   goes to the end of the phone order.

## Out of Scope

- Resizing on phones (phone tiles are full-width and auto-height).
- Editing widgets inside a container (unchanged; Configure opens the existing
  dialog).
