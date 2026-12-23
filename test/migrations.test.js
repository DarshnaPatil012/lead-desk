
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, mkdirSync, readdirSync, copyFileSync, rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, migrate } from '../server/db.js';

test('migration copies existing note body into content', () => {
  const migrationsDir = join(
    dirname(fileURLToPath(import.meta.url)),
    '../server/migrations',
  );

  const files = readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const latestMigration = files.at(-1);
  const tempDir = mkdtempSync(join(tmpdir(), 'lead-desk-test-'));
  const db = openDb();

  try {
    mkdirSync(join(tempDir, 'setup'));

    db.exec(`
      CREATE TABLE notes (
        id INTEGER PRIMARY KEY,
        body TEXT NOT NULL
      );
    `);

    db.prepare('INSERT INTO notes (body) VALUES (?)')
      .run('Original customer note');

    copyFileSync(
      join(migrationsDir, latestMigration),
      join(tempDir, latestMigration),
    );

    migrate(db, tempDir);

    const note = db.prepare(
      'SELECT body, content FROM notes WHERE id = 1',
    ).get();

    assert.equal(note.content, 'Original customer note');
  } finally {
    db.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});
