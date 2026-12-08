"use strict";
/**
 * Keeps the SQLite database and uploaded photos safe on hosts whose disk is wiped on restart
 * (e.g. Render's free plan) by mirroring them into a PRIVATE GitHub repository.
 *
 * Turn it on by setting:
 *   GITHUB_BACKUP_REPO  = yourname/neighbourly-data   (a private repo)
 *   GITHUB_TOKEN        = a fine-grained token with "Contents: Read and write" on that repo only
 * (MONGODB_URI is also supported as an alternative store.)
 *
 *  - On boot: downloads the last saved database + photos before the app opens the DB.
 *  - After changes: saves a consistent snapshot (debounced).
 *  - On shutdown (SIGTERM from the host): saves one last time.
 */
const fs = require("fs");
const path = require("path");
const os = require("os");

const DB_NAME = "neighbourly.db";
const log = (...a) => console.log("  [backup]", ...a);

/* ------------------------------ stores ------------------------------ */

function githubStore({ repo, token, branch, api = "https://api.github.com" }) {
  const H = { Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "neighbourly-backup" };
  const enc = (p) => p.split("/").map(encodeURIComponent).join("/");
  const shas = new Map();
  let ref = branch || null;
  async function gh(method, url, { body, accept = "application/vnd.github+json", raw = false } = {}) {
    for (let attempt = 0; ; attempt++) {
      const r = await fetch(api + url, { method, headers: { ...H, Accept: accept, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
      if ((r.status >= 500 || r.status === 429) && attempt < 3) { await new Promise((s) => setTimeout(s, 1500 * (attempt + 1))); continue; }
      if (raw) return r;
      const j = await r.json().catch(() => null);
      return { status: r.status, json: j };
    }
  }
  const fail = (what, res) => { throw new Error(`GitHub ${what} failed (${res.status}): ${res.json?.message || ""}`); };
  async function branchName() {
    if (ref) return ref;
    const r = await gh("GET", `/repos/${repo}`);
    if (r.status === 404) throw new Error(`GitHub repo "${repo}" not found, or the token cannot access it.`);
    if (r.status === 401) throw new Error("GITHUB_TOKEN is invalid or expired.");
    if (r.status !== 200) fail("repo lookup", r);
    if (!r.json.private) console.warn("  [backup] WARNING: the backup repo is PUBLIC. Make it private — it contains everyone's data.");
    return (ref = r.json.default_branch || "main");
  }
  async function list() {
    const b = await branchName();
    const r = await gh("GET", `/repos/${repo}/git/trees/${encodeURIComponent(b)}?recursive=1`);
    if (r.status === 409 || r.status === 404) return []; // empty repo
    if (r.status !== 200) fail("listing", r);
    const out = [];
    for (const t of r.json.tree || []) if (t.type === "blob") { shas.set(t.path, t.sha); out.push(t.path); }
    return out;
  }
  async function get(p) {
    const b = await branchName();
    const r = await gh("GET", `/repos/${repo}/contents/${enc(p)}?ref=${encodeURIComponent(b)}`, { accept: "application/vnd.github.raw+json", raw: true });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`GitHub download of ${p} failed (${r.status})`);
    return Buffer.from(await r.arrayBuffer());
  }
  async function sha(p) {
    if (shas.has(p)) return shas.get(p);
    const b = await branchName();
    const r = await gh("GET", `/repos/${repo}/contents/${enc(p)}?ref=${encodeURIComponent(b)}`);
    const s = r.status === 200 ? r.json.sha : undefined;
    if (s) shas.set(p, s);
    return s;
  }
  async function put(p, buf, message) {
    const b = await branchName();
    for (let attempt = 0; attempt < 2; attempt++) {
      const body = { message, content: buf.toString("base64"), branch: b };
      const s = await sha(p);
      if (s) body.sha = s;
      const r = await gh("PUT", `/repos/${repo}/contents/${enc(p)}`, { body });
      if (r.status === 200 || r.status === 201) { shas.set(p, r.json.content.sha); return; }
      if ((r.status === 409 || r.status === 422) && attempt === 0) { shas.delete(p); continue; } // stale sha → refresh once
      fail(`upload of ${p}`, r);
    }
  }
  async function del(p, message) {
    const b = await branchName();
    const s = await sha(p);
    if (!s) return;
    const r = await gh("DELETE", `/repos/${repo}/contents/${enc(p)}`, { body: { message, sha: s, branch: b } });
    shas.delete(p);
    if (r.status !== 200 && r.status !== 404) fail(`delete of ${p}`, r);
  }
  return { name: `GitHub (${repo})`, list, get, put, del, quietMs: 15000, maxWaitMs: 60000 };
}

function mongoStore(uri) {
  let col, client;
  const CH = 8 * 1024 * 1024;
  const asBuf = (d) => (d && d._bsontype === "Binary" ? Buffer.from(d.buffer) : Buffer.from(d));
  async function c() {
    if (col) return col;
    if (process.env.NB_TEST_FAKE_MONGO) return (col = require("../tests/fake-mongo")(process.env.NB_TEST_FAKE_MONGO));
    const { MongoClient } = require("mongodb");
    client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
    await client.connect();
    return (col = client.db(process.env.MONGODB_DB || "neighbourly").collection("neighbourly_files"));
  }
  return {
    name: "MongoDB",
    async list() { return (await (await c()).find({}, { projection: { _id: 1, n: 1 } }).toArray()).filter((d) => d._id.startsWith("file:")).map((d) => d._id.slice(5)); },
    async get(p) {
      const k = await c();
      const meta = await k.findOne({ _id: "file:" + p });
      if (!meta) return null;
      const parts = await k.find({ f: p, v: meta.v }).sort({ i: 1 }).toArray();
      return Buffer.concat(parts.map((x) => asBuf(x.data)));
    },
    async put(p, buf) {
      const k = await c(); const v = Date.now(); const n = Math.max(1, Math.ceil(buf.length / CH));
      for (let i = 0; i < n; i++) await k.updateOne({ _id: `part:${p}:${v}:${i}` }, { $set: { f: p, v, i, data: buf.subarray(i * CH, (i + 1) * CH) } }, { upsert: true });
      await k.updateOne({ _id: "file:" + p }, { $set: { v, n } }, { upsert: true });
      await k.deleteMany({ f: p, v: { $ne: v } });
    },
    async del(p) { const k = await c(); await k.deleteMany({ f: p }); await k.deleteMany({ _id: "file:" + p }); },
    quietMs: 3000, maxWaitMs: 20000,
    async close() { if (client) await client.close(); },
  };
}

// Tests: a plain folder acting as the remote store.
function dirStore(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const walk = (d, pre = "") => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name), pre + e.name + "/") : [pre + e.name]));
  return {
    name: "test folder",
    async list() { return walk(dir); },
    async get(p) { const f = path.join(dir, p); return fs.existsSync(f) ? fs.readFileSync(f) : null; },
    async put(p, buf) { const f = path.join(dir, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, buf); },
    async del(p) { fs.rmSync(path.join(dir, p), { force: true }); },
    quietMs: 1500, maxWaitMs: 5000,
  };
}

