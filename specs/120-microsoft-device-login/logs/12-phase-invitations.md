# 12 — Invitation parsing

[Back to Logs Index](readme.md) · [Commands Run](#commands-run) · [Errors & Fixes](#errors--fixes) · [Phase Checkpoint](#phase-checkpoint)

## Overview
Follow-up to T012 on #176: convert provider HTML into text using parse5.

## Commands Run
[Calendar integration tests](12-phase-invitations/vitest-run-1.log): 12 passed.

## Errors & Fixes
CodeQL flagged regex stripping. Traverse the parsed fragment instead, emitting
text and web destinations and skipping non-content nodes.

## Phase Checkpoint
Passed the invitation regression suite, backend typecheck and local lint.
