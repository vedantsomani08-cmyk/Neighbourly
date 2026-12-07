"use strict";
// Usage: npm run make-admin -- you@example.com
const path = require("path");
process.env.DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
process.env.UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads");
process.env.JWT_SECRET = process.env.JWT_SECRET || "unused-here";
const { helpers } = require("./core");
const { db } = helpers();
const email = (process.argv[2] || "").trim().toLowerCase();
if (!email) { console.log("Usage: npm run make-admin -- you@example.com"); process.exit(1); }
const r = db.prepare("UPDATE users SET role = 'admin' WHERE email = ?").run(email);
console.log(r.changes ? `${email} is now an admin.` : `No user found with email ${email}. Sign up in the app first.`);
