import { describe, expect, it } from 'vitest';
import {
  CreateShortcutSchema,
  UpdateShortcutSchema,
} from '../../src/services/appShortcutService.js';

describe('App Shortcut URL rules', () => {
  it.each([
    'http://router.lan',
    'https://plex.lan:32400/web',
    'smb://nas.lan/share',
    'rdp://desk.lan',
  ])('accepts %s', (url) => {
    expect(CreateShortcutSchema.safeParse({ name: 'S', url }).success).toBe(true);
  });

  it.each([
    'javascript:alert(1)',
    '  JAVASCRIPT:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,x',
    'vbscript:x',
  ])('rejects script-bearing URL %j on create and update', (url) => {
    expect(CreateShortcutSchema.safeParse({ name: 'S', url }).success).toBe(false);
    expect(UpdateShortcutSchema.safeParse({ url }).success).toBe(false);
  });
});
