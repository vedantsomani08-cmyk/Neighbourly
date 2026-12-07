"use strict";
const express = require("express");
const { newCode, normalise } = require("./migrate");

/**
 * Invite links / join codes.
 *   GET  /api/communities/invite/:code        public preview (no sign-in needed)
 *   POST /api/communities/invite/:code/join   join through the invite (skips approval for private groups)
 *   GET  /api/communities/:id/invite          the code for members (moderators only for private groups)
 *   POST /api/communities/:id/invite/reset    new code (moderators only) - old links stop working
 */
module.exports = function invites(h) {
  const { db, auth, canModerate, notify, int } = h;
  const r = express.Router();

  const codeFor = (communityId) => {
    let row = db.prepare("SELECT code FROM community_invites WHERE community_id = ?").get(communityId);
    if (!row) {
      const code = newCode(db);
      db.prepare("INSERT INTO community_invites (community_id, code) VALUES (?,?)").run(communityId, code);
      row = { code };
    }
    return row.code;
  };
  const byCode = (raw) =>
    db
      .prepare(
        `SELECT c.id, c.name, c.description, c.location, c.cover, c.privacy,
          (SELECT COUNT(*) FROM community_members m WHERE m.community_id = c.id AND m.status = 'active') AS member_count
         FROM community_invites i JOIN communities c ON c.id = i.community_id WHERE i.code = ?`
      )
      .get(normalise(raw));
  const pretty = (c) => `${c.slice(0, 4)}-${c.slice(4)}`;

  r.get("/invite/:code", (req, res) => {
    const c = byCode(req.params.code);
    if (!c) return res.status(404).json({ error: "This invite link or code is not valid (it may have been reset)." });
    res.json(c);
  });

  r.post("/invite/:code/join", auth, (req, res) => {
    const c = byCode(req.params.code);
    if (!c) return res.status(404).json({ error: "This invite link or code is not valid (it may have been reset)." });
    const me = req.user;
    const existing = db.prepare("SELECT status FROM community_members WHERE community_id = ? AND user_id = ?").get(c.id, me.id);
    if (existing && existing.status === "active") return res.json({ status: "active", community_id: c.id, already: true });
    if (existing) db.prepare("UPDATE community_members SET status = 'active', joined_at = datetime('now') WHERE community_id = ? AND user_id = ?").run(c.id, me.id);
    else db.prepare("INSERT INTO community_members (community_id, user_id, status) VALUES (?,?,'active')").run(c.id, me.id);
    const conv = db.prepare("SELECT id FROM conversations WHERE type = 'group' AND community_id = ?").get(c.id);
    if (conv) db.prepare("INSERT OR IGNORE INTO conversation_members (conversation_id, user_id) VALUES (?,?)").run(conv.id, me.id);
    db.prepare("SELECT user_id FROM community_members WHERE community_id = ? AND role IN ('owner','moderator') AND status = 'active'")
      .all(c.id)
      .forEach((o) => notify(o.user_id, { actorId: me.id, type: "member_joined", message: `${me.name} joined ${c.name} using the invite link`, link: `#/c/${c.id}` }));
    res.json({ status: "active", community_id: c.id });
  });

  r.get("/:id/invite", auth, (req, res) => {
    const id = int(req.params.id);
    const c = db.prepare("SELECT id, privacy FROM communities WHERE id = ?").get(id);
    if (!c) return res.status(404).json({ error: "Community not found." });
    const m = db.prepare("SELECT status FROM community_members WHERE community_id = ? AND user_id = ?").get(id, req.user.id);
    const isMember = (m && m.status === "active") || req.user.role === "admin";
    if (!isMember) return res.status(403).json({ error: "Join the community to get its invite link." });
    if (c.privacy === "private" && !canModerate(id, req.user)) return res.status(403).json({ error: "Only moderators can share the invite link of a private community." });
    const code = codeFor(id);
    res.json({ code, display: pretty(code) });
  });

  r.post("/:id/invite/reset", auth, (req, res) => {
    const id = int(req.params.id);
    if (!db.prepare("SELECT 1 FROM communities WHERE id = ?").get(id)) return res.status(404).json({ error: "Community not found." });
    if (!canModerate(id, req.user)) return res.status(403).json({ error: "Moderators only." });
    codeFor(id);
    const code = newCode(db);
    db.prepare("UPDATE community_invites SET code = ?, created_at = datetime('now') WHERE community_id = ?").run(code, id);
    res.json({ code, display: pretty(code) });
  });

  return r;
};
