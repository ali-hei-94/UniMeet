// The tests use their own server and their own temporary database.
// Your real unimeet.db is never changed.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');

const PORT = process.env.TEST_PORT || 3100;
const URL = `http://localhost:${PORT}`;
const PASSWORD = 'test-password';

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'unimeet-test-'));
process.env.DB_FILE = path.join(folder, 'test.db');
const db = require('../db');

let server;

async function startServer() {
  server = spawn(process.execPath, [path.join(__dirname, '..', 'app.js')], {
    env: { ...process.env, PORT, NODE_ENV: 'production' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((resolve, reject) => {
    server.stdout.once('data', resolve); // app.js prints a line when it is ready
    server.once('exit', () => reject(new Error(`The server did not start. Is port ${PORT} free?`)));
  });
}

async function stopServer() {
  if (server && server.exitCode === null) {
    const closed = new Promise((resolve) => server.once('exit', resolve));
    server.kill();
    await closed;
  }
  db.close();
  fs.rmSync(folder, { recursive: true, force: true });
}

function addStudents(count) {
  const hash = bcrypt.hashSync(PASSWORD, 10);
  const insert = db.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)');
  const emails = [];
  for (let i = 1; i <= count; i++) {
    emails.push(`student${i}@test.example`);
    insert.run(`Student ${i}`, emails[i - 1], hash);
  }
  return emails;
}

// Adds a slot for tomorrow and returns its id
function addSlot(title, capacity) {
  return db.prepare(`
    INSERT INTO slots (title, slot_time, room, capacity)
    VALUES (?, datetime('now', '+1 day'), 'B-204', ?)
  `).run(title, capacity).lastInsertRowid;
}

// Logs in and returns the session cookie
async function login(email) {
  const res = await fetch(`${URL}/login`, {
    method: 'POST',
    body: new URLSearchParams({ email, password: PASSWORD }),
    redirect: 'manual',
  });
  if (res.status !== 302) throw new Error(`Login failed for ${email} (${res.status})`);
  return res.headers.get('set-cookie').split(';')[0];
}

// Sends one booking and returns the status code
async function book(slotId, cookie) {
  const res = await fetch(`${URL}/slots/${slotId}/book`, {
    method: 'POST',
    headers: { cookie },
    redirect: 'manual',
  });
  await res.text();
  return res.status;
}

module.exports = { URL, db, startServer, stopServer, addStudents, addSlot, login, book };
