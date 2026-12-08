const { createClient } = require('@libsql/client');
require('dotenv').config();

// Local file when no Turso URL is set, Turso cloud when it is
const db = createClient({
  url: process.env.TURSO_DATABASE_URL || 'file:db/local.sqlite',
  authToken: process.env.TURSO_AUTH_TOKEN,
});

// Turn on foreign keys for this connection and run the schema once
async function init() {
  await db.execute('PRAGMA foreign_keys = ON');
  const fs = require('fs');
  const path = require('path');
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  // Run each statement separately
  const statements = schema
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const sql of statements) {
    await db.execute(sql);
  }
}

module.exports = { db, init };