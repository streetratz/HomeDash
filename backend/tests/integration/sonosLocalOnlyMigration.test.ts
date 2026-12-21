/**
 * 079 (#71): migration 0037 removes Sonos cloud-mode state (mode switch, OAuth
 * client credentials, connected Sonos OAuth accounts) while keeping local data.
 */

import path from 'node:path';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { beforeAll, describe, expect, it } from 'vitest';

import { runMigrations } from '../../src/db/migrate.js';
import { getSqliteDb } from '../../src/db/sqlite.js';

const MIGRATIONS_DIR = path.resolve(__dirname, '../../drizzle');
const NOW = '2026-12-01T00:00:00.000Z';

function configKeys(provider: string): string[] {
  return getSqliteDb()
    .prepare('SELECT key FROM integration_configs WHERE provider = ? ORDER BY key')
    .pluck()
    .all(provider) as string[];
}

function oauthProviders(): string[] {
  return getSqliteDb()
    .prepare('SELECT provider FROM oauth_accounts ORDER BY provider')
    .pluck()
    .all() as string[];
}

describe('migration 0037: Sonos local-only', () => {
  beforeAll(() => {
    const raw = getSqliteDb();
    const migrations = readMigrationFiles({ migrationsFolder: MIGRATIONS_DIR });
    const sonosIndex = migrations.findIndex((migration) =>
      migration.sql.some((statement) => statement.includes("`provider` = 'sonos_mode'")),
    );
    if (sonosIndex < 1) throw new Error('Could not find migration 0037_sonos_local_only');

    // Build the schema as it was at migration 0036.
    raw.pragma('foreign_keys = OFF');
    for (const migration of migrations.slice(0, sonosIndex)) {
      for (const statement of migration.sql) raw.exec(statement);
    }
    raw.pragma('foreign_keys = ON');
    const previous = migrations[sonosIndex - 1]!;
    raw.exec(`
      CREATE TABLE __drizzle_migrations (
        id SERIAL PRIMARY KEY,
        hash TEXT NOT NULL,
        created_at NUMERIC
      );
    `);
    raw
      .prepare('INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)')
      .run(previous.hash, previous.folderMillis);

    raw.exec(`
      INSERT INTO users (id, username, display_name, role, password_hash, created_at, updated_at)
        VALUES ('user-1', 'admin', 'Admin', 'admin', 'x', '${NOW}', '${NOW}');
    `);
    const insertConfig = raw.prepare(
      `INSERT INTO integration_configs (provider, key, value, updated_at) VALUES (?, ?, ?, '${NOW}')`,
    );
    insertConfig.run('sonos_mode', 'mode', 'cloud');
    insertConfig.run('sonos', 'clientId', 'client-id');
    insertConfig.run('sonos', 'clientSecret', 'client-secret');
    insertConfig.run('sonos', 'redirectUri', 'https://dash.local/api/sonos/callback');
    insertConfig.run('sonos', 'account_labels', '{"sn:3":"Family"}');
    insertConfig.run('spotify', 'clientId', 'spotify-client');
    insertConfig.run('spotify', 'clientSecret', 'spotify-secret');

    const insertAccount = raw.prepare(
      `INSERT INTO oauth_accounts
        (id, user_id, provider, provider_account_id, access_token_enc, refresh_token_enc, created_at, updated_at)
       VALUES (?, 'user-1', ?, ?, 'enc', 'enc', '${NOW}', '${NOW}')`,
    );
    insertAccount.run('acct-sonos', 'sonos', 'household-1');
    insertAccount.run('acct-spotify', 'spotify', 'spotify-user');
    insertAccount.run('acct-google', 'google', 'google-user');

    runMigrations();
  });

  it('deletes the Sonos cloud/local mode switch', () => {
    expect(configKeys('sonos_mode')).toEqual([]);
  });

  it('deletes the Sonos OAuth client credentials but keeps account labels', () => {
    expect(configKeys('sonos')).toEqual(['account_labels']);
    expect(
      getSqliteDb()
        .prepare(
          "SELECT value FROM integration_configs WHERE provider = 'sonos' AND key = 'account_labels'",
        )
        .pluck()
        .get(),
    ).toBe('{"sn:3":"Family"}');
  });

  it("keeps other providers' integration configs", () => {
    expect(configKeys('spotify')).toEqual(['clientId', 'clientSecret']);
  });

  it('deletes Sonos OAuth accounts and keeps other providers', () => {
    expect(oauthProviders()).toEqual(['google', 'spotify']);
  });

  it('leaves no foreign-key violations', () => {
    expect(getSqliteDb().pragma('foreign_key_check')).toEqual([]);
  });
});
