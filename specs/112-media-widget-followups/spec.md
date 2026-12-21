# Feature Specification: Media Widget Follow-ups (#120)

**Feature Branch**: `112-media-widget-followups`
**Status**: Complete
**Issue**: #120

## Problem

1. In compact mode the Spotify widget opened its player from a clickable
   `<div>`: no name, no keyboard focus, and clicks on Retry also opened the
   player.
2. Compact album art in the Sonos and Spotify widgets was sized from the
   tile's height only. On tall, narrow tiles the art was wider than the tile,
   and tabbing to **Pause** scrolled the content sideways.

## User Stories

1. As a keyboard or screen reader user, I can reach and open the compact
   Spotify player like any other button.
2. As a user with a tall, narrow media tile, I see the whole album art and
   the controls stay in place.

## Acceptance Scenarios

1. The compact Spotify tile has a native button named "Open Spotify player"
   (with the room name when known); Enter or click opens the player.
2. **Play/Pause** and **Retry** work without opening the player.
3. Compact art in both widgets fits the shorter side of the tile and stays
   square, in light and dark.
4. Focusing **Play/Pause** does not scroll the tile.

## Out of Scope

- Redesigning the compact layouts.
