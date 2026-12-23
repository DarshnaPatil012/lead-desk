
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

test('leads today count comes from the database', async () => {
  const { db, request, close } = await startTestServer({
    clock: () => new Date('2026-12-23T05:00:00.000Z'),
  });

  try {
    db.prepare(`
      INSERT INTO leads (name, email, message, created_at)
      VALUES (?, ?, ?, ?)
    `).run(
      'Test Customer',
      'customer@test.com',
      'Test enquiry',
      '2026-12-23T04:00:00.000Z',
    );

    const response = await request('/api/stats');

    assert.equal(response.status, 200);
    assert.equal(response.body.leadsToday, 1);
  } finally {
    await close();
  }
});