/* ------------------------------ engine ------------------------------ */

let store = null, dataDir, uploadDir, getDb = () => null;
let secretFromEnv = false; // JWT_SECRET given by the host (then we never store it)
let known = new Set(); // upload names present in the store
let timer = null, firstPending = 0, chain = Promise.resolve(), dirty = false;

const secretFile = () => path.join(dataDir, ".jwt-secret");

async function restore() {
  const files = await store.list();
  known = new Set(files.filter((f) => f.startsWith("uploads/")).map((f) => f.slice(8)));
  const db = files.includes(DB_NAME) ? await store.get(DB_NAME) : null;
  if (db && db.length) {
    for (const f of [DB_NAME, DB_NAME + "-wal", DB_NAME + "-shm"]) fs.rmSync(path.join(dataDir, f), { force: true });
    fs.writeFileSync(path.join(dataDir, DB_NAME), db);
    log(`restored database (${(db.length / 1024).toFixed(0)} KB)`);
  } else log("no saved database yet — starting fresh");
  if (files.includes("meta.json") && !secretFromEnv) {
    try {
      const m = JSON.parse((await store.get("meta.json")).toString("utf8"));
      if (m.secret) fs.writeFileSync(secretFile(), m.secret, { mode: 0o600 });
    } catch {}
  }
  let n = 0;
  for (const name of known) {
    const p = path.join(uploadDir, path.basename(name));
    if (fs.existsSync(p)) continue;
    const buf = await store.get("uploads/" + name);
    if (buf) { fs.writeFileSync(p, buf); n++; }
  }
  if (n) log(`restored ${n} photo(s)`);
}

