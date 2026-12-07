// Two-person flow against a running server:  PORT=3000 node tests/e2e.js
const { io } = require("socket.io-client");
const base = `http://localhost:${process.env.PORT || 3000}`;
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${m}`); };
async function api(path, { method = "GET", body, token } = {}) {
  const r = await fetch(base + "/api" + path, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch {}
  return { status: r.status, data: j };
}
(async () => {
  const sfx = Date.now();
  const A = (await api("/auth/register", { method: "POST", body: { name: "Asha Owner", email: `asha${sfx}@t.dev`, password: "secret123" } })).data;
  const B = (await api("/auth/register", { method: "POST", body: { name: "Ben Friend", email: `ben${sfx}@t.dev`, password: "secret123" } })).data;
  ok(A.token && B.token, "two users registered");

  const name = "Rose Villa Residents " + sfx;
  const c = await api("/communities", { method: "POST", token: A.token, body: { name, location: "Pune", privacy: "public", description: "test" } });
  ok(c.status === 200 && c.data.id, "owner created public community");
  const cid = c.data.id;

  const found = await api("/communities?q=" + encodeURIComponent("rose villa"), { token: B.token });
  ok(found.data.some((x) => x.id === cid), "friend finds community by typing part of the name (case-insensitive)");
  ok(!JSON.stringify(found.data).includes("invite"), "list responses do not leak invite codes");

  const inv = await api(`/communities/${cid}/invite`, { token: A.token });
  ok(inv.status === 200 && /^[A-Z2-9]{8}$/.test(inv.data.code), "owner gets invite code " + inv.data.display);
  const code = inv.data.code;
  const prev = await api(`/communities/invite/${inv.data.display.toLowerCase()}`);
  ok(prev.status === 200 && prev.data.name === name, "invite preview works WITHOUT signing in (and accepts lower-case / dashed code)");
  ok(!("invite_code" in prev.data), "preview exposes no secrets");

  const badJoin = await api(`/communities/invite/${code}/join`, { method: "POST" });
  ok(badJoin.status === 401, "joining by link requires sign-in");

  // realtime: B listens, A posts in group chat
  const sock = io(base, { auth: { token: B.token } });
  const got = new Promise((res) => { sock.on("message", res); setTimeout(() => res(null), 4000); });
  await new Promise((r) => sock.on("connect", r));

  const j = await api(`/communities/invite/${code}/join`, { method: "POST", token: B.token });
  ok(j.data.status === "active", "friend joined through invite link");
  const mine = await api("/communities?mine=1", { token: B.token });
  ok(mine.data.some((x) => x.id === cid), "community appears in friend's 'my communities'");
  const members = await api(`/communities/${cid}/members`, { token: A.token });
  ok(members.data.length === 2, "owner sees 2 members");

  const full = await api(`/communities/${cid}`, { token: B.token });
  const msg = await api(`/conversations/${full.data.conversation_id}/messages`, { method: "POST", token: A.token, body: { body: "hello neighbour" } });
  ok(msg.status === 200, "owner sent a group message");
  const m = await got;
  ok(m && m.body === "hello neighbour", "friend received the message live via socket");
  sock.close();

  // post visible to both
  const p = await api("/posts", { method: "POST", token: A.token, body: { community_id: cid, type: "issue", category: "garbage", title: "Bins overflowing", body: "x" } });
  const feed = await api("/posts?scope=mine", { token: B.token });
  ok(p.status === 200 && JSON.stringify(feed.data).includes("Bins overflowing"), "friend sees owner's post in the feed");

  // private community: searchable, request flow, invite bypasses approval, only mods get code
  const pc = (await api("/communities", { method: "POST", token: A.token, body: { name: "Secret Club " + sfx, privacy: "private" } })).data;
  const f2 = await api("/communities?q=secret club", { token: B.token });
  ok(f2.data.some((x) => x.id === pc.id), "private community is searchable");
  const memberCode = await api(`/communities/${pc.id}/invite`, { token: B.token });
  ok(memberCode.status === 403, "non-member cannot read a private community's code");
  const pcode = (await api(`/communities/${pc.id}/invite`, { token: A.token })).data.code;
  const jp = await api(`/communities/invite/${pcode}/join`, { method: "POST", token: B.token });
  ok(jp.data.status === "active", "invite link joins a private community without waiting for approval");

  const reset = await api(`/communities/${cid}/invite/reset`, { method: "POST", token: A.token });
  ok(reset.data.code && reset.data.code !== code, "owner can reset the code");
  const old = await api(`/communities/invite/${code}`);
  ok(old.status === 404, "old code stops working after reset");
  const nonmod = await api(`/communities/${cid}/invite/reset`, { method: "POST", token: B.token });
  ok(nonmod.status === 403, "regular members cannot reset the code");

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
