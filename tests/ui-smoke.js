// Loads the real front-end in jsdom against a running server and exercises the invite flow.
const { JSDOM, VirtualConsole } = require("jsdom");
const base = `http://localhost:${process.env.PORT || 3000}`;
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${m}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(path, { method = "GET", body, token } = {}) {
  const r = await fetch(base + "/api" + path, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json().catch(() => null) };
}
async function open(hash, token) {
  const vc = new VirtualConsole(); const errs = [];
  vc.on("jsdomError", (e) => errs.push(String(e.message).slice(0, 200)));
  vc.on("error", (e) => errs.push(String(e).slice(0, 200)));
  const dom = await JSDOM.fromURL(base + "/" + hash, {
    runScripts: "dangerously", resources: "usable", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.fetch = (u, o) => fetch(new URL(u, base).href, o);
      w.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
      w.scrollTo = () => {};
      w.HTMLElement.prototype.scrollIntoView = () => {};
      if (token) w.localStorage.setItem("nb_token", token);
    },
  });
  await sleep(1800);
  return { dom, w: dom.window, d: dom.window.document, errs };
}
(async () => {
  const s = Date.now();
  const A = (await api("/auth/register", { method: "POST", body: { name: "Owner One", email: `o${s}@t.dev`, password: "secret123" } })).data;
  const B = (await api("/auth/register", { method: "POST", body: { name: "Friend Two", email: `f${s}@t.dev`, password: "secret123" } })).data;
  const c = (await api("/communities", { method: "POST", token: A.token, body: { name: "Lotus Heights " + s, location: "Pune" } })).data;
  const inv = (await api(`/communities/${c.id}/invite`, { token: A.token })).data;

  // 1) logged-out visitor opens the invite link -> sees sign-in with an invite banner, code remembered
  let t = await open(`#/join/${inv.code}`);
  ok(!!t.d.getElementById("auth-form"), "logged-out visitor lands on the sign-in screen");
  ok(/invited to join/i.test(t.d.getElementById("invite-note")?.textContent || "") && t.d.getElementById("invite-note").textContent.includes("Lotus Heights"), "sign-in shows 'You're invited to join <community>'");
  ok(t.w.localStorage.getItem("nb_invite") === inv.code, "invite code remembered through sign-in");
  t.w.close();

  // 2) signed-in friend opens link -> join card, click Join -> lands in community
  t = await open(`#/join/${inv.code}`, B.token);
  const view = t.d.getElementById("view")?.textContent || "";
  ok(view.includes("You've been invited to join") && view.includes("Lotus Heights"), "friend sees the invite card");
  const btn = t.d.getElementById("do-join");
  ok(!!btn, "Join button present");
  btn.click(); await sleep(1500);
  ok(t.w.location.hash === `#/c/${c.id}`, "after joining, friend is taken to the community page (" + t.w.location.hash + ")");
  const mine = await api("/communities?mine=1", { token: B.token });
  ok(mine.data.some((x) => x.id === c.id), "server confirms membership");
  t.w.close();

  // 3) owner opens community -> menu has 'Invite neighbours' -> modal shows link + code
  t = await open(`#/c/${c.id}`, A.token);
  t.d.getElementById("comm-more").click(); await sleep(200);
  const item = [...t.d.querySelectorAll(".menu-item")].find((e) => /Invite neighbours/.test(e.textContent));
  ok(!!item, "community menu has 'Invite neighbours'");
  item.click(); await sleep(800);
  const link = t.d.getElementById("inv-link")?.value || "";
  ok(link.endsWith(`/#/join/${inv.code}`), "modal shows the shareable link: " + link);
  ok(t.d.getElementById("inv-code")?.value === inv.display, "modal shows the code " + inv.display);
  ok(!!t.d.getElementById("inv-reset"), "owner sees the reset option");
  t.w.close();

  // 4) 'Join with code' on the Communities page
  const C = (await api("/auth/register", { method: "POST", body: { name: "Third Pal", email: `p${s}@t.dev`, password: "secret123" } })).data;
  t = await open(`#/communities`, C.token);
  ok(!!t.d.getElementById("join-code"), "Communities page has 'Join with code'");
  t.d.getElementById("join-code").click(); await sleep(300);
  const f = t.d.getElementById("code-form"); f.querySelector("input").value = `${base}/#/join/${inv.code}`;
  f.requestSubmit(); await sleep(1500);
  ok(t.w.location.hash === `#/join/${inv.code}`, "pasting the full link into the code box opens the invite");
  t.w.close();

  // 5) community search from the UI list endpoint as the third user
  const found = await api("/communities?q=lotus", { token: C.token });
  ok(found.data.some((x) => x.id === c.id), "third user finds the community by searching 'lotus'");

  const real = t.errs.filter((e) => !/fonts.googleapis/.test(e)); ok(real.length === 0, "no script errors in the page" + (real.length ? ": " + real.join(" | ") : ""));
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
