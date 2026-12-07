"use strict";
// Server modules extracted from the Neighbourly bundle (originally a Node/Express/SQLite server).
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const express = require("express");
const bcrypt = require("bcryptjs");
const sqlite = require("node:sqlite");

const dA = (A, g) => () => {
  try {
    return (g || A((g = { exports: {} }).exports, g), g.exports);
  } catch (I) {
    throw ((g = 0), I);
  }
};
const SQ = dA((a, m) => {
  m.exports = path;
});
const kQ = dA((a, m) => {
  m.exports = fs;
});
const aC = dA((a, m) => {
  m.exports = crypto;
});
const vB = dA((a, m) => {
  m.exports = jwt;
});
const WB = dA((a, m) => {
  m.exports = multer;
});
const XB = dA((a, m) => {
  m.exports = sqlite;
});
const XI = dA((a, m) => {
  m.exports = express;
});
const FC = dA((a, m) => {
  m.exports = bcrypt;
});

var wC = dA((wD, zB) => {
  var jB = SQ(),
    no = kQ(),
    No = process.emitWarning;
  process.emitWarning = (A, ...g) =>
    String(A).includes("SQLite") ? void 0 : No.call(process, A, ...g);
  var { DatabaseSync: Uo } = XB(),
    PB = process.env.DATA_DIR || jB.join("/app/server", "..", "data");
  no.mkdirSync(PB, { recursive: !0 });
  var tg = new Uo(jB.join(PB, "neighbourly.db"));
  tg.exec(
    "PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;",
  );
  tg.transaction =
    (A) =>
    (...g) => {
      tg.exec("BEGIN");
      try {
        let I = A(...g);
        return (tg.exec("COMMIT"), I);
      } catch (I) {
        throw (tg.exec("ROLLBACK"), I);
      }
    };
  tg.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  phone TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  address TEXT DEFAULT '',
  avatar TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user',          -- user | admin
  is_banned INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen TEXT
);

CREATE TABLE IF NOT EXISTS communities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  location TEXT DEFAULT '',
  cover TEXT DEFAULT '',
  privacy TEXT NOT NULL DEFAULT 'public',     -- public | private
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS community_members (
  community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',        -- owner | moderator | member
  status TEXT NOT NULL DEFAULT 'active',      -- active | pending
  joined_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (community_id, user_id)
);

CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'issue',         -- issue | discussion
  category TEXT NOT NULL DEFAULT 'other',
  title TEXT NOT NULL,
  body TEXT DEFAULT '',
  location TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',        -- open | in_progress | resolved
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS post_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  path TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS post_likes (
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS polls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  location TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',        -- open | closed
  final_option_id INTEGER,
  event_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS poll_options (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  starts_at TEXT NOT NULL,
  added_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS poll_votes (
  option_id INTEGER NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (option_id, user_id)
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  location TEXT DEFAULT '',
  starts_at TEXT NOT NULL,
  ends_at TEXT,
  post_id INTEGER REFERENCES posts(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS event_rsvps (
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'going',       -- going | maybe | not_going
  PRIMARY KEY (event_id, user_id)
);

CREATE TABLE IF NOT EXISTS specialists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  profession TEXT NOT NULL,
  phone TEXT NOT NULL,
  area TEXT DEFAULT '',
  description TEXT DEFAULT '',
  added_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS specialist_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  specialist_id INTEGER NOT NULL REFERENCES specialists(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (specialist_id, user_id)
);

CREATE TABLE IF NOT EXISTS help_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'other',
  urgency TEXT NOT NULL DEFAULT 'medium',     -- low | medium | high
  status TEXT NOT NULL DEFAULT 'open',        -- open | in_progress | completed | cancelled
  needed_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS help_volunteers (
  request_id INTEGER NOT NULL REFERENCES help_requests(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'offered',     -- offered | accepted
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (request_id, user_id)
);

CREATE TABLE IF NOT EXISTS conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,                         -- direct | group
  community_id INTEGER REFERENCES communities(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS conversation_members (
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_read_id INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  body TEXT DEFAULT '',
  image TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT DEFAULT '',
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL,                  -- post | comment | user | specialist | help
  target_id INTEGER NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',        -- open | resolved | dismissed
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_posts_comm ON posts(community_id, created_at);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, id);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_events_start ON events(starts_at);
`);
  zB.exports = tg;
});
var GI = dA((tD, EE) => {
  var dQ = SQ(),
    _B = kQ(),
    Lo = aC(),
    $B = vB(),
    AE = WB(),
    WI = wC(),
    eC = process.env.JWT_SECRET || "change-this-secret-in-production",
    JQ = process.env.UPLOAD_DIR || dQ.join("/app/server", "..", "uploads");
  _B.mkdirSync(JQ, { recursive: !0 });
  function Go(A) {
    return $B.sign({ id: A.id }, eC, { expiresIn: "30d" });
  }
  function IE(A) {
    try {
      let g = $B.verify(A, eC),
        I = WI.prepare("SELECT * FROM users WHERE id = ?").get(g.id);
      return !I || I.is_banned ? null : I;
    } catch {
      return null;
    }
  }
  function Mo(A, g, I) {
    let C = A.headers.authorization || "",
      i = C.startsWith("Bearer ") ? C.slice(7) : null,
      E = i && IE(i);
    if (!E) return g.status(401).json({ error: "Please sign in to continue." });
    ((A.user = E), I());
  }
  function ro(A, g, I) {
    if (A.user?.role !== "admin")
      return g.status(403).json({ error: "Admin access required." });
    I();
  }
  function So(A) {
    if (!A) return null;
    let { password_hash: g, ...I } = A;
    return I;
  }
  var ko = AE.diskStorage({
      destination: JQ,
      filename: (A, g, I) => {
        let C = (dQ.extname(g.originalname) || ".jpg")
          .toLowerCase()
          .replace(/[^.a-z0-9]/g, "");
        I(null, `${Date.now()}-${Lo.randomBytes(6).toString("hex")}${C}`);
      },
    }),
    Jo = AE({
      storage: ko,
      limits: { fileSize: 8 * 1024 * 1024, files: 6 },
      fileFilter: (A, g, I) => {
        /^image\/(jpeg|png|gif|webp|heic|heif)$/.test(g.mimetype)
          ? I(null, !0)
          : I(new Error("Only image files are allowed."));
      },
    }),
    Ko = (A) => (A ? `/uploads/${A.filename}` : "");
  function lo(A) {
    if (!A || !A.startsWith("/uploads/")) return;
    let g = dQ.join(JQ, dQ.basename(A));
    _B.promises.unlink(g).catch(() => {});
  }
  var cC = (A, g) =>
    WI.prepare(
      "SELECT * FROM community_members WHERE community_id = ? AND user_id = ?",
    ).get(A, g);
  function gE(A, g) {
    let I = cC(A, g.id);
    return !!I && I.status === "active";
  }
  function Yo(A, g) {
    if (g.role === "admin") return !0;
    let I = cC(A, g.id);
    return (
      !!I &&
      I.status === "active" &&
      (I.role === "owner" || I.role === "moderator")
    );
  }
  function Ho(A, g) {
    if (g.role === "admin") return !0;
    let I = WI.prepare("SELECT privacy FROM communities WHERE id = ?").get(A);
    return I ? I.privacy === "public" || gE(A, g) : !1;
  }
  function po(A, g = "c") {
    return A.role === "admin"
      ? { sql: "1=1", params: [] }
      : {
          sql: `(${g}.privacy = 'public' OR ${g}.id IN (SELECT community_id FROM community_members WHERE user_id = ? AND status = 'active'))`,
          params: [A.id],
        };
  }
  var uo = (A) =>
      WI.prepare(
        "SELECT community_id FROM community_members WHERE user_id = ? AND status = 'active'",
      )
        .all(A)
        .map((g) => g.community_id),
    tC = null,
    QE = new Map();
  function mo(A) {
    tC = A;
  }
  function CE(A, g, I) {
    tC && tC.to(`user:${A}`).emit(g, I);
  }
  function fo(A) {
    return (QE.get(A) || 0) > 0;
  }
  function BE(A, { actorId: g = null, type: I, message: C, link: i = "" }) {
    if (!A || A === g) return;
    let E = WI.prepare(
        "INSERT INTO notifications (user_id, actor_id, type, message, link) VALUES (?,?,?,?,?)",
      ).run(A, g, I, C, i),
      s = WI.prepare(
        `SELECT n.*, u.name AS actor_name, u.avatar AS actor_avatar FROM notifications n
              LEFT JOIN users u ON u.id = n.actor_id WHERE n.id = ?`,
      ).get(E.lastInsertRowid);
    CE(A, "notification", s);
  }
  function bo(A, g, I) {
    WI.prepare(
      "SELECT user_id FROM community_members WHERE community_id = ? AND status = 'active'",
    )
      .all(A)
      .map((i) => i.user_id)
      .filter((i) => i !== I)
      .forEach((i) => BE(i, g));
  }
  var xo = (A) => (g, I, C) => {
      try {
        let i = A(g, I, C);
        i && typeof i.catch == "function" && i.catch(C);
      } catch (i) {
        C(i);
      }
    },
    qo = (A, g = 5e3) => (A == null ? "" : String(A).trim().slice(0, g)),
    To = (A) => {
      let g = parseInt(A, 10);
      return Number.isFinite(g) ? g : null;
    };
  EE.exports = {
    db: WI,
    JWT_SECRET: eC,
    UPLOAD_DIR: JQ,
    signToken: Go,
    verifyToken: IE,
    auth: Mo,
    adminOnly: ro,
    publicUser: So,
    upload: Jo,
    fileUrl: Ko,
    removeUpload: lo,
    membership: cC,
    isMember: gE,
    canModerate: Yo,
    canView: Ho,
    visibleSql: po,
    myCommunityIds: uo,
    setIo: mo,
    emitToUser: CE,
    online: QE,
    isOnline: fo,
    notify: BE,
    notifyCommunity: bo,
    asyncH: xo,
    str: qo,
    int: To,
  };
});
var sE = dA((cD, lQ) => {
  var KQ = SQ(),
    RC = kQ();
  if (lQ === void 0 && process.argv.includes("--reset")) {
    let A = process.env.DATA_DIR || KQ.join("/app/server", "..", "data");
    (["neighbourly.db", "neighbourly.db-wal", "neighbourly.db-shm"].forEach(
      (g) => {
        try {
          RC.unlinkSync(KQ.join(A, g));
        } catch {}
      },
    ),
      console.log("Database reset."));
  }
  function oE() {
    let A = FC(),
      g = wC(),
      { UPLOAD_DIR: I } = GI();
    if (g.prepare("SELECT COUNT(*) n FROM users").get().n) {
      console.log("Database already has data \u2014 skipping seed.");
      return;
    }
    let C = (j) => String(j).padStart(2, "0"),
      i = (j) =>
        `${j.getFullYear()}-${C(j.getMonth() + 1)}-${C(j.getDate())}T${C(j.getHours())}:${C(j.getMinutes())}`,
      E = (j, gA = 10, QA = 0) => {
        let oA = new Date();
        return (oA.setDate(oA.getDate() + j), oA.setHours(gA, QA, 0, 0), i(oA));
      },
      s = (j) =>
        new Date(Date.now() - j * 36e5)
          .toISOString()
          .replace("T", " ")
          .slice(0, 19),
      a = (j, gA, QA, oA, lA) => {
        let uA = `seed-${j}.svg`;
        return (
          RC.writeFileSync(
            KQ.join(I, uA),
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${gA}"/><stop offset="1" stop-color="${QA}"/></linearGradient></defs>
<rect width="800" height="500" fill="url(#g)"/><circle cx="650" cy="90" r="160" fill="#fff" opacity=".08"/><circle cx="90" cy="460" r="200" fill="#fff" opacity=".06"/>
<g transform="translate(400 215)" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">${lA}</g>
<text x="400" y="420" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="600" fill="#fff" opacity=".95">${oA}</text></svg>`,
          ),
          `/uploads/${uA}`
        );
      },
      e = a(
        "garbage",
        "#16a34a",
        "#065f46",
        "Overflowing bins near Gate 2",
        '<path d="M-70 -40h140M-50 -40l10 120h80l10-120M-25 -40v-25h50v25M-20 0v50M20 0v50"/>',
      ),
      h = a(
        "streetlight",
        "#1e293b",
        "#4338ca",
        "Streetlight out on Lane 4",
        '<path d="M-20 110V-80q0-30 30-30h50"/><path d="M60 -110l20 30h-40z"/><path d="M-50 110h60"/>',
      ),
      M = a(
        "water",
        "#0284c7",
        "#1e3a8a",
        "Pipe leaking by the park",
        '<path d="M0 -90C30 -40 55 -5 55 30a55 55 0 0 1-110 0c0-35 25-70 55-120z"/>',
      ),
      J = a(
        "road",
        "#a16207",
        "#7c2d12",
        "Pothole on main road",
        '<path d="M-90 100L-30 -100M90 100L30 -100M0 -80v30M0 -10v30M0 60v30"/><ellipse cx="-30" cy="60" rx="30" ry="12"/>',
      ),
      d = (j, gA, QA, oA) => {
        let lA = `seed-cover-${j}.svg`,
          uA = [
            [40, 150, 70],
            [120, 110, 60],
            [190, 170, 80],
            [280, 130, 55],
            [345, 90, 70],
            [425, 160, 60],
            [495, 120, 75],
            [580, 175, 55],
            [645, 105, 70],
            [725, 140, 60],
            [795, 95, 80],
            [885, 165, 55],
            [950, 125, 70],
            [1030, 150, 60],
            [1100, 110, 70],
          ],
          WA = (rA, x, qA, yI) => {
            let Cg = "";
            for (let sI = x + 14; sI < 282; sI += 22)
              for (let dg = rA + 10; dg < rA + qA - 12; dg += 18)
                Cg += `<rect x="${dg}" y="${sI}" width="8" height="10" rx="1.5" fill="#fff" opacity="${(dg * 7 + sI * 3) % 5 ? 0.22 : 0.55}"/>`;
            return Cg;
          },
          PA = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${gA}"/><stop offset="1" stop-color="${QA}"/></linearGradient></defs>
<rect width="1200" height="300" fill="url(#s)"/><circle cx="980" cy="70" r="38" fill="#fff" opacity=".25"/>
${uA.map(([rA, x, qA]) => `<rect x="${rA}" y="${x}" width="${qA}" height="${300 - x}" rx="4" fill="#0b1f2a" opacity=".35"/>${WA(rA, x, qA)}`).join("")}
${oA ? [60, 260, 520, 760, 1e3].map((rA) => `<circle cx="${rA}" cy="262" r="26" fill="#14532d" opacity=".55"/><rect x="${rA - 3}" y="270" width="6" height="30" fill="#14532d" opacity=".6"/>`).join("") : ""}
<rect y="288" width="1200" height="12" fill="#0b1f2a" opacity=".4"/></svg>`;
        return (RC.writeFileSync(KQ.join(I, lA), PA), `/uploads/${lA}`);
      },
      T = d("green-valley", "#2dd4bf", "#0f766e", !0),
      z = d("sunrise", "#fbbf24", "#ea580c", !1),
      UA = d("lakeview", "#60a5fa", "#4338ca", !0),
      RA = A.hashSync("password123", 10),
      NA = [
        [
          "Admin",
          "admin@neighbourly.app",
          "admin",
          "+91 98000 00001",
          "Platform administrator",
          "Office, Block A",
        ],
        [
          "Priya Sharma",
          "priya@example.com",
          "user",
          "+91 98200 11111",
          "Teacher, gardening enthusiast and secretary of the residents' welfare association.",
          "A-302, Green Valley",
        ],
        [
          "Rahul Mehta",
          "rahul@example.com",
          "user",
          "+91 98200 22222",
          "Software engineer. Happy to help with anything tech!",
          "B-105, Green Valley",
        ],
        [
          "Anita Desai",
          "anita@example.com",
          "user",
          "+91 98200 33333",
          "Retired doctor. Loves morning walks and community events.",
          "C-001, Green Valley",
        ],
        [
          "Vikram Singh",
          "vikram@example.com",
          "user",
          "+91 98200 44444",
          "Runs the weekend cleanliness drive.",
          "A-501, Green Valley",
        ],
        [
          "Sara Khan",
          "sara@example.com",
          "user",
          "+91 98200 55555",
          "New to the neighbourhood \u2014 say hi!",
          "Tower 2, Sunrise Apartments",
        ],
      ],
      bA = g.prepare(
        "INSERT INTO users (name, email, password_hash, role, phone, bio, address, created_at) VALUES (?,?,?,?,?,?,?,?)",
      ),
      AI = NA.map(
        (j, gA) =>
          bA.run(j[0], j[1], RA, j[2], j[3], j[4], j[5], s(24 * (30 - gA)))
            .lastInsertRowid,
      ),
      [jA, BA, iA, u, K, Z] = AI,
      G = {
        "Green Valley Society": T,
        "Sunrise Apartments": z,
        "Lakeview Walkers & Parents": UA,
      },
      U = (j, gA, QA, oA, lA, uA) => {
        let WA = g
            .prepare(
              "INSERT INTO communities (name, description, location, privacy, created_by, created_at, cover) VALUES (?,?,?,?,?,?,?)",
            )
            .run(j, gA, QA, oA, lA, s(600), G[j] || "").lastInsertRowid,
          PA = g
            .prepare(
              "INSERT INTO conversations (type, community_id) VALUES ('group', ?)",
            )
            .run(WA).lastInsertRowid;
        return (
          [[lA, "owner"], ...uA].forEach(([rA, x]) => {
            (g
              .prepare(
                "INSERT INTO community_members (community_id, user_id, role, status) VALUES (?,?,?,'active')",
              )
              .run(WA, rA, x),
              g
                .prepare(
                  "INSERT INTO conversation_members (conversation_id, user_id) VALUES (?,?)",
                )
                .run(PA, rA));
          }),
          { cid: WA, conv: PA }
        );
      },
      F = U(
        "Green Valley Society",
        "A friendly gated society of 240 homes. Report issues, plan clean-up drives and look out for each other.",
        "Sector 21, Pune",
        "public",
        BA,
        [
          [iA, "member"],
          [u, "moderator"],
          [K, "member"],
          [jA, "member"],
        ],
      ),
      w = U(
        "Sunrise Apartments",
        "Private group for Sunrise Apartments residents \u2014 maintenance, notices and neighbourly help.",
        "Baner Road, Pune",
        "private",
        Z,
        [[iA, "member"]],
      ),
      c = U(
        "Lakeview Walkers & Parents",
        "Morning walkers, parents and pet owners around Lakeview park.",
        "Lakeview Park, Pune",
        "public",
        u,
        [
          [BA, "member"],
          [Z, "member"],
        ],
      );
    g.prepare(
      "INSERT INTO community_members (community_id, user_id, status) VALUES (?,?,'pending')",
    ).run(w.cid, K);
    let L = (j, gA, QA, oA, lA, uA, WA, PA, rA, x = []) => {
        let qA = g
          .prepare(
            "INSERT INTO posts (community_id, user_id, type, category, title, body, location, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
          )
          .run(j, gA, QA, oA, lA, uA, WA, PA, s(rA), s(rA)).lastInsertRowid;
        return (
          x.forEach((yI) =>
            g
              .prepare("INSERT INTO post_images (post_id, path) VALUES (?,?)")
              .run(qA, yI),
          ),
          qA
        );
      },
      l = L(
        F.cid,
        K,
        "issue",
        "garbage",
        "Garbage bins overflowing near Gate 2",
        "The bins near Gate 2 haven't been cleared for 3 days and stray dogs are scattering waste across the road. Can we organise a clean-up and also talk to the municipal contractor?",
        "Gate 2, near the bus stop",
        "open",
        5,
        [e],
      ),
      _ = L(
        F.cid,
        iA,
        "issue",
        "streetlight",
        "Streetlight not working on Lane 4",
        "It's completely dark after 7 pm on Lane 4 \u2014 not safe for kids and elderly walkers. Pole number GV-L4-07.",
        "Lane 4, pole GV-L4-07",
        "in_progress",
        30,
        [h],
      ),
      b = L(
        F.cid,
        u,
        "issue",
        "water",
        "Water pipe leaking beside the children's park",
        "Clean water has been leaking from the main line next to the park for two days. Lots of water being wasted.",
        "Children's park, east side",
        "open",
        50,
        [M],
      );
    L(
      F.cid,
      BA,
      "discussion",
      "general",
      "Ideas for Diwali celebration this year?",
      "Let's plan a community celebration! Share your ideas \u2014 potluck, rangoli competition, kids' games?",
      "",
      "open",
      70,
    );
    let IA = L(
      F.cid,
      BA,
      "issue",
      "roads",
      "Large pothole on the main approach road",
      "Two scooters slipped here last week. We've emailed the ward office \u2014 adding photos for the record.",
      "Main road, 50m from Gate 1",
      "resolved",
      200,
      [J],
    );
    (L(
      c.cid,
      Z,
      "issue",
      "parks",
      "Broken swing in Lakeview park",
      "One of the swings has a broken chain. Kids are still using it \u2014 needs fixing soon.",
      "Lakeview Park play area",
      "open",
      12,
    ),
      L(
        w.cid,
        Z,
        "issue",
        "electricity",
        "Lift in Tower 2 stops between floors",
        "Happened twice this week. Please avoid using it alone until the technician checks it.",
        "Tower 2",
        "open",
        8,
      ));
    let O = (j, gA) =>
      gA.forEach((QA) =>
        g
          .prepare("INSERT INTO post_likes (post_id, user_id) VALUES (?,?)")
          .run(j, QA),
      );
    (O(l, [BA, iA, u]),
      O(_, [BA, K]),
      O(b, [iA, K, BA]),
      O(IA, [iA, u, K, jA]));
    let W = (j, gA, QA, oA) =>
      g
        .prepare(
          "INSERT INTO comments (post_id, user_id, body, created_at) VALUES (?,?,?,?)",
        )
        .run(j, gA, QA, s(oA));
    (W(
      l,
      BA,
      "I've called the contractor \u2014 they say the truck broke down. Let's do a quick clean-up ourselves this weekend?",
      4,
    ),
      W(l, u, "Count me in. I can bring gloves and bags for everyone.", 3),
      W(
        _,
        K,
        "Complaint raised with MSEB, ticket #48213. They said within 48 hours.",
        20,
      ),
      W(
        b,
        iA,
        "I know a good plumber, adding him to the specialists list.",
        40,
      ),
      W(
        IA,
        K,
        "Fixed! The ward office patched it this morning. Great teamwork everyone \u{1F64C}",
        150,
      ));
    let xA = g
        .prepare(
          "INSERT INTO polls (community_id, post_id, created_by, title, description, location) VALUES (?,?,?,?,?,?)",
        )
        .run(
          F.cid,
          l,
          K,
          "Gate 2 clean-up drive",
          "Bring gloves if you have them. Bags and refreshments provided.",
          "Gate 2",
        ).lastInsertRowid,
      II = (j, gA) => {
        let QA = g
          .prepare(
            "INSERT INTO poll_options (poll_id, starts_at, added_by) VALUES (?,?,?)",
          )
          .run(xA, j, K).lastInsertRowid;
        gA.forEach((oA) =>
          g
            .prepare("INSERT INTO poll_votes (option_id, user_id) VALUES (?,?)")
            .run(QA, oA),
        );
      };
    (II(E(6, 8), [K, BA, u]), II(E(7, 9), [K, iA]), II(E(7, 17), [u]));
    let OA = (j, gA, QA, oA, lA, uA, WA, PA = null) => {
      let rA = g
        .prepare(
          "INSERT INTO events (community_id, created_by, title, description, location, starts_at, post_id) VALUES (?,?,?,?,?,?,?)",
        )
        .run(j, gA, QA, oA, lA, uA, PA).lastInsertRowid;
      WA.forEach(([x, qA]) =>
        g
          .prepare(
            "INSERT INTO event_rsvps (event_id, user_id, status) VALUES (?,?,?)",
          )
          .run(rA, x, qA),
      );
    };
    (OA(
      F.cid,
      BA,
      "Monthly residents' meeting",
      "Agenda: maintenance budget, security staffing, Diwali plans.",
      "Clubhouse hall",
      E(3, 18, 30),
      [
        [BA, "going"],
        [u, "going"],
        [iA, "maybe"],
      ],
    ),
      OA(
        F.cid,
        u,
        "Free health check-up camp",
        "BP, sugar and eye check-up for senior citizens.",
        "Clubhouse",
        E(10, 9),
        [
          [u, "going"],
          [K, "going"],
        ],
      ),
      OA(
        F.cid,
        iA,
        "Streetlight repair follow-up",
        "Meeting the MSEB lineman at Lane 4.",
        "Lane 4",
        E(1, 11),
        [[iA, "going"]],
        _,
      ),
      OA(
        c.cid,
        u,
        "Sunday tree plantation",
        "Let's plant 50 saplings around the lake.",
        "Lakeview Park main gate",
        E(14, 7),
        [
          [u, "going"],
          [Z, "going"],
        ],
      ),
      OA(
        F.cid,
        K,
        "Kids' drawing competition",
        "Theme: My green neighbourhood.",
        "Central lawn",
        E(-4, 16),
        [[K, "going"]],
      ));
    let EA = (j, gA, QA, oA, lA, uA, WA, PA) => {
      let rA = g
        .prepare(
          "INSERT INTO specialists (community_id, name, profession, phone, area, description, added_by) VALUES (?,?,?,?,?,?,?)",
        )
        .run(j, QA, oA, lA, uA, WA, gA).lastInsertRowid;
      PA.forEach(([x, qA, yI]) =>
        g
          .prepare(
            "INSERT INTO specialist_reviews (specialist_id, user_id, rating, comment) VALUES (?,?,?,?)",
          )
          .run(rA, x, qA, yI),
      );
    };
    (EA(
      F.cid,
      iA,
      "Ramesh Patil",
      "Plumber",
      "+91 98765 43210",
      "Sector 21 & nearby",
      "Quick, honest pricing. Fixes leaks, fittings, geysers.",
      [
        [iA, 5, "Fixed our kitchen leak in 30 minutes!"],
        [u, 4, "Good work, slightly late."],
      ],
    ),
      EA(
        F.cid,
        BA,
        "Suresh Kumar",
        "Electrician",
        "+91 98765 12345",
        "Green Valley",
        "Wiring, inverter installation, fan & light repairs.",
        [[BA, 5, "Very professional and safe work."]],
      ),
      EA(
        F.cid,
        K,
        "Imran Shaikh",
        "Carpenter",
        "+91 99887 76655",
        "Pune West",
        "Furniture repairs, modular kitchens, door fixes.",
        [[K, 4, "Neat finish on our wardrobe."]],
      ),
      EA(
        F.cid,
        u,
        "Color Pro Painters",
        "Painter",
        "+91 90000 22334",
        "All Pune",
        "Interior & exterior painting, waterproofing.",
        [],
      ),
      EA(
        c.cid,
        Z,
        "Meena Joshi",
        "House Help",
        "+91 91234 56780",
        "Lakeview",
        "Cooking and cleaning, mornings available.",
        [[Z, 5, "Reliable and kind."]],
      ),
      EA(
        F.cid,
        BA,
        "CoolAir Services",
        "AC Technician",
        "+91 98111 22233",
        "Sector 18-24",
        "AC servicing, gas refill, installation.",
        [[iA, 3, "Okay service, call ahead."]],
      ));
    let Sg = (j, gA, QA, oA, lA, uA, WA, PA, rA = []) => {
      let x = g
        .prepare(
          "INSERT INTO help_requests (community_id, user_id, title, description, category, urgency, status, created_at) VALUES (?,?,?,?,?,?,?,?)",
        )
        .run(j, gA, QA, oA, lA, uA, WA, s(PA)).lastInsertRowid;
      rA.forEach(([qA, yI, Cg]) =>
        g
          .prepare(
            "INSERT INTO help_volunteers (request_id, user_id, message, status) VALUES (?,?,?,?)",
          )
          .run(x, qA, yI, Cg),
      );
    };
    (Sg(
      F.cid,
      u,
      "Need someone to pick up medicines from the pharmacy",
      "My knee is acting up. Need medicines from Apollo pharmacy on Main Street \u2014 I'll pay online.",
      "errands",
      "high",
      "open",
      2,
      [[iA, "I'm heading out at 6, can pick them up.", "offered"]],
    ),
      Sg(
        F.cid,
        BA,
        "Borrow a ladder for a day",
        "Need a 6-ft ladder to clean the ceiling fans. Will return the same evening!",
        "borrow",
        "low",
        "open",
        20,
      ),
      Sg(
        F.cid,
        iA,
        "Help moving a sofa to the 3rd floor",
        "Lift is too small \u2014 need two people for 15 minutes on Saturday morning.",
        "moving",
        "medium",
        "in_progress",
        40,
        [[K, "Happy to help!", "accepted"]],
      ),
      Sg(
        c.cid,
        Z,
        "Recommend a good maths tutor for Class 8",
        "Looking for a home tutor near Lakeview, 3 days a week.",
        "advice",
        "low",
        "open",
        60,
      ));
    let JI = (j, gA, QA, oA) =>
      g
        .prepare(
          "INSERT INTO messages (conversation_id, user_id, body, created_at) VALUES (?,?,?,?)",
        )
        .run(j, gA, QA, s(oA));
    (JI(
      F.conv,
      BA,
      "Good morning everyone! Reminder: water supply will be off from 2\u20134 pm today for tank cleaning.",
      6,
    ),
      JI(F.conv, iA, "Thanks for the heads-up Priya \u{1F44D}", 5.8),
      JI(
        F.conv,
        u,
        "Has anyone seen a brown labrador near Block C? Our neighbour's dog is missing.",
        3,
      ),
      JI(F.conv, K, "I saw one near the park gate 10 mins ago!", 2.9));
    let kg = g
      .prepare("INSERT INTO conversations (type) VALUES ('direct')")
      .run().lastInsertRowid;
    (g
      .prepare(
        "INSERT INTO conversation_members (conversation_id, user_id) VALUES (?,?), (?,?)",
      )
      .run(kg, BA, kg, iA),
      JI(
        kg,
        iA,
        "Hi Priya, can I borrow the society projector for the meeting?",
        10,
      ),
      JI(
        kg,
        BA,
        "Of course! It's in the clubhouse cupboard, key is with security.",
        9.5,
      ));
    let KI = (j, gA, QA, oA, lA, uA) =>
      g
        .prepare(
          "INSERT INTO notifications (user_id, actor_id, type, message, link, created_at) VALUES (?,?,?,?,?,?)",
        )
        .run(j, gA, QA, oA, lA, s(uA));
    (KI(
      BA,
      K,
      "poll",
      'Vikram Singh wants to organise "Gate 2 clean-up drive" \u2014 vote for a date',
      `#/post/${l}`,
      4.5,
    ),
      KI(
        BA,
        u,
        "comment",
        'Anita Desai commented on "Garbage bins overflowing near Gate 2"',
        `#/post/${l}`,
        3,
      ),
      KI(
        Z,
        K,
        "join_request",
        "Vikram Singh requested to join Sunrise Apartments",
        `#/c/${w.cid}/members`,
        7,
      ),
      KI(
        u,
        iA,
        "volunteer",
        'Rahul Mehta offered to help with "Need someone to pick up medicines from the pharmacy"',
        "#/help/1",
        1.5,
      ),
      g
        .prepare(
          "INSERT INTO reports (reporter_id, target_type, target_id, reason) VALUES (?,?,?,?)",
        )
        .run(iA, "specialist", 6, "Phone number seems incorrect."),
      console.log(
        "Seeded demo data. Log in with priya@example.com / password123 (admin: admin@neighbourly.app / password123)",
      ));
  }
  lQ.exports = { seed: oE };
  lQ === void 0 && oE();
});
var cE = dA((RD, eE) => {
  var jI = XI().Router(),
    YQ = FC(),
    {
      db: VA,
      signToken: aE,
      auth: AQ,
      publicUser: HQ,
      upload: Vo,
      fileUrl: vo,
      removeUpload: Oo,
      isOnline: wE,
      visibleSql: Wo,
      str: MI,
      int: Zo,
      asyncH: tE,
    } = GI();
  jI.post(
    "/auth/register",
    tE((A, g) => {
      let I = MI(A.body.name, 80),
        C = MI(A.body.email, 120).toLowerCase(),
        i = String(A.body.password || "");
      if (!I || !C || !i)
        return g
          .status(400)
          .json({ error: "Name, email and password are required." });
      if (!/^\S+@\S+\.\S+$/.test(C))
        return g.status(400).json({ error: "Please enter a valid email." });
      if (i.length < 6)
        return g
          .status(400)
          .json({ error: "Password must be at least 6 characters." });
      if (VA.prepare("SELECT 1 FROM users WHERE email = ?").get(C))
        return g
          .status(409)
          .json({ error: "An account with this email already exists." });
      let E = YQ.hashSync(i, 10),
        s = VA.prepare(
          "INSERT INTO users (name, email, password_hash, phone, address) VALUES (?,?,?,?,?)",
        ).run(I, C, E, MI(A.body.phone, 30), MI(A.body.address, 200)),
        a = VA.prepare("SELECT * FROM users WHERE id = ?").get(
          s.lastInsertRowid,
        );
      g.json({ token: aE(a), user: HQ(a) });
    }),
  );
  jI.post(
    "/auth/login",
    tE((A, g) => {
      let I = MI(A.body.email, 120).toLowerCase(),
        C = VA.prepare("SELECT * FROM users WHERE email = ?").get(I);
      if (!C || !YQ.compareSync(String(A.body.password || ""), C.password_hash))
        return g.status(401).json({ error: "Incorrect email or password." });
      if (C.is_banned)
        return g
          .status(403)
          .json({
            error: "This account has been suspended by an administrator.",
          });
      g.json({ token: aE(C), user: HQ(C) });
    }),
  );
  jI.get("/auth/me", AQ, (A, g) => {
    let I = VA.prepare(
      "SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND is_read = 0",
    ).get(A.user.id).n;
    g.json({ user: HQ(A.user), unreadNotifications: I });
  });
  jI.put("/auth/password", AQ, (A, g) => {
    let { current: I, next: C } = A.body;
    if (!YQ.compareSync(String(I || ""), A.user.password_hash))
      return g.status(400).json({ error: "Current password is incorrect." });
    if (String(C || "").length < 6)
      return g
        .status(400)
        .json({ error: "New password must be at least 6 characters." });
    (VA.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
      YQ.hashSync(String(C), 10),
      A.user.id,
    ),
      g.json({ ok: !0 }));
  });
  jI.get("/users", AQ, (A, g) => {
    let I = `%${MI(A.query.q, 60)}%`,
      C = VA.prepare(
        `SELECT id, name, avatar, address, bio FROM users
    WHERE is_banned = 0 AND (name LIKE ? OR address LIKE ?) ORDER BY name LIMIT 30`,
      ).all(I, I);
    g.json(C.map((i) => ({ ...i, online: wE(i.id) })));
  });
  jI.get("/users/:id", AQ, (A, g) => {
    let I = VA.prepare(
      "SELECT id, name, email, phone, bio, address, avatar, role, created_at, last_seen FROM users WHERE id = ?",
    ).get(Zo(A.params.id));
    if (!I) return g.status(404).json({ error: "User not found." });
    let C = Wo(A.user),
      i = VA.prepare(
        `SELECT c.id, c.name, c.cover, m.role FROM community_members m
    JOIN communities c ON c.id = m.community_id WHERE m.user_id = ? AND m.status = 'active' AND ${C.sql}`,
      ).all(I.id, ...C.params),
      E = {
        posts: VA.prepare("SELECT COUNT(*) n FROM posts WHERE user_id = ?").get(
          I.id,
        ).n,
        resolved: VA.prepare(
          "SELECT COUNT(*) n FROM posts WHERE user_id = ? AND status = 'resolved'",
        ).get(I.id).n,
        helped: VA.prepare(
          "SELECT COUNT(*) n FROM help_volunteers WHERE user_id = ? AND status = 'accepted'",
        ).get(I.id).n,
        recommendations: VA.prepare(
          "SELECT COUNT(*) n FROM specialists WHERE added_by = ?",
        ).get(I.id).n,
      };
    (!VA.prepare(
      `SELECT 1 FROM community_members a JOIN community_members b ON a.community_id = b.community_id
    WHERE a.user_id = ? AND b.user_id = ? AND a.status='active' AND b.status='active'`,
    ).get(A.user.id, I.id) &&
      A.user.id !== I.id &&
      A.user.role !== "admin" &&
      ((I.email = ""), (I.phone = "")),
      g.json({ ...I, online: wE(I.id), communities: i, stats: E }));
  });
  jI.put("/users/me", AQ, Vo.single("avatar"), (A, g) => {
    let I = A.user,
      C = {
        name: (A.body.name !== void 0 && MI(A.body.name, 80)) || I.name,
        phone: A.body.phone !== void 0 ? MI(A.body.phone, 30) : I.phone,
        bio: A.body.bio !== void 0 ? MI(A.body.bio, 500) : I.bio,
        address:
          A.body.address !== void 0 ? MI(A.body.address, 200) : I.address,
        avatar: I.avatar,
      };
    (A.file && (Oo(I.avatar), (C.avatar = vo(A.file))),
      VA.prepare(
        "UPDATE users SET name=@name, phone=@phone, bio=@bio, address=@address, avatar=@avatar WHERE id=@id",
      ).run({ ...C, id: I.id }),
      g.json(HQ(VA.prepare("SELECT * FROM users WHERE id = ?").get(I.id))));
  });
  eE.exports = jI;
});
var NE = dA((hD, nE) => {
  var tI = XI().Router(),
    {
      db: FA,
      auth: SI,
      upload: FE,
      fileUrl: RE,
      removeUpload: Xo,
      membership: pg,
      canModerate: IQ,
      notify: hC,
      emitToUser: jo,
      isOnline: Po,
      str: eg,
      int: rI,
      asyncH: zo,
    } = GI(),
    yC = (A) =>
      FA.prepare(
        "SELECT id FROM conversations WHERE type = 'group' AND community_id = ?",
      ).get(A);
  function hE(A, g) {
    let I = yC(A);
    I &&
      FA.prepare(
        "INSERT OR IGNORE INTO conversation_members (conversation_id, user_id) VALUES (?,?)",
      ).run(I.id, g);
  }
  function yE(A, g) {
    let I = yC(A);
    I &&
      FA.prepare(
        "DELETE FROM conversation_members WHERE conversation_id = ? AND user_id = ?",
      ).run(I.id, g);
  }
  var pQ = `SELECT c.*,
  (SELECT COUNT(*) FROM community_members m WHERE m.community_id = c.id AND m.status = 'active') AS member_count,
  (SELECT COUNT(*) FROM posts p WHERE p.community_id = c.id) AS post_count,
  (SELECT COUNT(*) FROM posts p WHERE p.community_id = c.id AND p.type='issue' AND p.status != 'resolved') AS open_issues,
  me.status AS my_status, me.role AS my_role
  FROM communities c LEFT JOIN community_members me ON me.community_id = c.id AND me.user_id = ?`;
  tI.get("/", SI, (A, g) => {
    let I = `%${eg(A.query.q, 60)}%`,
      C = `${pQ} WHERE (c.name LIKE ? OR c.location LIKE ? OR c.description LIKE ?)`;
    (A.query.mine && (C += " AND me.status = 'active'"),
      (C += " ORDER BY member_count DESC, c.created_at DESC"),
      g.json(FA.prepare(C).all(A.user.id, I, I, I)));
  });
  tI.post(
    "/",
    SI,
    FE.single("cover"),
    zo((A, g) => {
      let I = eg(A.body.name, 80);
      if (!I)
        return g.status(400).json({ error: "Community name is required." });
      let C = A.body.privacy === "private" ? "private" : "public",
        E = FA.transaction(() => {
          let a = FA.prepare(
            "INSERT INTO communities (name, description, location, cover, privacy, created_by) VALUES (?,?,?,?,?,?)",
          ).run(
            I,
            eg(A.body.description, 1e3),
            eg(A.body.location, 200),
            RE(A.file),
            C,
            A.user.id,
          ).lastInsertRowid;
          FA.prepare(
            "INSERT INTO community_members (community_id, user_id, role, status) VALUES (?,?,'owner','active')",
          ).run(a, A.user.id);
          let e = FA.prepare(
            "INSERT INTO conversations (type, community_id) VALUES ('group', ?)",
          ).run(a);
          return (
            FA.prepare(
              "INSERT INTO conversation_members (conversation_id, user_id) VALUES (?,?)",
            ).run(e.lastInsertRowid, A.user.id),
            a
          );
        })();
      g.json(FA.prepare(`${pQ} WHERE c.id = ?`).get(A.user.id, E));
    }),
  );
  tI.get("/:id", SI, (A, g) => {
    let I = FA.prepare(`${pQ} WHERE c.id = ?`).get(A.user.id, rI(A.params.id));
    if (!I) return g.status(404).json({ error: "Community not found." });
    ((I.can_view =
      I.privacy === "public" ||
      I.my_status === "active" ||
      A.user.role === "admin"),
      (I.can_moderate = IQ(I.id, A.user)),
      (I.conversation_id = I.my_status === "active" ? yC(I.id)?.id : null),
      (I.pending_count = I.can_moderate
        ? FA.prepare(
            "SELECT COUNT(*) n FROM community_members WHERE community_id = ? AND status = 'pending'",
          ).get(I.id).n
        : 0),
      (I.creator = FA.prepare(
        "SELECT id, name, avatar FROM users WHERE id = ?",
      ).get(I.created_by)),
      g.json(I));
  });
  tI.put("/:id", SI, FE.single("cover"), (A, g) => {
    let I = rI(A.params.id),
      C = FA.prepare("SELECT * FROM communities WHERE id = ?").get(I);
    if (!C) return g.status(404).json({ error: "Community not found." });
    if (!IQ(I, A.user))
      return g
        .status(403)
        .json({ error: "Only moderators can edit this community." });
    let i = C.cover;
    (A.file && (Xo(C.cover), (i = RE(A.file))),
      FA.prepare(
        "UPDATE communities SET name=?, description=?, location=?, privacy=?, cover=? WHERE id=?",
      ).run(
        eg(A.body.name, 80) || C.name,
        A.body.description !== void 0
          ? eg(A.body.description, 1e3)
          : C.description,
        A.body.location !== void 0 ? eg(A.body.location, 200) : C.location,
        A.body.privacy === "private"
          ? "private"
          : A.body.privacy === "public"
            ? "public"
            : C.privacy,
        i,
        I,
      ),
      g.json(FA.prepare(`${pQ} WHERE c.id = ?`).get(A.user.id, I)));
  });
  tI.delete("/:id", SI, (A, g) => {
    let I = rI(A.params.id),
      C = pg(I, A.user.id);
    if (A.user.role !== "admin" && C?.role !== "owner")
      return g
        .status(403)
        .json({ error: "Only the owner or an admin can delete a community." });
    (FA.prepare("DELETE FROM communities WHERE id = ?").run(I),
      g.json({ ok: !0 }));
  });
  tI.post("/:id/join", SI, (A, g) => {
    let I = rI(A.params.id),
      C = FA.prepare("SELECT * FROM communities WHERE id = ?").get(I);
    if (!C) return g.status(404).json({ error: "Community not found." });
    let i = pg(I, A.user.id);
    if (i) return g.json({ status: i.status });
    let E = C.privacy === "private" ? "pending" : "active";
    (FA.prepare(
      "INSERT INTO community_members (community_id, user_id, status) VALUES (?,?,?)",
    ).run(I, A.user.id, E),
      E === "active" && hE(I, A.user.id),
      FA.prepare(
        "SELECT user_id FROM community_members WHERE community_id = ? AND role IN ('owner','moderator') AND status='active'",
      )
        .all(I)
        .forEach((a) =>
          hC(a.user_id, {
            actorId: A.user.id,
            type: E === "pending" ? "join_request" : "member_joined",
            message:
              E === "pending"
                ? `${A.user.name} requested to join ${C.name}`
                : `${A.user.name} joined ${C.name}`,
            link: `#/c/${I}${E === "pending" ? "/members" : ""}`,
          }),
        ),
      g.json({ status: E }));
  });
  tI.post("/:id/leave", SI, (A, g) => {
    let I = rI(A.params.id),
      C = pg(I, A.user.id);
    if (!C) return g.json({ ok: !0 });
    if (
      C.role === "owner" &&
      FA.prepare(
        "SELECT COUNT(*) n FROM community_members WHERE community_id = ? AND role = 'owner' AND status='active'",
      ).get(I).n <= 1
    )
      return g
        .status(400)
        .json({
          error:
            "You are the only owner. Promote another member to owner before leaving, or delete the community.",
        });
    (FA.prepare(
      "DELETE FROM community_members WHERE community_id = ? AND user_id = ?",
    ).run(I, A.user.id),
      yE(I, A.user.id),
      g.json({ ok: !0 }));
  });
  tI.get("/:id/members", SI, (A, g) => {
    let I = rI(A.params.id),
      C = IQ(I, A.user),
      i = FA.prepare(
        `SELECT u.id, u.name, u.avatar, u.address, u.bio, m.role, m.status, m.joined_at
    FROM community_members m JOIN users u ON u.id = m.user_id WHERE m.community_id = ? ${C ? "" : "AND m.status = 'active'"}
    ORDER BY CASE m.status WHEN 'pending' THEN 0 ELSE 1 END, CASE m.role WHEN 'owner' THEN 0 WHEN 'moderator' THEN 1 ELSE 2 END, u.name`,
      ).all(I);
    g.json(i.map((E) => ({ ...E, online: Po(E.id) })));
  });
  tI.put("/:id/members/:uid", SI, (A, g) => {
    let I = rI(A.params.id),
      C = rI(A.params.uid);
    if (!IQ(I, A.user))
      return g.status(403).json({ error: "Moderators only." });
    let i = pg(I, C);
    if (!i) return g.status(404).json({ error: "Member not found." });
    let E = FA.prepare("SELECT name FROM communities WHERE id = ?").get(I);
    if (
      (A.body.status === "active" &&
        i.status === "pending" &&
        (FA.prepare(
          "UPDATE community_members SET status = 'active', joined_at = datetime('now') WHERE community_id = ? AND user_id = ?",
        ).run(I, C),
        hE(I, C),
        hC(C, {
          actorId: A.user.id,
          type: "join_approved",
          message: `Your request to join ${E.name} was approved`,
          link: `#/c/${I}`,
        })),
      ["owner", "moderator", "member"].includes(A.body.role))
    ) {
      let s = pg(I, A.user.id);
      if (
        A.body.role === "owner" &&
        s?.role !== "owner" &&
        A.user.role !== "admin"
      )
        return g
          .status(403)
          .json({ error: "Only owners can promote to owner." });
      (FA.prepare(
        "UPDATE community_members SET role = ? WHERE community_id = ? AND user_id = ?",
      ).run(A.body.role, I, C),
        hC(C, {
          actorId: A.user.id,
          type: "role",
          message: `You are now a ${A.body.role} of ${E.name}`,
          link: `#/c/${I}`,
        }));
    }
    g.json({ ok: !0 });
  });
  tI.delete("/:id/members/:uid", SI, (A, g) => {
    let I = rI(A.params.id),
      C = rI(A.params.uid);
    if (!IQ(I, A.user))
      return g.status(403).json({ error: "Moderators only." });
    if (pg(I, C)?.role === "owner" && A.user.role !== "admin")
      return g.status(403).json({ error: "Owners cannot be removed." });
    (FA.prepare(
      "DELETE FROM community_members WHERE community_id = ? AND user_id = ?",
    ).run(I, C),
      yE(I, C),
      jo(C, "refresh", {}),
      g.json({ ok: !0 }));
  });
  nE.exports = tI;
});
var GE = dA((yD, LE) => {
  var mI = XI().Router(),
    {
      db: wA,
      auth: zI,
      upload: _o,
      fileUrl: $o,
      removeUpload: As,
      isMember: nC,
      canModerate: mQ,
      canView: NC,
      visibleSql: Is,
      myCommunityIds: gs,
      notify: uQ,
      notifyCommunity: Qs,
      str: PI,
      int: eI,
      asyncH: Cs,
    } = GI(),
    UC = [
      "garbage",
      "roads",
      "water",
      "streetlight",
      "electricity",
      "safety",
      "noise",
      "parks",
      "other",
      "general",
    ],
    UE = ["open", "in_progress", "resolved"],
    LC = `SELECT p.*, u.name AS author_name, u.avatar AS author_avatar, c.name AS community_name,
  (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id) AS like_count,
  (SELECT COUNT(*) FROM comments k WHERE k.post_id = p.id) AS comment_count,
  EXISTS(SELECT 1 FROM post_likes l WHERE l.post_id = p.id AND l.user_id = ?) AS liked,
  (SELECT COUNT(*) FROM polls pl WHERE pl.post_id = p.id) AS poll_count
  FROM posts p JOIN communities c ON c.id = p.community_id LEFT JOIN users u ON u.id = p.user_id`;
  function GC(A) {
    if (!A.length) return A;
    let g = A.map((C) => C.id),
      I = wA
        .prepare(
          `SELECT * FROM post_images WHERE post_id IN (${g.map(() => "?").join(",")}) ORDER BY id`,
        )
        .all(...g);
    return (
      A.forEach((C) => {
        ((C.images = I.filter((i) => i.post_id === C.id).map((i) => i.path)),
          (C.liked = !!C.liked));
      }),
      A
    );
  }
  mI.get("/", zI, (A, g) => {
    let I = Is(A.user),
      C = [I.sql],
      i = [A.user.id, ...I.params],
      E = eI(A.query.community);
    if (E) (C.push("p.community_id = ?"), i.push(E));
    else if (A.query.scope !== "all" && !A.query.user) {
      let J = gs(A.user.id);
      J.length &&
        (C.push(`p.community_id IN (${J.map(() => "?").join(",")})`),
        i.push(...J));
    }
    if (
      (UC.includes(A.query.category) &&
        (C.push("p.category = ?"), i.push(A.query.category)),
      UE.includes(A.query.status) &&
        (C.push("p.status = ?"), i.push(A.query.status)),
      ["issue", "discussion"].includes(A.query.type) &&
        (C.push("p.type = ?"), i.push(A.query.type)),
      eI(A.query.user) && (C.push("p.user_id = ?"), i.push(eI(A.query.user))),
      A.query.q)
    ) {
      C.push("(p.title LIKE ? OR p.body LIKE ? OR p.location LIKE ?)");
      let J = `%${PI(A.query.q, 80)}%`;
      i.push(J, J, J);
    }
    let s = 15,
      a = Math.max(1, eI(A.query.page) || 1),
      e =
        A.query.sort === "popular"
          ? "like_count DESC, p.created_at DESC"
          : "p.created_at DESC",
      h = wA
        .prepare(
          `${LC} WHERE ${C.join(" AND ")} ORDER BY ${e} LIMIT ${s + 1} OFFSET ${(a - 1) * s}`,
        )
        .all(...i),
      M = h.length > s;
    g.json({ posts: GC(h.slice(0, s)), hasMore: M, page: a });
  });
  mI.post(
    "/",
    zI,
    _o.array("images", 6),
    Cs((A, g) => {
      let I = eI(A.body.community_id),
        C = PI(A.body.title, 160);
      if (!I || !C)
        return g
          .status(400)
          .json({ error: "Choose a community and add a title." });
      if (!nC(I, A.user))
        return g
          .status(403)
          .json({ error: "Join this community to post in it." });
      let i = A.body.type === "discussion" ? "discussion" : "issue",
        E = UC.includes(A.body.category)
          ? A.body.category
          : i === "issue"
            ? "other"
            : "general",
        a = wA.transaction(() => {
          let h = wA
            .prepare(
              "INSERT INTO posts (community_id, user_id, type, category, title, body, location) VALUES (?,?,?,?,?,?,?)",
            )
            .run(
              I,
              A.user.id,
              i,
              E,
              C,
              PI(A.body.body, 5e3),
              PI(A.body.location, 200),
            );
          return (
            (A.files || []).forEach((M) =>
              wA
                .prepare("INSERT INTO post_images (post_id, path) VALUES (?,?)")
                .run(h.lastInsertRowid, $o(M)),
            ),
            h.lastInsertRowid
          );
        })(),
        e = wA.prepare("SELECT name FROM communities WHERE id = ?").get(I);
      (Qs(
        I,
        {
          actorId: A.user.id,
          type: "new_post",
          message: `${A.user.name} ${i === "issue" ? "reported a problem" : "started a discussion"} in ${e.name}: "${C}"`,
          link: `#/post/${a}`,
        },
        A.user.id,
      ),
        g.json(GC([wA.prepare(`${LC} WHERE p.id = ?`).get(A.user.id, a)])[0]));
    }),
  );
  mI.get("/:id", zI, (A, g) => {
    let I = wA.prepare(`${LC} WHERE p.id = ?`).get(A.user.id, eI(A.params.id));
    if (!I) return g.status(404).json({ error: "Post not found." });
    if (!NC(I.community_id, A.user))
      return g
        .status(403)
        .json({ error: "This post is in a private community." });
    (GC([I]),
      (I.comments = wA
        .prepare(
          `SELECT k.*, u.name AS author_name, u.avatar AS author_avatar FROM comments k
    LEFT JOIN users u ON u.id = k.user_id WHERE k.post_id = ? ORDER BY k.created_at`,
        )
        .all(I.id)),
      (I.likers = wA
        .prepare(
          "SELECT u.id, u.name, u.avatar FROM post_likes l JOIN users u ON u.id = l.user_id WHERE l.post_id = ? ORDER BY l.created_at DESC LIMIT 20",
        )
        .all(I.id)),
      (I.can_edit = I.user_id === A.user.id || mQ(I.community_id, A.user)),
      (I.is_member = nC(I.community_id, A.user)),
      (I.events = wA
        .prepare(
          "SELECT id, title, starts_at, location FROM events WHERE post_id = ? ORDER BY starts_at",
        )
        .all(I.id)),
      g.json(I));
  });
  mI.put("/:id", zI, (A, g) => {
    let I = wA.prepare("SELECT * FROM posts WHERE id = ?").get(eI(A.params.id));
    if (!I) return g.status(404).json({ error: "Post not found." });
    if (I.user_id !== A.user.id && !mQ(I.community_id, A.user))
      return g.status(403).json({ error: "Not allowed." });
    let C = UE.includes(A.body.status) ? A.body.status : I.status;
    if (
      (wA
        .prepare(
          "UPDATE posts SET title=?, body=?, location=?, category=?, status=?, updated_at=datetime('now') WHERE id=?",
        )
        .run(
          PI(A.body.title, 160) || I.title,
          A.body.body !== void 0 ? PI(A.body.body, 5e3) : I.body,
          A.body.location !== void 0 ? PI(A.body.location, 200) : I.location,
          UC.includes(A.body.category) ? A.body.category : I.category,
          C,
          I.id,
        ),
      C !== I.status)
    ) {
      let i = C.replace("_", " ");
      new Set([
        I.user_id,
        ...wA
          .prepare("SELECT DISTINCT user_id FROM comments WHERE post_id = ?")
          .all(I.id)
          .map((s) => s.user_id),
        ...wA
          .prepare("SELECT user_id FROM post_likes WHERE post_id = ?")
          .all(I.id)
          .map((s) => s.user_id),
      ]).forEach((s) =>
        uQ(s, {
          actorId: A.user.id,
          type: "status",
          message: `"${I.title}" was marked ${i}`,
          link: `#/post/${I.id}`,
        }),
      );
    }
    g.json({ ok: !0, status: C });
  });
  mI.delete("/:id", zI, (A, g) => {
    let I = wA.prepare("SELECT * FROM posts WHERE id = ?").get(eI(A.params.id));
    if (!I) return g.status(404).json({ error: "Post not found." });
    if (I.user_id !== A.user.id && !mQ(I.community_id, A.user))
      return g.status(403).json({ error: "Not allowed." });
    (wA
      .prepare("SELECT path FROM post_images WHERE post_id = ?")
      .all(I.id)
      .forEach((C) => As(C.path)),
      wA.prepare("DELETE FROM posts WHERE id = ?").run(I.id),
      g.json({ ok: !0 }));
  });
  mI.post("/:id/like", zI, (A, g) => {
    let I = wA.prepare("SELECT * FROM posts WHERE id = ?").get(eI(A.params.id));
    if (!I || !NC(I.community_id, A.user))
      return g.status(404).json({ error: "Post not found." });
    let C = wA
      .prepare("SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?")
      .get(I.id, A.user.id);
    C
      ? wA
          .prepare("DELETE FROM post_likes WHERE post_id = ? AND user_id = ?")
          .run(I.id, A.user.id)
      : (wA
          .prepare("INSERT INTO post_likes (post_id, user_id) VALUES (?,?)")
          .run(I.id, A.user.id),
        uQ(I.user_id, {
          actorId: A.user.id,
          type: "like",
          message: `${A.user.name} supported your post "${I.title}"`,
          link: `#/post/${I.id}`,
        }));
    let i = wA
      .prepare("SELECT COUNT(*) n FROM post_likes WHERE post_id = ?")
      .get(I.id).n;
    g.json({ liked: !C, like_count: i });
  });
  mI.post("/:id/comments", zI, (A, g) => {
    let I = wA.prepare("SELECT * FROM posts WHERE id = ?").get(eI(A.params.id));
    if (!I || !NC(I.community_id, A.user))
      return g.status(404).json({ error: "Post not found." });
    if (!nC(I.community_id, A.user) && A.user.role !== "admin")
      return g.status(403).json({ error: "Join the community to comment." });
    let C = PI(A.body.body, 2e3);
    if (!C) return g.status(400).json({ error: "Comment cannot be empty." });
    let i = wA
        .prepare("INSERT INTO comments (post_id, user_id, body) VALUES (?,?,?)")
        .run(I.id, A.user.id, C),
      E = wA
        .prepare(
          "SELECT DISTINCT user_id FROM comments WHERE post_id = ? AND user_id != ?",
        )
        .all(I.id, I.user_id)
        .map((s) => s.user_id);
    (uQ(I.user_id, {
      actorId: A.user.id,
      type: "comment",
      message: `${A.user.name} commented on "${I.title}"`,
      link: `#/post/${I.id}`,
    }),
      E.forEach((s) =>
        uQ(s, {
          actorId: A.user.id,
          type: "comment",
          message: `${A.user.name} also commented on "${I.title}"`,
          link: `#/post/${I.id}`,
        }),
      ),
      g.json(
        wA
          .prepare(
            "SELECT k.*, u.name AS author_name, u.avatar AS author_avatar FROM comments k LEFT JOIN users u ON u.id = k.user_id WHERE k.id = ?",
          )
          .get(i.lastInsertRowid),
      ));
  });
  mI.delete("/comments/:cid", zI, (A, g) => {
    let I = wA
      .prepare(
        "SELECT k.*, p.community_id FROM comments k JOIN posts p ON p.id = k.post_id WHERE k.id = ?",
      )
      .get(eI(A.params.cid));
    if (!I) return g.status(404).json({ error: "Comment not found." });
    if (I.user_id !== A.user.id && !mQ(I.community_id, A.user))
      return g.status(403).json({ error: "Not allowed." });
    (wA.prepare("DELETE FROM comments WHERE id = ?").run(I.id),
      g.json({ ok: !0 }));
  });
  LE.exports = mI;
});
var SE = dA((nD, rE) => {
  var _A = XI().Router(),
    {
      db: AA,
      auth: CI,
      isMember: mg,
      canModerate: gQ,
      canView: MC,
      visibleSql: Bs,
      myCommunityIds: ME,
      notify: rC,
      notifyCommunity: SC,
      str: cI,
      int: JA,
    } = GI(),
    Es = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/,
    ug = (A) => (Es.test(String(A || "")) ? String(A).slice(0, 16) : null);
  function cg(A, g) {
    let I = AA.prepare(
      `SELECT pl.*, u.name AS creator_name, c.name AS community_name, p.title AS post_title
    FROM polls pl LEFT JOIN users u ON u.id = pl.created_by JOIN communities c ON c.id = pl.community_id
    LEFT JOIN posts p ON p.id = pl.post_id WHERE pl.id = ?`,
    ).get(A);
    if (!I) return null;
    let C = AA.prepare(
        "SELECT * FROM poll_options WHERE poll_id = ? ORDER BY starts_at",
      ).all(A),
      i = AA.prepare(
        `SELECT v.option_id, u.id, u.name, u.avatar FROM poll_votes v JOIN users u ON u.id = v.user_id
    WHERE v.option_id IN (SELECT id FROM poll_options WHERE poll_id = ?)`,
      ).all(A);
    return (
      (I.options = C.map((E) => {
        let s = i
          .filter((a) => a.option_id === E.id)
          .map(({ id: a, name: e, avatar: h }) => ({
            id: a,
            name: e,
            avatar: h,
          }));
        return {
          ...E,
          votes: s.length,
          voters: s,
          voted: s.some((a) => a.id === g.id),
        };
      })),
      (I.total_voters = new Set(i.map((E) => E.id)).size),
      (I.can_finalize =
        I.status === "open" &&
        (I.created_by === g.id || gQ(I.community_id, g))),
      I
    );
  }
  _A.get("/polls", CI, (A, g) => {
    let I = [],
      C = [];
    if (
      (JA(A.query.post) && (I.push("post_id = ?"), C.push(JA(A.query.post))),
      JA(A.query.community) &&
        (I.push("community_id = ?"), C.push(JA(A.query.community))),
      !I.length)
    ) {
      let E = ME(A.user.id);
      if (!E.length) return g.json([]);
      (I.push(`community_id IN (${E.map(() => "?").join(",")})`), C.push(...E));
    }
    A.query.status === "open" && I.push("status = 'open'");
    let i = AA.prepare(
      `SELECT id, community_id FROM polls WHERE ${I.join(" AND ")} ORDER BY status = 'open' DESC, created_at DESC LIMIT 50`,
    ).all(...C);
    g.json(
      i.filter((E) => MC(E.community_id, A.user)).map((E) => cg(E.id, A.user)),
    );
  });
  _A.post("/polls", CI, (A, g) => {
    let I = JA(A.body.community_id),
      C = JA(A.body.post_id);
    if (C) {
      let e = AA.prepare("SELECT community_id FROM posts WHERE id = ?").get(C);
      if (!e) return g.status(404).json({ error: "Post not found." });
      I = e.community_id;
    }
    if (!I || !mg(I, A.user))
      return g
        .status(403)
        .json({ error: "Join this community to propose a gathering." });
    let i = cI(A.body.title, 160),
      E = [...new Set((A.body.options || []).map(ug).filter(Boolean))];
    if (!i) return g.status(400).json({ error: "Give the gathering a title." });
    if (E.length < 1)
      return g.status(400).json({ error: "Suggest at least one date & time." });
    let a = AA.transaction(() => {
      let e = AA.prepare(
        "INSERT INTO polls (community_id, post_id, created_by, title, description, location) VALUES (?,?,?,?,?,?)",
      ).run(
        I,
        C || null,
        A.user.id,
        i,
        cI(A.body.description, 1e3),
        cI(A.body.location, 200),
      );
      return (
        E.forEach((h) => {
          let M = AA.prepare(
            "INSERT INTO poll_options (poll_id, starts_at, added_by) VALUES (?,?,?)",
          ).run(e.lastInsertRowid, h, A.user.id);
          AA.prepare(
            "INSERT INTO poll_votes (option_id, user_id) VALUES (?,?)",
          ).run(M.lastInsertRowid, A.user.id);
        }),
        e.lastInsertRowid
      );
    })();
    (SC(
      I,
      {
        actorId: A.user.id,
        type: "poll",
        message: `${A.user.name} wants to organise "${i}" \u2014 vote for a date`,
        link: C ? `#/post/${C}` : "#/events",
      },
      A.user.id,
    ),
      g.json(cg(a, A.user)));
  });
  _A.get("/polls/:id", CI, (A, g) => {
    let I = cg(JA(A.params.id), A.user);
    if (!I || !MC(I.community_id, A.user))
      return g.status(404).json({ error: "Poll not found." });
    g.json(I);
  });
  _A.post("/polls/:id/options", CI, (A, g) => {
    let I = AA.prepare("SELECT * FROM polls WHERE id = ?").get(JA(A.params.id));
    if (!I || !mg(I.community_id, A.user))
      return g.status(403).json({ error: "Not allowed." });
    if (I.status !== "open")
      return g.status(400).json({ error: "This poll is closed." });
    let C = ug(A.body.starts_at);
    if (!C) return g.status(400).json({ error: "Pick a valid date and time." });
    if (
      AA.prepare(
        "SELECT 1 FROM poll_options WHERE poll_id = ? AND starts_at = ?",
      ).get(I.id, C)
    )
      return g.status(409).json({ error: "That time is already suggested." });
    let i = AA.prepare(
      "INSERT INTO poll_options (poll_id, starts_at, added_by) VALUES (?,?,?)",
    ).run(I.id, C, A.user.id);
    (AA.prepare("INSERT INTO poll_votes (option_id, user_id) VALUES (?,?)").run(
      i.lastInsertRowid,
      A.user.id,
    ),
      g.json(cg(I.id, A.user)));
  });
  _A.post("/polls/:id/vote", CI, (A, g) => {
    let I = AA.prepare("SELECT * FROM polls WHERE id = ?").get(JA(A.params.id));
    if (!I || !mg(I.community_id, A.user))
      return g.status(403).json({ error: "Join the community to vote." });
    if (I.status !== "open")
      return g.status(400).json({ error: "Voting has closed." });
    let C = AA.prepare(
      "SELECT * FROM poll_options WHERE id = ? AND poll_id = ?",
    ).get(JA(A.body.option_id), I.id);
    if (!C) return g.status(404).json({ error: "Option not found." });
    (AA.prepare(
      "SELECT 1 FROM poll_votes WHERE option_id = ? AND user_id = ?",
    ).get(C.id, A.user.id)
      ? AA.prepare(
          "DELETE FROM poll_votes WHERE option_id = ? AND user_id = ?",
        ).run(C.id, A.user.id)
      : AA.prepare(
          "INSERT INTO poll_votes (option_id, user_id) VALUES (?,?)",
        ).run(C.id, A.user.id),
      g.json(cg(I.id, A.user)));
  });
  _A.post("/polls/:id/finalize", CI, (A, g) => {
    let I = cg(JA(A.params.id), A.user);
    if (!I) return g.status(404).json({ error: "Poll not found." });
    if (!I.can_finalize)
      return g
        .status(403)
        .json({
          error: "Only the organiser or a moderator can confirm the date.",
        });
    let C = [...I.options].sort((e, h) => h.votes - e.votes)[0],
      i = I.options.find((e) => e.id === JA(A.body.option_id)) || C;
    if (!i) return g.status(400).json({ error: "No options to choose from." });
    let s = AA.transaction(() => {
        let e = AA.prepare(
          "INSERT INTO events (community_id, created_by, title, description, location, starts_at, post_id) VALUES (?,?,?,?,?,?,?)",
        ).run(
          I.community_id,
          A.user.id,
          I.title,
          I.description,
          I.location,
          i.starts_at,
          I.post_id,
        );
        return (
          AA.prepare(
            "UPDATE polls SET status = 'closed', final_option_id = ?, event_id = ? WHERE id = ?",
          ).run(i.id, e.lastInsertRowid, I.id),
          i.voters.forEach((h) =>
            AA.prepare(
              "INSERT OR IGNORE INTO event_rsvps (event_id, user_id, status) VALUES (?,?,'going')",
            ).run(e.lastInsertRowid, h.id),
          ),
          I.post_id &&
            AA.prepare(
              "UPDATE posts SET status = 'in_progress', updated_at = datetime('now') WHERE id = ? AND status = 'open'",
            ).run(I.post_id),
          e.lastInsertRowid
        );
      })(),
      a = i.starts_at.replace("T", " at ");
    (SC(
      I.community_id,
      {
        actorId: A.user.id,
        type: "event",
        message: `"${I.title}" is confirmed for ${a}`,
        link: `#/events?e=${s}`,
      },
      A.user.id,
    ),
      g.json(cg(I.id, A.user)));
  });
  _A.delete("/polls/:id", CI, (A, g) => {
    let I = AA.prepare("SELECT * FROM polls WHERE id = ?").get(JA(A.params.id));
    if (!I) return g.status(404).json({ error: "Poll not found." });
    if (I.created_by !== A.user.id && !gQ(I.community_id, A.user))
      return g.status(403).json({ error: "Not allowed." });
    (AA.prepare("DELETE FROM polls WHERE id = ?").run(I.id),
      g.json({ ok: !0 }));
  });
  var kC = `SELECT e.*, c.name AS community_name, u.name AS creator_name, p.title AS post_title,
  (SELECT COUNT(*) FROM event_rsvps r WHERE r.event_id = e.id AND r.status = 'going') AS going_count,
  (SELECT COUNT(*) FROM event_rsvps r WHERE r.event_id = e.id AND r.status = 'maybe') AS maybe_count,
  (SELECT status FROM event_rsvps r WHERE r.event_id = e.id AND r.user_id = ?) AS my_rsvp
  FROM events e JOIN communities c ON c.id = e.community_id LEFT JOIN users u ON u.id = e.created_by LEFT JOIN posts p ON p.id = e.post_id`;
  _A.get("/events", CI, (A, g) => {
    let I = Bs(A.user),
      C = [I.sql],
      i = [A.user.id, ...I.params],
      E = JA(A.query.community);
    if (E) (C.push("e.community_id = ?"), i.push(E));
    else if (A.query.scope !== "all") {
      let a = ME(A.user.id);
      if (!a.length) return g.json([]);
      (C.push(`e.community_id IN (${a.map(() => "?").join(",")})`),
        i.push(...a));
    }
    (A.query.from && (C.push("e.starts_at >= ?"), i.push(cI(A.query.from, 20))),
      A.query.to && (C.push("e.starts_at < ?"), i.push(cI(A.query.to, 20))));
    let s = Math.min(JA(A.query.limit) || 300, 300);
    g.json(
      AA.prepare(
        `${kC} WHERE ${C.join(" AND ")} ORDER BY e.starts_at LIMIT ${s}`,
      ).all(...i),
    );
  });
  _A.post("/events", CI, (A, g) => {
    let I = JA(A.body.community_id);
    if (!I || !mg(I, A.user))
      return g
        .status(403)
        .json({ error: "Join this community to create events." });
    let C = cI(A.body.title, 160),
      i = ug(A.body.starts_at);
    if (!C || !i)
      return g
        .status(400)
        .json({ error: "Title and start time are required." });
    let E = AA.prepare(
      "INSERT INTO events (community_id, created_by, title, description, location, starts_at, ends_at, post_id) VALUES (?,?,?,?,?,?,?,?)",
    ).run(
      I,
      A.user.id,
      C,
      cI(A.body.description, 2e3),
      cI(A.body.location, 200),
      i,
      ug(A.body.ends_at),
      JA(A.body.post_id),
    );
    (AA.prepare(
      "INSERT INTO event_rsvps (event_id, user_id, status) VALUES (?,?,'going')",
    ).run(E.lastInsertRowid, A.user.id),
      SC(
        I,
        {
          actorId: A.user.id,
          type: "event",
          message: `New event: "${C}" on ${i.replace("T", " at ")}`,
          link: `#/events?e=${E.lastInsertRowid}`,
        },
        A.user.id,
      ),
      g.json(
        AA.prepare(`${kC} WHERE e.id = ?`).get(A.user.id, E.lastInsertRowid),
      ));
  });
  _A.get("/events/:id", CI, (A, g) => {
    let I = AA.prepare(`${kC} WHERE e.id = ?`).get(A.user.id, JA(A.params.id));
    if (!I || !MC(I.community_id, A.user))
      return g.status(404).json({ error: "Event not found." });
    ((I.attendees = AA.prepare(
      "SELECT u.id, u.name, u.avatar, r.status FROM event_rsvps r JOIN users u ON u.id = r.user_id WHERE r.event_id = ? AND r.status != 'not_going'",
    ).all(I.id)),
      (I.can_edit = I.created_by === A.user.id || gQ(I.community_id, A.user)),
      (I.is_member = mg(I.community_id, A.user)),
      g.json(I));
  });
  _A.put("/events/:id", CI, (A, g) => {
    let I = AA.prepare("SELECT * FROM events WHERE id = ?").get(
      JA(A.params.id),
    );
    if (!I) return g.status(404).json({ error: "Event not found." });
    if (I.created_by !== A.user.id && !gQ(I.community_id, A.user))
      return g.status(403).json({ error: "Not allowed." });
    let C = ug(A.body.starts_at) || I.starts_at;
    (AA.prepare(
      "UPDATE events SET title=?, description=?, location=?, starts_at=?, ends_at=? WHERE id=?",
    ).run(
      cI(A.body.title, 160) || I.title,
      A.body.description !== void 0
        ? cI(A.body.description, 2e3)
        : I.description,
      A.body.location !== void 0 ? cI(A.body.location, 200) : I.location,
      C,
      A.body.ends_at !== void 0 ? ug(A.body.ends_at) : I.ends_at,
      I.id,
    ),
      C !== I.starts_at &&
        AA.prepare(
          "SELECT user_id FROM event_rsvps WHERE event_id = ? AND status != 'not_going'",
        )
          .all(I.id)
          .forEach((i) =>
            rC(i.user_id, {
              actorId: A.user.id,
              type: "event",
              message: `"${I.title}" moved to ${C.replace("T", " at ")}`,
              link: `#/events?e=${I.id}`,
            }),
          ),
      g.json({ ok: !0 }));
  });
  _A.delete("/events/:id", CI, (A, g) => {
    let I = AA.prepare("SELECT * FROM events WHERE id = ?").get(
      JA(A.params.id),
    );
    if (!I) return g.status(404).json({ error: "Event not found." });
    if (I.created_by !== A.user.id && !gQ(I.community_id, A.user))
      return g.status(403).json({ error: "Not allowed." });
    (AA.prepare(
      "SELECT user_id FROM event_rsvps WHERE event_id = ? AND status != 'not_going'",
    )
      .all(I.id)
      .forEach((C) =>
        rC(C.user_id, {
          actorId: A.user.id,
          type: "event",
          message: `"${I.title}" was cancelled`,
          link: "#/events",
        }),
      ),
      AA.prepare("UPDATE polls SET event_id = NULL WHERE event_id = ?").run(
        I.id,
      ),
      AA.prepare("DELETE FROM events WHERE id = ?").run(I.id),
      g.json({ ok: !0 }));
  });
  _A.post("/events/:id/rsvp", CI, (A, g) => {
    let I = AA.prepare("SELECT * FROM events WHERE id = ?").get(
      JA(A.params.id),
    );
    if (!I || !mg(I.community_id, A.user))
      return g.status(403).json({ error: "Join the community to RSVP." });
    let C = ["going", "maybe", "not_going"].includes(A.body.status)
      ? A.body.status
      : "going";
    (AA.prepare(
      "INSERT INTO event_rsvps (event_id, user_id, status) VALUES (?,?,?) ON CONFLICT(event_id, user_id) DO UPDATE SET status = excluded.status",
    ).run(I.id, A.user.id, C),
      C === "going" &&
        rC(I.created_by, {
          actorId: A.user.id,
          type: "rsvp",
          message: `${A.user.name} is going to "${I.title}"`,
          link: `#/events?e=${I.id}`,
        }),
      g.json({ status: C }));
  });
  rE.exports = _A;
});
var lE = dA((ND, KE) => {
  var vA = XI().Router(),
    {
      db: tA,
      auth: XA,
      isMember: fg,
      canModerate: bg,
      canView: kE,
      visibleSql: is,
      myCommunityIds: os,
      notify: fQ,
      notifyCommunity: ss,
      str: SA,
      int: fA,
    } = GI();
  function dE(A, g) {
    let I = is(A.user),
      C = [I.sql],
      i = [...I.params],
      E = fA(A.query.community);
    if (E) (C.push(`${g}.community_id = ?`), i.push(E));
    else if (A.query.scope !== "all") {
      let s = os(A.user.id);
      s.length &&
        (C.push(`${g}.community_id IN (${s.map(() => "?").join(",")})`),
        i.push(...s));
    }
    return { where: C, params: i };
  }
  var dC = `SELECT s.*, c.name AS community_name, u.name AS added_by_name,
  ROUND(COALESCE((SELECT AVG(rating) FROM specialist_reviews r WHERE r.specialist_id = s.id), 0), 1) AS rating,
  (SELECT COUNT(*) FROM specialist_reviews r WHERE r.specialist_id = s.id) AS review_count
  FROM specialists s JOIN communities c ON c.id = s.community_id LEFT JOIN users u ON u.id = s.added_by`;
  vA.get("/specialists", XA, (A, g) => {
    let { where: I, params: C } = dE(A, "s");
    if (
      (A.query.profession &&
        (I.push("LOWER(s.profession) = LOWER(?)"),
        C.push(SA(A.query.profession, 60))),
      A.query.q)
    ) {
      let E = `%${SA(A.query.q, 60)}%`;
      (I.push(
        "(s.name LIKE ? OR s.profession LIKE ? OR s.area LIKE ? OR s.description LIKE ?)",
      ),
        C.push(E, E, E, E));
    }
    let i = tA
      .prepare(
        `${dC} WHERE ${I.join(" AND ")} ORDER BY rating DESC, review_count DESC, s.name`,
      )
      .all(...C);
    g.json(i);
  });
  vA.get("/specialists/professions", XA, (A, g) => {
    g.json(
      tA
        .prepare(
          "SELECT profession, COUNT(*) n FROM specialists GROUP BY LOWER(profession) ORDER BY n DESC",
        )
        .all(),
    );
  });
  vA.post("/specialists", XA, (A, g) => {
    let I = fA(A.body.community_id);
    if (!I || !fg(I, A.user))
      return g
        .status(403)
        .json({ error: "Join this community to recommend specialists." });
    let C = SA(A.body.name, 100),
      i = SA(A.body.profession, 60),
      E = SA(A.body.phone, 30);
    if (!C || !i || !E)
      return g
        .status(400)
        .json({ error: "Name, profession and phone number are required." });
    if (!/^[+\d][\d\s\-()]{5,}$/.test(E))
      return g
        .status(400)
        .json({ error: "Please enter a valid phone number." });
    let s = tA
        .prepare(
          "INSERT INTO specialists (community_id, name, profession, phone, area, description, added_by) VALUES (?,?,?,?,?,?,?)",
        )
        .run(
          I,
          C,
          i,
          E,
          SA(A.body.area, 120),
          SA(A.body.description, 1e3),
          A.user.id,
        ),
      a = fA(A.body.rating);
    (a >= 1 &&
      a <= 5 &&
      tA
        .prepare(
          "INSERT INTO specialist_reviews (specialist_id, user_id, rating, comment) VALUES (?,?,?,?)",
        )
        .run(s.lastInsertRowid, A.user.id, a, SA(A.body.review, 1e3)),
      g.json(tA.prepare(`${dC} WHERE s.id = ?`).get(s.lastInsertRowid)));
  });
  vA.get("/specialists/:id", XA, (A, g) => {
    let I = tA.prepare(`${dC} WHERE s.id = ?`).get(fA(A.params.id));
    if (!I || !kE(I.community_id, A.user))
      return g.status(404).json({ error: "Not found." });
    ((I.reviews = tA
      .prepare(
        "SELECT r.*, u.name AS author_name, u.avatar AS author_avatar FROM specialist_reviews r JOIN users u ON u.id = r.user_id WHERE r.specialist_id = ? ORDER BY r.created_at DESC",
      )
      .all(I.id)),
      (I.can_edit = I.added_by === A.user.id || bg(I.community_id, A.user)),
      (I.is_member = fg(I.community_id, A.user)),
      g.json(I));
  });
  vA.put("/specialists/:id", XA, (A, g) => {
    let I = tA
      .prepare("SELECT * FROM specialists WHERE id = ?")
      .get(fA(A.params.id));
    if (!I) return g.status(404).json({ error: "Not found." });
    if (I.added_by !== A.user.id && !bg(I.community_id, A.user))
      return g.status(403).json({ error: "Not allowed." });
    (tA
      .prepare(
        "UPDATE specialists SET name=?, profession=?, phone=?, area=?, description=? WHERE id=?",
      )
      .run(
        SA(A.body.name, 100) || I.name,
        SA(A.body.profession, 60) || I.profession,
        SA(A.body.phone, 30) || I.phone,
        A.body.area !== void 0 ? SA(A.body.area, 120) : I.area,
        A.body.description !== void 0
          ? SA(A.body.description, 1e3)
          : I.description,
        I.id,
      ),
      g.json({ ok: !0 }));
  });
  vA.delete("/specialists/:id", XA, (A, g) => {
    let I = tA
      .prepare("SELECT * FROM specialists WHERE id = ?")
      .get(fA(A.params.id));
    if (!I) return g.status(404).json({ error: "Not found." });
    if (I.added_by !== A.user.id && !bg(I.community_id, A.user))
      return g.status(403).json({ error: "Not allowed." });
    (tA.prepare("DELETE FROM specialists WHERE id = ?").run(I.id),
      g.json({ ok: !0 }));
  });
  vA.post("/specialists/:id/reviews", XA, (A, g) => {
    let I = tA
      .prepare("SELECT * FROM specialists WHERE id = ?")
      .get(fA(A.params.id));
    if (!I || !fg(I.community_id, A.user))
      return g
        .status(403)
        .json({ error: "Join the community to leave a review." });
    let C = fA(A.body.rating);
    if (!(C >= 1 && C <= 5))
      return g.status(400).json({ error: "Rating must be 1 to 5 stars." });
    (tA
      .prepare(
        `INSERT INTO specialist_reviews (specialist_id, user_id, rating, comment) VALUES (?,?,?,?)
    ON CONFLICT(specialist_id, user_id) DO UPDATE SET rating = excluded.rating, comment = excluded.comment, created_at = datetime('now')`,
      )
      .run(I.id, A.user.id, C, SA(A.body.comment, 1e3)),
      fQ(I.added_by, {
        actorId: A.user.id,
        type: "review",
        message: `${A.user.name} reviewed ${I.name} (${C}\u2605)`,
        link: `#/specialists?s=${I.id}`,
      }),
      g.json({ ok: !0 }));
  });
  var JC = `SELECT h.*, c.name AS community_name, u.name AS author_name, u.avatar AS author_avatar,
  (SELECT COUNT(*) FROM help_volunteers v WHERE v.request_id = h.id) AS volunteer_count,
  EXISTS(SELECT 1 FROM help_volunteers v WHERE v.request_id = h.id AND v.user_id = ?) AS volunteered
  FROM help_requests h JOIN communities c ON c.id = h.community_id LEFT JOIN users u ON u.id = h.user_id`,
    JE = ["open", "in_progress", "completed", "cancelled"];
  vA.get("/help", XA, (A, g) => {
    let { where: I, params: C } = dE(A, "h");
    (JE.includes(A.query.status)
      ? (I.push("h.status = ?"), C.push(A.query.status))
      : A.query.status === "active" &&
        I.push("h.status IN ('open','in_progress')"),
      A.query.mine === "1" && (I.push("h.user_id = ?"), C.push(A.user.id)),
      A.query.volunteering === "1" &&
        (I.push(
          "h.id IN (SELECT request_id FROM help_volunteers WHERE user_id = ?)",
        ),
        C.push(A.user.id)),
      A.query.category &&
        (I.push("h.category = ?"), C.push(SA(A.query.category, 40))));
    let i = tA
      .prepare(
        `${JC} WHERE ${I.join(" AND ")}
    ORDER BY CASE h.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END,
    CASE h.urgency WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, h.created_at DESC LIMIT ${Math.min(fA(A.query.limit) || 100, 100)}`,
      )
      .all(A.user.id, ...C);
    g.json(i.map((E) => ({ ...E, volunteered: !!E.volunteered })));
  });
  vA.post("/help", XA, (A, g) => {
    let I = fA(A.body.community_id);
    if (!I || !fg(I, A.user))
      return g
        .status(403)
        .json({ error: "Join this community to ask for help." });
    let C = SA(A.body.title, 160);
    if (!C)
      return g.status(400).json({ error: "Describe what you need help with." });
    let i = ["low", "medium", "high"].includes(A.body.urgency)
        ? A.body.urgency
        : "medium",
      E = tA
        .prepare(
          "INSERT INTO help_requests (community_id, user_id, title, description, category, urgency, needed_by) VALUES (?,?,?,?,?,?,?)",
        )
        .run(
          I,
          A.user.id,
          C,
          SA(A.body.description, 2e3),
          SA(A.body.category, 40) || "other",
          i,
          SA(A.body.needed_by, 20) || null,
        );
    (ss(
      I,
      {
        actorId: A.user.id,
        type: "help",
        message: `${A.user.name} needs help: "${C}"${i === "high" ? " (urgent)" : ""}`,
        link: `#/help/${E.lastInsertRowid}`,
      },
      A.user.id,
    ),
      g.json(
        tA.prepare(`${JC} WHERE h.id = ?`).get(A.user.id, E.lastInsertRowid),
      ));
  });
  vA.get("/help/:id", XA, (A, g) => {
    let I = tA.prepare(`${JC} WHERE h.id = ?`).get(A.user.id, fA(A.params.id));
    if (!I || !kE(I.community_id, A.user))
      return g.status(404).json({ error: "Request not found." });
    ((I.volunteered = !!I.volunteered),
      (I.volunteers = tA
        .prepare(
          "SELECT v.*, u.name, u.avatar, u.phone FROM help_volunteers v JOIN users u ON u.id = v.user_id WHERE v.request_id = ? ORDER BY v.created_at",
        )
        .all(I.id)),
      (I.is_owner = I.user_id === A.user.id),
      (I.can_edit = I.is_owner || bg(I.community_id, A.user)),
      (I.is_member = fg(I.community_id, A.user)),
      I.is_owner ||
        I.volunteers.forEach((C) => {
          C.user_id !== A.user.id && (C.phone = "");
        }),
      g.json(I));
  });
  vA.put("/help/:id", XA, (A, g) => {
    let I = tA
      .prepare("SELECT * FROM help_requests WHERE id = ?")
      .get(fA(A.params.id));
    if (!I) return g.status(404).json({ error: "Request not found." });
    if (I.user_id !== A.user.id && !bg(I.community_id, A.user))
      return g.status(403).json({ error: "Not allowed." });
    let C = JE.includes(A.body.status) ? A.body.status : I.status;
    (tA
      .prepare(
        "UPDATE help_requests SET title=?, description=?, urgency=?, status=? WHERE id=?",
      )
      .run(
        SA(A.body.title, 160) || I.title,
        A.body.description !== void 0
          ? SA(A.body.description, 2e3)
          : I.description,
        ["low", "medium", "high"].includes(A.body.urgency)
          ? A.body.urgency
          : I.urgency,
        C,
        I.id,
      ),
      C === "completed" &&
        I.status !== "completed" &&
        tA
          .prepare("SELECT user_id FROM help_volunteers WHERE request_id = ?")
          .all(I.id)
          .forEach((i) =>
            fQ(i.user_id, {
              actorId: A.user.id,
              type: "help",
              message: `"${I.title}" is complete \u2014 thank you for helping!`,
              link: `#/help/${I.id}`,
            }),
          ),
      g.json({ ok: !0, status: C }));
  });
  vA.delete("/help/:id", XA, (A, g) => {
    let I = tA
      .prepare("SELECT * FROM help_requests WHERE id = ?")
      .get(fA(A.params.id));
    if (!I) return g.status(404).json({ error: "Request not found." });
    if (I.user_id !== A.user.id && !bg(I.community_id, A.user))
      return g.status(403).json({ error: "Not allowed." });
    (tA.prepare("DELETE FROM help_requests WHERE id = ?").run(I.id),
      g.json({ ok: !0 }));
  });
  vA.post("/help/:id/volunteer", XA, (A, g) => {
    let I = tA
      .prepare("SELECT * FROM help_requests WHERE id = ?")
      .get(fA(A.params.id));
    if (!I || !fg(I.community_id, A.user))
      return g.status(403).json({ error: "Join the community to volunteer." });
    if (I.user_id === A.user.id)
      return g
        .status(400)
        .json({ error: "You can't volunteer for your own request." });
    if (!["open", "in_progress"].includes(I.status))
      return g.status(400).json({ error: "This request is no longer open." });
    (tA
      .prepare(
        "INSERT OR IGNORE INTO help_volunteers (request_id, user_id, message) VALUES (?,?,?)",
      )
      .run(I.id, A.user.id, SA(A.body.message, 500)),
      fQ(I.user_id, {
        actorId: A.user.id,
        type: "volunteer",
        message: `${A.user.name} offered to help with "${I.title}"`,
        link: `#/help/${I.id}`,
      }),
      g.json({ ok: !0 }));
  });
  vA.delete("/help/:id/volunteer", XA, (A, g) => {
    (tA
      .prepare(
        "DELETE FROM help_volunteers WHERE request_id = ? AND user_id = ?",
      )
      .run(fA(A.params.id), A.user.id),
      g.json({ ok: !0 }));
  });
  vA.post("/help/:id/volunteers/:uid/accept", XA, (A, g) => {
    let I = tA
      .prepare("SELECT * FROM help_requests WHERE id = ?")
      .get(fA(A.params.id));
    if (!I || I.user_id !== A.user.id)
      return g
        .status(403)
        .json({ error: "Only the requester can accept volunteers." });
    let C = fA(A.params.uid);
    if (
      !tA
        .prepare(
          "UPDATE help_volunteers SET status = 'accepted' WHERE request_id = ? AND user_id = ?",
        )
        .run(I.id, C).changes
    )
      return g.status(404).json({ error: "Volunteer not found." });
    (I.status === "open" &&
      tA
        .prepare("UPDATE help_requests SET status = 'in_progress' WHERE id = ?")
        .run(I.id),
      fQ(C, {
        actorId: A.user.id,
        type: "volunteer_accepted",
        message: `${A.user.name} accepted your offer to help with "${I.title}"`,
        link: `#/help/${I.id}`,
      }),
      g.json({ ok: !0 }));
  });
  KE.exports = vA;
});
var mE = dA((UD, uE) => {
  var BI = XI().Router(),
    {
      db: eA,
      auth: EI,
      upload: Ds,
      fileUrl: as,
      emitToUser: ws,
      isOnline: YE,
      notify: HE,
      str: pE,
      int: _I,
    } = GI(),
    KC = (A, g) =>
      eA
        .prepare(
          "SELECT * FROM conversation_members WHERE conversation_id = ? AND user_id = ?",
        )
        .get(A, g);
  function lC(A, g) {
    if (A.type === "group") {
      let C = eA
          .prepare("SELECT id, name, cover FROM communities WHERE id = ?")
          .get(A.community_id),
        i = eA
          .prepare(
            "SELECT COUNT(*) n FROM conversation_members WHERE conversation_id = ?",
          )
          .get(A.id).n;
      return {
        ...A,
        title: C ? `${C.name}` : "Group",
        avatar: C?.cover || "",
        community: C,
        member_count: i,
      };
    }
    let I = eA
      .prepare(
        `SELECT u.id, u.name, u.avatar, u.last_seen FROM conversation_members m JOIN users u ON u.id = m.user_id
    WHERE m.conversation_id = ? AND m.user_id != ?`,
      )
      .get(A.id, g);
    return {
      ...A,
      title: I?.name || "Neighbour",
      avatar: I?.avatar || "",
      other: I ? { ...I, online: YE(I.id) } : null,
    };
  }
  var YC =
    "SELECT m.*, u.name AS author_name, u.avatar AS author_avatar FROM messages m LEFT JOIN users u ON u.id = m.user_id";
  BI.get("/conversations", EI, (A, g) => {
    let C = eA
      .prepare(
        `SELECT c.*, cm.last_read_id,
      (SELECT MAX(id) FROM messages WHERE conversation_id = c.id) AS last_id,
      (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id AND id > cm.last_read_id AND user_id != ?) AS unread
    FROM conversations c JOIN conversation_members cm ON cm.conversation_id = c.id AND cm.user_id = ?`,
      )
      .all(A.user.id, A.user.id)
      .map((i) => {
        let E = i.last_id
          ? eA.prepare(`${YC} WHERE m.id = ?`).get(i.last_id)
          : null;
        return { ...lC(i, A.user.id), last_message: E };
      })
      .filter((i) => i.type === "group" || i.last_message || !0);
    (C.sort((i, E) =>
      (E.last_message?.created_at || E.created_at).localeCompare(
        i.last_message?.created_at || i.created_at,
      ),
    ),
      g.json(C));
  });
  BI.post("/conversations/direct", EI, (A, g) => {
    let I = _I(A.body.user_id);
    if (!I || I === A.user.id)
      return g.status(400).json({ error: "Choose someone to message." });
    if (!eA.prepare("SELECT 1 FROM users WHERE id = ?").get(I))
      return g.status(404).json({ error: "User not found." });
    let C = eA
      .prepare(
        `SELECT c.* FROM conversations c
    JOIN conversation_members a ON a.conversation_id = c.id AND a.user_id = ?
    JOIN conversation_members b ON b.conversation_id = c.id AND b.user_id = ? WHERE c.type = 'direct'`,
      )
      .get(A.user.id, I);
    if (!C) {
      let i = eA
        .prepare("INSERT INTO conversations (type) VALUES ('direct')")
        .run();
      (eA
        .prepare(
          "INSERT INTO conversation_members (conversation_id, user_id) VALUES (?,?), (?,?)",
        )
        .run(i.lastInsertRowid, A.user.id, i.lastInsertRowid, I),
        (C = eA
          .prepare("SELECT * FROM conversations WHERE id = ?")
          .get(i.lastInsertRowid)));
    }
    g.json(lC(C, A.user.id));
  });
  BI.get("/conversations/:id", EI, (A, g) => {
    let I = _I(A.params.id);
    if (!KC(I, A.user.id))
      return g
        .status(403)
        .json({ error: "You are not part of this conversation." });
    g.json(
      lC(
        eA.prepare("SELECT * FROM conversations WHERE id = ?").get(I),
        A.user.id,
      ),
    );
  });
  BI.get("/conversations/:id/messages", EI, (A, g) => {
    let I = _I(A.params.id);
    if (!KC(I, A.user.id))
      return g
        .status(403)
        .json({ error: "You are not part of this conversation." });
    let C = _I(A.query.before),
      i = eA
        .prepare(
          `${YC} WHERE m.conversation_id = ? ${C ? "AND m.id < ?" : ""} ORDER BY m.id DESC LIMIT 50`,
        )
        .all(...(C ? [I, C] : [I]));
    g.json(i.reverse());
  });
  BI.post("/conversations/:id/messages", EI, Ds.single("image"), (A, g) => {
    let I = _I(A.params.id);
    if (!KC(I, A.user.id))
      return g
        .status(403)
        .json({ error: "You are not part of this conversation." });
    let C = pE(A.body.body, 4e3),
      i = as(A.file);
    if (!C && !i) return g.status(400).json({ error: "Message is empty." });
    let E = eA
      .prepare(
        "INSERT INTO messages (conversation_id, user_id, body, image) VALUES (?,?,?,?)",
      )
      .run(I, A.user.id, C, i);
    eA.prepare(
      "UPDATE conversation_members SET last_read_id = ? WHERE conversation_id = ? AND user_id = ?",
    ).run(E.lastInsertRowid, I, A.user.id);
    let s = eA.prepare(`${YC} WHERE m.id = ?`).get(E.lastInsertRowid),
      a = eA.prepare("SELECT * FROM conversations WHERE id = ?").get(I),
      e = eA
        .prepare(
          "SELECT user_id FROM conversation_members WHERE conversation_id = ?",
        )
        .all(I)
        .map((h) => h.user_id);
    if ((e.forEach((h) => ws(h, "message", s)), a.type === "direct")) {
      let h = e.find((M) => M !== A.user.id);
      h &&
        !YE(h) &&
        HE(h, {
          actorId: A.user.id,
          type: "message",
          message: `${A.user.name} sent you a message`,
          link: `#/messages/${I}`,
        });
    }
    g.json(s);
  });
  BI.post("/conversations/:id/read", EI, (A, g) => {
    let I = _I(A.params.id),
      C =
        eA
          .prepare("SELECT MAX(id) m FROM messages WHERE conversation_id = ?")
          .get(I).m || 0;
    (eA
      .prepare(
        "UPDATE conversation_members SET last_read_id = ? WHERE conversation_id = ? AND user_id = ?",
      )
      .run(C, I, A.user.id),
      g.json({ ok: !0 }));
  });
  BI.get("/unread", EI, (A, g) => {
    let I = eA
        .prepare(
          `SELECT COUNT(*) n FROM messages m JOIN conversation_members cm ON cm.conversation_id = m.conversation_id AND cm.user_id = ?
    WHERE m.id > cm.last_read_id AND m.user_id != ?`,
        )
        .get(A.user.id, A.user.id).n,
      C = eA
        .prepare(
          "SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND is_read = 0",
        )
        .get(A.user.id).n;
    g.json({ messages: I, notifications: C });
  });
  BI.get("/notifications", EI, (A, g) => {
    g.json(
      eA
        .prepare(
          `SELECT n.*, u.name AS actor_name, u.avatar AS actor_avatar FROM notifications n
    LEFT JOIN users u ON u.id = n.actor_id WHERE n.user_id = ? ORDER BY n.id DESC LIMIT 100`,
        )
        .all(A.user.id),
    );
  });
  BI.post("/notifications/read-all", EI, (A, g) => {
    (eA
      .prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?")
      .run(A.user.id),
      g.json({ ok: !0 }));
  });
  BI.post("/notifications/:id/read", EI, (A, g) => {
    (eA
      .prepare(
        "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
      )
      .run(_I(A.params.id), A.user.id),
      g.json({ ok: !0 }));
  });
  BI.delete("/notifications", EI, (A, g) => {
    (eA.prepare("DELETE FROM notifications WHERE user_id = ?").run(A.user.id),
      g.json({ ok: !0 }));
  });
  BI.post("/reports", EI, (A, g) => {
    let I = ["post", "comment", "user", "specialist", "help"].includes(
        A.body.target_type,
      )
        ? A.body.target_type
        : null,
      C = _I(A.body.target_id),
      i = pE(A.body.reason, 500);
    if (!I || !C || !i)
      return g
        .status(400)
        .json({ error: "Please give a reason for the report." });
    (eA
      .prepare(
        "INSERT INTO reports (reporter_id, target_type, target_id, reason) VALUES (?,?,?,?)",
      )
      .run(A.user.id, I, C, i),
      eA
        .prepare("SELECT id FROM users WHERE role = 'admin'")
        .all()
        .forEach((E) =>
          HE(E.id, {
            actorId: A.user.id,
            type: "report",
            message: `New ${I} report: ${i.slice(0, 60)}`,
            link: "#/admin/reports",
          }),
        ),
      g.json({ ok: !0 }));
  });
  uE.exports = BI;
});
var xE = dA((LD, bE) => {
  var FI = XI().Router(),
    {
      db: pA,
      auth: ts,
      adminOnly: es,
      emitToUser: HC,
      notify: fE,
      isOnline: cs,
      str: pC,
      int: uC,
    } = GI();
  FI.use(ts, es);
  var $A = (A, ...g) => pA.prepare(A).get(...g).n;
  FI.get("/stats", (A, g) => {
    let I = [];
    for (let C = 13; C >= 0; C--) {
      let i = pA.prepare("SELECT date('now', ?) d").get(`-${C} days`).d;
      I.push({
        date: i,
        posts: $A("SELECT COUNT(*) n FROM posts WHERE date(created_at) = ?", i),
        users: $A("SELECT COUNT(*) n FROM users WHERE date(created_at) = ?", i),
        messages: $A(
          "SELECT COUNT(*) n FROM messages WHERE date(created_at) = ?",
          i,
        ),
      });
    }
    g.json({
      totals: {
        users: $A("SELECT COUNT(*) n FROM users"),
        communities: $A("SELECT COUNT(*) n FROM communities"),
        posts: $A("SELECT COUNT(*) n FROM posts"),
        open_issues: $A(
          "SELECT COUNT(*) n FROM posts WHERE type='issue' AND status != 'resolved'",
        ),
        resolved: $A("SELECT COUNT(*) n FROM posts WHERE status = 'resolved'"),
        events: $A("SELECT COUNT(*) n FROM events"),
        specialists: $A("SELECT COUNT(*) n FROM specialists"),
        help_requests: $A("SELECT COUNT(*) n FROM help_requests"),
        messages: $A("SELECT COUNT(*) n FROM messages"),
        open_reports: $A(
          "SELECT COUNT(*) n FROM reports WHERE status = 'open'",
        ),
        banned: $A("SELECT COUNT(*) n FROM users WHERE is_banned = 1"),
      },
      byCategory: pA
        .prepare(
          "SELECT category, COUNT(*) n FROM posts GROUP BY category ORDER BY n DESC",
        )
        .all(),
      activity: I,
    });
  });
  FI.get("/users", (A, g) => {
    let I = `%${pC(A.query.q, 60)}%`,
      C = pA
        .prepare(
          `SELECT u.id, u.name, u.email, u.phone, u.avatar, u.role, u.is_banned, u.created_at, u.last_seen,
    (SELECT COUNT(*) FROM posts WHERE user_id = u.id) AS post_count,
    (SELECT COUNT(*) FROM community_members WHERE user_id = u.id AND status='active') AS community_count
    FROM users u WHERE u.name LIKE ? OR u.email LIKE ? ORDER BY u.created_at DESC LIMIT 200`,
        )
        .all(I, I);
    g.json(C.map((i) => ({ ...i, online: cs(i.id) })));
  });
  FI.put("/users/:id", (A, g) => {
    let I = uC(A.params.id);
    if (I === A.user.id)
      return g
        .status(400)
        .json({ error: "You can't change your own admin status." });
    let C = pA.prepare("SELECT * FROM users WHERE id = ?").get(I);
    if (!C) return g.status(404).json({ error: "User not found." });
    let i = ["user", "admin"].includes(A.body.role) ? A.body.role : C.role,
      E =
        A.body.is_banned !== void 0 ? (A.body.is_banned ? 1 : 0) : C.is_banned;
    (pA
      .prepare("UPDATE users SET role = ?, is_banned = ? WHERE id = ?")
      .run(i, E, I),
      E && !C.is_banned && HC(I, "banned", {}),
      i !== C.role &&
        fE(I, {
          actorId: A.user.id,
          type: "role",
          message:
            i === "admin"
              ? "You are now a site administrator"
              : "Your admin access was removed",
          link: "#/",
        }),
      g.json({ ok: !0 }));
  });
  FI.delete("/users/:id", (A, g) => {
    let I = uC(A.params.id);
    if (I === A.user.id)
      return g
        .status(400)
        .json({ error: "You can't delete your own account here." });
    (HC(I, "banned", {}),
      pA.prepare("DELETE FROM users WHERE id = ?").run(I),
      g.json({ ok: !0 }));
  });
  function Fs(A) {
    switch (A.target_type) {
      case "post": {
        let g = pA
          .prepare("SELECT id, title FROM posts WHERE id = ?")
          .get(A.target_id);
        return g ? { label: g.title, link: `#/post/${g.id}` } : null;
      }
      case "comment": {
        let g = pA
          .prepare("SELECT id, body, post_id FROM comments WHERE id = ?")
          .get(A.target_id);
        return g
          ? { label: g.body.slice(0, 120), link: `#/post/${g.post_id}` }
          : null;
      }
      case "user": {
        let g = pA
          .prepare("SELECT id, name FROM users WHERE id = ?")
          .get(A.target_id);
        return g ? { label: g.name, link: `#/profile/${g.id}` } : null;
      }
      case "specialist": {
        let g = pA
          .prepare("SELECT id, name FROM specialists WHERE id = ?")
          .get(A.target_id);
        return g ? { label: g.name, link: `#/specialists?s=${g.id}` } : null;
      }
      case "help": {
        let g = pA
          .prepare("SELECT id, title FROM help_requests WHERE id = ?")
          .get(A.target_id);
        return g ? { label: g.title, link: `#/help/${g.id}` } : null;
      }
      default:
        return null;
    }
  }
  FI.get("/reports", (A, g) => {
    let I = ["open", "resolved", "dismissed"].includes(A.query.status)
        ? A.query.status
        : null,
      C = pA
        .prepare(
          `SELECT r.*, u.name AS reporter_name FROM reports r LEFT JOIN users u ON u.id = r.reporter_id
    ${I ? "WHERE r.status = ?" : ""} ORDER BY r.status = 'open' DESC, r.created_at DESC LIMIT 200`,
        )
        .all(...(I ? [I] : []));
    g.json(C.map((i) => ({ ...i, target: Fs(i) })));
  });
  FI.put("/reports/:id", (A, g) => {
    let I = pA
      .prepare("SELECT * FROM reports WHERE id = ?")
      .get(uC(A.params.id));
    if (!I) return g.status(404).json({ error: "Report not found." });
    if (A.body.delete_target) {
      let i = {
        post: "posts",
        comment: "comments",
        specialist: "specialists",
        help: "help_requests",
      }[I.target_type];
      (i && pA.prepare(`DELETE FROM ${i} WHERE id = ?`).run(I.target_id),
        I.target_type === "user" &&
          (pA
            .prepare("UPDATE users SET is_banned = 1 WHERE id = ?")
            .run(I.target_id),
          HC(I.target_id, "banned", {})));
    }
    let C = ["open", "resolved", "dismissed"].includes(A.body.status)
      ? A.body.status
      : "resolved";
    (pA.prepare("UPDATE reports SET status = ? WHERE id = ?").run(C, I.id),
      g.json({ ok: !0 }));
  });
  FI.get("/communities", (A, g) => {
    g.json(
      pA
        .prepare(
          `SELECT c.*, u.name AS creator_name,
    (SELECT COUNT(*) FROM community_members m WHERE m.community_id = c.id AND m.status='active') AS member_count,
    (SELECT COUNT(*) FROM posts p WHERE p.community_id = c.id) AS post_count
    FROM communities c LEFT JOIN users u ON u.id = c.created_by ORDER BY c.created_at DESC`,
        )
        .all(),
    );
  });
  FI.get("/posts", (A, g) => {
    let I = `%${pC(A.query.q, 60)}%`;
    g.json(
      pA
        .prepare(
          `SELECT p.id, p.title, p.type, p.category, p.status, p.created_at, u.name AS author_name, c.name AS community_name,
    (SELECT COUNT(*) FROM reports r WHERE r.target_type='post' AND r.target_id = p.id) AS report_count
    FROM posts p LEFT JOIN users u ON u.id = p.user_id JOIN communities c ON c.id = p.community_id
    WHERE p.title LIKE ? ORDER BY p.created_at DESC LIMIT 200`,
        )
        .all(I),
    );
  });
  FI.post("/broadcast", (A, g) => {
    let I = pC(A.body.message, 300);
    if (!I) return g.status(400).json({ error: "Message is required." });
    (pA
      .prepare("SELECT id FROM users WHERE is_banned = 0")
      .all()
      .forEach((C) =>
        fE(C.id, {
          actorId: A.user.id,
          type: "announcement",
          message: `\u{1F4E2} ${I}`,
          link: "#/notifications",
        }),
      ),
      g.json({ ok: !0 }));
  });
  bE.exports = FI;
});
module.exports = {
  db: wC,
  helpers: GI,
  seed: sE,
  routers: {
    auth: cE,
    communities: NE,
    posts: GE,
    events: SE,
    specialists: lE,
    chat: mE,
    admin: xE,
  },
};
