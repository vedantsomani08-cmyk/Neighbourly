"use strict";
const crypto = require("crypto");

// No 0/O/1/I/L so codes are easy to read out loud.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function newCode(db) {
  for (;;) {
    const bytes = crypto.randomBytes(8);
    let c = "";
    for (let i = 0; i < 8; i++) c += ALPHABET[bytes[i] % ALPHABET.length];
    if (!db.prepare("SELECT 1 FROM community_invites WHERE code = ?").get(c)) return c;
  }
}
function normalise(code) {
  return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16);
}
function migrate(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS community_invites (
    community_id INTEGER PRIMARY KEY REFERENCES communities(id) ON DELETE CASCADE,
    code TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`);
  const missing = db.prepare("SELECT id FROM communities WHERE id NOT IN (SELECT community_id FROM community_invites)").all();
  for (const c of missing) db.prepare("INSERT INTO community_invites (community_id, code) VALUES (?,?)").run(c.id, newCode(db));
}
module.exports = { migrate, newCode, normalise };
