const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'finance.db');

let db;

function getDB() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
  }
  return db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      email       TEXT UNIQUE NOT NULL,
      password    TEXT NOT NULL,
      role        TEXT NOT NULL CHECK(role IN ('viewer','analyst','admin')),
      status      TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive')),
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS financial_records (
      id          TEXT PRIMARY KEY,
      amount      REAL NOT NULL CHECK(amount > 0),
      type        TEXT NOT NULL CHECK(type IN ('income','expense')),
      category    TEXT NOT NULL,
      date        TEXT NOT NULL,
      notes       TEXT,
      created_by  TEXT NOT NULL REFERENCES users(id),
      deleted_at  TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);


  const count = db.prepare('SELECT COUNT(*) as c FROM users').get();
  if (count.c === 0) {
    const bcrypt = require('bcryptjs');
    const { v4: uuidv4 } = require('uuid');
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare(`
      INSERT INTO users (id, name, email, password, role)
      VALUES (?, 'Admin User', 'admin@finance.dev', ?, 'admin')
    `).run(uuidv4(), hash);

    const hash2 = bcrypt.hashSync('analyst123', 10);
    db.prepare(`
      INSERT INTO users (id, name, email, password, role)
      VALUES (?, 'Analyst User', 'analyst@finance.dev', ?, 'analyst')
    `).run(uuidv4(), hash2);

    const hash3 = bcrypt.hashSync('viewer123', 10);
    db.prepare(`
      INSERT INTO users (id, name, email, password, role)
      VALUES (?, 'Viewer User', 'viewer@finance.dev', ?, 'viewer')
    `).run(uuidv4(), hash3);
  }
}

module.exports = { getDB };
