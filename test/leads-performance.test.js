
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('leads list returns owner names and note counts for many leads', async () => {
  const { db, request, close } = await startTestServer();

  try {
    addUser(db, { id: 1, role: 'admin', team: 'sales' });

    const insertLead = db.prepare(`
      INSERT INTO leads (name, email, message, team, owner_id)
      VALUES (?, ?, ?, ?, ?)
    `);

    const insertNote = db.prepare(`
      INSERT INTO notes (lead_id, author_id, body)
      VALUES (?, ?, ?)
    `);

    for (let i = 1; i <= 200; i++) {
      const result = insertLead.run(
        `Lead ${i}`,
        `lead${i}@test.com`,
        'Test message',
        'sales',
        1,
      );

      insertNote.run(result.lastInsertRowid, 1, 'Test note');
    }

    const response = await request('/api/leads', { userId: 1 });

    assert.equal(response.status, 200);
    assert.equal(response.body.length, 200);
    assert.equal(response.body[0].owner_name, 'User 1');
    assert.equal(response.body[0].notes_count, 1);
  } finally {
    await close();
  }
});
