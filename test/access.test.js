
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('sales manager can only see sales team leads', async () => {
  const { db, request, close } = await startTestServer();

  try {
    addUser(db, { id: 1, role: 'manager', team: 'sales' });

    const insertLead = db.prepare(`
      INSERT INTO leads (name, email, message, team)
      VALUES (?, ?, ?, ?)
    `);

    insertLead.run('Sales Lead', 'sales@test.com', 'Sales enquiry', 'sales');
    insertLead.run('Accounts Lead', 'accounts@test.com', 'Accounts enquiry', 'accounts');

    const response = await request('/api/leads', { userId: 1 });

    assert.equal(response.status, 200);
    assert.equal(response.body.length, 1);
    assert.equal(response.body[0].name, 'Sales Lead');
  } finally {
    await close();
  }
});
