const path = require('path');
const Database = require('better-sqlite3');

// All data is saved in one file. SQLite creates it on the first start.
const db = new Database(process.env.DB_FILE || path.join(__dirname, 'unimeet.db'));

// SQLite checks links between tables only when this is on
db.pragma('foreign_keys = ON');

// The password column stores a hash, never the real password
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    user_id  INTEGER PRIMARY KEY,
    name     TEXT NOT NULL,
    email    TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password TEXT NOT NULL,
    role     TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'staff'))
  )
`);

// slot_time is in UTC, for example "2027-01-11 08:00:00"
db.exec(`
  CREATE TABLE IF NOT EXISTS slots (
    slot_id   INTEGER PRIMARY KEY,
    title     TEXT NOT NULL,
    slot_time TEXT NOT NULL,
    room      TEXT NOT NULL,
    capacity  INTEGER NOT NULL CHECK (capacity > 0),
    booked    INTEGER NOT NULL DEFAULT 0 CHECK (booked BETWEEN 0 AND capacity),
    status    TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'cancelled'))
  )
`);

module.exports = db;
