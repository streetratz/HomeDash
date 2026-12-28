# Implementation Plan: Microsoft two-way sync

## Summary

Extend the existing Calendar and To Do services, widgets and scheduler. Preserve pre-existing configuration on upgrade.

## Technical Context

Fastify, Zod, Drizzle SQLite, React, TanStack Query and Croner. No new dependency or schema. Seed one missing system action on startup and verify the exact addition separately from the baseline row hashes.

## Constitution Check

Admin-only provider routes verify ownership and CSRF. Keep OAuth state server-side, use only Microsoft endpoints, avoid logging provider payloads and test without real accounts. Reuse tokenized, keyboard-accessible dialogs and adaptive refresh. Record tests and failure evidence under logs.

## Project Structure

Backend API and service changes for #169, #171 and #172; frontend calendar dialogs, task editor, polling and job settings for #170–#172. Exercise mocked Graph integration, widget tests, browser workflows and upgrade gates.
