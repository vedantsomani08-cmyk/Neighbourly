"use strict";
/**
 * Neighbourly server — one shared database for everyone.
 *   npm install
 *   npm start            -> http://localhost:3000
 */
// node:sqlite needs Node 22.13 or newer.
{
  const [maj, min] = process.versions.node.split(".").map(Number);
  if (maj < 22 || (maj === 22 && min < 13)) {
    console.error(`\n  Neighbourly needs Node.js 22.13 or newer (you have ${process.versions.node}).\n  Download the LTS version from https://nodejs.org and run this again.\n`);
    process.exit(1);
  }
}
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const http = require("http");

const ROOT = path.join(__dirname, "..");
const DATA_DIR = (process.env.DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data"));
process.env.UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(ROOT, "uploads");
fs.mkdirSync(DATA_DIR, { recursive: true });

// Persistent signing secret (generated once, stored next to the database).
if (!process.env.JWT_SECRET) {
  const f = path.join(DATA_DIR, ".jwt-secret");
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(48).toString("hex"), { mode: 0o600 });
  process.env.JWT_SECRET = fs.readFileSync(f, "utf8").trim();
}

const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");
const core = require("./core");
const h = core.helpers();
const { db, auth, visibleSql, str, verifyToken, setIo, online, UPLOAD_DIR } = h;
const { migrate } = require("./migrate");
migrate(db);

const app = express();
app.set("trust proxy", 1); // works behind a tunnel / reverse proxy
app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  next();
});

// --- tiny in-memory rate limiter for sign-in / sign-up (brute-force protection) ---
const hits = new Map();
function limit(max, windowMs) {
  return (req, res, next) => {
    const key = (req.headers["cf-connecting-ip"] || req.ip) + req.path;
    const now = Date.now();
    const rec = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (rec.length >= max) return res.status(429).json({ error: "Too many attempts. Please wait a few minutes and try again." });
    rec.push(now);
    hits.set(key, rec);
    next();
  };
}
setInterval(() => hits.clear(), 60 * 60 * 1000).unref();
app.use("/api/auth/login", limit(60, 10 * 60 * 1000));
app.use("/api/auth/register", limit(40, 60 * 60 * 1000));

// --- uploads + front-end ---
app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "7d", index: false, dotfiles: "deny" }));
app.use(express.static(path.join(ROOT, "public"), { index: "index.html", maxAge: 0 }));

// --- API ---
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.get("/api/search", auth, (req, res) => {
  const q = `%${str(req.query.q, 80)}%`;
  const v = visibleSql(req.user);
  res.json({
    communities: db.prepare("SELECT id, name, location, cover, privacy FROM communities WHERE name LIKE ? OR location LIKE ? LIMIT 8").all(q, q),
    posts: db.prepare(`SELECT p.id, p.title, p.category, p.status, c.name AS community_name FROM posts p JOIN communities c ON c.id = p.community_id WHERE ${v.sql} AND (p.title LIKE ? OR p.body LIKE ?) ORDER BY p.created_at DESC LIMIT 10`).all(...v.params, q, q),
    people: db.prepare("SELECT id, name, avatar, address FROM users WHERE is_banned = 0 AND name LIKE ? LIMIT 8").all(q),
    specialists: db.prepare(`SELECT s.id, s.name, s.profession, s.phone FROM specialists s JOIN communities c ON c.id = s.community_id WHERE ${v.sql} AND (s.name LIKE ? OR s.profession LIKE ?) LIMIT 8`).all(...v.params, q, q),
    help: db.prepare(`SELECT h.id, h.title, h.status FROM help_requests h JOIN communities c ON c.id = h.community_id WHERE ${v.sql} AND h.title LIKE ? LIMIT 8`).all(...v.params, q),
  });
});

const R = core.routers;
app.use("/api/communities", require("./invites")(h)); // invite links (must come before the generic community routes)
app.use("/api", R.auth());
app.use("/api/communities", R.communities());
app.use("/api/posts", R.posts());
app.use("/api", R.events());
app.use("/api", R.specialists());
app.use("/api", R.chat());
app.use("/api/admin", R.admin());

app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ error: "Image is too large (max 8 MB)." });
  if (err && err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
  if (!err || !err.message || /^SQLITE|constraint/i.test(err.message)) console.error(err);
  res.status(err && err.status ? err.status : 400).json({ error: (err && err.message) || "Something went wrong." });
});

// --- realtime (messages, notifications, typing, presence) ---
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true } });
setIo(io);

function peersOf(userId) {
  return db
    .prepare("SELECT DISTINCT b.user_id FROM conversation_members a JOIN conversation_members b ON b.conversation_id = a.conversation_id WHERE a.user_id = ? AND b.user_id != ?")
    .all(userId, userId)
    .map((r) => r.user_id);
}
io.use((socket, next) => {
  const u = verifyToken(socket.handshake.auth && socket.handshake.auth.token);
  if (!u) return next(new Error("unauthorized"));
  socket.user = u;
  next();
});
io.on("connection", (socket) => {
  const u = socket.user;
  socket.join(`user:${u.id}`);
  const n = (online.get(u.id) || 0) + 1;
  online.set(u.id, n);
  if (n === 1) peersOf(u.id).forEach((id) => io.to(`user:${id}`).emit("presence", { user_id: u.id, online: true }));

  socket.on("typing", (p) => {
    const cid = Number(p && p.conversation_id);
    if (!cid) return;
    const member = db.prepare("SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?").get(cid, u.id);
    if (!member) return;
    db.prepare("SELECT user_id FROM conversation_members WHERE conversation_id = ? AND user_id != ?")
      .all(cid, u.id)
      .forEach((r) => io.to(`user:${r.user_id}`).emit("typing", { conversation_id: cid, user_id: u.id, name: u.name, typing: !!p.typing }));
  });
  socket.on("disconnect", () => {
    const left = (online.get(u.id) || 1) - 1;
    if (left <= 0) {
      online.delete(u.id);
      try { db.prepare("UPDATE users SET last_seen = datetime('now') WHERE id = ?").run(u.id); } catch {}
      peersOf(u.id).forEach((id) => io.to(`user:${id}`).emit("presence", { user_id: u.id, online: false }));
    } else online.set(u.id, left);
  });
});

if (!db.prepare("SELECT COUNT(*) n FROM users").get().n && process.env.SEED_DEMO === "1") core.seed().seed();

const PORT = Number(process.env.PORT) || 3000;
server.on("error", (e) => {
  if (e.code === "EADDRINUSE") console.error(`\n  Port ${PORT} is already in use. Close the other Neighbourly window (or set PORT=3001) and try again.\n`);
  else console.error(e);
  process.exit(1);
});
server.listen(PORT, () => { // no host = reachable on both IPv4 and IPv6
  console.log(`\n  Neighbourly is running:  http://127.0.0.1:${PORT}`);
  console.log("  Keep this window open. Closing it stops the app.");
  console.log("  Data folder:", DATA_DIR);
  console.log("  Share it with friends using a tunnel — see README.md\n");
});
