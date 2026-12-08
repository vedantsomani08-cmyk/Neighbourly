"use strict";
const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
// Admin: give a user a temporary password (there is no email service to send reset links).
module.exports = function account(h) {
  const { db, auth, adminOnly, int } = h;
  const r = express.Router();
  const ABC = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const temp = () => { const b = crypto.randomBytes(10); let s = ""; for (let i = 0; i < 10; i++) s += ABC[b[i] % ABC.length]; return s; };
  r.post("/users/:id/reset-password", auth, adminOnly, (req, res) => {
    const u = db.prepare("SELECT id, email FROM users WHERE id = ?").get(int(req.params.id));
    if (!u) return res.status(404).json({ error: "User not found." });
    const password = temp();
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(bcrypt.hashSync(password, 10), u.id);
    res.json({ ok: true, email: u.email, password });
  });
  return r;
};