async function backupNow() {
  const db = getDb();
  if (!store || !db) return;
  dirty = false;
  const tmp = path.join(os.tmpdir(), `nb-snap-${process.pid}-${Date.now()}.db`);
  try {
    db.exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`);
    await store.put(DB_NAME, fs.readFileSync(tmp), "Backup database");
  } finally {
    fs.rmSync(tmp, { force: true });
  }
  if (!known.has("__meta")) {
    let secret = null;
    try { secret = fs.readFileSync(secretFile(), "utf8").trim(); } catch {}
    if (secret && !secretFromEnv) await store.put("meta.json", Buffer.from(JSON.stringify({ secret })), "Backup settings");
    known.add("__meta");
  }
  const now = new Set(fs.readdirSync(uploadDir).filter((f) => !f.startsWith(".")));
  for (const name of now) {
    if (known.has(name)) continue;
    await store.put("uploads/" + name, fs.readFileSync(path.join(uploadDir, name)), "Backup photo");
    known.add(name);
  }
  for (const name of [...known]) {
    if (name === "__meta" || now.has(name)) continue;
    await store.del("uploads/" + name, "Remove deleted photo");
    known.delete(name);
  }
}

function queue() {
  chain = chain.then(backupNow).catch((e) => {
    dirty = true;
    console.error("  [backup] failed, will retry:", e.message);
    setTimeout(backupSoon, 20000).unref();
  });
  return chain;
}

function backupSoon() {
  if (!store) return;
  dirty = true;
  const now = Date.now();
  if (!timer) firstPending = now;
  clearTimeout(timer);
  const wait = Math.max(0, Math.min(store.quietMs, firstPending + store.maxWaitMs - now));
  timer = setTimeout(() => { timer = null; queue(); }, wait);
}

async function flush() {
  if (!store) return;
  clearTimeout(timer);
  timer = null;
  if (dirty) await queue();
  else await chain;
}

module.exports = {
  enabled: () => !!store,
  storeName: () => store && store.name,
  async init({ dataDir: d, uploadDir: u }) {
    dataDir = d; uploadDir = u;
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(uploadDir, { recursive: true });
    const e = process.env;
    secretFromEnv = !!e.JWT_SECRET;
    if (e.NB_TEST_FAKE_STORE) store = dirStore(e.NB_TEST_FAKE_STORE);
    else if (e.MONGODB_URI || e.NB_TEST_FAKE_MONGO) store = mongoStore(e.MONGODB_URI);
    else if (e.GITHUB_BACKUP_REPO && e.GITHUB_TOKEN) store = githubStore({ repo: e.GITHUB_BACKUP_REPO.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/$/, ""), token: e.GITHUB_TOKEN.trim(), branch: e.GITHUB_BACKUP_BRANCH, api: e.GITHUB_API_URL });
    else return false;
    await restore();
    return true;
  },
  attach(db) { getDb = () => db; },
  backupSoon,
  flush,
  async close() { await flush(); if (store && store.close) await store.close(); },
};
